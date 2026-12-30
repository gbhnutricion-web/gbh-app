// Selector de federaciones: ids válidos para la base, logo presente y bandera dibujada para cada país e idioma.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const src = lee("src/Federaciones.jsx"), des = lee("src/Desplegable.jsx"), capa = lee("src/i18n/capa.js");
const ids = [...src.matchAll(/\{ id: "([^"]+)", pais/g)].map((m) => m[1]);
const dibujadas = new Set([...des.matchAll(/\b([a-z]{2}): \[/g)].map((m) => m[1]).concat("gb", "ch"));

test("ids únicos y con el formato que admite la base", () => {
  assert.ok(ids.length >= 17); assert.equal(new Set(ids).size, ids.length);
  ids.forEach((i) => assert.match(i, /^[a-z]{2}(-[a-z]{2})?$/));
});
test("solo España importa historial", () => assert.equal(src.match(/lista: true/g).length, 1));
test("cada logo existe", () => {
  [...src.matchAll(/w\("([^"]+)"\)/g)].forEach((m) => assert.ok(existsSync(new URL(`../public/haltero/${m[1]}.webp`, import.meta.url)), m[1]));
  assert.ok(existsSync(new URL("../public/haltero/dk.svg", import.meta.url)));
});
test("hay bandera para cada país y cada idioma", () => {
  ids.forEach((i) => assert.ok(dibujadas.has(i.slice(0, 2)), i));
  [...capa.matchAll(/code: "([a-z]{2})", flag/g)].forEach(([, c]) => assert.ok(dibujadas.has({ en: "gb", sv: "se" }[c] || c), c));
});
test("los logos solo salen sin federación elegida o al cambiarla, y sus textos están en los seis idiomas", () => {
  const h = lee("src/Halterofilia.jsx");
  assert.match(h, /\(!laFed \|\| eligiendo\) && <Federaciones/); assert.match(h, /data-cambiar-federacion/);
  for (const l of ["de", "fr", "pt", "sv", "fi", "it"]) for (const t of ["Change federation", "Keep the one I have"]) assert.ok(lee(`src/i18n/${l}.js`).includes(`"${t}":`), l);
});
test("condición de la RFEH: origen de los datos y sin patrocinio ni colaboración, en todos los idiomas", () => {
  const h = lee("src/Halterofilia.jsx"), k = h.match(/data-nota-fed[^\n]*en \? "([^"]+)" : "([^"]+)"/);
  assert.match(k[2], /web de la Real Federación.*parte pública.*no está patrocinada.*ni es una colaboración/);
  for (const l of ["de", "fr", "pt", "sv", "fi", "it"]) assert.ok(lee(`src/i18n/${l}.js`).includes(`"${k[1]}":`), l);
});
test("textos nuevos en los seis diccionarios", () => {
  const t = [...(src + des).matchAll(/en \? "([A-Z][^"]+)"/g)].map((m) => m[1]);
  for (const l of ["de", "fr", "pt", "sv", "fi", "it"]) { const d = lee(`src/i18n/${l}.js`); t.forEach((x) => assert.ok(d.includes(`"${x}":`), `${l}: ${x}`)); }
});
test("los logos se deslizan como el selector de programación: centrados y sin flechas", () => {
  assert.match(src, /scrollSnapType: "x mandatory"/); assert.match(src, /scrollSnapAlign: "center"/);
  assert.doesNotMatch(src, /Previous|Anterior|flecha/);
});
