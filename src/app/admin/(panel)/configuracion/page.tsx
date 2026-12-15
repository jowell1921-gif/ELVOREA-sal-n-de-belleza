import type { Metadata } from "next";

import { ActionForm } from "@/components/admin/action-form";
import { NumberField, SelectField, TextField } from "@/components/admin/fields";
import { getPrisma } from "@/lib/server/db";
import { salon } from "@/content/salon";
import { requireAdmin } from "@/modules/admin/guard";
import { createSettingsAdminRepository } from "@/modules/admin/settings/settings-admin-repository";
import { SLOT_INTERVALS } from "@/modules/admin/settings/settings-admin-schemas";
import { updateSettingsAction } from "@/modules/admin/settings/settings-actions";

export const metadata: Metadata = { title: "Configuración" };

/** Datos del salón, reglas de reserva y datos legales (Fase 8). Solo el propietario. */
export default async function AdminSettingsPage() {
  await requireAdmin("settings:manage");
  const settings = await createSettingsAdminRepository(getPrisma(), salon.timezone).getSettings();

  if (!settings) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-[2.5rem] leading-tight">Configuración</h1>
        <p className="text-ink-soft">
          La configuración aún no está creada en la base de datos. Ejecuta{" "}
          <code>npm run db:seed</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="font-display text-[2.5rem] leading-tight">Configuración</h1>
        <p className="text-ink-soft max-w-2xl">
          Los datos de contacto se publican en toda la web (cabecera, pie, contacto, mapa y datos
          para buscadores). El nombre y la descripción del salón forman parte de la marca y no se
          editan aquí.
        </p>
      </div>

      <ActionForm action={updateSettingsAction} submitLabel="Guardar configuración">
        <fieldset className="space-y-5">
          <legend className="mb-2 text-[1.375rem] font-medium">Contacto y ubicación</legend>
          <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
            <TextField
              id="street"
              name="street"
              label="Calle y número"
              required
              maxLength={120}
              defaultValue={settings.street}
            />
            <TextField
              id="postalCode"
              name="postalCode"
              label="Código postal"
              required
              inputMode="numeric"
              defaultValue={settings.postalCode}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField id="city" name="city" label="Ciudad" required defaultValue={settings.city} />
            <TextField
              id="region"
              name="region"
              label="Provincia o comunidad"
              required
              defaultValue={settings.region}
            />
            <TextField
              id="country"
              name="country"
              label="País"
              required
              maxLength={2}
              hint="Código de 2 letras, como ES."
              defaultValue={settings.country}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField
              id="phone"
              name="phone"
              label="Teléfono"
              required
              inputMode="tel"
              defaultValue={settings.phone}
            />
            <TextField
              id="whatsapp"
              name="whatsapp"
              label="WhatsApp"
              required
              inputMode="tel"
              defaultValue={settings.whatsapp}
            />
            <TextField
              id="email"
              name="email"
              type="email"
              label="Correo"
              required
              defaultValue={settings.email}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="latitude"
              name="latitude"
              label="Latitud"
              required
              inputMode="decimal"
              hint="Para el mapa, por ejemplo 40.4168."
              defaultValue={String(settings.latitude)}
            />
            <TextField
              id="longitude"
              name="longitude"
              label="Longitud"
              required
              inputMode="decimal"
              hint="Por ejemplo -3.7038."
              defaultValue={String(settings.longitude)}
            />
          </div>
          <p className="text-ink-soft text-sm">
            Mientras la web sea una demostración, el teléfono, el WhatsApp y la dirección no enlazan
            a números ni lugares reales.
          </p>
        </fieldset>

        <fieldset className="border-ink/15 space-y-5 border-t pt-8">
          <legend className="mb-2 text-[1.375rem] font-medium">Reservas</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <NumberField
              id="bookingLeadMinutes"
              name="bookingLeadMinutes"
              label="Antelación mínima (minutos)"
              min={0}
              max={2880}
              step={15}
              hint="Ninguna reserva online empieza antes de este margen."
              defaultValue={settings.bookingLeadMinutes}
            />
            <NumberField
              id="bookingHorizonDays"
              name="bookingHorizonDays"
              label="Se puede reservar hasta (días)"
              min={1}
              max={365}
              defaultValue={settings.bookingHorizonDays}
            />
            <SelectField
              id="slotIntervalMinutes"
              name="slotIntervalMinutes"
              label="Intervalo entre horas ofrecidas"
              defaultValue={String(settings.slotIntervalMinutes)}
              options={SLOT_INTERVALS.map((minutes) => ({
                value: String(minutes),
                label: `Cada ${minutes} minutos`,
              }))}
            />
            <NumberField
              id="customerCancellationHours"
              name="customerCancellationHours"
              label="Anulación desde «Mi cuenta» (horas antes)"
              min={0}
              max={168}
              hint="Después, el cliente debe llamar al salón."
              defaultValue={settings.customerCancellationHours}
            />
          </div>
        </fieldset>

        <fieldset className="border-ink/15 space-y-5 border-t pt-8">
          <legend className="mb-2 text-[1.375rem] font-medium">Datos legales del titular</legend>
          <p className="text-ink-soft text-sm">
            Aparecen en el aviso legal y la política de privacidad. Mientras falte alguno, se
            muestra como pendiente y esas páginas no se indexan en buscadores. Escribe solo datos
            reales del titular de la web.
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="legalHolderName"
              name="legalHolderName"
              label="Titular (nombre o razón social)"
              maxLength={120}
              defaultValue={settings.legalHolderName}
            />
            <TextField
              id="legalTaxId"
              name="legalTaxId"
              label="NIF"
              maxLength={20}
              defaultValue={settings.legalTaxId}
            />
            <TextField
              id="legalPostalAddress"
              name="legalPostalAddress"
              label="Domicilio a efectos de notificaciones"
              maxLength={200}
              defaultValue={settings.legalPostalAddress}
            />
            <TextField
              id="legalEmail"
              name="legalEmail"
              type="email"
              label="Correo para asuntos legales"
              defaultValue={settings.legalEmail}
            />
          </div>
        </fieldset>
      </ActionForm>
    </div>
  );
}
