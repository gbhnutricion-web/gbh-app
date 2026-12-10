// node --test tests/loDeSiempre.test.mjs (anexo 10 de MAESTRO-2026-1685)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loDeSiempre } from '../src/loDeSiempre.js';

const tost = [{ t: 'ing', n: 'Pan/tostadas', q: 2, u: 'tostada', ug: 30, k: 238.8 }];
const yog = [{ t: 'ing', n: 'Yogur', q: 1, u: 'yogur', ug: 125, k: 45.9 }, { t: 'ing', n: 'Avena', q: 3, u: 'cucharada', ug: 10, k: 399.1 }];
const fila = (fecha, toma, det) => ({ log_date: fecha, meals_real: { [toma]: det } });

test('ayer primero, luego lo más repetido; sin el propio día ni días futuros', () => {
  const filas = [
    fila('2026-12-01', 'Desayuno', { items: yog }),
    fila('2026-11-28', 'Desayuno', { items: yog }),
    fila('2026-11-27', 'Desayuno', { items: yog }),
    fila('2026-12-02', 'Desayuno', { items: tost }),   // ayer
    fila('2026-12-03', 'Desayuno', { items: tost }),   // hoy: no cuenta
    fila('2026-12-04', 'Desayuno', { items: yog }),    // futuro: no cuenta
  ];
  const r = loDeSiempre(filas, 'Desayuno', '2026-12-03');
  assert.equal(r.length, 2);
  assert.deepEqual([r[0].ayer, r[0].veces, r[0].items[0].n], [true, 1, 'Pan/tostadas']);
  assert.deepEqual([r[1].ayer, r[1].veces, r[1].fecha], [false, 3, '2026-12-01']);
});

test('solo la misma toma, extras incluidos, como mucho 4, y nada roto', () => {
  const filas = [
    fila('2026-12-02', 'Cena', { items: tost }),
    fila('2026-12-01', 'Desayuno', { frac: 0.5 }),                 // «menos»: sin ítems
    fila('2026-11-30', 'Desayuno', { extras: [{ t: 'libre', n: 'Galleta', kcal: 60 }] }),
    fila('2026-11-29', 'Desayuno', { items: [{ t: 'ing' }] }),     // ítem sin nombre: fuera
    fila('2026-10-01', 'Desayuno', { items: tost }),               // más de 28 días: fuera
    ...[1, 2, 3, 4, 5].map((i) => fila(`2026-11-1${i}`, 'Desayuno', { items: [{ t: 'libre', n: `Plato ${i}`, kcal: 100 * i }] })),
  ];
  const r = loDeSiempre(filas, 'Desayuno', '2026-12-03');
  assert.equal(r.length, 4);
  assert.equal(r[0].items[0].n, 'Galleta');                       // la más reciente a igualdad de veces
  assert.equal(r.some((x) => x.items[0].n === 'Pan/tostadas'), false);
  assert.deepEqual(loDeSiempre(filas, 'Comida', '2026-12-03'), []);
  assert.deepEqual(loDeSiempre(null, 'Desayuno', '2026-12-03'), []);
});

test('fechas repetidas: manda la primera (la del servidor va delante de la caché local)', () => {
  const r = loDeSiempre([fila('2026-12-02', 'Cena', { items: tost }), fila('2026-12-02', 'Cena', { items: yog })], 'Cena', '2026-12-03');
  assert.equal(r.length, 1);
  assert.equal(r[0].items[0].n, 'Pan/tostadas');
});

test('devuelve copias: tocar lo añadido no cambia el registro', () => {
  const filas = [fila('2026-12-02', 'Cena', { items: tost })];
  loDeSiempre(filas, 'Cena', '2026-12-03')[0].items[0].q = 9;
  assert.equal(tost[0].q, 2);
});
