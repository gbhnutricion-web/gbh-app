// El icono de la app según el conjunto de Bo: la regla, y que los 22 dibujos estén donde los busca cada móvil.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ICONOS_BO, ICONO_AUTOMATICO, conjuntoPuesto, iconoTras } from "../src/motorIcono.js";

const raiz = new URL("../", import.meta.url);
// ⛔ En Android un icono publicado no se puede quitar nunca: quien lo llevara puesto se quedaría sin la app en el
// cajón al actualizar. Aquí solo se añade; si esta lista falla por uno que falta, se devuelve a motorIcono.js.
const PUBLICADOS = ["angel", "azucar", "brasa", "brocoli", "buho", "burro", "campeon", "chef", "clasica", "cometa", "conejo",
  "enfermeria", "mago", "marea", "payaso", "pirata", "policia", "ricachon", "tempano", "unicornio", "vaquero", "zorro"];

test("no se pierde ningún icono publicado", () => {
  for (const id of PUBLICADOS) assert.ok(ICONOS_BO.includes(id), id);
  assert.equal(new Set(ICONOS_BO).size, ICONOS_BO.length);
});

test("cada conjunto de la app tiene su icono, y cada icono sus cuatro dibujos", () => {
  const app = readFileSync(new URL("src/App.jsx", raiz), "utf8");
  const lista = app.slice(app.indexOf("CONJUNTOS = ["), app.indexOf("];", app.indexOf("CONJUNTOS = [")));
  const ids = [...lista.matchAll(/\bid:\s*"([a-z_]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 22, `conjuntos leídos: ${ids.length}`);
  for (const id of ids) assert.ok(ICONOS_BO.includes(id), `sin icono: ${id}`);
  for (const id of ICONOS_BO) for (const f of [`resources/iconos/apple/${id}.png`, `resources/iconos/google/${id}.webp`,
    `resources/iconos/google/${id}_antiguo.webp`, `public/icons/bo/${id}.webp`]) assert.ok(existsSync(new URL(f, raiz)), f);
});

const ACC = [{ id: "a1", set: "a" }, { id: "a2", set: "a" }, { id: "b1", set: "b" }, { id: "suelto" }];
const CON = [{ id: "a", piezas: ["a1", "a2"] }, { id: "b", piezas: ["b1"] }];
test("conjunto puesto: entero y sin piezas de otro", () => {
  assert.equal(conjuntoPuesto([], CON, ACC), "");
  assert.equal(conjuntoPuesto(["a1"], CON, ACC), "");
  assert.equal(conjuntoPuesto(["a1", "a2"], CON, ACC), "a");
  assert.equal(conjuntoPuesto(["a1", "a2", "suelto"], CON, ACC), "a");
  assert.equal(conjuntoPuesto(["a1", "a2", "b1"], CON, ACC), "");
});

const caso = (o) => iconoTras({ plataforma: "ios", antes: "", despues: "mago", actual: "", preguntar: false, ...o });
test("iPhone cambia solo; Android pregunta", () => {
  assert.deepEqual(ICONO_AUTOMATICO, { ios: true, android: false });
  assert.deepEqual(caso({}), { accion: "cambiar", icono: "mago" });
  assert.deepEqual(caso({ plataforma: "android" }), { accion: "preguntar", icono: "mago" });
  assert.deepEqual(caso({ preguntar: true }), { accion: "preguntar", icono: "mago" });
});
test("quitarse el conjunto propone el de siempre", () => {
  assert.deepEqual(caso({ antes: "mago", despues: "", actual: "mago" }), { accion: "cambiar", icono: "" });
  assert.equal(caso({ antes: "mago", despues: "", actual: "" }).accion, "nada");
});
test("no hace nada si no cambió, si ya lo lleva, si no se puede o si no hay dibujo", () => {
  assert.equal(caso({ antes: "mago" }).accion, "nada");
  assert.equal(caso({ actual: "mago" }).accion, "nada");
  assert.equal(caso({ actual: null }).accion, "nada");
  assert.equal(caso({ despues: "inventado" }).accion, "nada");
});
