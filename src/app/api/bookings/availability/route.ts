import { bookingHandlers } from "@/modules/booking/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = bookingHandlers.availability;
