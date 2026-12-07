/** Enlace para saltar la navegación con el teclado (WCAG 2.4.1). Visible solo al recibir el foco. */
export function SkipLink() {
  return (
    <a
      href="#contenido"
      className="bg-ink text-cream sr-only z-50 rounded-full px-5 py-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Saltar al contenido
    </a>
  );
}
