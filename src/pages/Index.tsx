import { Suspense, startTransition, useContext, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import PlatformsSection from "@/components/PlatformsSection";
import ModulesSection from "@/components/ModulesSection";
import PricingSection from "@/components/PricingSection";
import FaqSection from "@/components/FaqSection";
import ContactForm from "@/components/ContactForm";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import type { PlanElegido } from "@/lib/pricing";
import { RenderCompleto } from "@/lib/prerender";

// Al recargar o al volver con Atrás, el navegador restaura el scroll cuando termina de cargar la página, y con la caché
// llena eso pasa antes de que se arme el resto: ahí se arma todo junto, como antes, para que la página ya tenga su alto.
// (En el build, en Node, no hay navegación: queda en false.)
const navegacion = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
const restauraScroll = navegacion?.type === "reload" || navegacion?.type === "back_forward";

const Index = () => {
  // El plan que la persona arma en Precios viaja con su solicitud de demo.
  const [plan, setPlan] = useState<PlanElegido | null>(null);

  // Pintando desde cero, primero se arman la barra, el hero (su imagen es el LCP) y el botón flotante de WhatsApp; el
  // resto de la página, que queda fuera de la pantalla, se arma justo después en una transición, que React parte en
  // tareas cortas. Así el hero se pinta sin esperar a toda la página y no queda una tarea larga en el hilo principal (en
  // celular pasaba de 50 ms).
  // Con el HTML del build (completo), la página entera ya está en el HTML, para los buscadores y para pintarla antes de
  // que llegue el JS. Ahí el resto va en <Suspense>: React hidrata primero la barra y el hero, y lo demás después, en
  // tareas cortas y con menos prioridad.
  const completo = useContext(RenderCompleto);
  const [resto, setResto] = useState(() => completo || restauraScroll);
  useEffect(() => {
    startTransition(() => setResto(true));
  }, []);

  // main#contenido es el destino de "Saltar al contenido" (en la barra). El botón flotante de WhatsApp va al final del
  // main y no suelto en el body, para que todo el contenido quede dentro de una región (landmark).
  return (
    <>
      <Navbar />
      <main id="contenido" tabIndex={-1}>
        <HeroSection />
        {resto && (
          <Suspense fallback={null}>
            <PlatformsSection />
            <ModulesSection />
            <PricingSection onElegir={setPlan} />
            <FaqSection />
            <ContactForm plan={plan} />
          </Suspense>
        )}
        <WhatsAppButton zonasListas={resto} />
      </main>
      {resto && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
    </>
  );
};

export default Index;
