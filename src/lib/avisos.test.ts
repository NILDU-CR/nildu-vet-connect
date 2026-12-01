import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoCorreo, avisoPestana, nombrePestanaNueva } from "./avisos.ts";

test("avisos: el nombre de un ícono que abre otra pestaña empieza con su nombre y avisa", () => {
  assert.equal(nombrePestanaNueva("Nildu en LinkedIn", "es"), "Nildu en LinkedIn (se abre en una pestaña nueva)");
  assert.equal(nombrePestanaNueva("Nildu on LinkedIn", "en"), "Nildu on LinkedIn (opens in a new tab)");
});

test("avisos: los dos idiomas tienen los dos avisos", () => {
  for (const lang of ["es", "en"] as const) {
    assert.ok(avisoCorreo[lang].startsWith("(") && avisoCorreo[lang].endsWith(")"));
    assert.ok(avisoPestana[lang].startsWith("(") && avisoPestana[lang].endsWith(")"));
  }
});
