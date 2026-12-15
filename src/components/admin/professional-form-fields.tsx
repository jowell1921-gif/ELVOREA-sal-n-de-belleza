import {
  CheckboxField,
  CheckboxGroup,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import {
  PROFESSIONAL_IMAGE_PREFIXES,
  imageOptions,
} from "@/modules/admin/catalog/catalog-admin-schemas";

const IMAGE_OPTIONS = imageOptions(PROFESSIONAL_IMAGE_PREFIXES);

/** Campos de un profesional (alta y edición). */
export function ProfessionalFormFields({
  idPrefix,
  services,
  professional,
}: {
  idPrefix: string;
  services: { id: string; name: string; active: boolean; category: { name: string } }[];
  professional?: {
    name: string;
    specialty: string;
    bio: string;
    yearsOfExperience: number;
    imageKey: string;
    sortOrder: number;
    active: boolean;
    serviceIds: string[];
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
          defaultValue={professional?.name}
        />
        <TextField
          id={`${idPrefix}-specialty`}
          name="specialty"
          label="Especialidad"
          required
          maxLength={80}
          defaultValue={professional?.specialty}
        />
      </div>
      <TextAreaField
        id={`${idPrefix}-bio`}
        name="bio"
        label="Presentación"
        required
        maxLength={600}
        rows={4}
        defaultValue={professional?.bio}
      />
      <div className="grid gap-5 sm:grid-cols-[1fr_1fr_2fr]">
        <NumberField
          id={`${idPrefix}-years`}
          name="yearsOfExperience"
          label="Años de experiencia"
          min={0}
          max={60}
          defaultValue={professional?.yearsOfExperience ?? 0}
        />
        <NumberField
          id={`${idPrefix}-order`}
          name="sortOrder"
          label="Orden"
          min={0}
          max={999}
          defaultValue={professional?.sortOrder ?? 0}
        />
        <SelectField
          id={`${idPrefix}-image`}
          name="imageKey"
          label="Foto"
          defaultValue={professional?.imageKey}
          options={IMAGE_OPTIONS}
        />
      </div>
      <CheckboxField
        id={`${idPrefix}-active`}
        name="active"
        label="Activo (recibe reservas)"
        hint="Al desactivarlo deja de ofrecerse en las reservas nuevas; sus citas ya reservadas se mantienen."
        defaultChecked={professional?.active ?? true}
      />
      <CheckboxGroup
        legend="Servicios que realiza"
        name="serviceIds"
        selected={professional?.serviceIds ?? []}
        options={services.map((service) => ({
          value: service.id,
          label: service.active ? service.name : `${service.name} (inactivo)`,
          detail: service.category.name,
        }))}
      />
    </>
  );
}
