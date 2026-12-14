import wordmarkWhite from "@/assets/brand/wordmark-white.png";
import { nombrePestanaNueva } from "@/lib/avisos";
import { correoInfo, paginaAccesibilidad, paginaSoporte, redesSociales, telefonoWhatsApp, whatsappUrl } from "@/lib/contact";
import { useLang } from "@/lib/i18n";
import { useAnio } from "@/lib/prerender";
import { PAGINAS } from "@/lib/rutas";
import { AvisoCorreo, AvisoPestana } from "./Avisos";
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon, XIcon } from "./Icons";
import LogoW3C from "./LogoW3C";

const redes = [
  { href: redesSociales.linkedin, label: "LinkedIn", Icon: LinkedInIcon },
  { href: redesSociales.facebook, label: "Facebook", Icon: FacebookIcon },
  { href: redesSociales.instagram, label: "Instagram", Icon: InstagramIcon },
  { href: redesSociales.x, label: "X", Icon: XIcon },
];

const textos = {
  es: { terminos: "Términos", privacidad: "Privacidad", soporte: "Soporte", en: "Nildu en", waTexto: "Hola, quiero información sobre Nildu." },
  en: { terminos: "Terms", privacidad: "Privacy", soporte: "Support", en: "Nildu on", waTexto: "Hi, I'd like information about Nildu." },
};
// Cada enlace de texto mide 24 px de alto (WCAG 2.5.8): el relleno vertical de un enlace en línea no mueve nada.
const enlacePie = "py-0.5 hover:text-white";
const enlaceContacto = "-my-0.5 py-0.5 hover:text-white";
// La declaración de accesibilidad, entre Privacidad y Soporte (Soporte va al final). Cada enlace lleva a la página en
// el idioma de la que se ve (/terminos o /terms…), con el nombre en ese idioma.
const accesibilidad = { es: "Accesibilidad", en: "Accessibility" };

const Footer = () => {
  const [lang] = useLang();
  const t = textos[lang];
  const anio = useAnio();
  // WhatsApp va con las redes y, con el número a la vista, junto al correo; los dos abren el mismo chat.
  const whatsapp = whatsappUrl(t.waTexto);
  const enlaces = [...redes, { href: whatsapp, label: "WhatsApp", Icon: WhatsAppIcon }];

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
              <a href={PAGINAS.terminos[lang]} className={enlacePie}>
                {t.terminos}
              </a>
            </li>
            <li>
              <a href={PAGINAS.privacidad[lang]} className={enlacePie}>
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
          </ul>
        </div>
        {/* Las formas de contacto juntas: las redes y, debajo, el correo y el WhatsApp (alineados a la derecha desde md). */}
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
          {/* flex-wrap: en 320 px no caben en una fila y el WhatsApp baja. */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
            <a href={`mailto:${correoInfo}`} className={enlaceContacto}>
              {correoInfo}
              <AvisoCorreo />
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={enlaceContacto}>
              WhatsApp {telefonoWhatsApp}
              <AvisoPestana />
            </a>
          </div>
        </div>
      </div>
      {/* El logo del W3C a la derecha, en la misma fila que el ©. py-4 en vez de py-6: el logo (31 px) es más alto que
          el texto y así la franja mide casi lo mismo que antes. */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <p className="text-xs text-white/60">© {anio} Nildu</p>
          <LogoW3C />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
