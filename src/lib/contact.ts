import type { Lang } from "./i18n";

// Canales de contacto de Nildu, compartidos por el menú, el soporte y los términos.
// info@: contacto general y ventas (formulario de demo, términos). Soporte: ayuda a clientes y solicitudes sobre
// datos personales (página de soporte, política de privacidad), con la dirección en el idioma de la página.
export const correoInfo = "info@nildu.com";
export const correoSoporte: Record<Lang, string> = { es: "soporte@nildu.com", en: "support@nildu.com" };
// La página de soporte, que el menú y el pie enlazan con la ruta en el idioma de la página, igual que el correo.
export const paginaSoporte: Record<Lang, string> = { es: "/soporte", en: "/support" };
export const telefonoWhatsApp = "+506 8920 5444";

export const whatsappUrl = (texto: string) => "https://wa.me/50689205444?text=" + encodeURIComponent(texto);
