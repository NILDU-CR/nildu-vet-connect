import { useLang } from "@/lib/i18n";
import Puntos from "./Puntos";

const textos = {
  es: {
    etiqueta: "MULTIPLATAFORMA",
    titulo: "En la computadora, la tablet o el celular.",
    texto: "Nildu funciona en la nube, desde el navegador. No instalas nada ni necesitas un servidor en la veterinaria: ingresas con tu usuario desde la recepción, el consultorio o la casa.",
    equipos: [
      { nombre: "Computadora", sistemas: "Windows o Mac", icono: "icono-computadora" },
      { nombre: "Tablet", sistemas: "iPad o Android", icono: "icono-tablet" },
      { nombre: "Celular", sistemas: "iPhone o Android", icono: "icono-celular" },
    ],
  },
  en: {
    etiqueta: "ANY DEVICE",
    titulo: "On your computer, tablet or phone.",
    texto: "Nildu runs in the cloud, in your browser. Nothing to install and no server at the clinic: sign in from the front desk, the exam room or home.",
    equipos: [
      { nombre: "Computer", sistemas: "Windows or Mac", icono: "icono-computadora" },
      { nombre: "Tablet", sistemas: "iPad or Android", icono: "icono-tablet" },
      { nombre: "Phone", sistemas: "iPhone or Android", icono: "icono-celular" },
    ],
  },
};

const PlatformsSection = () => {
  const [lang] = useLang();
  const t = textos[lang];

  return (
    <section className="border-t border-line py-16">
      <div className="mx-auto grid max-w-page items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-xs font-medium tracking-[0.12em] text-brand">{t.etiqueta}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            <Puntos texto={t.titulo} />
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-ink">{t.texto}</p>
        </div>
        <ul role="list" className="grid grid-cols-3 gap-3 sm:gap-4">
          {/* El ícono es decorativo: una máscara de CSS (clase icono en src/index.css), no un <svg aria-hidden> visible.
              El nombre del equipo es un h3, bajo el título de la sección. */}
          {t.equipos.map(({ nombre, sistemas, icono }) => (
            <li key={nombre} className="flex flex-col items-center rounded-xl bg-mist px-2 py-8 text-center">
              <span className={`icono ${icono} h-12 w-12 text-brand sm:h-16 sm:w-16`} />
              <h3 className="mt-4 text-sm font-semibold sm:text-base">{nombre}</h3>
              <p className="mt-1 text-xs text-ink sm:text-sm">{sistemas}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default PlatformsSection;
