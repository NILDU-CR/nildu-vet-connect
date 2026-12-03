import { lazy } from "react";
import type { ComponentType } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import ComingSoon from "./pages/ComingSoon";
import Index from "./pages/Index";
import { idiomaInicial } from "./lib/i18n";
import { urlEnIdioma, vistaDeRuta } from "./lib/rutas";
import type { Vista } from "./lib/rutas";
import "./index.css";

// Las páginas sueltas van en su propio archivo JS: la landing no las usa y así baja menos JS al cargar.
// El "Próximamente" no, porque es lo que muestra nildu.com y no debe esperar una segunda descarga.
const cargar: Record<Exclude<Vista, "inicio" | "proximamente">, () => Promise<{ default: ComponentType }>> = {
  soporte: () => import("./pages/Soporte"),
  accesibilidad: () => import("./pages/Accesibilidad"),
  terminos: () => import("./pages/Terminos"),
  privacidad: () => import("./pages/Privacidad"),
};

// Con VITE_COMING_SOON=1, nildu.com y www.nildu.com muestran solo "Próximamente" en todas las rutas; la URL de Vercel
// (*.vercel.app) y localhost muestran el sitio completo para revisarlo antes del lanzamiento. Con pnpm dev,
// ?proximamente (http://localhost:8080/?proximamente) muestra "Próximamente"; en el sitio publicado no hace nada.
// Si cambia esta regla, cambiar también el script en línea de vite-plugins/hero-preload.ts.
const vistaPrevia = import.meta.env.DEV && new URLSearchParams(location.search).has("proximamente");
const proximamente = (import.meta.env.VITE_COMING_SOON === "1" && location.hostname.endsWith("nildu.com")) || vistaPrevia;
const vista = vistaDeRuta(location.pathname, proximamente);
const lang = idiomaInicial();

// La URL queda en la del idioma que se muestra y sin el ?lang= viejo: /?lang=en pasa a /en. En Vercel eso ya lo hizo
// una redirección (vercel.json); esto es para pnpm dev y vite preview, y para un ?lang= que coincide con la ruta
// (/en?lang=en), que Vercel deja pasar.
const url = urlEnIdioma(location.href, lang);
if (url !== location.href) history.replaceState(history.state, "", url);

const raiz = document.getElementById("root")!;

// El build deja en #root el HTML de la ruta (vite-plugins/prerender.ts), con la vista y el idioma con que lo armó. Si
// coinciden con lo que toca mostrar, React lo hidrata: usa ese HTML en vez de pintarlo de nuevo. Si no (un ?lang= que
// no es el de la ruta, en local, o el "Próximamente" del build abierto fuera de nildu.com), o si no hay HTML (pnpm
// dev), pinta desde cero: createRoot reemplaza lo que haya en #root.
if (raiz.dataset.vista === vista && raiz.dataset.lang === lang) {
  // Para hidratar, el código de la página ya tiene que estar cargado: se espera su archivo antes de empezar.
  const pagina: Promise<ComponentType> =
    vista === "inicio" ? Promise.resolve(Index) : vista === "proximamente" ? Promise.resolve(ComingSoon) : cargar[vista]().then((m) => m.default);
  pagina.then((Pagina) => hydrateRoot(raiz, <App vista={vista} Pagina={Pagina} langInicial={lang} completo />));
} else {
  const Pagina = vista === "inicio" ? Index : vista === "proximamente" ? ComingSoon : lazy(cargar[vista]);
  createRoot(raiz).render(<App vista={vista} Pagina={Pagina} langInicial={lang} />);
}
