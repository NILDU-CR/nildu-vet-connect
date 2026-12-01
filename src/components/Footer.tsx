import wordmarkWhite from "@/assets/brand/wordmark-white.png";
import { nombrePestanaNueva } from "@/lib/avisos";
import { correoInfo, paginaAccesibilidad, paginaSoporte, whatsappUrl } from "@/lib/contact";
import { useLang } from "@/lib/i18n";
import { AvisoCorreo } from "./Avisos";
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon, XIcon } from "./Icons";

const redes = [
  { href: "https://www.linkedin.com/company/nildu/", label: "LinkedIn", Icon: LinkedInIcon },
  { href: "https://www.facebook.com/nildu", label: "Facebook", Icon: FacebookIcon },
  { href: "https://www.instagram.com/nilduvet", label: "Instagram", Icon: InstagramIcon },
  { href: "https://x.com/nilduvet", label: "X", Icon: XIcon },
];

const textos = {
  es: { terminos: "Términos", privacidad: "Privacidad", soporte: "Soporte", en: "Nildu en", waTexto: "Hola, quiero información sobre Nildu." },
  en: { terminos: "Terms", privacidad: "Privacy", soporte: "Support", en: "Nildu on", waTexto: "Hi, I'd like information about Nildu." },
};
// Cada enlace de texto mide 24 px de alto (WCAG 2.5.8): el relleno vertical de un enlace en línea no mueve nada.
const enlacePie = "py-0.5 hover:text-white";
// La declaración de accesibilidad, entre Privacidad y Soporte (Soporte va al final): el nombre y la ruta van en el
// idioma de la página.
const accesibilidad = { es: "Accesibilidad", en: "Accessibility" };

const Footer = () => {
  const [lang] = useLang();
  const t = textos[lang];
  // WhatsApp va con las redes y abre el chat con el mismo número del formulario de contacto.
  const enlaces = [...redes, { href: whatsappUrl(t.waTexto), label: "WhatsApp", Icon: WhatsAppIcon }];

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto flex max-w-page flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div>
          {/* Mismo alto que el logo de la barra en pantallas medianas y grandes (40 px). */}
          <img src={wordmarkWhite} alt="Nildu" width={241} height={84} className="h-10 w-auto" />
          {/* Lo legal junto (Términos, Privacidad, Accesibilidad) y Soporte al final. Una lista y no un <nav>: son
              enlaces secundarios, no la navegación principal del sitio (esa es la de la barra). */}
          {/* flex-wrap: con cuatro enlaces la fila ya no cabe en 320 px y la página se desplazaba de lado. */}
          <ul role="list" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
            <li>
              <a href="/terminos" className={enlacePie}>
                {t.terminos}
              </a>
            </li>
            <li>
              <a href="/privacidad" className={enlacePie}>
                {t.privacidad}
              </a>
            </li>
            <li>
              <a href={paginaAccesibilidad[lang]} className={enlacePie}>
                {accesibilidad[lang]}
              </a>
            </li>
            <li>
              <a href={paginaSoporte[lang]} className={enlacePie}>
                {t.soporte}
              </a>
            </li>
            {/* Junto a Accesibilidad irá el logo de conformidad WCAG 2.2 AA del W3C, pero solo cuando el sitio cumpla de
                verdad (auditoría completa y limitaciones corregidas). Hoy es parcialmente conforme: sin logo. */}
          </ul>
        </div>
        {/* Las formas de contacto juntas: las redes y, debajo, el correo (alineado a la derecha desde md). */}
        <div className="flex flex-col gap-4 md:items-end">
          {/* Cada ícono es un enlace de 24×24 px (p-0.5 con -m-0.5: el área crece 2 px por lado sin mover los íconos) y
              su nombre avisa que abre otra pestaña; el title (lo que se ve al pasar el mouse) es el comienzo del nombre. */}
          <ul role="list" className="flex gap-5 text-white/80">
            {enlaces.map(({ href, label, Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={nombrePestanaNueva(`${t.en} ${label}`, lang)}
                  title={`${t.en} ${label}`}
                  className="-m-0.5 block p-0.5 hover:text-white"
                >
                  <Icon className="h-5 w-5" />
                </a>
              </li>
            ))}
          </ul>
          <a href={`mailto:${correoInfo}`} className="-my-0.5 py-0.5 text-sm text-white/80 hover:text-white">
            {correoInfo}
            <AvisoCorreo />
          </a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-page px-4 py-6 text-xs text-white/60 sm:px-6">© {new Date().getFullYear()} Nildu</p>
      </div>
    </footer>
  );
};

export default Footer;
