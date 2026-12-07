import { rmSync } from "node:fs";

import { getTestDatabaseUrl, prepareTestDatabase } from "../db/test-database";
import { E2E_OUTBOX_DIR } from "./outbox";

/** Antes de arrancar la web: base de pruebas limpia y con los datos de la demo; buzón vacío. */
export default async function globalSetup() {
  rmSync(E2E_OUTBOX_DIR, { recursive: true, force: true });
  await prepareTestDatabase(getTestDatabaseUrl());
}
