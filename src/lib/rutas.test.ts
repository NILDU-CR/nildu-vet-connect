import { test } from "node:test";
import assert from "node:assert/strict";
import { idiomaDeRuta, rutaEnIdioma } from "./rutas.ts";

test("rutas: las páginas con ruta por idioma dicen su idioma", () => {
  assert.equal(idiomaDeRuta("/support"), "en");
  assert.equal(idiomaDeRuta("/accessibility"), "en");
  assert.equal(idiomaDeRuta("/accessibility/"), "en");
  assert.equal(idiomaDeRuta("/soporte"), "es");
  assert.equal(idiomaDeRuta("/accesibilidad"), "es");
  assert.equal(idiomaDeRuta("/help"), "en");
  assert.equal(idiomaDeRuta("/ayuda"), "es");
});

test("rutas: la página de inicio y las legales no dicen idioma", () => {
  for (const ruta of ["/", "/terminos", "/privacidad", "/terms", "/privacy"]) assert.equal(idiomaDeRuta(ruta), null);
});

test("rutas: al cambiar de idioma, la misma página en el otro idioma", () => {
  assert.equal(rutaEnIdioma("/support", "es"), "/soporte");
  assert.equal(rutaEnIdioma("/soporte", "en"), "/support");
  assert.equal(rutaEnIdioma("/accesibilidad", "en"), "/accessibility");
  assert.equal(rutaEnIdioma("/accessibility", "en"), "/accessibility");
  assert.equal(rutaEnIdioma("/help", "es"), "/soporte");
  assert.equal(rutaEnIdioma("/", "en"), null);
  assert.equal(rutaEnIdioma("/terminos", "en"), null);
});
