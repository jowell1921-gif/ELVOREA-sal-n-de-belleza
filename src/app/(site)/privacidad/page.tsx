import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export const metadata = legalPageMetadata("privacy");

export default function Page() {
  return <LegalPage documentKey="privacy" />;
}
