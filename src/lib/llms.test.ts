import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PLAN } from "./pricing.ts";
import { rutasPublicadas } from "./rutas.ts";

// public/llms.txt y public/llms-full.txt describen Nildu en texto plano para los asistentes de IA. Estas pruebas cuidan
// que no se desfasen del sitio: los precios de pricing.ts, los contactos de contact.ts, lo que cumple la factura
// electrónica (el módulo de Facturación) y los enlaces a páginas que Vercel sirve, con la URL de cada idioma. Y que
// robots.txt avise a los asistentes dónde está llms.txt (que robots.txt no los bloquee lo cuida robots.test.ts).

const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url), "utf8");
const llms = leer("public/llms.txt");
const llmsFull = leer("public/llms-full.txt");
const archivos = { "llms.txt": llms, "llms-full.txt": llmsFull };

test("llms: siguen el formato de llmstxt.org (título y resumen al inicio)", () => {
  for (const [nombre, texto] of Object.entries(archivos)) {
    // Con core.autocrlf (Windows) el archivo puede tener CRLF.
    const lineas = texto.split(/\r?\n/);
    assert.equal(lineas[0], "# Nildu", nombre);
    assert.ok(lineas[2].startsWith("> "), `${nombre}: el resumen (blockquote) va después del título`);
  }
});

test("llms: los precios coinciden con pricing.ts, en español y en inglés", () => {
  const esperados = [
    `USD ${PLAN.monthly} al mes`,
    `USD ${PLAN.monthly} per month`,
    `USD ${PLAN.annual} al año`,
    `USD ${PLAN.annual} per year`,
    `${PLAN.includedUsers} usuarios`,
    `${PLAN.includedUsers} users`,
    `USD ${PLAN.extraUserMonthly} al mes`,
    `USD ${PLAN.extraUserMonthly} per month`,
    `USD ${PLAN.extraUserAnnual} al año`,
    `USD ${PLAN.extraUserAnnual} per year`,
    `más de ${PLAN.maxQuotedUsers} usuarios`,
    `More than ${PLAN.maxQuotedUsers} users`,
  ];
  for (const [nombre, texto] of Object.entries(archivos)) {
    for (const e of esperados) assert.ok(texto.toLowerCase().includes(e.toLowerCase()), `${nombre} no dice "${e}"`);
  }
});

test("llms: dicen lo que cumple la factura electrónica, como el módulo de Facturación, en los dos idiomas", () => {
  const modulos = leer("src/components/ModulesSection.tsx");
  for (const dato of ["versión 4.4", "version 4.4", "CABYS", "SINPE Móvil", "(BCCR)"]) assert.ok(modulos.includes(dato), `ModulesSection.tsx ya no dice "${dato}": revisar los llms`);
  for (const [nombre, texto] of Object.entries(archivos)) {
    for (const dato of ["versión 4.4", "version 4.4", "código CABYS", "CABYS code", "SINPE Móvil", "Banco Central de Costa Rica (BCCR)", "Central Bank of Costa Rica (BCCR)", "colones o en dólares", "colones or US dollars"]) {
      assert.ok(texto.includes(dato), `${nombre} no dice "${dato}"`);
    }
  }
});

test("llms: ningún precio en USD distinto de los de pricing.ts", () => {
  const validos = new Set([PLAN.monthly, PLAN.annual, PLAN.extraUserMonthly, PLAN.extraUserAnnual]);
  for (const [nombre, texto] of Object.entries(archivos)) {
    for (const m of texto.matchAll(/USD (\d+)/g)) assert.ok(validos.has(Number(m[1])), `${nombre}: USD ${m[1]} no está en pricing.ts`);
  }
});

test("llms: los correos y el WhatsApp son los de contact.ts", () => {
  // Se leen los textos de contact.ts y no sus exportaciones: así un correo nuevo ahí entra en la prueba sin tocarla.
  const contacto = leer("src/lib/contact.ts");
  const correos = [...contacto.matchAll(/"([\w.-]+@nildu\.com)"/g)].map((m) => m[1]);
  const whatsapp = /telefonoWhatsApp = "([^"]+)"/.exec(contacto)?.[1];
  assert.ok(correos.length > 0 && whatsapp);
  // El de accesibilidad solo va en la declaración de accesibilidad, a la que se enlaza.
  for (const correo of correos.filter((c) => !c.startsWith("accesib") && !c.startsWith("accessib"))) {
    assert.ok(llmsFull.includes(correo), `llms-full.txt no dice ${correo}`);
  }
  for (const [nombre, texto] of Object.entries(archivos)) {
    assert.ok(texto.includes(whatsapp), `${nombre} no dice ${whatsapp}`);
    for (const m of texto.matchAll(/[\w.-]+@nildu\.com/g)) assert.ok(correos.includes(m[0]), `${nombre}: ${m[0]} no está en contact.ts`);
  }
});

test("llms: cada enlace a www.nildu.com lleva a una página o un archivo que Vercel sirve", () => {
  // Cada página es un HTML del build (vite-plugins/prerender.ts escribe uno por cada ruta de rutasPublicadas()) y Vercel
  // sirve /soporte desde soporte.html por cleanUrls: sin cleanUrls esas rutas darían 404.
  const vercel = JSON.parse(leer("vercel.json")) as { cleanUrls?: boolean; redirects: { source: string }[] };
  assert.equal(vercel.cleanUrls, true, "vercel.json necesita cleanUrls para servir /soporte desde soporte.html");
  const rutas = new Set(rutasPublicadas().map((r) => r.ruta));
  assert.ok(rutas.has("/") && rutas.has("/en"));
  for (const [nombre, texto] of Object.entries(archivos)) {
    // Cada página tiene su URL en inglés (/en, /terms…): el ?lang= viejo ya no se usa (Vercel lo redirige).
    assert.ok(!texto.includes("?lang="), `${nombre}: usa la URL del idioma (/en, /terms…), no ?lang=`);
    for (const m of texto.matchAll(/https:\/\/www\.nildu\.com(\/[^\s)?#]*)?/g)) {
      const ruta = m[1] ?? "/";
      const existe = rutas.has(ruta) || existsSync(new URL(`../../public${ruta}`, import.meta.url));
      assert.ok(existe, `${nombre}: ${m[0]} no es una página publicada (rutasPublicadas en rutas.ts) ni un archivo de public/`);
    }
  }
  // En Vercel los redirects van antes que los archivos (los de public/ y los HTML del build): ninguno puede capturar estos.
  for (const archivo of ["/llms.txt", "/llms-full.txt", "/robots.txt"]) {
    for (const r of vercel.redirects) assert.notEqual(r.source, archivo, `vercel.json redirige ${archivo}`);
  }
});

test("robots: el aviso a los asistentes enlaza llms.txt", () => {
  assert.ok(leer("public/robots.txt").includes("https://www.nildu.com/llms.txt"));
});
