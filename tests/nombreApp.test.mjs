// El nombre y el icono de la app, en cada idioma (1-ene-2027).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NOMBRES, fichaNombre, rutaManifiesto } from "../src/i18n/nombreApp.js";

const pub = (r) => new URL(`../public${r.split("?")[0]}`, import.meta.url);

test("cada idioma tiene su manifiesto, con su nombre y su descripción", () => {
  assert.deepEqual(Object.keys(NOMBRES).sort(), ["de", "en", "es", "fi", "fr", "it", "pt", "sv"]);
  for (const [l, f] of Object.entries(NOMBRES)) {
    const m = JSON.parse(readFileSync(pub(rutaManifiesto(l)), "utf8"));
    assert.equal(m.lang, l); assert.equal(m.name, f.nombre); assert.equal(m.short_name, f.nombre); assert.equal(m.description, f.lema);
    assert.equal(m.start_url, "/");
    for (const i of [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)]) assert.ok(existsSync(pub(i.src)), i.src);
    assert.ok(m.icons.some((i) => i.purpose === "maskable") && m.icons.some((i) => i.purpose === "any"));
  }
});

test("México lleva el español y un idioma desconocido también", () => {
  assert.equal(fichaNombre("mx").nombre, "GBH Nutrición"); assert.equal(rutaManifiesto("mx"), "/manifest.json");
  assert.equal(fichaNombre("nl").nombre, "GBH Nutrición"); assert.equal(rutaManifiesto("nl"), "/manifest.json");
});
