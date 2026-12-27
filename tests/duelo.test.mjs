// Duelo de Ovejas: todo texto que sale en pantalla tiene traducción en los tres idiomas, y las reglas cargan
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXTOS } from "../src/textosJuegoEn.js";
import de from "../src/i18n/de.js";
import fr from "../src/i18n/fr.js";

const lee = (f) => readFileSync(new URL("../src/" + f, import.meta.url), "utf8");
const cadenas = () => {
  const l = [];
  const duelo = lee("duelo.js"), comp = lee("DueloOvejas.jsx"), log = lee("dueloLogica.js");
  for (const m of duelo.matchAll(/(?<![\w.$])t\("([^"]*[A-Za-zÁ-ú]{2}[^"]*)"\)/g)) l.push(m[1]);
  for (const m of comp.matchAll(/(?<![\w.$])tx\("([^"]+)"/g)) l.push(m[1]);
  for (const m of log.matchAll(/(?:nombre|dice): "([^"]+)"/g)) l.push(m[1]);
  for (const m of duelo.matchAll(/s: "(¡[^"]+)"|\? "(¡[^"]+)" : "(¡[^"]+)"/g)) l.push(...m.slice(1).filter(Boolean));
  return [...new Set(l)];
};
test("cada texto del Duelo está en inglés, francés y alemán", () => {
  const l = cadenas(), falta = [];
  assert.ok(l.length >= 45, "solo " + l.length + " textos: el extractor se ha roto");
  for (const s of l) {
    const en = TEXTOS[s];
    if (en === undefined) { falta.push("en: " + s); continue; }
    if (de[en] === undefined && !NOMBRES.has(en)) falta.push("de: " + en);
    if (fr[en] === undefined && !NOMBRES.has(en)) falta.push("fr: " + en);
  }
  assert.deepEqual(falta, []);
});
const NOMBRES = new Set([]);
