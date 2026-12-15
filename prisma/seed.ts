/**
 * Carga los datos de la demo en la base de datos desde `src/content/` (E-011, E-030).
 * Idempotente: se puede ejecutar varias veces. Uso: `npm run db:seed` (tras `npm run db:deploy`).
 *
 * Desde la Fase 8 el salón, el horario, la carta y el equipo se editan en el panel, así que:
 * - `npm run db:seed`: solo CREA lo que falte. Nunca pisa lo editado en el panel.
 * - `npm run db:seed -- --reset`: vuelve a dejar salón, horario, carta y equipo como el contenido
 *   de partida (lo usan las pruebas; en local, borra lo editado en el panel).
 * - Horario de cada profesional: solo se crea si todavía no tiene.
 * - Beauty Club: crea el programa, los niveles y los beneficios en borrador solo la primera vez.
 * - No crea clientes, citas ni usuarios del panel.
 */
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { buildSeedData } from "../src/modules/setup/seed-data";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // Archivo ausente: las variables pueden venir del entorno.
  }
}

const connectionString = process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"];
if (!connectionString) {
  console.error("✖ Falta DATABASE_URL (o DIRECT_URL) en .env.local");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 2 }) });

/** `--reset`: sincroniza con el contenido de partida (pisa lo editado en el panel). */
const RESET = process.argv.includes("--reset");

async function main() {
  const data = buildSeedData();

  await prisma.$transaction(
    async (tx) => {
      await tx.salonSettings.upsert({
        where: { id: 1 },
        create: { id: 1, ...data.settings },
        update: RESET ? data.settings : {},
      });

      if (RESET) await tx.businessHours.deleteMany();
      if ((await tx.businessHours.count()) === 0)
        await tx.businessHours.createMany({
          data: data.businessHours.map(({ weekday, startsAt, endsAt }) => ({
            weekday,
            opensAt: startsAt,
            closesAt: endsAt,
          })),
        });

      const categoryIds = new Map<string, string>();
      for (const category of data.categories) {
        const { id } = await tx.serviceCategory.upsert({
          where: { slug: category.slug },
          create: category,
          update: RESET ? { ...category, active: true } : {},
          select: { id: true },
        });
        categoryIds.set(category.slug, id);
      }

      const professionalIds = new Map<string, string>();
      for (const professional of data.professionals) {
        const { id } = await tx.professional.upsert({
          where: { slug: professional.slug },
          create: professional,
          update: RESET ? { ...professional, active: true } : {},
          select: { id: true },
        });
        professionalIds.set(professional.slug, id);

        if (RESET) {
          await tx.professionalSchedule.deleteMany({ where: { professionalId: id } });
          await tx.timeOff.deleteMany({ where: { professionalId: id } });
        }
        const hasSchedule = await tx.professionalSchedule.count({ where: { professionalId: id } });
        if (hasSchedule === 0) {
          await tx.professionalSchedule.createMany({
            data: data.defaultSchedule.map((range) => ({ professionalId: id, ...range })),
          });
        }
      }

      for (const { categorySlug, professionalSlugs, ...service } of data.services) {
        const categoryId = categoryIds.get(categorySlug);
        if (!categoryId) throw new Error(`Categoría inexistente: ${categorySlug}`);
        const existing = await tx.service.findUnique({
          where: { slug: service.slug },
          select: { id: true },
        });
        if (existing && !RESET) continue;
        const { id: serviceId } = await tx.service.upsert({
          where: { slug: service.slug },
          create: { ...service, categoryId },
          update: { ...service, categoryId, active: true },
          select: { id: true },
        });
        // Los profesionales de cada servicio se sustituyen por los del contenido.
        await tx.professionalService.deleteMany({ where: { serviceId } });
        await tx.professionalService.createMany({
          data: professionalSlugs.map((slug) => {
            const professionalId = professionalIds.get(slug);
            if (!professionalId) throw new Error(`Profesional inexistente: ${slug}`);
            return { professionalId, serviceId };
          }),
        });
      }

      // Categorías retiradas del contenido (p. ej. «Barbería», E-026): se borran si ya no tienen
      // servicios. Con servicios, `onDelete: Restrict` impide perderlos sin querer.
      if (RESET) {
        // Con --reset, lo creado en el panel que no esté en el contenido se borra si no tiene citas
        // y, si las tiene, se retira de la web (D2: el historial no se pierde).
        await tx.service.deleteMany({
          where: {
            slug: { notIn: data.services.map((service) => service.slug) },
            appointments: { none: {} },
          },
        });
        await tx.professional.deleteMany({
          where: {
            slug: { notIn: data.professionals.map((person) => person.slug) },
            appointments: { none: {} },
            adminUser: null,
          },
        });
        await tx.service.updateMany({
          where: { slug: { notIn: data.services.map((service) => service.slug) } },
          data: { active: false },
        });
        await tx.professional.updateMany({
          where: { slug: { notIn: data.professionals.map((person) => person.slug) } },
          data: { active: false },
        });
        await tx.closureDay.deleteMany();
      }
      await tx.serviceCategory.deleteMany({
        where: {
          slug: { notIn: data.categories.map((category) => category.slug) },
          services: { none: {} },
        },
      });

      await tx.membershipProgram.upsert({
        where: { id: 1 },
        create: { id: 1, windowMonths: data.club.windowMonths },
        update: {},
      });
      for (const tier of data.club.tiers) {
        await tx.membershipTier.upsert({ where: { code: tier.code }, create: tier, update: {} });
      }
      if ((await tx.benefit.count()) === 0) {
        await tx.benefit.createMany({ data: data.club.benefits });
      }
    },
    // Margen amplio: contra Supabase cada consulta cruza la red.
    { timeout: 60_000 },
  );

  if (RESET) console.log("↺ Modo --reset: sincronizado con el contenido de partida.");
  console.log(
    `✔ Datos de la demo cargados: ${data.categories.length} categorías, ${data.services.length} servicios, ${data.professionals.length} profesionales.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("✖ No se han podido cargar los datos:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
