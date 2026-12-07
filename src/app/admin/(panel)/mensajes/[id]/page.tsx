import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { DeleteMessageForm } from "@/components/admin/delete-message-form";
import { formatDateTime } from "@/components/admin/format";
import { MessageStatusForm } from "@/components/admin/message-status-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { getPrisma } from "@/lib/server/db";
import { can } from "@/modules/admin/access";
import { requireAdmin } from "@/modules/admin/guard";
import { createMessageAdminRepository } from "@/modules/admin/messages/message-admin-repository";
import { ADMIN_PATHS } from "@/modules/admin/paths";
import { contactTopicLabel } from "@/modules/contact/contact-repository";

export const metadata: Metadata = { title: "Mensaje" };

export default async function AdminMessagePage({ params }: PageProps<"/admin/mensajes/[id]">) {
  const admin = await requireAdmin("messages:read");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const repository = createMessageAdminRepository(getPrisma());
  await repository.markReadIfNew(id, admin.id);
  const message = await repository.get(id);
  if (!message) notFound();

  const consent = message.consents[0];

  return (
    <div className="space-y-10">
      <div>
        <Link
          href={ADMIN_PATHS.messages}
          className="text-ink-soft hover:text-ink underline-offset-4 hover:underline"
        >
          Volver a los mensajes
        </Link>
        <h1 className="font-display mt-4 text-[2.5rem] leading-tight">{message.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusBadge status={message.status} />
          <span className="text-ink-soft">{formatDateTime(message.createdAt)}</span>
        </div>
      </div>

      <dl className="grid max-w-2xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        <dt className="text-ink-soft">Correo</dt>
        <dd>
          <a href={`mailto:${message.email}`} className="underline underline-offset-4">
            {message.email}
          </a>
        </dd>
        <dt className="text-ink-soft">Teléfono</dt>
        <dd>{message.phone ?? "No indicado"}</dd>
        <dt className="text-ink-soft">Motivo</dt>
        <dd>{contactTopicLabel(message.topic)}</dd>
        <dt className="text-ink-soft">Consentimiento</dt>
        <dd>
          {consent
            ? `Política de privacidad v${consent.policyVersion}, aceptada el ${formatDateTime(consent.createdAt)}`
            : "Sin registro"}
        </dd>
        {message.updatedBy ? (
          <>
            <dt className="text-ink-soft">Último cambio</dt>
            <dd>{message.updatedBy.email}</dd>
          </>
        ) : null}
      </dl>

      <section aria-labelledby="message-body-title" className="max-w-2xl">
        <h2 id="message-body-title" className="text-xl font-semibold">
          Mensaje
        </h2>
        <p className="border-ink/15 mt-3 rounded-sm border bg-white p-5 whitespace-pre-wrap">
          {message.message}
        </p>
      </section>

      <section aria-labelledby="status-title">
        <h2 id="status-title" className="text-xl font-semibold">
          Seguimiento
        </h2>
        <div className="mt-4">
          <MessageStatusForm id={message.id} status={message.status} />
        </div>
      </section>

      {can(admin, "messages:delete") ? (
        <section
          aria-labelledby="delete-title"
          className="border-error/30 max-w-2xl rounded-sm border p-6"
        >
          <h2 id="delete-title" className="text-xl font-semibold">
            Borrar el mensaje
          </h2>
          <p className="text-ink-soft mt-2 mb-5">
            Para atender una solicitud de supresión de datos o al cumplirse el plazo de
            conservación. Se borran el mensaje y su registro de consentimiento. No se puede
            deshacer.
          </p>
          <DeleteMessageForm id={message.id} />
        </section>
      ) : null}
    </div>
  );
}
