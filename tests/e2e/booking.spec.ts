import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { waitForEmail, waitForLoginCode } from "./outbox";

/**
 * Reserva completa en navegador real: agenda de la base de pruebas, Turnstile con la clave de
 * prueba oficial y correos guardados en el buzón de pruebas (de ahí se lee el código).
 */
test.use({ reducedMotion: "reduce" });

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function acceptNecessaryCookies(page: Page) {
  const value = encodeURIComponent(
    JSON.stringify({ version: 1, externalMedia: false, decidedAt: new Date().toISOString() }),
  );
  await page
    .context()
    .addCookies([
      { name: "elvorea_consent", value, url: "http://localhost:3200", sameSite: "Lax" },
    ]);
}

const stepTitle = (page: Page) => page.locator("#booking-step-title");

/** Elige el primer día con horas libres y la hora número `slotIndex` de ese día. */
async function chooseDateAndTime(page: Page, slotIndex: number) {
  await expect(stepTitle(page)).toHaveText("Elige el día");
  const days = page
    .getByRole("list", { name: /^Días de/ })
    .getByRole("button", { disabled: false });
  // Si este mes ya no tiene horas libres, se pasa al siguiente.
  await expect(page.getByText(/horas libres|No quedan horas/).first()).toBeVisible({
    timeout: 15_000,
  });
  if ((await days.count()) === 0) await page.getByRole("button", { name: "Mes siguiente" }).click();
  await days.first().click();

  await expect(stepTitle(page)).toHaveText("Elige la hora");
  const times = page.getByRole("button", { name: /^\d{2}:\d{2}$/ });
  await expect(times.first()).toBeVisible({ timeout: 15_000 });
  const count = await times.count();
  const chosen = times.nth(Math.min(slotIndex, count - 1));
  const label = await chosen.textContent();
  await chosen.click();
  return label ?? "";
}

test.describe("reserva online", () => {
  test("reserva completa: servicio, profesional, fecha, hora, datos y código por correo", async ({
    page,
  }, testInfo) => {
    const email = `cliente.${testInfo.project.name}@example.com`;
    // Cada tamaño de pantalla reserva una hora distinta: las tres pruebas no compiten por el mismo hueco.
    const slotIndex = ["mobile", "tablet", "desktop"].indexOf(testInfo.project.name) * 3;

    await acceptNecessaryCookies(page);
    await page.goto("/reservar");
    await expect(page.getByRole("heading", { level: 1, name: "Reserva tu cita" })).toBeVisible();

    await page.getByRole("button", { name: /^Peluquería femenina/ }).click();
    await expect(stepTitle(page)).toHaveText("Elige el servicio");
    await expect(stepTitle(page)).toBeFocused();
    await page.getByRole("button", { name: /^Corte y peinado/ }).click();

    await expect(stepTitle(page)).toHaveText("¿Con quién?");
    await page.getByRole("button", { name: /^Sin preferencia/ }).click();

    const time = await chooseDateAndTime(page, slotIndex);
    await expect(page.getByRole("complementary", { name: "Tu cita" })).toContainText(time);

    await expect(stepTitle(page)).toHaveText("Tus datos");
    // Validación en español antes de enviar nada.
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Escribe tu nombre (al menos 2 caracteres).")).toBeVisible();

    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("Apellidos").fill("López");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Teléfono").fill("600 000 000");
    await page.getByRole("checkbox", { name: /política de privacidad/ }).check();
    await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Continuar" }).click();

    await expect(page.getByText(`Te hemos enviado un código de 6 cifras a ${email}`)).toBeVisible();
    await page.getByLabel("Código de acceso").fill("000000");
    await page.getByRole("button", { name: "Confirmar la reserva" }).click();
    await expect(page.getByText("El código no es correcto")).toBeVisible();

    await page.getByLabel("Código de acceso").fill(await waitForLoginCode(email));
    await page.getByRole("button", { name: "Confirmar la reserva" }).click();

    await expect(stepTitle(page)).toHaveText("¡Listo! Tu solicitud está hecha");
    await expect(page.getByText("Solicitud registrada")).toBeVisible();
    await expect(page.getByText(time, { exact: true })).toBeVisible();
    const received = await waitForEmail(email, (entry) =>
      entry.subject.startsWith("Hemos recibido"),
    );
    expect(received.text).toContain(`Hora: ${time}`);
    await waitForEmail("salon@example.com", (entry) => entry.text.includes(email));

    // Con el correo ya verificado, la siguiente reserva no pide código.
    await page.getByRole("button", { name: "Reservar otra cita" }).click();
    await page.getByRole("button", { name: /^Peluquería femenina/ }).click();
    await page.getByRole("button", { name: /^Corte y peinado/ }).click();
    await page.getByRole("button", { name: /^Sin preferencia/ }).click();
    // Cinco horas después de la primera: la misma persona no puede tener dos citas solapadas.
    await chooseDateAndTime(page, slotIndex + 10);
    await expect(page.getByText(`Reservas con el correo verificado ${email}`)).toBeVisible();
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Ana");
    await page.getByRole("checkbox", { name: /política de privacidad/ }).check();
    await page.getByRole("button", { name: "Confirmar la reserva" }).click();
    await expect(page.getByText("Solicitud registrada")).toBeVisible();
  });

  test("desde el perfil de un profesional y un servicio, empieza por la fecha", async ({
    page,
  }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/reservar?servicio=corte-y-peinado&profesional=lucia-ferrer");
    await expect(stepTitle(page)).toHaveText("Elige el día");
    const summary = page.getByRole("complementary", { name: "Tu cita" });
    await expect(summary).toContainText("Corte y peinado");
    await expect(summary).toContainText("Lucía Ferrer");
  });

  test("con solo el profesional, ofrece sus servicios y permite ver todos", async ({ page }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/reservar?profesional=marco-alonso");
    await expect(page.getByText("Servicios que realiza Marco Alonso.")).toBeVisible();
    const categories = page.getByRole("list", { name: "Especialidades" }).getByRole("button");
    const filtered = await categories.count();
    await page.getByRole("button", { name: "Ver todos" }).click();
    expect(await categories.count()).toBeGreaterThan(filtered);
  });

  test("los pasos son accesibles y no desbordan la pantalla", async ({ page }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/reservar?servicio=corte-y-peinado");
    await expect(stepTitle(page)).toHaveText("¿Con quién?");
    await page.getByRole("button", { name: /^Sin preferencia/ }).click();
    await expect(page.getByText(/horas libres|No quedan horas/).first()).toBeVisible({
      timeout: 15_000,
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("en la página de reserva no aparece el botón flotante de reservar", async ({ page }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/servicios");
    const floating = page.getByRole("link", { name: "Reservar", exact: true });
    const isMobile = (page.viewportSize()?.width ?? 1024) < 640;
    if (isMobile) await expect(floating).toBeVisible();
    await page.goto("/reservar");
    await expect(stepTitle(page)).toBeVisible();
    await expect(floating).toHaveCount(0);
  });

  test("la API no acepta reservas sin sesión ni desde otras webs", async ({ request }) => {
    const body = {
      serviceSlug: "corte-y-peinado",
      professionalSlug: null,
      date: "2030-01-01",
      time: "10:00",
      firstName: "Ana",
      lastName: "López",
      phone: "600000000",
      privacy: true,
      idempotencyKey: "6f1c2b9e-0d3a-4f5b-9c1e-2a7b8c9d0e1f",
    };
    const own = await request.post("/api/bookings", {
      headers: { origin: "http://localhost:3200" },
      data: body,
    });
    expect(own.status()).toBe(401);
    const foreign = await request.post("/api/bookings", {
      headers: { origin: "https://malicioso.example" },
      data: body,
    });
    expect(foreign.status()).toBe(400);
  });
});
