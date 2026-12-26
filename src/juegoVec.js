// Dibujos de los juegos al estilo del Bo de lana (26-dic-2026): formas llenas, sin píxel.
// Cada uno se pinta una vez en su lienzo y luego solo se copia. Mismas medidas y anclajes
// que los sprites de antes: las colisiones no cambian.
import { lienzo } from "./boImagen.js";

const svg = (w, h, d) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${d}</svg>`);

// Cabeza de lobo, 104×96. Mira a la oveja (izquierda).
const lobo = (c, osc, cl, hocico, extra = "") => `
<path d="M14 46C8 26 9 8 16 4c5-2 21 12 28 24zM90 46c6-20 5-38-2-42-5-2-21 12-28 24z" fill="${osc}"/>
<path d="M19 36c-3-12-3-20 0-24 5 3 12 11 16 18zM85 36c3-12 3-20 0-24-5 3-12 11-16 18z" fill="#F2A7B0"/>
<path d="M52 18c26 0 40 13 41 31l7 9-9 3 3 10-11 1c-6 14-16 22-31 22s-25-8-31-22l-11-1 3-10-9-3 7-9c1-18 15-31 41-31z" fill="${c}"/>
<path d="M52 18c7 0 11 6 9 14-2 7-5 10-9 14-4-4-7-7-9-14-2-8 2-14 9-14z" fill="${osc}" opacity=".55"/>
<path d="M50 52c16 0 27 9 27 21 0 13-11 21-27 21S23 86 23 73c0-12 11-21 27-21z" fill="${hocico}"/>
<ellipse cx="32" cy="45" rx="10" ry="11" fill="#fff"/><ellipse cx="69" cy="45" rx="10" ry="11" fill="#fff"/>
<ellipse cx="29.500" cy="47" rx="5.500" ry="7" fill="#1D232B"/><ellipse cx="66" cy="47" rx="5.500" ry="7" fill="#1D232B"/>
<circle cx="27.500" cy="44" r="2" fill="#fff"/><circle cx="64" cy="44" r="2" fill="#fff"/>
<path d="M19 33l24 7M82 33l-24 7" stroke="${osc}" stroke-width="7" stroke-linecap="round"/>
<path d="M38 57c0-5 5-7 11-7s11 2 11 7c0 6-6 10-11 10s-11-4-11-10z" fill="#1D232B"/><ellipse cx="45" cy="55" rx="3.500" ry="2" fill="#fff" opacity=".55"/>
<path d="M31 72c6 6 32 6 38 0-1 11-8 17-19 17s-18-6-19-17z" fill="#6E1F2A"/><path d="M34 74l4 8 4-6zM66 74l-4 8-4-6z" fill="#fff"/>
<path d="M41 85c4-4 14-4 18 0-3 3-6 4-9 4s-6-1-9-4z" fill="#EF7C86"/>${extra}`;
const CORONA = `<path d="M22 30L17 5l15 11L52 0l20 16L87 5l-5 25z" fill="#FFC928"/><path d="M21 25h62l-1 9c-18 5-42 5-60 0z" fill="#E3A008"/>
<circle cx="17" cy="5" r="4" fill="#FFE48A"/><circle cx="52" cy="3" r="4.500" fill="#FFE48A"/><circle cx="87" cy="5" r="4" fill="#FFE48A"/>
<circle cx="52" cy="29" r="4" fill="#E5484D"/><circle cx="35" cy="28" r="3" fill="#43B87A"/><circle cx="69" cy="28" r="3" fill="#43B87A"/>`;
const rey = (c, o, h) => `<g transform="translate(0 12)">${lobo(c, o, "", h)}</g><g transform="translate(9.400 4) scale(.82)">${CORONA}</g>`;

// Aves, 48×36, volando hacia la izquierda.
const ave = (c, osc, cabeza, pico, arriba) => `
<path d="M33 20l14-3-5 5 5 4-14 1z" fill="${osc}"/>
${arriba ? "" : `<path d="M22 22c4 2 12 2 17-1-2 9-8 14-15 15-2-5-3-9-2-14z" fill="${osc}"/>`}
<path d="M8 19c0-7 6-11 13-10 9 1 17 6 17 12 0 5-6 8-15 8S8 26 8 19z" fill="${c}"/>
<circle cx="14" cy="16" r="9" fill="${cabeza}"/><path d="M7 14L0 18l7 4z" fill="${pico}"/>
<circle cx="12" cy="14" r="4" fill="#fff"/><circle cx="11" cy="14.500" r="2.200" fill="#1D232B"/><path d="M7 9l8 2" stroke="${osc}" stroke-width="2.500" stroke-linecap="round"/>
${arriba ? `<path d="M20 19C20 9 26 2 35 0c2 8 0 16-6 21-4 2-8 1-9-2z" fill="${osc}"/>` : ""}`;

// Avión, 99×55, hacia la derecha. La cabina queda en x≈52, y≈21.
const avion = (giro) => `
<path d="M3 1h10c6 0 9 13 14 22H9z" fill="#E3A008"/><path d="M1 28c0-4 3-6 8-6h18v12H9c-5 0-8-2-8-6z" fill="#C98A00"/>
<path d="M8 20h58c13 0 19 4 19 10S75 40 60 40H34C20 40 8 32 8 20z" fill="#3DB06B"/>
<path d="M66 20c13 0 19 4 19 10S75 40 60 40c7-4 9-14 6-20z" fill="#2A8A50"/>
<path d="M69 14c5 0 8 3 9 7H67z" fill="#CFF1FB"/>
<rect x="84" y="25" width="9" height="10" rx="4" fill="#2B3440"/>
${giro ? `<ellipse cx="94" cy="30" rx="2.500" ry="24" fill="#fff" opacity=".6"/>` : `<rect x="92" y="14" width="4.500" height="32" rx="2.200" fill="#2B3440"/>`}`;
const FRENTE = `<path d="M29 21h47v13c-4 4-9 6-16 6H34c-3 0-5-1-5-3z" fill="#3DB06B"/><path d="M29 21h47v4H29z" fill="#6FD396"/>
<path d="M30 36h32c4 0 5 3 2 6-5 6-12 8-19 7-8-1-14-6-15-13z" fill="#FFC928"/><path d="M34 43c6 3 20 3 27 1-5 5-10 6-16 5-5-1-9-3-11-6z" fill="#E3A008"/>`;
const anillo = (a) => `<g transform="translate(44 57)" fill="none"><path d="${a}" stroke="#D99A00" stroke-width="12"/><path d="${a}" stroke="#FFC928" stroke-width="8"/><path d="${a}" stroke="#FFE99A" stroke-width="2.500" transform="scale(1.03)"/></g>`;

const nube = (c, o) => `<g fill="${c}" opacity="${o}"><circle cx="16" cy="19" r="10"/><circle cx="31" cy="13" r="13"/><circle cx="46" cy="18" r="10"/><rect x="7" y="17" width="49" height="12" rx="6"/></g>`;
const mata = (c, cl) => `<path d="M2 14C1 8 2 5 4 3c2 3 3 6 3 9 0-5 2-9 4-12 2 4 3 8 2 12 1-3 3-6 5-7 1 3 0 6-2 9z" fill="${c}"/><path d="M8 14c0-5 1-8 3-11 1 4 1 8 0 11z" fill="${cl}"/>`;

const DIBUJOS = {
  lobo: [78, 72, `<g transform="scale(.75)">${lobo("#7D8CA0", "#566476", "", "#E6ECF2")}</g>`],
  rey: [104, 108, rey("#6B6F9A", "#474A73", "#E4E2F2")],
  reyHerido: [104, 108, rey("#E0797C", "#B0464E", "#FBE3E3")],
  cuervoSube: [48, 36, ave("#4A5470", "#2C3350", "#4A5470", "#FFB020", true)],
  cuervoBaja: [48, 36, ave("#4A5470", "#2C3350", "#4A5470", "#FFB020", false)],
  aguilaSube: [48, 36, ave("#A9713B", "#7A4C22", "#FFF6E6", "#FFB020", true)],
  aguilaBaja: [48, 36, ave("#A9713B", "#7A4C22", "#FFF6E6", "#FFB020", false)],
  avion: [99, 55, avion(false)], avionGira: [99, 55, avion(true)], avionFrente: [99, 55, FRENTE],
  anilloAlto: [88, 114, anillo("M-37 2A37 50 0 0 1 37 2")],
  anilloBajo: [88, 114, anillo("M-37 0A37 50 0 0 0 37 0")],
  moneda: [29, 29, `<circle cx="14.500" cy="15.500" r="13" fill="#C98A00"/><circle cx="14.500" cy="13.500" r="13" fill="#FFC928"/><circle cx="14.500" cy="13.500" r="9.500" fill="#FFDB66"/>
<path d="M19 9.500a5.500 5.500 0 1 0 0 8M8 12h7M8 15.200h6" fill="none" stroke="#B87A00" stroke-width="2.200" stroke-linecap="round"/><path d="M5 9c1-3 4-5 7-6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`],
  nubeNoche: [60, 32, nube("#FFD3AE", .3)], nubeDia: [72, 38, `<g transform="scale(1.200)">${nube("#fff", .92)}</g>`], nubeLejos: [45, 24, `<g transform="scale(.75)">${nube("#fff", .45)}</g>`],
  mata: [20, 14, mata("#3E9A4B", "#6FD07A")],
};

export function cargaDibujos(escala) {
  const o = {};
  for (const k in DIBUJOS) { const [w, h, d] = DIBUJOS[k]; o[k] = lienzo(svg(w, h, d), w, h, escala); }
  return o;
}
export function pon(ctx, o, x, y, w = o.w, h = o.h) { if (o && o.c) ctx.drawImage(o.c, x, y, w, h); }

export function redondo(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// Pieza con canto inferior, como los botones: color plano y 4 px más oscuros debajo.
export function ficha(ctx, x, y, w, h, color, canto, r = 12, alto = 4) {
  ctx.fillStyle = canto; redondo(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = color; redondo(ctx, x, y, w, h - alto, r); ctx.fill();
}

// ── Fondos fijos: se pintan una vez por modo ──
const fondos = {
  noche(c, W, H, suelo, t) {
    grad(c, 0, suelo, [[0, t.cielo], [1, t.cieloBottom]], W, H);
    c.fillStyle = "rgba(255,210,120,.22)"; disco(c, W * .5, suelo - 20, 66);
    c.fillStyle = "#FFD27A"; disco(c, W * .5, suelo - 20, 46);
    c.fillStyle = "#6B3A4C"; loma(c, W * .22, suelo + 26, 190, 66);
    c.fillStyle = "#54304A"; loma(c, W * .82, suelo + 30, 210, 78);
    c.fillStyle = "#43294A"; loma(c, W * .45, suelo + 34, 240, 58);
    c.fillStyle = "#2A7A3C"; c.fillRect(0, suelo, W, H - suelo);
    c.fillStyle = "#4DC26A"; c.fillRect(0, suelo, W, 12);
    c.fillStyle = "#1F6130"; for (let i = 0; i < 9; i++) { redondo(c, (i * 83) % W, suelo + 22 + (i % 3) * 11, 26, 5, 2.5); c.fill(); }
  },
  oro(c, W, H) { grad(c, 0, H, [[0, "#3B4468"], [1, "#5A6690"]], W, H); },
  vuelo(c, W, H, s, t) {
    grad(c, 0, H, [[0, t.cielo], [.62, "#BFE3F0"], [1, t.cieloBottom]], W, H);
    c.fillStyle = "rgba(255,240,170,.35)"; disco(c, W - 56, 92, 46); c.fillStyle = "#FFE27A"; disco(c, W - 56, 92, 30);
    c.fillStyle = "#A9DDB0"; loma(c, W * .2, H + 10, 190, 74); c.fillStyle = "#8CCF97"; loma(c, W * .85, H + 14, 220, 62);
  },
  jefe(c, W, H, suelo, t) {
    grad(c, 0, H, [[0, t.cielo], [1, "#54396B"]], W, H);
    c.fillStyle = "#1F1629"; for (let x = 0; x < W; x += 60) disco(c, x + 30, -6, 40 + (x % 3) * 6);
    c.fillStyle = "#3A2850"; loma(c, W * .15, suelo + 8, 120, 88); loma(c, W * .8, suelo + 8, 170, 60);
    [W * .22, W * .62].forEach(x => { c.fillStyle = "rgba(255,170,70,.16)"; disco(c, x, 90, 46); c.fillStyle = "#8A5A33"; redondo(c, x - 5, 96, 10, 36, 4); c.fill(); });
    c.fillStyle = "#2B1F38"; c.fillRect(0, suelo, W, H - suelo); c.fillStyle = "#6D5685"; c.fillRect(0, suelo, W, 7);
  },
  duelo(c, W, H, s, t) { grad(c, 0, H, [[0, t.cielo], [.5, "#2A2440"], [1, t.cieloBottom]], W, H); },
};
const grad = (c, a, b, pasos, W, H) => { const g = c.createLinearGradient(0, a, 0, b); pasos.forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const disco = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const loma = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, Math.PI, 0); c.fill(); };

// Devuelve el fondo del modo ya pintado; se rehace solo si cambia el tamaño del lienzo.
export function creaFondos(W, H, suelo) {
  const hechos = {};
  return (modo, tema, ancho, alto) => {
    let f = hechos[modo];
    if (!f || f.width !== ancho || f.height !== alto) {
      f = hechos[modo] = document.createElement("canvas"); f.width = ancho; f.height = alto;
      const c = f.getContext("2d"); c.setTransform(ancho / W, 0, 0, alto / H, 0, 0);
      (fondos[modo] || fondos.duelo)(c, W, H, suelo, tema);
    }
    return f;
  };
}
