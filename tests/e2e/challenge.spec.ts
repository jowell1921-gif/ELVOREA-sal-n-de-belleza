import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Beauty Challenge (Fase 6): partida completa en móvil, tablet y escritorio, sin registro.
 * Con «reducir movimiento» para que axe analice cada pantalla ya asentada.
 */
test.use({ reducedMotion: "reduce" });

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Respuestas que llevan a «Práctico sin complicaciones» (práctico 9 puntos, clásico 6). */
const PRACTICAL_ANSWERS = [
  "Fácil de llevar cada día",
  "Lo de siempre, pero impecable",
  "Un corte que aguante semanas",
  "Blanco, negro y gris",
  "Uñas cuidadas, sin esmalte",
  "Lo justo, menos de una hora",
];

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("partida completa: progreso, volver atrás, resultado explicado y reserva", async ({
  page,
}) => {
  await page.goto("/beauty-challenge");
  await expect(page.getByRole("heading", { level: 1, name: "Beauty Challenge" })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole("button", { name: "Empezar" }).click();

  // Primera pregunta: el foco va al titular y la barra de progreso empieza en 0.
  const firstPrompt = page.getByRole("heading", {
    level: 2,
    name: "¿Qué look se parece más a ti?",
  });
  await expect(firstPrompt).toBeFocused();
  await expect(page.getByText("Pregunta 1 de 6")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await expectNoA11yViolations(page);
  await noHorizontalOverflow(page);

  await page.getByRole("button", { name: PRACTICAL_ANSWERS[0] }).click();
  await expect(page.getByText("Pregunta 2 de 6")).toBeVisible();

  // «Atrás» vuelve a la pregunta anterior y conserva la respuesta marcada.
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(firstPrompt).toBeFocused();
  await expect(page.getByRole("button", { name: PRACTICAL_ANSWERS[0] })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  for (const answer of PRACTICAL_ANSWERS) {
    await page.getByRole("button", { name: answer }).click();
  }

  const result = page.getByRole("heading", { level: 2, name: "Práctico sin complicaciones" });
  await expect(result).toBeFocused();
  await expect(page.getByText("Tu resultado")).toBeVisible();
  // El «por qué» enumera las respuestas que sumaron al perfil ganador.
  await expect(
    page.getByRole("listitem").filter({ hasText: "Fácil de llevar cada día" }),
  ).toBeVisible();
  await expect(page.getByText("no un diagnóstico", { exact: false }).first()).toBeVisible();
  await expectNoA11yViolations(page);
  await noHorizontalOverflow(page);

  // Cada servicio recomendado lleva a la reserva con el servicio ya elegido.
  await page.getByRole("link", { name: "Reservar Tinte de raíz" }).click();
  await expect(page).toHaveURL(/\/reservar\?servicio=tinte-raiz$/);
});

test("compartir copia el enlace del perfil (sin las respuestas) cuando no hay menú nativo", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // Simula un navegador de escritorio sin Web Share: se usa el portapapeles.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "share", { value: undefined, configurable: true });
  });
  await page.goto("/beauty-challenge");
  await page.getByRole("button", { name: "Empezar" }).click();
  for (const answer of PRACTICAL_ANSWERS) {
    await page.getByRole("button", { name: answer }).click();
  }

  await page.getByRole("button", { name: "Compartir resultado" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Enlace copiado" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/\/beauty-challenge\/practico$/);

  // «Volver a jugar» empieza de cero.
  await page.getByRole("button", { name: "Volver a jugar" }).click();
  await expect(page.getByText("Pregunta 1 de 6")).toBeVisible();
  await expect(page.getByRole("button", { name: PRACTICAL_ANSWERS[0] })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("la página compartida de un perfil muestra el perfil e invita a jugar", async ({ page }) => {
  await page.goto("/beauty-challenge/practico");
  await expect(
    page.getByRole("heading", { level: 1, name: "Práctico sin complicaciones" }),
  ).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/images\/gallery\//,
  );
  await expect(page.getByRole("heading", { level: 3, name: "Tinte de raíz" })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole("link", { name: "Haz tú el Beauty Challenge" }).click();
  await expect(page).toHaveURL(/\/beauty-challenge$/);

  expect((await page.goto("/beauty-challenge/no-existe"))?.status()).toBe(404);
});

test("la Home invita al juego", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Jugar al Beauty Challenge" }).click();
  await expect(page).toHaveURL(/\/beauty-challenge$/);
});
