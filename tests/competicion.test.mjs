// 🏆 Mi próxima competición (29-dic-2026): qué se propone, cuándo y a quién. Datos inventados.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { avisoCompeticion, estadoCompeticion, trazaCompeticion, categoriaVigente, sumaDias } from "../src/competicion.js";
import de from "../src/i18n/de.js";
import fr from "../src/i18n/fr.js";

const HOY = "2027-03-06";
const HOMBRES = ["60", "65", "70", "75", "85", "95", "110", "+110"], MUJERES = ["49", "53", "57", "61", "69", "77", "86", "+86"]; // IWF, desde el 1-ago-2026
const v = (dias, extra = {}, compe = {}, kg = 86) => ({ ok: true, activo: true, hoy: HOY, adulto: true, plan: "standard", dieta: "Simple", sexo: "M", categorias: HOMBRES, tdee: 2900,
  pesos: kg == null ? [] : [{ f: sumaDias(HOY, -20), kg: kg + 0.6 }, { f: HOY, kg }],
  competicion: { fecha: sumaDias(HOY, dias), categoria: "85", limite: 85, nombre: null, respuesta: null, dieta_anterior: null, descarga_desde: null, prorroga: null, cerrada: false, creada: HOY, ...compe }, ...extra });
const tipo = (...a) => avisoCompeticion(v(...a))?.tipo ?? null;
const ACTIVA = [{ dieta: "Descarga" }, { respuesta: "si", dieta_anterior: "Simple", descarga_desde: HOY }];

test("a más de dos semanas no se dice nada; a 14 días se propone la Descarga", () => {
  assert.equal(tipo(15), null); assert.equal(tipo(14), "descarga"); assert.equal(avisoCompeticion(v(14)).modo, "activar");
});
test("un «no» no se vuelve a preguntar", () => assert.equal(tipo(10, {}, { respuesta: "no" }), null));
test("sin pesaje de esta semana, primero pesarse", () => {
  assert.equal(tipo(14, {}, {}, null), "pesate"); assert.equal(tipo(14, { pesos: [{ f: sumaDias(HOY, -8), kg: 86 }] }), "pesate");
});
test("no se pide pesarse un día en que la báscula está cerrada", () => {
  for (const [hoy, esperado] of [["2027-03-08", null], ["2027-03-09", null], ["2027-03-10", "pesate"], ["2027-03-11", null], ["2027-03-12", null], ["2027-03-13", "pesate"], ["2027-03-14", "pesate"]]) {
    const x = v(10, { hoy, pesos: [] }); x.competicion.fecha = sumaDias(hoy, 10);
    assert.equal(avisoCompeticion(x)?.tipo ?? null, esperado, hoy);
  }
});
test("ya en peso no se propone bajar; demasiado lejos, cambiar de categoría", () => {
  assert.equal(tipo(14, {}, {}, 84.5), "enpeso"); assert.equal(tipo(14, {}, {}, 91), "lejos");
});
test("menores y categorías sin límite: ni límite, ni ritmo, ni Descarga", () => {
  for (const x of [v(14, { adulto: false }, { limite: null }), v(14, { adulto: false }), v(14, {}, { limite: null })]) {
    assert.equal(avisoCompeticion(x), null); assert.equal(estadoCompeticion(x).ritmo, null);
  }
});
test("premium, gratis y otras dietas: la app no cambia nada sola", () => {
  assert.equal(avisoCompeticion(v(14, { plan: "premium" })).modo, "nutricionista");
  assert.equal(avisoCompeticion(v(14, { plan: "free" })).modo, "plan");
  assert.equal(avisoCompeticion(v(14, { dieta: "Vegana" })).modo, "dieta");
});
test("con la Descarga puesta: calla hasta competir y al día siguiente propone volver", () => {
  assert.equal(tipo(6, ...ACTIVA), null); assert.equal(tipo(0, ...ACTIVA), null); assert.equal(tipo(-1, ...ACTIVA), "volver");
  assert.equal(tipo(-1, ACTIVA[0], { ...ACTIVA[1], prorroga: sumaDias(HOY, 3) }), null);
  assert.equal(tipo(-1, ACTIVA[0], { ...ACTIVA[1], prorroga: HOY }), "volver");
});
test("si se aplaza con la Descarga puesta, propone volver y respeta la semana pedida", () => {
  assert.equal(tipo(40, ...ACTIVA), "adelantada");
  assert.equal(tipo(40, ACTIVA[0], { ...ACTIVA[1], prorroga: sumaDias(HOY, 5) }), null);
});
test("después, sin Descarga: solo celebra; cerrada o sin competición, nada", () => {
  assert.equal(tipo(-1), "hecha"); assert.equal(tipo(-1, {}, { cerrada: true }), null);
  for (const x of [null, undefined, { ok: false }, { ok: true, activo: false }, { ...v(5), competicion: null }]) assert.equal(avisoCompeticion(x), null);
});
test("solo se proponen categorías vigentes: las de antes de agosto de 2026 no pasan", () => {
  const ve = (l, x) => x.map((c) => categoriaVigente(c, l));
  assert.deepEqual(ve(HOMBRES, ["85", "-85 kg", "85 kg", "+110", "110+", ">110"]), ["85", "85", "85", "+110", "+110", "+110"]);
  assert.deepEqual(ve(HOMBRES, ["71", "79", "88", "94", "98", "73", "81", "89", "102", "+109", "+94", "", null]), Array(13).fill(null));
  assert.deepEqual(ve(MUJERES, ["48", "58", "63", "55", "59", "64", "71", "76", "81", "+87"]), Array(10).fill(null));
  assert.deepEqual(ve(MUJERES, ["49", "61", "+86"]), ["49", "61", "+86"]);
  assert.equal(categoriaVigente("85", null), null);
});
test("la app no lleva categorías escritas dentro: la lista viene de la base", () => {
  for (const f of ["ProximaCompeticion.jsx", "AvisoCompeticion.jsx", "competicion.js"]) assert.doesNotMatch(readFileSync(new URL("../src/" + f, import.meta.url), "utf8"), /["'\[]\+?(79|88|94|63|110)["',\]]/);
});
test("la gráfica no se sale de la caja y no se pinta sin datos", () => {
  for (const d of [1, 14, 42, 300]) {
    const g = trazaCompeticion(estadoCompeticion(v(d)), HOY);
    for (const [x, y] of [...g.puntos, g.hoy, [g.fin, g.limite]]) assert.ok(x >= 0 && x <= 300 && y >= 0 && y <= 128, `${d}: ${x},${y}`);
    assert.ok(g.descarga[0] >= 0 && g.descarga[0] <= g.descarga[1]);
  }
  assert.equal(trazaCompeticion(estadoCompeticion(v(14, {}, {}, null)), HOY), null);
  assert.equal(trazaCompeticion(estadoCompeticion(v(-1)), HOY), null);
});
test("cada frase está en alemán y francés", () => {
  const s = ["ProximaCompeticion", "AvisoCompeticion"].map((f) => readFileSync(new URL(`../src/${f}.jsx`, import.meta.url), "utf8")).join("\n");
  const l = [...new Set([...s.matchAll(/\ben \? "([^"]*[A-Za-z]{2}[^"]*)"/g)].map((m) => m[1]))];
  assert.ok(l.length >= 70, "solo " + l.length + " frases: el extractor se ha roto");
  assert.deepEqual(l.filter((x) => de[x] === undefined || fr[x] === undefined), []);
});
