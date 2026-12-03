/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_COMING_SOON?: string;
  readonly VITE_LAUNCH_DATE?: string;
}

// El año en que se hizo el build (define de vite.config.ts): el pie lo muestra en el HTML prerenderizado.
declare const __ANIO_BUILD__: number;
