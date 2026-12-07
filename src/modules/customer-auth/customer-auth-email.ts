import { renderCustomerEmail } from "@/lib/server/email-layout";
import type { EmailContent } from "@/lib/server/mailer";

import { LOGIN_CODE_TTL_MINUTES } from "./customer-auth-api";

/** Correo con el código de acceso. El código va en el asunto para poder copiarlo desde el aviso. */
export function buildLoginCodeEmail(code: string): EmailContent {
  return renderCustomerEmail({
    subject: `${code} es tu código de acceso a ELVOREA`,
    heading: "Tu código de acceso",
    highlight: code,
    paragraphs: [
      `Escríbelo en la web para confirmar que este correo es tuyo. Caduca en ${LOGIN_CODE_TTL_MINUTES} minutos y solo sirve una vez.`,
      "Si no lo has pedido tú, ignora este mensaje: nadie podrá entrar sin el código.",
    ],
  });
}
