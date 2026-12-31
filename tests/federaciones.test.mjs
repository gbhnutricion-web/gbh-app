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
test("buscador de país: sin acentos ni mayúsculas, en tres idiomas y por el nombre de la federación", () => {
  const trozo = src.slice(src.indexOf("const SUELTAS"), src.indexOf("export default function")).replace(/export /g, "");
  const lista = [...src.matchAll(/\{ id: "([^"]+)", pais: "([^"]+)", nombre: "([^"]+)"(?:[^\n]*tambien: "([^"]+)")?/g)].map((m) => ({ id: m[1], pais: m[2], nombre: m[3], tambien: m[4] }));
  const pais = (f) => f.id.slice(0, 2), de = (l) => (f) => new Intl.DisplayNames([l], { type: "region" }).of(pais(f).toUpperCase());
  const busca = new Function("pais", trozo + ";return buscarFederacion")(pais);
  const ids = (q, l = "es") => busca(lista, q, de(l)).map((f) => f.id);
  assert.deepEqual(ids("TURQUIA"), ["tr"]); assert.deepEqual(ids(" hungria "), ["hu"]); assert.deepEqual(ids("belg"), ["be-fr", "be-vl"]);
  assert.deepEqual(ids("Schweiz", "de"), ["ch"]); assert.deepEqual(ids("Switzerland", "de"), ["ch"]); assert.deepEqual(ids("Suiza", "de"), ["ch"]);
  assert.deepEqual(ids("holanda"), ["nl"]); assert.deepEqual(ids("England"), ["gb"]); assert.deepEqual(ids("lyftinga"), ["is"]); assert.deepEqual(ids("lyftning"), []);
  assert.deepEqual(ids("  "), []); assert.deepEqual(ids("."), []); assert.deepEqual(ids("japon"), []);
  lista.forEach((f) => ["es", "en", "de", "fr", "pt", "sv", "fi", "it"].forEach((l) => assert.ok(ids(de(l)(f), l).includes(f.id), `${l} ${f.id}`)));
});
test("cambiar de federación: tira de logos arriba y, debajo, el botón que abre buscador y lista en una ventana con ✕", () => {
  const orden = ["data-tira-federaciones", "data-abrir-buscador", "data-cerrar-paises", "<form data-busca-federacion", "halladas.map"].map((t) => src.indexOf(t)); assert.ok(orden[0] > 0); assert.deepEqual(orden, orden.slice().sort((p, q) => p - q)); assert.match(src, /abierto && createPortal\(/); assert.match(src, /<Atras cerrar=\{cerrar\}/); assert.match(src, /data-cerrar-paises onClick=\{cerrar\}/); assert.match(src, /localeCompare\(nombre\(b\), idiomaApp\(\)\)/);
  assert.doesNotMatch(src, /scrollSnap|gbh-fed-tira/);
});
const huso = new Function(lee("src/federacionPorHuso.js").replace(/export /g, "") + ";return { HUSOS, paisDelHuso, federacionesDelHuso }")();
const lista = ids.map((id) => ({ id })), deHuso = (z) => huso.federacionesDelHuso(lista, z).map((f) => f.id);
test("federación según el huso: una, las dos belgas o ninguna", () => {
  assert.deepEqual(deHuso("Europe/Madrid"), ["es"]); assert.deepEqual(deHuso("Atlantic/Canary"), ["es"]); assert.deepEqual(deHuso("Europe/Dublin"), ["ie"]);
  assert.deepEqual(deHuso("America/Argentina/Ushuaia"), ["ar"]); assert.deepEqual(deHuso("Europe/Brussels"), ["be-fr", "be-vl"]);
  for (const z of ["Asia/Tokyo", "UTC", "Etc/GMT-1", "Europe/Andorra", "", null]) assert.deepEqual(deHuso(z), [], String(z));
});
test("cada país de la lista tiene husos, sin repetir, y el navegador los devuelve con un nombre que conocemos", () => {
  new Set(ids.map((i) => i.slice(0, 2))).forEach((c) => assert.ok(huso.HUSOS[c]?.length, c));
  const todos = Object.values(huso.HUSOS).flat(); assert.equal(new Set(todos).size, todos.length);
  for (const [c, zs] of Object.entries(huso.HUSOS)) zs.forEach((z) => assert.equal(huso.paisDelHuso(new Intl.DateTimeFormat("en", { timeZone: z }).resolvedOptions().timeZone), c, z));
});
test("la propuesta no pisa a quien ya eligió ni a quien tiene marcas, y se guarda antes de traerlas", () => {
  const h = lee("src/Halterofilia.jsx");
  assert.match(h, /datos && !guardada && !filas\.length \? federacionesDelHuso/); assert.match(h, /fed = guardada \|\| propuesta/); assert.match(h, /if \(f === guardada\) return/);
  assert.ok(h.indexOf('ruta === "importar" && propuesta') < h.indexOf("return marcasFed(ruta, cuerpo)")); assert.match(h, /pedir=\{conFed\}/);
  assert.doesNotMatch(h, /eres miembro|dado de alta|you are a member/i);
  for (const l of ["de", "fr", "pt", "sv", "fi", "it"]) assert.ok(lee(`src/i18n/${l}.js`).includes('"Based on your country":'), l);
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
