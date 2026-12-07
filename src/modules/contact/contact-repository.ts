import type { PrismaClient } from "@/generated/prisma/client";
import type { ContactTopic } from "@/generated/prisma/enums";

import { contactTopics, type ContactData } from "./contact-schema";

/** Datos para guardar un mensaje junto con la prueba de su consentimiento. */
export interface NewContactMessage {
  name: string;
  email: string;
  phone?: string;
  topic: ContactData["topic"];
  message: string;
  dedupeKey: string;
  consent: { policyVersion: string; ipHash: string | null };
}

/** Persistencia de mensajes. La lógica depende de esta interfaz, no de Prisma (se prueba sin BD). */
export interface ContactRepository {
  /** ¿Hay un mensaje con esta huella creado después de `since`? */
  existsRecentDuplicate(dedupeKey: string, since: Date): Promise<boolean>;
  /** Guarda el mensaje y su consentimiento en una sola transacción. */
  create(message: NewContactMessage): Promise<{ id: string }>;
  markNotified(id: string, at: Date): Promise<void>;
}

/** El formulario usa «beauty-club»; el enum de PostgreSQL lo guarda igual (`@map`). */
const TOPIC_TO_DB: Record<ContactData["topic"], ContactTopic> = {
  servicios: "servicios",
  citas: "citas",
  "beauty-club": "beauty_club",
  otro: "otro",
};

/** Etiqueta legible de un motivo guardado en la base de datos (para el panel). */
export function contactTopicLabel(topic: ContactTopic): string {
  const value = Object.entries(TOPIC_TO_DB).find(([, stored]) => stored === topic)?.[0];
  return contactTopics.find((entry) => entry.value === value)?.label ?? topic;
}

export function createPrismaContactRepository(prisma: PrismaClient): ContactRepository {
  return {
    async existsRecentDuplicate(dedupeKey, since) {
      const found = await prisma.contactMessage.findFirst({
        where: { dedupeKey, createdAt: { gte: since } },
        select: { id: true },
      });
      return found !== null;
    },

    async create({ consent, topic, ...message }) {
      // Escritura anidada: Prisma la ejecuta en una transacción.
      return prisma.contactMessage.create({
        data: {
          ...message,
          topic: TOPIC_TO_DB[topic],
          consents: {
            create: {
              purpose: "CONTACT_REQUEST",
              policyVersion: consent.policyVersion,
              ipHash: consent.ipHash,
            },
          },
        },
        select: { id: true },
      });
    },

    async markNotified(id, at) {
      await prisma.contactMessage.update({ where: { id }, data: { notifiedAt: at } });
    },
  };
}
