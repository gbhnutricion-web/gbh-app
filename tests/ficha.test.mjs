import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// La ficha de la tienda va en los mismos idiomas que la app. El 1-ene-2027 la app hablaba ocho y la tienda, uno.
const lee = (r) => readFileSync(new URL(r, import.meta.url), "utf8");
const ficha = JSON.parse(lee("../tienda/ficha.json"));
const ZONAS = { es: ["es-ES"], mx: ["es-MX"], en: ["en-GB", "en-US"], fr: ["fr-FR"], de: ["de-DE"], pt: ["pt-PT"], it: ["it"], sv: ["sv"], fi: ["fi"] };
const TOPES = { nombre: 30, subtitulo: 30, claves: 100, promo: 170, descripcion: 4000 };

test("cada idioma de la app tiene su ficha en la tienda", () => {
  const bloque = lee("../src/i18n/capa.js").match(/const IDIOMAS = \{([\s\S]*?)\n\}/)[1];
  const idiomas = new Set(["es", "mx", "en", ...[...bloque.matchAll(/^\s*"?([a-z]{2})"?\s*:/gm)].map((m) => m[1])]);
  assert.ok(idiomas.size >= 9);
  for (const i of idiomas) {
    assert.ok(ZONAS[i], `sin zona de la tienda para ${i}`);
    for (const z of ZONAS[i]) assert.ok(ficha[z], `sin textos para ${z}`);
  }
});

test("la ficha cabe en los límites de Apple y no lleva precios", () => {
  for (const [z, f] of Object.entries(ficha)) {
    for (const [k, tope] of Object.entries(TOPES)) assert.ok(f[k] && [...f[k]].length <= tope, `${z}: ${k} ${[...(f[k] || "")].length}/${tope}`);
    assert.ok(!/\d\s?[€$£]|[€$£]\s?\d/.test(Object.values(f).join(" ")), `${z}: lleva un precio`);
  }
});

test("ninguna descripción está repetida sin traducir", () => {
  const d = Object.entries(ficha).filter(([z]) => !/^(es|en)-/.test(z)).map(([, f]) => f.descripcion);
  assert.equal(new Set(d).size, d.length);
});
