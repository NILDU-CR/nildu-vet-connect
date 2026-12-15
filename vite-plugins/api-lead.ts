import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv } from "vite";
import type { Connect, Plugin } from "vite";
import { MAX_CUERPO, TURNSTILE_SECRETO_PRUEBA, crearManejadorLead } from "../src/server/lead.ts";
import type { Entorno } from "../src/server/lead.ts";

// Sirve POST /api/lead en `pnpm dev` (y en `pnpm preview`) con la misma lógica que la función de Vercel
// (api/lead.ts), para probar el formulario completo en localhost.
//
// Las variables salen de .env.local (ignorado por git) o del entorno. Sin ellas se usan la llave secreta de prueba
// de Turnstile y LEADS_DRY_RUN=1: en localhost el widget usa la llave de sitio de prueba, cuyo token solo acepta
// la secreta de prueba, y el simulacro muestra en la consola lo que se le enviaría al back office, sin enviarlo.
// Para guardar de verdad, poner en .env.local LEADS_DRY_RUN=0, LEADS_API_URL y LEADS_API_KEY (de un PortalAPI local,
// por ejemplo).
const PREDETERMINADAS: Entorno = { TURNSTILE_SECRET_KEY: TURNSTILE_SECRETO_PRUEBA, LEADS_DRY_RUN: "1" };

// Convierte la solicitud de Node en un Request web. Guarda el cuerpo solo hasta pasar el límite: con eso el manejador
// ya sabe que es demasiado grande, sin guardar en memoria todo lo que llegue. El resto se lee y se descarta, porque
// cortar la lectura cerraría la conexión antes de responder.
async function aRequest(req: IncomingMessage): Promise<Request> {
  const partes: Buffer[] = [];
  let leidos = 0;
  for await (const parte of req as AsyncIterable<Buffer>) {
    if (leidos <= MAX_CUERPO) partes.push(parte);
    leidos += parte.length;
  }
  const encabezados = new Headers();
  for (const [nombre, valor] of Object.entries(req.headers)) {
    if (valor === undefined || nombre === "content-length") continue;
    encabezados.set(nombre, Array.isArray(valor) ? valor.join(", ") : valor);
  }
  const metodo = req.method ?? "GET";
  const cuerpo = metodo === "GET" || metodo === "HEAD" ? undefined : new Uint8Array(Buffer.concat(partes));
  return new Request(`http://${req.headers.host ?? "localhost"}${req.url ?? "/"}`, { method: metodo, headers: encabezados, body: cuerpo });
}

async function enviar(respuesta: Response, res: ServerResponse) {
  res.statusCode = respuesta.status;
  respuesta.headers.forEach((valor, nombre) => res.setHeader(nombre, valor));
  res.end(Buffer.from(await respuesta.arrayBuffer()));
}

export function apiLead(): Plugin {
  const middleware = (envDir: string, mode: string): Connect.NextHandleFunction => {
    // Prefijo "": se cargan todas las variables, no solo las VITE_ (estas no llegan al navegador). Las vacías (una
    // copia de .env.example sin completar) no borran las predeterminadas.
    const cargadas = Object.entries(loadEnv(mode, envDir, "")).filter(([, valor]) => valor !== "");
    const env = { ...PREDETERMINADAS, ...Object.fromEntries(cargadas) };
    const manejarLead = crearManejadorLead({ env, fetch });
    return (req, res, next) => {
      if ((req.url ?? "").split("?")[0] !== "/api/lead") return next();
      aRequest(req)
        .then(manejarLead)
        .then((respuesta) => enviar(respuesta, res))
        .catch(next);
    };
  };

  return {
    name: "nildu-api-lead",
    configureServer(server) {
      server.middlewares.use(middleware(server.config.envDir || server.config.root, server.config.mode));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(server.config.envDir || server.config.root, server.config.mode));
    },
  };
}
