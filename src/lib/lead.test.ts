import { test } from "node:test";
import assert from "node:assert/strict";
import { cotizacionDe, submitLead } from "./lead.ts";
import type { LeadContexto, LeadFields } from "./lead.ts";

const fields: LeadFields = {
  nombre: "Ana",
  apellido: "Mora",
  correo: "ana@example.com",
  telefono: "+506 8888 0000",
  veterinaria: "Vet Demo",
  pais: "Costa Rica",
  botcheck: "",
  captcha: "token-turnstile",
};

const contexto: LeadContexto = { idioma: "es", plan: null };

function recordingFetch(respond: () => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return respond();
  }) as typeof fetch;
  return { impl, calls };
}

const json = (status: number, body: unknown) => () => new Response(JSON.stringify(body), { status });

test("envía los campos como JSON a /api/lead y devuelve ok", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  assert.equal(await submitLead(fields, contexto, f.impl), "ok");
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, "/api/lead");
  assert.equal(f.calls[0].init.method, "POST");
  assert.equal(new Headers(f.calls[0].init.headers).get("Content-Type"), "application/json");
  const body = JSON.parse(String(f.calls[0].init.body));
  assert.deepEqual(body, {
    nombre: "Ana",
    apellido: "Mora",
    correo: "ana@example.com",
    telefono: "+506 8888 0000",
    veterinaria: "Vet Demo",
    pais: "Costa Rica",
    codigoPais: "CR",
    idioma: "es",
    turnstile: "token-turnstile",
  });
});

test("ya no usa Web3Forms ni hCaptcha", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  await submitLead(fields, contexto, f.impl);
  const body = JSON.parse(String(f.calls[0].init.body));
  for (const viejo of ["access_key", "subject", "from_name", "email", "h-captcha-response", "cf-turnstile-response"]) assert.equal(body[viejo], undefined, viejo);
  assert.ok(!f.calls[0].url.includes("web3forms"));
});

test("envía el idioma de la página y el plan que armó en Precios, en datos", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  await submitLead(fields, { idioma: "en", plan: { period: "anual", users: 5 } }, f.impl);
  const body = JSON.parse(String(f.calls[0].init.body));
  assert.equal(body.idioma, "en");
  assert.deepEqual(body.cotizacion, { periodo: "anual", volumen: false, usuarios: 5, totalUsd: 850 });
  // El plan ya no va también en texto: el back office lo muestra en el idioma de quien lo lee.
  for (const viejo of ["plan", "usuarios", "total"]) assert.equal(viejo in body, false, viejo);
});

test("precio por volumen: va sin cantidad ni total", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  await submitLead(fields, { idioma: "es", plan: { period: "mensual", users: 11 } }, f.impl);
  const body = JSON.parse(String(f.calls[0].init.body));
  assert.deepEqual(body.cotizacion, { periodo: "mensual", volumen: true, usuarios: null, totalUsd: null });
});

test("cotizacionDe: mensual cotizado, precio por volumen y sin plan", () => {
  assert.deepEqual(cotizacionDe({ period: "mensual", users: 10 }), { periodo: "mensual", volumen: false, usuarios: 10, totalUsd: 135 });
  assert.deepEqual(cotizacionDe({ period: "anual", users: 11 }), { periodo: "anual", volumen: true, usuarios: null, totalUsd: null });
  assert.equal(cotizacionDe(null), undefined);
});

test("un país que no está en la lista se envía sin código", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  await submitLead({ ...fields, pais: "Atlántida" }, contexto, f.impl);
  const body = JSON.parse(String(f.calls[0].init.body));
  assert.equal(body.pais, "Atlántida");
  assert.equal("codigoPais" in body, false);
});

test("envía con timeout de 15 s", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  await submitLead(fields, contexto, f.impl);
  assert.ok(f.calls[0].init.signal instanceof AbortSignal);
});

test("ok:false del servidor es error", async () => {
  const f = recordingFetch(json(200, { ok: false, error: "verificacion-fallida" }));
  assert.equal(await submitLead(fields, contexto, f.impl), "error");
});

test("verificación rechazada (403) es error", async () => {
  const f = recordingFetch(json(403, { ok: false, error: "verificacion-fallida" }));
  assert.equal(await submitLead(fields, contexto, f.impl), "error");
});

test("HTTP 502 es error aunque diga ok", async () => {
  const f = recordingFetch(json(502, { ok: true }));
  assert.equal(await submitLead(fields, contexto, f.impl), "error");
});

test("respuesta que no es JSON es error", async () => {
  const f = recordingFetch(() => new Response("<html>Bad gateway</html>", { status: 502 }));
  assert.equal(await submitLead(fields, contexto, f.impl), "error");
});

test("fallo de red o timeout es error", async () => {
  const impl = (async () => {
    throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
  }) as typeof fetch;
  assert.equal(await submitLead(fields, contexto, impl), "error");
});

// El formulario muestra éxito igual; "trampa" le dice que no es una solicitud de verdad y no la cuenta en Google Analytics.
test("campo trampa lleno: no envía y lo distingue de un envío real", async () => {
  const f = recordingFetch(json(200, { ok: true }));
  assert.equal(await submitLead({ ...fields, botcheck: "1" }, contexto, f.impl), "trampa");
  assert.equal(f.calls.length, 0);
});
