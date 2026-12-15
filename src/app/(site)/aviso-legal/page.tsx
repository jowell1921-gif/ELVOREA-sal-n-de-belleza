import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export function generateMetadata() {
  return legalPageMetadata("legalNotice");
}

export default function Page() {
  return <LegalPage documentKey="legalNotice" />;
}
