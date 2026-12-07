import { LegalPage, legalPageMetadata } from "@/components/legal/legal-page";

export const metadata = legalPageMetadata("cookies");

export default function Page() {
  return <LegalPage documentKey="cookies" />;
}
