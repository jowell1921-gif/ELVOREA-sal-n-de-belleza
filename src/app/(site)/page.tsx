import { AdvisorTeaser } from "@/components/home/advisor-teaser";
import { BeautyClubTeaser } from "@/components/home/beauty-club-teaser";
import { ChallengeTeaser } from "@/components/home/challenge-teaser";
import { FeaturedServices } from "@/components/home/featured-services";
import { FinalCta } from "@/components/home/final-cta";
import { GalleryPreview } from "@/components/home/gallery-preview";
import { Hero } from "@/components/home/hero";
import { SalonIntro } from "@/components/home/salon-intro";
import { Testimonials } from "@/components/home/testimonials";
import { VisitUs } from "@/components/home/visit-us";
import { JsonLd } from "@/components/seo/json-ld";
import { buildBeautySalonJsonLd } from "@/lib/structured-data";
import { getSiteData } from "@/modules/site/server";

/** Home: página estática generada en la compilación (Server Components, sin datos dinámicos). */
export default async function HomePage() {
  return (
    <>
      <JsonLd data={buildBeautySalonJsonLd(await getSiteData())} />
      <Hero />
      <SalonIntro />
      <FeaturedServices />
      <GalleryPreview />
      <BeautyClubTeaser />
      <AdvisorTeaser />
      <Testimonials />
      <VisitUs />
      <ChallengeTeaser />
      <FinalCta />
    </>
  );
}
