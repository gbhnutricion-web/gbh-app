// Consejos de la oveja (24-dic-2026). Sin Node en el PC de GBH: se ejecuta en el banco del navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hechos, elegirConsejo, pintarConsejo, unirVistos, diasEntre, CONSEJOS, SITUACIONES, SERVICIOS } from '../src/consejosBo.js';

const HOY = '2026-12-24';
const dia = (n) => { const d = new Date('2026-12-24T12:00:00'); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv-SE'); };
const DESTINOS = [null, 'plan', 'plan:daily', 'plan:ayer', 'plan:lista', 'plan:seguimiento', 'plan:config', 'peso', 'objetivo', 'pausa', 'ciclo', 'avisos', 'foto',
  'home:pasos', 'medidas', 'receta', 'cafeina', 'creatina', 'quiz', 'ruleta', 'desafios', 'juego', 'bo', 'perfil', 'ranking', 'ranking:gym', 'tu', 'pareja', 'invitar', 'fuentes', 'afiliados'];
const USA = { avisos: false, lista: false, pasos: false, medidas: false, guardadas: false, foto: false, cafeina: false, creatina: false, ciclo: false, quiz: false, ruleta: false, desafios: false, juego: false, bo: false, gym: false, pareja: false };
const reg = (n, x = {}) => ({ date: dia(n), diet: true, steps: true, hydration: true, sleep: true, meals: { comida: 'seguida' }, ...x });
const pes = (...a) => a.map(([n, kg]) => ({ date: dia(n), weight: kg }));
const ctx = ({ logs = [reg(1), reg(2), reg(3)], weights = pes([8, 80.5], [4, 80.2], [1, 80]), profile = {}, usa = {}, ...x } = {}) => ({
  ...hechos({ hoy: HOY, logs, weights, profile: { goal_weight: 70, ...profile } }),
  plan: 'standard', tienePlan: true, planDeEstaSemana: true, ayerVacio: false, diaSemana: 4, targetKcal: 2300, hoySePesa: false, proximoPeso: 'el sábado',
  sexo: 'F', gemas: 500, racha: 3, escudos: 0, nombreBo: 'Bo', nativo: true, ios: true, foto: true, escaner: true, supl: true, dueno: true, codigoAmigo: true, puedeGym: true, esPrueba: false,
  quizHoy: false, ruletaHoy: false, diasDesdeAlta: 60, usa: { ...USA, ...usa }, ...x });
const elige = (c, o = {}) => elegirConsejo(c, { vistos: {}, ultimoDia: '', hoy: HOY, lang: 'es', ...o });
const id = (c, o) => elige(c, o)?.id ?? null;

test('fichas: ids únicos, textos completos en los dos idiomas y destinos conocidos', () => {
  assert.equal(new Set(CONSEJOS.map(k => k.id)).size, CONSEJOS.length);
  assert.equal(CONSEJOS.length, SITUACIONES.length + SERVICIOS.length);
  for (const k of CONSEJOS) for (const plan of ['free', 'standard', 'premium']) for (const nativo of [true, false]) for (const lang of ['es', 'en']) {
    const p = pintarConsejo(k, ctx({ plan, nativo, ios: nativo }), lang);
    for (const s of [p.titulo, p.cuerpo]) { assert.equal(typeof s, 'string', k.id); assert.ok(s.length > 5, k.id); assert.ok(!/undefined|null|NaN|\[object/.test(s), k.id + ': ' + s); }
    assert.ok(p.titulo.length <= 48, `${k.id} título ${p.titulo.length}`);
    assert.ok(p.cuerpo.length <= 175, `${k.id} cuerpo ${p.cuerpo.length}`);
    assert.ok(DESTINOS.includes(p.dest ?? null), k.id + ' → ' + p.dest);
    assert.equal(!!p.boton, !!p.dest, k.id + ': botón y destino van juntos');
  }
});

test('uno al día: si hoy ya salió uno, ninguno más', () => {
  assert.ok(id(ctx()));
  assert.equal(id(ctx(), { ultimoDia: HOY }), null);
  assert.equal(id(ctx(), { vistos: { v_quiz: HOY } }), null, 'cerrado hoy en otro móvil');
  assert.ok(id(ctx(), { ultimoDia: dia(1), vistos: { v_quiz: dia(1) } }));
});

test('cada uno sale una sola vez en la vida y al final se acaban', () => {
  const vistos = {}; let n = 0;
  for (;;) { const c = elige(ctx({ usa: {} }), { vistos }); if (!c) break; assert.ok(!(c.id in vistos)); vistos[c.id] = dia(1); assert.ok(++n < 100); }
  assert.ok(n >= 15, 'servicios contados: ' + n);
  assert.equal(id(ctx(), { vistos }), null);
});

test('no sale el primer día ni en pausa', () => {
  assert.equal(id(ctx({ diasDesdeAlta: 0 })), null);
  assert.equal(id(ctx({ profile: { pausa_desde: dia(2), pausa_hasta: dia(-3) } })), null);
});

test('escenario: ayer en blanco', () => {
  assert.equal(id(ctx({ logs: [reg(2), reg(3), reg(4)], ayerVacio: true })), 's_ayer');
  assert.notEqual(id(ctx()), 's_ayer');
});
test('escenario: varios días, una semana y un mes sin apuntar', () => {
  assert.equal(id(ctx({ logs: [reg(4), reg(5)], ayerVacio: true })), 's_dias');
  assert.equal(id(ctx({ logs: [reg(9), reg(10)], ayerVacio: true })), 's_semana');
  assert.equal(id(ctx({ logs: [reg(40), reg(41)], ayerVacio: true })), 's_mes');
});
test('escenario: se le olvida el peso', () => {
  assert.equal(id(ctx({ weights: pes([25, 81], [15, 80]) })), 's_peso_ventanas');
  assert.notEqual(id(ctx()), 's_peso_ventanas');
});
test('escenario: vuelve de la pausa', () => {
  assert.equal(id(ctx({ profile: { pausa_desde: dia(9), pausa_hasta: dia(1) } })), 's_pausa_fin');
});
test('escenario: plan de pago sin programación de esta semana', () => {
  assert.equal(id(ctx({ planDeEstaSemana: false, tienePlan: false })), 's_sin_plan');
});
test('gratis: nada que exija programación', () => {
  const vistos = {}; const c = ctx({ plan: 'free', tienePlan: false, planDeEstaSemana: false, dueno: false, foto: false, escaner: false });
  for (let k; (k = elige(c, { vistos }));) { vistos[k.id] = dia(1); assert.ok(!String(k.dest || '').startsWith('plan'), k.id); }
});
test('lo que ya usa no se le explica', () => {
  const vistos = {}; const c = ctx({ usa: Object.fromEntries(Object.keys(USA).map(k => [k, true])) });
  for (let k; (k = elige(c, { vistos }));) vistos[k.id] = dia(1);
  for (const k of ['v_avisos', 'v_lista', 'v_foto', 'v_pasos', 'v_guardar', 'v_cafeina', 'v_creatina', 'v_ciclo', 'v_quiz', 'v_ruleta', 'v_desafios', 'v_bo', 'v_pareja']) assert.ok(!(k in vistos), k);
});
test('ciclo solo a mujeres, guardar solo con gemas, afiliados solo a dueños', () => {
  const todos = (c) => { const v = {}; for (let k; (k = elige(c, { vistos: v }));) v[k.id] = dia(1); return v; };
  const h = todos(ctx({ sexo: 'M', gemas: 5, dueno: false }));
  for (const k of ['v_ciclo', 'v_guardar', 'v_afiliados']) assert.ok(!(k in h), k);
  const m = todos(ctx());
  for (const k of ['v_ciclo', 'v_guardar', 'v_afiliados']) assert.ok(k in m, k);
});
test('unir vistos de dos móviles y fechas en el cambio de hora', () => {
  assert.deepEqual(Object.keys(unirVistos({ a: '2026-12-01' }, { b: '2026-12-02' })).sort(), ['a', 'b']);
  assert.deepEqual(unirVistos(null, undefined), {});
  assert.equal(diasEntre('2026-10-24', '2026-10-26'), 2);
  assert.equal(diasEntre('2026-03-28', '2026-03-30'), 2);
});
