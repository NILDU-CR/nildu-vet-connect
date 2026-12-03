// La imagen del hero es el elemento LCP de la landing. La usan dos lados que tienen que coincidir:
// HeroSection (srcset y sizes del <img>) y el plugin hero-preload de Vite, que la precarga desde el HTML
// antes de que cargue el JS. Si los anchos o el sizes no son iguales, el navegador baja la imagen dos veces.

export type HeroLang = "es" | "en";

// Anchos de las versiones en src/assets/screens/hero/. La de 1700 es la original (hero.webp, hero-en.webp).
// Chrome baja la más angosta que cubre el ancho en píxeles físicos (ancho CSS × devicePixelRatio): 1040 es la de
// escritorio a 1x, 1400 la de escritorio al 125 % de Windows (1300 px; antes bajaba la de 1700) y 700 la de los
// celulares de 360 a 375 px a 2x (656 a 686 px; antes, la de 800). En pantallas 2x de escritorio baja la de 1700,
// que es la más grande que hay.
export const HERO_WIDTHS = [700, 800, 1040, 1200, 1400, 1700] as const;
export type HeroWidth = (typeof HERO_WIDTHS)[number];

// Ancho con que se ve: tope de 1040 px; abajo, el ancho de la página menos el padding del contenedor
// (px-6 desde 640 px, px-4 en celular).
export const HERO_SIZES = "(min-width: 1088px) 1040px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

// Bajada del título del hero; la repite la página "Próximamente".
export const HERO_BAJADA: Record<HeroLang, string> = {
  es: "Software veterinario en la nube: de la agenda y el expediente clínico a la factura electrónica ante Hacienda, todo sin papeleo. Vive una conexión real con los dueños y sus mascotas.",
  en: "Cloud veterinary software: from the schedule and medical records to electronic invoicing with Hacienda, all paperless. Build a real connection with owners and their pets.",
};

export const heroFile = (lang: HeroLang, width: HeroWidth) => `hero${lang === "en" ? "-en" : ""}${width === 1700 ? "" : `-${width}`}.webp`;
