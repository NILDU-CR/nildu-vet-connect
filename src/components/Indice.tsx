import { useLang } from "@/lib/i18n";

const etiquetas = { es: "Contenido", en: "Contents" };

// Índice de los documentos largos (términos, privacidad, declaración de accesibilidad): un enlace por sección, con el id
// y el título de cada una.
const Indice = ({ secciones }: { secciones: { id: string; titulo: string }[] }) => {
  const [lang] = useLang();

  return (
    <nav aria-label={etiquetas[lang]} className="mt-10 rounded-lg border border-line bg-mist p-5">
      <p className="text-sm font-semibold">{etiquetas[lang]}</p>
      {/* En dos columnas el índice se lee hacia abajo (1, 2, 3… en la primera), no por filas; break-inside-avoid
          evita que un título largo quede partido entre las dos columnas. */}
      <ol role="list" className="mt-3 gap-x-6 text-sm sm:columns-2">
        {secciones.map((s) => (
          <li key={s.id} className="mb-1.5 break-inside-avoid">
            <a href={`#${s.id}`} className="py-0.5 text-ink hover:text-brand">
              {s.titulo}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default Indice;
