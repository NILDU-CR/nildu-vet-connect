// Los avisos de error del formulario de demo (ContactForm.tsx), uno por campo. El formulario usa noValidate: los
// avisos no los muestra el navegador (en su idioma y de uno en uno) sino la página, debajo de cada campo, unidos al
// campo con aria-describedby y marcados con aria-invalid.
export type AvisoCampo = "vacio" | "correo" | "telefono" | "pais";

type Validez = Pick<ValidityState, "valid" | "valueMissing" | "typeMismatch" | "patternMismatch">;

// El teléfono lleva solo números, de 7 a 15 (15 es el largo máximo de un número internacional). /api/lead pide lo mismo
// (TELEFONO en src/server/lead.ts).
export const TELEFONO_PATRON = "[0-9]{7,15}";
const TELEFONO_MAX = 15;

/** Lo que queda de un teléfono escrito, pegado o autocompletado: solo sus números, hasta 15. */
export const soloNumeros = (texto: string) => texto.replace(/\D/g, "").slice(0, TELEFONO_MAX);

/**
 * El aviso que corresponde a un campo según su validez y su valor, o null si el campo está bien. Un campo con solo
 * espacios cuenta como vacío: para el navegador cumple con required, pero /api/lead lo rechaza (src/server/lead.ts
 * limpia los espacios), y la persona solo veía el error general del envío, sin saber qué campo corregir (WCAG 3.3.1).
 */
export function avisoDeCampo(validez: Validez, esLista: boolean, valor = ""): AvisoCampo | null {
  if (validez.valueMissing || (!esLista && valor !== "" && valor.trim() === "")) return esLista ? "pais" : "vacio";
  if (validez.valid) return null;
  if (validez.typeMismatch) return "correo";
  if (validez.patternMismatch) return "telefono";
  return "vacio";
}
