import type { ReactNode } from "react";
import { AvisoCorreo } from "@/components/Avisos";
import Indice from "@/components/Indice";
import LogoW3C from "@/components/LogoW3C";
import PageShell from "@/components/PageShell";
import { correoAccesibilidad, correoInfo } from "@/lib/contact";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";
import { PAGINAS } from "@/lib/rutas";

// Declaración de accesibilidad de www.nildu.com, con la estructura del generador de declaraciones del W3C
// (https://www.w3.org/WAI/planning/statements/generator/). El estado es "totalmente conforme" con WCAG 2.2 AA desde el
// 2 dic 2026, por decisión del dueño del sitio, tras la auditoría de los 55 criterios A y AA
// (LANDING-WCAG22-AA-AUDIT-2026-12.md). El último incumplimiento, los enlaces diminutos del recuadro de Cloudflare
// Turnstile (WCAG 2.5.8), desapareció al pasar Turnstile a modo Invisible ese mismo día. Las pruebas con lectores de
// pantalla las hace el dueño, pero por decisión suya no se mencionan en "Cómo evaluamos la accesibilidad". Con este
// estado va el logo de conformidad del W3C en el pie (Footer.tsx). Si se encuentra un incumplimiento: volver a
// "Parcialmente conforme", describirlo en "Limitaciones conocidas" y quitar el logo hasta corregirlo. Al corregir o
// encontrar una limitación, cambiarla en los dos idiomas y cambiar ACTUALIZADA. Las dos versiones deben decir lo mismo,
// sección por sección. El portal (nildu.app) no está cubierto por esta declaración.

// Fecha de la última actualización (AAAA-MM-DD). Va arriba, debajo del título, como en los términos y la privacidad, con
// el formato de cada idioma: "30 de noviembre de 2026", "November 30, 2026".
const ACTUALIZADA = "2026-12-14";

const fechaActualizada = (lang: Lang) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-CR" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${ACTUALIZADA}T00:00:00Z`),
  );

const textos = {
  es: {
    titulo: "Declaración de accesibilidad",
    actualizada: "Última actualización:",
    intro:
      "Esta declaración explica cómo cuidamos la accesibilidad de www.nildu.com, en qué medida cumple hoy las pautas internacionales, qué limitaciones conocemos y cómo avisarnos si encuentras una barrera.",
    secciones: {
      compromiso: "Nuestro compromiso",
      norma: "Norma y estado de cumplimiento",
      alcance: "Alcance de esta declaración",
      evaluacion: "Cómo evaluamos la accesibilidad",
      compatibilidad: "Compatibilidad con navegadores y tecnologías de apoyo",
      limitaciones: "Limitaciones conocidas",
      contacto: "Comentarios y contacto",
    },
    compromiso:
      "En Nildu queremos que las veterinarias y su personal, sin importar sus capacidades, puedan conocer y usar Nildu. Por eso trabajamos para que este sitio se pueda usar con el teclado, con un lector de pantalla, con el texto ampliado o con el zoom del navegador, y vamos corrigiendo las barreras que encontramos.",
    wcag: "Pautas de Accesibilidad para el Contenido Web (WCAG)",
    wcagUrl: "https://www.w3.org/WAI/standards-guidelines/wcag/es",
    norma: (wcag: ReactNode) => (
      <>
        Las {wcag} del W3C definen qué debe cumplir un sitio web para que lo puedan usar las personas con discapacidad. Tienen tres
        niveles de conformidad: A, AA y AAA. Nuestro objetivo es cumplir las WCAG 2.2 en el nivel AA.
      </>
    ),
    estado: "Estado de cumplimiento:",
    conformidad: "Totalmente conforme",
    conformidadTexto: (limitaciones: ReactNode) => (
      <>
        Totalmente conforme significa que el contenido del sitio cumple por completo las WCAG 2.2 en el nivel AA, sin excepciones. Lo
        comprobamos revisando los 55 criterios de los niveles A y AA, con pruebas automáticas y manuales. Si aun así encuentras una barrera,
        revisa {limitaciones} y avísanos.
      </>
    ),
    alcance: "Esta declaración cubre el sitio web www.nildu.com:",
    paginas: {
      inicio: "La página de inicio",
      terminos: "Términos y condiciones del servicio",
      privacidad: "Política de privacidad",
      soporte: "Soporte",
      esta: "Esta declaración de accesibilidad",
    },
    portal: (contacto: ReactNode) => (
      <>
        La aplicación de Nildu (el portal en nildu.app) todavía no está incluida en esta declaración. Si encuentras una barrera allí, también
        puedes avisarnos al correo de {contacto}.
      </>
    ),
    evaluacion: "Evaluamos el sitio nosotros mismos, con una combinación de pruebas automáticas y manuales:",
    pruebas: [
      "Revisiones automáticas con axe, Accessibility Insights for Web y Lighthouse.",
      "Pruebas manuales con el teclado: recorremos cada página sin mouse y revisamos que el foco se vea y siga un orden lógico.",
    ],
    evaluacionNota:
      "Las herramientas automáticas detectan solo una parte de los problemas; por eso las combinamos con pruebas manuales. Esta evaluación la hace el equipo de Nildu y no es una certificación externa.",
    actualizacion: "Actualizaremos esta declaración cada vez que hagamos cambios importantes en el sitio.",
    compatibilidad: "Buscamos que el sitio funcione bien con:",
    compatibles: [
      "La última versión de Chrome, Edge, Firefox y Safari, en computadora y en celular.",
      "Los lectores de pantalla NVDA, en Windows, y VoiceOver, en macOS e iOS.",
    ],
    tecnologias:
      "El sitio usa HTML, WAI-ARIA, CSS y JavaScript. Las páginas se pueden leer sin JavaScript, pero el formulario de contacto y las demás partes interactivas lo necesitan. Con navegadores antiguos u otras tecnologías de apoyo, algunas partes podrían no funcionar como esperas.",
    limitaciones: "Hoy no conocemos barreras de accesibilidad en este sitio. Si encuentras una, avísanos y la corregiremos.",
    captcha: (correo: ReactNode) => (
      <>
        El formulario para solicitar una demo usa Cloudflare Turnstile, una verificación automática e invisible de un tercero: no
        muestra imágenes, rompecabezas ni casillas, y no tienes que hacer nada. Si la verificación no logra confirmar tu envío, pide tu
        demo escribiendo a {correo}, el mismo correo que aparece junto al formulario.
      </>
    ),
    contacto:
      "Tus comentarios nos ayudan a mejorar. Si encuentras una barrera de accesibilidad en este sitio o necesitas su contenido en otro formato, escríbenos:",
    correo: "Correo:",
    respuesta:
      "Para ayudarte más rápido, cuéntanos en qué página estabas, qué intentabas hacer y qué navegador o tecnología de apoyo usas.",
  },
  en: {
    titulo: "Accessibility statement",
    actualizada: "Last updated:",
    intro:
      "This statement explains how we approach accessibility on www.nildu.com, how far it currently meets international guidelines, which limitations we know about, and how to tell us if you run into a barrier.",
    secciones: {
      compromiso: "Our commitment",
      norma: "Standard and conformance status",
      alcance: "Scope of this statement",
      evaluacion: "How we evaluate accessibility",
      compatibilidad: "Compatibility with browsers and assistive technology",
      limitaciones: "Known limitations",
      contacto: "Feedback and contact",
    },
    compromiso:
      "At Nildu, we want vet clinics and their staff, whatever their abilities, to be able to learn about and use Nildu. That's why we work to make this site usable with a keyboard, a screen reader, enlarged text or browser zoom, and we keep fixing the barriers we find.",
    wcag: "Web Content Accessibility Guidelines (WCAG)",
    wcagUrl: "https://www.w3.org/WAI/standards-guidelines/wcag/",
    norma: (wcag: ReactNode) => (
      <>
        The W3C's {wcag} define what a website must do so that people with disabilities can use it. They have three levels of conformance: A,
        AA and AAA. Our goal is to meet WCAG 2.2 at level AA.
      </>
    ),
    estado: "Conformance status:",
    conformidad: "Fully conformant",
    conformidadTexto: (limitaciones: ReactNode) => (
      <>
        Fully conformant means that the site's content fully conforms to WCAG 2.2 at level AA, with no exceptions. We checked all 55 level A
        and AA success criteria with automated and manual testing. If you still run into a barrier, see {limitaciones} and let us know.
      </>
    ),
    alcance: "This statement covers the www.nildu.com website:",
    paginas: {
      inicio: "The home page",
      terminos: "Terms and Conditions of Service",
      privacidad: "Privacy Policy",
      soporte: "Support",
      esta: "This accessibility statement",
    },
    portal: (contacto: ReactNode) => (
      <>
        The Nildu app (the portal at nildu.app) is not covered by this statement yet. If you run into a barrier there, you can still let us know
        at the email address under {contacto}.
      </>
    ),
    evaluacion: "We evaluate the site ourselves, combining automated and manual testing:",
    pruebas: [
      "Automated checks with axe, Accessibility Insights for Web and Lighthouse.",
      "Manual keyboard testing: we go through each page without a mouse and check that focus is visible and follows a logical order.",
    ],
    evaluacionNota:
      "Automated tools catch only some issues, so we combine them with manual testing. This evaluation is carried out by the Nildu team and is not an external certification.",
    actualizacion: "We will update this statement whenever we make significant changes to the site.",
    compatibilidad: "We aim for the site to work well with:",
    compatibles: [
      "The latest version of Chrome, Edge, Firefox and Safari, on desktop and mobile.",
      "The NVDA screen reader on Windows, and VoiceOver on macOS and iOS.",
    ],
    tecnologias:
      "The site uses HTML, WAI-ARIA, CSS and JavaScript. The pages can be read without JavaScript, but the contact form and the other interactive parts need it. With older browsers or other assistive technologies, some parts may not work as you expect.",
    limitaciones: "We currently know of no accessibility barriers on this site. If you find one, please let us know and we'll fix it.",
    captcha: (correo: ReactNode) => (
      <>
        The demo request form uses Cloudflare Turnstile, an automatic, invisible check by a third party: it shows no images, puzzles or
        boxes to tick, and you don't have to do anything. If the check can't confirm your request, request your demo by writing to{" "}
        {correo}, the same address shown next to the form.
      </>
    ),
    contacto:
      "Your feedback helps us improve. If you run into an accessibility barrier on this site or need its content in another format, write to us:",
    correo: "Email:",
    respuesta:
      "To help us respond faster, tell us which page you were on, what you were trying to do, and which browser or assistive technology you use.",
  },
};

// py-0.5: cada enlace mide al menos 24 px de alto (WCAG 2.5.8) sin mover el texto.
const enlace = "py-0.5 font-medium text-brand underline underline-offset-2";
const parrafo = "mt-3 leading-relaxed text-ink";

// Sin aria-labelledby: así las secciones no se vuelven regiones (landmarks) y el lector de pantalla no anuncia siete
// regiones más; se recorren por sus títulos.
const Seccion = ({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) => (
  <section id={id} className="mt-12 scroll-mt-6">
    <h2 className="text-xl font-semibold">{titulo}</h2>
    {children}
  </section>
);

// Lista con la raya de color de los documentos legales; role="list" porque sin viñetas Safari deja de anunciarla como
// lista. La raya es contenido generado sin texto alternativo (clase glifo en src/index.css).
const Lista = ({ items }: { items: ReactNode[] }) => (
  <ul role="list" className="mt-3 space-y-2">
    {items.map((item, i) => (
      <li key={i} className="flex gap-3 leading-relaxed text-ink">
        <span data-glifo="—" className="glifo text-brand" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

// La declaración tiene una ruta por idioma (/accesibilidad y /accessibility, src/lib/rutas.ts), como las demás páginas:
// la ruta dice el idioma, y los enlaces a las otras páginas van en ese idioma. Un solo h1 y un h2 por sección. Los
// enlaces que salen de la página dicen, solo para lectores de pantalla, qué abren; ningún aria-label reemplaza el texto
// visible.
const Accesibilidad = () => {
  const [lang] = useLang();
  const t = textos[lang];

  // Títulos numerados en el orden de `secciones`, como en los términos y la privacidad. Dentro del texto (ancla) van sin
  // el número.
  const secciones = Object.entries(t.secciones).map(([id, titulo], i) => ({ id, titulo: `${i + 1}. ${titulo}` }));
  const numerado = (id: keyof typeof t.secciones) => secciones.find((s) => s.id === id)!.titulo;

  const ancla = (id: keyof typeof t.secciones) => (
    <a href={`#${id}`} className={enlace}>
      {t.secciones[id]}
    </a>
  );
  const correo = (direccion: string) => (
    <a href={`mailto:${direccion}`} className={enlace}>
      {direccion}
      <AvisoCorreo />
    </a>
  );
  const pagina = (href: string, texto: string) => (
    <a href={href} className={enlace}>
      {texto}
    </a>
  );

  return (
    <PageShell>
      <article lang={lang} className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-4xl font-semibold tracking-tight">{t.titulo}</h1>
        <p className="mt-3 text-sm text-ink">
          {t.actualizada} <time dateTime={ACTUALIZADA}>{fechaActualizada(lang)}</time>
        </p>
        <p className="mt-6 leading-relaxed text-ink">{t.intro}</p>
        <Indice secciones={secciones} />

        <Seccion id="compromiso" titulo={numerado("compromiso")}>
          <p className={parrafo}>{t.compromiso}</p>
        </Seccion>

        <Seccion id="norma" titulo={numerado("norma")}>
          <p className={parrafo}>{t.norma(pagina(t.wcagUrl, t.wcag))}</p>
          {/* El estado con el logo de conformidad del W3C a la derecha; en pantallas angostas el logo baja a otra línea. */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-mist px-4 py-3">
            <p className="leading-relaxed">
              {t.estado} <strong className="font-semibold">{t.conformidad}</strong>
            </p>
            <LogoW3C />
          </div>
          <p className={parrafo}>{t.conformidadTexto(ancla("limitaciones"))}</p>
        </Seccion>

        <Seccion id="alcance" titulo={numerado("alcance")}>
          <p className={parrafo}>{t.alcance}</p>
          <Lista
            items={[
              pagina(PAGINAS.inicio[lang], t.paginas.inicio),
              pagina(PAGINAS.terminos[lang], t.paginas.terminos),
              pagina(PAGINAS.privacidad[lang], t.paginas.privacidad),
              pagina(PAGINAS.soporte[lang], t.paginas.soporte),
              t.paginas.esta,
            ]}
          />
          <p className={parrafo}>{t.portal(ancla("contacto"))}</p>
        </Seccion>

        <Seccion id="evaluacion" titulo={numerado("evaluacion")}>
          <p className={parrafo}>{t.evaluacion}</p>
          <Lista items={t.pruebas} />
          <p className={parrafo}>{t.evaluacionNota}</p>
          <p className={parrafo}>{t.actualizacion}</p>
        </Seccion>

        <Seccion id="compatibilidad" titulo={numerado("compatibilidad")}>
          <p className={parrafo}>{t.compatibilidad}</p>
          <Lista items={t.compatibles} />
          <p className={parrafo}>{t.tecnologias}</p>
        </Seccion>

        <Seccion id="limitaciones" titulo={numerado("limitaciones")}>
          <p className={parrafo}>{t.limitaciones}</p>
          {/* Turnstile ya no es una limitación (modo Invisible): queda como nota, sin el subtítulo "Contenido de terceros". */}
          <p className={parrafo}>{t.captcha(correo(correoInfo))}</p>
        </Seccion>

        <Seccion id="contacto" titulo={numerado("contacto")}>
          <p className={parrafo}>{t.contacto}</p>
          {/* Solo el correo de accesibilidad (sin WhatsApp, a pedido del dueño del sitio), en el idioma de la página. */}
          <p className="mt-4 rounded-md border border-line bg-mist px-4 py-3 leading-relaxed text-ink">
            {t.correo} {correo(correoAccesibilidad[lang])}
          </p>
          <p className={parrafo}>{t.respuesta}</p>
        </Seccion>
      </article>
    </PageShell>
  );
};

export default Accesibilidad;
