import { useLang } from "@/lib/i18n";
import Puntos from "./Puntos";

const textos = {
  es: {
    titulo: "Preguntas frecuentes",
    preguntas: [
      { p: "¿Tengo que instalar algo?", r: "No. Nildu funciona en el navegador, en computadora, tablet o celular." },
      {
        p: "¿Qué necesito para la factura electrónica?",
        r: "Tu llave criptográfica de Hacienda (archivo .p12) con su PIN, y tu usuario y contraseña de Hacienda.",
      },
      {
        p: "¿Sirve para veterinarias fuera de Costa Rica?",
        r: "Sí, puedes usar Nildu desde cualquier país. La factura electrónica ante Hacienda es solo para Costa Rica: en otros países puedes facturar desde Nildu, pero los comprobantes no tienen validez fiscal.",
      },
      { p: "¿Está disponible en otros idiomas?", r: "Sí. Por el momento, en español e inglés." },
      {
        p: "¿Puedo traer mis datos actuales?",
        r: "Sí. Puedes solicitar la base de datos a tu sistema actual y nuestro equipo te ayudará a importarla en Nildu.",
      },
      { p: "¿Cómo empiezo?", r: "Solicitas la demo y el equipo de Nildu configura tu veterinaria." },
    ],
  },
  en: {
    titulo: "Frequently asked questions",
    preguntas: [
      { p: "Do I need to install anything?", r: "No. Nildu runs in the browser, on a computer, tablet or phone." },
      {
        p: "What do I need for electronic invoicing?",
        r: "Your Hacienda cryptographic key (.p12 file) with its PIN, plus your Hacienda username and password. This applies only in Costa Rica.",
      },
      {
        p: "Can clinics outside Costa Rica use it?",
        r: "Yes, you can use Nildu from any country. Electronic invoicing with Hacienda is only for Costa Rica: in other countries you can invoice from Nildu, but the documents have no tax validity.",
      },
      { p: "Is it available in other languages?", r: "Yes. For now, in Spanish and English." },
      {
        p: "Can I bring my existing data?",
        r: "Yes. You can request the database from your current system, and our team will help you import it into Nildu.",
      },
      { p: "How do I get started?", r: "Request a demo and the Nildu team sets up your clinic." },
    ],
  },
};

const FaqSection = () => {
  const [lang] = useLang();
  const t = textos[lang];

  return (
    <section className="py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <h2 className="text-3xl font-semibold tracking-tight">
          <Puntos texto={t.titulo} />
        </h2>
        <div className="mt-10 max-w-3xl divide-y divide-line border-y border-line">
          {t.preguntas.map((q) => (
            <details key={q.p} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium [&::-webkit-details-marker]:hidden">
                {q.p}
                <span data-glifo="+" className="glifo text-xl leading-none text-ink group-open:rotate-45" />
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-ink">{q.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
