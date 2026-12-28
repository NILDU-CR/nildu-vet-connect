import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { primaryButton } from "@/lib/styles";
import { PLAN, formatUsd, isVolume, quote } from "@/lib/pricing";
import type { Period, PlanElegido } from "@/lib/pricing";
import Puntos from "./Puntos";

const MIN_USERS = 1;
// Un paso por encima del tope cotizable: ahí el contador muestra "10+" y la tarjeta pasa a precio por volumen.
const MAX_USERS = PLAN.maxQuotedUsers + 1;

const textos = {
  es: {
    etiqueta: "PRECIO",
    titulo: "Un plan. Todo incluido.",
    titulo2: "Pagas por tu equipo, no por funciones.",
    alMesIva: "USD al mes, IVA incluido",
    alAnoIva: "USD al año, IVA incluido",
    alMes: "al mes",
    alAno: "al año",
    iva: "IVA incluido",
    usuarios: (n: number) => `${n} ${n === 1 ? "usuario" : "usuarios"}`,
    incluidos: (n: number) => `${n} ${n === 1 ? "usuario incluido" : "usuarios incluidos"}`,
    adicionales: (n: number) => `${n} ${n === 1 ? "usuario adicional" : "usuarios adicionales"}`,
    adicionalPrecio: (anual: boolean) =>
      `Cada usuario adicional, ${formatUsd(anual ? PLAN.extraUserAnnual : PLAN.extraUserMonthly)} al ${anual ? "año" : "mes"}.`,
    incluye: "Incluye",
    periodo: "Periodo de pago",
    mensual: "Mensual",
    anual: "Anual",
    dosGratis: "2 meses gratis",
    antes: "Pagando mes a mes:",
    ahora: "Con el plan anual:",
    cuantos: "¿Cuántas personas usarán Nildu?",
    quitar: "Quitar un usuario",
    agregar: "Agregar un usuario",
    masDe: `Más de ${PLAN.maxQuotedUsers} usuarios`,
    volumen: "Precio por volumen",
    volumenDetalle: `Con más de ${PLAN.maxQuotedUsers} usuarios, recibe una propuesta a la medida de tu equipo.`,
    propuesta: "Solicitar contacto para propuesta",
    enPlan: "en el plan",
    tuPlan: "Tu plan",
    plan: (anual: boolean) => `Plan Nildu ${anual ? "anual" : "mensual"}`,
    // Los seis módulos del sitio (ModulesSection) y el soporte: todo va en el plan.
    modulos: [
      ["Agenda de citas", "Incluida"],
      ["Expediente clínico veterinario", "Incluido"],
      ["Factura electrónica (Costa Rica)", "Incluida"],
      ["Inventario y caja", "Incluido"],
      ["Tareas", "Incluido"],
      ["Reportes", "Incluido"],
      ["Soporte", "Incluido"],
    ],
    equivale: "equivale a",
    demo: "Solicitar demo",
    preguntas: [
      { q: "¿La factura electrónica cuesta aparte?", a: "No, va incluida en el plan." },
      { q: "¿Qué cuenta como usuario?", a: "Cada persona de tu equipo con acceso a Nildu es un usuario." },
      { q: "¿El precio incluye IVA?", a: "Sí, el precio ya incluye el IVA." },
    ],
  },
  en: {
    etiqueta: "PRICING",
    titulo: "One plan. Everything included.",
    titulo2: "You pay for your team, not for features.",
    alMesIva: "USD per month, VAT included",
    alAnoIva: "USD per year, VAT included",
    alMes: "per month",
    alAno: "per year",
    iva: "VAT included",
    usuarios: (n: number) => `${n} ${n === 1 ? "user" : "users"}`,
    incluidos: (n: number) => `${n} ${n === 1 ? "user" : "users"} included`,
    adicionales: (n: number) => `${n} additional ${n === 1 ? "user" : "users"}`,
    adicionalPrecio: (anual: boolean) =>
      `Each additional user, ${formatUsd(anual ? PLAN.extraUserAnnual : PLAN.extraUserMonthly)} per ${anual ? "year" : "month"}.`,
    incluye: "Includes",
    periodo: "Billing period",
    mensual: "Monthly",
    anual: "Annual",
    dosGratis: "2 months free",
    antes: "Paying monthly:",
    ahora: "With the annual plan:",
    cuantos: "How many people will use Nildu?",
    quitar: "Remove a user",
    agregar: "Add a user",
    masDe: `More than ${PLAN.maxQuotedUsers} users`,
    volumen: "Volume pricing",
    volumenDetalle: `With more than ${PLAN.maxQuotedUsers} users, get a proposal tailored to your team.`,
    propuesta: "Request a proposal",
    enPlan: "in the plan",
    tuPlan: "Your plan",
    plan: (anual: boolean) => `Nildu plan, ${anual ? "annual" : "monthly"}`,
    modulos: [
      ["Appointment schedule", "Included"],
      ["Veterinary medical records", "Included"],
      ["Electronic invoicing (Costa Rica)", "Included"],
      ["Inventory and till", "Included"],
      ["Tasks", "Included"],
      ["Reports", "Included"],
      ["Support", "Included"],
    ],
    equivale: "equals",
    demo: "Request demo",
    preguntas: [
      { q: "Does electronic invoicing cost extra?", a: "No, it's included in the plan." },
      { q: "What counts as a user?", a: "Each person on your team with access to Nildu is one user." },
      { q: "Does the price include VAT?", a: "Yes, VAT is already included in the price." },
    ],
  },
};

const periodoBase = "rounded-full px-4 py-1.5";
// aria-disabled y no disabled (ver el contador): se ve igual que antes, atenuado y sin la mano del mouse.
const contadorBoton = "h-9 w-9 rounded-md border border-white/30 aria-disabled:cursor-default aria-disabled:opacity-40";

// onElegir avisa a la página el plan que la persona armó, para enviarlo con la solicitud de demo. Solo cuenta si tocó
// el periodo, el contador o el botón de la tarjeta: los valores iniciales, sin tocar, no son una elección.
const PricingSection = ({ onElegir }: { onElegir: (plan: PlanElegido) => void }) => {
  const [period, setPeriod] = useState<Period>("anual");
  const [users, setUsers] = useState(1);
  const elegir = (p: Period, u: number) => {
    setPeriod(p);
    setUsers(u);
    onElegir({ period: p, users: u });
  };
  const [lang] = useLang();
  const t = textos[lang];
  const q = quote(users, period);
  const anual = period === "anual";
  const volumen = isVolume(users);
  // Lo que cuestan 12 meses pagando mes a mes: va tachado junto al precio anual, para que se vea el ahorro.
  const doceMeses = quote(users, "mensual").total * 12;

  return (
    <section id="precios" className="bg-navy py-20 text-white">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="text-xs font-medium tracking-[0.12em] text-cta">{t.etiqueta}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <Puntos texto={t.titulo} />
              <br />
              <Puntos texto={t.titulo2} />
            </h2>
            <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
              {anual && (
                <>
                  <span className="sr-only">{t.antes}</span>
                  <s className="text-3xl text-white/60">{formatUsd(PLAN.monthly * 12)}</s>
                  <span className="sr-only">{t.ahora}</span>
                </>
              )}
              <span className="text-6xl font-semibold tracking-tight">{formatUsd(q.base)}</span>
              <span className="text-sm text-white/70">{anual ? t.alAnoIva : t.alMesIva}</span>
            </p>
            <p className="mt-4">
              {t.incluye} {t.usuarios(PLAN.includedUsers)}. {t.adicionalPrecio(anual)}
            </p>
            <div role="group" aria-label={t.periodo} className="mt-8 inline-flex rounded-full border border-white/25 p-1 text-sm">
              <button
                type="button"
                aria-pressed={!anual}
                onClick={() => elegir("mensual", users)}
                className={`${periodoBase} ${!anual ? "bg-white font-medium text-navy" : "text-white/75"}`}
              >
                {t.mensual}
              </button>
              <button
                type="button"
                aria-pressed={anual}
                onClick={() => elegir("anual", users)}
                className={`${periodoBase} ${anual ? "bg-white font-medium text-navy" : "text-white/75"}`}
              >
                {t.anual} · <span className={`font-semibold ${anual ? "text-brand" : "text-cta"}`}>{t.dosGratis}</span>
              </button>
            </div>
            <p id="cuantos-usuarios" className="mt-8 text-sm text-white/75">
              {t.cuantos}
            </p>
            {/* El nombre de cada botón son las palabras ("Quitar un usuario"), solo para lectores de pantalla; el signo
                que se ve no se lee. Sin aria-label, el nombre sale del contenido. El grupo lleva la pregunta como nombre,
                así el lector la anuncia al entrar al contador. En el tope (1 usuario, o más de 10) el botón queda
                aria-disabled y no disabled: un botón con el foco que pasa a disabled pierde el foco (se iba al body) y
                quien usa teclado o lector de pantalla perdía su lugar en la página (WCAG 2.4.3). */}
            <div role="group" aria-labelledby="cuantos-usuarios" className="mt-3 flex items-center gap-4">
              <button
                type="button"
                aria-disabled={users === MIN_USERS}
                onClick={() => users > MIN_USERS && elegir(period, users - 1)}
                className={contadorBoton}
              >
                <span aria-hidden="true">−</span>
                <span className="sr-only">{t.quitar}</span>
              </button>
              <span aria-live="polite" className="min-w-[3ch] text-center text-2xl font-semibold">
                {volumen ? `${PLAN.maxQuotedUsers}+` : users}
              </span>
              <button
                type="button"
                aria-disabled={users === MAX_USERS}
                onClick={() => users < MAX_USERS && elegir(period, users + 1)}
                className={contadorBoton}
              >
                <span aria-hidden="true">+</span>
                <span className="sr-only">{t.agregar}</span>
              </button>
              <span className="text-xs text-white/70">
                {t.incluidos(PLAN.includedUsers)} {t.enPlan}
              </span>
            </div>
          </div>

          <div id="tu-plan" className="rounded-xl bg-white p-6 text-navy shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
            <h3 className="text-sm font-semibold">{t.tuPlan}</h3>
            <p className="text-xs text-ink">{volumen ? t.masDe : `${anual ? t.anual : t.mensual} · ${t.usuarios(users)}`}</p>
            <div className="mt-3">
              {!volumen && (
                <>
                  <p className="flex justify-between py-1.5 text-sm">
                    <span>{t.plan(anual)}</span>
                    <span>{formatUsd(q.base)}</span>
                  </p>
                  <p className="flex justify-between py-1.5 text-sm">
                    <span>{t.incluidos(PLAN.includedUsers)}</span>
                    <span className="text-ink">$0</span>
                  </p>
                  {q.extraUsers > 0 && (
                    <p className="flex justify-between py-1.5 text-sm">
                      <span>{t.adicionales(q.extraUsers)}</span>
                      <span>{formatUsd(q.extraCost)}</span>
                    </p>
                  )}
                </>
              )}
              {t.modulos.map(([nombre, estado]) => (
                <p key={nombre} className="flex justify-between gap-4 py-1.5 text-sm">
                  <span>{nombre}</span>
                  <span className="text-ink">{estado}</span>
                </p>
              ))}
            </div>
            <div aria-live="polite" className="mt-3 border-t border-line pt-4">
              {volumen ? (
                <>
                  <p className="text-lg font-semibold">{t.volumen}</p>
                  <p className="mt-1 text-sm text-ink">{t.volumenDetalle}</p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Total</span>
                    <span className="text-right">
                      <span className="block text-2xl font-semibold">
                        {anual && (
                          <>
                            <span className="sr-only">{t.antes}</span>
                            <s className="mr-2 text-base font-normal text-ink">{formatUsd(doceMeses)}</s>
                            <span className="sr-only">{t.ahora}</span>
                          </>
                        )}
                        {formatUsd(q.total)}
                      </span>
                      <span className="block text-xs text-ink">
                        {anual ? t.alAno : t.alMes}, {t.iva}
                      </span>
                    </span>
                  </div>
                  {anual && (
                    <p className="mt-1 text-right text-xs text-ink">
                      {t.equivale} {formatUsd(q.perMonth)} {t.alMes}
                    </p>
                  )}
                </>
              )}
            </div>
            <a href="#contacto" onClick={() => elegir(period, users)} className={`${primaryButton} mt-5 w-full text-center`}>
              {volumen ? t.propuesta : t.demo}
            </a>
          </div>
        </div>

        <div className="mt-14 grid gap-6 text-sm sm:grid-cols-3">
          {t.preguntas.map((p) => (
            <div key={p.q} className="border-t border-white/15 pt-4">
              {/* Cada pregunta es un título (h3) bajo el de Precios: se ve como título y así también se navega por ella. */}
              <h3 className="font-semibold">{p.q}</h3>
              <p className="mt-1 text-white/75">{p.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
