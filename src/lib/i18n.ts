import { createContext, useContext } from "react";
import { idiomaDeRuta } from "./rutas";

export type Lang = "es" | "en";

const esLang = (v: string | null): v is Lang => v === "es" || v === "en";

// El idioma lo dice la ruta: cada página tiene una URL por idioma (src/lib/rutas.ts), así que /en, /terms o /support
// abren en inglés y /, /terminos o /soporte en español. Un ?lang= viejo en la URL (/?lang=en) gana: Vercel ya lo
// redirige a la URL del idioma (vercel.json), y en local main.tsx cambia la URL a esa. Una ruta que no es de ninguna
// página (solo en local) abre en español. El idioma no se guarda en el navegador: la URL ya lo lleva.
export function idiomaInicial(): Lang {
  const param = new URLSearchParams(location.search).get("lang");
  if (esLang(param)) return param;
  return idiomaDeRuta(location.pathname) ?? "es";
}

export const LangContext = createContext<[Lang, (lang: Lang) => void]>(["es", () => {}]);
export const useLang = () => useContext(LangContext);
