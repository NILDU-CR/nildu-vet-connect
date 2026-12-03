import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAGINAS, idiomaDeRuta, paginaDeRuta, rutaEnIdioma, rutasPublicadas, urlEnIdioma, vistaDeRuta } from "./rutas.ts";

test("rutas: cada ruta dice su idioma", () => {
  for (const ruta of ["/", "/terminos", "/privacidad", "/soporte", "/accesibilidad", "/ayuda"]) assert.equal(idiomaDeRuta(ruta), "es", ruta);
  for (const ruta of ["/en", "/en/", "/terms", "/privacy", "/support", "/accessibility", "/accessibility/", "/help"]) assert.equal(idiomaDeRuta(ruta), "en", ruta);
  assert.equal(idiomaDeRuta("/no-existe"), null);
  assert.equal(idiomaDeRuta("/es"), null);
});

test("rutas: al cambiar de idioma, la misma página en el otro idioma", () => {
  assert.equal(rutaEnIdioma("/", "en"), "/en");
  assert.equal(rutaEnIdioma("/en", "es"), "/");
  assert.equal(rutaEnIdioma("/terminos", "en"), "/terms");
  assert.equal(rutaEnIdioma("/privacy", "es"), "/privacidad");
  assert.equal(rutaEnIdioma("/support", "es"), "/soporte");
  assert.equal(rutaEnIdioma("/accesibilidad", "en"), "/accessibility");
  assert.equal(rutaEnIdioma("/accessibility", "en"), "/accessibility");
  assert.equal(rutaEnIdioma("/help", "es"), "/soporte");
  assert.equal(rutaEnIdioma("/no-existe", "en"), null);
});

test("rutas: la URL en un idioma lleva la ruta de ese idioma, sin ?lang= y con lo demás igual", () => {
  const sitio = "https://www.nildu.com";
  assert.equal(urlEnIdioma(`${sitio}/`, "en"), `${sitio}/en`);
  assert.equal(urlEnIdioma(`${sitio}/?lang=en`, "en"), `${sitio}/en`);
  assert.equal(urlEnIdioma(`${sitio}/en?lang=en#precios`, "es"), `${sitio}/#precios`);
  assert.equal(urlEnIdioma(`${sitio}/terminos?lang=en&utm_source=x`, "en"), `${sitio}/terms?utm_source=x`);
  assert.equal(urlEnIdioma(`${sitio}/privacy`, "en"), `${sitio}/privacy`);
  assert.equal(urlEnIdioma(`${sitio}/no-existe?lang=en`, "en"), `${sitio}/no-existe`);
});

test("rutas: cada ruta, con o sin barra final, es de su página; las desconocidas no son de ninguna", () => {
  assert.equal(paginaDeRuta("/"), "inicio");
  assert.equal(paginaDeRuta("/en"), "inicio");
  assert.equal(paginaDeRuta("/terminos"), "terminos");
  assert.equal(paginaDeRuta("/terms"), "terminos");
  assert.equal(paginaDeRuta("/privacy/"), "privacidad");
  assert.equal(paginaDeRuta("/support"), "soporte");
  assert.equal(paginaDeRuta("/ayuda"), "soporte");
  assert.equal(paginaDeRuta("/accessibility"), "accesibilidad");
  assert.equal(paginaDeRuta("/precios"), null);
});

test("rutas: con Próximamente todas las rutas lo muestran; si no, su página, y una desconocida el inicio", () => {
  assert.equal(vistaDeRuta("/soporte", true), "proximamente");
  assert.equal(vistaDeRuta("/", true), "proximamente");
  assert.equal(vistaDeRuta("/en", true), "proximamente");
  assert.equal(vistaDeRuta("/soporte", false), "soporte");
  assert.equal(vistaDeRuta("/en", false), "inicio");
  assert.equal(vistaDeRuta("/no-existe", false), "inicio");
});

test("rutas: las rutas publicadas son una por página e idioma, sin repetir, en el idioma que dice la ruta", () => {
  const publicadas = rutasPublicadas();
  assert.deepEqual(
    publicadas.map((r) => `${r.ruta} ${r.pagina} ${r.lang}`),
    [
      "/ inicio es",
      "/en inicio en",
      "/terminos terminos es",
      "/terms terminos en",
      "/privacidad privacidad es",
      "/privacy privacidad en",
      "/soporte soporte es",
      "/support soporte en",
      "/accesibilidad accesibilidad es",
      "/accessibility accesibilidad en",
    ],
  );
  for (const r of publicadas) assert.equal(idiomaDeRuta(r.ruta), r.lang);
});

type Redireccion = { source: string; destination: string; permanent?: boolean; has?: { type: string; key?: string; value?: unknown }[] };

test("rutas: vercel.json manda cada URL vieja con ?lang= a la del idioma, y ninguna ruta publicada se redirige sin más", () => {
  const vercel = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")) as { redirects: Redireccion[] };
  const conLang = vercel.redirects.filter((r) => r.has?.some((h) => h.type === "query" && h.key === "lang"));
  const esperadas = Object.values(PAGINAS).flatMap((urls) => [
    `${urls.es}?lang=en → ${urls.en}`,
    `${urls.en}?lang=es → ${urls.es}`,
  ]);
  assert.deepEqual(conLang.map((r) => `${r.source}?lang=${r.has![0].value} → ${r.destination}`).sort(), esperadas.sort());
  for (const r of conLang) {
    assert.equal(r.permanent, true, `${r.source}: permanente (308), la URL con ?lang= ya no se usa`);
    assert.equal(r.has!.length, 1);
  }
  // /terms y /privacy eran redirecciones a /terminos y /privacidad: ahora son páginas.
  const publicadas = new Set(rutasPublicadas().map((r) => r.ruta));
  for (const r of vercel.redirects) if (!r.has) assert.ok(!publicadas.has(r.source), `${r.source} es una página publicada y se redirige siempre`);
});
