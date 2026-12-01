import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";

const idiomas: { lang: Lang; corto: string; nombre: string }[] = [
  { lang: "es", corto: "ES", nombre: "Español" },
  { lang: "en", corto: "EN", nombre: "English" },
];

// Cada botón se llama "ES, Español" o "EN, English": empieza con lo que se ve (WCAG 2.5.3, el nombre contiene la
// etiqueta visible) y sigue con el nombre del idioma, solo para lectores de pantalla. Sin aria-label, el nombre sale
// del contenido; lang hace que el lector pronuncie cada idioma en su idioma.
const LangToggle = () => {
  const [lang, setLang] = useLang();

  return (
    <div role="group" aria-label={lang === "en" ? "Language" : "Idioma"} className="flex rounded-md border border-line p-0.5 text-xs font-medium">
      {idiomas.map((i) => (
        <button
          key={i.lang}
          type="button"
          lang={i.lang}
          aria-pressed={lang === i.lang}
          onClick={() => setLang(i.lang)}
          className={`rounded-sm px-2 py-1 ${lang === i.lang ? "bg-navy text-white" : "text-ink hover:text-navy"}`}
        >
          {i.corto}
          <span className="sr-only">, {i.nombre}</span>
        </button>
      ))}
    </div>
  );
};

export default LangToggle;
