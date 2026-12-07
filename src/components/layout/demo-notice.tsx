import { salon } from "@/content/salon";

/**
 * Aviso permanente de proyecto de demostración (E-002). No se puede cerrar: quien llegue a
 * cualquier página debe saber desde el primer momento que el salón y sus datos son ficticios.
 */
export function DemoNotice() {
  if (!salon.isDemo) return null;

  return (
    <aside
      aria-label="Aviso de proyecto de demostración"
      className="theme-dark bg-ink text-cream/85 px-4 py-2 text-center text-[0.8125rem] leading-snug"
    >
      <p>
        <strong className="text-champagne font-semibold">Web de demostración.</strong> {salon.name}{" "}
        no es un salón real: precios, equipo, opiniones y datos de contacto son ficticios.
      </p>
    </aside>
  );
}
