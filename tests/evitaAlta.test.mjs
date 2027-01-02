// Lo que no puede comer, preguntado en el alta (2-ene-2027, PEND-2026-508).
// El primer menú se hace solo: una alergia mal leída o perdida aquí acaba en un plato.
import test from "node:test";
import assert from "node:assert/strict";
import { EVITA_FICHAS, alimentoEscrito, alternaEvita, sumaEvita, paraGuardar, uneDescartes } from "../src/evitaAlta.js";

test("las fichas son ocho, sin repetir", () => {
  const n = EVITA_FICHAS.map(([x]) => x);
  assert.equal(n.length, 8);
  assert.equal(new Set(n).size, 8);
});

test("tocar una ficha la pone y volver a tocarla la quita", () => {
  assert.deepEqual(alternaEvita([], "gluten"), ["gluten"]);
  assert.deepEqual(alternaEvita(["gluten", "huevo"], "gluten"), ["huevo"]);
});

test("lo escrito no se duplica con lo ya marcado", () => {
  assert.deepEqual(sumaEvita(["huevo"], ["huevo", "tomate"]), ["huevo", "tomate"]);
});

test("lo escrito en español se reconoce; lo que no es un alimento, no", () => {
  assert.ok(alimentoEscrito("tomate", "es").length > 0);
  assert.deepEqual(alimentoEscrito("", "es"), []);
  assert.deepEqual(alimentoEscrito("   ", "es"), []);
});

test("una alergia se guarda como alergia y un gusto como gusto", () => {
  const a = paraGuardar(["marisco"], "alergia"), g = paraGuardar(["marisco"], "gusto");
  assert.ok(a.length >= 1 && a.every((x) => x.tipo === "alergia"));
  assert.ok(a.some((x) => x.nombre === "marisco"));
  assert.deepEqual(g, [{ nombre: "marisco", tipo: "gusto" }]);
  assert.deepEqual(paraGuardar([], "alergia"), []);
});

test("si algo era gusto y ahora es alergia, manda la alergia; al revés no se rebaja", () => {
  const sube = uneDescartes([{ nombre: "huevo", tipo: "gusto" }], [{ nombre: "huevo", tipo: "alergia" }]);
  assert.deepEqual(sube.map((x) => [x.nombre, x.tipo]), [["huevo", "alergia"]]);
  const baja = uneDescartes([{ nombre: "huevo", tipo: "alergia" }], [{ nombre: "huevo", tipo: "gusto" }]);
  assert.deepEqual(baja.map((x) => [x.nombre, x.tipo]), [["huevo", "alergia"]]);
});
