// node --test tests/prevision.test.mjs  (sin Node en el PC de GBH: los mismos casos se ejecutaron en Chrome
// importando src/prevision.js, anexo 8 de MAESTRO-2026-1685)
import test from 'node:test';
import assert from 'node:assert/strict';
import { prevision, fechaLarga, TECHO_KG_SEMANA } from '../src/prevision.js';

// Serie lineal: un pesaje cada `cada` días desde `ini`, con ritmo kg/semana.
const HOY = new Date('2026-12-01T12:00:00Z');   // fijo: las series acaban el 29-nov
const pv = (ps, obj) => prevision(ps, obj, HOY);
const serie = (ini, kg, ritmo, n, cada = 7) => Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.parse(ini + 'T12:00:00Z') + i * cada * 86400000).toISOString().slice(0, 10);
  return { date: d, weight: +(kg + (ritmo * i * cada) / 7).toFixed(2) };
});

test('bajando 0,5 kg/semana: llega cuando toca', () => {
  const p = pv(serie('2026-11-01', 80, -0.5, 5), 75);   // último: 2026-11-29, 78 kg
  assert.equal(p.estado, 'ok');
  assert.ok(Math.abs(p.ritmoSemana + 0.5) < 1e-9);
  assert.equal(p.dias, 42);                                   // 3 kg a 0,5 kg/sem = 6 semanas
  assert.equal(p.fecha, '2027-01-10');
  assert.equal(p.limitado, false);
});

test('subiendo (volumen) también vale', () => {
  const p = pv(serie('2026-11-01', 60, 0.25, 5), 62);  // último 61 kg
  assert.equal(p.estado, 'ok');
  assert.equal(p.dias, 28);
});

test('el ritmo de las primeras semanas se limita', () => {
  const p = pv(serie('2026-11-01', 100, -2, 3), 80);   // −2 kg/sem → se proyecta a −1
  assert.equal(p.estado, 'ok');
  assert.equal(p.limitado, true);
  assert.equal(p.ritmoSemana, -TECHO_KG_SEMANA);
  assert.equal(p.dias, 112);                                  // 16 kg a 1 kg/sem
});

test('sin mensajes negativos: alejándose, estancado o a más de 2 años → sin_ritmo', () => {
  assert.equal(pv(serie('2026-11-01', 80, 0.3, 5), 75).estado, 'sin_ritmo');
  assert.equal(pv(serie('2026-11-01', 80, 0, 5), 75).estado, 'sin_ritmo');
  assert.equal(pv(serie('2026-11-01', 120, -0.1, 5), 60).estado, 'sin_ritmo');
});

test('pocos datos, objetivo alcanzado y sin objetivo', () => {
  assert.deepEqual(pv(serie('2026-11-22', 80, -0.5, 2), 75), { estado: 'pocos_datos', faltan: 1 });
  assert.equal(pv(serie('2026-11-20', 80, -0.5, 4, 2), 75).estado, 'pocos_datos');   // 6 días de margen
  assert.equal(pv([], 75).estado, 'pocos_datos');
  assert.equal(pv(serie('2026-11-01', 76, -0.25, 5), 75).estado, 'alcanzado');
  assert.equal(pv(serie('2026-11-01', 80, -0.5, 5), null).estado, 'sin_objetivo');
});

test('solo cuentan las 8 últimas semanas y la oscilación se promedia', () => {
  const viejos = serie('2026-01-01', 90, 0.5, 10);           // subía hace un año: no cuenta
  const recientes = serie('2026-10-04', 80, -0.5, 9).map((p, i) => ({ ...p, weight: p.weight + (i % 2 ? 0.4 : -0.4) }));
  const p = pv([...viejos, ...recientes], 75);
  assert.equal(p.estado, 'ok');
  assert.ok(p.ritmoSemana < -0.3 && p.ritmoSemana > -0.7, String(p.ritmoSemana));
});

test('último pesaje de hace más de 3 semanas: se pide pesarse, nunca una fecha caducada', () => {
  assert.equal(prevision(serie('2026-11-01', 80, -0.5, 5), 75, new Date('2026-12-21T12:00:00Z')).estado, 'desfasado');
  assert.equal(prevision(serie('2026-11-01', 80, -0.5, 5), 75, new Date('2026-12-20T12:00:00Z')).estado, 'ok');
});

test('fecha legible, con año solo si no es el de hoy', () => {
  const hoy = new Date('2026-12-03T12:00:00Z');
  assert.equal(fechaLarga('2026-12-15', 'es', hoy), '15 de diciembre');
  assert.match(fechaLarga('2027-03-15', 'es', hoy), /15 de marzo de 2027/);
  assert.match(fechaLarga('2027-03-15', 'en', hoy), /15 March 2027/);
});
