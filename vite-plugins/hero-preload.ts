import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { HERO_SIZES, HERO_WIDTHS, heroFile } from "../src/lib/hero.ts";
import type { HeroLang } from "../src/lib/hero.ts";

// El build escribe el HTML de cada ruta ya armado (vite-plugins/prerender.ts), en el idioma de la ruta y con una vista:
// la página o, con VITE_COMING_SOON=1, "Próximamente". Ese HTML ya trae la imagen del hero (el elemento LCP de la
// landing) y el navegador la pide apenas la ve. Pero a veces lo que toca mostrar es otra cosa:
// - la URL trae un ?lang= que no es el idioma de la ruta (/?lang=en). En Vercel eso no llega aquí: una redirección lo
//   manda a la URL del idioma (vercel.json). Pasa en local (vite preview), donde main.tsx hace lo mismo sin recargar;
// - el build es de "Próximamente", pero la URL de Vercel (*.vercel.app) muestra el sitio completo.
// Ahí React pinta desde cero (main.tsx). Este script en línea, en el <head>, lo detecta antes de que se vea nada: oculta
// #root (clase nildu-espera, en src/index.css) para que no se vea un instante lo que no toca, y en la página de inicio
// (/ o /en) precarga el hero en el idioma que toca, que el HTML no trae.
// Repite la lógica de idiomaInicial() en src/lib/i18n.ts (?lang= y, si no, el idioma de la ruta, que es el del HTML) y
// la del "Próximamente" de main.tsx: si una cambia, cambiar la otra.
// Lee del HTML: nildu-idioma (el idioma del HTML), que escribe prerender.ts, y nildu-coming-soon y los srcset del hero,
// que escribe este plugin.
//
// Los srcset, que llevan los nombres con hash de Vite, van en <meta> fuera del script. Así el texto del script no
// cambia cuando cambian las imágenes, y su hash en el CSP de vercel.json (script-src 'sha256-...') tampoco.
// El script va en una sola línea para que los saltos de línea de Windows no le cambien el hash.
const SCRIPT = String.raw`(function(){var d=document,m=function(n){var e=d.querySelector('meta[name="nildu-'+n+'"]');return e&&e.getAttribute("content")},h=m("idioma");if(!h)return;var p=m("coming-soon")==="1",v=p&&/nildu\.com$/.test(location.hostname),l=new URLSearchParams(location.search).get("lang");if(l!=="es"&&l!=="en")l=h;if(l===h&&p===v)return;d.documentElement.classList.add("nildu-espera");if(v||!/^\/(en\/?)?$/.test(location.pathname))return;var s=m("hero-"+l);if(!s)return;var k=d.createElement("link");k.rel="preload";k.as="image";k.setAttribute("imagesrcset",s);k.setAttribute("imagesizes",m("hero-sizes"));k.setAttribute("fetchpriority","high");d.head.appendChild(k)})();`;

const SCRIPT_CSP = `'sha256-${createHash("sha256").update(SCRIPT).digest("base64")}'`;

const attr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function vercelCsp(root: string): string {
  const config = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")) as { headers?: { headers: { key: string; value: string }[] }[] };
  const header = config.headers?.flatMap((h) => h.headers).find((h) => h.key.toLowerCase() === "content-security-policy");
  return header?.value ?? "";
}

export function heroPreload(): Plugin {
  let root = process.cwd();
  let base = "/";
  let comingSoon = false;

  return {
    name: "nildu-hero-preload",
    apply: "build",
    configResolved(config) {
      root = config.root;
      base = config.base;
      comingSoon = config.env.VITE_COMING_SOON === "1";
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;

        // Sin el hash en el CSP, el navegador bloquea el script en producción: mejor que falle el build.
        const csp = vercelCsp(root);
        if (!csp.includes(SCRIPT_CSP)) {
          throw new Error(`hero-preload: agrega ${SCRIPT_CSP} a script-src en el Content-Security-Policy de vercel.json (el hash es del script en línea de vite-plugins/hero-preload.ts).`);
        }

        const assets = Object.values(ctx.bundle).filter((o) => o.type === "asset");
        const url = (name: string) => {
          const asset = assets.find((a) => (a.originalFileNames ?? []).some((f) => f.replace(/\\/g, "/").endsWith(`/hero/${name}`)));
          if (!asset) throw new Error(`hero-preload: no encontré ${name} en el build; revisa HERO_WIDTHS en src/lib/hero.ts y los imports de HeroSection.tsx.`);
          return base + asset.fileName;
        };
        const srcset = (lang: HeroLang) => HERO_WIDTHS.map((w) => `${url(heroFile(lang, w))} ${w}w`).join(", ");

        const tags = [
          "<!-- Precarga de la imagen del hero: vite-plugins/hero-preload.ts -->",
          `<meta name="nildu-hero-es" content="${attr(srcset("es"))}" />`,
          `<meta name="nildu-hero-en" content="${attr(srcset("en"))}" />`,
          `<meta name="nildu-hero-sizes" content="${attr(HERO_SIZES)}" />`,
          ...(comingSoon ? ['<meta name="nildu-coming-soon" content="1" />'] : []),
          `<script>${SCRIPT}</script>`,
        ];

        // Antes de la hoja de estilos: un script en línea que va después de un <link rel="stylesheet"> espera a que
        // baje el CSS, y la imagen empezaría a bajar más tarde.
        const viewport = /<meta name="viewport"[^>]*>/;
        if (!viewport.test(html)) throw new Error('hero-preload: no encontré <meta name="viewport"> en index.html.');
        return html.replace(viewport, (m) => [m, ...tags].join("\n    "));
      },
    },
  };
}
