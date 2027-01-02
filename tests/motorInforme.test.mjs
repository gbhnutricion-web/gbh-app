import test from "node:test";
import assert from "node:assert/strict";
import { CASOS } from "./motorInforme.cases.mjs";
import { resumenInforme, ultimoSabado } from "../src/motorInforme.js";

// Iguales salvo el último decimal de una suma de kcal.
const redondo = (x) => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v)));
for (const c of CASOS) test(c.nombre, () => assert.deepEqual(redondo(resumenInforme(c.entrada)), redondo(c.sale)));

test("el último sábado cerrado", () => {
  assert.equal(ultimoSabado("2027-01-03"), "2027-01-02");   // domingo
  assert.equal(ultimoSabado("2027-01-02"), "2026-12-26");   // el sábado aún no ha acabado
  assert.equal(ultimoSabado("2027-01-04"), "2027-01-02");
  assert.equal(ultimoSabado("2027-01-08"), "2027-01-02");
});
