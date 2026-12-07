import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "@/generated/prisma/client";

import { getServerEnv } from "./env";

/**
 * Crea un cliente de Prisma con su propio pool de conexiones. En Supabase, DATABASE_URL apunta al
 * pooler (Supavisor): el pool local es pequeño porque cada función serverless mantiene el suyo.
 */
export function createPrismaClient(connectionString: string, maxConnections = 3): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: maxConnections,
      // Un error rápido es mejor que una petición esperando una conexión indefinidamente.
      connectionTimeoutMillis: 10_000,
    }),
  });
}

/** Huella del modelo de datos del cliente generado: cambia solo al regenerarlo. */
const SCHEMA_FINGERPRINT = Object.entries(Prisma)
  .filter(([key]) => key.endsWith("ScalarFieldEnum"))
  .map(([key, value]) => `${key}:${Object.keys(value as object).join(",")}`)
  .sort()
  .join("|");

// Un único cliente por proceso. En desarrollo se guarda en `globalThis` para que la recarga en
// caliente no abra un pool nuevo en cada cambio; si el esquema cambia (nueva migración y
// `prisma generate`), se sustituye por uno que conozca las tablas nuevas.
const globalForPrisma = globalThis as unknown as {
  elvoreaPrisma?: { client: PrismaClient; fingerprint: string };
};

export function getPrisma(): PrismaClient {
  if (globalForPrisma.elvoreaPrisma?.fingerprint !== SCHEMA_FINGERPRINT) {
    globalForPrisma.elvoreaPrisma = {
      client: createPrismaClient(getServerEnv().DATABASE_URL),
      fingerprint: SCHEMA_FINGERPRINT,
    };
  }
  return globalForPrisma.elvoreaPrisma.client;
}
