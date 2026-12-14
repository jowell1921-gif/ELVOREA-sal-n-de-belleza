import { apiRoute } from "@/modules/api/http";
import * as v1 from "@/modules/api/v1/handlers";

export const POST = apiRoute(v1.joinClub);
export const DELETE = apiRoute(v1.leaveClub);
