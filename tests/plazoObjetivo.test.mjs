import test from "node:test";
import assert from "node:assert/strict";
import { MESES, ajusteConPlazo, evaluarPlazo, pidePlazo, plazoValido, textoKg, textoPlazo } from "../src/plazoObjetivo.js";
import { calcularKcal } from "../src/calculoKcal.js";

test("bajada enorme en 3 meses: rápido y propone un plazo que cuadra", () => {
  const r = evaluarPlazo({ peso: 100, meta: 70, dias: 90 });
  assert.equal(r.rapido, true);
  assert.equal(r.mesesPropuestos, 9);
  assert.equal(r.metaPropuesta, 88.5);
  assert.equal(evaluarPlazo({ peso: 100, meta: 70, dias: 270 }).rapido, false);
});
test("bajada razonable: sin aviso", () => {
  const r = evaluarPlazo({ peso: 80, meta: 74, dias: 90 });
  assert.equal(r.rapido, false); assert.equal(textoKg(r.semana, "es"), "0,47");
});
test("volumen: tope del 0,5 % del peso", () => {
  const r = evaluarPlazo({ peso: 70, meta: 78, dias: 90 });
  assert.equal(r.rapido, true); assert.equal(r.sube, true);
  assert.equal(r.mesesPropuestos, 6); assert.equal(r.metaPropuesta, 74.5);
});
test("el suelo de calorías manda si deja menos margen", () => {
  const r = evaluarPlazo({ peso: 60, meta: 52, dias: 120, tdee: 1500, sexo: "F" });
  assert.equal(r.rapido, true); assert.equal(r.suelo, true); assert.equal(r.mesesPropuestos, 9);
  const cero = evaluarPlazo({ peso: 45, meta: 42, dias: 90, tdee: 1150, sexo: "F" });
  assert.equal(cero.mesesPropuestos, null); assert.equal(cero.metaPropuesta, null);
});
test("sin meta o con la misma: no se pregunta", () => {
  for (const m of ["", null, "80", 80.05]) assert.equal(pidePlazo(80, m), false);
  assert.equal(pidePlazo("80,5", "75"), true); assert.equal(evaluarPlazo({ peso: 80, meta: 75, dias: "" }), null);
  assert.equal(plazoValido(5), null); assert.equal(plazoValido(2000), null);
});
test("toda propuesta cuadra y ningún ajuste pasa del máximo", () => {
  for (let p = 45; p <= 160; p += 5) for (let m = 40; m <= 170; m += 5) for (const x of MESES) {
    const e = evaluarPlazo({ peso: p, meta: m, dias: x * 30 });
    if (!e) continue;
    const a = ajusteConPlazo(p, m, x * 30);
    assert.ok(a <= Math.min(1000, p * 11) + 1e-6 && a >= -p * 5.5 - 1e-6);
    if (e.mesesPropuestos) assert.equal(evaluarPlazo({ peso: p, meta: m, dias: e.mesesPropuestos * 30 }).rapido, false);
    if (e.metaPropuesta) assert.equal(evaluarPlazo({ peso: p, meta: e.metaPropuesta, dias: x * 30 }).rapido, false);
  }
});
test("calcularKcal con plazo", () => {
  const b = { sexo: "M", altura: 180, peso: 100, edadIdx: 1, actIdx: 2, objetivo: 88 };
  const sin = calcularKcal(b), a3 = calcularKcal({ ...b, plazoDias: 90 }), a6 = calcularKcal({ ...b, plazoDias: 180 });
  assert.equal(sin.adj, 1000); assert.equal(a3.adj, 1000); assert.equal(a6.adj, 513);
  assert.equal(calcularKcal({ ...b, objetivo: 110, plazoDias: 30 }).adj, -550);
  assert.equal(calcularKcal({ ...b, objetivo: "", plazoDias: 30 }).adj, 0);
});
test("textos", () => {
  assert.equal(textoPlazo(30, "es"), "1 mes"); assert.equal(textoPlazo(90, "en"), "3 months");
  assert.equal(textoPlazo(45, "es"), "6 semanas"); assert.equal(textoPlazo(null, "es"), "3 meses");
  assert.equal(textoPlazo(540, "es"), "18 meses");
});
