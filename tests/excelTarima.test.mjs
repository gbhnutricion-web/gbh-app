// El Excel de Tarima (datos INVENTADOS, nunca de un deportista real): qué entra, qué se rechaza y con qué motivo.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leerTarima, descomprime } from "../src/excelTarima.js";
import de from "../src/i18n/de.js";
import fr from "../src/i18n/fr.js";

const CAB = ["Año", "Competición", "Club", "Categoría", "Arrancada", "Dos Tiempos", "Total", "Sinclair", "Peso Corporal", "Puesto"];
const UNA = [2026, "Copa Inventada", "Club Uno", "81", 100, 125, 225, 280.5, "79,4", 2];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Zip sin comprimir: lo justo para que abreZip lo recorra
const zip = (f) => {
  const te = new TextEncoder(), trozos = [], dir = []; let pos = 0;
  const pon = (l, b) => l.push(b), n = (v, k) => Array.from({ length: k }, (_, i) => (v >>> (8 * i)) & 255);
  for (const [nombre, texto] of Object.entries(f)) {
    const nm = te.encode(nombre), d = te.encode(texto), medio = [...n(0, 8), ...n(0, 4), ...n(d.length, 4), ...n(d.length, 4), ...n(nm.length, 2), ...n(0, 2)];
    pon(dir, [...n(0x02014b50, 4), ...n(20, 2), ...n(20, 2), ...medio, ...n(0, 10), ...n(pos, 4), ...nm]);
    const loc = [...n(0x04034b50, 4), ...n(20, 2), ...medio, ...nm, ...d];
    pon(trozos, loc); pos += loc.length;
  }
  const c = dir.flat();
  return new Uint8Array([...trozos.flat(), ...c, ...n(0x06054b50, 4), ...n(0, 4), ...n(dir.length, 2), ...n(dir.length, 2), ...n(c.length, 4), ...n(pos, 4), 0, 0]);
};
const libro = ({ cab = CAB, filas = [UNA], autor = "Real Federación Española de Halterofilia", hoja = "Historial de Persona Inventada", creado = "2026-12-01T10:00:00Z", tocado = creado } = {}) => {
  const celda = (v, c, r) => v == null ? "" : typeof v === "number" ? `<c r="${String.fromCharCode(65 + c)}${r}"><v>${v}</v></c>`
    : `<c r="${String.fromCharCode(65 + c)}${r}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  return zip({
    "docProps/core.xml": `<p xmlns:dc="d" xmlns:t="t"><dc:creator>${autor}</dc:creator><t:created>${creado}</t:created><t:modified>${tocado}</t:modified></p>`,
    "xl/workbook.xml": `<workbook><sheets><sheet name="${hoja}"/></sheets></workbook>`,
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${[cab, ...filas].map((f, i) => `<row>${f.map((v, c) => celda(v, c, i + 1)).join("")}</row>`).join("")}</sheetData></worksheet>`,
  });
};
const motivo = (b) => { try { leerTarima(b); return "entra"; } catch (e) { return e.motivo; } };
const sinDom = typeof DOMParser === "undefined" && "necesita DOMParser: se corre en el navegador";

test("descomprime bloques con código fijo y dinámico", () => {
  const x = Array.from({ length: 60 }, (_, i) => `<c r='A${i}'><v>${(i * 7919) % 1000}</v></c>`).join("");
  for (const z of [
    "s0lWKLJVdzRQt7MpszOw0S+zs9FPtrOBiBqCRS0NLdHEjcDiFsYWaOLGYHFzU3M0cROwuJm5GZq4KVjc1NIUTdwMIm5ogiZuDhY3MTZGE7cAixubGqGJW4LFjcwN0f0F8a6hJYaHIT42NED3sSHEy0boPjaEeNnSBN3LhhA/W5ih+9kQ4mlzC3RPG0J8bW6A7mtDiLfNjNC9bQjxt6kJur8NIR43MUP3uBHE48YW6B43gnjcyBIjqqEeN0T3uRHE54bG6D43gvjcFN3jRhCPW5qje9wI4nELS3SPG0E8bmGI7nEjiMfNjdE9bgTxuJkpuseNIR43NUf3uDHE4yYW6B43hnjcxAAjkUM8bmyE7nFjiMeNTNB9bgzxuaEZus+NoT5H97gxxOPo3jaGeNvSCN3bxpZQc9C9bQLxtrkZurdNDKFZEt3bJkbQPInubRNjaKbEyNwm0FyJ7m0TU2i2RPe2iRk0X6L728Qcmi/RfW4C8bmhIbrPTSA+N0b3uCnE45am6B43NYTmS3SPmxpB8yW6x02hpZoBusdNocWaEUaxBi3XTNA9bmoGzZfoHjeFRrgFusdNoUWbAbrHTaFlmxHc5wA=",
    "ZdQ7asRQEETRrTibcNS/9wF5wGuZHTiY9RtUjYOr9AaCw1P1+f76/X78HI/X+Xkd5/PzOp/v16lqV9220f3qKxZ6XH3WRM+rjznQ6+q1C32oW6LPq2cE+rp6lKPvq/s0usS1fQNLbAfFJrJTbCLvJNlkXoNmE3ouok3qeVBtYg8n2+SupNsEz0G4Cx6LcBfc9+2pG26Uu+QWlLvkRbgLvifhLvjahLvgywh3wWcQ7oKPIjwEr0l4CJ6L8BA8j9tPLng44SG4J+UhuQ3Ko+WEh+Bkh9jbyY7d3yE7xZ6D7LSeJNnpvUmyM3qUt3Fnr5LsrJ4l2Tl6l3Tn7F1SnpKbUZ6SB+El+C7Cy3qXhJf3LgmvvmoH4dVnzW9nre9aEl6jd0l49YMvwqtP20F49W3zf/kf",
  ]) assert.equal(new TextDecoder().decode(descomprime(Uint8Array.from(atob(z), (c) => c.charCodeAt(0)), x.length)), x);
});
test("el Excel de la federación entra con sus diez datos", { skip: sinDom }, () => {
  const r = leerTarima(libro({ filas: [UNA, [2025, "Liga & Copa", null, "81", null, 120, null, null, 80, null]] }));
  assert.equal(r.deportista, "Persona Inventada");
  assert.equal(r.exportado, "2026-12-01T10:00:00.000Z");
  assert.deepEqual(r.filas[0], { anio: 2026, competicion: "Copa Inventada", club: "Club Uno", cat: "81", arrancada: 100, dosTiempos: 125, total: 225, sinclair: 280.5, peso: 79.4, puesto: 2 });
  assert.deepEqual(r.filas[1], { anio: 2025, competicion: "Liga & Copa", club: null, cat: "81", arrancada: null, dosTiempos: 120, total: null, sinclair: null, peso: 80, puesto: null });
});
test("las columnas en otro orden caen en su sitio", { skip: sinDom }, () => {
  assert.deepEqual(leerTarima(libro({ cab: [...CAB].reverse(), filas: [[...UNA].reverse()] })).filas, leerTarima(libro()).filas);
});
test("lo que no es suyo se rechaza y dice por qué", { skip: sinDom }, () => {
  assert.equal(motivo(libro({ autor: "Otro" })), "no_es");
  assert.equal(motivo(libro({ hoja: "Hoja1" })), "no_es");
  assert.equal(motivo(libro({ tocado: "2026-12-01T10:07:00Z" })), "editado");
  assert.equal(motivo(libro({ cab: CAB.slice(0, 9), filas: [UNA.slice(0, 9)] })), "columnas");
  assert.equal(motivo(libro({ filas: [] })), "vacio");
  assert.equal(motivo(libro().subarray(0, 400)), "no_es");
  assert.equal(motivo(new Uint8Array([1, 2, 3])), "no_es");
});
test("cada frase de la pestaña está en alemán y francés", () => {
  const s = readFileSync(new URL("../src/Halterofilia.jsx", import.meta.url), "utf8");
  const l = [...new Set([...s.matchAll(/\ben \? "([^"]*[A-Za-z]{2}[^"]*)"/g)].map((m) => m[1]))];
  assert.ok(l.length >= 35, "solo " + l.length + " frases: el extractor se ha roto");
  // Tres frases llevan un dato detrás y el traductor las busca con su hueco
  const clave = { Competitions: "Competitions (#)", "Excel from": "Excel from {0}", "Updated on": "Updated on {0}" };
  assert.deepEqual(l.map((x) => clave[x] || x).filter((x) => de[x] === undefined || fr[x] === undefined), []);
});
