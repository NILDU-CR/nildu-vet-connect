import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import type { Plugin, ResolvedConfig } from "vite";

// Escribe el HTML de cada ruta ya armado, al final de `pnpm build`. Sin esto todas las rutas servían el mismo
// index.html con un <div id="root"> vacío: los buscadores que no corren JavaScript veían una página en blanco, todas
// las rutas declaraban el título, la descripción y la URL canónica de la página de inicio, y el hero se pintaba recién
// cuando el JS había bajado y corrido.
//
// Cómo funciona, sin dependencias nuevas (react-dom/server ya viene con react-dom):
// 1. Termina el build del navegador (dist/).
// 2. Un segundo build, de servidor, compila src/entry-server.tsx a dist-ssr/ con la misma configuración, así las
//    imágenes salen con los mismos nombres con hash que en dist/.
// 3. Por cada ruta de rutasPublicadas() (src/lib/rutas.ts): React arma el HTML de #root, src/lib/seo.ts el <head>, y
//    todo se escribe sobre dist/index.html: dist/index.html para /, dist/en.html para /en, dist/soporte.html para
//    /soporte, etc. Vercel sirve /en desde en.html y /soporte desde soporte.html por cleanUrls (vercel.json).
// 4. dist/sitemap.xml. dist-ssr/ se borra.
//
// Con VITE_COMING_SOON=1, cada ruta lleva el HTML de "Próximamente" (lo que muestra www.nildu.com), no el de la
// landing, en el idioma de la ruta: así nada de la landing queda en el HTML de nildu.com antes del lanzamiento, ni se
// indexa. Solo la página de inicio en español (/) se puede indexar y el sitemap lleva solo esa URL. En la URL de Vercel, que muestra el sitio completo, React
// pinta la página desde cero (main.tsx), como antes.
//
// En el navegador, main.tsx hidrata ese HTML si es el que toca mostrar, y si no, pinta desde cero (ver hero-preload.ts).

type ServidorPrerender = {
  renderizar: (vista: string, lang: string) => string;
  rutasPublicadas: () => { ruta: string; pagina: string; lang: string }[];
  cabecera: (o: { vista: string; pagina: string; lang: string; ruta: string }) => string;
  sitemap: (proximamente: boolean) => string;
};

const ENTRADA = "src/entry-server.tsx";

/** Reemplaza en el HTML y falla el build si no encontró lo que tenía que reemplazar. */
function reemplazar(html: string, buscar: string | RegExp, por: (encontrado: string) => string, que: string): string {
  const esta = typeof buscar === "string" ? html.includes(buscar) : buscar.test(html);
  if (!esta) throw new Error(`prerender: no encontré ${que} en dist/index.html.`);
  return html.replace(buscar, por);
}

const archivoDeRuta = (ruta: string) => (ruta === "/" ? "index.html" : `${ruta.slice(1)}.html`);

export function prerender(): Plugin {
  let config: ResolvedConfig;

  return {
    name: "nildu-prerender",
    // Solo en el build del navegador; el build de servidor que lanza este plugin no lo vuelve a correr.
    apply: (_config, env) => env.command === "build" && !env.isSsrBuild,
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle: {
      sequential: true,
      order: "post",
      async handler() {
        const raiz = config.root;
        const salida = resolve(raiz, config.build.outDir);
        const servidorDir = resolve(raiz, "dist-ssr");
        const proximamente = config.env.VITE_COMING_SOON === "1";

        // Vercel tiene que servir /soporte desde soporte.html: eso lo hace cleanUrls.
        const vercel = JSON.parse(await readFile(join(raiz, "vercel.json"), "utf8")) as { cleanUrls?: boolean };
        if (vercel.cleanUrls !== true) throw new Error('prerender: vercel.json necesita "cleanUrls": true para servir /soporte desde soporte.html.');

        await build({
          configFile: config.configFile,
          root: raiz,
          mode: config.mode,
          logLevel: "warn",
          build: { ssr: ENTRADA, outDir: servidorDir, emptyOutDir: true, copyPublicDir: false, minify: false },
        });

        const servidor = (await import(pathToFileURL(join(servidorDir, "entry-server.js")).href)) as ServidorPrerender;
        const plantilla = await readFile(join(salida, "index.html"), "utf8");
        const escritos: string[] = [];

        for (const { ruta, pagina, lang } of servidor.rutasPublicadas()) {
          const vista = proximamente ? "proximamente" : pagina;
          // Lo que el script en línea del <head> necesita saber del HTML (vite-plugins/hero-preload.ts): va antes que él.
          const marcas = [`<meta name="nildu-idioma" content="${lang}" />`];
          // React pone al principio un <link rel="preload"> por cada imagen que ve (los logos, el hero). Salen de #root, que
          // queda solo con lo que React hidrata. Al <head> va solo el del hero (fetchPriority="high", el elemento LCP); los
          // de los logos sobran, porque el <img> ya está en el HTML, y el del pie competía con el hero.
          const armado = servidor.renderizar(vista, lang);
          const precargas = armado.match(/^(?:<link rel="preload"[^>]*\/>)+/)?.[0] ?? "";
          const cuerpo = armado.slice(precargas.length);
          const hero = (precargas.match(/<link[^>]*\/>/g) ?? []).filter((l) => l.includes('fetchPriority="high"'));
          const cabeza = [servidor.cabecera({ vista, pagina, lang, ruta }), ...hero].join("\n    ");
          let html = plantilla;
          html = reemplazar(html, /<html lang="[^"]*">/, () => `<html lang="${lang}">`, '<html lang="…">');
          html = reemplazar(html, /<meta name="viewport"[^>]*>/, (m) => [m, ...marcas].join("\n    "), '<meta name="viewport">');
          html = reemplazar(html, /<title>[^<]*<\/title>\s*/, () => "", "<title>");
          html = reemplazar(html, "<!--nildu-seo-->", () => cabeza, "<!--nildu-seo-->");
          // El aviso de "necesita JavaScript" sobra: el HTML ya muestra la página.
          html = reemplazar(html, /\s*<!-- Sin JavaScript[\s\S]*?<\/noscript>/, () => "", "el <noscript>");
          html = reemplazar(html, '<div id="root"></div>', () => `<div id="root" data-vista="${vista}" data-lang="${lang}">${cuerpo}</div>`, '<div id="root">');

          const archivo = join(salida, archivoDeRuta(ruta));
          await mkdir(dirname(archivo), { recursive: true });
          await writeFile(archivo, html);
          escritos.push(`${ruta} → ${archivoDeRuta(ruta)} (${vista}, ${lang})`);
        }

        await writeFile(join(salida, "sitemap.xml"), servidor.sitemap(proximamente));
        await rm(servidorDir, { recursive: true, force: true });

        config.logger.info(`\nprerender${proximamente ? ' ("Próximamente")' : ""}:\n  ${escritos.join("\n  ")}\n  sitemap.xml`);
      },
    },
  };
}
