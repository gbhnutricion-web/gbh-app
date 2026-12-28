// Duelo de Ovejas: todo texto que sale en pantalla tiene traducción en los tres idiomas, y las reglas cargan
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXTOS } from "../src/textosJuegoEn.js";
import de from "../src/i18n/de.js";
import fr from "../src/i18n/fr.js";
import { RACHA, creaPartida, sumaRacha } from "../src/dueloLogica.js";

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

// Los textos con números van en plantillas `${}` y el extractor no los ve: se nombran aquí
test("los textos de la racha están en los tres idiomas", () => {
  for (const s of ["¡Seguimos!", "Guardar puntos", "Sin gema · sales con # de vida", "¡# victorias seguidas!", "Total: #"]) {
    assert.ok(TEXTOS[s], "en: " + s); assert.ok(de[TEXTOS[s]], "de: " + s); assert.ok(fr[TEXTOS[s]], "fr: " + s);
  }
});
test("cada victoria seguida dobla el premio, perder no quita nada y el total no pasa del tope", () => {
  let n = 0; for (const [i, v] of [[0, 300], [1, 900], [2, 2100], [3, 4500]]) { n = sumaRacha(n, 300, true, i); assert.equal(n, v); }
  assert.equal(sumaRacha(4500, 90, false, 4), 4590);
  assert.equal(sumaRacha(9300, 440, true, 5), RACHA.tope);
});
test("en la racha se sale con la vida que quedaba y el rival con toda", () => {
  const p = creaPartida({ yo: "brasa", rival: "marea", vida: 37.5 });
  assert.equal(p.j[1].vida, 37.5); assert.equal(p.j[0].vida, 100);
  assert.equal(creaPartida({ yo: "brasa", rival: "marea" }).j[1].vida, 100);
});
