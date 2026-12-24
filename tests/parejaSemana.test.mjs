import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoGenerada, esConjunta, filtroPlanPareja, planDeLaPareja } from '../src/parejaSemana.js';

const YO = 'aaa', EL = 'bbb', F = '2026-12-21T09:00:00Z';
const p = (semana, conjunta, fecha_gen = F) => ({ semana, fecha_gen, plan_json: { Comida: {}, ...(conjunta ? { conjunta } : {}) } });

test('la semana común se reconoce desde cualquiera de los dos lados, aunque el número no coincida', () => {
  assert.ok(esConjunta(p(7, { con: EL, semana: 3 }), p(3, { con: YO, semana: 3 }), YO, EL));
  assert.ok(esConjunta(p(3), p(7, { con: YO, semana: 3 }), YO, EL));
  assert.equal(esConjunta(p(7, { con: 'otra', semana: 3 }), p(3), YO, EL), false);
  assert.equal(esConjunta(p(7), p(7), YO, EL), false);
  assert.equal(esConjunta(null, p(7), YO, EL), false);
  assert.equal(esConjunta(p(7), null, YO, EL), false);
});

test('con semana común se elige esa, no la del mismo número', () => {
  const mio = p(7, { con: EL, semana: 3 });
  assert.equal(planDeLaPareja(mio, [p(7, null, '2026-12-22T09:00:00Z'), p(3)], YO, EL, true).semana, 3);
});

test('estándar sin semana común: mismo número solo si es de los mismos días', () => {
  assert.equal(planDeLaPareja(p(4), [p(4, null, '2026-10-01T09:00:00Z')], YO, EL, true), null);
  assert.equal(planDeLaPareja(p(4), [p(4, null, '2026-12-23T09:00:00Z')], YO, EL, true).semana, 4);
  assert.equal(planDeLaPareja(p(4), [p(4, null, null)], YO, EL, true), null);
});

test('premium: manda el número de semana, como hasta ahora', () => {
  assert.equal(planDeLaPareja(p(4), [p(4, null, '2026-10-01T09:00:00Z')], YO, EL, false).semana, 4);
  assert.equal(planDeLaPareja(p(4), [p(5)], YO, EL, false), null);
});

test('respuestas raras de la red no rompen nada', () => {
  for (const f of [null, undefined, {}, [], [null], [{ semana: 4 }]]) assert.equal(planDeLaPareja(p(4), f, YO, EL, true), null);
});

test('el filtro pide mi número, el de la semana común y lo que apunte a mí', () => {
  assert.equal(filtroPlanPareja(p(7, { con: EL, semana: 3 }), YO),
    'or=(semana.eq.7,semana.eq.3,and(plan_json->conjunta->>con.eq.aaa,plan_json->conjunta->>semana.eq.7))');
  assert.equal(filtroPlanPareja(p(7), YO), 'or=(semana.eq.7,and(plan_json->conjunta->>con.eq.aaa,plan_json->conjunta->>semana.eq.7))');
});

test('el mensaje dice si es para los dos y, si no, por qué', () => {
  assert.match(avisoGenerada({ estado: 'juntos', nueva_para_los_dos: true }, 'Leo', 'es').sub, /para ti y para Leo/);
  assert.match(avisoGenerada({ estado: 'juntos', nueva_para_los_dos: false }, 'Leo', 'es').sub, /ya tiene Leo/);
  assert.match(avisoGenerada({ estado: 'juntos' }, 'Leo', 'en').title, /both/);
  assert.match(avisoGenerada({ estado: 'individual', motivo: 'dietas' }, 'Leo', 'es').sub, /tipo de dieta/);
  assert.match(avisoGenerada({ estado: 'individual', motivo: 'tomas' }, 'Leo', 'es').sub, /ninguna comida/);
  assert.match(avisoGenerada({ estado: 'individual', motivo: 'pareja_sin_estandar' }, null, 'es').sub, /tu pareja necesita/);
  assert.match(avisoGenerada({ estado: 'individual', motivo: 'error' }, null, 'es').sub, /Tu pareja conserva/);
  assert.equal(avisoGenerada(null, 'Leo', 'es').title, '¡Programación lista!');
  for (const l of ['es', 'en']) for (const m of ['dietas', 'tomas', 'pareja_sin_estandar', 'sin_recetas', 'error', undefined])
    assert.doesNotMatch(avisoGenerada({ estado: 'individual', motivo: m }, 'Leo', l).sub, /undefined|null/);
});
