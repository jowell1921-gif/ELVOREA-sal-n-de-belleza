import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Panel sin sesión: todo redirige al acceso. El inicio de sesión real se prueba con Supabase. */
test.use({ reducedMotion: "reduce" });

test.describe("panel de administración sin sesión", () => {
  for (const path of [
    "/admin",
    "/admin/citas",
    "/admin/citas/6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    "/admin/mensajes",
    "/admin/mensajes/6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    "/admin/beauty-club",
    // Fase 8 (E-030).
    "/admin/clientes",
    "/admin/clientes/6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    "/admin/servicios",
    "/admin/servicios/6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    "/admin/profesionales",
    "/admin/profesionales/6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    "/admin/horarios",
    "/admin/configuracion",
    "/admin/usuarios",
    "/admin/cuenta",
    "/admin/verificacion",
  ]) {
    test(`${path} redirige al acceso`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/acceso$/);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Panel del salón");
    });
  }

  test("la página de acceso no se indexa, no se guarda en caché y es accesible", async ({
    page,
  }) => {
    const response = await page.goto("/admin/acceso");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(response?.headers()["cache-control"]).toMatch(/no-store/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByLabel("Correo electrónico")).toBeVisible();
    await expect(page.getByLabel("Contraseña")).toHaveAttribute("type", "password");
    // Sin la cabecera ni el banner de cookies de la web pública.
    await expect(page.getByRole("region", { name: "Cookies y contenido externo" })).toHaveCount(0);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test("con credenciales incorrectas muestra un error genérico", async ({ page }) => {
    await page.goto("/admin/acceso");
    await page.getByLabel("Correo electrónico").fill("nadie@example.com");
    await page.getByLabel("Contraseña").fill("contraseña-incorrecta");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Correo o contraseña incorrectos" }),
    ).toBeVisible();
  });
});

test("la API de contacto rechaza envíos desde otras webs", async ({ request }) => {
  const response = await request.post("/api/contact", {
    headers: { origin: "https://malicioso.example", "content-type": "application/json" },
    data: {},
  });
  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual({ status: "verificationFailed" });
});
