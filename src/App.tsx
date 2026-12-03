import { Suspense, useEffect, useLayoutEffect, useState } from "react";
import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { iniciarAnalitica } from "./lib/analytics";
import { LangContext } from "./lib/i18n";
import type { Lang } from "./lib/i18n";
import { RenderCompleto } from "./lib/prerender";
import { idiomaDeRuta, urlEnIdioma } from "./lib/rutas";
import type { Vista } from "./lib/rutas";
import { aplicarMetadatos } from "./lib/seo";

// Qué página mostrar y en qué idioma empezar lo deciden main.tsx en el navegador y src/entry-server.tsx en el build
// (que arma el HTML de cada ruta): App no lee la URL al cargar, así funciona igual en los dos lados.
// completo: el primer render tiene que dar el HTML entero del build (ver src/lib/prerender.ts).
type AppProps = { vista: Vista; Pagina: ComponentType; langInicial: Lang; completo?: boolean };

// Google Analytics (solo en nildu.com y www.nildu.com, y nunca con "Próximamente"; ver src/lib/analytics.ts) arranca
// cuando la página ya está armada y tiene su título: este efecto va después de la página y dentro del mismo Suspense,
// así corre después de los efectos de ella, también en las páginas que se cargan aparte. El título lo pone App en un
// useLayoutEffect, que React corre antes que cualquier useEffect del mismo render, aunque App esté por encima. La
// primera vista llega con el título de src/lib/seo.ts en el idioma que se ve y no con el del HTML, que puede ser el de
// otro idioma. Los efectos no corren en el build (renderToString): nada de Google Analytics queda en el HTML
// prerenderizado.
const Analitica = ({ vista }: { vista: Vista }) => {
  useEffect(() => {
    iniciarAnalitica(vista);
  }, [vista]);
  return null;
};

const App = ({ vista, Pagina, langInicial, completo = false }: AppProps) => {
  const [lang, setLang] = useState(langInicial);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // El título de la pestaña y la descripción, los mismos que el build puso en el HTML (src/lib/seo.ts).
  // useLayoutEffect y no useEffect: App está por encima de <Analitica />, y React corre los useEffect de los hijos antes
  // que los del padre; así el título ya está puesto cuando Google Analytics arranca y cuando cambia la URL al elegir
  // idioma o al volver atrás (ver cambiar y alVolver).
  useLayoutEffect(() => {
    aplicarMetadatos(vista, lang);
  }, [vista, lang]);

  // Si el HTML del build no era el que toca (otro idioma, o "Próximamente" fuera de nildu.com), el script en línea del
  // <head> (vite-plugins/hero-preload.ts) lo ocultó para que no se viera un instante; ya pintado lo que toca, se muestra.
  useLayoutEffect(() => {
    document.documentElement.classList.remove("nildu-espera");
  }, []);

  // Elegir idioma lleva a la misma página en ese idioma (/ y /en, /terminos y /terms…) sin recargar: la URL pasa a la
  // del idioma, con una entrada nueva en el historial, y recargar o compartir el enlace abre en ese idioma.
  // flushSync: cuando la URL cambia, la página ya tiene el título en el idioma nuevo. Google Analytics cuenta ese cambio
  // de URL como una vista y toma el título de ese momento.
  const cambiar = (l: Lang) => {
    flushSync(() => setLang(l));
    const url = urlEnIdioma(location.href, l);
    if (url !== location.href) history.pushState(history.state, "", url);
  };

  // Atrás y Adelante después de cambiar de idioma: la URL vuelve a la del otro idioma y la página la sigue. Este
  // listener se agrega al montar, antes de que cargue gtag.js, así que corre antes que el suyo y la vista que cuenta
  // Google Analytics ya lleva el título del idioma de la URL.
  useLayoutEffect(() => {
    const alVolver = () => {
      const l = idiomaDeRuta(location.pathname);
      if (l) flushSync(() => setLang(l));
    };
    addEventListener("popstate", alVolver);
    return () => removeEventListener("popstate", alVolver);
  }, []);

  return (
    <RenderCompleto.Provider value={completo}>
      <LangContext.Provider value={[lang, cambiar]}>
        <Suspense fallback={null}>
          <Pagina />
          <Analitica vista={vista} />
        </Suspense>
      </LangContext.Provider>
    </RenderCompleto.Provider>
  );
};

export default App;
