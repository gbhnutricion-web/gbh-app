// ─── «¿Qué comiste?» por texto: «2 huevos y una tostada» → alimentos ─────────────
// Anexo 10 de MAESTRO-2026-1685 (idea de Fitia, por orden de Alejandro). SIN IA: se lee con el mismo
// diccionario de alimentos de la hoja (_NUTRI_ING: nombre, sinónimos y medidas caseras con sus gramos).
// Lógica pura: devuelve los ítems con sus números dentro (como addAli) y lo que no entendió, para que
// el paciente lo busque a mano. Tests: tests/textoLibre.test.mjs.

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const sing = (w) => (w.length > 4 && /[^aeiou]es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
const clave = (s) => norm(s).replace(/[^a-z0-9ñ ]+/g, ' ').split(' ').filter(Boolean).map(sing).join(' ');

const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  medio: 0.5, media: 0.5, 'un par de': 2, 'unos': 1, 'unas': 1 };
const GRAMOS = /^(g|gr|grs|gramos?|ml|mililitros?)$/;
// Separadores entre alimentos. «con» NO separa: «café con leche» y «tostada con tomate» son un alimento.
const SEPARA = /\s*(?:,|;|\+|\by\b|\be\b|\bmas\b)\s*/;

// ¿Parece una frase y no una búsqueda? Una cantidad delante o varios alimentos.
export function pareceFrase(texto) {
  const t = norm(texto);
  if (t.length < 3) return false;
  return /^(\d|½)/.test(t) || /^(un|una|unos|unas|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|medio|media|un par de)\s/.test(t)
    || SEPARA.test(` ${t} `.replace(/^\s+|\s+$/g, '')) && t.split(SEPARA).filter(Boolean).length > 1;
}

// Índice del diccionario: cada nombre y sinónimo, en su forma de comparar. Se prefiere el alimento
// «normal» (sin f: de fuera, sin e: estimado) y, a igualdad, el de nombre más corto.
function indice(nutri) {
  const ix = [];
  for (const [nom, e] of Object.entries(nutri || {})) {
    for (const s of [nom, ...(e.s || [])]) {
      const c = clave(s);
      if (c) ix.push({ c, nom, e, peso: (e.f ? 2 : 0) + (e.e ? 1 : 0) });
    }
  }
  return ix;
}
function buscarAlimento(texto, ix) {
  const c = clave(texto);
  if (!c) return null;
  const orden = (a, b) => a.peso - b.peso || a.nom.length - b.nom.length;
  const exacto = ix.filter((x) => x.c === c).sort(orden)[0];
  if (exacto) return exacto;
  // El nombre del diccionario contenido en lo escrito, por palabras completas: el más largo gana
  // («pechuga de pollo a la plancha» → «Pechuga de pollo»).
  const dentro = ix.filter((x) => (` ${c} `).includes(` ${x.c} `)).sort((a, b) => b.c.length - a.c.length || orden(a, b))[0];
  return dentro || null;
}

// Un trozo: [cantidad] [medida | g] [de] alimento.
function leerTrozo(trozo, ix) {
  let t = norm(trozo).replace(/^(de|del)\s+/, '');
  if (!t) return null;
  let q = null;
  let m = t.match(/^(\d+(?:[.,]\d+)?|½)\s*(.*)$/);
  if (m) { q = m[1] === '½' ? 0.5 : parseFloat(m[1].replace(',', '.')); t = m[2]; }
  else {
    const w = Object.keys(NUMEROS).sort((a, b) => b.length - a.length).find((k) => t === k || t.startsWith(k + ' '));
    if (w) { q = NUMEROS[w]; t = t.slice(w.length).trim(); }
  }
  let gramos = false;
  const pal = t.split(' ');
  if (pal[0] && GRAMOS.test(pal[0])) { gramos = true; t = pal.slice(1).join(' '); }
  const resto = t.replace(/^(de|del)\s+/, '');
  // Una medida casera delante («2 rebanadas de pan»): se prueba quitando 1-3 palabras.
  let medida = null, comida = resto;
  if (!gramos) {
    const ps = resto.split(' ');
    for (let k = Math.min(3, ps.length - 1); k >= 1 && !medida; k--) {
      const cab = ps.slice(0, k).join(' '), cola = ps.slice(k).join(' ').replace(/^(de|del)\s+/, '');
      const ali = buscarAlimento(cola, ix);
      if (!ali) continue;
      const u = (ali.e.u || []).find((uu) => clave(uu[0]) === clave(cab) || clave(uu[0]).startsWith(clave(cab) + ' '));
      if (u) { medida = u; comida = cola; }
    }
  }
  const ali = buscarAlimento(comida, ix);
  if (!ali) return { noEntendido: trozo.trim() };
  const e = ali.e;
  const cant = q == null ? 1 : q;
  if (gramos) {
    return { item: { t: 'ing', n: ali.nom, q: Math.max(1, Math.round(cant)), u: 'g', ug: 1, k: +e.k || 0, p: +e.p || 0, h: +e.h || 0, g: +e.g || 0, id: e.id || null, e: e.e ? 1 : 0 } };
  }
  // Sin medida escrita: si el alimento se llama como una de sus medidas («2 huevos» → medida «huevo»), esa;
  // si no, la primera del diccionario.
  if (!medida) medida = (e.u || []).find((uu) => clave(uu[0]) === clave(comida)) || (e.u && e.u[0]) || ['ración', 100];
  return { item: { t: 'ing', n: ali.nom, q: cant, u: medida[0], ug: +medida[1] || 100, k: +e.k || 0, p: +e.p || 0, h: +e.h || 0, g: +e.g || 0, id: e.id || null, e: e.e ? 1 : 0 } };
}

// Frase → { items, noEntendido }. null si no parece una frase (entonces manda el buscador de siempre).
export function leerFrase(texto, nutri) {
  if (!pareceFrase(texto)) return null;
  const ix = indice(nutri);
  const items = [], noEntendido = [];
  for (const tr of norm(texto).split(SEPARA).filter(Boolean)) {
    const r = leerTrozo(tr, ix);
    if (!r) continue;
    if (r.item) items.push(r.item); else noEntendido.push(r.noEntendido);
  }
  return { items, noEntendido };
}
