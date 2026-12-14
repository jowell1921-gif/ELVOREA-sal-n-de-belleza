import { siteUrl } from "@/lib/env";
import { reportError } from "@/lib/server/observability";
import { createAdvisorHandler } from "@/modules/advisor/advisor-http";
import { getAdvisorService } from "@/modules/advisor/server";

// Prisma (programa del Beauty Club) necesita el entorno Node.js, no Edge.
export const runtime = "nodejs";

export const POST = createAdvisorHandler({
  getService: getAdvisorService,
  siteUrl: siteUrl.origin,
  reportError,
});
