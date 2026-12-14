import { z } from "zod";

import { API_ERRORS, type ApiErrorCode } from "../errors";
import * as c from "./contract";

/**
 * Documento OpenAPI 3.1 de /api/v1 (E-021), generado a partir de los esquemas Zod de `contract.ts`.
 * `npm run docs:api` lo escribe en `docs/api/openapi.json`; una prueba comprueba que el archivo
 * guardado coincide con este código, así que el contrato publicado no puede quedarse atrás.
 */

export const API_VERSION = "1.0.0";
export const API_BASE_PATH = "/api/v1";

type Method = "get" | "post" | "patch" | "delete";

interface OperationSpec {
  id: string;
  method: Method;
  path: string;
  tag:
    | "Salón"
    | "Acceso"
    | "Reservas"
    | "Mi cuenta"
    | "Contacto"
    | "Beauty Challenge"
    | "Beauty Advisor";
  summary: string;
  description?: string;
  auth?: boolean;
  query?: z.ZodObject;
  body?: z.ZodType;
  headers?: { name: string; description: string; required: boolean }[];
  success: { status: number; description: string; schema?: z.ZodType };
  errors: ApiErrorCode[];
}

const AUTH_ERRORS: ApiErrorCode[] = ["UNAUTHENTICATED", "SESSION_EXPIRED"];

/** Todas las operaciones de la v1. Los `operationId` son estables: la app los usa como nombre. */
export const operations: OperationSpec[] = [
  {
    id: "getSalon",
    method: "get",
    path: "/salon",
    tag: "Salón",
    summary: "Datos del salón, horario, reglas de reserva y enlaces legales",
    success: { status: 200, description: "Datos del salón", schema: c.salonSchema },
    errors: [],
  },
  {
    id: "listServices",
    method: "get",
    path: "/services",
    tag: "Salón",
    summary: "Catálogo por categorías (precios en céntimos)",
    success: { status: 200, description: "Catálogo", schema: c.catalogSchema },
    errors: [],
  },
  {
    id: "listProfessionals",
    method: "get",
    path: "/professionals",
    tag: "Salón",
    summary: "Profesionales y los servicios que realiza cada uno",
    success: { status: 200, description: "Profesionales", schema: c.professionalsSchema },
    errors: [],
  },
  {
    id: "getGallery",
    method: "get",
    path: "/gallery",
    tag: "Salón",
    summary: "Galería (solo imágenes publicadas, URL absolutas)",
    success: { status: 200, description: "Galería", schema: c.gallerySchema },
    errors: [],
  },
  {
    id: "getClubProgram",
    method: "get",
    path: "/club",
    tag: "Salón",
    summary: "Programa Beauty Club: niveles y beneficios aprobados",
    success: { status: 200, description: "Programa", schema: c.clubProgramSchema },
    errors: [],
  },
  {
    id: "requestLoginCode",
    method: "post",
    path: "/auth/code",
    tag: "Acceso",
    summary: "Envía un código de 6 cifras al correo",
    description:
      "Sin contraseña. Por privacidad responde igual exista o no el correo. Un correo solo puede pedir un código cada 60 s.",
    body: c.requestCodeSchema,
    success: { status: 202, description: "Código enviado", schema: c.requestCodeResponseSchema },
    errors: ["INVALID_JSON", "VALIDATION_FAILED", "RATE_LIMITED", "INTERNAL_ERROR"],
  },
  {
    id: "verifyLoginCode",
    method: "post",
    path: "/auth/verify",
    tag: "Acceso",
    summary: "Canjea el código por un token de sesión (30 días)",
    body: c.verifyCodeSchema,
    success: { status: 200, description: "Sesión abierta", schema: c.sessionSchema },
    errors: [
      "INVALID_JSON",
      "VALIDATION_FAILED",
      "WRONG_CODE",
      "CODE_EXPIRED",
      "RATE_LIMITED",
      "INTERNAL_ERROR",
    ],
  },
  {
    id: "signOut",
    method: "post",
    path: "/auth/sign-out",
    tag: "Acceso",
    summary: "Cierra la sesión del token (idempotente: sin token también responde 204)",
    success: { status: 204, description: "Sesión cerrada" },
    errors: ["INTERNAL_ERROR"],
  },
  {
    id: "getAvailability",
    method: "get",
    path: "/availability",
    tag: "Reservas",
    summary: "Horas libres de un servicio, por día",
    description:
      "Sin `professional`, cualquiera que realice el servicio. Se calcula en el servidor: la app no debe filtrar ni deducir horas por su cuenta.",
    query: c.availabilityQuery,
    success: { status: 200, description: "Disponibilidad", schema: c.availabilitySchema },
    errors: ["VALIDATION_FAILED", "SERVICE_UNAVAILABLE", "RATE_LIMITED", "INTERNAL_ERROR"],
  },
  {
    id: "createBooking",
    method: "post",
    path: "/bookings",
    tag: "Reservas",
    summary: "Crea una reserva (queda pendiente de confirmar por el salón)",
    description:
      "El correo es el de la sesión. Repetir la petición con la misma `Idempotency-Key` devuelve la misma reserva, sin duplicarla.",
    auth: true,
    headers: [
      {
        name: "Idempotency-Key",
        description:
          "UUID generado por la app al empezar la reserva; se reutiliza en los reintentos",
        required: true,
      },
    ],
    body: c.createBookingSchema,
    success: { status: 201, description: "Reserva creada", schema: c.bookingCreatedSchema },
    errors: [
      ...AUTH_ERRORS,
      "INVALID_JSON",
      "IDEMPOTENCY_KEY_REQUIRED",
      "VALIDATION_FAILED",
      "SERVICE_UNAVAILABLE",
      "SLOT_TAKEN",
      "CUSTOMER_OVERLAP",
      "BOOKING_LIMIT_REACHED",
      "RATE_LIMITED",
      "INTERNAL_ERROR",
    ],
  },
  {
    id: "getMe",
    method: "get",
    path: "/me",
    tag: "Mi cuenta",
    summary: "Perfil, citas, historial y Beauty Club de la persona",
    auth: true,
    success: { status: 200, description: "Mi cuenta", schema: c.meSchema },
    errors: [...AUTH_ERRORS, "INTERNAL_ERROR"],
  },
  {
    id: "updateMe",
    method: "patch",
    path: "/me",
    tag: "Mi cuenta",
    summary: "Actualiza nombre, apellidos, teléfono y fecha de nacimiento",
    description: "Se envían los cuatro campos. Devuelve la cuenta actualizada (como getMe).",
    auth: true,
    body: c.updateProfileSchema,
    success: { status: 200, description: "Cuenta actualizada", schema: c.meSchema },
    errors: [
      ...AUTH_ERRORS,
      "INVALID_JSON",
      "VALIDATION_FAILED",
      "NO_CUSTOMER_PROFILE",
      "INTERNAL_ERROR",
    ],
  },
  {
    id: "deleteMe",
    method: "delete",
    path: "/me",
    tag: "Mi cuenta",
    summary: "Elimina la cuenta (RGPD)",
    description:
      "Anula las citas futuras, anonimiza la ficha y cierra todas las sesiones: el token deja de valer. Irreversible.",
    auth: true,
    success: { status: 204, description: "Cuenta eliminada" },
    errors: [...AUTH_ERRORS, "INTERNAL_ERROR"],
  },
  {
    id: "cancelAppointment",
    method: "post",
    path: "/me/appointments/{id}/cancel",
    tag: "Mi cuenta",
    summary: "Anula una cita propia (con la antelación mínima del salón)",
    auth: true,
    success: { status: 200, description: "Cita anulada", schema: c.cancelledSchema },
    errors: [
      ...AUTH_ERRORS,
      "APPOINTMENT_NOT_FOUND",
      "APPOINTMENT_NOT_ACTIVE",
      "CANCELLATION_TOO_LATE",
      "INTERNAL_ERROR",
    ],
  },
  {
    id: "joinClub",
    method: "post",
    path: "/me/club",
    tag: "Mi cuenta",
    summary: "Se une al Beauty Club (guarda su consentimiento)",
    auth: true,
    body: c.joinClubSchema,
    success: { status: 200, description: "Cuenta actualizada", schema: c.meSchema },
    errors: [
      ...AUTH_ERRORS,
      "INVALID_JSON",
      "VALIDATION_FAILED",
      "NO_CUSTOMER_PROFILE",
      "INTERNAL_ERROR",
    ],
  },
  {
    id: "leaveClub",
    method: "delete",
    path: "/me/club",
    tag: "Mi cuenta",
    summary: "Sale del Beauty Club (el historial de visitas se conserva)",
    auth: true,
    success: { status: 200, description: "Cuenta actualizada", schema: c.meSchema },
    errors: [...AUTH_ERRORS, "NO_CUSTOMER_PROFILE", "INTERNAL_ERROR"],
  },
  {
    id: "sendContactMessage",
    method: "post",
    path: "/contact",
    tag: "Contacto",
    summary: "Envía un mensaje al salón",
    body: c.contactMessageSchema,
    success: { status: 202, description: "Mensaje recibido", schema: c.contactReceivedSchema },
    errors: ["INVALID_JSON", "VALIDATION_FAILED", "RATE_LIMITED", "INTERNAL_ERROR"],
  },
  {
    id: "getChallenge",
    method: "get",
    path: "/challenge",
    tag: "Beauty Challenge",
    summary: "Preguntas, perfiles, reglas y puntos del Beauty Challenge",
    description:
      "Sin registro. Las reglas y los puntos son públicos: la app puede mostrar el resultado al momento y confirmarlo con getChallengeResult.",
    success: { status: 200, description: "Juego", schema: c.challengeSchema },
    errors: [],
  },
  {
    id: "getChallengeResult",
    method: "post",
    path: "/challenge/result",
    tag: "Beauty Challenge",
    summary: "Calcula el perfil a partir de las respuestas (no se guarda nada)",
    body: c.challengeResultRequestSchema,
    success: { status: 200, description: "Resultado", schema: c.challengeResultSchema },
    errors: ["INVALID_JSON", "VALIDATION_FAILED"],
  },
  {
    id: "getAdvisor",
    method: "get",
    path: "/advisor",
    tag: "Beauty Advisor",
    summary: "Presentación del asistente: saludo, sugerencias, aviso y si responde con IA",
    success: { status: 200, description: "Asistente", schema: c.advisorInfoSchema },
    errors: [],
  },
  {
    id: "askAdvisor",
    method: "post",
    path: "/advisor/messages",
    tag: "Beauty Advisor",
    summary: "Envía la conversación y recibe la respuesta del asistente",
    description:
      "Sin registro y sin guardar nada: la app envía el historial reciente (máx. 12 mensajes) y el último es la pregunta. Si la IA no está disponible, responde en modo básico (mode = fallback), nunca con error.",
    body: c.advisorAskSchema,
    success: { status: 200, description: "Respuesta", schema: c.advisorReplySchema },
    errors: ["INVALID_JSON", "VALIDATION_FAILED", "RATE_LIMITED", "INTERNAL_ERROR"],
  },
];

type JsonSchema = Record<string, unknown>;

/** Esquemas de respuesta con nombre propio (en `components.schemas`): la app genera sus modelos de aquí. */
const NAMED_RESPONSES = new Map<z.ZodType, string>([
  [c.salonSchema, "Salon"],
  [c.catalogSchema, "Catalog"],
  [c.professionalsSchema, "Professionals"],
  [c.gallerySchema, "Gallery"],
  [c.clubProgramSchema, "ClubProgram"],
  [c.requestCodeResponseSchema, "CodeSent"],
  [c.sessionSchema, "Session"],
  [c.availabilitySchema, "Availability"],
  [c.bookingCreatedSchema, "BookingCreated"],
  [c.meSchema, "Me"],
  [c.cancelledSchema, "AppointmentCancelled"],
  [c.contactReceivedSchema, "ContactReceived"],
  [c.challengeSchema, "Challenge"],
  [c.challengeResultSchema, "ChallengeResult"],
  [c.advisorInfoSchema, "AdvisorInfo"],
  [c.advisorReplySchema, "AdvisorReply"],
]);

function responseRef(schema: z.ZodType) {
  const name = NAMED_RESPONSES.get(schema);
  if (!name) throw new Error("Esquema de respuesta sin nombre en NAMED_RESPONSES");
  return { $ref: `#/components/schemas/${name}` };
}

function toSchema(schema: z.ZodType, io: "input" | "output"): JsonSchema {
  // Los `refine` y `transform` no tienen equivalente en JSON Schema: el servidor los aplica igual.
  const json = z.toJSONSchema(schema, {
    io,
    unrepresentable: "any",
    target: "draft-2020-12",
  }) as JsonSchema;
  delete json.$schema;
  return json;
}

function errorResponses(codes: ApiErrorCode[]) {
  const byStatus = new Map<number, ApiErrorCode[]>();
  for (const code of codes) {
    const status = API_ERRORS[code].status;
    byStatus.set(status, [...(byStatus.get(status) ?? []), code]);
  }
  return Object.fromEntries(
    [...byStatus.entries()]
      .sort(([a], [b]) => a - b)
      .map(([status, list]) => [
        String(status),
        {
          description: list.join(", "),
          ...(status === 429
            ? { headers: { "Retry-After": { $ref: "#/components/headers/RetryAfter" } } }
            : {}),
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
      ]),
  );
}

function queryParameters(query: z.ZodObject) {
  const schema = toSchema(query, "input") as {
    properties: Record<string, JsonSchema>;
    required?: string[];
  };
  return Object.entries(schema.properties).map(([name, property]) => ({
    name,
    in: "query",
    required: schema.required?.includes(name) ?? false,
    schema: property,
  }));
}

export function buildOpenApiDocument() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const op of operations) {
    const parameters = [
      ...(op.path.includes("{id}")
        ? [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }]
        : []),
      ...(op.query ? queryParameters(op.query) : []),
      ...(op.headers ?? []).map((header) => ({
        name: header.name,
        in: "header",
        required: header.required,
        description: header.description,
        schema: { type: "string", format: "uuid" },
      })),
    ];
    paths[op.path] ??= {};
    paths[op.path]![op.method] = {
      operationId: op.id,
      tags: [op.tag],
      summary: op.summary,
      ...(op.description ? { description: op.description } : {}),
      ...(op.auth ? { security: [{ bearer: [] }] } : {}),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(op.body
        ? {
            requestBody: {
              required: true,
              content: { "application/json": { schema: toSchema(op.body, "input") } },
            },
          }
        : {}),
      responses: {
        [String(op.success.status)]: {
          description: op.success.description,
          headers: { "X-Request-Id": { $ref: "#/components/headers/RequestId" } },
          ...(op.success.schema
            ? { content: { "application/json": { schema: responseRef(op.success.schema) } } }
            : {}),
        },
        ...errorResponses(op.errors),
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "ELVOREA API (app móvil)",
      version: API_VERSION,
      description:
        "API pública de ELVOREA para la app móvil de clientes. Proyecto de DEMOSTRACIÓN: los datos del salón son ficticios. Guía: docs/flutter/README.md.",
    },
    servers: [{ url: API_BASE_PATH }],
    tags: [
      { name: "Salón" },
      { name: "Acceso" },
      { name: "Reservas" },
      { name: "Mi cuenta" },
      { name: "Contacto" },
      { name: "Beauty Challenge" },
      { name: "Beauty Advisor" },
    ],
    paths,
    components: {
      securitySchemes: {
        bearer: {
          type: "http",
          scheme: "bearer",
          description: "Token de `verifyLoginCode`, válido 30 días",
        },
      },
      headers: {
        RequestId: {
          description: "Identificador de la petición; citarlo al informar de un error",
          schema: { type: "string" },
        },
        RetryAfter: {
          description: "Segundos que hay que esperar antes de reintentar",
          schema: { type: "integer" },
        },
      },
      schemas: {
        Error: {
          ...toSchema(c.errorBodySchema, "output"),
          description: "Formato único de error",
        },
        ErrorCode: { type: "string", enum: Object.keys(API_ERRORS) },
        ...Object.fromEntries(
          [...NAMED_RESPONSES].map(([schema, name]) => [name, toSchema(schema, "output")]),
        ),
      },
    },
  };
}

/** Guía de errores para la app, generada desde el mismo catálogo que usa el servidor. */
export function buildErrorGuide(): string {
  const rows = Object.entries(API_ERRORS).map(
    ([code, info]) => `| \`${code}\` | ${info.status} | ${info.when} | ${info.app} |`,
  );
  return [
    "# Errores de la API v1",
    "",
    "> Archivo generado por `npm run docs:api` desde `src/modules/api/errors.ts`. No lo edites a mano.",
    "",
    "Todas las respuestas de error tienen la misma forma:",
    "",
    "```json",
    '{ "error": { "code": "SLOT_TAKEN", "message": "La hora ya no está libre.", "requestId": "…" } }',
    "```",
    "",
    "- Decide siempre por `code`, nunca por `message` (es para depurar y puede cambiar).",
    "- `details` es opcional y solo aparece en los códigos que lo indican.",
    "- La cabecera `X-Request-Id` (y `requestId`) identifica la petición en los registros del servidor.",
    "- Un código nuevo puede aparecer en v1: trátalo como `INTERNAL_ERROR` si no lo conoces.",
    "",
    "| Código | HTTP | Cuándo ocurre | Qué hace la app |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}
