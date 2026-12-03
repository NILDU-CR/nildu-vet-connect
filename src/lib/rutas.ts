import type { Lang } from "./i18n";

// Todas las páginas del sitio y su URL en cada idioma. La URL dice el idioma: /en, /terms o /support abren en inglés, y
// /, /terminos o /soporte en español, aunque la persona haya elegido otro idioma antes. De esta tabla salen las páginas
// que el build prerenderiza (un HTML por ruta, vite-plugins/prerender.ts), el sitemap, la URL canónica y los hreflang
// (src/lib/seo.ts), los enlaces entre páginas y la URL a la que lleva el cambio de idioma (App.tsx).
// Una URL vieja con ?lang= (/?lang=en, /terminos?lang=en) la redirige Vercel a la del idioma (vercel.json), y main.tsx
// hace lo mismo en local.
export const PAGINAS = {
  inicio: { es: "/", en: "/en" },
  terminos: { es: "/terminos", en: "/terms" },
  privacidad: { es: "/privacidad", en: "/privacy" },
  soporte: { es: "/soporte", en: "/support" },
  accesibilidad: { es: "/accesibilidad", en: "/accessibility" },
} as const satisfies Record<string, Record<Lang, string>>;

export type PaginaId = keyof typeof PAGINAS;
// Lo que muestra una ruta: una página o, en nildu.com antes del lanzamiento, "Próximamente" en todas.
export type Vista = PaginaId | "proximamente";

// Rutas viejas de soporte que Vercel redirige a la página (vercel.json) y que aquí se aceptan para el servidor local.
const alias: Record<string, { pagina: PaginaId; lang: Lang }> = {
  "/ayuda": { pagina: "soporte", lang: "es" },
  "/help": { pagina: "soporte", lang: "en" },
};

const sinBarraFinal = (ruta: string) => (ruta.length > 1 ? ruta.replace(/\/$/, "") : ruta);

/** La página de una ruta (con o sin barra final) y el idioma que dice la ruta, o null si la ruta no es de ninguna. */
function buscar(ruta: string): { pagina: PaginaId; lang: Lang } | null {
  const r = sinBarraFinal(ruta);
  for (const [pagina, urls] of Object.entries(PAGINAS) as [PaginaId, Record<Lang, string>][]) {
    if (urls.es === r) return { pagina, lang: "es" };
    if (urls.en === r) return { pagina, lang: "en" };
  }
  return alias[r] ?? null;
}

/** El idioma que dice la ruta, o null si la ruta no es de ninguna página. */
export const idiomaDeRuta = (ruta: string): Lang | null => buscar(ruta)?.lang ?? null;

/** La página de una ruta (con o sin barra final), o null si la ruta no es de ninguna. */
export const paginaDeRuta = (ruta: string): PaginaId | null => buscar(ruta)?.pagina ?? null;

/** La misma página en el otro idioma: /terms pasa a /terminos al elegir español. null si la ruta no es de ninguna página. */
export function rutaEnIdioma(ruta: string, lang: Lang): string | null {
  const pagina = paginaDeRuta(ruta);
  return pagina ? PAGINAS[pagina][lang] : null;
}

/**
 * La URL de la misma página en un idioma: la ruta de ese idioma y sin el ?lang= viejo (la ruta ya dice el idioma); lo
 * demás (otros parámetros, el #ancla) queda igual. Una ruta que no es de ninguna página solo pierde el ?lang=.
 */
export function urlEnIdioma(href: string, lang: Lang): string {
  const url = new URL(href);
  const ruta = rutaEnIdioma(url.pathname, lang);
  if (ruta) url.pathname = ruta;
  url.searchParams.delete("lang");
  return url.href;
}

/** Lo que muestra la ruta: "Próximamente" si toca, si no su página; una ruta desconocida muestra el inicio. */
export function vistaDeRuta(ruta: string, proximamente: boolean): Vista {
  return proximamente ? "proximamente" : (paginaDeRuta(ruta) ?? "inicio");
}

export type RutaPublicada = { ruta: string; pagina: PaginaId; lang: Lang };

/** Las rutas que el sitio publica, una por página e idioma, con el idioma de su HTML (el que dice la ruta). */
export function rutasPublicadas(): RutaPublicada[] {
  return (Object.entries(PAGINAS) as [PaginaId, Record<Lang, string>][]).flatMap(([pagina, urls]) =>
    (["es", "en"] as const).map((lang) => ({ ruta: urls[lang], pagina, lang })),
  );
}
