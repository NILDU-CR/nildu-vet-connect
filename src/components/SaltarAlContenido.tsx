import { useLang } from "@/lib/i18n";

const textos = { es: "Saltar al contenido", en: "Skip to content" };

// El primer elemento enfocable de cada página (la landing y las páginas sueltas): lleva al <main id="contenido">, que
// tiene tabindex="-1" para recibir el foco. Va dentro del <header>, así no queda contenido fuera de las regiones. Solo
// se ve al recibir el foco (clase saltar en src/index.css).
const SaltarAlContenido = () => {
  const [lang] = useLang();
  return (
    <a href="#contenido" className="saltar">
      {textos[lang]}
    </a>
  );
};

export default SaltarAlContenido;
