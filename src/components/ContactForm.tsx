import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FocusEvent, FormEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import { medirLead } from "@/lib/analytics";
import { correoInfo, telefonoWhatsApp, whatsappUrl } from "@/lib/contact";
import { countryOptions } from "@/lib/countries";
import { useLang } from "@/lib/i18n";
import { submitLead } from "@/lib/lead";
import { useEnCliente } from "@/lib/prerender";
import { PAGINAS } from "@/lib/rutas";
import type { LeadFields } from "@/lib/lead";
import type { PlanElegido } from "@/lib/pricing";
import { primaryButton } from "@/lib/styles";
import { avisoDeCampo, soloNumeros, TELEFONO_PATRON } from "@/lib/validacion";
import type { AvisoCampo } from "@/lib/validacion";
import { AvisoCorreo, AvisoPestana } from "./Avisos";
import Captcha from "./Captcha";
import { WhatsAppIcon } from "./Icons";
import Puntos from "./Puntos";

type Status = "idle" | "sending" | "ok" | "error" | "sin-captcha";
type Campo = "nombre" | "apellido" | "correo" | "telefono" | "veterinaria" | "pais";
type Errores = Partial<Record<Campo, AvisoCampo>>;

// El país arranca en Costa Rica, el mercado principal; el valor es el nombre en español, como en countryOptions.
const inicial: LeadFields = { nombre: "", apellido: "", correo: "", telefono: "", veterinaria: "", pais: "Costa Rica", botcheck: "", captcha: "" };

// py-0.5: el enlace mide al menos 24 px de alto (WCAG 2.5.8) sin mover el texto que lo rodea.
const enlace = "py-0.5 font-medium text-brand underline underline-offset-2";
// aria-invalid: el campo con error lleva el borde rojo, además del aviso debajo.
const campoClase =
  "mt-1 w-full rounded-md border border-ink/70 bg-white px-3 py-2 text-navy focus:border-brand focus:outline-hidden focus:ring-1 focus:ring-brand aria-invalid:border-red-700";
const errorId = (campo: Campo) => `${campo}-error`;
// El largo máximo que acepta /api/lead por campo (MAX_CAMPO en src/server/lead.ts). Sin él, un texto más largo pasaba
// la revisión del navegador y el servidor lo rechazaba con el error general, sin decir qué campo corregir (WCAG 3.3.1).
const MAX_CAMPO = 200;

const textos = {
  es: {
    titulo: "Solicita una demo.",
    texto: "Completa el formulario (todos los campos son obligatorios) y el equipo de Nildu te contactará para mostrarte el sistema. Si prefieres, escríbenos directo:",
    campos: { nombre: "Nombre", apellido: "Apellido", correo: "Correo", telefono: "Teléfono", veterinaria: "Nombre de la veterinaria", pais: "País" },
    eligePais: "Selecciona un país",
    waTexto: "Hola, quiero agendar una demo de Nildu.",
    escribe: (correo: ReactNode, wa: ReactNode) => (
      <>
        escribe a {correo} o por {wa}
      </>
    ),
    ok: "¡Listo! Has enviado tu solicitud. El equipo de Nildu te contactará pronto.",
    // Con Turnstile invisible no hay nada que completar: sin token es que la verificación sigue en curso o falló.
    sinCaptcha: "Todavía estamos verificando tu solicitud. Espera unos segundos y vuelve a enviarla o, si no se puede,",
    error: "¡Ups! No se pudo enviar. Para no perder tu solicitud,",
    // Antes decía "Puedes" y quedaba "Puedes escribe a…".
    captchaFallo: "No se pudo cargar la verificación. Para enviar tu solicitud,",
    enviando: "Enviando…",
    demo: "Agenda una demo",
    acepto: "Al solicitar tu demo, aceptas la",
    politica: "política de privacidad",
    aceptoFin: "y que Nildu use tus datos para contactarte.",
    ejemploCorreo: "correo@nildu.com",
    aviso: {
      vacio: "Completa este campo.",
      correo: "Escribe un correo válido, por ejemplo correo@nildu.com.",
      telefono: "Escribe un teléfono de 7 a 15 números.",
      pais: "Selecciona un país.",
    },
  },
  en: {
    titulo: "Request a demo.",
    texto: "Fill in the form (all fields are required) and the Nildu team will contact you to show you the system. Or write to us directly:",
    campos: { nombre: "First name", apellido: "Last name", correo: "Email", telefono: "Phone", veterinaria: "Veterinary clinic name", pais: "Country" },
    eligePais: "Select a country",
    waTexto: "Hi, I'd like to book a Nildu demo.",
    escribe: (correo: ReactNode, wa: ReactNode) => (
      <>
        email {correo} or message us on {wa}
      </>
    ),
    ok: "Done! Your request has been sent. The Nildu team will contact you soon.",
    sinCaptcha: "We're still verifying your request. Wait a few seconds and send it again or, if that doesn't work,",
    error: "Oops! It couldn't be sent. So your request isn't lost,",
    captchaFallo: "The verification couldn't load. To send your request,",
    enviando: "Sending…",
    demo: "Book a demo",
    acepto: "By requesting your demo, you accept the",
    politica: "privacy policy",
    aceptoFin: "and agree that Nildu may use your data to contact you.",
    ejemploCorreo: "name@nildu.com",
    aviso: {
      vacio: "Please fill in this field.",
      correo: "Enter a valid email, for example name@nildu.com.",
      telefono: "Enter a phone number of 7 to 15 digits.",
      pais: "Select a country.",
    },
  },
};

// Nombre y apellido van en una fila, correo y teléfono en otra; la veterinaria y el país, solos.
const filaNombre = [
  { name: "nombre", type: "text", autoComplete: "given-name" },
  { name: "apellido", type: "text", autoComplete: "family-name" },
] as const;

const filaContacto = [
  { name: "correo", type: "email", autoComplete: "email" },
  { name: "telefono", type: "tel", autoComplete: "tel" },
] as const;

const campos = [{ name: "veterinaria", type: "text", autoComplete: "organization" }] as const;

const filaDoble = "grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2";

// plan: lo que la persona armó en Precios (null si no tocó esa sección); se envía con la solicitud.
const ContactForm = ({ plan }: { plan: PlanElegido | null }) => {
  const [values, setValues] = useState<LeadFields>(inicial);
  const [status, setStatus] = useState<Status>("idle");
  const [captcha, setCaptcha] = useState("");
  // Cada token de Turnstile sirve una sola vez: tras un error se vuelve a montar el widget.
  const [captchaKey, setCaptchaKey] = useState(0);
  // Turnstile es un script de terceros: se carga cuando la persona entra al formulario, no con la página.
  const [enUso, setEnUso] = useState(false);
  // Solo los campos lo activan. Con el botón, su caja aparecía arriba de él al presionarlo, lo corría hacia abajo y el
  // primer clic se perdía; ahora ese clic envía, los avisos llevan el foco al primer campo y ahí aparece.
  const alEnfocar = (e: FocusEvent<HTMLFormElement>) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) setEnUso(true);
  };
  const okRef = useRef<HTMLParagraphElement>(null);
  const [lang] = useLang();
  const t = textos[lang];

  // Avisos de error junto a cada campo, en el idioma de la página (el formulario usa noValidate: el navegador no
  // muestra los suyos). Al enviar se revisan todos y el foco va al primero con error; el lector de pantalla lee su
  // etiqueta, "no válido" (aria-invalid) y el aviso (aria-describedby) una sola vez, sin regiones vivas. Mientras la
  // persona corrige un campo con error, su aviso se actualiza y desaparece cuando el campo queda bien.
  const [errores, setErrores] = useState<Errores>({});
  const revisar = (el: HTMLInputElement | HTMLSelectElement) => avisoDeCampo(el.validity, el instanceof HTMLSelectElement, el.value);
  const alCambiar = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const el = e.currentTarget;
    const nombre = el.name as Campo;
    // El teléfono lleva solo números: una letra, un espacio o un "+" escritos, pegados o autocompletados no entran, y el
    // cursor se queda donde estaba.
    if (nombre === "telefono" && el instanceof HTMLInputElement) {
      const limpio = soloNumeros(el.value);
      if (limpio !== el.value) {
        const cursor = soloNumeros(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
        el.value = limpio;
        el.setSelectionRange(cursor, cursor);
      }
    }
    setValues({ ...values, [nombre]: el.value });
    if (!errores[nombre]) return;
    const aviso = revisar(el);
    setErrores((prev) => {
      const siguiente = { ...prev };
      if (aviso) siguiente[nombre] = aviso;
      else delete siguiente[nombre];
      return siguiente;
    });
  };
  // Lo que cada campo lleva para su aviso: aria-invalid y aria-describedby solo mientras tiene un error.
  const conAviso = (nombre: Campo) => ({
    "aria-invalid": errores[nombre] ? true : undefined,
    "aria-describedby": errores[nombre] ? errorId(nombre) : undefined,
  });
  const aviso = (nombre: Campo) =>
    errores[nombre] && (
      <p id={errorId(nombre)} className="mt-1 text-sm text-red-700">
        {t.aviso[errores[nombre]]}
      </p>
    );

  // min-w-0: dentro de la fila de dos columnas, el campo se encoge en vez de desbordar en celulares angostos.
  const campo = (c: (typeof filaNombre)[number] | (typeof filaContacto)[number] | (typeof campos)[number]) => (
    <div key={c.name} className="min-w-0">
      <label htmlFor={c.name} className="block text-sm font-medium">
        {t.campos[c.name]}
      </label>
      <input
        id={c.name}
        name={c.name}
        type={c.type}
        autoComplete={c.autoComplete}
        required
        maxLength={MAX_CAMPO}
        // El teléfono: teclado de números en el celular y de 7 a 15 números (el aviso "telefono").
        inputMode={c.name === "telefono" ? "numeric" : undefined}
        pattern={c.name === "telefono" ? TELEFONO_PATRON : undefined}
        value={values[c.name]}
        onChange={alCambiar}
        // Solo el correo lleva ejemplo: muestra el formato que se espera. ink/85 sobre blanco: 4.8:1 (antes ink/50, 2.3:1).
        placeholder={c.name === "correo" ? t.ejemploCorreo : undefined}
        {...conAviso(c.name)}
        className={`${campoClase} placeholder:text-ink/85`}
      />
      {aviso(c.name)}
    </div>
  );
  // Los nombres de los países los da Intl.DisplayNames, que puede escribirlos distinto en Node (el build) y en cada
  // navegador. En el HTML del build y al hidratar va solo Costa Rica, la opción elegida al empezar; la lista completa
  // llega enseguida en el navegador (src/lib/prerender.ts).
  const enCliente = useEnCliente();
  const paises = useMemo(() => (enCliente ? countryOptions(lang) : [{ value: inicial.pais, label: inicial.pais }]), [enCliente, lang]);

  // Los enlaces que salen de la página avisan, solo para lectores de pantalla, qué abren: el correo o una pestaña nueva.
  const whatsapp = whatsappUrl(t.waTexto);
  const correo = (
    <a href={`mailto:${correoInfo}`} className={enlace}>
      {correoInfo}
      <AvisoCorreo />
    </a>
  );
  const wa = (
    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={enlace}>
      WhatsApp
      <AvisoPestana />
    </a>
  );
  const escribe = t.escribe(correo, wa);

  useEffect(() => {
    if (status === "ok") okRef.current?.focus();
  }, [status]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const nuevos: Errores = {};
    let primero: HTMLInputElement | HTMLSelectElement | null = null;
    for (const el of e.currentTarget.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input[required], select[required]")) {
      const a = revisar(el);
      if (!a) continue;
      nuevos[el.name as Campo] = a;
      primero ??= el;
    }
    if (primero) {
      // flushSync: aria-invalid y aria-describedby ya están en el campo cuando recibe el foco y el lector lo anuncia.
      // Un aviso viejo de la verificación o del envío se quita: lo que hay que corregir ahora son los campos.
      flushSync(() => {
        setErrores(nuevos);
        if (status !== "idle") setStatus("idle");
      });
      primero.focus();
      return;
    }
    setErrores({});
    if (!captcha) {
      // Por si la verificación todavía no estaba en pantalla (campos llenados sin pasar por ellos).
      setEnUso(true);
      setStatus("sin-captcha");
      return;
    }
    setStatus("sending");
    const result = await submitLead({ ...values, captcha }, { idioma: lang, plan }, fetch);
    if (result !== "error") {
      // Google Analytics cuenta solo lo que /api/lead guardó; lo del campo trampa (un bot) se ve igual, pero no cuenta.
      if (result === "ok") medirLead({ idioma: lang, plan });
      setValues(inicial);
      setStatus("ok");
    } else {
      // En error se conservan los datos para que la persona no tenga que reescribirlos.
      setStatus("error");
      setCaptcha("");
      setCaptchaKey((k) => k + 1);
    }
  };

  return (
    <section id="contacto" className="bg-mist py-20">
      <div className="mx-auto grid max-w-page gap-10 px-4 sm:px-6 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">
            <Puntos texto={t.titulo} />
          </h2>
          {/* Que todos los campos son obligatorios va aquí, antes del formulario, para que nadie se entere recién al enviar
              (WCAG 3.3.2), sin ocupar una línea dentro de la tarjeta. Los lectores de pantalla además lo anuncian en cada
              campo por su required. */}
          <p className="mt-4 max-w-md leading-relaxed text-ink">{t.texto}</p>
          <ul role="list" className="mt-6 space-y-3">
            <li>
              <a href={`mailto:${correoInfo}`} className="inline-flex items-center gap-3 font-medium text-navy hover:text-brand">
                <span data-glifo="@" className="glifo w-5 text-center text-xl leading-none text-brand" />
                {correoInfo}
                <AvisoCorreo />
              </a>
            </li>
            <li>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 font-medium text-navy hover:text-brand">
                <WhatsAppIcon className="h-5 w-5 text-[#25D366]" />
                WhatsApp {telefonoWhatsApp}
                <AvisoPestana />
              </a>
            </li>
          </ul>
        </div>

        {status === "ok" ? (
          <p ref={okRef} tabIndex={-1} role="status" className="self-start rounded-lg border border-line bg-white p-6 focus:outline-hidden">
            {t.ok}
          </p>
        ) : (
          <form noValidate onSubmit={onSubmit} onFocus={alEnfocar} className="relative grid gap-4 rounded-lg border border-line bg-white p-6">
            {/* relative: la caja invisible de Turnstile (Captcha.tsx) se posiciona sobre el formulario, fuera de la cuadrícula. */}
            {/* Dos campos por fila solo si el formulario tiene espacio: en celular va uno por fila, y entre 768 y 1023 px
                el formulario comparte el ancho con el texto y también va uno por fila. */}
            <div className={filaDoble}>{filaNombre.map(campo)}</div>
            <div className={filaDoble}>{filaContacto.map(campo)}</div>
            {campos.map(campo)}
            <div>
              <label htmlFor="pais" className="block text-sm font-medium">
                {t.campos.pais}
              </label>
              <select
                id="pais"
                name="pais"
                autoComplete="country-name"
                required
                value={values.pais}
                onChange={alCambiar}
                {...conAviso("pais")}
                className={campoClase}
              >
                <option value="" disabled>
                  {t.eligePais}
                </option>
                {paises.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              {aviso("pais")}
            </div>
            <input
              type="checkbox"
              name="botcheck"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
              checked={values.botcheck !== ""}
              onChange={(e) => setValues({ ...values, botcheck: e.target.checked ? "1" : "" })}
            />
            {/* La verificación (invisible) se carga cuando la persona empieza a llenar el formulario, no con la página. */}
            {enUso && (
              <Captcha
                key={`${lang}-${captchaKey}`}
                onToken={setCaptcha}
                fallback={
                  <>
                    {t.captchaFallo} {escribe}.
                  </>
                }
              />
            )}
            {/* Con la alternativa al lado: si la verificación de Cloudflare no pasa, la persona tiene otra vía ahí mismo. */}
            {status === "sin-captcha" && (
              <p role="alert" className="text-sm text-red-700">
                {t.sinCaptcha} {escribe}.
              </p>
            )}
            {status === "error" && (
              <p role="alert" className="text-sm text-red-700">
                {t.error} {escribe}.
              </p>
            )}
            {/* Aviso de aceptación justo antes del botón, para leerlo antes de enviar: toda solicitud enviada acepta la
                política. El enlace abre en otra pestaña para no perder lo que la persona ya escribió. */}
            <p className="text-sm text-ink">
              {t.acepto}{" "}
              <a href={PAGINAS.privacidad[lang]} target="_blank" rel="noopener" className={enlace}>
                {t.politica}
                <AvisoPestana />
              </a>{" "}
              {t.aceptoFin}
            </p>
            {/* Mientras se envía, aria-disabled y no disabled: el botón tiene el foco al enviar y, si pasara a disabled, el
                foco se iba al body; tras un error, quien usa teclado o lector de pantalla quedaba sin lugar en la página
                (WCAG 2.4.3). onSubmit ya ignora un segundo envío mientras status es "sending". */}
            <button type="submit" aria-disabled={status === "sending"} className={`${primaryButton} aria-disabled:cursor-default aria-disabled:opacity-60`}>
              {status === "sending" ? t.enviando : t.demo}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

export default ContactForm;
