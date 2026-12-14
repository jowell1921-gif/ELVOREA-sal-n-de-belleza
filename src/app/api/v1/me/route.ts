import { apiRoute } from "@/modules/api/http";
import * as v1 from "@/modules/api/v1/handlers";

export const GET = apiRoute(v1.getMe);
export const PATCH = apiRoute(v1.updateMe);
export const DELETE = apiRoute(v1.deleteMe);
