import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const CONSENT_COOKIE = "elvorea_consent";

/**
 * Beauty Advisor (Fase 7): el servidor de pruebas no tiene clave de Gemini, así que el asistente
 * responde en modo básico (respuestas predefinidas con datos reales de la carta). Se comprueba el
 * widget en móvil, tablet y escritorio: apertura, sugerencias, respuesta, enlaces, error y teclado.
 */
test.use({ reducedMotion: "reduce" });

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Decisión de cookies guardada de antemano: el banner no se superpone al widget.
test.beforeEach(async ({ page }) => {
  const value = encodeURIComponent(
    JSON.stringify({ version: 1, externalMedia: false, decidedAt: new Date().toISOString() }),
  );
  await page
    .context()
    .addCookies([{ name: CONSENT_COOKIE, value, url: "http://localhost:3200", sameSite: "Lax" }]);
});

async function openAdvisor(page: Page) {
  await page.getByRole("button", { name: "Abrir el Beauty Advisor" }).click();
  const dialog = page.getByRole("dialog", { name: "Beauty Advisor" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("conversación en modo básico: sugerencia, respuesta con enlace y reserva", async ({
  page,
}) => {
  await page.goto("/servicios");
  const dialog = await openAdvisor(page);

  await expect(dialog.getByText(/soy el Beauty Advisor de ELVOREA/)).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Escribe tu pregunta" })).toBeFocused();
  await expect(dialog.getByText(/No escribas datos personales/)).toBeVisible();

  await dialog.getByRole("button", { name: "¿Qué horario tenéis?" }).click();
  await expect(dialog.getByText(/Martes: 10:00/)).toBeVisible();
  await expect(dialog.getByText("Modo básico", { exact: true })).toBeVisible();
  // Las sugerencias desaparecen tras la primera pregunta.
  await expect(dialog.getByRole("button", { name: "¿Qué horario tenéis?" })).toHaveCount(0);

  await dialog
    .getByRole("textbox", { name: "Escribe tu pregunta" })
    .fill("¿Cuánto cuesta el balayage?");
  await dialog.getByRole("textbox", { name: "Escribe tu pregunta" }).press("Enter");
  await expect(dialog.getByText(/Balayage: desde 115/)).toBeVisible();

  const results = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(A11Y_TAGS)
    .analyze();
  expect(results.violations).toEqual([]);

  await dialog.getByRole("link", { name: "Reservar balayage" }).click();
  await expect(page).toHaveURL(/\/reservar\?servicio=balayage/);
  await expect(page.getByRole("dialog", { name: "Beauty Advisor" })).toHaveCount(0);
});

test("no diagnostica: las preguntas de salud reciben una respuesta fija", async ({ page }) => {
  await page.goto("/servicios");
  const dialog = await openAdvisor(page);
  await dialog
    .getByRole("textbox", { name: "Escribe tu pregunta" })
    .fill("Tengo dermatitis, ¿qué me pongo?");
  await dialog.getByRole("button", { name: "Enviar" }).click();
  await expect(dialog.getByText(/debe valorar un profesional sanitario/)).toBeVisible();
});

test("en móvil, los botones flotantes no tapan los del hero y vuelven al desplazarse", async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 1024) >= 640, "Solo afecta al móvil (E-031).");
  await page.goto("/");
  const launcher = page.getByRole("button", { name: "Abrir el Beauty Advisor" });
  const floatingBooking = page
    .locator(".fixed")
    .getByRole("link", { name: "Reservar", exact: true });
  await expect(page.getByRole("link", { name: "Reservar cita" }).first()).toBeInViewport();
  await expect(launcher).toBeHidden();
  await expect(floatingBooking).toBeHidden();

  await page.mouse.wheel(0, 1200);
  await expect(launcher).toBeVisible();
  await expect(floatingBooking).toBeVisible();
});

test("Escape cierra el asistente y devuelve el foco al botón", async ({ page }) => {
  await page.goto("/contacto");
  const dialog = await openAdvisor(page);
  await dialog.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir el Beauty Advisor" })).toBeFocused();
});

test("si no hay conexión muestra un error comprensible y permite reintentar", async ({ page }) => {
  await page.goto("/servicios");
  const dialog = await openAdvisor(page);
  await page.route("**/api/advisor", (route) => route.abort());
  await dialog.getByRole("textbox", { name: "Escribe tu pregunta" }).fill("¿Dónde estáis?");
  await dialog.getByRole("button", { name: "Enviar" }).click();
  await expect(dialog.getByRole("alert")).toContainText("No hay conexión con el asistente");
  // La pregunta vuelve al campo para no perderla.
  await expect(dialog.getByRole("textbox", { name: "Escribe tu pregunta" })).toHaveValue(
    "¿Dónde estáis?",
  );
  await page.unroute("**/api/advisor");
  await dialog.getByRole("button", { name: "Reintentar" }).click();
  await expect(dialog.getByText(/dirección es ficticia/)).toBeVisible();
});

test("las preguntas de ejemplo de la Home abren el asistente y la envían", async ({ page }) => {
  await page.goto("/");
  const example = page
    .getByRole("button", { name: "¿Cuánto dura una manicura semipermanente?" })
    .first();
  const dialog = page.getByRole("dialog", { name: "Beauty Advisor" });
  // La Home es la página más pesada: se reintenta el clic hasta que la página está hidratada.
  await expect(async () => {
    await example.click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(dialog.getByText(/Manicura semipermanente: 25/).first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("la ruta del asistente rechaza peticiones de otro origen", async ({ request }) => {
  const response = await request.post("/api/advisor", {
    headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    data: { messages: [{ role: "user", text: "Hola" }] },
  });
  expect(response.status()).toBe(403);
});
