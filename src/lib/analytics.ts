import type { Lang } from "./i18n";
import type { LeadContexto } from "./lead.ts";
import { isVolume, quote } from "./pricing.ts";
import type { Vista } from "./rutas.ts";

// Google Analytics 4: propiedad "Nildu landing", flujo web de https://www.nildu.com. El ID de medición es público: va
// en el JS de cualquier sitio que mide con GA4.
export const GA_ID = "G-09E8Q9LN72";
export const GTAG_URL = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

// Solo se mide el sitio publicado, y desde el lanzamiento. En *.vercel.app, en las vistas previas y en localhost no se
// carga nada: revisar la landing antes del lanzamiento o probarla en local no ensucia los datos. Mientras nildu.com
// muestra "Próximamente" (VITE_COMING_SOON=1, que decide main.tsx) tampoco: Google Analytics empieza con la landing.
const DOMINIOS = ["nildu.com", "www.nildu.com"];
export const mideEn = (hostname: string) => DOMINIOS.includes(hostname);

type Gtag = (...args: unknown[]) => void;
// Lo que se usa de window; las pruebas pasan uno falso.
export type Ventana = {
  location: { hostname: string };
  document: Pick<Document, "createElement" | "head">;
  dataLayer?: unknown[];
  gtag?: Gtag;
};

/**
 * Carga Google Analytics (gtag.js) en nildu.com y www.nildu.com, si la vista es una página de la landing; con
 * "Próximamente" o en cualquier otro dominio no hace nada. Devuelve si lo cargó. App.tsx lo llama cuando la página ya
 * puso su título, para que la primera vista llegue con ese título.
 */
export function iniciarAnalitica(vista: Vista, w: Ventana = window): boolean {
  if (vista === "proximamente" || w.gtag || !mideEn(w.location.hostname)) return false;
  // Lo mismo que el fragmento de Google, pero desde el JS del sitio: el CSP (vercel.json) no permite scripts en línea.
  const dataLayer = (w.dataLayer ??= []);
  const gtag: Gtag = function () {
    // gtag.js solo reconoce el objeto arguments, no un arreglo con los mismos datos.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  w.gtag = gtag;
  gtag("js", new Date());
  // Las vistas de página las manda gtag.js: la primera con este config y, cuando la URL cambia sin recargar (el cambio
  // de idioma, de / a /en o de /soporte a /support, y Atrás después de cambiarlo), la medición mejorada de la
  // propiedad. El resto de las páginas se abre recargando. Mandarlas también desde aquí las contaría dos veces.
  gtag("config", GA_ID);
  const script = w.document.createElement("script");
  script.async = true;
  script.src = GTAG_URL;
  w.document.head.appendChild(script);
  return true;
}

// Los parámetros de generate_lead, el evento recomendado de GA4 para un formulario de contacto.
export type EventoLead = {
  lead_source: "demo_form";
  form_language: Lang;
  plan_period?: "monthly" | "annual";
  plan_users?: number;
  currency?: "USD";
  value?: number;
};

/**
 * Los datos de generate_lead: solo el contexto de la solicitud, nunca lo que la persona escribió (nombre, correo,
 * teléfono, veterinaria). Si armó un plan en Precios, value es su total en dólares, IVA incluido, del periodo elegido;
 * con más de 10 usuarios (precio por volumen) no hay monto y plan_users llega como 11.
 */
export function eventoLead({ idioma, plan }: LeadContexto): EventoLead {
  const evento: EventoLead = { lead_source: "demo_form", form_language: idioma };
  if (!plan) return evento;
  evento.plan_period = plan.period === "anual" ? "annual" : "monthly";
  evento.plan_users = plan.users;
  if (!isVolume(plan.users)) {
    evento.currency = "USD";
    evento.value = quote(plan.users, plan.period).total;
  }
  return evento;
}

/** Cuenta una solicitud de demo que /api/lead ya guardó. Fuera de nildu.com, o si GA no cargó, no hace nada. */
export function medirLead(contexto: LeadContexto, w: Ventana = window): void {
  if (!mideEn(w.location.hostname)) return;
  w.gtag?.("event", "generate_lead", eventoLead(contexto));
}
