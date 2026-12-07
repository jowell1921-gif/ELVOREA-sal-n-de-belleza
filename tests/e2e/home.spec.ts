import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Pruebas de la Home y de la navegación de la Fase 1. Se ejecutan en móvil (360 px), tablet y
 * escritorio, con «reducir movimiento» activado para que todo el contenido sea visible al
 * analizarlo (las apariciones al hacer scroll dependen de la posición).
 */
test.use({ reducedMotion: "reduce" });

test.describe("Home", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("avisa desde el primer momento de que es una demostración", async ({ page }) => {
    const notice = page.getByRole("complementary", { name: "Aviso de proyecto de demostración" });
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("no es un salón real");
    await expect(page.getByRole("contentinfo")).toContainText("proyecto de demostración");
  });

  test("tiene un único h1 y todas las secciones previstas", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    for (const title of [
      "Un salón sin secciones para él o para ella",
      "De la carta",
      "Quién te atiende",
      "Cortes, color y detalles",
      "Beauty Club",
      "Beauty Advisor, tu asesor de belleza",
      "Lo que cuentan al salir",
      "Dónde estamos",
      "¿Te guardamos un sitio esta semana?",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
    }
  });

  test("no tiene desbordamiento horizontal", async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("no tiene infracciones de accesibilidad (WCAG 2.2 AA)", async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test("ofrece siempre un acceso visible a la reserva", async ({ page }) => {
    const bookingLinks = page.getByRole("link", { name: /^Reservar( cita)?$/ });
    await expect(bookingLinks.first()).toBeVisible();
    await page.mouse.wheel(0, 3000);
    // Tras desplazarse, la cabecera fija (escritorio) o el botón flotante (móvil) siguen visibles.
    const visible = await bookingLinks.evaluateAll((links) =>
      links.some((link) => {
        const rect = link.getBoundingClientRect();
        return rect.width > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight;
      }),
    );
    expect(visible).toBe(true);
  });

  test("permite saltar al contenido con el teclado", async ({ page }) => {
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
  });
});

test.describe("Menú móvil", () => {
  test("se abre, se cierra con Escape y devuelve el foco", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name === "desktop",
      "En escritorio la navegación está siempre visible",
    );
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Abrir menú" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Menú" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Servicios" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("navega y se cierra al elegir una sección", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name === "desktop",
      "En escritorio la navegación está siempre visible",
    );
    await page.goto("/");

    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page.getByRole("dialog", { name: "Menú" }).getByRole("link", { name: "Equipo" }).click();
    await expect(page).toHaveURL(/\/equipo$/);
    await expect(page.getByRole("dialog", { name: "Menú" })).toBeHidden();
  });
});

test.describe("Secciones en preparación y 404", () => {
  test("una sección pendiente lo indica y no se indexa", async ({ page }) => {
    await page.goto("/beauty-challenge");
    await expect(page.getByRole("heading", { level: 1, name: "Beauty Challenge" })).toBeVisible();
    await expect(page.getByText("En preparación")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("una URL inexistente muestra la página 404", async ({ page }) => {
    const response = await page.goto("/no-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
  });
});
