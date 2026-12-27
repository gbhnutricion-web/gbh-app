// Bo como imagen guardada (26-dic-2026): se dibuja UNA vez con el motor de la bolita
// de lana y se reutiliza. Rankings: <img>. Juegos: lienzos ya pintados que se copian
// en cada cuadro (una copia, en vez de cientos de rectángulos).
import { crearBo, ESTADOS_BO } from "./boBola.js";

const NS = "http://www.w3.org/2000/svg";
// Posturas que solo usan los juegos. `giro`: hacia dónde mira (radianes).
const JUEGO = {
  corre1: { giro: .62, p: { bo: .32, bw: 17, plx: -16, ply: -3, plr: 24, pdx: -14, pdy: -15, pdr: 16, lr: 62, dr: 8, lx: 4, dx: 2, el: -6, er: 8, r: 3 } },
  corre2: { giro: .62, p: { bo: .32, bw: 17, plx: 14, ply: -15, plr: -18, pdx: 16, pdy: -3, pdr: -22, lr: 8, dr: 62, lx: 2, dx: 4, el: 8, er: -6, r: 5 } },
  salta: { giro: .62, p: { bo: .9, bw: 21, bs: 1, ce: 5, lr: 128, dr: 128, ly: -44, dy: -44, plr: 26, pdr: 26, ply: -8, pdy: -8, el: 30, er: 30, sy: 1.05, sx: .97, r: -5 } },
  mareado: { giro: 0, p: { ol: 1.05, od: 1.05, ce: 5, ca: 8, bw: 15, bo: .5, bs: -.5, co: .25, el: -14, er: -14, lr: 58, dr: 58 } },
};
for (const k in JUEGO) ESTADOS_BO[k] = JUEGO[k].p;

// Encuadre: `caja` es el hueco de siempre (Bo entero, con aire para gorros); `cara`, el del ranking.
const CAJA = [-20, -34, 300, 296], CARA = [22, 14, 216, 216], CARA_GORRO = [2, -30, 256, 256];
const ALTOS = /gorro|corona|sombrero|policia|cofia|aureola|tricornio|soldado|chistera|cuernounicornio|cuernos|orejas(burro|conejo|zorro)|penachos|peluca|flor/;

const urls = new Map();
export function urlBo(color, ropa = [], estado = "feliz", encuadre = "caja") {
  const clave = [color.id, color.W, color.w, ropa.join(), estado, encuadre].join("|");
  let u = urls.get(clave);
  if (u) return u;
  const svg = document.createElementNS(NS, "svg");
  const bo = crearBo(svg, { estado, quieto: true, color, ropa });
  if (JUEGO[estado]) bo.pose(JUEGO[estado].giro);
  bo.para();
  const v = encuadre === "cara" ? (ALTOS.test(ropa.join()) ? CARA_GORRO : CARA) : CAJA;
  svg.setAttribute("viewBox", v.join(" "));
  svg.setAttribute("width", v[2]); svg.setAttribute("height", v[3]);
  const sombra = svg.querySelector('[data-p="sombra"]'); if (sombra) sombra.remove();
  svg.querySelectorAll("*").forEach(n => { if (n.style && n.style.display === "none") n.remove(); });
  u = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  if (urls.size > 120) urls.delete(urls.keys().next().value);
  urls.set(clave, u);
  return u;
}

// Bo de cara en PNG cuadrado (base64 sin cabecera), para los avisos del móvil: el sistema
// no sabe pintar SVG. Si algo falla devuelve '' y el aviso sale sin avatar.
export function pngBo(color, ropa = [], lado = 192) {
  return new Promise((ok) => {
    const fin = setTimeout(() => ok(""), 4000);
    try {
      const im = new Image();
      im.onerror = () => { clearTimeout(fin); ok(""); };
      im.onload = () => {
        clearTimeout(fin);
        try {
          const c = document.createElement("canvas");
          c.width = c.height = lado;
          const x = c.getContext("2d");
          x.fillStyle = "#0F4A2A"; x.fillRect(0, 0, lado, lado);
          const m = lado * .05;
          x.drawImage(im, m, m, lado - 2 * m, lado - 2 * m);
          ok(c.toDataURL("image/png").split(",")[1] || "");
        } catch { ok(""); }
      };
      im.src = urlBo(color, ropa, "feliz", "cara");
    } catch { clearTimeout(fin); ok(""); }
  });
}

// Un SVG pintado una sola vez en su propio lienzo, a la resolución del juego.
// Hasta que está listo (unos ms) no pinta nada.
export function lienzo(url, ancho, alto, escala) {
  const o = { c: null, w: ancho, h: alto };
  const im = new Image();
  im.onload = () => {
    const c = document.createElement("canvas");
    c.width = Math.ceil(ancho * escala); c.height = Math.ceil(alto * escala);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    o.c = c;
  };
  im.src = url;
  return o;
}
// Bo para un juego: `lado` es el hueco de 32×32 de antes. Los pies pisan el borde inferior.
export const boLienzo = (color, ropa, estado, lado, escala) =>
  lienzo(urlBo(color, ropa, estado), lado * 1.36, lado * 1.342, escala);
export function pintaBo(ctx, o, x, y, lado) {
  if (o && o.c) ctx.drawImage(o.c, x - lado * .18, y - lado * .256, lado * 1.36, lado * 1.342);
}
