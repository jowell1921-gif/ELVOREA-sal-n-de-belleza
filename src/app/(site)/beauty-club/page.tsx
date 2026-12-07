import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SalonImage } from "@/components/media/salon-image";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { CLUB_DEFAULT_WINDOW_MONTHS, clubTiers } from "@/content/club";
import { reportError } from "@/lib/server/observability";
import { buildPageMetadata } from "@/lib/seo";
import { ACCOUNT_PATH } from "@/modules/account/account-schemas";
import { clubRepository } from "@/modules/club/server";

export const metadata = buildPageMetadata({
  title: "Beauty Club",
  description:
    "El programa de fidelización de ELVOREA: tu nivel sube con tus visitas, sin puntos ni cuotas. Niveles Essential, Premium y VIP.",
  path: routes.club.href,
});

/**
 * Datos vivos del panel (D5). Se regenera al guardar en el panel (revalidatePath) y, como red de
 * seguridad, cada hora.
 */
export const revalidate = 3600;

type PublicTier = {
  code: string;
  name: string;
  description: string;
  minVisits: number;
  benefits: { id: string; title: string; description: string }[];
};

/** Programa publicado. Si la base de datos no responde, los niveles de partida sin beneficios. */
async function loadProgram(): Promise<{
  windowMonths: number;
  tiers: PublicTier[];
  live: boolean;
}> {
  try {
    const program = await clubRepository().getProgram({ approvedOnly: true });
    if (program && program.active) return { ...program, live: true };
  } catch (error) {
    reportError(error, { step: "club.publicPage" });
  }
  return {
    windowMonths: CLUB_DEFAULT_WINDOW_MONTHS,
    tiers: clubTiers.map((tier) => ({ ...tier, benefits: [] })),
    live: false,
  };
}

export default async function BeautyClubPage() {
  const { windowMonths, tiers, live } = await loadProgram();
  const visits = (count: number) => `${count} ${count === 1 ? "visita" : "visitas"}`;

  return (
    <>
      <PageHeader
        title="Beauty Club"
        breadcrumbs={[{ name: "Beauty Club", path: routes.club.href }]}
      >
        <p>
          Una membresía que avanza con tus visitas, no con puntos. Sin cuotas ni nada que canjear:
          cuanto más constante eres, más alto es tu nivel.
        </p>
      </PageHeader>

      {live ? null : (
        <Container>
          <p role="status" className="border-sand mb-12 max-w-2xl rounded-sm border p-4">
            Ahora mismo no podemos mostrar los beneficios actualizados. Estos son los niveles del
            programa; vuelve a intentarlo en unos minutos.
          </p>
        </Container>
      )}

      <section
        aria-labelledby="niveles-title"
        className="theme-dark bg-ink text-cream py-20 lg:py-28"
      >
        <Container>
          <h2 id="niveles-title" className="font-display text-title max-w-2xl">
            Tres niveles, una sola regla: volver
          </h2>
          <p className="text-cream/75 mt-5 max-w-2xl">
            Cuentan las visitas completadas en los últimos {windowMonths} meses. Al llegar a cada
            umbral subes de nivel automáticamente.
          </p>

          <ol className="mt-14">
            {tiers.map((tier, index) => (
              <li
                key={tier.code}
                className="reveal border-cream/15 grid gap-x-10 gap-y-6 border-t py-10 last:border-b md:grid-cols-[4.5rem_1fr_1.2fr]"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-champagne text-[3.25rem] leading-none"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-display text-subtitle">{tier.name}</h3>
                  <p className="text-champagne mt-1 text-sm">
                    {tier.minVisits === 0
                      ? "Desde el primer día"
                      : `Desde ${visits(tier.minVisits)} en ${windowMonths} meses`}
                  </p>
                  <p className="text-cream/75 mt-4 max-w-md">{tier.description}</p>
                </div>
                {tier.benefits.length > 0 ? (
                  <ul className="space-y-4">
                    {tier.benefits.map((benefit) => (
                      <li key={benefit.id} className="border-cream/25 border-l pl-4">
                        <p>{benefit.title}</p>
                        <p className="text-cream/65 text-[0.9375rem]">{benefit.description}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-cream/60 self-center text-[0.9375rem]">
                    El salón está preparando los beneficios de este nivel.
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="grid gap-14 py-20 lg:grid-cols-12 lg:gap-10 lg:py-28">
        <section aria-labelledby="como-title" className="lg:col-span-7">
          <h2 id="como-title" className="font-display text-title">
            Cómo funciona
          </h2>
          <dl className="mt-10 space-y-8">
            <div className="reveal">
              <dt className="font-medium">¿Cómo me uno?</dt>
              <dd className="text-ink-soft mt-2 max-w-xl">
                Entra en «Mi cuenta» con el correo con el que reservas y pulsa «Unirme al Beauty
                Club». Es gratis y puedes salir cuando quieras.
              </dd>
            </div>
            <div className="reveal">
              <dt className="font-medium">¿Qué cuenta como visita?</dt>
              <dd className="text-ink-soft mt-2 max-w-xl">
                Cada cita que el salón marca como completada. Las anuladas o a las que no se acude
                no cuentan.
              </dd>
            </div>
            <div className="reveal">
              <dt className="font-medium">¿Puedo bajar de nivel?</dt>
              <dd className="text-ink-soft mt-2 max-w-xl">
                Las visitas cuentan durante {windowMonths} meses. En «Mi cuenta» verás hasta qué
                fecha mantienes tu nivel aunque no vuelvas; cada visita nueva la amplía.
              </dd>
            </div>
            <div className="reveal">
              <dt className="font-medium">¿Tiene descuentos?</dt>
              <dd className="text-ink-soft mt-2 max-w-xl">
                Los beneficios los decide el salón y solo se publican aquí cuando están aprobados.
                ELVOREA es una web de demostración: ningún beneficio es real.
              </dd>
            </div>
          </dl>
          <div className="mt-12 flex flex-wrap gap-3">
            <ButtonLink href={ACCOUNT_PATH}>Unirme desde Mi cuenta</ButtonLink>
            <ButtonLink href={routes.booking.href} variant="outline">
              Reservar una cita
            </ButtonLink>
          </div>
        </section>
        <SalonImage
          imageKey="beauty.club"
          sizes="(min-width: 1024px) 35vw, 100vw"
          className="reveal arch max-w-md lg:col-span-4 lg:col-start-9 lg:self-center"
        />
      </Container>
    </>
  );
}
