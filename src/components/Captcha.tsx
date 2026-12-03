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

// Verificación con Cloudflare Turnstile: sin imágenes ni rompecabezas; en modo Managed casi siempre pasa sola y, si
// Cloudflare duda, pide marcar una casilla que se puede usar con teclado y lector de pantalla.
// Widget "Nildu landing - demo form" en la cuenta de Cloudflare de Nildu, para nildu.com, www.nildu.com y
// nildu-vet-connect.vercel.app. La llave del sitio es pública; la secreta está en Vercel (TURNSTILE_SECRET_KEY) y con
// ella la función /api/lead verifica el token. En localhost el widget real no carga, así que se usa la llave de prueba
// de Cloudflare, que siempre pasa (developers.cloudflare.com/turnstile/troubleshooting/testing/); el servidor de
// desarrollo usa la secreta de prueba que la acepta (vite-plugins/api-lead.ts).
const SITEKEY = ["localhost", "127.0.0.1"].includes(location.hostname) ? "1x00000000000000000000AA" : "0x4AAAAAAGawQD7CpKSlPkL4";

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
          sitekey: SITEKEY,
          language: lang,
          theme: "light",
          // flexible ocupa el ancho del formulario (mínimo 300 px); en pantallas más angostas se usa el compacto.
          size: box.current.offsetWidth < 300 ? "compact" : "flexible",
          callback: onToken,
          // Sin token válido no se envía: el formulario pide completar la verificación.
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
  // Alto del widget normal de Turnstile, para que el botón no salte cuando aparece.
  return <div ref={box} className="min-h-[65px]" />;
};

export default Captcha;
