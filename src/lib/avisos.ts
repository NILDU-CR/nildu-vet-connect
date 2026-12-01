import type { Lang } from "./i18n";

// Avisos solo para lectores de pantalla, dentro de los enlaces que salen de la página: qué abre el enlace. Van después
// del texto visible, así el nombre del enlace empieza con lo que se ve (WCAG 2.5.3). Los usan los componentes de
// src/components/Avisos.tsx y los nombres (aria-label) de los enlaces que son solo un ícono.
export const avisoCorreo: Record<Lang, string> = { es: "(abre tu programa de correo)", en: "(opens your email app)" };
export const avisoPestana: Record<Lang, string> = { es: "(se abre en una pestaña nueva)", en: "(opens in a new tab)" };

/** El nombre de un enlace que es solo un ícono y abre una pestaña nueva: "Nildu en X (se abre en una pestaña nueva)". */
export const nombrePestanaNueva = (nombre: string, lang: Lang) => `${nombre} ${avisoPestana[lang]}`;
