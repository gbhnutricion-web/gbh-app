import test from "node:test";
import assert from "node:assert/strict";
import { tocaPedirValoracion, diasConRegistro, CADA_DIAS } from "../src/motorValoracion.js";

const en = (d, h = 12) => new Date(2027, 1, 1 + d, h).getTime();
const dias = (n) => Array.from({ length: n }, (_, i) => ({ date: new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10), diet: true }));

test("no se pide hasta el séptimo día con la dieta registrada", () => {
  for (let n = 0; n < CADA_DIAS; n++) assert.equal(tocaPedirValoracion({ logs: dias(n), ahora: en(0) }), false);
  assert.equal(tocaPedirValoracion({ logs: dias(CADA_DIAS), ahora: en(0) }), true);
});
test("solo cuentan días distintos y con la dieta puesta", () => {
  const l = [...dias(3), ...dias(3), { date: "2027-03-20", diet: false }, null, { diet: true }];
  assert.equal(diasConRegistro(l), 3);
  assert.equal(diasConRegistro(undefined), 0);
});
test("nunca durante la prueba gratis", () => {
  assert.equal(tocaPedirValoracion({ logs: dias(20), ahora: en(0), enPrueba: true }), false);
});
test("a quien registra a diario le toca los días 7, 14, 21 y 28", () => {
  let ultima = 0; const pedidas = [];
  for (let d = 1; d <= 30; d++) {
    const ahora = en(d, d % 2 ? 22 : 7);          // un día de noche y otro de mañana
    if (tocaPedirValoracion({ logs: dias(d), ahora, ultima })) { ultima = ahora; pedidas.push(d); }
  }
  assert.deepEqual(pedidas, [7, 14, 21, 28]);
});
test("respeta los 7 días, también con cambio de hora o el reloj cambiado", () => {
  const con = (a, b) => tocaPedirValoracion({ logs: dias(20), ahora: b, ultima: String(a) });
  assert.equal(con(en(0), en(6, 23)), false);
  assert.equal(con(en(0, 23), en(7, 1)), true);
  assert.equal(con(en(50, 23), en(57, 1)), true);  // por medio, el cambio de hora de marzo
  assert.equal(con(en(3), en(0)), false);
});
