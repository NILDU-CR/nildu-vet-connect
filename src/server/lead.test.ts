import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { MAX_CUERPO, TURNSTILE_SECRETO_PRUEBA, crearManejadorLead, solicitudDeBackoffice, validarLead } from "./lead.ts";
import type { Entorno, Lead } from "./lead.ts";

// Ninguna prueba sale a internet: el fetch es falso y responde según la URL.

const ENV: Entorno = {
  TURNSTILE_SECRET_KEY: "secreto-turnstile",
  LEADS_API_URL: "https://api.ejemplo.test",
  LEADS_API_KEY: "llave-leads",
};

const CUERPO = {
  nombre: "Ana",
  apellido: "Mora",
  correo: "ana@example.com",
  telefono: "+506 8888 0000",
  veterinaria: "Vet Demo",
  pais: "Costa Rica",
  idioma: "es",
  turnstile: "token-turnstile",
};

const COTIZACION = { periodo: "anual", volumen: false, usuarios: 5, totalUsd: 850 };
const CUERPO_COMPLETO = { ...CUERPO, codigoPais: "CR", cotizacion: COTIZACION };

// Datos del lead que no deben aparecer en los registros, ni los secretos.
const PRIVADO = ["ana@example.com", "88880000", "Vet Demo", "Mora", "secreto-turnstile", "token-turnstile", "llave-leads"];

type Llamada = { url: string; init: RequestInit };
type Respondedor = (init: RequestInit) => Response | Promise<Response>;

const json = (status: number, cuerpo: unknown) => () => new Response(JSON.stringify(cuerpo), { status });

const sinRespuesta = () => {
  throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
};

const RESPUESTAS: Record<string, Respondedor> = {
  siteverify: json(200, { success: true, hostname: "www.nildu.com", "error-codes": [] }),
  intake: () => new Response(null, { status: 204 }),
};

const tipoDe = (url: string) => (url.includes("/siteverify") ? "siteverify" : url.endsWith("/leads/intake") ? "intake" : "otra");

function fetchFalso(cambios: Partial<Record<string, Respondedor>> = {}) {
  const llamadas: Llamada[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    llamadas.push({ url: u, init: init ?? {} });
    const responder = cambios[tipoDe(u)] ?? RESPUESTAS[tipoDe(u)];
    if (!responder) throw new Error(`URL inesperada: ${u}`);
    return responder(init ?? {});
  }) as typeof fetch;
  const de = (tipo: string) => llamadas.filter((l) => tipoDe(l.url) === tipo);
  const tipos = () => llamadas.map((l) => tipoDe(l.url));
  return { impl, llamadas, de, tipos };
}

// Silencia la consola durante la prueba y guarda lo que se registró, para revisar que no lleve datos del lead.
function consola(t: TestContext) {
  const lineas: Record<"error" | "warn" | "info", string[]> = { error: [], warn: [], info: [] };
  for (const nivel of ["error", "warn", "info"] as const) {
    t.mock.method(console, nivel, (...args: unknown[]) => lineas[nivel].push(args.map(String).join(" ")));
  }
  return lineas;
}

function sinDatosPrivados(lineas: string[]) {
  for (const linea of lineas) for (const dato of PRIVADO) assert.ok(!linea.includes(dato), `el registro incluye "${dato}": ${linea}`);
}

type OpcionesSolicitud = { method?: string; headers?: Record<string, string>; crudo?: string };

function solicitud(cuerpo: unknown = CUERPO, { method = "POST", headers = {}, crudo }: OpcionesSolicitud = {}) {
  const sinCuerpo = method === "GET" || method === "HEAD";
  return new Request("https://www.nildu.com/api/lead", {
    method,
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.7, 10.0.0.1", ...headers },
    body: sinCuerpo ? undefined : (crudo ?? JSON.stringify(cuerpo)),
  });
}

async function leer(res: Response) {
  return { status: res.status, cuerpo: (await res.json()) as { ok: boolean; error?: string } };
}

const formulario = (init: RequestInit) => new URLSearchParams(String(init.body));
const jsonDe = (init: RequestInit) => JSON.parse(String(init.body));

// El lead ya validado de un cuerpo que sirve.
function leadDe(cuerpo: unknown): Lead {
  const v = validarLead(cuerpo);
  assert.ok(v && "lead" in v);
  return v.lead;
}

test("guarda en el back office y responde ok", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(res.headers.get("cache-control"), "no-store");
  // Nada se guarda antes de verificar que es una persona, y no se llama a nadie más: el aviso por correo lo manda PortalAPI.
  assert.deepEqual(f.tipos(), ["siteverify", "intake"]);
  assert.deepEqual(log.error, []);
});

test("Turnstile: envía la llave secreta, el token y la IP de la persona", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  const [v] = f.de("siteverify");
  assert.equal(v.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(v.init.method, "POST");
  assert.ok(v.init.signal instanceof AbortSignal);
  const datos = formulario(v.init);
  assert.equal(datos.get("secret"), "secreto-turnstile");
  assert.equal(datos.get("response"), "token-turnstile");
  assert.equal(datos.get("remoteip"), "203.0.113.7");
});

test("Turnstile: sin x-forwarded-for usa x-real-ip, y sin ninguna no envía remoteip", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  const conRealIp = solicitud();
  conRealIp.headers.delete("x-forwarded-for");
  conRealIp.headers.set("x-real-ip", "198.51.100.9");
  await manejar(conRealIp);
  const sinIp = solicitud();
  sinIp.headers.delete("x-forwarded-for");
  await manejar(sinIp);
  const [primera, segunda] = f.de("siteverify");
  assert.equal(formulario(primera.init).get("remoteip"), "198.51.100.9");
  assert.equal(formulario(segunda.init).has("remoteip"), false);
});

test("back office: envía la solicitud con la llave en el encabezado y los datos sueltos", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud(CUERPO_COMPLETO));
  assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  const [{ url, init }] = f.de("intake");
  assert.equal(url, "https://api.ejemplo.test/leads/intake");
  assert.equal(init.method, "POST");
  // Una redirección se llevaría la llave a otra dirección.
  assert.equal(init.redirect, "manual");
  assert.ok(init.signal instanceof AbortSignal);
  const encabezados = new Headers(init.headers);
  assert.equal(encabezados.get("x-job-key"), "llave-leads");
  assert.equal(encabezados.get("content-type"), "application/json");
  assert.deepEqual(jsonDe(init), {
    SubmissionKey: createHash("sha256").update("token-turnstile").digest("hex"),
    PracticeName: "Vet Demo",
    FirstName: "Ana",
    LastName: "Mora",
    Email: "ana@example.com",
    Phone: "50688880000",
    Country: "Costa Rica",
    CountryCode: "CR",
    Language: "es",
    PlanPeriod: "annual",
    PlanUsers: 5,
    PlanVolume: false,
    QuotedTotalUsd: 850,
  });
  assert.deepEqual(log.error, []);
});

test("back office: nunca recibe la IP de la persona ni el token de Turnstile", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud(CUERPO_COMPLETO));
  const [{ url, init }] = f.de("intake");
  const enviado = [url, String(init.body), JSON.stringify([...new Headers(init.headers)])].join(" ");
  for (const dato of ["203.0.113.7", "token-turnstile"]) assert.ok(!enviado.includes(dato), dato);
});

test("back office: la dirección vale con barra al final y con espacios", async (t) => {
  consola(t);
  const f = fetchFalso();
  const env = { ...ENV, LEADS_API_URL: " http://localhost:701/ ", LEADS_API_KEY: " llave-leads " };
  assert.equal((await crearManejadorLead({ env, fetch: f.impl })(solicitud())).status, 200);
  assert.equal(f.de("intake")[0].url, "http://localhost:701/leads/intake");
  assert.equal(new Headers(f.de("intake")[0].init.headers).get("x-job-key"), "llave-leads");
});

test("SubmissionKey: la huella del token, la misma para el mismo envío y otra para otro", () => {
  const lead: Lead = { nombre: "Ana", apellido: "Mora", correo: "ana@example.com", telefono: "1", veterinaria: "Vet", pais: "Panamá" };
  const clave = (token: string) => solicitudDeBackoffice(lead, token).SubmissionKey;
  assert.match(clave("token-1"), /^[0-9a-f]{64}$/);
  assert.equal(clave("token-1"), clave("token-1"));
  assert.notEqual(clave("token-1"), clave("token-2"));
  assert.ok(!clave("token-1").includes("token-1"));
});

test("back office: solo un 204 es guardado; un 200 no", async (t) => {
  const log = consola(t);
  const error = { HasError: true, Error: "No se pudo leer la solicitud de Vet Demo" };
  for (const [status, cuerpo] of [
    [200, error],
    [201, {}],
    [302, {}],
    [400, {}],
    [401, {}],
    [429, {}],
    [500, error],
  ] as const) {
    const f = fetchFalso({ intake: json(status, cuerpo) });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "no-se-guardo" } }, String(status));
    assert.equal(log.error.at(-1), `lead: falló el registro en el back office: ${status}`);
  }
  assert.equal(log.error.length, 7);
  sinDatosPrivados(log.error);
});

test("back office: sin respuesta o con error de red, 502 y el error queda registrado sin datos del lead", async (t) => {
  const log = consola(t);
  for (const [intake, registro] of [
    [sinRespuesta, "TimeoutError"],
    [
      () => {
        throw new TypeError("fetch failed: Vet Demo");
      },
      "TypeError",
    ],
  ] as const) {
    const f = fetchFalso({ intake });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "no-se-guardo" } }, registro);
    assert.equal(log.error.at(-1), `lead: falló el registro en el back office: ${registro}`);
  }
  sinDatosPrivados(log.error);
});

test("limpia espacios y saltos de línea", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud({ ...CUERPO, nombre: "  Ana \n", veterinaria: "Vet\r\nDemo\u0000  Sur", correo: " ana@example.com " }));
  const enviado = jsonDe(f.de("intake")[0].init);
  assert.equal(enviado.FirstName, "Ana");
  assert.equal(enviado.PracticeName, "Vet Demo Sur");
  assert.equal(enviado.Email, "ana@example.com");
});

test("validación: cada campo obligatorio vacío, en blanco o que no es texto da 400", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  for (const campo of ["nombre", "apellido", "correo", "telefono", "veterinaria", "pais"]) {
    const sinCampo: Record<string, unknown> = { ...CUERPO };
    delete sinCampo[campo];
    for (const cuerpo of [sinCampo, { ...CUERPO, [campo]: "   " }, { ...CUERPO, [campo]: 42 }]) {
      assert.deepEqual(await leer(await manejar(solicitud(cuerpo))), { status: 400, cuerpo: { ok: false, error: "datos-invalidos" } }, campo);
    }
  }
  assert.equal(f.llamadas.length, 0);
});

test("validación: correo con el formato que acepta el navegador", () => {
  const con = (correo: string) => validarLead({ ...CUERPO, correo });
  for (const malo of ["ana", "ana@", "@vet.com", "ana @vet.com", "ana@vet..com", "ana@-vet.com", "ana@vet.com>"]) assert.equal(con(malo), null, malo);
  for (const bueno of ["ana@vet.com", "ana.mora+demo@vet.co.cr", "ana@vet"]) assert.notEqual(con(bueno), null, bueno);
});

test("validación: el teléfono lleva solo números, de 7 a 15; los separadores se quitan y una letra da 400", () => {
  const con = (telefono: string) => validarLead({ ...CUERPO, telefono });
  for (const malo of ["231783mI", "8888 OOOO", "abc", "123456", "1".repeat(16), "+506 8888 0000 ext 2", "8888_0000"]) assert.equal(con(malo), null, malo);
  const telefono = (v: string) => {
    const r = con(v);
    return r && "lead" in r ? r.lead.telefono : null;
  };
  assert.equal(telefono("88880000"), "88880000");
  assert.equal(telefono("+506 8888-0000"), "50688880000");
  assert.equal(telefono("(+1) 555.123.4567"), "15551234567");
  assert.equal(telefono("1".repeat(15)), "1".repeat(15));
});

test("validación: máximo 200 caracteres por campo y 2048 en el token", () => {
  assert.notEqual(validarLead({ ...CUERPO, veterinaria: "v".repeat(200) }), null);
  assert.equal(validarLead({ ...CUERPO, veterinaria: "v".repeat(201) }), null);
  assert.equal(validarLead({ ...CUERPO, pais: "p".repeat(201) }), null);
  assert.notEqual(validarLead({ ...CUERPO, turnstile: "x".repeat(2048) }), null);
  assert.equal(validarLead({ ...CUERPO, turnstile: "x".repeat(2049) }), null);
});

test("validación: idioma solo es o en, y opcional", () => {
  assert.equal(validarLead({ ...CUERPO, idioma: "fr" }), null);
  assert.equal(validarLead({ ...CUERPO, idioma: "" }), null);
  const sinIdioma = validarLead({ ...CUERPO, idioma: undefined });
  assert.ok(sinIdioma && "lead" in sinIdioma);
  assert.deepEqual(Object.keys(sinIdioma.lead).sort(), ["apellido", "correo", "nombre", "pais", "telefono", "veterinaria"]);
});

test("una página vieja que todavía envía plan, usuarios y total en texto: vale igual y esos campos se ignoran", async (t) => {
  const log = consola(t);
  const viejo = { ...CUERPO, plan: "Anual", usuarios: "5", total: "$850 al año, IVA incluido" };
  assert.deepEqual(leadDe(viejo), leadDe(CUERPO));
  // Ni siquiera se revisan: otro tipo o más de 200 caracteres tampoco molestan.
  assert.notEqual(validarLead({ ...CUERPO, plan: 3, usuarios: null, total: "t".repeat(500) }), null);

  const f = fetchFalso();
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud(viejo));
  assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  const enviado = jsonDe(f.de("intake")[0].init);
  const nuevo = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: nuevo.impl })(solicitud(CUERPO));
  assert.deepEqual(enviado, jsonDe(nuevo.de("intake")[0].init));
  assert.deepEqual(log.error, []);
});

test("validación: sin token de Turnstile da 400 sin llamar a Cloudflare", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  for (const turnstile of [undefined, "", 123]) {
    assert.equal((await manejar(solicitud({ ...CUERPO, turnstile }))).status, 400);
  }
  assert.equal(f.llamadas.length, 0);
});

test("validación: el código del país y la cotización son opcionales, pero no cualquier cosa", () => {
  const de = (cambios: Record<string, unknown>) => {
    const v = validarLead({ ...CUERPO, ...cambios });
    return v && "lead" in v ? v.lead : null;
  };
  assert.equal(de({ codigoPais: "CR" })?.codigoPais, "CR");
  for (const malo of ["cr", "CRC", "C1", "", 506, null]) assert.equal(de({ codigoPais: malo }), null, String(malo));

  assert.deepEqual(de({ cotizacion: { ...COTIZACION, otro: "x" } })?.cotizacion, COTIZACION);
  // Por volumen no hay cantidad ni total, aunque vengan.
  assert.deepEqual(de({ cotizacion: { ...COTIZACION, volumen: true } })?.cotizacion, { periodo: "anual", volumen: true, usuarios: null, totalUsd: null });
  for (const malo of [
    null,
    "anual",
    [COTIZACION],
    {},
    { ...COTIZACION, periodo: "diario" },
    { ...COTIZACION, volumen: "no" },
    { ...COTIZACION, usuarios: 0 },
    { ...COTIZACION, usuarios: 2.5 },
    { ...COTIZACION, usuarios: 1001 },
    { ...COTIZACION, usuarios: "5" },
    { ...COTIZACION, usuarios: null },
    { ...COTIZACION, totalUsd: -1 },
    { ...COTIZACION, totalUsd: 1_000_001 },
    { ...COTIZACION, totalUsd: "850" },
  ])
    assert.equal(de({ cotizacion: malo }), null, JSON.stringify(malo));
});

test("solicitudDeBackoffice: mensual, por volumen y sin los datos opcionales", () => {
  const lead: Lead = { nombre: "Ana", apellido: "Mora", correo: "ana@example.com", telefono: "1", veterinaria: "Vet", pais: "Panamá" };
  const plan = (cambios: Partial<Lead>) => {
    const { CountryCode, Language, PlanPeriod, PlanUsers, PlanVolume, QuotedTotalUsd } = solicitudDeBackoffice({ ...lead, ...cambios }, "t");
    return [CountryCode, Language, PlanPeriod, PlanUsers, PlanVolume, QuotedTotalUsd];
  };
  assert.deepEqual(plan({ codigoPais: "PA", idioma: "en", cotizacion: { periodo: "mensual", volumen: false, usuarios: 3, totalUsd: 65 } }), ["PA", "en", "monthly", 3, false, 65]);
  assert.deepEqual(plan({ cotizacion: { periodo: "anual", volumen: true, usuarios: null, totalUsd: null } }), [null, null, "annual", null, true, null]);
  assert.deepEqual(plan({}), [null, null, null, null, false, null]);
});

test("campo trampa lleno: responde ok y no hace nada", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  assert.deepEqual(await leer(await manejar(solicitud({ ...CUERPO, botcheck: "1" }))), { status: 200, cuerpo: { ok: true } });
  // Aunque el resto venga mal: al bot no se le dice nada.
  assert.deepEqual(await leer(await manejar(solicitud({ botcheck: "on" }))), { status: 200, cuerpo: { ok: true } });
  assert.equal(f.llamadas.length, 0);
  // Vacío es lo normal (una persona no lo ve).
  assert.equal((await manejar(solicitud({ ...CUERPO, botcheck: "" }))).status, 200);
  assert.equal(f.de("siteverify").length, 1);
});

test("método distinto de POST: 405 con Allow: POST", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  for (const method of ["GET", "PUT", "DELETE"]) {
    const res = await manejar(solicitud(CUERPO, { method }));
    assert.deepEqual(await leer(res), { status: 405, cuerpo: { ok: false, error: "metodo-no-permitido" } }, method);
    assert.equal(res.headers.get("allow"), "POST");
  }
  assert.equal(f.llamadas.length, 0);
});

test("cuerpo que no es JSON: 415 por el tipo y 400 si no se puede leer", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  const formularioHtml = solicitud(CUERPO, { headers: { "Content-Type": "application/x-www-form-urlencoded" }, crudo: "nombre=Ana" });
  assert.deepEqual(await leer(await manejar(formularioHtml)), { status: 415, cuerpo: { ok: false, error: "no-es-json" } });
  const sinTipo = solicitud(CUERPO);
  sinTipo.headers.delete("content-type");
  assert.equal((await manejar(sinTipo)).status, 415);
  assert.equal((await manejar(solicitud(CUERPO, { headers: { "Content-Type": "application/json; charset=utf-8" } }))).status, 200);
  assert.deepEqual(await leer(await manejar(solicitud(null, { crudo: "{nombre:" }))), { status: 400, cuerpo: { ok: false, error: "json-invalido" } });
  for (const cuerpo of [null, [CUERPO], "texto", 3]) {
    assert.deepEqual(await leer(await manejar(solicitud(cuerpo))), { status: 400, cuerpo: { ok: false, error: "datos-invalidos" } });
  }
});

test("cuerpo demasiado grande: 413, por content-length o por lo que llega", async (t) => {
  consola(t);
  const f = fetchFalso();
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  const declarado = solicitud(CUERPO, { headers: { "Content-Length": String(MAX_CUERPO + 1) } });
  assert.deepEqual(await leer(await manejar(declarado)), { status: 413, cuerpo: { ok: false, error: "demasiado-grande" } });
  const real = solicitud({ ...CUERPO, relleno: "x".repeat(MAX_CUERPO) });
  assert.deepEqual(await leer(await manejar(real)), { status: 413, cuerpo: { ok: false, error: "demasiado-grande" } });
  assert.equal(f.llamadas.length, 0);
});

test("Turnstile rechaza el token: 403 y no toca el back office", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: false, "error-codes": ["timeout-or-duplicate"] }) });
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 403, cuerpo: { ok: false, error: "verificacion-fallida" } });
  assert.deepEqual(f.tipos(), ["siteverify"]);
  assert.ok(log.error.some((l) => l.includes("timeout-or-duplicate")));
  sinDatosPrivados(log.error);
});

test("Turnstile: el token debe venir de uno de los dominios del widget", async (t) => {
  consola(t);
  for (const [hostname, status] of [
    ["nildu.com", 200],
    ["www.nildu.com", 200],
    ["nildu-vet-connect.vercel.app", 200],
    // La dirección fija de QA (Preview de la rama qa).
    ["nildu-vet-connect-qa.vercel.app", 200],
    ["otro-sitio.com", 403],
    // Las demás direcciones de Vercel no, ni la de la rama qa que no es la fija.
    ["nildu-vet-connect-git-rama-nildus-projects.vercel.app", 403],
    ["nildu-vet-connect-git-qa-nildus-projects.vercel.app", 403],
    ["qa.nildu-vet-connect.vercel.app", 403],
    [undefined, 403],
  ] as const) {
    const f = fetchFalso({ siteverify: json(200, { success: true, hostname }) });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.equal(res.status, status, String(hostname));
    assert.equal(f.de("intake").length, status === 200 ? 1 : 0, String(hostname));
  }
});

test("Turnstile: con la llave secreta de prueba no se revisa el dominio", async (t) => {
  consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: true, hostname: "example.com" }) });
  const res = await crearManejadorLead({ env: { ...ENV, TURNSTILE_SECRET_KEY: TURNSTILE_SECRETO_PRUEBA }, fetch: f.impl })(solicitud());
  assert.equal(res.status, 200);
  assert.equal(TURNSTILE_SECRETO_PRUEBA, "1x0000000000000000000000000000000AA");
});

test("Turnstile no responde o falla: 502 y no toca el back office", async (t) => {
  consola(t);
  for (const siteverify of [sinRespuesta, () => new Response("<html>error</html>", { status: 500 })]) {
    const f = fetchFalso({ siteverify });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "verificacion-no-disponible" } });
    assert.deepEqual(f.tipos(), ["siteverify"]);
  }
});

test("faltan variables: 503 y el registro nombra solo las que faltan, sin valores", async (t) => {
  const log = consola(t);
  for (const [env, faltan] of [
    [{ TURNSTILE_SECRET_KEY: "secreto-turnstile" }, "LEADS_API_URL, LEADS_API_KEY"],
    // Una sola del back office tampoco sirve.
    [{ ...ENV, LEADS_API_KEY: undefined }, "LEADS_API_KEY"],
    [{ ...ENV, LEADS_API_URL: "  " }, "LEADS_API_URL"],
    [{ ...ENV, TURNSTILE_SECRET_KEY: "" }, "TURNSTILE_SECRET_KEY"],
    [{}, "TURNSTILE_SECRET_KEY, LEADS_API_URL, LEADS_API_KEY"],
  ] as const) {
    const f = fetchFalso();
    const res = await crearManejadorLead({ env, fetch: f.impl })(solicitud());
    assert.deepEqual(await leer(res), { status: 503, cuerpo: { ok: false, error: "sin-configurar" } }, faltan);
    assert.equal(f.llamadas.length, 0, faltan);
    assert.equal(log.error.at(-1), `lead: faltan variables de entorno: ${faltan}`);
  }
  assert.equal(log.error.length, 5);
  for (const linea of log.error) for (const valor of Object.values(ENV)) assert.ok(!linea.includes(String(valor)), linea);
});

test("sin TURNSTILE_SECRET_KEY no funciona ni en simulacro", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const res = await crearManejadorLead({ env: { LEADS_DRY_RUN: "1" }, fetch: f.impl })(solicitud());
  assert.equal(res.status, 503);
  assert.deepEqual(log.error, ["lead: faltan variables de entorno: TURNSTILE_SECRET_KEY"]);
  assert.equal(f.llamadas.length, 0);
});

test("simulacro (LEADS_DRY_RUN=1): verifica Turnstile, no llama al back office y muestra solo lo que le enviaría", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: true, hostname: "example.com" }) });
  // Sin las variables del back office, y también con ellas.
  for (const backoffice of [{}, { LEADS_API_URL: ENV.LEADS_API_URL, LEADS_API_KEY: ENV.LEADS_API_KEY }]) {
    const env = { ...backoffice, TURNSTILE_SECRET_KEY: TURNSTILE_SECRETO_PRUEBA, LEADS_DRY_RUN: "1" };
    const res = await crearManejadorLead({ env, fetch: f.impl })(solicitud(CUERPO_COMPLETO));
    assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  }
  assert.deepEqual(f.tipos(), ["siteverify", "siteverify"]);
  assert.equal(log.warn.length, 2);
  assert.equal(log.info.length, 2);
  for (const linea of log.info) {
    assert.ok(linea.startsWith("lead: solicitud para el back office: "), linea);
    assert.deepEqual(JSON.parse(linea.slice(linea.indexOf("{"))), solicitudDeBackoffice(leadDe(CUERPO_COMPLETO), "token-turnstile"));
  }
  assert.deepEqual(log.error, []);
});

test("simulacro: un token rechazado sigue dando 403", async (t) => {
  consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: false, "error-codes": ["invalid-input-response"] }) });
  const env = { TURNSTILE_SECRET_KEY: "2x0000000000000000000000000000000AA", LEADS_DRY_RUN: "1" };
  assert.equal((await crearManejadorLead({ env, fetch: f.impl })(solicitud())).status, 403);
});
