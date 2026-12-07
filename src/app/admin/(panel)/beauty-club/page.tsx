import type { Metadata } from "next";
import Link from "next/link";

import { BenefitForm, NewBenefitForm, ProgramForm, TiersForm } from "@/components/admin/club-forms";
import { routes } from "@/config/routes";
import { requireAdmin } from "@/modules/admin/guard";
import { getCancellationHours } from "@/modules/account/server";
import { clubRepository } from "@/modules/club/server";

export const metadata: Metadata = { title: "Beauty Club" };

/** Condiciones del Beauty Club (E-019): programa, niveles y beneficios. Solo el propietario. */
export default async function AdminClubPage() {
  await requireAdmin("club:manage");
  const [program, cancellationHours] = await Promise.all([
    clubRepository().getProgram({ approvedOnly: false }),
    getCancellationHours(),
  ]);

  if (!program) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-[2.5rem] leading-tight">Beauty Club</h1>
        <p className="text-ink-soft">
          El programa aún no está creado en la base de datos. Ejecuta <code>npm run db:seed</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-14">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Beauty Club</h1>
        <p className="text-ink-soft max-w-2xl">
          El nivel de cada cliente se calcula con sus citas completadas. Los beneficios en borrador
          no se publican: apruébalos solo cuando el salón los ofrezca de verdad.{" "}
          <Link href={routes.club.href} className="hover:text-bronze underline underline-offset-4">
            Ver la página pública
          </Link>
          .
        </p>
      </div>

      <section aria-labelledby="programa-title" className="space-y-6">
        <h2 id="programa-title" className="text-[1.375rem] font-medium">
          Condiciones
        </h2>
        <ProgramForm
          windowMonths={program.windowMonths}
          active={program.active}
          cancellationHours={cancellationHours}
        />
      </section>

      <section aria-labelledby="niveles-title" className="space-y-6">
        <h2 id="niveles-title" className="text-[1.375rem] font-medium">
          Niveles
        </h2>
        <TiersForm tiers={program.tiers} />
      </section>

      <section aria-labelledby="beneficios-title" className="space-y-10">
        <h2 id="beneficios-title" className="text-[1.375rem] font-medium">
          Beneficios
        </h2>
        {program.tiers.map((tier) => (
          <div key={tier.code} className="border-ink/15 space-y-6 border-t pt-6">
            <h3 className="font-display text-[1.75rem]">{tier.name}</h3>
            {tier.benefits.length === 0 ? (
              <p className="text-ink-soft">Este nivel todavía no tiene beneficios.</p>
            ) : (
              <ul className="space-y-8">
                {tier.benefits.map((benefit) => (
                  <li key={benefit.id}>
                    <BenefitForm benefit={benefit} />
                  </li>
                ))}
              </ul>
            )}
            <NewBenefitForm tierCode={tier.code} tierName={tier.name} />
          </div>
        ))}
      </section>
    </div>
  );
}
