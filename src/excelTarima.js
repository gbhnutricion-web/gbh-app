// Lee el Excel que se descarga de una ficha de Tarima (fedehalter.org). Única entrada de marcas de la pestaña
// Halterofilia (29-dic-2026): no hay alta a mano. Un .xlsx es un zip con XML dentro; se abre aquí mismo, sin
// librería y sin subir el fichero: al servidor solo van las filas.
//   leerTarima(bytes) → { deportista, exportado, filas }  ·  si no vale, Error con .motivo:
//   no_es (no es el de la federación) · editado (se guardó con otro programa) · columnas · vacio
const mal = (motivo) => Object.assign(new Error(motivo), { motivo });
const TOPE = 8e6;   // un XML descomprimido más grande que esto no es un historial

// Inflate (RFC 1951)
const BASE_L = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
const EXTRA_L = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
const BASE_D = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
const EXTRA_D = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
const ORDEN = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
const arbol = (largos) => {
  const n = new Uint16Array(16), pos = new Uint16Array(16), simbolos = [];
  for (const l of largos) if (l) n[l]++;
  for (let i = 1; i < 16; i++) pos[i] = pos[i - 1] + n[i - 1];
  largos.forEach((l, s) => { if (l) simbolos[pos[l]++] = s; });
  return { n, simbolos };
};
const FIJO_L = arbol(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
const FIJO_D = arbol(Array(30).fill(5));

export function descomprime(b, tam) {
  if (tam > TOPE) throw mal("no_es");
  const sale = new Uint8Array(tam);
  let p = 0, resto = 0, hay = 0, o = 0;
  const bits = (n) => {
    while (hay < n) { if (p >= b.length) throw mal("no_es"); resto |= b[p++] << hay; hay += 8; }
    const v = resto & ((1 << n) - 1); resto >>>= n; hay -= n; return v;
  };
  const simbolo = (a) => {
    let codigo = 0, primero = 0, i = 0;
    for (let l = 1; l < 16; l++) {
      codigo |= bits(1);
      const c = a.n[l];
      if (codigo - c < primero) return a.simbolos[i + codigo - primero];
      i += c; primero = (primero + c) << 1; codigo <<= 1;
    }
    throw mal("no_es");
  };
  const pon = (x) => { if (o >= tam) throw mal("no_es"); sale[o++] = x; };
  let fin = 0;
  while (!fin) {
    fin = bits(1);
    const tipo = bits(2);
    if (tipo === 0) {
      resto = 0; hay = 0;
      const l = b[p] | (b[p + 1] << 8); p += 4;
      if (!(p + l <= b.length)) throw mal("no_es");
      for (let i = 0; i < l; i++) pon(b[p++]);
      continue;
    }
    if (tipo === 3) throw mal("no_es");
    let L = FIJO_L, D = FIJO_D;
    if (tipo === 2) {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, lc = Array(19).fill(0), t = [];
      for (let i = 0; i < nc; i++) lc[ORDEN[i]] = bits(3);
      const C = arbol(lc);
      while (t.length < nl + nd) {
        const s = simbolo(C);
        if (s < 16) { t.push(s); continue; }
        const v = s === 16 ? t[t.length - 1] : 0;
        for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r--;) t.push(v);
      }
      L = arbol(t.slice(0, nl)); D = arbol(t.slice(nl, nl + nd));
    }
    for (;;) {
      const s = simbolo(L);
      if (s < 256) { pon(s); continue; }
      if (s === 256) break;
      const largo = BASE_L[s - 257] + bits(EXTRA_L[s - 257]), d = simbolo(D), atras = BASE_D[d] + bits(EXTRA_D[d]);
      if (!(atras <= o)) throw mal("no_es");
      for (let i = 0; i < largo; i++) pon(sale[o - atras]);
    }
  }
  return sale;
}

// { nombre: () => texto } a partir del directorio central del zip
function abreZip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), u2 = (i) => v.getUint16(i, true), u4 = (i) => v.getUint32(i, true);
  let f = b.length - 22;
  while (f >= 0 && f > b.length - 66000 && u4(f) !== 0x06054b50) f--;
  if (f < 0 || u4(f) !== 0x06054b50) throw mal("no_es");
  const dentro = {}, td = new TextDecoder();
  for (let i = u4(f + 16), n = u2(f + 10); n--;) {
    if (u4(i) !== 0x02014b50) throw mal("no_es");
    const metodo = u2(i + 10), comp = u4(i + 20), tam = u4(i + 24), ln = u2(i + 28), loc = u4(i + 42);
    dentro[td.decode(b.subarray(i + 46, i + 46 + ln))] = () => {
      const d = loc + 30 + u2(loc + 26) + u2(loc + 28), t = b.subarray(d, d + comp);
      if (metodo !== 0 && metodo !== 8) throw mal("no_es");
      return td.decode(metodo ? descomprime(t, tam) : t);
    };
    i += 46 + ln + u2(i + 30) + u2(i + 32);
  }
  return dentro;
}

const COLUMNAS = [["anio", "ano"], ["competicion", "competicion"], ["club", "club"], ["cat", "categoria"], ["arrancada", "arrancada"], ["dosTiempos", "dos tiempos"],
  ["total", "total"], ["sinclair", "sinclair"], ["peso", "peso corporal"], ["puesto", "puesto"]];
const TEXTO = new Set(["competicion", "club", "cat"]);
const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const num = (s) => { const n = Number(String(s ?? "").trim().replace(",", ".")); return String(s ?? "").trim() === "" || !Number.isFinite(n) ? null : n; };

function lee(bytes) {
  const zip = abreZip(bytes);
  const xml = (f) => { if (!zip[f]) throw mal("no_es"); return new DOMParser().parseFromString(zip[f](), "application/xml"); };
  const de = (n, t) => Array.from(n.getElementsByTagNameNS("*", t));
  const txt = (n, t) => (de(n, t)[0]?.textContent || "").trim();

  const nucleo = xml("docProps/core.xml"), creado = Date.parse(txt(nucleo, "created")), tocado = Date.parse(txt(nucleo, "modified"));
  const nombre = (de(xml("xl/workbook.xml"), "sheet")[0]?.getAttribute("name") || "").match(/^Historial de (.+)$/);
  if (llano(txt(nucleo, "creator")) !== "real federacion espanola de halterofilia" || !nombre || !creado) throw mal("no_es");
  // Tarima escribe las dos fechas a la vez; al guardarlo con Excel, Numbers o Sheets cambia la segunda
  if (!(Math.abs(tocado - creado) <= 5000)) throw mal("editado");

  const comunes = zip["xl/sharedStrings.xml"] ? de(xml("xl/sharedStrings.xml"), "si").map((s) => de(s, "t").map((t) => t.textContent).join("")) : [];
  const filas = de(xml("xl/worksheets/sheet1.xml"), "row").map((r) => {
    const f = {};
    for (const c of de(r, "c")) {
      const v = c.getAttribute("t") === "s" ? comunes[Number(txt(c, "v") || NaN)] : c.getAttribute("t") === "inlineStr" ? txt(c, "t") : txt(c, "v");
      f[(c.getAttribute("r") || "").replace(/\d+/g, "")] = v ?? "";
    }
    return f;
  });
  const donde = {};
  for (const [letra, v] of Object.entries(filas[0] || {})) { const c = COLUMNAS.find(([, t]) => t === llano(v)); if (c) donde[c[0]] = letra; }
  if (COLUMNAS.some(([k]) => !donde[k])) throw mal("columnas");
  const marcas = filas.slice(1).map((f) => Object.fromEntries(COLUMNAS.map(([k]) => {
    const v = f[donde[k]];
    return [k, TEXTO.has(k) ? String(v ?? "").trim() || null : num(v)];
  }))).filter((m) => m.anio && m.competicion);
  if (!marcas.length) throw mal("vacio");
  return { deportista: nombre[1].trim(), exportado: new Date(creado).toISOString(), filas: marcas };
}

export function leerTarima(bytes) {
  try { return lee(bytes); } catch (e) { throw e.motivo ? e : mal("no_es"); }
}
