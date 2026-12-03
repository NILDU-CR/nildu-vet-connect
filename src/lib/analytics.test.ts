import { test } from "node:test";
import assert from "node:assert/strict";
import { GA_ID, GTAG_URL, eventoLead, iniciarAnalitica, medirLead, mideEn } from "./analytics.ts";
import type { Ventana } from "./analytics.ts";

// Una ventana falsa: guarda los scripts que se agregan a la página.
function ventana(hostname: string) {
  const scripts: { async?: boolean; src?: string }[] = [];
  const document = {
    createElement: () => ({}),
    head: { appendChild: (el: { async?: boolean; src?: string }) => scripts.push(el) },
  } as unknown as Ventana["document"];
  const w: Ventana = { location: { hostname }, document };
  return { w, scripts };
}

// Cada entrada del dataLayer es un objeto arguments; como arreglo se compara mejor.
const comandos = (w: Ventana) => (w.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>));

test("analytics: solo mide en nildu.com y www.nildu.com", () => {
  assert.equal(mideEn("nildu.com"), true);
  assert.equal(mideEn("www.nildu.com"), true);
  for (const host of ["nildu-vet-connect.vercel.app", "nildu-vet-connect-git-landing-x-nildus-projects.vercel.app", "localhost", "127.0.0.1", "nildu.app", "staging.nildu.com", "nildu.com.evil.test", "wwwnildu.com"])
    assert.equal(mideEn(host), false, host);
});

test("analytics: en www.nildu.com carga gtag.js con el ID de la propiedad, una sola vez", () => {
  const { w, scripts } = ventana("www.nildu.com");
  assert.equal(iniciarAnalitica("inicio", w), true);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  assert.equal(scripts[0].src, GTAG_URL);
  assert.equal(scripts[0].async, true);
  const c = comandos(w);
  assert.equal(c.length, 2);
  assert.equal(c[0][0], "js");
  assert.ok(c[0][1] instanceof Date);
  // Sin send_page_view: false; la primera vista la manda este config y no se manda otra a mano.
  assert.deepEqual(c[1], ["config", GA_ID]);
  // gtag.js solo reconoce objetos arguments en el dataLayer, no arreglos.
  assert.equal(Object.prototype.toString.call(w.dataLayer?.[0]), "[object Arguments]");

  assert.equal(iniciarAnalitica("inicio", w), false);
  assert.equal(scripts.length, 1);
  assert.equal(comandos(w).length, 2);
});

test("analytics: fuera de nildu.com no carga nada ni deja gtag", () => {
  for (const host of ["nildu-vet-connect.vercel.app", "localhost"]) {
    const { w, scripts } = ventana(host);
    assert.equal(iniciarAnalitica("inicio", w), false);
    assert.equal(scripts.length, 0);
    assert.equal(w.dataLayer, undefined);
    assert.equal(w.gtag, undefined);
    medirLead({ idioma: "es", plan: { period: "anual", users: 5 } }, w);
    assert.equal(w.dataLayer, undefined);
  }
});

test("analytics: con \"Próximamente\" no carga nada, ni en www.nildu.com; con la landing, en cualquier página", () => {
  for (const host of ["www.nildu.com", "nildu.com"]) {
    const { w, scripts } = ventana(host);
    assert.equal(iniciarAnalitica("proximamente", w), false);
    assert.equal(scripts.length, 0);
    assert.equal(w.dataLayer, undefined);
    assert.equal(w.gtag, undefined);
    // Sin gtag, una solicitud (que "Próximamente" no tiene) tampoco mandaría nada.
    medirLead({ idioma: "es", plan: null }, w);
    assert.equal(w.dataLayer, undefined);
  }
  for (const vista of ["inicio", "terminos", "privacidad", "soporte", "accesibilidad"] as const) {
    const { w, scripts } = ventana("www.nildu.com");
    assert.equal(iniciarAnalitica(vista, w), true, vista);
    assert.equal(scripts.length, 1, vista);
  }
});

test("analytics: medirLead no hace nada si gtag.js no se inició", () => {
  const { w } = ventana("www.nildu.com");
  assert.doesNotThrow(() => medirLead({ idioma: "es", plan: null }, w));
  assert.equal(w.dataLayer, undefined);
});

test("analytics: generate_lead con plan anual cotizado: total en USD y contexto, sin datos personales", () => {
  const { w } = ventana("nildu.com");
  iniciarAnalitica("inicio", w);
  // Lo que el formulario tiene a mano al enviar, datos personales incluidos: nada de eso debe llegar a Google.
  const personales = { nombre: "Ana", apellido: "Mora", correo: "ana@example.com", telefono: "+506 8888 0000", veterinaria: "Vet Demo", pais: "Costa Rica", captcha: "token-turnstile" };
  const contexto = { ...personales, idioma: "en" as const, plan: { period: "anual" as const, users: 5 } };
  medirLead(contexto, w);
  const c = comandos(w);
  assert.equal(c.length, 3);
  assert.deepEqual(c[2], [
    "event",
    "generate_lead",
    { lead_source: "demo_form", form_language: "en", plan_period: "annual", plan_users: 5, currency: "USD", value: 850 },
  ]);
  const enviado = JSON.stringify(c);
  for (const dato of Object.values(personales)) assert.ok(!enviado.includes(dato), dato);
});

test("analytics: generate_lead mensual, por volumen y sin plan", () => {
  assert.deepEqual(eventoLead({ idioma: "es", plan: { period: "mensual", users: 3 } }), {
    lead_source: "demo_form",
    form_language: "es",
    plan_period: "monthly",
    plan_users: 3,
    currency: "USD",
    value: 65,
  });
  assert.deepEqual(eventoLead({ idioma: "es", plan: { period: "mensual", users: 10 } }), {
    lead_source: "demo_form",
    form_language: "es",
    plan_period: "monthly",
    plan_users: 10,
    currency: "USD",
    value: 135,
  });
  // Más de 10 usuarios es precio por volumen: sin monto ni moneda.
  assert.deepEqual(eventoLead({ idioma: "en", plan: { period: "anual", users: 11 } }), {
    lead_source: "demo_form",
    form_language: "en",
    plan_period: "annual",
    plan_users: 11,
  });
  assert.deepEqual(eventoLead({ idioma: "es", plan: null }), { lead_source: "demo_form", form_language: "es" });
});

test("analytics: generate_lead solo lleva parámetros permitidos y value es número", () => {
  const permitidos = new Set(["lead_source", "form_language", "plan_period", "plan_users", "currency", "value"]);
  for (const plan of [null, { period: "anual", users: 1 }, { period: "mensual", users: 7 }, { period: "anual", users: 11 }] as const) {
    const evento = eventoLead({ idioma: "es", plan });
    for (const clave of Object.keys(evento)) assert.ok(permitidos.has(clave), clave);
    if ("value" in evento) {
      assert.equal(typeof evento.value, "number");
      assert.equal(evento.currency, "USD");
    }
  }
});
