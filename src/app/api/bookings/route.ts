import { bookingHandlers } from "@/modules/booking/server";

export const runtime = "nodejs";

export const POST = bookingHandlers.create;
