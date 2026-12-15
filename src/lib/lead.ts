import { countryCode } from "./countries.ts";
import type { Lang } from "./i18n";
import { PLAN, formatUsd, isVolume, quote } from "./pricing.ts";
import type { PlanElegido } from "./pricing.ts";

export type LeadFields = {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  veterinaria: string;
  pais: string;
  botcheck: string;
  // Token de Cloudflare Turnstile; la función /api/lead lo verifica con la llave secreta.
  captcha: string;
};

// Lo que la persona no escribe pero ayuda a atenderla: el idioma en que veía la página y el plan que armó en Precios
// (null si no tocó esa sección).
export type LeadContexto = { idioma: Lang; plan: PlanElegido | null };

// "trampa": un bot llenó el campo trampa. El formulario muestra éxito igual, pero no es una solicitud de verdad: no
// llega a /api/lead ni cuenta en Google Analytics.
export type LeadResult = "ok" | "trampa" | "error";

// Función de Vercel del mismo sitio (api/lead.ts); en local la sirve vite-plugins/api-lead.ts.
const ENDPOINT = "/api/lead";

// Los textos del plan, en el idioma en que la persona veía la página: así el equipo ve en la lista lo mismo que ella
// vio en Precios (y el mismo idioma en que conviene contestarle).
const TEXTOS_PLAN = {
  es: {
    sinPlan: "No eligió plan en la sección de precios",
    anual: "Anual",
    mensual: "Mensual",
    masDe: `Más de ${PLAN.maxQuotedUsers}`,
    volumen: "Precio por volumen (pide propuesta)",
    total: (monto: string, anual: boolean) => `${monto} ${anual ? "al año" : "al mes"}, IVA incluido`,
  },
  en: {
    sinPlan: "Did not choose a plan in the pricing section",
    anual: "Annual",
    mensual: "Monthly",
    masDe: `More than ${PLAN.maxQuotedUsers}`,
    volumen: "Volume pricing (asks for a proposal)",
    total: (monto: string, anual: boolean) => `${monto} ${anual ? "per year" : "per month"}, VAT included`,
  },
} satisfies Record<Lang, unknown>;

// El plan como texto listo para leer, para la lista de SharePoint. Con cotizacionDe, es la única parte que sabe de
// precios; el servidor solo guarda lo que recibe.
export function detallePlan(plan: PlanElegido | null, idioma: Lang): Record<string, string> {
  const t = TEXTOS_PLAN[idioma];
  if (!plan) return { plan: t.sinPlan };
  const anual = plan.period === "anual";
  const periodo = anual ? t.anual : t.mensual;
  if (isVolume(plan.users)) return { plan: periodo, usuarios: t.masDe, total: t.volumen };
  const q = quote(plan.users, plan.period);
  return { plan: periodo, usuarios: String(plan.users), total: t.total(formatUsd(q.total), anual) };
}

// El mismo plan en datos, para el back office: ahí se filtra, se suma y se muestra en el idioma de quien lo lee. Sin
// plan no se envía nada.
export function cotizacionDe(plan: PlanElegido | null) {
  if (!plan) return undefined;
  const volumen = isVolume(plan.users);
  return {
    periodo: plan.period,
    volumen,
    usuarios: volumen ? null : plan.users,
    totalUsd: volumen ? null : quote(plan.users, plan.period).total,
  };
}

// Envía la solicitud de demo a /api/lead, que la guarda (src/server/lead.ts) y la avisa por correo al equipo.
export async function submitLead(fields: LeadFields, contexto: LeadContexto, fetchImpl: typeof fetch): Promise<LeadResult> {
  // Un bot llenó el campo trampa: se simula éxito para no darle pistas. El servidor también lo revisa, para los bots
  // que envían directo a /api/lead.
  if (fields.botcheck) return "trampa";
  try {
    const res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        nombre: fields.nombre,
        apellido: fields.apellido,
        correo: fields.correo,
        telefono: fields.telefono,
        veterinaria: fields.veterinaria,
        pais: fields.pais,
        codigoPais: countryCode(fields.pais),
        idioma: contexto.idioma,
        ...detallePlan(contexto.plan, contexto.idioma),
        cotizacion: cotizacionDe(contexto.plan),
        turnstile: fields.captcha,
      }),
    });
    const data = (await res.json()) as { ok?: boolean };
    return res.ok && data.ok === true ? "ok" : "error";
  } catch {
    return "error";
  }
}
