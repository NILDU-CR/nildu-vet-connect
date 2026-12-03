import type { Lang } from "./i18n";
import { PAGINAS } from "./rutas.ts";

// Canales de contacto de Nildu, compartidos por el menú, el soporte y los términos.
// info@: contacto general y ventas (formulario de demo, términos). Soporte: ayuda a clientes y solicitudes sobre
// datos personales (página de soporte, política de privacidad), con la dirección en el idioma de la página.
export const correoInfo = "info@nildu.com";
export const correoSoporte: Record<Lang, string> = { es: "soporte@nildu.com", en: "support@nildu.com" };
// Accesibilidad: comentarios sobre barreras de accesibilidad (declaración de accesibilidad). La página y su correo van
// en el idioma de la página, como los de soporte; el pie enlaza la página.
export const correoAccesibilidad: Record<Lang, string> = { es: "accesibilidad@nildu.com", en: "accessibility@nildu.com" };
export const paginaAccesibilidad: Record<Lang, string> = PAGINAS.accesibilidad;
// La página de soporte, que el menú y el pie enlazan con la ruta en el idioma de la página, igual que el correo.
export const paginaSoporte: Record<Lang, string> = PAGINAS.soporte;
export const telefonoWhatsApp = "+506 8920 5444";

// Los perfiles de Nildu en redes sociales: los enlaza el pie y los declaran los datos estructurados (sameAs, en
// src/lib/seo.ts). La cuenta de X es también la de twitter:site.
export const redesSociales = {
  linkedin: "https://www.linkedin.com/company/nildu/",
  facebook: "https://www.facebook.com/nildu",
  instagram: "https://www.instagram.com/nilduvet",
  x: "https://x.com/nilduvet",
} as const;

export const whatsappUrl = (texto: string) => "https://wa.me/50689205444?text=" + encodeURIComponent(texto);
