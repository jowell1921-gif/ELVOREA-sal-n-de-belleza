import {
  CheckboxField,
  CheckboxGroup,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { centsToEuros } from "@/modules/admin/form-helpers";

/** Campos de un servicio (alta y edición). */
export function ServiceFormFields({
  idPrefix,
  categories,
  professionals,
  service,
}: {
  idPrefix: string;
  categories: { id: string; name: string; active: boolean }[];
  professionals: { id: string; name: string; specialty: string; active: boolean }[];
  service?: {
    categoryId: string;
    name: string;
    description: string;
    durationMinutes: number;
    bufferMinutes: number;
    priceCents: number;
    priceFrom: boolean;
    featured: boolean;
    active: boolean;
    sortOrder: number;
    professionalIds: string[];
  };
}) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${idPrefix}-name`}
          name="name"
          label="Nombre"
          required
          maxLength={80}
          defaultValue={service?.name}
        />
        <SelectField
          id={`${idPrefix}-category`}
          name="categoryId"
          label="Categoría"
          defaultValue={service?.categoryId}
          options={categories.map((category) => ({
            value: category.id,
            label: category.active ? category.name : `${category.name} (inactiva)`,
          }))}
        />
      </div>
      <TextAreaField
        id={`${idPrefix}-description`}
        name="description"
        label="Descripción"
        required
        maxLength={300}
        defaultValue={service?.description}
      />
      <div className="grid gap-5 sm:grid-cols-4">
        <TextField
          id={`${idPrefix}-price`}
          name="price"
          label="Precio (€)"
          required
          inputMode="decimal"
          defaultValue={service ? centsToEuros(service.priceCents) : ""}
          hint="Por ejemplo, 38 o 38,50."
        />
        <NumberField
          id={`${idPrefix}-duration`}
          name="durationMinutes"
          label="Duración (min)"
          min={5}
          max={600}
          step={5}
          defaultValue={service?.durationMinutes ?? 60}
        />
        <NumberField
          id={`${idPrefix}-buffer`}
          name="bufferMinutes"
          label="Preparación (min)"
          min={0}
          max={120}
          step={5}
          defaultValue={service?.bufferMinutes ?? 0}
          hint="Bloquea la agenda; no se cobra."
        />
        <NumberField
          id={`${idPrefix}-order`}
          name="sortOrder"
          label="Orden"
          min={0}
          max={999}
          defaultValue={service?.sortOrder ?? 0}
          hint="Menor, antes."
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <CheckboxField
          id={`${idPrefix}-from`}
          name="priceFrom"
          label="Precio «desde»"
          hint="Depende del largo o la técnica."
          defaultChecked={service?.priceFrom ?? false}
        />
        <CheckboxField
          id={`${idPrefix}-featured`}
          name="featured"
          label="Destacado en la portada"
          defaultChecked={service?.featured ?? false}
        />
        <CheckboxField
          id={`${idPrefix}-active`}
          name="active"
          label="Activo (se ve y se reserva)"
          defaultChecked={service?.active ?? true}
        />
      </div>
      <CheckboxGroup
        legend="Profesionales que lo realizan"
        name="professionalIds"
        hint="Sin ningún profesional activo, el servicio no se muestra ni se puede reservar."
        selected={service?.professionalIds ?? []}
        options={professionals.map((person) => ({
          value: person.id,
          label: person.active ? person.name : `${person.name} (inactivo)`,
          detail: person.specialty,
        }))}
      />
    </>
  );
}
