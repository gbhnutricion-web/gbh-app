import test from "node:test";
import assert from "node:assert/strict";
import { conmigo } from "../src/rankingSinclair.js";

const f = (nombre, sexo, sinclair, yo = false) => ({ nombre, sexo, sinclair, total: 100, yo });
const mio = f("Yo", "M", 250);
const base = (filas, x = {}) => ({ ok: true, filas, yo: null, mio, dentro: false, ...x });

test("al marcar, entro en mi puesto y los demás bajan", () => {
  const r = conmigo(base([f("A", "M", 300), f("B", "M", 200), f("L", "F", 210)]), true);
  assert.deepEqual(r.filas.filter((x) => x.sexo === "M").map((x) => [x.pos, x.nombre]), [[1, "A"], [2, "Yo"], [3, "B"]]);
  assert.equal(r.filas.find((x) => x.sexo === "F").pos, 1);
  assert.equal(r.dentro, true);
});
test("al desmarcar, desaparezco y suben los de abajo", () => {
  const r = conmigo(conmigo(base([f("A", "M", 300), f("B", "M", 200)]), true), false);
  assert.deepEqual(r.filas.map((x) => [x.pos, x.nombre]), [[1, "A"], [2, "B"]]);
  assert.equal(r.yo, null);
});
test("fuera del top 10 salgo aparte y no echo a nadie", () => {
  const diez = Array.from({ length: 10 }, (_, i) => f("A" + i, "M", 400 - i));
  const r = conmigo(base(diez), true);
  assert.equal(r.filas.length, 10); assert.equal(r.filas.some((x) => x.yo), false); assert.equal(r.yo.sinclair, 250);
  assert.equal(conmigo(r, false).yo, null);
});
test("marcar dos veces no me duplica; sin marca de este año no invento fila", () => {
  assert.equal(conmigo(conmigo(base([]), true), true).filas.length, 1);
  const r = conmigo(base([], { mio: null }), true);
  assert.equal(r.filas.length, 0); assert.equal(r.dentro, true);
});
