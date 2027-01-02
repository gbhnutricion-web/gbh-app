import test from "node:test";
import assert from "node:assert/strict";
import { CASOS } from "./motorInforme.cases.mjs";
import { diasConRegistro, leerInforme, masDias, resumenInforme, sabadoDelProximo, ultimoSabado } from "../src/motorInforme.js";

// Iguales salvo el último decimal de una suma de kcal.
const redondo = (x) => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v)));
for (const c of CASOS) test(c.nombre, () => assert.deepEqual(redondo(resumenInforme(c.entrada)), redondo(c.sale)));

test("el último sábado cerrado", () => {
  assert.equal(ultimoSabado("2027-01-03"), "2027-01-02");   // domingo
  assert.equal(ultimoSabado("2027-01-02"), "2026-12-26");   // el sábado aún no ha acabado
  assert.equal(ultimoSabado("2027-01-04"), "2027-01-02");
  assert.equal(ultimoSabado("2027-01-08"), "2027-01-02");
});

test("el sábado del informe que viene", () => {
  assert.equal(sabadoDelProximo("2027-01-03"), "2027-01-02");   // domingo: el de hoy
  assert.equal(sabadoDelProximo("2027-01-02"), "2027-01-02");   // sábado: la semana que se cierra
  assert.equal(sabadoDelProximo("2027-01-04"), "2027-01-09");
});

test("días con algo apuntado en la semana", () => {
  const dia = (date, x) => ({ date, diet: null, steps: null, hydration: null, sleep: null, meals: {}, ...x });
  assert.equal(diasConRegistro([], "2027-01-02"), 0);
  assert.equal(diasConRegistro(undefined, "2027-01-02"), 0);
  const logs = [dia("2026-12-27", { meals: { Comida: true } }), dia("2026-12-30", { hydration: true }), dia("2027-01-02", { steps: true }),
    dia("2026-12-28"), dia("2026-12-26", { diet: true }), dia("2027-01-03", { diet: true })];
  assert.equal(diasConRegistro(logs, "2027-01-02"), 3);   // ni el día vacío, ni el sábado anterior, ni el domingo siguiente
});

test("lo que pide a la base y qué hace si algo falla", async () => {
  const rutas = [], perfil = { id: "p1", pasos_movil: { sueno: { "2027-01-01": 400 } } };
  const pedir = (r) => { rutas.push(r); return Promise.resolve(r.startsWith("profiles") ? [{ pasos_movil: { sueno: { "2027-01-02": 480 } } }] : []); };
  const r = await leerInforme(pedir, perfil, "2027-01-03");
  assert.equal(rutas.length, 4);
  assert.ok(rutas[0].includes("log_date=gte.2026-12-20&log_date=lte.2027-01-02"));
  assert.ok(rutas[1].includes("log_date=lte.2027-01-02"));
  assert.ok(rutas[2].includes(`fecha_gen=lt.${masDias("2027-01-02", 1)}&`) && rutas[2].includes("nullslast"));
  assert.equal(r.registrados, 1);
  assert.equal(r.sueno.con, 2);
  assert.equal(await leerInforme((x) => Promise.resolve(x.startsWith("weight") ? null : []), perfil, "2027-01-03"), null);
});
