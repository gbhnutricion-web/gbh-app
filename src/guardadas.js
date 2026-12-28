// ── Favoritas y descartadas: ¿una fila que guardó la app es ESTA receta? ──────────────────────────────
// PEND-2026-393 (1), decidida por Alejandro el 17-oct («Sí a PEND-2026-393 con tus recomendaciones»).
// Los ID se reutilizan al resubir el recetario: el 15-ago-2026 REC709-REC723 pasaron de pastas y arroces
// sencillos a sopas, y a Juan Gil, Héctor y Nerea G. las sopas que hoy ocupan esos ID les salían como
// «✅ Guardada» (MAESTRO-2026-942). El ID solo cuenta si casa también el nombre, en el MISMO orden que
// `_resolver_guardada` del servidor (gbh-server 5a5fb55):
//   1º mismo ID y el nombre guardado es el de la receta, o la fila no guardó nombre;
//   2º el nombre guardado es el de la receta (los ids 'plan_<slug>' que se guardan desde un plan);
//   3º mismo ID y los dos nombres se parecen: la misma receta renombrada (ratio de difflib >= 0,8).
// Sin red ni estado: arnés en `07. App GBH/arnes_guardadas.py` (casos de tests/guardadas.test.mjs + mutantes).

export const UMBRAL_RENOMBRADA = 0.8;

export const normNombre = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim();

// difflib.SequenceMatcher(None, a, b).ratio() de Python (sin isjunk, con autojunk), por puntos de código.
export function ratioDifflib(a, b) {
  const A = Array.from(a || ''), B = Array.from(b || '');
  const la = A.length, lb = B.length;
  if (la + lb === 0) return 1;
  const b2j = new Map();
  B.forEach((c, j) => { const l = b2j.get(c); if (l) l.push(j); else b2j.set(c, [j]); });
  if (lb >= 200) {                                   // autojunk: fuera los elementos «populares» de b
    const ntest = Math.floor(lb / 100) + 1;
    for (const [c, l] of [...b2j]) if (l.length > ntest) b2j.delete(c);
  }
  const masLarga = (alo, ahi, blo, bhi) => {
    let besti = alo, bestj = blo, bestsize = 0, j2len = new Map();
    for (let i = alo; i < ahi; i++) {
      const nuevo = new Map();
      for (const j of (b2j.get(A[i]) || [])) {
        if (j < blo) continue;
        if (j >= bhi) break;
        const k = (j2len.get(j - 1) || 0) + 1;
        nuevo.set(j, k);
        if (k > bestsize) { besti = i - k + 1; bestj = j - k + 1; bestsize = k; }
      }
      j2len = nuevo;
    }
    while (besti > alo && bestj > blo && A[besti - 1] === B[bestj - 1]) { besti--; bestj--; bestsize++; }
    while (besti + bestsize < ahi && bestj + bestsize < bhi && A[besti + bestsize] === B[bestj + bestsize]) bestsize++;
    return [besti, bestj, bestsize];
  };
  let M = 0;
  const cola = [[0, la, 0, lb]];
  while (cola.length) {
    const [alo, ahi, blo, bhi] = cola.pop();
    const [i, j, k] = masLarga(alo, ahi, blo, bhi);
    if (k) {
      M += k;
      if (alo < i && blo < j) cola.push([alo, i, blo, j]);
      if (i + k < ahi && j + k < bhi) cola.push([i + k, ahi, j + k, bhi]);
    }
  }
  return 2 * M / (la + lb);
}

// fila: {recipe_id, nombre} de saved_recipes / discarded_recipes · rec: {id_receta, nombre} del recetario.
export function refiereA(fila, rec) {
  if (!fila || !rec) return false;
  const guardado = normNombre(fila.nombre);
  const nombre = normNombre(rec.nombre);
  const mismoId = fila.recipe_id != null && rec.id_receta != null
    && String(fila.recipe_id) === String(rec.id_receta);
  if (mismoId && (!guardado || guardado === nombre)) return true;
  if (guardado && guardado === nombre) return true;
  if (mismoId && guardado && nombre) return ratioDifflib(nombre, guardado) >= UMBRAL_RENOMBRADA;
  return false;
}
