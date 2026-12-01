import { useEffect } from "react";
import type { ReactNode } from "react";
import wordmark from "@/assets/brand/wordmark.png";
import { useLang } from "@/lib/i18n";
import { logoBarra } from "@/lib/styles";
import Footer from "./Footer";
import LangToggle from "./LangToggle";
import SaltarAlContenido from "./SaltarAlContenido";

type PageShellProps = { title: string; children: ReactNode };

// Marco de las páginas sueltas (soporte, términos, privacidad, accesibilidad): encabezado mínimo, sin el menú de la
// landing, y "Saltar al contenido" como primer elemento enfocable.
const PageShell = ({ title, children }: PageShellProps) => {
  const [lang] = useLang();

  useEffect(() => {
    document.title = `${title} · Nildu`;
  }, [title]);

  return (
    <>
      {/* relative: "Saltar al contenido" aparece dentro de la barra al recibir el foco. */}
      <header className="relative border-b border-line bg-white">
        <SaltarAlContenido />
        <div className="mx-auto flex h-16 max-w-page items-center justify-between px-4 sm:px-6">
          <a href="/" className="shrink-0">
            <img src={wordmark} alt="Nildu" width={241} height={84} className={logoBarra} />
          </a>
          <div className="flex items-center gap-3">
            <LangToggle />
            <a href="https://nildu.app" className="rounded-md border border-line px-4 py-2 text-sm font-medium text-navy hover:border-navy">
              {lang === "en" ? "Log in" : "Iniciar sesión"}
            </a>
          </div>
        </div>
      </header>
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
};

export default PageShell;
