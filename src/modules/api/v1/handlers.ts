import "server-only";

import type { z } from "zod";

import { challengeProfileHref, routes } from "@/config/routes";
import { ADVISOR_NAME, advisorNotice, advisorSuggestions, advisorWelcome } from "@/content/advisor";
import { challengeRules } from "@/content/challenge";
import { CLUB_DEFAULT_WINDOW_MONTHS } from "@/content/club";
import type { ImageKey } from "@/content/images";
import { PRIVACY_POLICY_VERSION } from "@/content/legal";
import { salon } from "@/content/salon";
import { siteUrl } from "@/lib/env";
import { resolveImage, type ResolvedImage } from "@/lib/images";
import type { AccountAppointment } from "@/modules/account/account-repository";
import {
  canCancel,
  cancelAccountAppointment,
  deleteAccount,
  getAccountView,
  joinAccountClub,
  leaveAccountClub,
  updateAccountProfile,
} from "@/modules/account/account-service";
import { getCancellationHours } from "@/modules/account/server";
import { bookingReference, MAX_UPCOMING_APPOINTMENTS } from "@/modules/booking/booking-api";
import { getBookingService } from "@/modules/booking/server";
import { minutesToTime, toLocalDate, toLocalMinutes } from "@/modules/booking/zoned-time";
import { ADVISOR_MAX_HISTORY, ADVISOR_MAX_QUESTION_CHARS } from "@/modules/advisor/advisor-api";
import { getAdvisorService } from "@/modules/advisor/server";
import { getCatalog } from "@/modules/catalog/catalog-repository";
import {
  getChallengeProfiles,
  getChallengeQuestions,
  getProfileServices,
  scoreAnswers,
} from "@/modules/challenge/challenge-repository";
import { clubRepository } from "@/modules/club/server";
import { getContactService } from "@/modules/contact/server";
import { LOGIN_CODE_TTL_MINUTES } from "@/modules/customer-auth/customer-auth-api";
import { getCustomerAuthService } from "@/modules/customer-auth/server";
import { getGalleryCategories, getGalleryEntries } from "@/modules/gallery/gallery-repository";
import { getSiteData } from "@/modules/site/server";
import { getProfessionals } from "@/modules/team/team-repository";

import { ApiError } from "../errors";
import { apiJson, apiNoContent, parseOrThrow, rateLimited, type ApiContext } from "../http";
import type * as contract from "./contract";
import {
  advisorAskSchema,
  availabilityQuery,
  challengeResultRequestSchema,
  contactMessageSchema,
  createBookingSchema,
  joinClubSchema,
  requestCodeSchema,
  updateProfileSchema,
  verifyCodeSchema,
} from "./contract";

/**
 * Operaciones de /api/v1 (E-021). Solo traducen entre HTTP y los servicios que ya usa la web: las
 * reglas de negocio no se repiten aquí. Cada respuesta tiene la forma de su esquema en `contract.ts`.
 */

type Out<S extends z.ZodType> = z.input<S>;

const absolute = (path: string) => new URL(path, siteUrl).toString();

function image(key: ImageKey): Out<typeof contract.imageSchema> {
  return published(resolveImage(key));
}

function published(resolved: ResolvedImage): Out<typeof contract.imageSchema> {
  if (!resolved.src) return null;
  return {
    url: absolute(resolved.src),
    width: resolved.width,
    height: resolved.height,
    alt: resolved.alt,
  };
}

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

// ─── Público ─────────────────────────────────────────────────────────────────────────────────

export async function getSalon(): Promise<Response> {
  const { salon } = await getSiteData();
  const body: Out<typeof contract.salonSchema> = {
    name: salon.name,
    isDemo: salon.isDemo,
    demoNotice: `${salon.name} no es un salón real: precios, equipo, opiniones y datos de contacto son ficticios.`,
    timezone: salon.timezone,
    address: { ...salon.address },
    geo: { ...salon.geo },
    contact: { phone: salon.phoneDisplay, whatsapp: salon.whatsappDisplay, email: salon.email },
    openingHours: salon.openingHours.map((entry) => ({
      weekday: WEEKDAYS.indexOf(entry.day) + 1,
      ranges: entry.ranges.map((range) => ({ ...range })),
    })),
    booking: {
      customerCancellationHours: await getCancellationHours(),
      maxUpcomingAppointments: MAX_UPCOMING_APPOINTMENTS,
    },
    legal: {
      privacyPolicyVersion: PRIVACY_POLICY_VERSION,
      privacyUrl: absolute(routes.privacy.href),
      cookiesUrl: absolute(routes.cookies.href),
      legalNoticeUrl: absolute(routes.legalNotice.href),
    },
  };
  return apiJson(body, { cache: "public" });
}

export async function getServices(): Promise<Response> {
  const data = await getSiteData();
  const body: Out<typeof contract.catalogSchema> = {
    categories: getCatalog(data).map((category) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      image: image(category.imageKey as ImageKey),
      services: category.services.map((service) => ({
        slug: service.slug,
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        priceCents: service.priceCents,
        priceFrom: service.priceFrom,
        featured: service.featured,
        professionalSlugs: [...service.professionalSlugs],
      })),
    })),
  };
  return apiJson(body, { cache: "public" });
}

export async function getProfessionalList(): Promise<Response> {
  const data = await getSiteData();
  const catalog = getCatalog(data).flatMap((category) => category.services);
  const body: Out<typeof contract.professionalsSchema> = {
    professionals: getProfessionals(data).map((professional) => ({
      slug: professional.slug,
      name: professional.name,
      specialty: professional.specialty,
      bio: professional.bio,
      yearsOfExperience: professional.yearsOfExperience,
      serviceSlugs: catalog
        .filter((service) => service.professionalSlugs.includes(professional.slug))
        .map((service) => service.slug),
      image: image(professional.imageKey as ImageKey),
    })),
  };
  return apiJson(body, { cache: "public" });
}

export async function getGallery(): Promise<Response> {
  const body: Out<typeof contract.gallerySchema> = {
    categories: getGalleryCategories().map(({ slug, label }) => ({ slug, label })),
    // Solo las imágenes publicadas: la app no muestra huecos vacíos.
    items: getGalleryEntries().flatMap((entry) => {
      const picture = published(entry.image);
      return picture
        ? [{ id: entry.id, category: entry.category, caption: entry.caption, image: picture }]
        : [];
    }),
  };
  return apiJson(body, { cache: "public" });
}

export async function getClubProgram(): Promise<Response> {
  const program = await clubRepository().getProgram({ approvedOnly: true });
  const body: Out<typeof contract.clubProgramSchema> = program
    ? {
        active: program.active,
        windowMonths: program.windowMonths,
        tiers: program.tiers.map((tier) => ({
          code: tier.code,
          name: tier.name,
          description: tier.description,
          minVisits: tier.minVisits,
          benefits: tier.benefits.map(({ id, title, description }) => ({ id, title, description })),
        })),
      }
    : { active: false, windowMonths: CLUB_DEFAULT_WINDOW_MONTHS, tiers: [] };
  return apiJson(body, { cache: "public" });
}

// ─── Beauty Challenge ────────────────────────────────────────────────────────────────────────

export async function getChallenge(): Promise<Response> {
  const challengeData = await getSiteData();
  const body: Out<typeof contract.challengeSchema> = {
    rules: [...challengeRules],
    questions: getChallengeQuestions().map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        visual:
          option.visual.kind === "image"
            ? { kind: "image" as const, image: image(option.visual.imageKey as ImageKey) }
            : { kind: "swatch" as const, colors: [...option.visual.colors] },
        points: Object.fromEntries(
          Object.entries(option.points).filter(
            (entry): entry is [string, number] => entry[1] !== undefined,
          ),
        ),
      })),
    })),
    profiles: getChallengeProfiles().map((profile) => ({
      slug: profile.slug,
      name: profile.name,
      summary: profile.summary,
      shareUrl: absolute(challengeProfileHref(profile.slug)),
      image: image(profile.imageKey as ImageKey),
      services: getProfileServices(profile, challengeData).map((service) => ({
        slug: service.slug,
        name: service.name,
        durationMinutes: service.durationMinutes,
        priceCents: service.priceCents,
        priceFrom: service.priceFrom,
      })),
    })),
  };
  return apiJson(body, { cache: "public" });
}

const CHALLENGE_ERRORS = {
  incomplete: "Falta la respuesta de alguna pregunta.",
  "unknown-question": "Hay una pregunta que no existe.",
  "unknown-option": "Hay una respuesta que no existe.",
} as const;

export async function getChallengeResult(context: ApiContext): Promise<Response> {
  const { answers } = await context.body(challengeResultRequestSchema);
  const outcome = scoreAnswers(answers);
  if (!outcome.ok) {
    throw new ApiError("VALIDATION_FAILED", CHALLENGE_ERRORS[outcome.error], {
      issues: [{ path: ["answers"], message: CHALLENGE_ERRORS[outcome.error] }],
    });
  }
  const body: Out<typeof contract.challengeResultSchema> = {
    profile: outcome.profile,
    scores: outcome.scores,
    reasons: outcome.reasons,
  };
  return apiJson(body);
}

// ─── Acceso ──────────────────────────────────────────────────────────────────────────────────

export async function requestCode(context: ApiContext): Promise<Response> {
  const { email } = await context.body(requestCodeSchema);
  const result = await getCustomerAuthService("app").requestCode({
    body: { email },
    ip: context.ip,
  });
  switch (result.status) {
    case "sent": {
      const body: Out<typeof contract.requestCodeResponseSchema> = {
        sent: true,
        expiresInMinutes: LOGIN_CODE_TTL_MINUTES,
      };
      return apiJson(body, { status: 202 });
    }
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    case "invalid":
      throw new ApiError("VALIDATION_FAILED", "El correo no es válido.");
    default:
      throw new ApiError("INTERNAL_ERROR", "No se ha podido enviar el código.");
  }
}

export async function verifyCode(context: ApiContext): Promise<Response> {
  const body = await context.body(verifyCodeSchema);
  const result = await getCustomerAuthService("app").verifyCode({ body, ip: context.ip });
  switch (result.status) {
    case "verified": {
      if (!result.session) throw new ApiError("INTERNAL_ERROR", "Sesión no creada.");
      const session: Out<typeof contract.sessionSchema> = {
        token: result.session.token,
        expiresAt: result.session.expiresAt.toISOString(),
        email: body.email,
      };
      return apiJson(session);
    }
    case "wrongCode":
      throw new ApiError("WRONG_CODE", "El código no es correcto.");
    case "expired":
      throw new ApiError("CODE_EXPIRED", "No hay ningún código vigente para este correo.");
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    case "invalid":
      throw new ApiError("VALIDATION_FAILED", "Correo o código no válidos.");
    default:
      throw new ApiError("INTERNAL_ERROR", "No se ha podido verificar el código.");
  }
}

export async function signOut(context: ApiContext): Promise<Response> {
  await getCustomerAuthService("app").signOut(context.bearerToken);
  return apiNoContent();
}

// ─── Reservas ────────────────────────────────────────────────────────────────────────────────

export async function getAvailability(context: ApiContext): Promise<Response> {
  const query = Object.fromEntries(new URL(context.request.url).searchParams);
  parseOrThrow(availabilityQuery, query);
  const result = await getBookingService().getAvailability({ query, ip: context.ip });
  switch (result.status) {
    case "ok": {
      const body: Out<typeof contract.availabilitySchema> = {
        window: result.window,
        days: result.days,
      };
      return apiJson(body);
    }
    case "unavailable":
      throw new ApiError("SERVICE_UNAVAILABLE", "El servicio o el profesional no se reservan.");
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    case "invalid":
      throw new ApiError("VALIDATION_FAILED", "Consulta no válida.");
    default:
      throw new ApiError("INTERNAL_ERROR", "No se ha podido calcular la disponibilidad.");
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function createBooking(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  const idempotencyKey = context.request.headers.get("idempotency-key")?.trim() ?? "";
  if (!UUID.test(idempotencyKey)) {
    throw new ApiError("IDEMPOTENCY_KEY_REQUIRED", "Falta la cabecera Idempotency-Key (UUID).");
  }
  const data = await context.body(createBookingSchema);
  const result = await getBookingService().createBooking({
    body: { ...data, idempotencyKey },
    sessionEmail: email,
    ip: context.ip,
  });
  switch (result.status) {
    case "created": {
      if (!result.booking) throw new ApiError("INTERNAL_ERROR", "Reserva sin resumen.");
      const body: Out<typeof contract.bookingCreatedSchema> = { booking: result.booking };
      return apiJson(body, { status: 201 });
    }
    case "slotTaken":
      throw new ApiError("SLOT_TAKEN", "La hora ya no está libre.");
    case "customerOverlap":
      throw new ApiError("CUSTOMER_OVERLAP", "Ya tienes otra cita a esa hora.");
    case "limitReached":
      throw new ApiError("BOOKING_LIMIT_REACHED", "Límite de citas futuras alcanzado.", {
        maxUpcomingAppointments: MAX_UPCOMING_APPOINTMENTS,
      });
    case "unavailable":
      throw new ApiError("SERVICE_UNAVAILABLE", "El servicio o el profesional no se reservan.");
    case "unauthenticated":
      throw new ApiError("SESSION_EXPIRED", "La sesión no es válida o ha caducado.");
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    case "invalid":
      throw new ApiError("VALIDATION_FAILED", "La reserva no es válida.");
    default:
      throw new ApiError("INTERNAL_ERROR", "No se ha podido crear la reserva.");
  }
}

// ─── Mi cuenta ───────────────────────────────────────────────────────────────────────────────

function appointmentDto(
  appointment: AccountAppointment,
  now: Date,
  cutoffHours: number,
): Out<typeof contract.cancelledSchema>["appointment"] {
  const active = appointment.status === "PENDING" || appointment.status === "CONFIRMED";
  return {
    id: appointment.id,
    reference: bookingReference(appointment.id),
    status: appointment.status,
    serviceName: appointment.serviceName,
    professionalName: appointment.professionalName,
    startsAt: appointment.startsAt.toISOString(),
    date: toLocalDate(appointment.startsAt, salon.timezone),
    time: minutesToTime(toLocalMinutes(appointment.startsAt, salon.timezone)),
    durationMinutes: appointment.durationMinutes,
    priceCents: appointment.priceCents,
    priceFrom: appointment.priceFrom,
    cancellable: active && canCancel(appointment, now, cutoffHours),
  };
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const benefitDto = ({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description: string;
}) => ({
  id,
  title,
  description,
});

export async function getMe(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  const now = new Date();
  const view = await getAccountView(email, now);
  if (!view) {
    const empty: Out<typeof contract.meSchema> = {
      email,
      profile: null,
      upcoming: [],
      history: [],
      cancellationHours: await getCancellationHours(),
      club: null,
    };
    return apiJson(empty);
  }
  const { profile, club, cancellationHours } = view;
  const membership = club?.membership;
  const body: Out<typeof contract.meSchema> = {
    email,
    profile: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      phone: profile.phone,
      birthDate: profile.birthDate ? isoDay(profile.birthDate) : null,
    },
    upcoming: view.upcoming.map((item) => appointmentDto(item, now, cancellationHours)),
    history: view.history.map((item) => appointmentDto(item, now, cancellationHours)),
    cancellationHours,
    club:
      club && membership
        ? {
            programActive: club.program.active,
            member: !!profile.clubJoinedAt,
            joinedAt: profile.clubJoinedAt?.toISOString() ?? null,
            windowMonths: club.program.windowMonths,
            visitsInWindow: membership.visitsInWindow,
            tier: membership.tier
              ? { code: membership.tier.code, name: membership.tier.name }
              : null,
            next: membership.next
              ? {
                  code: membership.next.tier.code,
                  name: membership.next.tier.name,
                  remainingVisits: membership.next.remaining,
                  progress: membership.next.progress,
                }
              : null,
            reviewDate: membership.reviewDate
              ? toLocalDate(membership.reviewDate, salon.timezone)
              : null,
            tiers: club.program.tiers.map(({ code, name, description, minVisits }) => ({
              code,
              name,
              description,
              minVisits,
            })),
            benefits: club.benefits.map(benefitDto),
            nextTierBenefits: club.nextTierBenefits.map(benefitDto),
          }
        : null,
  };
  return apiJson(body);
}

export async function updateMe(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  const input = await context.body(updateProfileSchema);
  const result = await updateAccountProfile(email, input);
  if (result.kind === "invalid") {
    throw new ApiError("VALIDATION_FAILED", "Hay campos no válidos.", { issues: result.issues });
  }
  if (result.kind === "noProfile") throw noProfile();
  return getMe(context);
}

export async function deleteMe(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  await deleteAccount(email);
  return apiNoContent();
}

export async function cancelAppointment(context: ApiContext, id: string): Promise<Response> {
  const email = await context.requireEmail();
  if (!UUID.test(id)) throw new ApiError("APPOINTMENT_NOT_FOUND", "No existe esa cita.");
  const result = await cancelAccountAppointment(email, id);
  switch (result.kind) {
    case "cancelled": {
      const body: Out<typeof contract.cancelledSchema> = {
        appointment: appointmentDto(result.appointment, new Date(), 0),
      };
      return apiJson(body);
    }
    case "notFound":
      throw new ApiError("APPOINTMENT_NOT_FOUND", "No existe esa cita.");
    case "notActive":
      throw new ApiError("APPOINTMENT_NOT_ACTIVE", "La cita ya no está activa.");
    case "tooLate":
      throw new ApiError("CANCELLATION_TOO_LATE", "Fuera del plazo de anulación.", {
        cutoffHours: result.cutoffHours,
      });
  }
}

const noProfile = () =>
  new ApiError("NO_CUSTOMER_PROFILE", "Este correo todavía no tiene ninguna reserva.");

export async function joinClub(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  await context.body(joinClubSchema);
  if (!(await joinAccountClub(email, context.ip))) throw noProfile();
  return getMe(context);
}

export async function leaveClub(context: ApiContext): Promise<Response> {
  const email = await context.requireEmail();
  if (!(await leaveAccountClub(email))) throw noProfile();
  return getMe(context);
}

// ─── Contacto ────────────────────────────────────────────────────────────────────────────────

export async function sendContactMessage(context: ApiContext): Promise<Response> {
  const data = await context.body(contactMessageSchema);
  const result = await getContactService("app").submit({ body: data, ip: context.ip });
  switch (result.status) {
    case "success": {
      const body: Out<typeof contract.contactReceivedSchema> = { received: true };
      return apiJson(body, { status: 202 });
    }
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    case "invalid":
      throw new ApiError("VALIDATION_FAILED", "El mensaje no es válido.");
    default:
      throw new ApiError("INTERNAL_ERROR", "No se ha podido enviar el mensaje.");
  }
}

// ─── Beauty Advisor ──────────────────────────────────────────────────────────────────────────

export async function getAdvisor(): Promise<Response> {
  const body: Out<typeof contract.advisorInfoSchema> = {
    name: ADVISOR_NAME,
    welcome: advisorWelcome,
    suggestions: [...advisorSuggestions],
    notice: advisorNotice,
    aiAvailable: getAdvisorService("app").aiAvailable,
    limits: { maxQuestionChars: ADVISOR_MAX_QUESTION_CHARS, maxHistory: ADVISOR_MAX_HISTORY },
  };
  return apiJson(body);
}

export async function askAdvisor(context: ApiContext): Promise<Response> {
  const data = await context.body(advisorAskSchema);
  const result = await getAdvisorService("app").ask({ body: data, ip: context.ip });
  switch (result.status) {
    case "success": {
      const body: Out<typeof contract.advisorReplySchema> = {
        reply: result.reply,
        mode: result.mode,
        links: result.links,
      };
      return apiJson(body);
    }
    case "rateLimited":
      throw rateLimited(result.retryAfter);
    default:
      throw new ApiError("VALIDATION_FAILED", "La conversación no es válida.");
  }
}
