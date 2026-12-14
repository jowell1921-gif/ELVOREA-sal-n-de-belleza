import { ApiError } from "@/modules/api/errors";
import { apiRoute } from "@/modules/api/http";

/** Cualquier otra ruta de /api/v1: 404 con el formato de error de la API (no la página HTML). */
const notFound = apiRoute<{ path: string[] }>(async () => {
  throw new ApiError("NOT_FOUND", "La ruta no existe en la API v1.");
});

export const GET = notFound;
export const POST = notFound;
export const PATCH = notFound;
export const PUT = notFound;
export const DELETE = notFound;
