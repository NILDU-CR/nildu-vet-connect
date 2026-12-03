import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN } from "./pricing.ts";
import { METADATOS, SITIO, cabecera, datosEstructurados, sitemap } from "./seo.ts";

const jsonLd = (html: string) => {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]) : null;
};
const tipos = (datos: { "@graph": { "@type": string }[] }) => datos["@graph"].map((n) => n["@type"]);

test("seo: títulos y descripciones con el largo que muestran los buscadores", () => {
  for (const [vista, idiomas] of Object.entries(METADATOS)) {
    for (const [lang, { titulo, descripcion }] of Object.entries(idiomas)) {
      assert.ok(titulo.length <= 66, `${vista} ${lang}: título de ${titulo.length} caracteres`);
      assert.ok(titulo.includes("Nildu"), `${vista} ${lang}: el título nombra a Nildu`);
      assert.ok(descripcion.length >= 70 && descripcion.length <= 160, `${vista} ${lang}: descripción de ${descripcion.length} caracteres`);
    }
  }
});

test("seo: nada que no podamos respaldar en títulos ni descripciones", () => {
  const prohibido = /\b(mejor|mejores|best|líder|leader|gratis|gratuit|free|clientes satisfechos|customers)\b|#1|n\.º ?1|reseñas|reviews|rating/i;
  for (const idiomas of Object.values(METADATOS)) for (const m of Object.values(idiomas)) assert.doesNotMatch(`${m.titulo} ${m.descripcion}`, prohibido);
});

test("seo: la página de inicio, canónica, con organización, sitio y software con los precios de la landing", () => {
  const html = cabecera({ vista: "inicio", pagina: "inicio", lang: "es", ruta: "/" });
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.nildu\.com\/" \/>/);
  assert.doesNotMatch(html, /noindex/);
  assert.match(html, /hreflang="es" href="https:\/\/www\.nildu\.com\/"/);
  assert.match(html, /hreflang="en" href="https:\/\/www\.nildu\.com\/en"/);
  assert.match(html, /hreflang="x-default" href="https:\/\/www\.nildu\.com\/"/);
  const datos = jsonLd(html);
  assert.equal(datos["@context"], "https://schema.org");
  assert.deepEqual(tipos(datos), ["Organization", "WebSite", "SoftwareApplication"]);
  const software = datos["@graph"][2];
  assert.equal(software.operatingSystem, "Web");
  assert.equal(software.applicationCategory, "BusinessApplication");
  assert.deepEqual(
    software.offers.map((o: { price: string; priceCurrency: string }) => `${o.price} ${o.priceCurrency}`),
    [`${PLAN.monthly} USD`, `${PLAN.annual} USD`],
  );
  for (const o of software.offers) assert.equal(o.priceSpecification.valueAddedTaxIncluded, true);
});

test("seo: el inicio en inglés es /en, canónica, con los datos en inglés y los enlaces a /en", () => {
  const html = cabecera({ vista: "inicio", pagina: "inicio", lang: "en", ruta: "/en" });
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.nildu\.com\/en" \/>/);
  assert.match(html, /hreflang="es" href="https:\/\/www\.nildu\.com\/"/);
  assert.match(html, /hreflang="en" href="https:\/\/www\.nildu\.com\/en"/);
  assert.match(html, /<title>Cloud Veterinary Practice Management Software · Nildu<\/title>/);
  assert.match(html, /og:url" content="https:\/\/www\.nildu\.com\/en"/);
  assert.match(html, /og:locale" content="en_US"/);
  const datos = jsonLd(html);
  const software = datos["@graph"][2];
  assert.equal(software.url, SITIO + "/en");
  for (const o of software.offers) assert.equal(o.url, SITIO + "/en#precios");
  assert.deepEqual(datos["@graph"][1].inLanguage, ["es", "en"]);
  const es = jsonLd(cabecera({ vista: "inicio", pagina: "inicio", lang: "es", ruta: "/" }))["@graph"][2];
  assert.equal(es.url, SITIO + "/");
  for (const o of es.offers) assert.equal(o.url, SITIO + "/#precios");
});

test("seo: el software declara lo que cumple con Hacienda, igual que el módulo de Facturación", () => {
  const funciones = (lang: "es" | "en") =>
    (datosEstructurados("inicio", lang) as { "@graph": { featureList?: string[] }[] })["@graph"][2].featureList!.join(" | ");
  assert.match(funciones("es"), /versión 4\.4/);
  assert.match(funciones("es"), /CABYS/);
  assert.match(funciones("es"), /SINPE Móvil/);
  assert.match(funciones("es"), /colones o en dólares con el tipo de cambio del Banco Central \(BCCR\)/);
  assert.match(funciones("en"), /version 4\.4/);
  assert.match(funciones("en"), /CABYS/);
  assert.match(funciones("en"), /SINPE Móvil/);
  assert.match(funciones("en"), /colones or US dollars at the Central Bank of Costa Rica \(BCCR\) exchange rate/);
});

test("seo: nunca calificaciones ni reseñas en los datos estructurados", () => {
  for (const vista of ["inicio", "proximamente"] as const) {
    for (const lang of ["es", "en"] as const) {
      const texto = JSON.stringify(datosEstructurados(vista, lang));
      assert.doesNotMatch(texto, /aggregateRating|"review"|ratingValue/);
    }
  }
});

test("seo: las páginas con URL por idioma se declaran entre sí con hreflang", () => {
  const html = cabecera({ vista: "soporte", pagina: "soporte", lang: "en", ruta: "/support" });
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.nildu\.com\/support" \/>/);
  assert.match(html, /hreflang="es" href="https:\/\/www\.nildu\.com\/soporte"/);
  assert.match(html, /hreflang="en" href="https:\/\/www\.nildu\.com\/support"/);
  assert.match(html, /hreflang="x-default" href="https:\/\/www\.nildu\.com\/soporte"/);
  assert.match(html, /<title>Support · Nildu<\/title>/);
  assert.match(html, /og:locale" content="en_US"/);
  assert.equal(jsonLd(html), null);
});

test("seo: con Próximamente solo se indexa el inicio, sin precios", () => {
  const inicio = cabecera({ vista: "proximamente", pagina: "inicio", lang: "es", ruta: "/" });
  assert.match(inicio, /<link rel="canonical" href="https:\/\/www\.nildu\.com\/" \/>/);
  assert.deepEqual(tipos(jsonLd(inicio)), ["Organization", "WebSite"]);
  // Las demás rutas, /en incluida, muestran "Próximamente" en su idioma y no se indexan.
  for (const [pagina, lang, ruta] of [["soporte", "es", "/soporte"], ["inicio", "en", "/en"], ["terminos", "en", "/terms"]] as const) {
    const html = cabecera({ vista: "proximamente", pagina, lang, ruta });
    assert.match(html, /<meta name="robots" content="noindex" \/>/, ruta);
    assert.doesNotMatch(html, /canonical|hreflang|ld\+json/, ruta);
  }
  assert.match(cabecera({ vista: "proximamente", pagina: "inicio", lang: "en", ruta: "/en" }), /<title>Nildu, veterinary software · Coming soon<\/title>/);
});

test("seo: el sitemap lleva solo lo que se puede indexar", () => {
  const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs(sitemap(true)), [`${SITIO}/`]);
  const publicado = sitemap(false);
  assert.deepEqual(
    locs(publicado).map((u) => u.slice(SITIO.length)),
    ["/", "/en", "/terminos", "/terms", "/privacidad", "/privacy", "/soporte", "/support", "/accesibilidad", "/accessibility"],
  );
  assert.match(publicado, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.equal((publicado.match(/hreflang="x-default"/g) ?? []).length, 10, "cada URL declara sus dos idiomas y x-default");
  assert.equal((sitemap(true).match(/hreflang/g) ?? []).length, 0);
});

test("seo: el JSON-LD no puede cerrar el <script>", () => {
  const html = cabecera({ vista: "inicio", pagina: "inicio", lang: "en", ruta: "/en" });
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
  assert.doesNotMatch(json, /</);
});
