// Comprobación de un despliegue (Fase 10, E-032): npm run check:deploy -- https://tu-web.vercel.app
// Solo lee: pide páginas y cabeceras públicas y no envía datos ni crea nada.
const base = process.argv[2]?.replace(/\/$/, "");
if (!base || !/^https?:\/\//.test(base)) {
  console.error("Uso: npm run check:deploy -- https://tu-web.vercel.app");
  process.exit(1);
}

const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok, detail });

async function get(path, init) {
  const response = await fetch(base + path, { redirect: "manual", ...init });
  return { response, text: await response.text() };
}

const pages = [
  "/",
  "/servicios",
  "/galeria",
  "/contacto",
  "/reservar",
  "/beauty-club",
  "/beauty-challenge",
  "/privacidad",
  "/cookies",
  "/aviso-legal",
];
for (const path of pages) {
  const { response, text } = await get(path);
  check(`${path} responde 200`, response.status === 200, String(response.status));
  if (path === "/") {
    const h = response.headers;
    check(
      "HTTPS con HSTS",
      base.startsWith("https://") && Boolean(h.get("strict-transport-security")),
    );
    check("Content-Security-Policy", Boolean(h.get("content-security-policy")));
    check("X-Frame-Options DENY", h.get("x-frame-options") === "DENY");
    check("Sin cabecera X-Powered-By", !h.get("x-powered-by"));
    check("Aviso de demostración visible", /Web de demostración/.test(text));
    check("Imagen para compartir", /property="og:image"/.test(text));
    const urls = [...text.matchAll(/href="(https?:\/\/[^"/]+)/g)].map((m) => m[1]);
    check(
      "Sin enlaces a localhost",
      !text.includes("localhost"),
      urls.filter((u) => u.includes("localhost")).join(" "),
    );
  }
}

const notFound = await get("/pagina-que-no-existe");
check("Página 404", notFound.response.status === 404, String(notFound.response.status));

const admin = await get("/admin");
check(
  "El panel pide iniciar sesión",
  [302, 303, 307, 308].includes(admin.response.status),
  String(admin.response.status),
);
check("El panel no se indexa", /noindex/.test(admin.response.headers.get("x-robots-tag") ?? ""));

const robots = await get("/robots.txt");
check(
  "robots.txt",
  robots.response.status === 200,
  robots.text.split("\n").slice(0, 2).join(" | "),
);

const salon = await get("/api/v1/salon");
check(
  "API de la app (/api/v1/salon)",
  salon.response.status === 200,
  String(salon.response.status),
);

const foreign = await get("/api/advisor", {
  method: "POST",
  headers: { "content-type": "application/json", origin: "https://otra-web.example" },
  body: JSON.stringify({ messages: [{ role: "user", text: "hola" }] }),
});
check(
  "La API rechaza otras webs",
  foreign.response.status === 403,
  String(foreign.response.status),
);

// La tarea programada solo la puede lanzar Vercel (E-034).
const cron = await get("/api/cron/daily");
check(
  "La tarea diaria exige el secreto",
  cron.response.status === 401,
  String(cron.response.status),
);

let failed = 0;
for (const { name, ok, detail } of checks) {
  if (!ok) failed++;
  console.log(
    `${ok ? "✓" : "✗"} ${name}${detail && !ok ? ` (${detail})` : detail && name === "robots.txt" ? ` (${detail})` : ""}`,
  );
}
console.log(failed ? `\n${failed} comprobación(es) fallida(s).` : "\nTodo correcto.");
process.exit(failed ? 1 : 0);
