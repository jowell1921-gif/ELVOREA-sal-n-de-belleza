import { renderCustomerEmail } from "@/lib/server/email-layout";
import type { EmailContent } from "@/lib/server/mailer";

/** Al cliente, cuando una visita completada le hace subir de nivel en el Beauty Club. */
export function buildTierUpEmail(
  firstName: string,
  tier: { name: string; benefits: { title: string }[] },
  accountUrl: string,
): EmailContent {
  const benefits = tier.benefits.map((benefit) => benefit.title);
  return renderCustomerEmail({
    subject: `Ya eres ${tier.name} en el Beauty Club`,
    heading: `Enhorabuena, ${firstName}`,
    paragraphs: [
      `Con tu última visita has alcanzado el nivel ${tier.name} del Beauty Club. Gracias por seguir confiando en nosotros.`,
      benefits.length > 0
        ? `Tus beneficios de este nivel: ${benefits.join(", ")}.`
        : "Te contaremos tus nuevos beneficios muy pronto.",
      `Consulta tu nivel y tu progreso en «Mi cuenta»: ${accountUrl}`,
    ],
  });
}
