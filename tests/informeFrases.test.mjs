import test from "node:test";
import assert from "node:assert/strict";
import { CASOS } from "./informeFrases.cases.mjs";
import { TEXTOS } from "../src/informeTextos.js";
import { fechaCorta, fichas, mensajes, pesoDicho, rachaDicha } from "../src/informeFrases.js";

const nivel = (xp) => { if (!xp) return 0; let s = 0, l = 1; while (l < 500) { s += l <= 100 ? 30 : l <= 200 ? 60 : l <= 300 ? 90 : l <= 400 ? 120 : 150; if (xp < s) break; l++; } return l; };
for (const l of Object.keys(TEXTOS)) test(`la app dice lo mismo que el correo: ${l}`, () => {
  for (const { nombre, p, r, por } of CASOS) {
    const e = por[l], q = `${nombre} · ${l}`;
    assert.equal(fechaCorta(r.ini, l, e.us), e.de, q);
    assert.equal(fechaCorta(r.fin, l, e.us), e.a, q);
    assert.deepEqual(mensajes(r, l), e.frases, q);
    assert.deepEqual(fichas(r, l, p.kcal_visible).map((f) => f.slice(1)), e.fichas, q);
    assert.deepEqual(pesoDicho(r, l, e.us), e.peso, q);
    assert.deepEqual(rachaDicha(r, l, p.streak, nivel(p.xp)).map((x) => x[1]), e.racha, q);
  }
});

test("los nueve idiomas tienen las mismas frases, y ninguna vacía", () => {
  const claves = Object.keys(TEXTOS.es).sort();
  for (const [l, t] of Object.entries(TEXTOS)) {
    assert.deepEqual(Object.keys(t).sort(), claves, l);
    for (const k of claves) assert.ok((l === "fi" && k === "meses") || t[k]?.length, `${l}.${k}`);   // el finés fecha con números
    assert.equal(t.dias.length, 7, l); assert.equal(t.tomas.length, 5, l); assert.equal(t.leyenda.length, 5, l);
  }
});
