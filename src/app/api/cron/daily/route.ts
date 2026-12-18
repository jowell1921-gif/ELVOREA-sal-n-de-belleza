import { NextResponse } from "next/server";

import { getPrisma } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { reportError } from "@/lib/server/observability";
import { accountRepository } from "@/modules/account/server";
import { runDailyMaintenance } from "@/modules/maintenance/maintenance-service";
import { isAuthorizedCronRequest } from "@/modules/maintenance/retention";

/**
 * Tarea programada diaria (Vercel Cron, `vercel.json`; E-034): conservación de datos y actividad
 * de la base para que Supabase no pause el proyecto. Solo responde a Vercel (CRON_SECRET).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), getServerEnv().CRON_SECRET)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const report = await runDailyMaintenance(getPrisma(), accountRepository(), new Date());
    console.info("[elvorea] mantenimiento diario", report);
    return NextResponse.json({ ok: true, ...report });
  } catch (error) {
    reportError(error, { step: "cron-daily" });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
