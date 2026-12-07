import { customerAuthHandlers } from "@/modules/customer-auth/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = customerAuthHandlers.session;
