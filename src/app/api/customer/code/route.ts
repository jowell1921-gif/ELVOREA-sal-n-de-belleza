import { customerAuthHandlers } from "@/modules/customer-auth/routes";

export const runtime = "nodejs";

export const POST = customerAuthHandlers.requestCode;
