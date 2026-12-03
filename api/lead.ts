// Función de Vercel para POST /api/lead: el formulario de demo envía aquí la solicitud. La lógica está en
// src/server/lead.ts, que también usa el servidor de desarrollo (vite-plugins/api-lead.ts).
//
// Cada archivo de api/ se vuelve una función; el código compartido va fuera de api/ (o en un archivo que empiece
// con "_"). El import lleva .js porque Vercel compila los .ts a .js; TypeScript lo resuelve al .ts.
//
// Las variables (TURNSTILE_SECRET_KEY, M365_*, LEADS_*) se configuran en Vercel; ver .env.example y el README.
import { crearManejadorLead } from "../src/server/lead.js";

// Una sola instancia por proceso: guarda el token de Microsoft Graph entre solicitudes mientras el proceso viva.
const manejarLead = crearManejadorLead({ env: process.env, fetch });

// Firma Web (Request → Response) del runtime de Node.js de Vercel (vercel.com/docs/functions/runtimes/node-js).
export default {
  fetch(request: Request): Promise<Response> {
    return manejarLead(request);
  },
};
