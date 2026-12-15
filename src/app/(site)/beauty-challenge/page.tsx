import Link from "next/link";

import { ChallengeGame } from "@/components/challenge/challenge-game";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { challengeProfileHref, routes } from "@/config/routes";
import { challengeRules } from "@/content/challenge";
import { buildPageMetadata } from "@/lib/seo";
import {
  buildProfileView,
  buildQuestionViews,
  getChallengeProfiles,
} from "@/modules/challenge/challenge-repository";
import { getSiteData } from "@/modules/site/server";

export const metadata = buildPageMetadata({
  title: "Beauty Challenge",
  description:
    "Seis preguntas visuales para descubrir qué estilo va contigo y qué servicios de ELVOREA te pueden gustar. Sin registro.",
  path: routes.challenge.href,
});

/**
 * Beauty Challenge (Fase 6). La página es estática: el servidor prepara preguntas y perfiles
 * (imágenes resueltas, precios de la carta) y el juego, en el navegador, solo gestiona el recorrido.
 */
export default async function BeautyChallengePage() {
  const data = await getSiteData();
  const questions = buildQuestionViews();
  const profiles = getChallengeProfiles().map((profile) => buildProfileView(profile, data));

  return (
    <>
      <PageHeader
        title="Beauty Challenge"
        breadcrumbs={[{ name: "Beauty Challenge", path: routes.challenge.href }]}
      >
        <p>
          Un juego rápido de imágenes: elige lo que más te guste y te diremos qué estilo encaja
          contigo y qué servicios de la carta te pueden interesar.
        </p>
      </PageHeader>

      <section aria-label="Juego" className="pb-24 lg:pb-32">
        <Container>
          <ChallengeGame questions={questions} profiles={profiles} />
        </Container>
      </section>

      <section aria-labelledby="rules-title" className="bg-cream-deep py-20 lg:py-24">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 id="rules-title" className="text-subtitle">
              Cómo se calcula el resultado
            </h2>
            <p className="text-ink-soft mt-4">
              Tus respuestas se quedan en tu navegador: no se envían ni se guardan. Si tienes dudas
              sobre tu pelo o tu piel, pregunta en el salón.
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <ol className="list-decimal space-y-3 pl-5">
              {challengeRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
            <p className="text-ink-soft mt-6">
              Los estilos, en orden:{" "}
              {getChallengeProfiles().map((profile, index, list) => (
                <span key={profile.slug}>
                  <Link
                    href={challengeProfileHref(profile.slug)}
                    className="text-ink underline underline-offset-4"
                  >
                    {profile.name}
                  </Link>
                  {index < list.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
