import test from "node:test";
import assert from "node:assert/strict";
import { crearPila, sitioAlCambiar } from "../src/atras.js";

// Historial de mentira: go() contesta después, como el de verdad.
function mundo(estadoInicial = null) {
  const cola = [], ent = [{ s: null }, { s: estadoInicial }]; let i = 1, oye = () => {}, fuera = false;
  const h = {
    get state() { return ent[i].s; },
    pushState(s) { ent.splice(i + 1); ent.push({ s }); i++; },
    go(n) { cola.push(() => { i += n; if (i < 1) { fuera = true; i = 1; } else oye(); }); },
  };
  const pila = crearPila({ historial: h, escuchar: (f) => { oye = f; }, luego: (f, ms) => { if (!ms) cola.push(f); } });
  const corre = () => { let t = 0; while (cola.length && t++ < 200) cola.shift()(); };
  return { h, pila, corre, atras: () => { h.go(-1); corre(); return fuera; }, largo: () => i - 1 };
}
const capa = (m, nombre, dicho, nivel) => { const baja = m.pila.alta(() => { dicho.push(nombre); baja(); }, nivel); m.corre(); return baja; };

test("atrás cierra la de encima y no sale", () => {
  const m = mundo(), d = [];
  capa(m, "ventana", d);
  assert.equal(m.atras(), false); assert.deepEqual(d, ["ventana"]); assert.equal(m.largo(), 0);
  assert.equal(m.atras(), true);
});
test("de uno en uno: ventana, apartado, pestaña y fuera, aunque se abrieran en otro orden", () => {
  const m = mundo(), d = [];
  capa(m, "ventana", d, 3); capa(m, "pestaña", d, 0); capa(m, "apartado", d, 1);
  assert.equal(m.atras(), false); assert.equal(m.atras(), false); assert.equal(m.atras(), false);
  assert.deepEqual(d, ["ventana", "apartado", "pestaña"]); assert.equal(m.atras(), true);
});
test("cerrar con su botón quita también su entrada: no hay que pulsar atrás dos veces", () => {
  const m = mundo(), d = [];
  const baja = capa(m, "a", d); baja(); m.corre();
  assert.equal(m.largo(), 0); assert.deepEqual(d, []); assert.equal(m.atras(), true);
});
test("cerrar una y abrir otra a la vez no mueve el historial", () => {
  const m = mundo(), d = [];
  const baja = capa(m, "a", d); baja(); capa(m, "b", d);
  assert.equal(m.largo(), 1); assert.equal(m.atras(), false); assert.deepEqual(d, ["b"]);
});
test("una bloqueante se queda y sigue sin salir de la app", () => {
  const m = mundo(); let n = 0; m.pila.alta(() => { n++; }); m.corre();
  assert.equal(m.atras(), false); assert.equal(m.atras(), false); assert.equal(n, 2); assert.equal(m.pila.cuantas(), 1);
});
test("abrir mientras el navegador aún está volviendo", () => {
  const m = mundo(), d = [];
  const baja = capa(m, "a", d); baja();
  m.pila.alta(() => d.push("b")); m.corre();
  assert.equal(m.largo(), 1);
});
test("tras recargar con una ventana abierta se aprovecha la entrada que quedó", () => {
  const m = mundo({ gbhAtras: 1 }), d = [];
  capa(m, "a", d); assert.equal(m.largo(), 0); assert.equal(m.h.state.gbhAtras, 1);
});
test("si el cierre falla, no se rompe nada", () => {
  const m = mundo(); const w = console.warn; console.warn = () => {};
  m.pila.alta(() => { throw new Error("x"); }); m.corre();
  assert.equal(m.atras(), false); console.warn = w;
});
test("sitio: se entra por arriba, se vuelve a donde estabas y cambiar de pestaña no hereda altura", () => {
  const mem = {};
  assert.equal(sitioAlCambiar(mem, "main/receta/completo", "main/receta/completo/carnes", 640), 0);
  assert.equal(sitioAlCambiar(mem, "main/receta/completo/carnes", "main/receta/completo", 90), 640);
  assert.equal(sitioAlCambiar(mem, "main/progreso", "main/home", 809), 0);
  assert.equal(sitioAlCambiar(mem, "main/plan", "main/planes", 10), 0);
});
