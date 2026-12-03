import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// public/robots.txt deja leer todo el sitio a los buscadores y a los asistentes de IA (sus grupos explícitos y User-agent:
// *): estas pruebas cuidan que un cambio no los bloquee sin querer.

const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url), "utf8");

// Grupos de robots.txt (RFC 9309): una o más líneas User-agent seguidas de sus reglas.
function gruposRobots(texto: string) {
  const grupos: { agentes: string[]; reglas: string[] }[] = [];
  let enReglas = true;
  for (const cruda of texto.split("\n")) {
    const linea = cruda.replace(/#.*/, "").trim();
    const [campo, ...resto] = linea.split(":");
    const valor = resto.join(":").trim();
    if (/^user-agent$/i.test(campo)) {
      if (enReglas) grupos.push({ agentes: [], reglas: [] });
      grupos[grupos.length - 1].agentes.push(valor.toLowerCase());
      enReglas = false;
    } else if (/^(allow|disallow)$/i.test(campo) && grupos.length) {
      grupos[grupos.length - 1].reglas.push(`${campo.toLowerCase()}: ${valor}`);
      enReglas = true;
    }
  }
  return grupos;
}

test("robots: los buscadores y los asistentes de IA pueden leer todo el sitio", () => {
  const grupos = gruposRobots(leer("public/robots.txt"));
  const agentes = ["googlebot", "bingbot", "oai-searchbot", "chatgpt-user", "claude-searchbot", "claude-user", "perplexitybot", "perplexity-user", "applebot", "*"];
  for (const agente of agentes) {
    const suyos = grupos.filter((g) => g.agentes.includes(agente));
    assert.ok(suyos.length > 0, `robots.txt no tiene un grupo para ${agente}`);
    for (const g of suyos) {
      assert.ok(g.reglas.includes("allow: /"), `${agente}: falta Allow: /`);
      assert.ok(!g.reglas.some((r) => r.startsWith("disallow: /")), `${agente} tiene un Disallow`);
    }
  }
});
