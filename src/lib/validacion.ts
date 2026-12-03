// Los avisos de error del formulario de demo (ContactForm.tsx), uno por campo. El formulario usa noValidate: los
// avisos no los muestra el navegador (en su idioma y de uno en uno) sino la página, debajo de cada campo, unidos al
// campo con aria-describedby y marcados con aria-invalid.
export type AvisoCampo = "vacio" | "correo" | "pais";

type Validez = Pick<ValidityState, "valid" | "valueMissing" | "typeMismatch">;

/**
 * El aviso que corresponde a un campo según su validez y su valor, o null si el campo está bien. Un campo con solo
 * espacios cuenta como vacío: para el navegador cumple con required, pero /api/lead lo rechaza (src/server/lead.ts
 * limpia los espacios), y la persona solo veía el error general del envío, sin saber qué campo corregir (WCAG 3.3.1).
 */
export function avisoDeCampo(validez: Validez, esLista: boolean, valor = ""): AvisoCampo | null {
  if (validez.valueMissing || (!esLista && valor !== "" && valor.trim() === "")) return esLista ? "pais" : "vacio";
  if (validez.valid) return null;
  if (validez.typeMismatch) return "correo";
  return "vacio";
}
