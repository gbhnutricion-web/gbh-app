// Selector de federaciones: ids válidos para la base, logo presente y bandera dibujada para cada país e idioma.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const src = lee("src/Federaciones.jsx"), des = lee("src/Desplegable.jsx"), capa = lee("src/i18n/capa.js");
const ids = [...src.matchAll(/\{ id: "([^"]+)", pais/g)].map((m) => m[1]);
const dibujadas = new Set([...des.matchAll(/\b([a-z]{2}): \[/g)].map((m) => m[1]).concat("gb", "ch"));

test("ids únicos y con el formato que admite la base", () => {
  assert.ok(ids.length >= 22); assert.equal(new Set(ids).size, ids.length);
  ids.forEach((i) => assert.match(i, /^[a-z]{2}(-[a-z]{2})?$/));
});
test("solo España importa historial", () => assert.equal(src.match(/lista: true/g).length, 1));
test("logo a color solo con el visto bueno de la federación: hoy, España", () => {
  assert.deepEqual([...src.matchAll(/\{ id: "([^"]+)"[^\n]*aprobada: true/g)].map((m) => m[1]), ["es"]);
  assert.match(src, /filter: f\.aprobada \? "none" : "grayscale\(1\)"/);
});
test("cada logo existe", () => {
  [...src.matchAll(/w\("([^"]+)"\)/g)].forEach((m) => assert.ok(existsSync(new URL(`../public/haltero/${m[1]}.webp`, import.meta.url)), m[1]));
  for (const c of ["dk", "pl"]) assert.ok(existsSync(new URL(`../public/haltero/${c}.svg`, import.meta.url)), c);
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
test("marcas por nombre: solo si el servidor la abre, con confirmación antes de traer y sin teclear marcas", () => {
  const h = lee("src/Halterofilia.jsx"), b = lee("src/BuscaMarcas.jsx"), app = lee("src/App.jsx");
  assert.match(h, /abierta = porNombre && !!abiertas\?\.includes\(fed\)/); assert.match(h, /\{abierta && !eligiendo && <BuscaMarcas/);
  assert.match(app, /rpc=\{sbPinRpc\} marcasFed=\{marcasFed\}/); assert.match(app, /\/haltero\/\$\{ruta\}/);
  assert.ok(b.indexOf('hacer("importar", { id: ficha.id }') > 0); assert.match(b, /<Atras nivel=\{NIVEL_DETALLE\} cerrar=\{volver\}/);
  assert.equal(b.match(/<input/g).length, 1);                     // el nombre, y nada más
  assert.match(b, /not sponsored by it and is not a collaboration/);
  const t = [...b.matchAll(/en \? "([A-Z][^"]+)"/g)].map((m) => m[1]).concat("Bring your official results to see them here.", "Search my results");
  assert.ok(t.length > 18);
  for (const l of ["de", "fr", "pt", "sv", "fi", "it"]) { const d = lee(`src/i18n/${l}.js`); t.forEach((x) => assert.ok(d.includes(`"${x}":`), `${l}: ${x}`)); }
});
