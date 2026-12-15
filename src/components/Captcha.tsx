import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";

type TurnstileOpciones = {
  sitekey: string;
  language: string;
  theme: "light";
  size: "flexible" | "compact";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "timeout-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: TurnstileOpciones) => string; remove: (id: string) => void };
    onTurnstileLoad?: () => void;
  }
}

// Verificación con Cloudflare Turnstile en modo Invisible (desde el 2 dic 2026): corre por detrás, sin recuadro,
// imágenes, rompecabezas ni casillas, y la persona no tiene que hacer nada. Antes estaba en modo Managed, cuyo recuadro
// tenía los enlaces "Privacidad" y "Ayuda" de Cloudflare demasiado pequeños (WCAG 2.5.8). El modo se cambia en
// Cloudflare, no aquí; el modo Invisible obliga a citar el Turnstile Privacy Addendum en /privacidad.
// Widget "Nildu landing - demo form" en la cuenta de Cloudflare de Nildu, para nildu.com, www.nildu.com,
// nildu-vet-connect.vercel.app y nildu-vet-connect-qa.vercel.app (la dirección fija de QA, rama qa). La llave del sitio
// es pública; la secreta está en Vercel (TURNSTILE_SECRET_KEY) y con ella la función /api/lead verifica el token. En localhost el widget real no carga, así que se usa la llave de prueba
// invisible de Cloudflare, que siempre pasa (developers.cloudflare.com/turnstile/troubleshooting/testing/); el servidor
// de desarrollo usa la secreta de prueba que la acepta (vite-plugins/api-lead.ts).
// Es una función y no una constante: este archivo también se carga en el build, en Node, donde no hay location.
const sitekey = () => (["localhost", "127.0.0.1"].includes(location.hostname) ? "1x00000000000000000000BB" : "0x4AAAAAAGawQD7CpKSlPkL4");

let ready: Promise<void> | null = null;

// El script de Turnstile se carga una sola vez, la primera vez que se monta el widget.
function cargarTurnstile(): Promise<void> {
  ready ??= new Promise((resolve, reject) => {
    window.onTurnstileLoad = () => resolve();
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";
    script.async = true;
    script.onerror = () => {
      ready = null;
      reject(new Error("Turnstile no cargó"));
    };
    document.head.appendChild(script);
  });
  return ready;
}

type CaptchaProps = { onToken: (token: string) => void; fallback: ReactNode };

// Para pedir un token nuevo (por ejemplo, después de un envío fallido) o cambiar de idioma, el padre lo vuelve a montar con otra `key`.
const Captcha = ({ onToken, fallback }: CaptchaProps) => {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [lang] = useLang();

  useEffect(() => {
    let alive = true;
    let widget: string | undefined;
    cargarTurnstile().then(
      () => {
        if (!alive || !box.current || !window.turnstile) return;
        widget = window.turnstile.render(box.current, {
          sitekey: sitekey(),
          language: lang,
          theme: "light",
          // En modo Invisible no se usa; queda por si el widget vuelve a un modo visible: flexible ocupa el ancho del
          // formulario (mínimo 300 px) y en pantallas más angostas se usa el compacto.
          size: box.current.offsetWidth < 300 ? "compact" : "flexible",
          callback: onToken,
          // Sin token válido no se envía: el formulario pide esperar y volver a enviar, o escribir por otra vía.
          "expired-callback": () => onToken(""),
          "timeout-callback": () => onToken(""),
          "error-callback": () => onToken(""),
        });
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
      if (widget) window.turnstile?.remove(widget);
    };
  }, [onToken, lang]);

  if (failed) return <p className="text-sm text-ink">{fallback}</p>;
  // Fuera del flujo (absolute, sobre el formulario, que es relative): en modo Invisible Turnstile no muestra nada, pero
  // como fila de la cuadrícula del formulario la caja vacía sumaba otro gap-4 y el aviso y el botón bajaban 16 px al
  // empezar a llenarlo. Si el widget volviera a un modo visible, quitar absolute y poner min-h-[65px], para que el
  // recuadro ocupe su lugar y el botón no salte al aparecer.
  return <div ref={box} className="absolute inset-x-0 top-0" />;
};

export default Captcha;
