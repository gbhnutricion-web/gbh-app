// node --test tests/registroErrores.test.mjs (anexo 13 de MAESTRO-2026-1685, PEND-2026-479).
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRegistro, pilaCorta, MAX_FILAS_SESION } from '../src/registroErrores.js';

const banco = () => {
  const enviadas = [], pendientes = [];
  const anotar = crearRegistro({ enviar: (f) => enviadas.push(f), version: () => 'gbh-vX', plataforma: () => 'web',
    programar: (fn) => pendientes.push(fn), activo: true });
  return { anotar, enviadas, vaciar: () => pendientes.splice(0).forEach((fn) => fn()) };
};

test('una fila por mensaje: las repeticiones suben veces (tope 5) y salen en la misma fila', () => {
  const b = banco();
  for (let i = 0; i < 8; i++) b.anotar('pestaña', new Error('boom'));
  b.vaciar();
  assert.equal(b.enviadas.length, 1);
  assert.equal(b.enviadas[0].veces, 5);
  assert.equal(b.enviadas[0].donde, 'pestaña');
  assert.equal(b.enviadas[0].version, 'gbh-vX');
  b.anotar('pestaña', new Error('boom'));   // ya enviada: no abre otra
  b.vaciar();
  assert.equal(b.enviadas.length, 1);
});

test('freno: como mucho 5 filas por sesión', () => {
  const b = banco();
  for (let i = 0; i < 12; i++) b.anotar('global', new Error('fallo ' + i));
  b.vaciar();
  assert.equal(b.enviadas.length, MAX_FILAS_SESION);
});

test('recorta el mensaje a 300 y la pila a 5 líneas sin la URL', () => {
  const b = banco();
  const e = new Error('x'.repeat(400));
  e.stack = ['Error: x', 'at f (https://app.gbhnutricion.com/assets/index-abc.js:1:2)', 'a', 'b', 'c', 'd', 'e'].join('\n');
  b.anotar('global', e);
  b.vaciar();
  assert.equal(b.enviadas[0].mensaje.length, 300);
  assert.equal(b.enviadas[0].pila.split('\n').length, 5);
  assert.ok(!b.enviadas[0].pila.includes('https://'));
  assert.equal(pilaCorta(undefined), '');
});

test('apagado o sin enviar: no hace nada', () => {
  const enviadas = [];
  const anotar = crearRegistro({ enviar: (f) => enviadas.push(f), activo: false, programar: (fn) => fn() });
  assert.equal(anotar('global', new Error('x')), false);
  assert.equal(crearRegistro({ activo: true })('global', new Error('x')), false);
  assert.equal(enviadas.length, 0);
});
