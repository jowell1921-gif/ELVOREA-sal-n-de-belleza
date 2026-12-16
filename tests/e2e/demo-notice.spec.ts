import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Ventana de aviso de demostración (E-033): sale al entrar, se cierra con la X, con «Entendido» o
 * con Escape, y no vuelve a salir en el resto de la visita. Se prueba sin la cookie que el resto
 * de pruebas usa para darla por cerrada.
 */
test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: "reduce" });

const notice = (page: Page) => page.getByRole("dialog", { name: "Web de demostración" });

test.describe("Aviso de demostración", () => {
  test("sale al entrar, sin bloquear la página, y es accesible", async ({ page }) => {
    await page.goto("/");
    await expect(notice(page)).toBeVisible();
    await expect(notice(page)).toContainText("no es un salón real");
    // No es modal: el resto de la página sigue disponible.
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => window.scrollBy(0, 600));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const results = await new AxeBuilder({ page }).include("[data-demo-dialog]").analyze();
    expect(results.violations).toEqual([]);
  });

  test("la X lo cierra y no vuelve en otras páginas de la visita", async ({ page }) => {
    await page.goto("/");
    await notice(page).getByRole("button", { name: "Cerrar el aviso" }).click();
    await expect(notice(page)).toBeHidden();
    await page.goto("/servicios");
    await expect(page.locator("[data-demo-dialog]")).toBeHidden();
  });

  test("también se cierra con «Entendido» y con Escape", async ({ page }) => {
    await page.goto("/");
    await notice(page).getByRole("button", { name: "Entendido" }).click();
    await expect(notice(page)).toBeHidden();

    await page.context().clearCookies();
    await page.goto("/galeria");
    await expect(notice(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(notice(page)).toBeHidden();
  });
});
