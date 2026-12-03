import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import type { Lang } from "./lib/i18n";
import type { Vista } from "./lib/rutas";
import Accesibilidad from "./pages/Accesibilidad";
import ComingSoon from "./pages/ComingSoon";
import Index from "./pages/Index";
import Privacidad from "./pages/Privacidad";
import Soporte from "./pages/Soporte";
import Terminos from "./pages/Terminos";

// Entrada del build de servidor que usa vite-plugins/prerender.ts para escribir el HTML de cada ruta. Corre en Node
// durante `pnpm build`, nunca en el navegador ni en Vercel. Las páginas van sin lazy(): el HTML tiene que salir completo.
const paginas: Record<Vista, ComponentType> = {
  inicio: Index,
  proximamente: ComingSoon,
  soporte: Soporte,
  accesibilidad: Accesibilidad,
  terminos: Terminos,
  privacidad: Privacidad,
};

/** El HTML de #root para una vista en un idioma: lo mismo que pinta el navegador al hidratar (main.tsx). */
export function renderizar(vista: Vista, lang: Lang): string {
  return renderToString(<App vista={vista} Pagina={paginas[vista]} langInicial={lang} completo />);
}

export { rutasPublicadas } from "./lib/rutas";
export { cabecera, sitemap } from "./lib/seo";
