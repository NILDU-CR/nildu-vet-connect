import { avisoCorreo, avisoPestana } from "@/lib/avisos";
import { useLang } from "@/lib/i18n";

// Dentro de un enlace mailto: "(abre tu programa de correo)", solo para lectores de pantalla.
export const AvisoCorreo = () => {
  const [lang] = useLang();
  return <span className="sr-only">{` ${avisoCorreo[lang]}`}</span>;
};

// Dentro de un enlace con target="_blank": "(se abre en una pestaña nueva)", solo para lectores de pantalla.
export const AvisoPestana = () => {
  const [lang] = useLang();
  return <span className="sr-only">{` ${avisoPestana[lang]}`}</span>;
};
