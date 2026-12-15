import type { PrismaClient } from "@/generated/prisma/client";

/** Estados en los que una cita sigue en pie (ocupa hora). */
const ACTIVE = ["PENDING", "CONFIRMED"] as const;

/** Quién pide la supresión: el propio cliente (por defecto) o un administrador (Fase 8). */
export type DeletionRequester = { adminUserId: string } | null;
const HISTORY_LIMIT = 50;

export interface AccountProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: Date | null;
  clubJoinedAt: Date | null;
}

export interface AccountAppointment {
  id: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  serviceName: string;
  professionalName: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
  priceFrom: boolean;
}

export interface AccountOverview {
  profile: AccountProfile;
  upcoming: AccountAppointment[];
  /** Visitas completadas, la más reciente primero. */
  history: AccountAppointment[];
}

export type CancelResult =
  | { kind: "cancelled"; appointment: AccountAppointment; profile: AccountProfile }
  | { kind: "notFound" }
  | { kind: "notActive" }
  | { kind: "tooLate" };

export interface AccountRepository {
  /** null: el correo verificado todavía no tiene ficha (nunca ha reservado). */
  getOverview(email: string, now: Date): Promise<AccountOverview | null>;
  cancelAppointment(input: {
    email: string;
    id: string;
    now: Date;
    cutoffHours: number;
  }): Promise<CancelResult>;
  updateProfile(
    email: string,
    data: { firstName: string; lastName: string; phone: string; birthDate: Date | null },
  ): Promise<boolean>;
  joinClub(
    email: string,
    consent: { policyVersion: string; ipHash: string | null },
  ): Promise<boolean>;
  leaveClub(email: string): Promise<boolean>;
  /** Supresión RGPD: anula las citas futuras, anonimiza la ficha y cierra todas las sesiones. */
  deleteAccount(email: string, now: Date, requestedBy?: DeletionRequester): Promise<boolean>;
}

const APPOINTMENT_SELECT = {
  id: true,
  status: true,
  serviceName: true,
  startsAt: true,
  durationMinutes: true,
  priceCents: true,
  priceFrom: true,
  professional: { select: { name: true } },
} as const;

const PROFILE_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  birthDate: true,
  clubJoinedAt: true,
} as const;

function toAppointment(row: {
  id: string;
  status: AccountAppointment["status"];
  serviceName: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
  priceFrom: boolean;
  professional: { name: string };
}): AccountAppointment {
  const { professional, ...rest } = row;
  return { ...rest, professionalName: professional.name };
}

/** Ficha activa (no anonimizada) del correo verificado. */
const activeCustomer = (email: string) => ({ email, anonymizedAt: null });

export function createAccountRepository(prisma: PrismaClient): AccountRepository {
  return {
    async getOverview(email, now) {
      const profile = await prisma.customer.findFirst({
        where: activeCustomer(email),
        select: PROFILE_SELECT,
      });
      if (!profile) return null;
      const [upcoming, history] = await Promise.all([
        prisma.appointment.findMany({
          where: { customerId: profile.id, status: { in: [...ACTIVE] }, startsAt: { gt: now } },
          orderBy: { startsAt: "asc" },
          select: APPOINTMENT_SELECT,
        }),
        prisma.appointment.findMany({
          where: { customerId: profile.id, status: "COMPLETED" },
          orderBy: { startsAt: "desc" },
          take: HISTORY_LIMIT,
          select: APPOINTMENT_SELECT,
        }),
      ]);
      return {
        profile,
        upcoming: upcoming.map(toAppointment),
        history: history.map(toAppointment),
      };
    },

    async cancelAppointment({ email, id, now, cutoffHours }) {
      return prisma.$transaction(async (tx): Promise<CancelResult> => {
        // La cita tiene que ser de esta persona: si no, «no existe» (no se revela nada).
        const row = await tx.appointment.findFirst({
          where: { id, customer: activeCustomer(email) },
          select: { ...APPOINTMENT_SELECT, customer: { select: PROFILE_SELECT } },
        });
        if (!row) return { kind: "notFound" };
        if (!(ACTIVE as readonly string[]).includes(row.status) || row.startsAt <= now) {
          return { kind: "notActive" };
        }
        if (row.startsAt.getTime() - now.getTime() < cutoffHours * 3_600_000) {
          return { kind: "tooLate" };
        }
        // Solo si el estado sigue siendo el leído (otra pestaña o el salón pueden haberlo cambiado).
        const { count } = await tx.appointment.updateMany({
          where: { id, status: row.status },
          data: { status: "CANCELLED" },
        });
        if (count !== 1) return { kind: "notActive" };
        await tx.appointmentStatusChange.create({
          data: {
            appointmentId: id,
            fromStatus: row.status,
            toStatus: "CANCELLED",
            note: "Anulada por el cliente desde «Mi cuenta».",
          },
        });
        const { customer, ...appointment } = row;
        return {
          kind: "cancelled",
          appointment: toAppointment({ ...appointment, status: "CANCELLED" }),
          profile: customer,
        };
      });
    },

    async updateProfile(email, data) {
      const { count } = await prisma.customer.updateMany({ where: activeCustomer(email), data });
      return count === 1;
    },

    async joinClub(email, consent) {
      return prisma.$transaction(async (tx) => {
        const customer = await tx.customer.findFirst({
          where: activeCustomer(email),
          select: { id: true, clubJoinedAt: true },
        });
        if (!customer) return false;
        if (customer.clubJoinedAt) return true;
        await tx.customer.update({
          where: { id: customer.id },
          data: { clubJoinedAt: new Date() },
        });
        await tx.consentRecord.create({
          data: { purpose: "CLUB_MEMBERSHIP", customerId: customer.id, ...consent },
        });
        return true;
      });
    },

    async leaveClub(email) {
      const { count } = await prisma.customer.updateMany({
        where: activeCustomer(email),
        data: { clubJoinedAt: null },
      });
      return count === 1;
    },

    async deleteAccount(email, now, requestedBy = null) {
      return prisma.$transaction(async (tx) => {
        const customer = await tx.customer.findFirst({
          where: activeCustomer(email),
          select: { id: true },
        });
        if (customer) {
          const future = await tx.appointment.findMany({
            where: { customerId: customer.id, status: { in: [...ACTIVE] }, startsAt: { gt: now } },
            select: { id: true, status: true },
          });
          for (const appointment of future) {
            await tx.appointment.update({
              where: { id: appointment.id },
              data: { status: "CANCELLED", notes: null },
            });
            await tx.appointmentStatusChange.create({
              data: {
                appointmentId: appointment.id,
                fromStatus: appointment.status,
                toStatus: "CANCELLED",
                adminUserId: requestedBy?.adminUserId ?? null,
                note: requestedBy
                  ? "Datos del cliente suprimidos desde el panel."
                  : "Cuenta eliminada por el cliente.",
              },
            });
          }
          // Las citas se conservan sin datos personales (estadísticas); la ficha queda anónima.
          await tx.appointment.updateMany({
            where: { customerId: customer.id },
            data: { notes: null },
          });
          await tx.consentRecord.deleteMany({ where: { customerId: customer.id } });
          await tx.customer.update({
            where: { id: customer.id },
            data: {
              firstName: "Cliente",
              lastName: "eliminado",
              email: `eliminado-${customer.id}@anonimo.invalid`,
              phone: "",
              birthDate: null,
              clubJoinedAt: null,
              anonymizedAt: now,
            },
          });
        }
        await tx.customerSession.deleteMany({ where: { email } });
        await tx.customerLoginCode.deleteMany({ where: { email } });
        return true;
      });
    },
  };
}
