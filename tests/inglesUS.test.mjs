import test from 'node:test';
import assert from 'node:assert/strict';
import { inglesUS, buscarUS } from '../src/inglesUS.js';

const CASOS = [
  ['At 20:00 if something is still to log', 'At 8:00 PM if something is still to log'],
  ['you\'d have to take it before 6:00', 'you\'d have to take it before 6:00 AM'],
  ['🥩 Mince', '🥩 Ground meat'],
  ['of energy drink (32 mg per 100 mL; check the label)', 'of energy drink (80 mg per 8.4 fl oz; check the label)'],
  ['150 g courgette, 1 aubergine', '150 g zucchini, 1 eggplant'],
  ['Courgette and prawn risotto', 'Zucchini and shrimp risotto'],
  ['Add the minced beef', 'Add the ground beef'],
  ['1 dessertspoon olive oil', '2 teaspoons olive oil'],
  ['2 heaped dessertspoons cocoa', '4 heaping teaspoons cocoa'],
  ['Mince the garlic', 'Mince the garlic'],
  ['Write your name and surname', 'Write your first and last name'],
  ['Coeliac disease', 'Celiac disease'],
  ['Your favourite programme', 'Your favorite program'],
  ['Organise your week', 'Organize your week'],
  ['Exercise and promise otherwise', 'Exercise and promise otherwise'],
  ['Data analyses', 'Data analyses'],
  ['Calling the filling rolled', 'Calling the filling rolled'],
];
for (const [antes, despues] of CASOS) test(antes, () => assert.equal(inglesUS(antes), despues));

test('dos pasadas dejan lo mismo que una', () => {
  for (const [antes] of CASOS) assert.equal(inglesUS(inglesUS(antes)), inglesUS(antes));
});
test('el buscador entiende las palabras de allí', () => {
  assert.deepEqual(buscarUS('shrimp'), ['shrimp', 'prawn']);
  assert.deepEqual(buscarUS('Zucchini'), ['Zucchini', 'courgette']);
  assert.deepEqual(buscarUS('chicken'), ['chicken']);
  assert.deepEqual(buscarUS('eggplants'), ['eggplants', 'aubergine']);
  assert.deepEqual(buscarUS('ground beef'), ['ground beef', 'minced beef']);
});
