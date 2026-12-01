import type { Lang } from "./i18n";

// Las páginas que tienen una ruta por idioma. La ruta ya dice el idioma: un enlace a /support o /accessibility abre en
// inglés aunque no lleve ?lang=en, y /soporte o /accesibilidad en español. Las rutas viejas de soporte (/ayuda, /help)
// solo redirigen en Vercel, pero aquí también dicen su idioma para el servidor local.
export const rutasPorIdioma = {
  soporte: { es: "/soporte", en: "/support" },
  accesibilidad: { es: "/accesibilidad", en: "/accessibility" },
} as const satisfies Record<string, Record<Lang, string>>;

const rutasViejas: Record<string, Lang> = { "/ayuda": "es", "/help": "en" };

const sinBarraFinal = (ruta: string) => (ruta.length > 1 ? ruta.replace(/\/$/, "") : ruta);

/** El idioma que dice la ruta, o null si la ruta sirve a los dos idiomas (como la página de inicio). */
export function idiomaDeRuta(ruta: string): Lang | null {
  const r = sinBarraFinal(ruta);
  for (const pareja of Object.values(rutasPorIdioma)) {
    if (pareja.es === r) return "es";
    if (pareja.en === r) return "en";
  }
  return rutasViejas[r] ?? null;
}

/** La misma página en el otro idioma: /support pasa a /soporte al elegir español. null si la ruta no tiene pareja. */
export function rutaEnIdioma(ruta: string, lang: Lang): string | null {
  const r = sinBarraFinal(ruta);
  for (const pareja of Object.values(rutasPorIdioma)) {
    if (pareja.es === r || pareja.en === r) return pareja[lang];
  }
  if (r in rutasViejas) return rutasPorIdioma.soporte[lang];
  return null;
}
