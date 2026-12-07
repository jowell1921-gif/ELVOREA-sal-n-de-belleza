import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export const metadata = legalPageMetadata("legalNotice");

export default function Page() {
  return <LegalPage documentKey="legalNotice" />;
}
