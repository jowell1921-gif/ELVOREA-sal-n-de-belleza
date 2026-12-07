import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabaseConfig } from "./config";

/**
 * Cliente de Supabase para Server Components y Server Actions. Lee y escribe la sesión en cookies
 * (HttpOnly las gestiona @supabase/ssr). Se crea uno por petición. `null` si no está configurado.
 *
 * Para identificar al usuario en el servidor se usa SIEMPRE `auth.getClaims()` (verifica la firma
 * del token), nunca `auth.getSession()`, que lee la cookie sin revalidarla.
 */
export async function createSupabaseServerClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // En un Server Component no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  });
}
