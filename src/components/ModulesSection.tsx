import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import agenda from "@/assets/screens/modulos/agenda.webp";
import agenda520 from "@/assets/screens/modulos/agenda-520.webp";
import agenda640 from "@/assets/screens/modulos/agenda-640.webp";
import agenda720 from "@/assets/screens/modulos/agenda-720.webp";
import agenda900 from "@/assets/screens/modulos/agenda-900.webp";
import agenda1080 from "@/assets/screens/modulos/agenda-1080.webp";
import agendaEn from "@/assets/screens/modulos/agenda-en.webp";
import agendaEn520 from "@/assets/screens/modulos/agenda-en-520.webp";
import agendaEn640 from "@/assets/screens/modulos/agenda-en-640.webp";
import agendaEn720 from "@/assets/screens/modulos/agenda-en-720.webp";
import agendaEn900 from "@/assets/screens/modulos/agenda-en-900.webp";
import agendaEn1080 from "@/assets/screens/modulos/agenda-en-1080.webp";
import inventario from "@/assets/screens/modulos/inventario.webp";
import inventario520 from "@/assets/screens/modulos/inventario-520.webp";
import inventario640 from "@/assets/screens/modulos/inventario-640.webp";
import inventario720 from "@/assets/screens/modulos/inventario-720.webp";
import inventario900 from "@/assets/screens/modulos/inventario-900.webp";
import inventario1080 from "@/assets/screens/modulos/inventario-1080.webp";
import inventarioEn from "@/assets/screens/modulos/inventario-en.webp";
import inventarioEn520 from "@/assets/screens/modulos/inventario-en-520.webp";
import inventarioEn640 from "@/assets/screens/modulos/inventario-en-640.webp";
import inventarioEn720 from "@/assets/screens/modulos/inventario-en-720.webp";
import inventarioEn900 from "@/assets/screens/modulos/inventario-en-900.webp";
import inventarioEn1080 from "@/assets/screens/modulos/inventario-en-1080.webp";
import reportes from "@/assets/screens/modulos/reportes.webp";
import reportesEn from "@/assets/screens/modulos/reportes-en.webp";
import tareas from "@/assets/screens/modulos/tareas.webp";
import tareas520 from "@/assets/screens/modulos/tareas-520.webp";
import tareas640 from "@/assets/screens/modulos/tareas-640.webp";
import tareas720 from "@/assets/screens/modulos/tareas-720.webp";
import tareas900 from "@/assets/screens/modulos/tareas-900.webp";
import tareas1080 from "@/assets/screens/modulos/tareas-1080.webp";
import tareasEn from "@/assets/screens/modulos/tareas-en.webp";
import tareasEn520 from "@/assets/screens/modulos/tareas-en-520.webp";
import tareasEn640 from "@/assets/screens/modulos/tareas-en-640.webp";
import tareasEn720 from "@/assets/screens/modulos/tareas-en-720.webp";
import tareasEn900 from "@/assets/screens/modulos/tareas-en-900.webp";
import tareasEn1080 from "@/assets/screens/modulos/tareas-en-1080.webp";
import consulta from "@/assets/screens/consulta.webp";
import consulta520 from "@/assets/screens/consulta-520.webp";
import consulta640 from "@/assets/screens/consulta-640.webp";
import consulta720 from "@/assets/screens/consulta-720.webp";
import consulta900 from "@/assets/screens/consulta-900.webp";
import consulta1080 from "@/assets/screens/consulta-1080.webp";
import consultaEn from "@/assets/screens/consulta-en.webp";
import consultaEn520 from "@/assets/screens/consulta-en-520.webp";
import consultaEn640 from "@/assets/screens/consulta-en-640.webp";
import consultaEn720 from "@/assets/screens/consulta-en-720.webp";
import consultaEn900 from "@/assets/screens/consulta-en-900.webp";
import consultaEn1080 from "@/assets/screens/consulta-en-1080.webp";
import fiscal from "@/assets/screens/fiscal.webp";
import fiscal520 from "@/assets/screens/fiscal-520.webp";
import fiscal640 from "@/assets/screens/fiscal-640.webp";
import fiscal720 from "@/assets/screens/fiscal-720.webp";
import fiscal900 from "@/assets/screens/fiscal-900.webp";
import fiscal1080 from "@/assets/screens/fiscal-1080.webp";
import fiscalEn from "@/assets/screens/fiscal-en.webp";
import fiscalEn520 from "@/assets/screens/fiscal-en-520.webp";
import fiscalEn640 from "@/assets/screens/fiscal-en-640.webp";
import fiscalEn720 from "@/assets/screens/fiscal-en-720.webp";
import fiscalEn900 from "@/assets/screens/fiscal-en-900.webp";
import fiscalEn1080 from "@/assets/screens/fiscal-en-1080.webp";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";
import BrowserFrame from "./BrowserFrame";
import Puntos from "./Puntos";

// Ancho de la captura: en lg+ la columna mide ~510 px. Abajo ocupa el panel menos sus márgenes: el padding del
// contenedor (px-6 desde 640 px, px-4 en celular), el del panel (p-8) y el borde del marco (1 px por lado).
const SIZES = "(min-width: 1024px) 510px, (min-width: 640px) calc(100vw - 114px), calc(100vw - 98px)";
// Chrome baja la más angosta que cubre el ancho en píxeles físicos (ancho CSS × devicePixelRatio). La de 520 es la de
// escritorio a 1x (~507 px; antes bajaba la de 720); la de 640, la de los celulares a 1.75x y 2x (550 a 630 px) y la
// del escritorio al 125 %; la de 900, la del escritorio a 1.5x y los celulares a 3x; la de 1080, la de las pantallas 2x
// de escritorio. La de 1440 es la original.
const ANCHOS = [520, 640, 720, 900, 1080, 1440] as const;
const srcSet = (versiones: Record<(typeof ANCHOS)[number], string>) => ANCHOS.map((w) => `${versiones[w]} ${w}w`).join(", ");

// Titular provisional mientras Steve elige.
const textos = {
  es: {
    titular: "Seis módulos. Una sola historia por paciente.",
    bajada: "Agenda, expediente clínico, facturación electrónica, inventario, tareas y reportes, conectados. Lo que registras en la consulta llega a la caja y al inventario.",
    tablist: "Módulos de Nildu",
  },
  en: {
    titular: "Six modules. One story per patient.",
    bajada: "Schedule, medical records, electronic invoicing, inventory, tasks and reports, all connected. What you record in the visit reaches the till and the inventory.",
    tablist: "Nildu modules",
  },
};

// hacienda: lo que cumple la factura electrónica ante Hacienda (solo en Facturación). Son hechos del producto en
// producción: cambiarlos solo si cambia el producto, y a la vez en src/lib/seo.ts (featureList) y en los llms.
type Texto = { pestana: string; titulo: string; texto: string; items: string[]; alt: string; hacienda?: string; nota?: string };

type Modulo = {
  id: string;
  es: Texto;
  en: Texto;
  // Sin captura, el panel ocupa todo el ancho. Cada idioma tiene su captura, del mismo tamaño.
  img?: { src: Record<Lang, string>; srcSet?: Record<Lang, string>; width: number; height: number };
};

// Cada frase corresponde a una fila de la sección 3 del spec. No agregar nada que no esté ahí.
const modulos: Modulo[] = [
  {
    id: "agenda",
    es: {
      pestana: "Agenda",
      titulo: "Agenda de citas",
      texto: "Citas por profesional y consultorio, con la disponibilidad a la vista. El cliente recibe un correo cuando creas, mueves o cancelas su cita.",
      items: ["Vistas de mes, semana y día", "Reprogramar arrastrando", "Horarios y disponibilidad por profesional", "Motivos de cita configurables", "Recordatorios"],
      alt: "Vista semanal de la agenda de Nildu, con citas de dos consultorios y dos profesionales",
    },
    en: {
      pestana: "Schedule",
      titulo: "Appointment schedule",
      texto: "Appointments by provider and exam room, with availability at a glance. The client gets an email when you create, move or cancel their appointment.",
      items: ["Month, week and day views", "Drag to reschedule", "Hours and availability per provider", "Configurable appointment reasons", "Reminders"],
      alt: "Weekly view of the Nildu schedule, with appointments in two exam rooms for two providers",
    },
    img: { src: { es: agenda, en: agendaEn }, srcSet: { es: srcSet({ 520: agenda520, 640: agenda640, 720: agenda720, 900: agenda900, 1080: agenda1080, 1440: agenda }), en: srcSet({ 520: agendaEn520, 640: agendaEn640, 720: agendaEn720, 900: agendaEn900, 1080: agendaEn1080, 1440: agendaEn }) }, width: 1440, height: 778 },
  },
  {
    id: "expediente",
    es: {
      pestana: "Expediente",
      titulo: "Expediente clínico",
      texto: "Cada consulta usa el formulario de su tipo, con los signos vitales comparados contra su rango normal.",
      items: ["Vacunas con lote y próxima dosis", "Desparasitaciones y medicamentos", "Curva de peso y archivos adjuntos", "Vacunas aplicadas en otra veterinaria"],
      alt: "Consulta en Nildu con signos vitales y su rango normal",
    },
    en: {
      pestana: "Records",
      titulo: "Medical records",
      texto: "Each visit uses the form for its type, with vital signs compared against their normal range.",
      items: ["Vaccines with lot and next dose", "Deworming and medications", "Weight curve and attached files", "Vaccines given at another clinic"],
      alt: "A visit in Nildu with vital signs and their normal range",
    },
    img: { src: { es: consulta, en: consultaEn }, srcSet: { es: srcSet({ 520: consulta520, 640: consulta640, 720: consulta720, 900: consulta900, 1080: consulta1080, 1440: consulta }), en: srcSet({ 520: consultaEn520, 640: consultaEn640, 720: consultaEn720, 900: consultaEn900, 1080: consultaEn1080, 1440: consultaEn }) }, width: 1440, height: 778 },
  },
  {
    id: "facturacion",
    es: {
      pestana: "Facturación",
      titulo: "Facturación electrónica",
      texto: "El botón Cobrar pasa la consulta a caja. Emites la factura o el tiquete electrónico ante Hacienda y el cliente recibe el XML y el PDF por correo.",
      hacienda:
        "Cumple la versión 4.4 de la factura electrónica de Hacienda: cada producto y servicio lleva su código CABYS, registras los pagos por SINPE Móvil y facturas en colones o en dólares con el tipo de cambio del Banco Central (BCCR).",
      items: [
        "Factura, tiquete, notas de crédito y débito",
        "Pago dividido: efectivo, tarjeta, SINPE Móvil o transferencia",
        "Abonos y ventas a crédito",
        "Totales del día por sucursal",
      ],
      nota: "La factura electrónica ante Hacienda es solo para Costa Rica. En otros países puedes facturar desde Nildu, pero los comprobantes no tienen validez fiscal.",
      alt: "Orden en caja con la opción de emitir factura o tiquete electrónico",
    },
    en: {
      pestana: "Invoicing",
      titulo: "Electronic invoicing",
      texto: "The Charge button sends the visit to the till. You issue the electronic invoice or receipt with Hacienda, and the client gets the XML and PDF by email.",
      hacienda:
        "It meets version 4.4 of Hacienda's electronic invoicing: every product and service carries its CABYS code, you record SINPE Móvil payments, and you invoice in colones or US dollars at the Central Bank of Costa Rica (BCCR) exchange rate.",
      items: ["Invoices, receipts, credit and debit notes", "Split payment: cash, card, SINPE Móvil or transfer", "Deposits and sales on credit", "Daily totals by branch"],
      nota: "Electronic invoicing with Hacienda is only available in Costa Rica. In other countries you can invoice from Nildu, but the documents have no tax validity.",
      alt: "Order at the till with the option to issue an electronic invoice or receipt",
    },
    img: { src: { es: fiscal, en: fiscalEn }, srcSet: { es: srcSet({ 520: fiscal520, 640: fiscal640, 720: fiscal720, 900: fiscal900, 1080: fiscal1080, 1440: fiscal }), en: srcSet({ 520: fiscalEn520, 640: fiscalEn640, 720: fiscalEn720, 900: fiscalEn900, 1080: fiscalEn1080, 1440: fiscalEn }) }, width: 1440, height: 778 },
  },
  {
    id: "inventario",
    es: {
      pestana: "Inventario",
      titulo: "Inventario",
      texto: "Existencias por sucursal y bodega, con lotes y vencimientos. Lo que vendes se rebaja solo.",
      items: ["Alertas de reorden, por vencer y vencido", "Kárdex por artículo", "Código CABYS e impuesto por artículo", "Importación del catálogo desde Excel"],
      alt: "Existencias en Nildu con avisos de reponer y un lote por vencer",
    },
    en: {
      pestana: "Inventory",
      titulo: "Inventory",
      texto: "Stock by branch and warehouse, with lots and expiry dates. What you sell is deducted automatically.",
      items: ["Reorder, expiring and expired alerts", "Stock ledger per item", "CABYS code and tax per item", "Catalog import from Excel"],
      alt: "Stock in Nildu with reorder warnings and a lot about to expire",
    },
    img: { src: { es: inventario, en: inventarioEn }, srcSet: { es: srcSet({ 520: inventario520, 640: inventario640, 720: inventario720, 900: inventario900, 1080: inventario1080, 1440: inventario }), en: srcSet({ 520: inventarioEn520, 640: inventarioEn640, 720: inventarioEn720, 900: inventarioEn900, 1080: inventarioEn1080, 1440: inventarioEn }) }, width: 1440, height: 692 },
  },
  {
    id: "tareas",
    es: {
      pestana: "Tareas",
      titulo: "Tareas",
      texto: "Un tablero para el equipo: cada tarea lleva responsable, fecha de vencimiento y prioridad, y puede quedar ligada a un cliente o a un paciente.",
      items: ["Columnas por estado: mueves las tarjetas arrastrando", "Responsables, prioridad y etiquetas", "Ligadas a un cliente o a un paciente", "Comentarios e historial de cambios"],
      alt: "Tablero de tareas de Nildu con columnas Por hacer, En proceso y Completado",
    },
    en: {
      pestana: "Tasks",
      titulo: "Tasks",
      texto: "A board for the team: each task has an owner, a due date and a priority, and can be linked to a client or a patient.",
      items: ["Status columns: drag the cards", "Owners, priority and labels", "Linked to a client or a patient", "Comments and change history"],
      alt: "Nildu task board with To do, In progress and Done columns",
    },
    img: { src: { es: tareas, en: tareasEn }, srcSet: { es: srcSet({ 520: tareas520, 640: tareas640, 720: tareas720, 900: tareas900, 1080: tareas1080, 1440: tareas }), en: srcSet({ 520: tareasEn520, 640: tareasEn640, 720: tareasEn720, 900: tareasEn900, 1080: tareasEn1080, 1440: tareasEn }) }, width: 1440, height: 490 },
  },
  {
    id: "reportes",
    es: {
      pestana: "Reportes",
      titulo: "Reportes",
      texto: "Tu veterinaria en números: el inicio muestra clientes y pacientes activos, citas de hoy y de la semana, y tareas pendientes.",
      items: ["Reporte de citas en Excel", "Reporte de pacientes en Excel", "Citas de hoy y de la semana en el inicio", "Tareas atrasadas y pendientes"],
      alt: "Panel de control con clientes y pacientes activos, citas de hoy y de la semana, y tareas",
    },
    en: {
      pestana: "Reports",
      titulo: "Reports",
      texto: "Your clinic in numbers: the home page shows active clients and patients, today's and this week's appointments, and pending tasks.",
      items: ["Appointments report in Excel", "Patients report in Excel", "Today's and this week's appointments on the home page", "Overdue and pending tasks"],
      alt: "Dashboard with active clients and patients, today's and this week's appointments, and tasks",
    },
    img: { src: { es: reportes, en: reportesEn }, width: 644, height: 408 },
  },
];

const tabId = (m: Modulo) => `modulo-tab-${m.id}`;
const panelId = (m: Modulo) => `modulo-panel-${m.id}`;

// Anillo de foco de las pestañas y del panel, por dentro: la fila de pestañas tiene overflow-x-auto desde 768 px y
// recortaba el contorno global (que va 2 px por fuera). Son dos tonos, el morado de marca por fuera y blanco por
// dentro, para que se vea sobre el fondo mist y sobre el navy de la pestaña activa y del panel (más de 3:1 en los dos).
// Que la barra fija no las tape al llegar con Tab (o Shift+Tab) lo resuelve el scroll-padding-top del html (index.css).
const foco = "focus-visible:-outline-offset-2 focus-visible:inset-ring-4 focus-visible:inset-ring-white";

const ModulesSection = () => {
  const [activo, setActivo] = useState(0);
  const pestanas = useRef<(HTMLButtonElement | null)[]>([]);
  const [lang] = useLang();
  const t = textos[lang];

  const ir = (i: number) => {
    setActivo(i);
    pestanas.current[i]?.focus();
  };

  // Todas las pestañas están en el orden de Tab: con una sola (tabindex roving), quien no conoce las flechas sentía que
  // Tab se saltaba los módulos. Tab solo mueve el foco; Enter, Espacio o el clic muestran el módulo. Si mostrara al
  // enfocar, recorrer las seis cambiaría el panel (de alto distinto) cinco veces y siempre se llegaría al de Reportes.
  // Las flechas (con vuelta al otro extremo), Home y End siguen como en el patrón de pestañas de WAI-ARIA: mueven el
  // foco desde la pestaña enfocada y la muestran.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const actual = pestanas.current.indexOf(e.target as HTMLButtonElement);
    if (actual === -1) return;
    const ultima = modulos.length - 1;
    if (e.key === "ArrowRight") ir(actual === ultima ? 0 : actual + 1);
    else if (e.key === "ArrowLeft") ir(actual === 0 ? ultima : actual - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(ultima);
    else return;
    e.preventDefault();
  };

  return (
    <section id="funciones" className="bg-mist py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <div className="text-center">
          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            <Puntos texto={t.titular} />
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-ink">{t.bajada}</p>
        </div>

        <div className="mt-12">
          {/* En celular, dos filas de tres pestañas sueltas; desde 768 px, una fila de pestañas de carpeta pegadas al panel.
              md:flex-wrap: con el tamaño de letra normal las seis caben en una fila a cualquier ancho desde 768 px; si la
              persona agranda solo el texto (al doble, WCAG 1.4.4), las que no caben pasan a otra fila en vez de quedar
              fuera de vista detrás de una barra de desplazamiento oculta. */}
          <div
            role="tablist"
            aria-label={t.tablist}
            onKeyDown={onKeyDown}
            className="grid grid-cols-3 gap-2 md:flex md:flex-wrap md:gap-1 md:overflow-x-auto md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden"
          >
            {modulos.map((m, i) => (
              <button
                key={m.id}
                ref={(el) => {
                  pestanas.current[i] = el;
                }}
                type="button"
                role="tab"
                id={tabId(m)}
                aria-selected={i === activo}
                aria-controls={panelId(m)}
                onClick={() => setActivo(i)}
                className={`${foco} shrink-0 whitespace-nowrap rounded-xl px-2 py-3 text-sm font-medium md:rounded-b-none md:rounded-t-xl md:px-6 md:pb-3.5 md:pt-3 ${
                  i === activo ? "bg-navy text-white" : "bg-white text-ink hover:text-navy md:bg-transparent"
                }`}
              >
                {m[lang].pestana}
              </button>
            ))}
          </div>

          {modulos.map((m, i) => (
            <div
              key={m.id}
              role="tabpanel"
              id={panelId(m)}
              aria-labelledby={tabId(m)}
              tabIndex={0}
              hidden={i !== activo}
              // La esquina superior izquierda queda cuadrada solo cuando la primera pestaña se funde con el panel.
              className={`${foco} mt-2 rounded-2xl bg-navy p-8 text-white md:mt-0 lg:p-10 ${activo === 0 ? "md:rounded-tl-none" : ""}`}
            >
              <div className={`grid items-center gap-10 ${m.img ? "lg:grid-cols-[1fr_1.15fr]" : ""}`}>
                <div>
                  <h3 className="text-2xl font-semibold">
                    <Puntos texto={m[lang].titulo} />
                  </h3>
                  <p className="mt-3 leading-relaxed text-white/75">{m[lang].texto}</p>
                  {m[lang].hacienda && <p className="mt-3 leading-relaxed">{m[lang].hacienda}</p>}
                  <ul role="list" className="mt-6 space-y-2">
                    {m[lang].items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span data-glifo="—" className="glifo text-cta" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {m[lang].nota && <p className="mt-6 rounded-md border border-white/20 px-4 py-3 text-sm leading-relaxed text-white/75">{m[lang].nota}</p>}
                </div>
                {/* La captura solo se monta en el panel visible: en los paneles ocultos (hidden) mediría 0×0 y Chrome avisa
                    "Lazy-loaded images should have explicit dimensions". Igual no se descargaba hasta abrir la pestaña. */}
                {m.img && i === activo && <BrowserFrame src={m.img.src[lang]} srcSet={m.img.srcSet?.[lang]} sizes={m.img.srcSet && SIZES} alt={m[lang].alt} url="nildu.app" eager={false} width={m.img.width} height={m.img.height} />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ModulesSection;
