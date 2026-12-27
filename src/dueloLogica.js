// Reglas del Duelo de Ovejas (27-dic-2026), sin pantalla: se pueden simular miles de partidas.
// El campo mide 360 de ancho. Yo abajo (lado 1), el rival arriba (lado 0).
// Todo va por SEGUNDOS, nunca por fotogramas (un iPhone en ahorro baja a 30).
export const ANCHO = 360, VIDA = 100;
export const R = { margen: 40, vel: 560, velBot: 235, cadencia: .5, bola: 330, dano: 3, radio: 27, limite: 90, prisa: 60 };

// ── Los héroes. `ataque` y `defensa` son los dos poderes: cada uno apunta a una pieza de PODERES.
//    ⚠️ PROVISIONALES: hoy todos llevan los mismos dos, a la espera de los que decida Alejandro.
export const HEROES = [
  { id: "brocoli", nombre: "Capitán Brócoli", W: "#6FBF5A", w: "#4E9A3E", bandas: ["#4DB04F", "#8FD07A", "#E3F2C1"], ropa: ["cascobrocoli", "antifazhoja", "capahoja"], bola: ["#5DBB4E", "#2F7D33", "#fff"], ui: ["#4DB04F", "#2F7D33"] },
  { id: "cometa", nombre: "Estela Cometa", W: "#3B4CB8", w: "#2A3796", bandas: ["#4A5BD0", "#7C5CE0", "#B98AE8"], ropa: ["cascocometa", "visorcometa", "capacometa"], bola: ["#8E6FF0", "#4A35A8", "#fff"], ui: ["#6A5BE0", "#4334A6"] },
  { id: "marea", nombre: "Doña Marea", W: "#37C2CF", w: "#1FA9C4", bandas: ["#1FA9C4", "#6FDCE0", "#E4FAF8"], ropa: ["crestamarea", "antifazola", "capaola"], bola: ["#2DB7CC", "#0F7C93", "#fff"], ui: ["#1FA9C4", "#0F7C93"] },
  { id: "azucar", nombre: "Barón Azúcar", W: "#FFB3D1", w: "#E98AB2", bandas: ["#FF9CC8", "#FFFFFF", "#FF9CC8", "#FFFFFF", "#FF9CC8"], ropa: ["chisteraazucar", "bigoteazucar", "capaazucar"], bola: ["#FF7DB0", "#C93A77", "#fff"], ui: ["#F0609A", "#B93A70"] },
  { id: "brasa", nombre: "Rey Brasa", W: "#3A2E30", w: "#251C1E", bandas: ["#3A2E30", "#FF6A1A", "#3A2E30", "#FFB52E", "#3A2E30"], ropa: ["cuernosbrasa", "grietasbrasa", "rocasbrasa"], bola: ["#FF6A1A", "#8E2A05", "#FFE6A8"], ui: ["#F0641E", "#A83A08"] },
  { id: "tempano", nombre: "Reina Témpano", W: "#CDEBFA", w: "#8CC6E8", bandas: ["#FFFFFF", "#CDEBFA", "#8CC6E8"], ropa: ["coronatempano", "antifaztempano", "capatempano"], bola: ["#7CC4EC", "#2F78A8", "#fff"], ui: ["#4AA5D8", "#2A6F9C"] },
].map(h => ({ ataque: "andanada", defensa: "muro", ...h }));
export const heroe = (id) => HEROES.find(h => h.id === id) || HEROES[0];

// ── Piezas de poder. `usa(p, yo, el)` cambia la partida; añadir un poder = añadir una entrada.
export const PODERES = {
  andanada: { nombre: "Andanada", icono: "🧶", espera: 8, provisional: true,
    usa(p, yo) { for (const a of [-.34, -.17, 0, .17, .34]) lanza(p, yo, a, 1.15, 4); } },
  muro: { nombre: "Muro de paja", icono: "🌾", espera: 13, provisional: true,
    usa(p, yo) { for (const d of [-62, 0, 62]) p.muros.push({ lado: yo.lado, x: Math.max(32, Math.min(ANCHO - 32, yo.x + d)), y: p.mitad + (yo.lado ? 50 : -50), t: 7, v: 3 }); } },
};

const lado = (n, h, y) => ({ lado: n, h, x: ANCHO / 2, y, vx: 0, vida: VIDA, tiro: .5 + n * .1, ataque: 3, defensa: 5, golpe: 9, dispara: 9, obj: null });
// arriba/mitad/abajo: alturas del campo en unidades del juego
export function creaPartida({ yo, rival, arriba = 60, mitad = 340, abajo = 620, nivel = .5, azar = Math.random }) {
  return { t: 0, arriba, mitad, abajo, nivel, azar, bolas: [], muros: [], ev: [], fin: null,
    j: [lado(0, heroe(rival), (arriba + mitad) / 2 - 10), lado(1, heroe(yo), (mitad + abajo) / 2 + 20)], bot: { t: 0, x: ANCHO / 2, y: 0, esquiva: 0 } };
}
function lanza(p, yo, ang = 0, vel = 1, dano = R.dano) {
  const s = yo.lado ? -1 : 1, v = R.bola * vel;
  p.bolas.push({ lado: yo.lado, x: yo.x, y: yo.y + s * 26, vx: Math.sin(ang) * v, vy: s * Math.cos(ang) * v, dano, g: p.azar() * 6 });
}
export function usaPoder(p, n, cual) {
  const yo = p.j[n], id = yo.h[cual], q = PODERES[id];
  if (p.fin || !q || yo[cual] > 0) return false;
  yo[cual] = q.espera; q.usa(p, yo, p.j[1 - n]); p.ev.push({ k: "poder", n, cual, id });
  return true;
}
const topeY = (p, n) => n ? [p.mitad + 58, p.abajo - 34] : [p.arriba + 40, p.mitad - 50];

// Un paso de `h` segundos. `obj` = dónde quiere estar mi oveja (o null).
export function paso(p, h, obj) {
  if (p.fin) return;
  p.t += h;
  const doble = p.t > R.prisa ? 2 : 1;
  if (doble === 2 && !p.prisa) { p.prisa = true; p.ev.push({ k: "prisa" }); }
  piensa(p, h);
  p.j.forEach((j, n) => {
    const o = n ? obj : p.bot, v = (n ? R.vel : R.velBot) * h, [a, b] = topeY(p, n), x0 = j.x;
    if (o) {
      const dx = Math.max(R.margen, Math.min(ANCHO - R.margen, o.x)) - j.x, dy = Math.max(a, Math.min(b, o.y)) - j.y, d = Math.hypot(dx, dy);
      if (d > .01) { const k = Math.min(1, v / d); j.x += dx * k; j.y += dy * k; }
    }
    j.vx += ((j.x - x0) / h - j.vx) * Math.min(1, h * 12);
    j.golpe += h; j.dispara += h;
    j.ataque = Math.max(0, j.ataque - h); j.defensa = Math.max(0, j.defensa - h);
    if ((j.tiro -= h) <= 0) { j.tiro += R.cadencia; j.dispara = 0; lanza(p, j); p.ev.push({ k: "tiro", n }); }
  });
  for (const m of p.muros) m.t -= h;
  for (const b of p.bolas) {
    b.x += b.vx * h; b.y += b.vy * h; b.g += h * 7;
    if (b.x < 12 || b.x > ANCHO - 12) { b.vx *= -1; b.x = Math.max(12, Math.min(ANCHO - 12, b.x)); }
    if (b.y < p.arriba - 20 || b.y > p.abajo + 20) { b.x0 = 1; continue; }
    const m = p.muros.find(m => m.t > 0 && m.v > 0 && m.lado !== b.lado && Math.abs(m.x - b.x) < 36 && Math.abs(m.y - b.y) < 20);
    if (m) { m.v--; b.x0 = 1; p.ev.push({ k: "muro", x: b.x, y: b.y, roto: !m.v, lado: b.lado }); continue; }
    const e = p.j[1 - b.lado];
    if (Math.hypot(e.x - b.x, (e.y - b.y) * .92) < R.radio + 9) {
      b.x0 = 1; const q = b.dano * doble; e.vida = Math.max(0, e.vida - q); e.golpe = 0;
      p.ev.push({ k: "golpe", n: e.lado, x: b.x, y: b.y, q });
    }
  }
  p.bolas = p.bolas.filter(b => !b.x0); p.muros = p.muros.filter(m => m.t > 0 && m.v > 0);
  const [r, y] = p.j;
  if (!r.vida || !y.vida || p.t >= R.limite) p.fin = { gana: y.vida > r.vida, empate: y.vida === r.vida };
}

// El rival lo mueve la máquina: esquiva lo que le viene encima, se coloca en tu línea y se equivoca.
function piensa(p, h) {
  const b = p.bot, [yo, tu] = p.j, [a, c] = topeY(p, 0), z = p.azar;
  if ((b.t -= h) > 0) return;
  b.t = .2 + z() * (.5 - p.nivel * .3);
  const vienen = p.bolas.filter(o => o.lado && Math.abs(o.x - yo.x) < 40 && o.y > yo.y && o.y - yo.y < 210);
  if (vienen.length && z() < .1 + p.nivel * .6) {
    const s = vienen[0].x > yo.x ? -1 : 1, d = 46 + z() * 26;
    b.x = yo.x + s * d; if (b.x < R.margen || b.x > ANCHO - R.margen) b.x = yo.x - s * d;
  } else if (z() < .15 + p.nivel * .6) b.x = tu.x + (z() - .5) * (190 - p.nivel * 140);
  else if (z() < .5) b.x = R.margen + z() * (ANCHO - 2 * R.margen);
  if (!b.y || z() < .14) b.y = a + z() * (c - a);
  if (!yo.ataque && Math.abs(tu.x - yo.x) < 90 && z() < .04 + p.nivel * .3) usaPoder(p, 0, "ataque");
  if (!yo.defensa && (vienen.length > 1 || yo.vida < 55) && z() < .02 + p.nivel * .2) usaPoder(p, 0, "defensa");
}
