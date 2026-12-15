import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChallengeServiceList } from "@/components/challenge/challenge-service-list";
import { ShareProfileButton } from "@/components/challenge/share-profile-button";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ImageView } from "@/components/media/image-view";
import { ButtonLink } from "@/components/ui/button";
import { challengeProfileHref, routes } from "@/config/routes";
import { buildPageMetadata } from "@/lib/seo";
import {
  buildProfileView,
  getChallengeProfile,
  getChallengeProfiles,
} from "@/modules/challenge/challenge-repository";
import { getSiteData } from "@/modules/site/server";

/**
 * Página pública de cada perfil: es lo que se comparte (D3). Muestra el perfil y sus servicios,
 * nunca las respuestas de quien jugó, e invita a jugar.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return getChallengeProfiles().map((profile) => ({ perfil: profile.slug }));
}

export async function generateMetadata(
  props: PageProps<"/beauty-challenge/[perfil]">,
): Promise<Metadata> {
  const { perfil } = await props.params;
  const profile = getChallengeProfile(perfil);
  if (!profile) return {};
  const view = buildProfileView(profile, await getSiteData());
  const base = buildPageMetadata({
    title: `Perfil ${profile.name} del Beauty Challenge`,
    description: profile.summary,
    path: challengeProfileHref(profile.slug),
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      ...(view.image.src
        ? {
            images: [
              {
                url: view.image.src,
                width: view.image.source?.width,
                height: view.image.source?.height,
                alt: view.image.alt,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function ChallengeProfilePage(props: PageProps<"/beauty-challenge/[perfil]">) {
  const { perfil } = await props.params;
  const profile = getChallengeProfile(perfil);
  if (!profile) notFound();
  const view = buildProfileView(profile, await getSiteData());

  return (
    <>
      <PageHeader
        title={profile.name}
        breadcrumbs={[
          { name: "Beauty Challenge", path: routes.challenge.href },
          { name: profile.name, path: challengeProfileHref(profile.slug) },
        ]}
      >
        <p>Un resultado del Beauty Challenge de ELVOREA.</p>
      </PageHeader>

      <section aria-label={`Perfil ${profile.name}`} className="pb-24 lg:pb-32">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <ImageView
            image={view.image}
            sizes="(min-width: 1024px) 36vw, 90vw"
            priority
            className="arch mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none"
          />
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="text-lede text-ink-soft">{profile.summary}</p>
            <h2 className="text-subtitle mt-12 mb-4">Servicios recomendados</h2>
            <ChallengeServiceList services={view.services} />
            <div className="mt-10 flex flex-wrap items-start gap-4">
              <ButtonLink href={routes.challenge.href}>Haz tú el Beauty Challenge</ButtonLink>
              <ShareProfileButton
                path={challengeProfileHref(profile.slug)}
                profileName={profile.name}
              />
            </div>
            <p className="text-ink-soft mt-4 text-sm">
              Es un juego con reglas fijas, no un diagnóstico ni un consejo profesional.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
