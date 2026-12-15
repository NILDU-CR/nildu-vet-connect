// Recibe la solicitud de demo del formulario de la landing (POST /api/lead): valida los datos, verifica el token de
// Cloudflare Turnstile y guarda la solicitud. Lo usan la función de Vercel (api/lead.ts) y el servidor de desarrollo
// (vite-plugins/api-lead.ts).
//
// Hay dos destinos, y mientras se pasa de uno al otro se escribe en los dos a la vez:
// - El back office de Nildu (POST /leads/intake de PortalAPI), que además avisa por correo al equipo.
// - La lista "Leads from Landing" de SharePoint, con Microsoft Graph. El aviso por correo a info@nildu.com lo manda un
//   flow de Power Automate al crearse el elemento, así la app solo tiene permiso sobre ese sitio y ninguno para enviar
//   correo.
// Un destino se usa solo si tiene todas sus variables. Para retirar SharePoint basta con quitar las suyas.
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
  // Reloj en milisegundos; las pruebas lo cambian para vencer el token de Graph.
  ahora?: () => number;
};

export type Respuesta = { ok: boolean; error?: string };

// El plan que la persona armó en Precios, en datos sueltos. Por volumen son más usuarios de los que se cotizan: no hay
// cantidad ni total.
export type Cotizacion = { periodo: "mensual" | "anual"; volumen: boolean; usuarios: number | null; totalUsd: number | null };

// Lo que el formulario envía, ya limpio y validado. El plan, los usuarios y el total son los textos que arma
// detallePlan() en src/lib/lead.ts, para SharePoint; la cotización es lo mismo en datos (cotizacionDe), para el back
// office. Ese archivo es el único que sabe de precios.
export type Lead = {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  veterinaria: string;
  pais: string;
  codigoPais?: string;
  idioma?: "es" | "en";
  plan?: string;
  usuarios?: string;
  total?: string;
  cotizacion?: Cotizacion;
};

// Llave secreta de prueba de Cloudflare que siempre pasa (developers.cloudflare.com/turnstile/troubleshooting/testing/).
// Responde hostname "example.com", así que con ella no se revisa el dominio. En localhost el widget usa la llave de
// sitio de prueba, cuyo token solo lo acepta una llave secreta de prueba.
export const TURNSTILE_SECRETO_PRUEBA = "1x0000000000000000000000000000000AA";

// Los dominios del widget en Cloudflare. Un token resuelto en otro sitio no sirve aquí.
const DOMINIOS = ["nildu.com", "www.nildu.com", "nildu-vet-connect.vercel.app"];

// Límites: 200 caracteres por campo sobra para cualquier nombre o correo real; el token de Turnstile mide hasta 2048.
// El cuerpo completo (diez campos de 200 caracteres, hasta 3 bytes cada uno, más el token, el código del país y la
// cotización) cabe en 10 000 bytes.
const MAX_CAMPO = 200;
const MAX_TOKEN = 2048;
export const MAX_CUERPO = 10_000;

// De sobra para cualquier veterinaria: lo que pase de aquí no lo envió el formulario.
const MAX_USUARIOS = 1000;
const MAX_TOTAL_USD = 1_000_000;

// Tiempos de espera de cada llamada. Turnstile va primero; después, a la vez, el back office y SharePoint (el token y la
// lista, uno tras otro). Por cualquiera de los dos caminos suman 14 s, menos de los 15 que espera el formulario.
const ESPERA_TURNSTILE = 4000;
const ESPERA_TOKEN = 4000;
const ESPERA_GRAPH = 6000;
const ESPERA_BACKOFFICE = ESPERA_TOKEN + ESPERA_GRAPH;

// Las variables de cada destino.
const VARIABLES_BACKOFFICE = ["LEADS_API_URL", "LEADS_API_KEY"];
const VARIABLES_SHAREPOINT = ["M365_TENANT_ID", "M365_CLIENT_ID", "M365_CLIENT_SECRET", "LEADS_SITE_ID", "LEADS_LIST_ID"];

// El token de Graph dura alrededor de una hora; se renueva 5 minutos antes de que venza.
const MARGEN_TOKEN = 5 * 60 * 1000;

const OBLIGATORIOS = ["nombre", "apellido", "correo", "telefono", "veterinaria", "pais"] as const;
const OPCIONALES = ["plan", "usuarios", "total"] as const;

// La misma regla que usa el navegador para <input type="email"> (HTML Living Standard): lo que el formulario acepta,
// el servidor también.
const CORREO = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const responder = (status: number, cuerpo: Respuesta, encabezados: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...encabezados },
  });

// Una sola línea, sin caracteres de control ni espacios de más: los datos van al asunto del correo y a la lista.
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

  const texto = (campo: string): string | null | undefined => {
    const v = cuerpo[campo];
    if (v === undefined) return undefined;
    if (typeof v !== "string") return null;
    const limpio = limpiar(v);
    return limpio.length > MAX_CAMPO ? null : limpio;
  };

  const lead: Partial<Lead> = {};
  for (const campo of OBLIGATORIOS) {
    const v = texto(campo);
    if (!v) return null;
    lead[campo] = v;
  }
  if (!CORREO.test(lead.correo ?? "")) return null;
  for (const campo of OPCIONALES) {
    const v = texto(campo);
    if (v === null) return null;
    if (v) lead[campo] = v;
  }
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

// En inglés, como los títulos de la lista; dice en qué idioma conviene contestarle.
const idiomaEnLista = (idioma: Lead["idioma"]) => (idioma === "en" ? "English" : idioma === "es" ? "Spanish" : undefined);

/** Estado con que entra todo lead nuevo: la primera opción de la columna Status (la primera columna del tablero). */
export const ESTADO_INICIAL = "New";

/**
 * Las columnas de la lista "Leads", por su nombre interno (en inglés, como los títulos que ve el equipo). Title se
 * muestra como "Vet clinic", FirstName como "Name" y LastName como "Last name". Plan, Users y Total llegan en el idioma
 * en que la persona veía la página (src/lib/lead.ts). Notes es para el equipo: la función no la escribe.
 */
export function filaDeLista(lead: Lead): Record<string, string> {
  const fila: Record<string, string | undefined> = {
    Title: lead.veterinaria,
    FirstName: lead.nombre,
    LastName: lead.apellido,
    Email: lead.correo,
    Phone: lead.telefono,
    Country: lead.pais,
    Language: idiomaEnLista(lead.idioma),
    Plan: lead.plan,
    Users: lead.usuarios,
    Total: lead.total,
    Status: ESTADO_INICIAL,
  };
  return Object.fromEntries(Object.entries(fila).filter((e): e is [string, string] => e[1] !== undefined));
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

// Código de error de Graph ({ error: { code } }) para el registro; el mensaje se omite porque puede traer datos del lead.
const codigoGraph = (json: Record<string, unknown>) => (esObjeto(json.error) && typeof json.error.code === "string" ? json.error.code : "sin código");

const nombreError = (e: unknown) => (e instanceof Error ? e.name : "error");

type Verificacion = "ok" | "rechazada" | "no-disponible";

/** Crea el manejador de POST /api/lead. Guarda el token de Graph mientras viva la instancia (en Vercel, entre solicitudes). */
export function crearManejadorLead({ env, fetch: fetchImpl, ahora = Date.now }: OpcionesLead) {
  let tokenGuardado: { clave: string; valor: string; vence: number } | null = null;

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

  async function tokenGraph(): Promise<string | null> {
    const tenant = env.M365_TENANT_ID ?? "";
    const cliente = env.M365_CLIENT_ID ?? "";
    const clave = `${tenant}|${cliente}`;
    if (tokenGuardado && tokenGuardado.clave === clave && ahora() < tokenGuardado.vence) return tokenGuardado.valor;
    tokenGuardado = null;
    let res: Response;
    try {
      res = await fetchImpl(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
        method: "POST",
        body: new URLSearchParams({
          client_id: cliente,
          client_secret: env.M365_CLIENT_SECRET ?? "",
          scope: "https://graph.microsoft.com/.default",
          grant_type: "client_credentials",
        }),
        signal: AbortSignal.timeout(ESPERA_TOKEN),
      });
    } catch (e) {
      console.error("lead: Microsoft Entra no respondió al pedir el token:", nombreError(e));
      return null;
    }
    const json = await jsonDe(res);
    if (!res.ok || typeof json.access_token !== "string") {
      // error (invalid_client, por ejemplo) y error_codes (AADSTS...) dicen qué falló sin exponer nada del lead.
      console.error("lead: no se obtuvo el token de Graph:", res.status, String(json.error ?? ""), JSON.stringify(json.error_codes ?? []));
      return null;
    }
    const segundos = Number(json.expires_in);
    if (Number.isFinite(segundos)) tokenGuardado = { clave, valor: json.access_token, vence: ahora() + segundos * 1000 - MARGEN_TOKEN };
    return json.access_token;
  }

  // POST a Graph. Devuelve si salió bien; si no, deja en el registro el paso, el estado HTTP y el código de Graph.
  async function graph(paso: string, ruta: string, token: string, cuerpo: unknown): Promise<boolean> {
    try {
      const res = await fetchImpl(`https://graph.microsoft.com/v1.0${ruta}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(ESPERA_GRAPH),
      });
      if (res.ok) return true;
      // Un token revocado o vencido antes de tiempo: el siguiente envío pide uno nuevo.
      if (res.status === 401) tokenGuardado = null;
      console.error(`lead: falló ${paso}:`, res.status, codigoGraph(await jsonDe(res)));
    } catch (e) {
      console.error(`lead: falló ${paso}:`, nombreError(e));
    }
    return false;
  }

  async function guardarEnSharePoint(lead: Lead): Promise<boolean> {
    const token = await tokenGraph();
    if (!token) return false;
    const sitio = env.LEADS_SITE_ID!.trim();
    const lista = env.LEADS_LIST_ID!.trim();
    return graph("el registro en la lista", `/sites/${sitio}/lists/${lista}/items`, token, { fields: filaDeLista(lead) });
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

    // Sin la configuración no se puede guardar nada; el registro nombra las variables que faltan, nunca sus valores.
    // Un destino sin ninguna de sus variables no se usa; con solo una parte tampoco, pero eso es un descuido y se registra.
    const simulacro = env.LEADS_DRY_RUN === "1";
    const sinBackoffice = faltanDe(VARIABLES_BACKOFFICE);
    const sinSharePoint = faltanDe(VARIABLES_SHAREPOINT);
    const aBackoffice = sinBackoffice.length === 0;
    const aSharePoint = sinSharePoint.length === 0;
    const sinDestino = !simulacro && !aBackoffice && !aSharePoint;
    const faltan = [
      ...faltanDe(["TURNSTILE_SECRET_KEY"]),
      ...(!simulacro && sinBackoffice.length < VARIABLES_BACKOFFICE.length ? sinBackoffice : []),
      ...(!simulacro && (sinDestino || sinSharePoint.length < VARIABLES_SHAREPOINT.length) ? sinSharePoint : []),
    ];
    if (faltan.length) console.error("lead: faltan variables de entorno:", faltan.join(", "));
    if (sinDestino || !env.TURNSTILE_SECRET_KEY?.trim()) return responder(503, { ok: false, error: "sin-configurar" });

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
    const verificacion = await verificarTurnstile(token, ip, env.TURNSTILE_SECRET_KEY.trim());
    if (verificacion === "no-disponible") return responder(502, { ok: false, error: "verificacion-no-disponible" });
    if (verificacion === "rechazada") return responder(403, { ok: false, error: "verificacion-fallida" });

    // Para desarrollo local: no escribe en ningún destino, solo muestra lo que escribiría. Nunca activarlo en Vercel.
    if (simulacro) {
      console.warn("lead: LEADS_DRY_RUN=1, no se escribió nada.");
      console.info("lead: solicitud para el back office:", JSON.stringify(solicitudDeBackoffice(lead, token)));
      console.info("lead: fila para la lista:", JSON.stringify(filaDeLista(lead)));
      return responder(200, { ok: true });
    }

    // Con que un destino la guarde, la solicitud no se perdió; el que falló queda en el registro. Si no la guardó
    // ninguno, el formulario le muestra el error a la persona (con el correo y el WhatsApp de contacto) en vez de decirle
    // que se envió.
    const guardados = await Promise.all([aBackoffice && guardarEnBackoffice(lead, token), aSharePoint && guardarEnSharePoint(lead)]);
    return guardados.includes(true) ? responder(200, { ok: true }) : responder(502, { ok: false, error: "no-se-guardo" });
  };
}
