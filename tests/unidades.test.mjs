import test from 'node:test';
import assert from 'node:assert/strict';

// La elección se lee una sola vez por carga del módulo: cada sistema va en su propia copia.
const carga = async (sistema) => {
  globalThis.localStorage = { getItem: () => sistema, setItem() {} };
  const m = await import(`../src/unidades.js?${sistema}`);
  m.esAmericano();
  return m;
};
const us = await carga('americano'), eu = await carga('metrico');

const CASOS = [
  ['el horno pasa a Fahrenheit', 'Hornea a 200 grados', /390 °F/],
  ['un intervalo de horno', 'Horno a 180-200 °C', /355.*390 °F/],
  ['un ángulo no es un horno', 'Corta a 45º', /45º/],
  ['los gramos pasan a onzas', '200 g de arroz', /oz/],
];
for (const [que, t, r] of CASOS) test(`unidades · ${que}`, () => {
  assert.match(us.enCocina(t), r);
  assert.equal(eu.enCocina(t), t);
});
