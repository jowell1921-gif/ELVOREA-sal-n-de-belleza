import { CONSENT_COOKIE } from "@/modules/consent/consent";
import { CUSTOMER_SESSION_COOKIE } from "@/modules/customer-auth/session-cookie";
import { DEMO_NOTICE_COOKIE } from "@/modules/demo/demo-notice";

import { legalEntity, legalValue, type LegalEntity } from "./legal";
import { salon } from "./salon";

/**
 * Textos legales propios. Describen lo que la web hace DE VERDAD en su estado actual (contacto desde
 * la Fase 3, reservas con acceso por código desde la Fase 4, «Mi cuenta» y Beauty Club desde la
 * Fase 5, Beauty Advisor desde la Fase 7). Recomendado: revisión profesional antes de usarlos en
 * un negocio real.
 */

export type LegalBlock =
  string | { list: string[] } | { table: { caption: string; head: string[]; rows: string[][] } };

export type LegalSection = { heading: string; blocks: LegalBlock[] };

export type LegalDocumentKey = "legalNotice" | "privacy" | "cookies";

/**
 * Construye los tres documentos con los datos del titular. Desde la Fase 8 (E-030) esos datos se
 * editan en «Configuración» del panel; `legalEntity` queda como respaldo.
 */
function buildDocuments(entity: LegalEntity): Record<LegalDocumentKey, LegalSection[]> {
  const holder = legalValue(entity.holderName, "nombre del titular");
  const taxId = legalValue(entity.taxId, "NIF");
  const address = legalValue(entity.postalAddress, "domicilio a efectos de notificaciones");
  const email = legalValue(entity.contactEmail, "correo de contacto");

  const demoNotice: LegalSection = {
    heading: "Proyecto de demostración",
    blocks: [
      `${salon.name} es un proyecto de demostración creado por Lowbit Kode para mostrar su trabajo de diseño y desarrollo web. No es un salón de belleza real: el nombre comercial, los servicios, los precios, el equipo, las opiniones, la dirección y los datos de contacto que aparecen en la web son ficticios. No se presta ningún servicio de peluquería ni de estética ni se puede contratar nada a través de esta web. Las solicitudes de cita y los mensajes que se envían se guardan de verdad, pero ningún salón los atenderá.`,
    ],
  };

  const legalNotice: LegalSection[] = [
    demoNotice,
    {
      heading: "Titular de la web",
      blocks: [
        "En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de los datos del titular:",
        {
          list: [
            `Titular: ${holder}.`,
            `NIF: ${taxId}.`,
            `Domicilio: ${address}.`,
            `Correo electrónico: ${email}.`,
          ],
        },
      ],
    },
    {
      heading: "Condiciones de uso",
      blocks: [
        "El acceso a la web es gratuito y no requiere registro. Quien la visita se compromete a usarla de forma lícita y a no realizar acciones que puedan dañar su funcionamiento o la seguridad de sus sistemas.",
      ],
    },
    {
      heading: "Propiedad intelectual",
      blocks: [
        "El diseño, el código y los textos de esta web pertenecen a su titular. Las imágenes se han generado con herramientas de inteligencia artificial para esta demostración o proceden de bancos de imágenes de uso libre, y no representan trabajos ni instalaciones reales del salón. No se permite su reproducción con fines comerciales sin autorización.",
      ],
    },
    {
      heading: "Responsabilidad",
      blocks: [
        "Al tratarse de una demostración, la información de la web no constituye una oferta comercial. El titular no se hace responsable de decisiones tomadas a partir de ella. Los enlaces a sitios de terceros (por ejemplo, OpenStreetMap) se ofrecen como referencia; el titular no controla su contenido.",
      ],
    },
    {
      heading: "Legislación aplicable",
      blocks: ["Estas condiciones se rigen por la legislación española."],
    },
  ];

  const privacy: LegalSection[] = [
    demoNotice,
    {
      heading: "Responsable del tratamiento",
      blocks: [
        {
          list: [
            `Responsable: ${holder} (NIF ${taxId}).`,
            `Domicilio: ${address}.`,
            `Contacto: ${email}.`,
          ],
        },
      ],
    },
    {
      heading: "Qué datos trata esta web",
      blocks: [
        {
          list: [
            "Formulario de contacto: nombre, correo electrónico, teléfono (opcional), motivo y mensaje, para responder a tu consulta. Se guarda también la versión de esta política que aceptaste, la fecha y una huella cifrada e irreversible de tu dirección IP, como prueba del consentimiento y para frenar el envío masivo de mensajes.",
            "Reservas: nombre, apellidos, correo electrónico, teléfono y observaciones (opcionales), junto con la cita (servicio, profesional, fecha y hora) y su historial de estados, para gestionarla y avisarte por correo de su recepción, confirmación o cancelación. Se guarda también la versión de esta política que aceptaste, la fecha y la huella cifrada de tu IP. No escribas datos de salud en las observaciones.",
            `Acceso con código: para confirmar que el correo es tuyo te enviamos un código de 6 cifras. Solo se guarda una huella cifrada del código, que caduca a los 10 minutos. Al verificarlo se abre una sesión en tu navegador (cookie técnica «${CUSTOMER_SESSION_COOKIE}», 30 días) para no pedirte el código en cada reserva ni al entrar en «Mi cuenta».`,
            "«Mi cuenta»: con tu sesión puedes ver tus citas y tu historial de visitas, anular citas, corregir tu nombre, apellidos y teléfono, y eliminar tu cuenta. La fecha de nacimiento es opcional y solo se usa para el detalle de cumpleaños del Beauty Club.",
            "Beauty Club: solo si te unes de forma expresa desde «Mi cuenta». Tu nivel se calcula con tus visitas completadas en la ventana del programa (por defecto, 12 meses) y no se guarda: se recalcula cada vez. Se registra la fecha en que te uniste, la versión de esta política y la huella cifrada de tu IP. Puedes salir cuando quieras. Cuando una visita te hace subir de nivel, te avisamos por correo.",
            `Tu decisión sobre las cookies se guarda en tu navegador, en la cookie técnica «${CONSENT_COOKIE}» (ver la política de cookies).`,
            "Si cargas el mapa de la página de contacto, tu navegador se conecta a OpenStreetMap, que recibe tu dirección IP. Solo ocurre si lo permites.",
            "Beauty Advisor (asistente virtual): solo si escribes en él. Para responder, la pregunta y los mensajes recientes de la conversación se envían a Google (Gemini API) junto con información pública del salón (carta, horario y Beauty Club). Antes de enviarlos, se ocultan los correos, teléfonos y documentos de identidad que escribas, y las preguntas de salud no se envían. La conversación no se guarda en esta web: vive solo en tu navegador y se pierde al recargar la página. Para limitar el número de preguntas se usa la huella cifrada de tu IP. No escribas datos personales ni de salud.",
            "El servidor que aloja la web puede registrar de forma técnica las peticiones (dirección IP, fecha, página) para su funcionamiento y seguridad.",
          ],
        },
      ],
    },
    {
      heading: "Base jurídica",
      blocks: [
        "Los mensajes de contacto, las solicitudes de cita y la participación en el Beauty Club se tratan con tu consentimiento (art. 6.1.a RGPD), que das al enviar el formulario y puedes retirar en cualquier momento. El mapa de OpenStreetMap también se carga con tu consentimiento, que puedes retirar desde «Configurar cookies». Las preguntas al Beauty Advisor se tratan para atender tu petición, que inicias al escribir (art. 6.1.b RGPD, medidas a solicitud del interesado), y puedes dejar de usarlo en cualquier momento. La verificación anti-spam, el límite de preguntas y los registros técnicos del alojamiento se basan en el interés legítimo en mantener la web disponible y segura (art. 6.1.f RGPD).",
      ],
    },
    {
      heading: "Cuánto tiempo se conservan",
      blocks: [
        "Los mensajes de contacto se conservan el tiempo necesario para atender la consulta y, como máximo, 12 meses desde su recepción; después se suprimen. Si retiras tu consentimiento o pides la supresión, se borran antes.",
        "Los datos de las reservas se conservan mientras tengas citas activas y, como máximo, 12 meses desde tu última cita; después se suprimen o se anonimizan (se conserva la cita sin ningún dato que te identifique, solo con fines estadísticos). Los códigos de acceso caducan a los 10 minutos y las sesiones, a los 30 días.",
        "Las conversaciones con el Beauty Advisor no se conservan en esta web. Google puede conservarlas según sus condiciones del servicio gratuito de Gemini API (ver «Proveedores que intervienen»).",
        "Si eliminas tu cuenta desde «Mi cuenta», anulamos tus próximas citas, borramos al momento tus datos personales y tus consentimientos, y cerramos todas tus sesiones. Las citas pasadas se conservan anonimizadas. Si sales del Beauty Club, dejamos de calcular tu nivel; tus citas siguen su plazo normal.",
      ],
    },
    {
      heading: "Proveedores que intervienen",
      blocks: [
        "Para prestar el servicio se usan proveedores que tratan los datos por cuenta del titular, con contrato de encargo del tratamiento:",
        {
          list: [
            "Supabase (base de datos, alojada en la Unión Europea).",
            "Vercel (alojamiento de la web).",
            "Resend (envío de los correos: códigos de acceso, avisos de cita y avisos al salón).",
            "Cloudflare (verificación anti-spam Turnstile de los formularios).",
            "Upstash (control del número de envíos y de preguntas al asistente; solo recibe la huella cifrada de la IP).",
            "Google (Gemini API, de Google AI Studio), que genera las respuestas del Beauty Advisor. Se usa su nivel gratuito: según sus condiciones, Google puede usar el contenido enviado para mejorar sus productos, y personas revisoras pueden leerlo. Por eso el asistente pide no escribir datos personales y los oculta antes de enviarlos. Si el servicio no está disponible, el asistente responde con información fija de la web sin contactar con Google.",
          ],
        },
        "Algunos de estos proveedores tienen sede en Estados Unidos. Las transferencias internacionales se amparan en el Marco de Privacidad de Datos UE-EE. UU. o en las cláusulas contractuales tipo de la Comisión Europea. No se ceden datos a terceros para otros fines ni se usan para publicidad.",
      ],
    },
    {
      heading: "Tus derechos",
      blocks: [
        `Puedes consultar y corregir tus datos y eliminar tu cuenta directamente desde «Mi cuenta». También puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a ${email}. Responderemos en el plazo de un mes. Si consideras que tus datos no se tratan correctamente, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).`,
      ],
    },
  ];

  const cookies: LegalSection[] = [
    {
      heading: "Qué son las cookies",
      blocks: [
        "Las cookies son pequeños archivos que una web guarda en tu navegador. Esta web usa el mínimo imprescindible y no utiliza cookies de publicidad ni de análisis.",
      ],
    },
    {
      heading: "Cookies y contenido de terceros que usa esta web",
      blocks: [
        {
          table: {
            caption: "Cookies y contenido externo",
            head: ["Nombre", "Titular", "Finalidad", "Duración", "Tipo"],
            rows: [
              [
                CONSENT_COOKIE,
                "Esta web",
                "Recordar tu decisión sobre las cookies y el contenido externo",
                "12 meses",
                "Técnica (no requiere consentimiento)",
              ],
              [
                CUSTOMER_SESSION_COOKIE,
                "Esta web",
                "Mantener abierta la sesión tras confirmar tu correo con el código, para no pedírtelo en cada reserva. Solo existe si has verificado tu correo",
                "30 días",
                "Técnica (no requiere consentimiento)",
              ],
              [
                DEMO_NOTICE_COOKIE,
                "Esta web",
                "Recordar que ya has cerrado el aviso de web de demostración, para no mostrarlo en cada página. Solo existe si lo cierras",
                "Hasta cerrar el navegador",
                "Técnica (no requiere consentimiento)",
              ],
              [
                "Verificación anti-spam (Turnstile)",
                "Cloudflare",
                "Comprobar que los formularios de contacto y de reserva los envía una persona y no un programa automático. Se carga al acercarte al formulario y puede usar datos técnicos de tu navegador",
                "Durante la visita",
                "Necesaria para la seguridad del formulario (no requiere consentimiento)",
              ],
              [
                "Mapa de OpenStreetMap",
                "OpenStreetMap Foundation",
                "Mostrar la ubicación en la página de contacto. OpenStreetMap recibe tu dirección IP y puede usar sus propias cookies técnicas",
                "Según la política de OpenStreetMap",
                "Contenido de terceros (solo con tu consentimiento)",
              ],
            ],
          },
        },
      ],
    },
    {
      heading: "Cómo gestionar tu consentimiento",
      blocks: [
        "La primera vez que visitas la web puedes aceptar, rechazar o configurar el contenido opcional, con la misma facilidad. Puedes cambiar tu decisión en cualquier momento con el botón «Configurar cookies» del pie de página. También puedes borrar las cookies desde la configuración de tu navegador.",
        "Si añadimos cookies que requieren tu consentimiento, volveremos a pedírtelo.",
      ],
    },
  ];

  return { legalNotice, privacy, cookies };
}

export function getLegalDocument(
  key: LegalDocumentKey,
  entity: LegalEntity = legalEntity,
): LegalSection[] {
  return buildDocuments(entity)[key];
}
