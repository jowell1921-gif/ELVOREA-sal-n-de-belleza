import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

import { getTestDatabaseUrl } from "../db/test-database";
import { waitForEmail, waitForLoginCode } from "./outbox";

/**
 * «Mi cuenta» y Beauty Club en navegador real. El cliente y sus visitas se crean directamente en la
 * base de pruebas (las visitas completadas solo las marca el salón).
 */
test.use({ reducedMotion: "reduce" });

const A11Y_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DAY = 86_400_000;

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

/** Cliente con 4 visitas completadas (Premium) y una cita dentro de 6 días, fuera del horario. */
async function seedCustomer(email: string, projectIndex: number) {
  const client = new pg.Client({ connectionString: getTestDatabaseUrl() });
  await client.connect();
  try {
    const { rows } = await client.query<{
      id: string;
      name: string;
      durationMinutes: number;
      priceCents: number;
      professionalId: string;
    }>(
      `SELECT s.id, s.name, s."durationMinutes", s."priceCents", ps."professionalId"
       FROM services s JOIN professional_services ps ON ps."serviceId" = s.id
       ORDER BY s."sortOrder" LIMIT 1`,
    );
    const service = rows[0]!;
    const customer = await client.query<{ id: string }>(
      `INSERT INTO customers (id, "firstName", "lastName", email, phone, "updatedAt")
       VALUES (gen_random_uuid(), 'Lucía', 'Martín', $1, '600111222', now()) RETURNING id`,
      [email],
    );
    // A las 03:00 UTC + proyecto: fuera del horario, sin chocar con las reservas de otras pruebas.
    const base = new Date();
    base.setUTCHours(3 + projectIndex, 7, 0, 0);
    const starts = [6, -10, -40, -80, -120].map((days) => new Date(base.getTime() + days * DAY));
    for (const [index, startsAt] of starts.entries()) {
      await client.query(
        `INSERT INTO appointments (id, "customerId", "professionalId", "serviceId", "startsAt", "endsAt",
           status, "serviceName", "priceCents", "priceFrom", "durationMinutes", "idempotencyKey", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, false, $9, gen_random_uuid()::text, now())`,
        [
          customer.rows[0]!.id,
          service.professionalId,
          service.id,
          startsAt,
          new Date(startsAt.getTime() + service.durationMinutes * 60_000),
          index === 0 ? "CONFIRMED" : "COMPLETED",
          service.name,
          service.priceCents,
          service.durationMinutes,
        ],
      );
    }
  } finally {
    await client.end();
  }
}

test.describe("Mi cuenta", () => {
  test("acceso por código, unirse al club, anular, editar datos y eliminar la cuenta", async ({
    page,
  }, testInfo) => {
    const email = `cuenta-${testInfo.project.name}-${Date.now()}@correo.es`;
    await seedCustomer(email, testInfo.parallelIndex % 6);
    await acceptNecessaryCookies(page);

    await page.goto("/mi-cuenta");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await page.getByLabel("Correo electrónico").fill(email);
    await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Recibir el código" }).click();
    await page.getByLabel("Código de acceso").fill(await waitForLoginCode(email));
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Hola, Lucía" })).toBeVisible();

    // Unirse al club: el nivel sale de las 4 visitas completadas.
    await page.getByRole("checkbox", { name: /Quiero unirme al Beauty Club/ }).check();
    await page.getByRole("button", { name: "Unirme al Beauty Club" }).click();
    await expect(page.getByRole("progressbar", { name: "Hacia VIP" })).toBeVisible();
    await expect(page.locator('[aria-current="step"]')).toContainText("Premium");

    const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
    expect(results.violations).toEqual([]);

    // Anular la cita: confirmación en dos pasos y aviso por correo al cliente y al salón.
    await page.getByRole("button", { name: "Anular la cita" }).click();
    await page.getByRole("button", { name: "Sí, anular la cita" }).click();
    await expect(page.getByText("No tienes citas pendientes.")).toBeVisible();
    await waitForEmail(email, (entry) => entry.subject.startsWith("Has anulado tu cita"));
    await waitForEmail(
      "salon@example.com",
      (entry) => entry.text.includes(email) && entry.subject.startsWith("Cita anulada"),
    );

    await page.getByLabel("Apellidos").fill("Martín Ruiz");
    await page.getByRole("button", { name: "Guardar mis datos" }).click();
    await expect(page.getByText("Datos guardados.")).toBeVisible();

    await page.getByRole("checkbox", { name: /se borrarán mis datos personales/ }).check();
    await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
    await expect(page.getByText("Tu cuenta se ha eliminado")).toBeVisible();
    await expect(page.getByRole("button", { name: "Recibir el código" })).toBeVisible();
  });

  test("un correo sin reservas ve cómo empezar", async ({ page }, testInfo) => {
    const email = `nueva-${testInfo.project.name}-${Date.now()}@correo.es`;
    await acceptNecessaryCookies(page);
    await page.goto("/mi-cuenta");
    await page.getByLabel("Correo electrónico").fill(email);
    await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Recibir el código" }).click();
    await page.getByLabel("Código de acceso").fill(await waitForLoginCode(email));
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("Todavía no tienes ninguna cita")).toBeVisible();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page.getByRole("button", { name: "Recibir el código" })).toBeVisible();
  });
});

test.describe("Beauty Club", () => {
  test("la página pública muestra los niveles y es accesible", async ({ page }) => {
    await acceptNecessaryCookies(page);
    await page.goto("/beauty-club");
    await expect(page.getByRole("heading", { level: 1, name: "Beauty Club" })).toBeVisible();
    for (const name of ["Essential", "Premium", "VIP"]) {
      await expect(page.getByRole("heading", { level: 3, name })).toBeVisible();
    }
    await expect(page.getByText("Desde 4 visitas en 12 meses")).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
});
