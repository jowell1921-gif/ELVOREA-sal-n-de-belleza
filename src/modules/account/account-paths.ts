/**
 * Ruta del área de cliente. En un archivo propio, sin Zod (E-031): la cabecera y el menú móvil la
 * usan en todas las páginas y no deben arrastrar los esquemas de `account-schemas.ts`.
 */
export const ACCOUNT_PATH = "/mi-cuenta" as const;
