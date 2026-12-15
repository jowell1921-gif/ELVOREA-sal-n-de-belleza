import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export function generateMetadata() {
  return legalPageMetadata("privacy");
}

export default function Page() {
  return <LegalPage documentKey="privacy" />;
}
