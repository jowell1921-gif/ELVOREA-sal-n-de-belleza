import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export function generateMetadata() {
  return legalPageMetadata("cookies");
}

export default function Page() {
  return <LegalPage documentKey="cookies" />;
}
