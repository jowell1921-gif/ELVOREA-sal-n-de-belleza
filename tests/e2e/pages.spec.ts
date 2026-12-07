import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Pruebas de las páginas comerciales, legales, cookies y SEO (Fase 2). */
test.use({ reducedMotion: "reduce" });

const CONSENT_COOKIE = "elvorea_consent";

/** Guarda una decisión de cookies para que el banner no interfiera en la prueba. */
async function decideCookies(page: Page, externalMedia: boolean) {
  const value = encodeURIComponent(
    JSON.stringify({ version: 1, externalMedia, decidedAt: new Date().toISOString() }),
  );
  await page
    .context()
    .addCookies([{ name: CONSENT_COOKIE, value, url: "http://localhost:3200", sameSite: "Lax" }]);
}

const PAGES = [
  "/servicios",
  "/servicios/coloracion",
  "/equipo",
  "/galeria",
  "/contacto",
  "/privacidad",
  "/cookies",
  "/aviso-legal",
];

test.describe("Calidad de todas las páginas", () => {
  for (const path of PAGES) {
    test(`${path}: un h1, sin desbordamiento y sin infracciones de accesibilidad`, async ({
      page,
    }) => {
      await decideCookies(page, false);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});

test.describe("Servicios y equipo", () => {
  test.beforeEach(async ({ page }) => decideCookies(page, false));

  test("de la carta a una categoría con precio, duración y profesionales", async ({ page }) => {
    await page.goto("/servicios");
    await page.getByRole("link", { name: "Barbería", exact: true }).click();
    await expect(page).toHaveURL(/\/servicios\/barberia$/);
    await expect(page.getByRole("heading", { level: 1, name: "Barbería" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Afeitado clásico" })).toBeVisible();
    await expect(page.getByText("20 €").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Marco Alonso" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Reservar afeitado clásico" })).toHaveAttribute(
      "href",
      "/reservar?servicio=afeitado-clasico",
    );
  });

  test("cada perfil enlaza la reserva con su profesional", async ({ page }) => {
    await page.goto("/equipo");
    // Un perfil por profesional (cada nombre es un h2 con id «<slug>-name»).
    await expect(page.locator('h2[id$="-name"]')).toHaveCount(5);
    await expect(page.getByRole("link", { name: "Reservar con Lucía" })).toHaveAttribute(
      "href",
      "/reservar?profesional=lucia-ferrer",
    );
  });
});

test.describe("Galería", () => {
  test("filtra y abre la vista ampliada, navegable con teclado", async ({ page }) => {
    await decideCookies(page, false);
    await page.goto("/galeria");
    await page.getByRole("button", { name: "Transformaciones" }).click();
    await expect(page.getByRole("button", { name: /^Ampliar/ })).toHaveCount(2);

    const first = page.getByRole("button", { name: /^Ampliar/ }).first();
    await first.click();
    const dialog = page.getByRole("dialog", { name: "Imagen ampliada" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("1 de 2")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("2 de 2")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

test.describe("Contacto", () => {
  test("valida en español, verifica que no es un bot y envía el mensaje", async ({
    page,
  }, testInfo) => {
    await decideCookies(page, false);
    await page.goto("/contacto");
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(page.getByText("Escribe tu nombre (al menos 2 caracteres).")).toBeVisible();
    await expect(page.getByLabel("Nombre")).toBeFocused();

    await page.getByLabel("Nombre").fill("Ana López");
    // Un correo por tamaño de pantalla: las tres pruebas no comparten el límite por remitente.
    await page.getByLabel("Correo electrónico").fill(`ana.${testInfo.project.name}@example.com`);
    await page.getByLabel("Mensaje", { exact: true }).fill("Quería información sobre el balayage.");
    await page.getByRole("checkbox", { name: /política de privacidad/ }).check();
    // Turnstile con la clave de prueba oficial: verifica sola en unos instantes.
    await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(page.getByText("Mensaje enviado.")).toBeVisible();
    await expect(page.getByLabel("Nombre")).toHaveValue("");
  });

  test("el mapa no contacta con terceros sin permiso y se carga al pedirlo", async ({ page }) => {
    await decideCookies(page, false);
    const osmRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("openstreetmap.org")) osmRequests.push(request.url());
    });
    await page.goto("/contacto");
    await expect(page.getByRole("button", { name: "Cargar mapa" })).toBeVisible();
    expect(osmRequests).toHaveLength(0);

    await page.getByRole("button", { name: "Cargar mapa" }).click();
    await expect(page.locator('iframe[title^="Mapa"]')).toHaveAttribute(
      "src",
      /openstreetmap\.org/,
    );
  });

  test("con consentimiento previo el mapa se carga directamente", async ({ page }) => {
    await decideCookies(page, true);
    await page.goto("/contacto");
    await expect(page.locator('iframe[title^="Mapa"]')).toBeVisible();
  });
});

test.describe("Banner de cookies", () => {
  test("aparece en la primera visita y recuerda «Rechazar»", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Cookies y contenido externo" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Rechazar" }).click();
    await expect(banner).toBeHidden();
    await page.reload();
    await expect(page.getByRole("region", { name: "Cookies y contenido externo" })).toBeHidden();
  });

  test("permite configurar y cambiar la decisión desde el pie", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Cookies y contenido externo" })
      .getByRole("button", { name: "Configurar" })
      .click();
    const settings = page.getByRole("dialog", { name: "Configurar cookies" });
    const mapToggle = settings.getByRole("checkbox", { name: /Mapas y contenido externo/ });
    // Nada opcional activado por defecto.
    await expect(mapToggle).not.toBeChecked();
    await mapToggle.check();
    await settings.getByRole("button", { name: "Guardar selección" }).click();
    await expect(settings).toBeHidden();

    await page.getByRole("button", { name: "Configurar cookies" }).click();
    await expect(
      page
        .getByRole("dialog", { name: "Configurar cookies" })
        .getByRole("checkbox", { name: /Mapas y contenido externo/ }),
    ).toBeChecked();
  });
});

test.describe("Legal y SEO", () => {
  test("las páginas legales marcan los datos pendientes y no se indexan", async ({ page }) => {
    await decideCookies(page, false);
    await page.goto("/aviso-legal");
    await expect(page.getByText("[Pendiente: nombre del titular]").first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("la demo no se indexa: robots.txt bloquea el rastreo", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /");
  });

  test("las páginas tienen título, descripción, canónica y datos estructurados", async ({
    page,
  }) => {
    await decideCookies(page, false);
    await page.goto("/servicios/coloracion");
    await expect(page).toHaveTitle("Coloración en Madrid | ELVOREA");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/servicios\/coloracion$/,
    );
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLd.some((text) => text.includes('"BreadcrumbList"'))).toBe(true);
  });
});
