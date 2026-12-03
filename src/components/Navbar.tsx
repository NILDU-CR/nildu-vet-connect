import { useEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import wordmark from "@/assets/brand/wordmark.png";
import { paginaSoporte } from "@/lib/contact";
import { useLang } from "@/lib/i18n";
import { logoBarra, primaryButton } from "@/lib/styles";
import { CloseIcon, MenuIcon } from "./Icons";
import LangToggle from "./LangToggle";
import SaltarAlContenido from "./SaltarAlContenido";

const textos = {
  es: {
    nav: "Principal",
    links: [
      { href: "#funciones", label: "Funciones" },
      { href: "#precios", label: "Precios" },
      { href: "#contacto", label: "Contacto" },
      { href: paginaSoporte.es, label: "Soporte" },
    ],
    entrar: "Iniciar sesión",
    demo: "Agenda una demo",
    abrir: "Abrir menú",
    cerrar: "Cerrar menú",
  },
  en: {
    nav: "Main",
    links: [
      { href: "#funciones", label: "Features" },
      { href: "#precios", label: "Pricing" },
      { href: "#contacto", label: "Contact" },
      { href: paginaSoporte.en, label: "Support" },
    ],
    entrar: "Log in",
    demo: "Book a demo",
    abrir: "Open menu",
    cerrar: "Close menu",
  },
};

const entrar = "rounded-md border border-line px-4 py-2 text-sm font-medium text-navy hover:border-navy";

// data-barra-fija: la barra queda fija arriba al desplazarse; src/index.css le da al html el scroll-padding para que no
// tape lo que recibe el foco.
const Navbar = () => {
  const [open, setOpen] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const [lang] = useLang();
  const t = textos[lang];

  // Con el menú abierto, Escape lo cierra y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      boton.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // El menú abierto agranda la barra fija y taparía lo que sigue: si el foco sale de la barra (Tab desde el último
  // enlace, o un clic en la página), el menú se cierra. Si el foco sale de la ventana (relatedTarget null), queda abierto.
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (open && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  return (
    <header data-barra-fija="" onBlur={onBlur} className="sticky top-0 z-40 border-b border-line bg-white">
      <SaltarAlContenido />
      <nav aria-label={t.nav} className="mx-auto flex h-16 max-w-page items-center justify-between px-4 sm:px-6">
        <a href="#inicio" className="shrink-0">
          <img src={wordmark} alt="Nildu" width={241} height={84} className={logoBarra} />
        </a>
        {/* py-0.5: cada enlace mide 24 px de alto (WCAG 2.5.8) sin mover el texto, que queda centrado en la barra. */}
        <div className="hidden items-center gap-8 lg:flex">
          {t.links.map((l) => (
            <a key={l.href} href={l.href} className="py-0.5 text-sm text-ink hover:text-navy">
              {l.label}
            </a>
          ))}
          <LangToggle />
          <a href="https://nildu.app" className={entrar}>
            {t.entrar}
          </a>
          <a href="#contacto" className={`${primaryButton} px-4! py-2! text-sm`}>
            {t.demo}
          </a>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <LangToggle />
          <a href="https://nildu.app" className={entrar}>
            {t.entrar}
          </a>
          <button
            ref={boton}
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? t.cerrar : t.abrir}
            className="rounded-md p-2 text-navy"
          >
            {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {/* El menú siempre está en la página (oculto con hidden mientras está cerrado), para que aria-controls del botón
          apunte a algo. Tocar un enlace lo cierra. Como la barra es fija, el menú abierto no puede pasar del alto de la
          ventana menos la barra (h-16): si no cabe (pantalla baja o zoom al 400 %, 320 × 256 px; WCAG 1.4.10 y 2.4.11)
          se desplaza por dentro. Por eso el anillo de foco de los enlaces va por dentro: el desplazamiento lo recortaría. */}
      <div id="menu-movil" hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line lg:hidden">
        {t.links.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block px-4 py-3 text-ink hover:bg-mist focus-visible:-outline-offset-2">
            {l.label}
          </a>
        ))}
        <div className="px-4 py-3">
          <a href="#contacto" onClick={() => setOpen(false)} className={`${primaryButton} w-full text-center`}>
            {t.demo}
          </a>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
