import { createContext, useSyncExternalStore } from "react";

// El build guarda el HTML de cada página ya armado (vite-plugins/prerender.ts) y el navegador lo "hidrata" (main.tsx):
// React toma ese HTML en vez de volver a pintarlo. Para eso el primer render en el navegador tiene que dar exactamente
// el mismo HTML que dio el build. Lo que depende del momento o del navegador (la hora, el año, los nombres de países que
// da Intl) se muestra recién después de hidratar, con useEnCliente.

// true mientras se arma el HTML del build y al hidratarlo: la landing arma todas sus secciones de una vez (Index.tsx).
// false cuando el navegador pinta la página desde cero (en desarrollo, o si el HTML del build no es el que toca, por
// ejemplo en otro idioma): ahí la landing arma primero el hero y el resto justo después.
export const RenderCompleto = createContext(false);

const sinCambios = () => () => {};

/** false en el build y durante la hidratación; true después, y desde el principio si la página se pinta desde cero. */
export const useEnCliente = () =>
  useSyncExternalStore(
    sinCambios,
    () => true,
    () => false,
  );

/** El año actual. En el HTML del build va el año en que se hizo el build; al hidratar, si cambió, se corrige solo. */
export const useAnio = () =>
  useSyncExternalStore(
    sinCambios,
    () => new Date().getFullYear(),
    () => __ANIO_BUILD__,
  );
