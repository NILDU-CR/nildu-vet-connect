import wordmarkWhite from "@/assets/brand/wordmark-white.png";
import { paginaSoporte, whatsappUrl } from "@/lib/contact";
import { useLang } from "@/lib/i18n";
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon, XIcon } from "./Icons";

const redes = [
  { href: "https://www.linkedin.com/company/nildu/", label: "LinkedIn", Icon: LinkedInIcon },
  { href: "https://www.facebook.com/nildu", label: "Facebook", Icon: FacebookIcon },
  { href: "https://www.instagram.com/nilduvet", label: "Instagram", Icon: InstagramIcon },
  { href: "https://x.com/nilduvet", label: "X", Icon: XIcon },
];

const textos = {
  es: { nav: "Enlaces del pie", terminos: "Términos", privacidad: "Privacidad", soporte: "Soporte", en: "Nildu en", waTexto: "Hola, quiero información sobre Nildu." },
  en: { nav: "Footer links", terminos: "Terms", privacidad: "Privacy", soporte: "Support", en: "Nildu on", waTexto: "Hi, I'd like information about Nildu." },
};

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
          {/* Lo legal junto y soporte al lado de Privacidad, en el mismo orden que el pie del portal. */}
          <nav aria-label={t.nav} className="mt-4 flex gap-5 text-sm text-white/80">
            <a href="/terminos" className="hover:text-white">
              {t.terminos}
            </a>
            <a href="/privacidad" className="hover:text-white">
              {t.privacidad}
            </a>
            <a href={paginaSoporte[lang]} className="hover:text-white">
              {t.soporte}
            </a>
          </nav>
        </div>
        {/* Las formas de contacto juntas: las redes y, debajo, el correo (alineado a la derecha desde md). */}
        <div className="flex flex-col gap-4 md:items-end">
          <ul className="flex gap-5 text-white/80">
            {enlaces.map(({ href, label, Icon }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${t.en} ${label}`} title={label} className="block hover:text-white">
                  <Icon className="h-5 w-5" />
                </a>
              </li>
            ))}
          </ul>
          <a href="mailto:info@nildu.com" className="text-sm text-white/80 hover:text-white">
            info@nildu.com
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
