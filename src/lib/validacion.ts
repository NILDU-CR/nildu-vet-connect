// Los avisos de error del formulario de demo (ContactForm.tsx), uno por campo. El formulario usa noValidate: los
// avisos no los muestra el navegador (en su idioma y de uno en uno) sino la página, debajo de cada campo, unidos al
// campo con aria-describedby y marcados con aria-invalid.
export type AvisoCampo = "vacio" | "correo" | "pais";

type Validez = Pick<ValidityState, "valid" | "valueMissing" | "typeMismatch">;

/** El aviso que corresponde a un campo según su validez, o null si el campo está bien. */
export function avisoDeCampo(validez: Validez, esLista: boolean): AvisoCampo | null {
  if (validez.valid) return null;
  if (validez.valueMissing) return esLista ? "pais" : "vacio";
  if (validez.typeMismatch) return "correo";
  return "vacio";
}
