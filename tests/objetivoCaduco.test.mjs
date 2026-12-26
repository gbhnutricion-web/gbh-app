import test from 'node:test';
import assert from 'node:assert/strict';
import { objetivoCaduco, sePuedePreguntar, claveVisto, pasoSiguiente, metaNoVale, pesoMinimoSano, haLlegado, faltaDato } from '../src/objetivoCaduco.js';
import { calcularKcal } from '../src/calculoKcal.js';

const HOY = new Date('2026-12-24T10:00:00Z');
const hace = (n) => new Date(HOY - n * 864e5).toISOString();
const pes = (...xs) => xs.map(([d, kg]) => ({ log_date: hace(d).slice(0, 10), weight_kg: kg }));
const K = calcularKcal({ sexo: 'M', altura: 180, peso: 85, edadIdx: 1, actIdx: 2, objetivo: 78 });
const calc = (dias, o = {}) => ({ calculated_at: hace(dias), current_weight: 85, goal_weight: 78, tdee: K.tdee, target_kcal: K.target, sex: 'M', ...o });
const perf = (o = {}) => ({ plan: 'standard', target_kcal: K.target, goal_weight: 78, sex: 'M', height_cm: 180, age_range: '26-35', activity: 'moderate', ...o });
const m = (dias, { p, c, w, a } = {}) => objetivoCaduco({ perfil: perf(p), calculo: calc(dias, c), pesajes: w || [], ajustes: a || [] }, HOY);

test('a los 90 días toca renovarlo; el día antes no', () => {
  assert.equal(m(89), null);
  assert.equal(m(90).motivo, 'plazo');
  assert.equal(m(90).peso, null);
});
test('nunca al Premium, ni sin objetivo, ni con las kcal puestas a mano', () => {
  assert.equal(m(200, { p: { plan: 'premium' } }), null);
  assert.equal(m(200, { p: { target_kcal: null } }), null);
  assert.equal(m(200, { p: { target_kcal: K.target + 150 } }), null);
  assert.equal(objetivoCaduco({ perfil: perf(), calculo: undefined }, HOY), null);
});
test('unas kcal ajustadas por el aviso de peso no son a mano', () => {
  const a = [{ creado_at: hace(30), respuesta: 'si', kcal_despues: K.target - 200 }];
  assert.equal(m(100, { p: { target_kcal: K.target - 200 }, a }).motivo, 'plazo');
});
test('quien mantiene tiene 6 meses, salvo que su peso se haya movido', () => {
  const q = { p: { goal_weight: 85, target_kcal: K.tdee }, c: { goal_weight: 85, target_kcal: K.tdee } };
  assert.equal(m(120, q), null);
  assert.equal(m(120, { ...q, w: pes([2, 88]) }).motivo, 'plazo');
  assert.equal(m(180, q).motivo, 'plazo');
});
test('meta cambiada: se ve el mismo día, y medio kilo no cuenta', () => {
  const r = m(3, { p: { goal_weight: 74 } });
  assert.equal(r.motivo, 'meta_cambiada'); assert.equal(r.metaCalculo, 78); assert.equal(r.peso, 85);
  assert.equal(m(3, { p: { goal_weight: 78.5 } }), null);
  assert.equal(m(3, { p: { goal_weight: null } }), null);
});
test('meta lograda: la media y el último pesaje; un día suelto no basta', () => {
  assert.equal(m(40, { w: pes([1, 77.9], [4, 78]) }).motivo, 'meta_lograda');
  assert.equal(m(40, { w: pes([1, 77.9], [4, 79.5]) }), null);
  assert.equal(m(40, { w: pes([20, 77]) }), null);
});
test('peso movido: solo en el gratis (el Estándar tiene su aviso)', () => {
  const w = pes([1, 90], [4, 90]);
  assert.equal(m(40, { p: { plan: 'free' }, w }).motivo, 'peso_movido');
  assert.equal(m(20, { p: { plan: 'free' }, w }), null);
  assert.equal(m(40, { w }), null);
});
test('«ahora no» calla 4 semanas ese motivo, y como mucho dos veces', () => {
  const d = m(100), k1 = claveVisto(d, {}), v = { [k1]: '2026-12-24' };
  assert.ok(sePuedePreguntar(d, {}, '2026-12-24'));
  assert.ok(!sePuedePreguntar(d, v, '2027-01-20'));
  assert.ok(sePuedePreguntar(d, v, '2027-01-21'));
  const k2 = claveVisto(d, v); assert.notEqual(k1, k2);
  assert.ok(!sePuedePreguntar(d, { ...v, [k2]: '2027-01-21' }, '2027-06-01'));
  const otro = { ...d, motivo: 'meta_lograda' };
  assert.ok(!sePuedePreguntar(otro, v, '2026-12-28'));
  assert.ok(sePuedePreguntar(otro, v, '2026-12-31'));
  assert.ok(sePuedePreguntar({ ...d, clave: '2026-12-25' }, v, '2026-12-26'));
});
test('solo pregunta lo que falta, en orden', () => {
  const p = perf(), t = { perfil: p, peso: 82, meta: 78, ent: 3, desde: 85 };
  assert.equal(pasoSiguiente(t), 'resultado');
  assert.equal(pasoSiguiente({ ...t, peso: null }), 'peso');
  assert.equal(pasoSiguiente({ ...t, meta: null }), 'meta');
  assert.equal(pasoSiguiente({ ...t, peso: 77 }), 'meta');
  assert.equal(pasoSiguiente({ ...t, ent: '' }), 'ent');
  assert.equal(pasoSiguiente({ ...t, ent: 0 }), 'resultado');
  assert.equal(pasoSiguiente({ ...t, perfil: perf({ age_range: null }) }), 'calculadora');
  assert.equal(faltaDato(p), '');
});
test('no se acepta una meta por debajo de un peso sano', () => {
  assert.equal(pesoMinimoSano(180), 60);
  assert.equal(metaNoVale(59, perf(), 70), 'bajo');
  assert.equal(metaNoVale(60, perf(), 70), '');
  assert.equal(metaNoVale(58, perf(), 55), '');   // sube hacia un peso sano
  assert.equal(metaNoVale(700, perf(), 70), 'rango');
  assert.ok(haLlegado(78, 85, 78)); assert.ok(!haLlegado(85, 85, 85)); assert.ok(haLlegado(60, 55, 60));
});
test('con plazo elegido se respeta su fecha, con un repaso cada 90 días', () => {
  const c = { plazo_dias: 270 };
  assert.equal(m(60, { c }), null);
  assert.equal(m(89, { c }), null);
  const r = m(90, { c });                       // sin pesaje reciente: repaso
  assert.equal(r.motivo, 'plazo'); assert.equal(r.plazo, 270); assert.equal(r.resto, 180);
  const fin = m(270, { c });
  assert.equal(fin.motivo, 'plazo'); assert.equal(fin.resto, null);
  assert.equal(m(30, { c: { plazo_dias: 30 } }).motivo, 'plazo');
  assert.equal(m(29, { c: { plazo_dias: 30 } }), null);
});
test('repaso a los 90 días con su peso movido: se conserva lo que le queda', () => {
  const r = m(95, { c: { plazo_dias: 270 }, w: pes([1, 81], [4, 81], [8, 81.2]) });
  assert.equal(r.motivo, 'peso_movido'); assert.equal(r.resto, 175);
});
test('se pregunta el plazo solo si hace falta', () => {
  const b = { perfil: perf(), peso: 85, meta: 78, ent: 3, desde: 85 };
  assert.equal(pasoSiguiente({ ...b, plazo: '' }), 'plazo');
  assert.notEqual(pasoSiguiente({ ...b, plazo: 180 }), 'plazo');
  assert.notEqual(pasoSiguiente({ ...b, meta: 85, plazo: '' }), 'plazo');
});
