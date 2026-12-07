import { siteUrl } from "@/lib/env";
import { reportError } from "@/lib/server/observability";
import { createContactHandler } from "@/modules/contact/contact-http";
import { getContactService } from "@/modules/contact/server";

// Prisma con el adaptador de PostgreSQL necesita el entorno Node.js (no Edge).
export const runtime = "nodejs";

export const POST = createContactHandler({
  getService: getContactService,
  siteUrl: siteUrl.origin,
  reportError,
});
