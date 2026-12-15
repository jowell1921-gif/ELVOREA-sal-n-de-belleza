import "server-only";

import { revalidatePath } from "next/cache";

/**
 * Regenera la web pública tras un cambio en el panel (E-030): todas las páginas comparten el layout
 * de la web, así que se invalida desde la raíz. Las páginas del panel indicadas se refrescan también.
 */
export function refreshPublicSite(...adminPaths: string[]) {
  revalidatePath("/", "layout");
  for (const path of adminPaths) revalidatePath(path);
}
