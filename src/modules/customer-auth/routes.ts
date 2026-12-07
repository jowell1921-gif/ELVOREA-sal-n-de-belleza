import "server-only";

import { siteUrl } from "@/lib/env";
import { reportError } from "@/lib/server/observability";

import { createCustomerAuthHandlers } from "./customer-auth-http";
import { getCustomerAuthService } from "./server";

/** Manejadores con las piezas reales, para los archivos `route.ts` de `src/app/api/customer/`. */
export const customerAuthHandlers = createCustomerAuthHandlers({
  getService: getCustomerAuthService,
  siteUrl: siteUrl.origin,
  reportError,
});
