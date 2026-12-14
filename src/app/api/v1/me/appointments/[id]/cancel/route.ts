import { apiRoute } from "@/modules/api/http";
import * as v1 from "@/modules/api/v1/handlers";

export const POST = apiRoute<{ id: string }>((context, { id }) =>
  v1.cancelAppointment(context, id),
);
