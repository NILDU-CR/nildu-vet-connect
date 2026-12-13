import wordmark from "@/assets/brand/wordmark.png";
import { AvisoCorreo, AvisoPestana } from "@/components/Avisos";
import Countdown from "@/components/Countdown";
import HeroTitle from "@/components/HeroTitle";
import { WhatsAppIcon } from "@/components/Icons";
import { correoInfo, telefonoWhatsApp, whatsappUrl } from "@/lib/contact";
import { HERO_BAJADA } from "@/lib/hero";
import { useLang } from "@/lib/i18n";
import { primaryButton } from "@/lib/styles";

const textos = {
  es: {
    titulo: "Próximamente",
    nota: "Estamos preparando el lanzamiento. Escríbenos y te contamos cómo Nildu puede ayudar a tu veterinaria.",
    escribir: `Escríbenos a ${correoInfo}`,
    waTexto: "Hola, quiero información sobre Nildu.",
  },
  en: {
    titulo: "Coming soon",
    nota: "We're getting ready to launch. Write to us and we'll tell you how Nildu can help your vet clinic.",
    escribir: `Email ${correoInfo}`,
    waTexto: "Hi, I'd like information about Nildu.",
  },
};

// Lo que muestra nildu.com antes del lanzamiento (VITE_COMING_SOON=1; ver App.tsx). Una sola pantalla, sin menú ni
// pie: el logo, "Próximamente" en grande con los colores del logo en movimiento, el título y la bajada de la landing
// y los botones de contacto: el correo y, debajo, el WhatsApp. Con "reducir movimiento" activado en el sistema, nada
// se mueve.
// El idioma lo dice la ruta: / en español y /en en inglés (las demás rutas también muestran "Próximamente", cada una en
// su idioma, pero no se indexan).
// En celular todo cabe en una pantalla de 375×667 sin desplazarse: espacios más cortos y letra un poco menor que en
// computadora. min-h-dvh mide el alto visible, sin la parte que tapan las barras del navegador del celular.
// "Próximamente" mide unas 7.2 veces su tamaño de letra: con 12.4vw siempre cabe en el ancho del celular (menos los
// 16 px de margen a cada lado), de 320 a 639 px; desde 640 px toma los tamaños fijos.
const ComingSoon = () => {
  const [lang] = useLang();
  const t = textos[lang];

  // El título de la pestaña ("Nildu, software veterinario · Próximamente") lo pone App.tsx, desde src/lib/seo.ts.
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-linear-to-b/srgb from-white to-mist px-4 py-6 text-center sm:px-6 sm:py-14">
      <img src={wordmark} alt="Nildu" width={241} height={84} className="h-9 w-auto sm:h-12" />

      <h1 className="titulo-proximamente mt-6 pb-2 text-[clamp(2.25rem,12.4vw,4.5rem)] font-semibold leading-tight tracking-tight sm:mt-10 sm:text-7xl sm:leading-none lg:text-8xl">
        {t.titulo}
      </h1>
      {/* Los tres puntos del logo (celeste, violeta y anaranjado) saltan uno tras otro, como algo que está por llegar;
          sus colores, la animación y el degradado del título están en src/index.css. Son cajas vacías: no tienen nada
          que leer y no hace falta aria-hidden. */}
      <div className="puntos-proximamente mt-3 flex gap-2.5 sm:mt-4">
        <span className="h-3 w-3 rounded-full" />
        <span className="h-3 w-3 rounded-full" />
        <span className="h-3 w-3 rounded-full" />
      </div>

      <h2 className="mt-8 max-w-3xl text-balance text-[1.75rem] font-semibold leading-tight tracking-tight sm:mt-10 sm:text-5xl sm:leading-none">
        <HeroTitle />
      </h2>
      <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-ink sm:mt-6 sm:text-lg sm:leading-7">{HERO_BAJADA[lang]}</p>

      <Countdown className="mt-8 sm:mt-10" />

      <p className="mt-6 max-w-xl text-pretty text-sm leading-relaxed text-ink sm:mt-10 sm:text-base sm:leading-6">{t.nota}</p>
      {/* En celular los botones ocupan el ancho, hasta 24 rem: más fáciles de tocar. Los dos miden lo mismo: los
          11 px de relleno del WhatsApp más su borde son los 12 px del correo. */}
      <div className="mt-4 grid w-full max-w-sm gap-3 sm:mt-6 sm:w-auto">
        <a href={`mailto:${correoInfo}`} className={primaryButton}>
          {t.escribir}
          <AvisoCorreo />
        </a>
        <a
          href={whatsappUrl(t.waTexto)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md border border-line bg-white px-5 py-[11px] font-semibold text-navy hover:border-navy"
        >
          <WhatsAppIcon className="h-5 w-5 text-[#25D366]" />
          WhatsApp {telefonoWhatsApp}
          <AvisoPestana />
        </a>
      </div>
    </main>
  );
};

export default ComingSoon;
