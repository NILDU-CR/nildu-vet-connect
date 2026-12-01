import { createContext, useContext } from "react";
import { idiomaDeRuta } from "./rutas";

export type Lang = "es" | "en";

const esLang = (v: string | null): v is Lang => v === "es" || v === "en";

// Orden: ?lang= en la URL (para compartir el enlace en inglés); el idioma de la ruta, en las páginas que tienen una
// por idioma (/support y /accessibility abren en inglés, /soporte y /accesibilidad en español); lo elegido antes en
// este navegador, y si no, español. El inglés solo aparece si la persona lo elige o llega por una ruta en inglés, así
// el idioma que llega con la solicitud de demo dice algo.
export function idiomaInicial(): Lang {
  const param = new URLSearchParams(location.search).get("lang");
  if (esLang(param)) {
    guardarIdioma(param);
    return param;
  }
  const deRuta = idiomaDeRuta(location.pathname);
  if (deRuta) {
    guardarIdioma(deRuta);
    return deRuta;
  }
  try {
    const guardado = localStorage.getItem("lang");
    if (esLang(guardado)) return guardado;
  } catch {
    // Almacenamiento bloqueado: queda el español.
  }
  return "es";
}

export function guardarIdioma(lang: Lang) {
  try {
    localStorage.setItem("lang", lang);
  } catch {
    // Sin almacenamiento, la elección dura hasta recargar.
  }
}

export const LangContext = createContext<[Lang, (lang: Lang) => void]>(["es", () => {}]);
export const useLang = () => useContext(LangContext);
