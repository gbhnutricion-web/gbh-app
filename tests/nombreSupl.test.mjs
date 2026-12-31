import test from 'node:test';
import assert from 'node:assert/strict';
import { nombreSupl, hora12 } from '../src/nombreSupl.js';

const NOMBRES = [
  ['Creatina', 'en', 'Creatine'], ['Creatina', 'de', 'Kreatin'], ['Creatina', 'fr', 'Créatine'], ['Creatina', 'fi', 'Kreatiini'],
  ['Creatina (5G)', 'en', 'Creatine (5G)'], ['creatina monohidrato 5 g', 'sv', 'Kreatinmonohydrat 5 g'],
  ['Omega3', 'en', 'Omega-3'], ['OMEGA 3 (1 g)', 'pt', 'Ómega-3 (1 g)'], ['Cafeína 200 mg', 'it', 'Caffeina 200 mg'],
  ['Vitamina D3', 'en', 'Vitamin D3'], ['vitamina d', 'fi', 'D-vitamiini'], ['Proteína de suero', 'de', 'Molkenprotein'],
  // Un medicamento o una marca se quedan como los ha escrito quien prepara el plan.
  ['Levotiroxina', 'en', 'Levotiroxina'], ['Eutirox 50', 'de', 'Eutirox 50'],
  // En español no se toca nada; y sin nombre, nada.
  ['Creatina', '', 'Creatina'], ['Creatina', 'es', 'Creatina'], ['', 'en', ''], [null, 'en', ''],
];
for (const [n, i, sale] of NOMBRES) test(`${n} en ${i || 'español'}`, () => assert.equal(nombreSupl(n, i), sale));

test('la hora de doce en doce', () => {
  for (const [a, b] of [['15:00', '3:00 PM'], ['08:05', '8:05 AM'], ['00:30', '12:30 AM'], ['12:00', '12:00 PM'], ['23:59', '11:59 PM'], ['24:00', '24:00'], ['', '']]) assert.equal(hora12(a), b);
});
