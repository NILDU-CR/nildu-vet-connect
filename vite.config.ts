import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { apiLead } from "./vite-plugins/api-lead.ts";
import { heroPreload } from "./vite-plugins/hero-preload.ts";

export default defineConfig({
  // Solo localhost: con host "::" cualquiera en la red leía .git/ y las carpetas locales. Para probar desde otro equipo: pnpm dev --host.
  server: { port: 8080 },
  // apiLead: POST /api/lead en local, con la misma lógica que la función de Vercel (api/lead.ts).
  plugins: [react(), tailwindcss(), heroPreload(), apiLead()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  // Sin imágenes en línea (data:): el CSP de vercel.json solo permite img-src 'self'.
  build: { assetsInlineLimit: 0 },
});
