/**
 * Configuración pública de Supabase Auth. La clave «publishable» (`sb_publishable_…`) es pública por
 * diseño: solo permite las operaciones que Supabase autoriza a un visitante. La clave secreta
 * (`sb_secret_…`) NUNCA se usa en la aplicación: solo en el script `npm run admin:user`, en tu ordenador.
 *
 * Devuelve `null` si no está configurado: la web pública funciona igual y el panel muestra un aviso.
 * Las variables NEXT_PUBLIC_* se escriben de forma literal para que Next.js las sustituya.
 */
export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) return null;
  try {
    if (new URL(url).protocol !== "https:" && !url.startsWith("http://localhost")) return null;
  } catch {
    return null;
  }
  return { url, publishableKey };
}
