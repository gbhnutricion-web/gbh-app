import test from "node:test";
import assert from "node:assert/strict";
import { correoPin } from "../src/correoPin.js";

// El reloj de Apps Script (gbh_pin_olvidado.gs) busca los correos por este asunto: sin él, nadie manda el PIN nuevo.
const CLAVE = "He olvidado mi PIN";
const IDIOMAS = ["es", "mx", "en", "de", "fr", "pt", "sv", "fi", "it", "xx", undefined];

test("el correo del PIN lleva la clave del reloj y la cuenta en los nueve idiomas", () => {
  for (const l of IDIOMAS) for (const sinPin of [true, false]) {
    const u = new URL(correoPin("buzon@ejemplo.es", " Prueba@Ejemplo.ES ", sinPin, l));
    assert.equal(u.pathname, "buzon@ejemplo.es");
    assert.ok(u.searchParams.get("subject").includes(CLAVE), `asunto en ${l}`);
    assert.ok(u.searchParams.get("body").endsWith("prueba@ejemplo.es"), `cuenta en ${l}`);
  }
});
test("fuera del español, el asunto no va solo en español", () => {
  for (const l of ["en", "de", "fr", "pt", "sv", "fi", "it"]) {
    assert.ok(!new URL(correoPin("b@e.es", "a@e.es", false, l)).searchParams.get("subject").startsWith(CLAVE), l);
  }
});
