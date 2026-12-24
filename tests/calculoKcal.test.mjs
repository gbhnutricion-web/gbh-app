import test from 'node:test';
import assert from 'node:assert/strict';
import { entrenosACategoria, textoEntrenos, calcularKcal, ACT_LABELS, AGE_MIDS, ACT_MULTS } from '../src/calculoKcal.js';

// La fórmula tal y como vivía dentro de CalcTab hasta el 24-dic-2026.
function antigua({ sexo, altura, peso, edadIdx, actIdx, objetivo }) {
  const w = peso, h = parseFloat(altura), age = AGE_MIDS[edadIdx], mul = ACT_MULTS[actIdx];
  const bmr = sexo === 'M' ? 10 * w + 6.25 * h - 5 * age + 5 : 10 * w + 6.25 * h - 5 * age - 161;
  const tdee = Math.round(bmr * mul);
  const gVal = parseFloat(String(objetivo).replace(',', '.'));
  const goalEff = (!isNaN(gVal) && gVal > 20 && gVal < 300) ? gVal : null;
  const diff = goalEff ? (w - goalEff) * 7700 / 90 : 0;
  const adjRaw = Math.min(Math.max(diff, -1000), 1000);
  const target = Math.round(tdee - adjRaw);
  return [Math.round(bmr), tdee, Math.round(adjRaw), sexo === 'M' ? Math.max(target, 1500) : Math.max(target, 1200)].join();
}
function diferencias() {
  let malas = 0, n = 0;
  for (const sexo of ['M', 'F']) for (const altura of ['150', '172', '195']) for (const peso of [48, 71.4, 110])
    for (let edadIdx = 0; edadIdx < 6; edadIdx++) for (let actIdx = 0; actIdx < 5; actIdx++) for (const objetivo of ['', '60', '72,5', '95']) {
      const d = { sexo, altura, peso, edadIdx, actIdx, objetivo };
      const k = calcularKcal(d); n++;
      if ([k.bmr, k.tdee, k.adj, k.target].join() !== antigua(d)) malas++;
    }
  return `${malas} de ${n}`;
}
const base = { sexo: 'M', altura: 175, peso: 80, edadIdx: 1, actIdx: 2, objetivo: '75' };

export const CASOS = [
  ['misma cuenta que la calculadora de antes', diferencias, '0 de 2160'],
  ['0 a 8+ entrenos', () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 12].map((n) => ACT_LABELS[entrenosACategoria(n)]).join(),
    'sedentary,light,light,moderate,moderate,moderate,active,active,very_active,very_active'],
  ['texto del botón (cadena) vale igual que el número', () => entrenosACategoria('4'), 2],
  ['0 en texto es sedentario, no «sin dato»', () => entrenosACategoria('0'), 0],
  ['sin contestar no se inventa categoría', () => ['', null, undefined, 'x', -1, 2.5].map(entrenosACategoria).every((x) => x === null), true],
  ['sin edad, sin actividad o sin sexo no hay calorías', () => [{ edadIdx: null }, { actIdx: null }, { sexo: null }, { peso: '' }, { altura: 90 }].every((x) => calcularKcal({ ...base, ...x }) === null), true],
  ['peso con coma', () => calcularKcal({ ...base, peso: '80,0' }).target, calcularKcal(base).target],
  ['resumen con número', () => textoEntrenos({ ent: '4', act: '2' }, 'es'), '4 entrenos/sem'],
  ['resumen de quien solo tenía categoría', () => textoEntrenos({ act: '2' }, 'es'), '3-5 entrenos/sem'],
  ['resumen en inglés', () => textoEntrenos({ ent: '8' }, 'en'), '8+ workouts/wk'],
  ['resumen sin nada', () => textoEntrenos({}, 'es'), '—'],
];
for (const [nombre, f, esperado] of CASOS) test(nombre, () => assert.deepEqual(f(), esperado));
