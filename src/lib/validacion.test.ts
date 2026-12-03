import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoDeCampo } from "./validacion.ts";

const validez = (v: Partial<{ valid: boolean; valueMissing: boolean; typeMismatch: boolean }>) => ({ valid: false, valueMissing: false, typeMismatch: false, ...v });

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

test("validación: un campo con solo espacios cuenta como vacío (el servidor lo rechazaría)", () => {
  assert.equal(avisoDeCampo(validez({ valid: true }), false, "   "), "vacio");
  assert.equal(avisoDeCampo(validez({ valid: true }), false, " Ana "), null);
});

test("validación: cualquier otro problema pide completar el campo", () => {
  assert.equal(avisoDeCampo(validez({}), false), "vacio");
});
