import "server-only";

import { getPrisma } from "@/lib/server/db";

import { createAccountRepository } from "./account-repository";

/** Horas mínimas de antelación para que el cliente anule desde «Mi cuenta» (D3; editable). */
export const DEFAULT_CANCELLATION_HOURS = 24;

export const accountRepository = () => createAccountRepository(getPrisma());

export async function getCancellationHours(): Promise<number> {
  const settings = await getPrisma().salonSettings.findUnique({
    where: { id: 1 },
    select: { customerCancellationHours: true },
  });
  return settings?.customerCancellationHours ?? DEFAULT_CANCELLATION_HOURS;
}

export async function updateCancellationHours(hours: number): Promise<void> {
  await getPrisma().salonSettings.update({
    where: { id: 1 },
    data: { customerCancellationHours: hours },
  });
}
