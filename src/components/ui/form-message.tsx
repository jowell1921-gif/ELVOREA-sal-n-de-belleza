/** Resultado de un formulario: se anuncia como estado (éxito) o como alerta (error). */
export function FormMessage({ ok, message }: { ok: boolean; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p role={ok ? "status" : "alert"} className={ok ? "text-bronze text-sm" : "text-error text-sm"}>
      {message}
    </p>
  );
}
