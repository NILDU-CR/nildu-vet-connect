// Recibe la solicitud de demo del formulario de la landing (POST /api/lead): valida los datos, verifica el token de
// Cloudflare Turnstile y guarda la solicitud en el back office de Nildu (POST /leads/intake de PortalAPI), que además
// avisa por correo al equipo. Es el único destino. Lo usan la función de Vercel (api/lead.ts) y el servidor de
// desarrollo (vite-plugins/api-lead.ts).
//
// No tiene imports relativos a propósito: las pruebas (node --test) lo cargan como .ts y Vercel como .js compilado,
// y un import relativo tendría que llevar una extensión distinta en cada caso.
//
// El fetch y las variables de entorno llegan como parámetros, así las pruebas no salen a internet.

import { createHash } from "node:crypto";

export type Entorno = Readonly<Record<string, string | undefined>>;

export type OpcionesLead = {
  env: Entorno;
  fetch: typeof fetch;
};

export type Respuesta = { ok: boolean; error?: string };

// El plan que la persona armó en Precios, en datos sueltos. Por volumen son más usuarios de los que se cotizan: no hay
// cantidad ni total.
export type Cotizacion = { periodo: "mensual" | "anual"; volumen: boolean; usuarios: number | null; totalUsd: number | null };

// Lo que el formulario envía, ya limpio y validado. La cotización la arma cotizacionDe() en src/lib/lead.ts, el único
// archivo que sabe de precios.
export type Lead = {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  veterinaria: string;
  pais: string;
  codigoPais?: string;
  idioma?: "es" | "en";
  cotizacion?: Cotizacion;
};

// Llave secreta de prueba de Cloudflare que siempre pasa (developers.cloudflare.com/turnstile/troubleshooting/testing/).
// Responde hostname "example.com", así que con ella no se revisa el dominio. En localhost el widget usa la llave de
// sitio de prueba, cuyo token solo lo acepta una llave secreta de prueba.
export const TURNSTILE_SECRETO_PRUEBA = "1x0000000000000000000000000000000AA";

// Los dominios del widget en Cloudflare. Un token resuelto en otro sitio no sirve aquí.
const DOMINIOS = [
  "nildu.com",
  "www.nildu.com",
  "nildu-vet-connect.vercel.app",
  // Dirección fija de QA: la Preview de la rama qa en Vercel, que envía al back office de QA.
  "nildu-vet-connect-qa.vercel.app",
];

// Límites: 200 caracteres por campo sobra para cualquier nombre o correo real; el token de Turnstile mide hasta 2048.
// El cuerpo completo (los seis campos de 200 caracteres, hasta 3 bytes cada uno, más el idioma, el token, el código del
// país y la cotización) cabe en 10 000 bytes, también el de una página vieja que todavía manda el plan en texto.
const MAX_CAMPO = 200;
const MAX_TOKEN = 2048;
export const MAX_CUERPO = 10_000;

// De sobra para cualquier veterinaria: lo que pase de aquí no lo envió el formulario.
const MAX_USUARIOS = 1000;
const MAX_TOTAL_USD = 1_000_000;

// Tiempos de espera: primero Turnstile y después el back office. Juntos suman 14 s, menos de los 15 que espera el
// formulario (src/lib/lead.ts).
const ESPERA_TURNSTILE = 4000;
const ESPERA_BACKOFFICE = 10_000;

const VARIABLES_BACKOFFICE = ["LEADS_API_URL", "LEADS_API_KEY"];

// Lo que llegue fuera de estos campos (el plan, los usuarios y el total en texto, de una página que quedó abierta desde
// antes) se ignora.
const OBLIGATORIOS = ["nombre", "apellido", "correo", "telefono", "veterinaria", "pais"] as const;

// La misma regla que usa el navegador para <input type="email"> (HTML Living Standard): lo que el formulario acepta,
// el servidor también.
const CORREO = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

// El teléfono: solo números, de 7 a 15 (TELEFONO_PATRON en src/lib/validacion.ts). Una página que quedó abierta desde
// antes puede enviarlo con espacios, guiones, paréntesis o "+": se quitan. Una letra no se acepta nunca.
const TELEFONO = /^[0-9]{7,15}$/;
const SEPARADORES_TELEFONO = /[\s+().-]/g;

const responder = (status: number, cuerpo: Respuesta, encabezados: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...encabezados },
  });

// Una sola línea, sin caracteres de control ni espacios de más: los datos van al back office y al asunto del correo.
const limpiar = (texto: string) => texto.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim();

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const enRango = (v: unknown, minimo: number, maximo: number): v is number => typeof v === "number" && v >= minimo && v <= maximo;

function validarCotizacion(v: unknown): Cotizacion | null {
  if (!esObjeto(v)) return null;
  const { periodo, volumen, usuarios, totalUsd } = v;
  if ((periodo !== "mensual" && periodo !== "anual") || typeof volumen !== "boolean") return null;
  if (volumen) return { periodo, volumen, usuarios: null, totalUsd: null };
  if (!Number.isInteger(usuarios) || !enRango(usuarios, 1, MAX_USUARIOS) || !enRango(totalUsd, 0, MAX_TOTAL_USD)) return null;
  return { periodo, volumen, usuarios, totalUsd };
}

type Validacion = { lead: Lead; token: string } | { trampa: true } | null;

/** Revisa el cuerpo ya convertido de JSON. Devuelve null si algo no sirve, o { trampa } si un bot llenó el campo trampa. */
export function validarLead(cuerpo: unknown): Validacion {
  if (!esObjeto(cuerpo)) return null;
  // Campo trampa: una persona no lo ve; si viene lleno, se responde éxito sin hacer nada para no darle pistas al bot.
  if (typeof cuerpo.botcheck === "string" && cuerpo.botcheck !== "") return { trampa: true };
  if (cuerpo.botcheck !== undefined && typeof cuerpo.botcheck !== "string") return null;

  const lead: Partial<Lead> = {};
  for (const campo of OBLIGATORIOS) {
    const v = cuerpo[campo];
    if (typeof v !== "string") return null;
    const limpio = limpiar(v);
    if (!limpio || limpio.length > MAX_CAMPO) return null;
    lead[campo] = limpio;
  }
  if (!CORREO.test(lead.correo ?? "")) return null;
  lead.telefono = (lead.telefono ?? "").replace(SEPARADORES_TELEFONO, "");
  if (!TELEFONO.test(lead.telefono)) return null;
  if (cuerpo.idioma !== undefined) {
    if (cuerpo.idioma !== "es" && cuerpo.idioma !== "en") return null;
    lead.idioma = cuerpo.idioma;
  }
  // Opcionales: una página que quedó abierta desde antes de que existieran no los envía.
  if (cuerpo.codigoPais !== undefined) {
    if (typeof cuerpo.codigoPais !== "string" || !/^[A-Z]{2}$/.test(cuerpo.codigoPais)) return null;
    lead.codigoPais = cuerpo.codigoPais;
  }
  if (cuerpo.cotizacion !== undefined) {
    const cotizacion = validarCotizacion(cuerpo.cotizacion);
    if (!cotizacion) return null;
    lead.cotizacion = cotizacion;
  }

  const token = cuerpo.turnstile;
  if (typeof token !== "string" || token === "" || token.length > MAX_TOKEN) return null;
  return { lead: lead as Lead, token };
}

const PERIODO_BACKOFFICE = { mensual: "monthly", anual: "annual" } as const;

/**
 * Lo que recibe el back office (LeadCreateRequest en PortalAPI). SubmissionKey identifica este envío, para que el mismo
 * recibido dos veces se guarde una sola vez: cada token de Turnstile sirve para un solo envío, y va su huella, no el token.
 * La IP de la persona no se envía.
 */
export function solicitudDeBackoffice(lead: Lead, token: string) {
  const { cotizacion } = lead;
  return {
    SubmissionKey: createHash("sha256").update(token).digest("hex"),
    PracticeName: lead.veterinaria,
    FirstName: lead.nombre,
    LastName: lead.apellido,
    Email: lead.correo,
    Phone: lead.telefono,
    Country: lead.pais,
    CountryCode: lead.codigoPais ?? null,
    Language: lead.idioma ?? null,
    PlanPeriod: cotizacion ? PERIODO_BACKOFFICE[cotizacion.periodo] : null,
    PlanUsers: cotizacion?.usuarios ?? null,
    PlanVolume: cotizacion?.volumen ?? false,
    QuotedTotalUsd: cotizacion?.totalUsd ?? null,
  };
}

// Lee el JSON de una respuesta sin fallar si no lo es (una página de error, por ejemplo).
async function jsonDe(res: Response): Promise<Record<string, unknown>> {
  try {
    const v: unknown = await res.json();
    return esObjeto(v) ? v : {};
  } catch {
    return {};
  }
}

const nombreError = (e: unknown) => (e instanceof Error ? e.name : "error");

type Verificacion = "ok" | "rechazada" | "no-disponible";

/** Crea el manejador de POST /api/lead. Lee las variables en cada solicitud. */
export function crearManejadorLead({ env, fetch: fetchImpl }: OpcionesLead) {
  async function verificarTurnstile(token: string, ip: string | undefined, secreto: string): Promise<Verificacion> {
    const datos = new URLSearchParams({ secret: secreto, response: token });
    if (ip) datos.set("remoteip", ip);
    let res: Response;
    try {
      res = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: datos,
        signal: AbortSignal.timeout(ESPERA_TURNSTILE),
      });
    } catch (e) {
      console.error("lead: Turnstile no respondió:", nombreError(e));
      return "no-disponible";
    }
    const json = await jsonDe(res);
    if (!res.ok) {
      console.error("lead: Turnstile respondió", res.status);
      return "no-disponible";
    }
    if (json.success !== true) {
      console.error("lead: Turnstile rechazó el token:", JSON.stringify(json["error-codes"] ?? []));
      return "rechazada";
    }
    if (secreto !== TURNSTILE_SECRETO_PRUEBA && !DOMINIOS.includes(String(json.hostname))) {
      console.error("lead: token de Turnstile resuelto en otro dominio:", String(json.hostname));
      return "rechazada";
    }
    return "ok";
  }

  async function guardarEnBackoffice(lead: Lead, token: string): Promise<boolean> {
    try {
      const res = await fetchImpl(`${env.LEADS_API_URL!.trim().replace(/\/+$/, "")}/leads/intake`, {
        method: "POST",
        headers: { "X-Job-Key": env.LEADS_API_KEY!.trim(), "Content-Type": "application/json" },
        body: JSON.stringify(solicitudDeBackoffice(lead, token)),
        // Una redirección se llevaría la llave a otra dirección.
        redirect: "manual",
        signal: AbortSignal.timeout(ESPERA_BACKOFFICE),
      });
      // Solo el 204 dice que se guardó: PortalAPI responde 200, con el error adentro, a un cuerpo que no puede leer.
      if (res.status === 204) return true;
      console.error("lead: falló el registro en el back office:", res.status);
    } catch (e) {
      console.error("lead: falló el registro en el back office:", nombreError(e));
    }
    return false;
  }

  const faltanDe = (nombres: string[]) => nombres.filter((n) => !env[n]?.trim());

  return async function manejarLead(request: Request): Promise<Response> {
    if (request.method !== "POST") return responder(405, { ok: false, error: "metodo-no-permitido" }, { Allow: "POST" });

    // Sin la configuración no se puede guardar nada; el registro nombra las variables que faltan, nunca sus valores. En
    // simulacro no se llama al back office, así que sus variables no hacen falta.
    const simulacro = env.LEADS_DRY_RUN === "1";
    const faltan = faltanDe(["TURNSTILE_SECRET_KEY", ...(simulacro ? [] : VARIABLES_BACKOFFICE)]);
    if (faltan.length) {
      console.error("lead: faltan variables de entorno:", faltan.join(", "));
      return responder(503, { ok: false, error: "sin-configurar" });
    }

    const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (tipo !== "application/json") return responder(415, { ok: false, error: "no-es-json" });
    if (Number(request.headers.get("content-length") ?? 0) > MAX_CUERPO) return responder(413, { ok: false, error: "demasiado-grande" });
    const crudo = await request.text();
    if (new TextEncoder().encode(crudo).length > MAX_CUERPO) return responder(413, { ok: false, error: "demasiado-grande" });

    let cuerpo: unknown;
    try {
      cuerpo = JSON.parse(crudo);
    } catch {
      return responder(400, { ok: false, error: "json-invalido" });
    }
    const validacion = validarLead(cuerpo);
    if (!validacion) return responder(400, { ok: false, error: "datos-invalidos" });
    if ("trampa" in validacion) return responder(200, { ok: true });
    const { lead, token } = validacion;

    // En Vercel, x-forwarded-for trae la IP de la persona (Vercel lo reemplaza, no se puede falsificar desde afuera).
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip")?.trim() || undefined;
    const verificacion = await verificarTurnstile(token, ip, env.TURNSTILE_SECRET_KEY!.trim());
    if (verificacion === "no-disponible") return responder(502, { ok: false, error: "verificacion-no-disponible" });
    if (verificacion === "rechazada") return responder(403, { ok: false, error: "verificacion-fallida" });

    // Para desarrollo local: no llama al back office, solo muestra lo que le enviaría. Nunca activarlo en Vercel.
    if (simulacro) {
      console.warn("lead: LEADS_DRY_RUN=1, no se escribió nada.");
      console.info("lead: solicitud para el back office:", JSON.stringify(solicitudDeBackoffice(lead, token)));
      return responder(200, { ok: true });
    }

    // Si el back office no la guardó, el formulario le muestra el error a la persona (con el correo y el WhatsApp de
    // contacto) en vez de decirle que se envió. La falla queda en el registro.
    if (await guardarEnBackoffice(lead, token)) return responder(200, { ok: true });
    return responder(502, { ok: false, error: "no-se-guardo" });
  };
}
