/**
 * Abre el Beauty Advisor desde cualquier parte de la web (p. ej. las preguntas de ejemplo de la
 * Home) sin compartir estado de React: un evento del navegador que escucha el widget.
 */
export const ADVISOR_OPEN_EVENT = "elvorea:advisor-open";

export interface AdvisorOpenDetail {
  /** Pregunta que se envía al abrir (opcional). */
  question?: string;
}

export function openAdvisor(detail: AdvisorOpenDetail = {}): void {
  window.dispatchEvent(new CustomEvent<AdvisorOpenDetail>(ADVISOR_OPEN_EVENT, { detail }));
}
