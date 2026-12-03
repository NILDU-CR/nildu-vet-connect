import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { MAX_CUERPO, TURNSTILE_SECRETO_PRUEBA, crearManejadorLead, filaDeLista, validarLead } from "./lead.ts";
import type { Entorno, Lead } from "./lead.ts";

// Ninguna prueba sale a internet: el fetch es falso y responde según la URL.

const ENV: Entorno = {
  TURNSTILE_SECRET_KEY: "secreto-turnstile",
  M365_TENANT_ID: "tenant-1",
  M365_CLIENT_ID: "cliente-1",
  M365_CLIENT_SECRET: "secreto-m365",
  LEADS_SITE_ID: "nildu.sharepoint.com,sitio-1,web-1",
  LEADS_LIST_ID: "lista-1",
};

const CUERPO = {
  nombre: "Ana",
  apellido: "Mora",
  correo: "ana@example.com",
  telefono: "+506 8888 0000",
  veterinaria: "Vet Demo",
  pais: "Costa Rica",
  idioma: "es",
  plan: "Anual",
  usuarios: "5",
  total: "$850 al año, IVA incluido",
  turnstile: "token-turnstile",
};

// Datos del lead que no deben aparecer en los registros, ni los secretos.
const PRIVADO = ["ana@example.com", "8888 0000", "Vet Demo", "Mora", "secreto-turnstile", "secreto-m365", "token-graph"];

type Llamada = { url: string; init: RequestInit };
type Respondedor = (init: RequestInit) => Response | Promise<Response>;

const json = (status: number, cuerpo: unknown) => () => new Response(JSON.stringify(cuerpo), { status });

const RESPUESTAS: Record<string, Respondedor> = {
  siteverify: json(200, { success: true, hostname: "www.nildu.com", "error-codes": [] }),
  token: json(200, { token_type: "Bearer", expires_in: 3599, access_token: "token-graph-1" }),
  items: json(201, { id: "1" }),
};

const tipoDe = (url: string) =>
  url.includes("/siteverify") ? "siteverify" : url.includes("/oauth2/v2.0/token") ? "token" : url.endsWith("/items") ? "items" : "otra";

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
  return { impl, llamadas, de };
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

test("guarda en la lista y responde ok", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(f.llamadas.map((l) => tipoDe(l.url)), ["siteverify", "token", "items"]);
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

test("Graph: pide el token con client credentials", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  const [tk] = f.de("token");
  assert.equal(tk.url, "https://login.microsoftonline.com/tenant-1/oauth2/v2.0/token");
  assert.equal(tk.init.method, "POST");
  const datos = formulario(tk.init);
  assert.equal(datos.get("grant_type"), "client_credentials");
  assert.equal(datos.get("client_id"), "cliente-1");
  assert.equal(datos.get("client_secret"), "secreto-m365");
  assert.equal(datos.get("scope"), "https://graph.microsoft.com/.default");
});

test("Graph: crea la fila en la lista con los nombres internos de las columnas", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  const [item] = f.de("items");
  assert.equal(item.url, "https://graph.microsoft.com/v1.0/sites/nildu.sharepoint.com,sitio-1,web-1/lists/lista-1/items");
  assert.equal(item.init.method, "POST");
  const encabezados = new Headers(item.init.headers);
  assert.equal(encabezados.get("authorization"), "Bearer token-graph-1");
  assert.equal(encabezados.get("content-type"), "application/json");
  assert.deepEqual(jsonDe(item.init), {
    fields: {
      Title: "Vet Demo",
      FirstName: "Ana",
      LastName: "Mora",
      Email: "ana@example.com",
      Phone: "+506 8888 0000",
      Country: "Costa Rica",
      Language: "Spanish",
      Plan: "Anual",
      Users: "5",
      Total: "$850 al año, IVA incluido",
      Status: "New",
    },
  });
});

test("sin plan ni idioma: esas columnas no se escriben", async (t) => {
  consola(t);
  const f = fetchFalso();
  const cuerpo: Record<string, unknown> = { ...CUERPO, plan: "No eligió plan en la sección de precios" };
  for (const campo of ["idioma", "usuarios", "total"]) delete cuerpo[campo];
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud(cuerpo));
  assert.equal(res.status, 200);
  const campos = jsonDe(f.de("items")[0].init).fields;
  assert.equal(campos.Plan, "No eligió plan en la sección de precios");
  for (const columna of ["Language", "Users", "Total", "Notes"]) assert.equal(columna in campos, false, columna);
});

test("el idioma de la página se guarda en inglés, como los títulos de la lista", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud({ ...CUERPO, idioma: "en", plan: "Annual", total: "$850 per year, VAT included" }));
  const campos = jsonDe(f.de("items")[0].init).fields;
  assert.equal(campos.Language, "English");
  assert.equal(campos.Plan, "Annual");
  assert.equal(campos.Total, "$850 per year, VAT included");
  assert.equal(campos.Status, "New");
});

test("no envía correo: el aviso lo manda el flow de Power Automate", async (t) => {
  consola(t);
  const f = fetchFalso();
  assert.equal((await crearManejadorLead({ env: { ...ENV, LEADS_MAILBOX: "info@nildu.com" }, fetch: f.impl })(solicitud())).status, 200);
  for (const { url } of f.llamadas) assert.ok(!url.includes("/sendMail") && !url.includes("/users/"), url);
});

test("limpia espacios y saltos de línea", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud({ ...CUERPO, nombre: "  Ana \n", veterinaria: "Vet\r\nDemo\u0000  Sur", correo: " ana@example.com " }));
  const campos = jsonDe(f.de("items")[0].init).fields;
  assert.equal(campos.FirstName, "Ana");
  assert.equal(campos.Title, "Vet Demo Sur");
  assert.equal(campos.Email, "ana@example.com");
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

test("validación: máximo 200 caracteres por campo y 2048 en el token", () => {
  assert.notEqual(validarLead({ ...CUERPO, veterinaria: "v".repeat(200) }), null);
  assert.equal(validarLead({ ...CUERPO, veterinaria: "v".repeat(201) }), null);
  assert.equal(validarLead({ ...CUERPO, total: "t".repeat(201) }), null);
  assert.notEqual(validarLead({ ...CUERPO, turnstile: "x".repeat(2048) }), null);
  assert.equal(validarLead({ ...CUERPO, turnstile: "x".repeat(2049) }), null);
});

test("validación: idioma solo es o en; plan, usuarios y total, texto opcional", () => {
  assert.equal(validarLead({ ...CUERPO, idioma: "fr" }), null);
  assert.equal(validarLead({ ...CUERPO, idioma: "" }), null);
  assert.equal(validarLead({ ...CUERPO, plan: 3 }), null);
  const sinOpcionales = validarLead({ ...CUERPO, idioma: undefined, plan: undefined, usuarios: "", total: undefined });
  assert.ok(sinOpcionales && "lead" in sinOpcionales);
  assert.deepEqual(Object.keys(sinOpcionales.lead).sort(), ["apellido", "correo", "nombre", "pais", "telefono", "veterinaria"]);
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

test("Turnstile rechaza el token: 403 y no toca Graph", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: false, "error-codes": ["timeout-or-duplicate"] }) });
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 403, cuerpo: { ok: false, error: "verificacion-fallida" } });
  assert.equal(f.llamadas.length, 1);
  assert.ok(log.error.some((l) => l.includes("timeout-or-duplicate")));
  sinDatosPrivados(log.error);
});

test("Turnstile: el token debe venir de uno de los dominios del widget", async (t) => {
  consola(t);
  for (const [hostname, status] of [
    ["nildu.com", 200],
    ["www.nildu.com", 200],
    ["nildu-vet-connect.vercel.app", 200],
    ["otro-sitio.com", 403],
    ["nildu-vet-connect-git-rama-nildus-projects.vercel.app", 403],
    [undefined, 403],
  ] as const) {
    const f = fetchFalso({ siteverify: json(200, { success: true, hostname }) });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.equal(res.status, status, String(hostname));
  }
});

test("Turnstile: con la llave secreta de prueba no se revisa el dominio", async (t) => {
  consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: true, hostname: "example.com" }) });
  const res = await crearManejadorLead({ env: { ...ENV, TURNSTILE_SECRET_KEY: TURNSTILE_SECRETO_PRUEBA }, fetch: f.impl })(solicitud());
  assert.equal(res.status, 200);
  assert.equal(TURNSTILE_SECRETO_PRUEBA, "1x0000000000000000000000000000000AA");
});

test("Turnstile no responde o falla: 502 y no toca Graph", async (t) => {
  consola(t);
  for (const siteverify of [
    () => {
      throw new TypeError("fetch failed");
    },
    () => new Response("<html>error</html>", { status: 500 }),
  ]) {
    const f = fetchFalso({ siteverify });
    const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
    assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "verificacion-no-disponible" } });
    assert.equal(f.llamadas.length, 1);
  }
});

test("el token de Graph se guarda hasta 5 minutos antes de vencer", async (t) => {
  consola(t);
  let reloj = 1_000_000;
  let emitidos = 0;
  const f = fetchFalso({ token: () => new Response(JSON.stringify({ expires_in: 3600, access_token: `token-graph-${++emitidos}` }), { status: 200 }) });
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl, ahora: () => reloj });
  await manejar(solicitud());
  reloj += 55 * 60 * 1000 - 1;
  await manejar(solicitud());
  assert.equal(f.de("token").length, 1);
  assert.equal(new Headers(f.de("items")[1].init.headers).get("authorization"), "Bearer token-graph-1");
  reloj += 1;
  await manejar(solicitud());
  assert.equal(f.de("token").length, 2);
  assert.equal(new Headers(f.de("items")[2].init.headers).get("authorization"), "Bearer token-graph-2");
});

test("cada manejador tiene su propio token guardado", async (t) => {
  consola(t);
  const f = fetchFalso();
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.equal(f.de("token").length, 2);
});

test("un 401 de Graph descarta el token guardado", async (t) => {
  consola(t);
  let items = 0;
  const f = fetchFalso({ items: () => (++items === 1 ? json(401, { error: { code: "InvalidAuthenticationToken" } })() : json(201, {})()) });
  const manejar = crearManejadorLead({ env: ENV, fetch: f.impl });
  assert.equal((await manejar(solicitud())).status, 502);
  assert.equal((await manejar(solicitud())).status, 200);
  assert.equal(f.de("token").length, 2);
});

test("sin token de Graph: 502, sin llamar a la lista, y el registro no muestra secretos", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ token: json(401, { error: "invalid_client", error_description: "AADSTS7000215: Invalid client secret provided.", error_codes: [7000215] }) });
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "no-se-guardo" } });
  assert.equal(f.de("items").length, 0);
  assert.ok(log.error.some((l) => l.includes("invalid_client") && l.includes("7000215")));
  sinDatosPrivados(log.error);
});

test("Microsoft Entra no responde: 502", async (t) => {
  consola(t);
  const f = fetchFalso({
    token: () => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    },
  });
  assert.equal((await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud())).status, 502);
});

test("falla la lista: 502, y el error queda registrado sin datos del lead", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ items: json(404, { error: { code: "itemNotFound", message: "List lista-1 de Vet Demo no existe" } }) });
  const res = await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 502, cuerpo: { ok: false, error: "no-se-guardo" } });
  assert.equal(log.error.length, 1);
  assert.match(log.error[0], /lista.*404.*itemNotFound/);
  sinDatosPrivados(log.error);
});

test("la lista no responde: 502", async (t) => {
  const log = consola(t);
  const f = fetchFalso({
    items: () => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    },
  });
  assert.equal((await crearManejadorLead({ env: ENV, fetch: f.impl })(solicitud())).status, 502);
  assert.match(log.error[0], /lista.*TimeoutError/);
});

test("faltan variables: 503 y el registro nombra solo las que faltan, sin valores", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const env = { ...ENV, M365_CLIENT_SECRET: undefined, LEADS_LIST_ID: "  " };
  const res = await crearManejadorLead({ env, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 503, cuerpo: { ok: false, error: "sin-configurar" } });
  assert.equal(f.llamadas.length, 0);
  assert.equal(log.error.length, 1);
  assert.match(log.error[0], /M365_CLIENT_SECRET, LEADS_LIST_ID$/);
  for (const valor of Object.values(ENV)) assert.ok(!log.error[0].includes(String(valor)));
});

test("sin TURNSTILE_SECRET_KEY no funciona ni en simulacro", async (t) => {
  const log = consola(t);
  const f = fetchFalso();
  const res = await crearManejadorLead({ env: { LEADS_DRY_RUN: "1" }, fetch: f.impl })(solicitud());
  assert.equal(res.status, 503);
  assert.match(log.error[0], /TURNSTILE_SECRET_KEY$/);
});

test("simulacro (LEADS_DRY_RUN=1): verifica Turnstile, no toca Graph y muestra lo que escribiría", async (t) => {
  const log = consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: true, hostname: "example.com" }) });
  const env = { TURNSTILE_SECRET_KEY: TURNSTILE_SECRETO_PRUEBA, LEADS_DRY_RUN: "1" };
  const res = await crearManejadorLead({ env, fetch: f.impl })(solicitud());
  assert.deepEqual(await leer(res), { status: 200, cuerpo: { ok: true } });
  assert.deepEqual(f.llamadas.map((l) => tipoDe(l.url)), ["siteverify"]);
  assert.equal(log.warn.length, 1);
  assert.ok(log.info.some((l) => l.includes('"Title":"Vet Demo"') && l.includes('"Status":"New"')));
});

test("simulacro: un token rechazado sigue dando 403", async (t) => {
  consola(t);
  const f = fetchFalso({ siteverify: json(200, { success: false, "error-codes": ["invalid-input-response"] }) });
  const env = { TURNSTILE_SECRET_KEY: "2x0000000000000000000000000000000AA", LEADS_DRY_RUN: "1" };
  assert.equal((await crearManejadorLead({ env, fetch: f.impl })(solicitud())).status, 403);
});

test("filaDeLista: solo las columnas con datos", () => {
  const lead: Lead = { nombre: "Ana", apellido: "Mora", correo: "ana@example.com", telefono: "1", veterinaria: "<b>Vet</b>", pais: "Costa Rica" };
  assert.deepEqual(filaDeLista(lead), { Title: "<b>Vet</b>", FirstName: "Ana", LastName: "Mora", Email: "ana@example.com", Phone: "1", Country: "Costa Rica", Status: "New" });
});
