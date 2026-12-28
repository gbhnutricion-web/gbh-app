import test from "node:test";
import assert from "node:assert/strict";
import { CASOS } from "./semanaPasada.cases.mjs";
for (const c of CASOS) test(c.que, () => assert.ok(c.prueba()));
