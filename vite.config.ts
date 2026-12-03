import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { apiLead } from "./vite-plugins/api-lead.ts";
import { heroPreload } from "./vite-plugins/hero-preload.ts";
import { prerender } from "./vite-plugins/prerender.ts";

export default defineConfig({
  // Solo localhost: con host "::" cualquiera en la red leía .git/ y las carpetas locales. Para probar desde otro equipo: pnpm dev --host.
  server: { port: 8080 },
  // apiLead: POST /api/lead en local, con la misma lógica que la función de Vercel (api/lead.ts).
  // prerender: al final del build, el HTML de cada ruta ya armado, el <head> de cada página y sitemap.xml.
  plugins: [react(), tailwindcss(), heroPreload(), apiLead(), prerender()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  // El año del build: el pie lo muestra en el HTML prerenderizado y el navegador lo corrige si ya cambió (src/lib/prerender.ts).
  define: { __ANIO_BUILD__: JSON.stringify(new Date().getFullYear()) },
  // Sin imágenes en línea (data:): el CSP de vercel.json solo permite img-src 'self'.
  build: { assetsInlineLimit: 0 },
});
