import type { Lang } from "./i18n";
import { correoInfo, correoSoporte, redesSociales, telefonoWhatsApp } from "./contact.ts";
import { PLAN, formatUsd } from "./pricing.ts";
import { PAGINAS } from "./rutas.ts";
import type { PaginaId, Vista } from "./rutas.ts";

// Lo que ven los buscadores y las redes de cada página: título, descripción, URL canónica, hreflang, Open Graph y datos
// estructurados (JSON-LD). El build lo escribe en el <head> del HTML de cada ruta (vite-plugins/prerender.ts); en el
// navegador, App.tsx pone el mismo título y la misma descripción al cambiar de idioma.
// Reglas: el título en unos 60 caracteres (el de inicio llega a 66 y, si Google lo corta, se pierde solo "· Nildu"),
// la descripción en unos 155; español de Costa Rica (tú), sin relleno de palabras clave y sin nada que no podamos
// respaldar: nada de "el mejor", "n.º 1", cantidad de clientes, prueba gratis, calificaciones ni reseñas.

export const SITIO = "https://www.nildu.com";

type Metadatos = { titulo: string; descripcion: string };

const precio = `US${formatUsd(PLAN.monthly)}`;

export const METADATOS: Record<Vista, Record<Lang, Metadatos>> = {
  inicio: {
    es: {
      titulo: "Software veterinario con factura electrónica en Costa Rica · Nildu",
      descripcion: `Expediente clínico con vacunas, agenda de citas, inventario y factura electrónica ante Hacienda, en la nube. ${precio} al mes con IVA y ${PLAN.includedUsers} usuarios incluidos.`,
    },
    en: {
      titulo: "Cloud Veterinary Practice Management Software · Nildu",
      descripcion: `Medical records with vaccines, appointment scheduling, inventory and Costa Rica electronic invoicing, in the cloud. ${precio}/month with VAT and ${PLAN.includedUsers} users.`,
    },
  },
  proximamente: {
    es: {
      titulo: "Nildu, software veterinario · Próximamente",
      descripcion: "Nildu reúne el expediente clínico, la agenda, el inventario y la factura electrónica ante Hacienda de tu veterinaria en un sistema en la nube. Próximamente.",
    },
    en: {
      titulo: "Nildu, veterinary software · Coming soon",
      descripcion: "Nildu brings your vet clinic's medical records, schedule, inventory and Costa Rica electronic invoicing together in one cloud system. Coming soon.",
    },
  },
  terminos: {
    es: {
      titulo: "Términos y condiciones del servicio · Nildu",
      descripcion: "Las condiciones para usar Nildu: el servicio, la suscripción y los pagos, los datos de tu veterinaria, la factura electrónica, el soporte y la cancelación.",
    },
    en: {
      titulo: "Terms and Conditions of Service · Nildu",
      descripcion: "The conditions for using Nildu: the service, subscription and payments, your clinic's data, electronic invoicing, support and cancellation.",
    },
  },
  privacidad: {
    es: {
      titulo: "Política de privacidad · Nildu",
      descripcion: "Qué datos personales trata Nildu en www.nildu.com y en nildu.app, para qué los usa, cómo los resguarda, cuánto tiempo los guarda y cómo pedir que los elimine.",
    },
    en: {
      titulo: "Privacy Policy · Nildu",
      descripcion: "What personal data Nildu processes on www.nildu.com and nildu.app, what it is used for, how it is safeguarded, how long it is kept and how to have it deleted.",
    },
  },
  soporte: {
    es: {
      titulo: "Soporte · Nildu",
      descripcion: "¿Tienes una duda o algo no funciona como esperabas? Escribe al equipo de Nildu por WhatsApp o por correo, o ingresa a tu veterinaria en nildu.app.",
    },
    en: {
      titulo: "Support · Nildu",
      descripcion: "Have a question or is something not working as expected? Write to the Nildu team on WhatsApp or by email, or log in to your clinic at nildu.app.",
    },
  },
  accesibilidad: {
    es: {
      titulo: "Declaración de accesibilidad · Nildu",
      descripcion: "Cómo cuidamos la accesibilidad de www.nildu.com, cómo cumple las WCAG 2.2 nivel AA, cómo lo comprobamos y cómo avisarnos si encuentras una barrera.",
    },
    en: {
      titulo: "Accessibility statement · Nildu",
      descripcion: "How we look after the accessibility of www.nildu.com, how it meets WCAG 2.2 level AA, how we check it and how to tell us if you find a barrier.",
    },
  },
};

// La imagen para redes (public/og.png, 1200×630; la genera scripts/hero-screens.py).
const imagenRedes = {
  url: `${SITIO}/og.png`,
  alt: {
    es: "Nildu con la agenda del mes, el panel de control y la ficha de un paciente con su curva de peso y sus archivos",
    en: "Nildu with the monthly schedule, the dashboard and a patient's record with its weight curve and files",
  },
};

/** La URL absoluta de una ruta del sitio: https://www.nildu.com/soporte. */
export const urlAbsoluta = (ruta: string) => `${SITIO}${ruta}`;

/** Las versiones de una página por idioma (hreflang): cada página tiene una URL en cada idioma; x-default es la de español. */
export function alternas(pagina: PaginaId): { hreflang: string; href: string }[] {
  const urls = PAGINAS[pagina];
  return [
    { hreflang: "es", href: urlAbsoluta(urls.es) },
    { hreflang: "en", href: urlAbsoluta(urls.en) },
    { hreflang: "x-default", href: urlAbsoluta(urls.es) },
  ];
}

// --- Datos estructurados (schema.org, JSON-LD) ---
// Solo lo que la página muestra o el sitio ya publica. Sin aggregateRating ni review: no tenemos reseñas que lo
// respalden. Por eso Google no le da a SoftwareApplication un resultado enriquecido (lo exige), y Search Console puede
// marcarlo como "no válido" por esa razón; aun así le dice a los buscadores qué es Nildu, cuánto cuesta y quién lo hace.

const ID_ORGANIZACION = `${SITIO}/#organizacion`;
const ID_SITIO = `${SITIO}/#sitio`;
const ID_SOFTWARE = `${SITIO}/#software`;

const organizacion = (lang: Lang) => ({
  "@type": "Organization",
  "@id": ID_ORGANIZACION,
  name: "Nildu",
  url: `${SITIO}/`,
  description:
    lang === "es"
      ? "Nildu hace software en la nube para veterinarias: expediente clínico, agenda, inventario, facturación electrónica, tareas y reportes en un solo sistema."
      : "Nildu makes cloud software for veterinary clinics: medical records, scheduling, inventory, electronic invoicing, tasks and reports in one system.",
  // El isotipo (256×256, fondo blanco): Google pide al menos 112×112 y que se vea bien sobre blanco.
  logo: { "@type": "ImageObject", url: `${SITIO}/apple-touch-icon.png`, width: 256, height: 256 },
  email: correoInfo,
  sameAs: Object.values(redesSociales),
  contactPoint: [
    { "@type": "ContactPoint", contactType: "sales", email: correoInfo, telephone: telefonoWhatsApp, availableLanguage: ["es", "en"] },
    { "@type": "ContactPoint", contactType: "customer support", email: correoSoporte.es, telephone: telefonoWhatsApp, availableLanguage: "es" },
    { "@type": "ContactPoint", contactType: "customer support", email: correoSoporte.en, availableLanguage: "en" },
  ],
});

const sitioWeb = () => ({
  "@type": "WebSite",
  "@id": ID_SITIO,
  name: "Nildu",
  url: `${SITIO}/`,
  inLanguage: ["es", "en"],
  publisher: { "@id": ID_ORGANIZACION },
});

// Lo de Hacienda (versión 4.4, CABYS, SINPE Móvil, colones o dólares con el tipo de cambio del BCCR) es lo mismo que
// dice el módulo de Facturación (src/components/ModulesSection.tsx): si cambia ahí, cambia aquí.
const funciones: Record<Lang, string[]> = {
  es: [
    "Agenda de citas por profesional y consultorio",
    "Expediente clínico con vacunas, desparasitaciones, medicamentos y curva de peso",
    "Factura y tiquete electrónico ante Hacienda (Costa Rica), versión 4.4",
    "Código CABYS en cada producto y servicio",
    "Registro de pagos por SINPE Móvil",
    "Facturación en colones o en dólares con el tipo de cambio del Banco Central (BCCR)",
    "Inventario por sucursal y bodega, con lotes y vencimientos",
    "Tablero de tareas del equipo",
    "Reportes en Excel",
  ],
  en: [
    "Appointment schedule by provider and exam room",
    "Medical records with vaccines, deworming, medications and weight curve",
    "Electronic invoices and receipts with Hacienda (Costa Rica), version 4.4",
    "CABYS code on every product and service",
    "SINPE Móvil payment recording",
    "Invoicing in colones or US dollars at the Central Bank of Costa Rica (BCCR) exchange rate",
    "Inventory by branch and warehouse, with lots and expiry dates",
    "Team task board",
    "Excel reports",
  ],
};

// Los precios salen de src/lib/pricing.ts, los mismos de la sección de precios: IVA incluido, con los usuarios del plan.
const oferta = (lang: Lang, anual: boolean) => {
  const precioPlan = anual ? PLAN.annual : PLAN.monthly;
  const adicional = formatUsd(anual ? PLAN.extraUserAnnual : PLAN.extraUserMonthly);
  const textos = {
    es: { nombre: `Plan Nildu ${anual ? "anual" : "mensual"}`, detalle: `Incluye ${PLAN.includedUsers} usuarios; cada usuario adicional, US${adicional} ${anual ? "al año" : "al mes"}. IVA incluido.` },
    en: { nombre: `Nildu plan, ${anual ? "annual" : "monthly"}`, detalle: `Includes ${PLAN.includedUsers} users; each additional user, US${adicional} per ${anual ? "year" : "month"}. VAT included.` },
  }[lang];
  return {
    "@type": "Offer",
    name: textos.nombre,
    description: textos.detalle,
    price: String(precioPlan),
    priceCurrency: "USD",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: precioPlan,
      priceCurrency: "USD",
      unitCode: anual ? "ANN" : "MON",
      valueAddedTaxIncluded: true,
    },
    url: `${urlAbsoluta(PAGINAS.inicio[lang])}#precios`,
    seller: { "@id": ID_ORGANIZACION },
  };
};

const software = (lang: Lang) => ({
  "@type": "SoftwareApplication",
  "@id": ID_SOFTWARE,
  name: "Nildu",
  // La página de inicio en el idioma de estos datos: / o /en.
  url: urlAbsoluta(PAGINAS.inicio[lang]),
  description: METADATOS.inicio[lang].descripcion,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: lang === "es" ? "Software de gestión para veterinarias" : "Veterinary practice management software",
  operatingSystem: "Web",
  inLanguage: ["es", "en"],
  featureList: funciones[lang],
  screenshot: imagenRedes.url,
  publisher: { "@id": ID_ORGANIZACION },
  offers: [oferta(lang, false), oferta(lang, true)],
});

/**
 * Los datos estructurados de una página, o null si no lleva. La página de inicio lleva la organización y el sitio y,
 * con la landing publicada, el software con sus precios; "Próximamente" no muestra precios, así que no los declara.
 */
export function datosEstructurados(vista: Vista, lang: Lang): object | null {
  if (vista === "inicio") return { "@context": "https://schema.org", "@graph": [organizacion(lang), sitioWeb(), software(lang)] };
  if (vista === "proximamente") return { "@context": "https://schema.org", "@graph": [organizacion(lang), sitioWeb()] };
  return null;
}

// --- El <head> de cada página ---

const atributo = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Dentro de <script> el JSON no puede llevar "</script>" ni "<!--": se escapa el "<" (sigue siendo el mismo JSON).
const jsonEnScript = (datos: object) => JSON.stringify(datos).replace(/</g, "\\u003c");

export type OpcionesCabecera = {
  /** Lo que muestra la ruta: su página o "proximamente". */
  vista: Vista;
  /** La página de la ruta (con "Próximamente", la que mostrará después del lanzamiento). */
  pagina: PaginaId;
  lang: Lang;
  /** La ruta que sirve este HTML, por ejemplo /soporte. */
  ruta: string;
};

/**
 * Las etiquetas del <head> de una ruta. Con "Próximamente", solo la página de inicio en español (/) se puede indexar:
 * las demás rutas, /en incluida, muestran lo mismo (noindex) y no van en el sitemap. Con la landing publicada, cada
 * ruta es su propia URL canónica y declara su versión en el otro idioma (hreflang).
 */
export function cabecera({ vista, pagina, lang, ruta }: OpcionesCabecera): string {
  const { titulo, descripcion } = METADATOS[vista][lang];
  const indexable = vista !== "proximamente" || ruta === "/";
  const url = urlAbsoluta(ruta);
  const pares = vista === "proximamente" ? [] : alternas(pagina);
  const datos = indexable ? datosEstructurados(vista, lang) : null;
  const etiquetas = [
    `<title>${atributo(titulo)}</title>`,
    `<meta name="description" content="${atributo(descripcion)}" />`,
    indexable ? `<link rel="canonical" href="${url}" />` : `<meta name="robots" content="noindex" />`,
    ...pares.map((p) => `<link rel="alternate" hreflang="${p.hreflang}" href="${p.href}" />`),
    `<meta property="og:site_name" content="Nildu" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${atributo(titulo)}" />`,
    `<meta property="og:description" content="${atributo(descripcion)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${lang === "es" ? "es_CR" : "en_US"}" />`,
    ...(pares.length ? [`<meta property="og:locale:alternate" content="${lang === "es" ? "en_US" : "es_CR"}" />`] : []),
    `<meta property="og:image" content="${imagenRedes.url}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${atributo(imagenRedes.alt[lang])}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@${redesSociales.x.split("/").pop()}" />`,
    ...(datos ? [`<script type="application/ld+json">${jsonEnScript(datos)}</script>`] : []),
  ];
  return etiquetas.join("\n    ");
}

// --- Sitemap ---

/**
 * sitemap.xml con las URL que se pueden indexar: con "Próximamente", solo la de inicio en español; con la landing
 * publicada, todas las de PAGINAS, cada una con sus versiones por idioma.
 */
export function sitemap(proximamente: boolean): string {
  const entradas = proximamente
    ? [{ loc: urlAbsoluta("/"), pares: [] as { hreflang: string; href: string }[] }]
    : (Object.keys(PAGINAS) as PaginaId[]).flatMap((pagina) => {
        const pares = alternas(pagina);
        return [PAGINAS[pagina].es, PAGINAS[pagina].en].map((r) => ({ loc: urlAbsoluta(r), pares }));
      });
  const urls = entradas.map(({ loc, pares }) =>
    [`  <url>`, `    <loc>${loc}</loc>`, ...pares.map((p) => `    <xhtml:link rel="alternate" hreflang="${p.hreflang}" href="${p.href}" />`), `  </url>`].join("\n"),
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
    ...urls,
    `</urlset>`,
    ``,
  ].join("\n");
}

// --- En el navegador ---

/** El título y la descripción de la página en el idioma elegido (App.tsx, al cargar y al cambiar de idioma). */
export function aplicarMetadatos(vista: Vista, lang: Lang) {
  const { titulo, descripcion } = METADATOS[vista][lang];
  document.title = titulo;
  document.querySelector('meta[name="description"]')?.setAttribute("content", descripcion);
}
