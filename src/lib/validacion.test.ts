import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoDeCampo, soloNumeros } from "./validacion.ts";

const validez = (v: Partial<{ valid: boolean; valueMissing: boolean; typeMismatch: boolean; patternMismatch: boolean }>) => ({
  valid: false,
  valueMissing: false,
  typeMismatch: false,
  patternMismatch: false,
  ...v,
});

test("validación: un campo válido no lleva aviso", () => {
  assert.equal(avisoDeCampo(validez({ valid: true }), false), null);
  assert.equal(avisoDeCampo(validez({ valid: true }), true), null);
});

test("validación: un campo vacío pide completarlo, y la lista de países pide elegir uno", () => {
  assert.equal(avisoDeCampo(validez({ valueMissing: true }), false), "vacio");
  assert.equal(avisoDeCampo(validez({ valueMissing: true }), true), "pais");
});

test("validación: un correo mal escrito pide un correo válido", () => {
  assert.equal(avisoDeCampo(validez({ typeMismatch: true }), false), "correo");
});

test("validación: un teléfono que no son 7 a 15 números pide escribirlo así", () => {
  assert.equal(avisoDeCampo(validez({ patternMismatch: true }), false, "8888"), "telefono");
});

test("validación: del teléfono quedan solo los números, hasta 15", () => {
  assert.equal(soloNumeros("8878mI0772"), "88780772");
  assert.equal(soloNumeros("+506 8787-0772"), "50687870772");
  assert.equal(soloNumeros("(+1) 555.123.4567 ext 89012"), "155512345678901");
  assert.equal(soloNumeros("abc"), "");
});

test("validación: un campo con solo espacios cuenta como vacío (el servidor lo rechazaría)", () => {
  assert.equal(avisoDeCampo(validez({ valid: true }), false, "   "), "vacio");
  assert.equal(avisoDeCampo(validez({ valid: true }), false, " Ana "), null);
});

test("validación: cualquier otro problema pide completar el campo", () => {
  assert.equal(avisoDeCampo(validez({}), false), "vacio");
});
