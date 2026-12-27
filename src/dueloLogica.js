// Reglas del Duelo de Ovejas (27-dic-2026), sin pantalla: se pueden simular miles de partidas.
// El campo mide 360 de ancho y es de los dos: cada uno empieza en su mitad (yo abajo, lado 1; el rival arriba, lado 0) y va por donde quiera.
// Cada oveja apunta SOLA al enemigo más cercano (rival o copia); el jugador solo decide por dónde se mueve.
// `mira`: en radianes, 0 = hacia abajo, π/2 = derecha, π = arriba.
// Todo va por SEGUNDOS, nunca por fotogramas (un iPhone en ahorro baja a 30).
export const ANCHO = 360, VIDA = 100;
export const R = { margen: 30, vel: 560, velBot: 220, reflejo: .3, cadencia: .5, bola: 330, dano: 4, radio: 18, limite: 90, prisa: 60, gira: 14, adelanta: .6, botes: 1, junto: 54 };

// ── Los héroes. `ataque` y `defensa` son los dos poderes: cada uno apunta a una pieza de PODERES.
const PROPIOS = { brocoli: { ataque: "enredaderas", defensa: "brotes" }, cometa: { ataque: "multiverso", defensa: "caos" }, marea: { ataque: "submarino", defensa: "burbuja" }, azucar: { ataque: "chicle", defensa: "caramelos" }, brasa: { ataque: "llamas", defensa: "magma" }, tempano: { ataque: "nevada", defensa: "escarcha" } };
export const HEROES = [
  { id: "brocoli", nombre: "Capitán Brócoli", W: "#6FBF5A", w: "#4E9A3E", bandas: ["#4DB04F", "#8FD07A", "#E3F2C1"], ropa: ["cascobrocoli", "antifazhoja", "capahoja"], bola: ["#5DBB4E", "#2F7D33", "#fff"], ui: ["#4DB04F", "#2F7D33"] },
  { id: "cometa", nombre: "Estela Cometa", W: "#3B4CB8", w: "#2A3796", bandas: ["#4A5BD0", "#7C5CE0", "#B98AE8"], ropa: ["cascocometa", "visorcometa", "capacometa"], bola: ["#8E6FF0", "#4A35A8", "#fff"], ui: ["#6A5BE0", "#4334A6"] },
  { id: "marea", nombre: "Doña Marea", W: "#37C2CF", w: "#1FA9C4", bandas: ["#1FA9C4", "#6FDCE0", "#E4FAF8"], ropa: ["crestamarea", "antifazola", "capaola"], bola: ["#2DB7CC", "#0F7C93", "#fff"], ui: ["#1FA9C4", "#0F7C93"] },
  { id: "azucar", nombre: "Barón Azúcar", W: "#FFB3D1", w: "#E98AB2", bandas: ["#FF9CC8", "#FFFFFF", "#FF9CC8", "#FFFFFF", "#FF9CC8"], ropa: ["chisteraazucar", "bigoteazucar", "capaazucar"], bola: ["#FF7DB0", "#C93A77", "#fff"], ui: ["#F0609A", "#B93A70"] },
  { id: "brasa", nombre: "Rey Brasa", W: "#3A2E30", w: "#251C1E", bandas: ["#3A2E30", "#FF6A1A", "#3A2E30", "#FFB52E", "#3A2E30"], ropa: ["cuernosbrasa", "grietasbrasa", "rocasbrasa"], bola: ["#FF6A1A", "#8E2A05", "#FFE6A8"], ui: ["#F0641E", "#A83A08"] },
  { id: "tempano", nombre: "Reina Témpano", W: "#CDEBFA", w: "#8CC6E8", bandas: ["#FFFFFF", "#CDEBFA", "#8CC6E8"], ropa: ["coronatempano", "antifaztempano", "capatempano"], bola: ["#7CC4EC", "#2F78A8", "#fff"], ui: ["#4AA5D8", "#2A6F9C"] },
].map(h => ({ ataque: "andanada", defensa: "muro", ...PROPIOS[h.id], ...h }));
export const heroe = (id) => HEROES.find(h => h.id === id) || HEROES[0];

// ── Piezas de poder. `usa(p, yo, el)` cambia la partida; añadir un poder = añadir una entrada.
//    `dice`: cómo lo cuenta el propio héroe en el selector. Su icono es /duelo/poder-<id>.webp.
//    `pasivo`: sin botón, salta solo cada `espera` segundos (o rige siempre, si no tiene `usa`).
export const PODERES = {
  enredaderas: { dice: "¡Que despierte la huerta! Mis enredaderas crecen en cuatro direcciones y ahí se quedan. Si mi rival las pisa, se pincha y va más lento, aunque las rompe al pasar. A mí no me hacen nada. El agua no puede con ellas; el fuego, sí.",
    nombre: "Enredaderas", icono: "🌿", espera: 10, usa(p, yo) { cruz(p, yo, "zarza"); } },
  chicle: { dice: "Dos charcos de chicle, cortesía de la casa. A mi rival lo pegan al suelo y le hacen daño. A mí me ponen a disparar a tope, y sin empacho.",
    nombre: "Chicle", icono: "🫠", espera: 8,
    usa(p, yo, el) { // dos charcos: uno junto al rival y otro entre los dos. Al rival lo pegan y le hacen daño; al Barón lo ponen a tope
      let ant = null;
      for (let k = 0; k < 2; k++) { const [a, c] = cerca(p, PIE + (k ? (yo.y + el.y) / 2 : el.y), 80); let x, y, i = 0; do { x = 56 + p.azar() * (ANCHO - 112); y = a + p.azar() * (c - a); } while (ant && i++ < 12 && Math.hypot(x - ant.x, (y - ant.y) * 1.4) < 115);
        p.zonas.push(ant = { lado: el.lado, x, y, aviso: ZONA.aviso, t: CHICLE.dura, dura: CHICLE.dura, tic: 0, chicle: true }); }
    } },
  multiverso: { dice: "Me traigo a otra yo de un universo vecino. Dispara conmigo unos segundos y, mientras mi rival duda, se lleva los golpes que eran para mí.",
    nombre: "Multiverso", icono: "👯", espera: 13,
    usa(p, yo) { const s = yo.x > ANCHO / 2 ? -1 : 1; p.copias.push({ ...lado(yo.lado, yo.h, yo.y), x: yo.x + s * 70, mira: yo.mira, vida: COPIA.vida, t: COPIA.dura, tiro: .4, copia: true, ir: null, fallo: 0, piensa: 0 }); } },
  submarino: { dice: "Tomo aire un segundo, apunto y suelto una ola larga y estrecha que cruza el campo. Hace mucho daño, retrasa la habilidad de mi rival y apaga la lava que pille por delante. Con las enredaderas no puede.",
    nombre: "Viaje submarino", icono: "🌊", espera: 11.5, usa(p, yo) { p.rayos.push({ cono: true, lado: yo.lado, x: yo.x, y: yo.y, a: yo.mira, i: 0, carga: CONO.avisa, t: CONO.dura, dio: [] }); } },
  llamas: { dice: "¡Arrodillaos! Lanzo fuego en cuatro direcciones y la lava se queda en el suelo: a mi rival lo quema cada vez que la pisa y a mí me cura. Además, arrasa las enredaderas. Solo la ola de Marea la apaga.",
    nombre: "Columna de llamas", icono: "🔥", espera: 10, usa(p, yo) { cruz(p, yo, "lava"); } },
  nevada: { dice: "Invoco a dos muñecos de nieve que persiguen a mi rival y lo hielan al tocarlo. Se van derritiendo, así que cuanto antes lleguen, más hielan.",
    nombre: "Nevada", icono: "⛄", espera: 9,
    usa(p, yo, el) { // dos muñecos alrededor del rival, lejos de él y entre sí
      const [a, c] = cerca(p, el.y + PIE), ya = [{ x: el.x, y: el.y + PIE }];
      for (let k = 0; k < 2; k++) { let x, y, i = 0; do { x = 40 + p.azar() * (ANCHO - 80); y = a + p.azar() * (c - a); } while (i++ < 20 && ya.some(q => Math.hypot(x - q.x, y - q.y) < 110));
        ya.push({ x, y }); p.nieves.push({ lado: el.lado, x, y, nivel: HIELO.max, t: NIEVE.cada, sale: NIEVE.sale, ir: null, piensa: 0 }); }
      const m = p.nieves.filter(q => q.lado === el.lado); if (m.length > NIEVE.max) m.slice(0, -NIEVE.max).forEach(q => { q.x0 = 1; }); } },
  burbuja: { dice: "Mi burbuja para dos golpes por mí. Cuando estalla, mi rival y yo recuperamos antes la habilidad, y al rato me soplo otra.",
    nombre: "Burbuja de jabón", icono: "🫧", espera: 14, pasivo: true,
    usa(p, yo) { if (yo.burbuja > 0) return false; yo.burbuja = BURBUJA.aguanta; } },
  caramelos: { dice: "Reparto caramelos solo para mí. Cada uno me hace más rápido y disparo más seguido. Pero si me paso de dulce me empacho, y me quedo mareado un momento.",
    nombre: "Caramelos", icono: "🍬", espera: 2, pasivo: true,
    usa(p, yo) { if (p.brotes.filter(b => b.lado === yo.lado).length >= DULCE.max) return false; brota(p, yo, { dulce: true }); } },
  magma: { dice: "Llevo hasta tres placas de magma. Cada una para un golpe y lo devuelve con tres bolas de fuego. Con el tiempo me crece otra.",
    nombre: "Escudo de magma", icono: "🌋", espera: 15, pasivo: true,
    usa(p, yo) { if (yo.magma >= MAGMA.max) return false; yo.magma++; } },
  escarcha: { dice: "Cada bola mía enfría un poco más a quien toca, y lo va frenando. A la cuarta seguida… bloque de hielo, y no se mueve.",
    nombre: "Escarcha", icono: "❄️", espera: 1, pasivo: true },
  caos: { dice: "En el espacio nada se para: mis bolas rebotan por los bordes una y otra vez hasta que chocan con algo. Ten cuidado, ¡también pueden darme a mí!",
    nombre: "Caos espacial", icono: "🌀", espera: 1, pasivo: true },
  brotes: { dice: "Voy sembrando brócolis por el campo, hasta tres a la vez. Paso por encima, me lo como y recupero vida. ¡Ojo, que mi rival puede pisotearlos!",
    nombre: "Brotes", icono: "🥦", espera: 10, pasivo: true,
    usa(p, yo) { if (p.brotes.filter(b => b.lado === yo.lado).length >= BROTE.max) return false; brota(p, yo); } },
  andanada: { nombre: "Andanada", icono: "🧶", espera: 8, provisional: true,
    usa(p, yo) { for (const a of [-.34, -.17, 0, .17, .34]) lanza(p, yo, a, 1.15, 4); } },
  muro: { nombre: "Muro de paja", icono: "🌾", espera: 13, provisional: true,
    usa(p, yo) { for (const d of [-62, 0, 62]) p.muros.push({ lado: yo.lado, x: Math.max(32, Math.min(ANCHO - 32, yo.x + d)), y: p.mitad + (yo.lado ? 50 : -50), t: 7, v: 3 }); } },
};

export const PIE = 26, ZONA = { rx: 42, ry: 30, aviso: .8, dura: 4.2, freno: .5, dano: 2, cada: 1 }, CHICLE = { dura: 6, dano: 2 }, MAGMA = { max: 3, dano: 1, abre: .3 },
  // Rastros: las crucetas se quedan en el suelo toda la partida, en tramos sueltos. Al dueño no le hacen nada malo.
  // Piedra, papel, tijera: la lava no se rompe al pisarla y quema las enredaderas; el cono de Marea apaga la lava, pero no puede con las enredaderas.
  // `dano` = el golpe al lanzarla. Lava: quien la pisa arde `resto` segundos más, a 1 cada `cada`; su dueño se cura 1 cada `sana`.
  // Enredadera: pincha `pincha` como mucho cada `cada` y frena `pega` segundos
  LAVA = { dano: 5, cada: 1.1, resto: .8, sana: 3 }, ZARZA = { dano: 5, pincha: 2.4, cada: .5, pega: .6 }, TRAMO = { paso: 18, junta: 13, pie: 21, quema: 24 }, BROTE = { max: 3, cura: 12 }, COPIA = { vida: 14, dura: 4.5 }, CAOS = { max: 10, gracia: .5 }, BURBUJA = { aguanta: 8, adelanta: 3 }, RAYO = { carga: .35, dura: .4, ancho: 14, roba: 2.5 },
  // Viaje submarino: un cono estrecho y larguísimo. Avisa `avisa` segundos siguiendo al enemigo y los últimos `fija` ya no se mueve
  CONO = { sale: 60, avisa: 1, fija: .45, dura: .45, base: 13, abre: .09, dano: 14 },
  // Escarcha: cada disparo que hiere sube un nivel y frena `freno` más (andar y disparar). Con `max` en `plazo` segundos
  // desde el primero, se congela `dura` y luego es inmune `inmune` segundos; si no llega a tiempo, se deshiela del todo
  HIELO = { max: 4, plazo: 5, freno: .12, dura: 1.4, inmune: 5 },
  // Muñecos de Nevada: pierden un nivel cada `cada` segundos y al chocar dejan tantas cargas de escarcha como niveles les queden
  NIEVE = { cada: 2.5, vel: 30, sale: .5, max: 4 },
  // Glucosa del Barón Azúcar, de 0 a 100: cada caramelo la sube, baja sola y, al llenarse, lo deja aturdido
  DULCE = { max: 3, sube: 30, baja: 5, corre: .5, dispara: .9, aturde: 1.5 };
// Cuatro rayos en cruz (abajo, derecha, arriba, izquierda), sin apuntar. `dio` es común: un golpe por objetivo y cruz
function cruz(p, yo, tipo) { const dio = []; for (let i = 0; i < 4; i++) p.rayos.push({ lado: yo.lado, x: yo.x, y: yo.y, a: i * Math.PI / 2, i, carga: RAYO.carga, t: RAYO.dura, dio, tipo }); }
// Al salir la cruceta, cada brazo deja sus tramos hasta el borde. No se repiten donde el dueño ya tiene uno
function deja(p, r) {
  const [a, c] = pies(p), s = Math.round(Math.sin(r.a)), k = Math.round(Math.cos(r.a));
  const pon = (x, y) => {
    if (x < 6 || x > ANCHO - 6 || y < p.arriba + 8 || y > p.abajo - 8) return false;
    // El fuego quema las enredaderas enemigas que pilla; ellas no brotan sobre la lava
    const cerca = p.rastros.filter(t => t.lado !== r.lado && !t.x0 && t.tipo !== r.tipo && Math.hypot(t.x - x, t.y - y) < TRAMO.quema);
    if (r.tipo === "lava") cerca.forEach(t => { t.x0 = 1; p.ev.push({ k: "rompe", tipo: t.tipo, x: t.x, y: t.y }); }); else if (cerca.length) return true;
    if (!p.rastros.some(t => t.lado === r.lado && Math.hypot(t.x - x, t.y - y) < TRAMO.junta)) p.rastros.push({ lado: r.lado, tipo: r.tipo, x, y, py: Math.max(a, Math.min(c, y)), a: r.a, g: p.azar() });
    return true;
  };
  // El sitio desde donde se lanza también queda cubierto: el centro y sus cuatro esquinas
  if (!r.i) for (const [u, v] of [[0, 0], [-13, -13], [13, -13], [-13, 13], [13, 13]]) pon(r.x + u, r.y + PIE + v);
  for (let d = TRAMO.paso; pon(r.x + s * d, r.y + PIE + k * d); d += TRAMO.paso);
  p.rv++;
}
// ¿Pisa j este tramo? `py` lleva a la zona pisable los tramos pegados al borde
export const pisa = (t, j) => Math.hypot(t.x - j.x, (t.py - j.y - PIE) * 1.2) < TRAMO.pie;
// Cuántos tramos enemigos hay de camino a (x, y)
export const estorban = (p, j, x, y) => { const dx = x - j.x, dy = y - j.y, q = dx * dx + dy * dy || 1; let n = 0;
  for (const t of p.rastros) if (t.lado !== j.lado) { const k = Math.max(0, Math.min(1, ((t.x - j.x) * dx + (t.py - PIE - j.y) * dy) / q)); if (Math.hypot(j.x + dx * k - t.x, j.y + dy * k + PIE - t.py) < TRAMO.pie) n++; } return n; };
// ¿Le da el rayo a lo que hay en (x, y)? El cono se ensancha con la distancia; la cruz, no
export const alcanza = (r, x, y, m) => { const dx = x - r.x, dy = y - r.y, s = Math.sin(r.a), c = Math.cos(r.a), d = dx * s + dy * c; return d > 0 && Math.abs(dx * c - dy * s) < (r.cono ? CONO.base + d * CONO.abre : RAYO.ancho) + m; };
// A quién dispara: al enemigo que tenga más cerca. Las copias del Multiverso sirven de señuelo
const blanco = (p, j) => [p.j[1 - j.lado], ...p.copias.filter(c => c.lado !== j.lado && c.vida > 0)].reduce((a, b) => Math.hypot(b.x - j.x, b.y - j.y) < Math.hypot(a.x - j.x, a.y - j.y) ? b : a);
function brota(p, yo, mas) { // en su mitad y lejos de la oveja: hay que ir a por él
  const [a, c] = yo.lado ? [p.mitad + 96, p.abajo - 14] : [p.arriba + 102, p.mitad - 28]; let x, y, i = 0;
  do { x = 44 + p.azar() * (ANCHO - 88); y = a + p.azar() * (c - a); } while (i++ < 8 && Math.hypot(x - yo.x, y - yo.y - PIE) < 80);
  p.brotes.push({ lado: yo.lado, x, y, t: 0, ...mas });
}
// Todo el daño pasa por aquí: primero lo para la burbuja. Al romperse, los DOS adelantan su poder de botón
// y Marea empieza a contar para la siguiente. Devuelve lo que ha llegado a la vida.
function hiere(p, e, q) {
  if (e.burbuja > 0) {
    if ((e.burbuja -= q) > 0) { p.ev.push({ k: "bloquea", n: e.lado, x: e.x, y: e.y }); return 0; }
    e.burbuja = 0; e.defensa = PODERES[e.h.defensa].espera; for (const j of p.j) j.ataque = Math.max(0, j.ataque - BURBUJA.adelanta);
    p.ev.push({ k: "pop", n: e.lado, x: e.x, y: e.y }); return 0;
  }
  if (e.magma > 0) { // cada bola para un golpe entero y salta en tres hacia donde mira
    if (e.magma-- === MAGMA.max) e.defensa = PODERES.magma.espera;
    for (const a of [-MAGMA.abre, 0, MAGMA.abre]) lanza(p, e, a, 1.1, MAGMA.dano);
    p.ev.push({ k: "magma", n: e.lado, x: e.x, y: e.y }); return 0;
  }
  q = Math.min(q, e.vida); e.vida -= q; return q;
}
const pies = (p) => { const [a, c] = topeY(p); return [a + PIE, Math.min(c + PIE, p.abajo - 14)]; };   // alto por el que se pisa
// Los poderes que persiguen al rival caen a su altura, esté en la mitad que esté
const cerca = (p, y, m = 130) => { const [a, c] = pies(p); return [Math.max(a, Math.min(c - m, y - m)), Math.min(c, Math.max(a + m, y + m))]; };
const lado = (n, h, y) => ({ lado: n, h, x: ANCHO / 2, y, vx: 0, vy: 0, mira: n ? Math.PI : 0, burbuja: 0, magma: h.defensa === "magma" ? MAGMA.max : 0, glucosa: 0, aturdido: 0, turbo: false, arde: 0, tic: 0, sana: 0, zarza: 0, pincho: 0, frio: 0, friot: 0, helado: 0, inmune: 0, preso: false, vida: VIDA, tiro: .5 + n * .1, ataque: 3, defensa: 5, golpe: 9, dispara: 9, obj: null });
// arriba/mitad/abajo: alturas del campo en unidades del juego
export function creaPartida({ yo, rival, arriba = 60, mitad = 340, abajo = 620, nivel = .5, azar = Math.random }) {
  return { t: 0, arriba, mitad, abajo, nivel, azar, bolas: [], muros: [], zonas: [], rayos: [], rastros: [], rv: 0, nieves: [], brotes: [], copias: [], ev: [], fin: null,
    j: [lado(0, heroe(rival), (arriba + mitad) / 2 - 10), lado(1, heroe(yo), (mitad + abajo) / 2 + 20)], bot: { t: 0, fallo: 0, x: ANCHO / 2, y: 0, esquiva: 0 } };
}
function lanza(p, yo, ang = 0, vel = 1, dano = R.dano) {
  const v = R.bola * vel, a = yo.mira + ang, sx = Math.sin(a), sy = Math.cos(a);
  p.bolas.push({ lado: yo.lado, x: yo.x + sx * 20, y: yo.y + sy * 20, vx: sx * v, vy: sy * v, dano: yo.copia ? dano - 1 : dano, g: p.azar() * 6, botes: 0, t: 0, caos: yo.h.defensa === "caos" });
  // Caos espacial: rebotan sin fin, así que hay un tope; al pasarlo se deshace la más vieja
  const c = p.bolas.filter(b => b.caos && b.lado === yo.lado); if (c.length > CAOS.max) c[0].x0 = 1;

}
export function usaPoder(p, n, cual) {
  const yo = p.j[n], id = yo.h[cual], q = PODERES[id];
  if (p.fin || !q || q.pasivo || yo.aturdido > 0 || yo.helado > 0 || yo[cual] > 0) return false;
  yo[cual] = q.espera; q.usa(p, yo, p.j[1 - n]); p.ev.push({ k: "poder", n, cual, id });
  return true;
}
export const topeY = (p) => [p.arriba + 54, p.abajo - 34];
// Un nivel más de escarcha. Con el cuarto, bloque de hielo
function enfria(p, e, n = 1, siempre) {
  if (e.copia || e.helado > 0 || (e.inmune > 0 && !siempre)) return;
  if (!e.frio) e.friot = HIELO.plazo;
  e.frio = Math.min(HIELO.max, e.frio + n);
  if (e.frio < HIELO.max) return;
  e.helado = HIELO.dura; p.ev.push({ k: "hiela", n: e.lado, x: e.x, y: e.y });
}
const arco = (a) => Math.atan2(Math.sin(a), Math.cos(a));   // diferencia de ángulos por el lado corto
const cura = (p, j, q, x, y) => { const v = Math.min(q, VIDA - j.vida); j.vida += v; p.ev.push({ k: "cura", n: j.lado, x, y, q: v }); };

// Un paso de `h` segundos. `obj` = dónde quiere estar mi oveja.
export function paso(p, h, obj) {
  if (p.fin) return;
  p.t += h;
  const doble = p.t > R.prisa ? 2 : 1;
  if (doble === 2 && !p.prisa) { p.prisa = true; p.ev.push({ k: "prisa" }); }
  piensa(p, h);
  for (const n of [0, 1]) usaPoder(p, n, "ataque");   // la habilidad salta sola en cuanto se recarga; aturdida o helada, espera
  [...p.j, ...p.copias].forEach(j => {
    const n = j.lado, g = j.turbo ? 1 : j.glucosa / 100, frena = 1 - HIELO.freno * j.frio, o = j.aturdido > 0 || j.helado > 0 ? null : j.copia ? guia(p, j, h) : n ? obj : p.bot, v = (n && !j.copia ? R.vel : R.velBot) * h * (1 + g * DULCE.corre) * (j.preso ? ZONA.freno : 1) * frena, [a, b] = topeY(p), x0 = j.x, y0 = j.y;
    if (o) {
      const dx = Math.max(R.margen, Math.min(ANCHO - R.margen, o.x)) - j.x, dy = Math.max(a, Math.min(b, o.y)) - j.y, d = Math.hypot(dx, dy);
      if (d > .01) { const k = Math.min(1, v / d); j.x += dx * k; j.y += dy * k; }
    }
    // Apunta sola. La mía se adelanta un poco a la carrera del rival; la máquina y las copias, no, y encima se desvían
    if (o) {
      const e = blanco(p, j), t = n && !j.copia ? R.adelanta * Math.hypot(e.x - j.x, e.y - j.y) / R.bola : 0, m = Math.atan2(e.x + e.vx * t - j.x, e.y + e.vy * t - j.y) + (j.copia ? j.fallo : n ? 0 : p.bot.fallo);
      j.mira = arco(j.mira + Math.max(-R.gira * h, Math.min(R.gira * h, arco(m - j.mira))));
    }
    j.vx += ((j.x - x0) / h - j.vx) * Math.min(1, h * 12); j.vy += ((j.y - y0) / h - j.vy) * Math.min(1, h * 12);
    j.golpe += h; j.dispara += h;
    j.ataque = Math.max(0, j.ataque - h); j.defensa = Math.max(0, j.defensa - h);
    if (j.inmune > 0) j.inmune -= h;
    if (j.helado > 0) { if ((j.helado -= h) <= 0) { j.frio = 0; j.inmune = HIELO.inmune; p.ev.push({ k: "deshiela", n, x: j.x, y: j.y }); } }
    else if (j.frio && (j.friot -= h) <= 0) j.frio = 0;
    if (j.aturdido > 0) { j.aturdido -= h; j.glucosa = Math.max(0, 100 * j.aturdido / DULCE.aturde); return; } // quieto, sin disparar y sin botón
    if (j.helado > 0) return;
    if (!j.turbo) j.glucosa = Math.max(0, j.glucosa - DULCE.baja * h);
    if ((j.tiro -= h * (1 + g * DULCE.dispara) * frena) <= 0) { j.tiro += R.cadencia; j.dispara = 0; lanza(p, j); p.ev.push({ k: "tiro", n }); }
    if (j.copia && (j.t -= h) <= 0) j.vida = 0;
  });
  { // Las ovejas se empujan: no se pisan una a otra
    const [r, y] = p.j, dx = y.x - r.x, dy = y.y - r.y, d = Math.hypot(dx, dy);
    if (d < R.junto) { const [a, c] = topeY(p), k = (R.junto - d) / 2, sx = d ? dx / d : 0, sy = d ? dy / d : 1;
      for (const [j, s] of [[r, -k], [y, k]]) { j.x = Math.max(R.margen, Math.min(ANCHO - R.margen, j.x + sx * s)); j.y = Math.max(a, Math.min(c, j.y + sy * s)); } }
  }
  p.j.forEach(j => { const q = PODERES[j.h.defensa]; if (q.pasivo && q.usa && !j.defensa) { j.defensa = q.espera; if (q.usa(p, j, p.j[1 - j.lado]) !== false) p.ev.push({ k: "brote", n: j.lado }); } j.preso0 = j.preso; j.preso = false; });
  const turbo0 = p.j.map(j => j.turbo); p.j.forEach(j => { j.turbo = false; });
  for (const z of p.zonas) {
    if (z.aviso > 0) { z.aviso -= h; continue; }
    z.t -= h; const j = p.j[z.lado], e = p.j[1 - z.lado], en = (o) => ((o.x - z.x) / (ZONA.rx + 8)) ** 2 + ((o.y + PIE - z.y) / (ZONA.ry + 6)) ** 2 <= 1;
    // Chicle: el Barón, dentro del suyo, va al máximo sin que le suba el azúcar, así que no se empacha
    if (z.chicle && en(e) && !(e.aturdido > 0) && !e.turbo) { e.turbo = true; if (!turbo0[e.lado]) p.ev.push({ k: "turbo", n: e.lado, x: e.x, y: e.y }); }
    if (!en(j)) continue;
    if (!j.preso0 && !j.preso) p.ev.push({ k: "atrapa", chicle: z.chicle, n: j.lado, x: j.x, y: j.y });
    j.preso = true;
    if ((z.tic -= h) <= 0) { z.tic = ZONA.cada; const q = hiere(p, j, CHICLE.dano); if (q) { j.golpe = Math.min(j.golpe, .1); p.ev.push({ k: "roba", chicle: z.chicle, n: j.lado, x: j.x, y: j.y }); } }
  }
  // Rayos en cruz: siguen a la oveja mientras cargan y, al salir, se quedan donde estén
  for (const r of p.rayos) {
    const yo = p.j[r.lado], el = p.j[1 - r.lado];
    if (r.carga > 0) { r.carga -= h; if (!r.cono || r.carga > CONO.fija) { r.x = yo.x; r.y = yo.y; if (r.cono) { const e = blanco(p, yo); r.a = Math.atan2(e.x - r.x, e.y - r.y); } }
      if (r.cono && r.carga <= 0) p.ev.push({ k: "llamas", n: r.lado });
      if (r.tipo && r.carga <= 0) { deja(p, r); if (!r.i) p.ev.push({ k: "llamas", n: r.lado }); } continue; }
    r.t -= h; if (r.cono) barre(p, r); const toca = (x, y, m) => alcanza(r, x, y, m);
    for (const t of p.brotes) if (t.lado !== r.lado && !t.x0 && toca(t.x, t.y - 16, 12)) { t.x0 = 1; p.ev.push({ k: "roto", n: t.lado, x: t.x, y: t.y - 14 }); }
    for (const e of [el, ...p.copias.filter(c => c.lado !== r.lado)]) {
      if (r.dio.includes(e) || !toca(e.x, e.y, R.radio * .7)) continue;
      r.dio.push(e); const q = hiere(p, e, r.tipo === "lava" ? LAVA.dano : r.tipo ? ZARZA.dano : CONO.dano); if (!q) continue;
      e.golpe = 0; p.ev.push({ k: "golpe", n: e.lado, x: e.x, y: e.y, q });
      if (e === el && r.cono) { el.ataque = Math.min(PODERES[el.h.ataque].espera, el.ataque + RAYO.roba); yo.ataque = Math.max(0, yo.ataque - RAYO.roba); p.ev.push({ k: "marea", n: e.lado, x: e.x, y: e.y }); }
    }
  }
  for (const j of p.j) {
    let roto = null, mia = false;
    for (const t of p.rastros) { if (t.x0 || !pisa(t, j)) continue; if (t.lado === j.lado) { mia = mia || t.tipo === "lava"; continue; } if (t.tipo === "lava") { j.arde = LAVA.resto; continue; } t.x0 = 1; roto = t; j.zarza = ZARZA.pega; }
    if (roto) { p.rv++; p.ev.push({ k: "rompe", tipo: roto.tipo, x: roto.x, y: roto.y }); }
    if (mia && j.vida < VIDA) { if ((j.sana += h) >= LAVA.sana) { j.sana = 0; cura(p, j, 1, j.x, j.y); } }
    j.pincho -= h; if (j.zarza <= 0) continue;
    if (!j.preso0 && !j.preso) p.ev.push({ k: "atrapa", n: j.lado, x: j.x, y: j.y });
    j.zarza -= h; j.preso = true;
    if (roto && j.pincho <= 0) { j.pincho = ZARZA.cada; const q = hiere(p, j, ZARZA.pincha); if (q) { j.golpe = Math.min(j.golpe, .1); p.ev.push({ k: "roba", n: j.lado, x: j.x, y: j.y, q }); } }
  }
  for (const j of p.j) {
    if (j.arde <= 0) { j.tic = 0; continue; }
    j.arde -= h; if ((j.tic -= h) > 0) continue; j.tic = LAVA.cada;
    if (hiere(p, j, 1)) { j.golpe = Math.min(j.golpe, .1); p.ev.push({ k: "roba", fuego: true, n: j.lado, x: j.x, y: j.y }); }
  }
  // Brotes y caramelos: solo aprovechan a su dueño; el rival, si los pisa, los aplasta
  for (const b of p.brotes) { b.t += h; const j = p.j[b.lado], e = p.j[1 - b.lado]; if (b.x0) continue;
    if (Math.hypot(e.x - b.x, e.y + PIE - b.y) < 28) { b.x0 = 1; p.ev.push({ k: "roto", n: b.lado, x: b.x, y: b.y - 14 }); continue; }
    if (Math.hypot(j.x - b.x, j.y + PIE - b.y) < 34) {
    if (j.aturdido > 0) continue; b.x0 = 1; if (!b.dulce) { cura(p, j, BROTE.cura, b.x, b.y); continue; }
    if (!j.turbo) j.glucosa += DULCE.sube; const pasa = j.glucosa >= 100; if (pasa) { j.glucosa = 100; j.aturdido = DULCE.aturde; }
    p.ev.push({ k: pasa ? "empacho" : "dulce", n: j.lado, x: j.x, y: j.y });
  } }
  for (const m of p.nieves) {
    if (m.sale > 0) { m.sale -= h; continue; }
    const j = p.j[m.lado];
    if ((m.t -= h) <= 0) { m.t = NIEVE.cada; p.ev.push({ k: "gotea", x: m.x, y: m.y }); if (!--m.nivel) { m.x0 = 1; continue; } }
    if (!m.ir || (m.piensa -= h) <= 0) { m.piensa = 1.5 + p.azar() * 2; const [a, c] = cerca(p, m.y, 100); m.ir = { x: 40 + p.azar() * (ANCHO - 80), y: a + p.azar() * (c - a) }; }
    const dx = m.ir.x - m.x, dy = m.ir.y - m.y, d = Math.hypot(dx, dy); if (d > 2) { m.x += dx / d * NIEVE.vel * h; m.y += dy / d * NIEVE.vel * h; }
    if (!(j.helado > 0) && Math.hypot(j.x - m.x, (j.y + PIE - m.y) * 1.3) < 34) { m.x0 = 1; p.ev.push({ k: "nieve", n: j.lado, x: m.x, y: m.y, q: m.nivel }); enfria(p, j, m.nivel, true); }
  }
  for (const m of p.muros) m.t -= h;
  // Una bola del caos se deshace al chocar con cualquier otra, y se lleva a la otra por delante
  p.bolas.forEach((b, i) => { if (!b.x0) for (let k = i + 1; k < p.bolas.length; k++) { const o = p.bolas[k]; if (!o.x0 && (b.caos || o.caos) && Math.hypot(b.x - o.x, b.y - o.y) < 21) { b.x0 = o.x0 = 1; p.ev.push({ k: "choque", x: (b.x + o.x) / 2, y: (b.y + o.y) / 2, lado: b.lado }); break; } } });
  for (const b of p.bolas) {
    if (b.x0) continue;
    b.t += h; b.x += b.vx * h; b.y += b.vy * h; b.g += h * 7;
    if (b.x < 12 || b.x > ANCHO - 12) { if (!b.caos && b.botes++ >= R.botes) { b.x0 = 1; continue; } b.vx *= -1; b.x = Math.max(12, Math.min(ANCHO - 12, b.x)); }
    if (b.caos && (b.y < p.arriba + 12 || b.y > p.abajo - 12)) { b.vy *= -1; b.y = Math.max(p.arriba + 12, Math.min(p.abajo - 12, b.y)); }
    if (b.y < p.arriba - 20 || b.y > p.abajo + 20) { b.x0 = 1; continue; }
    const m = p.muros.find(m => m.t > 0 && m.v > 0 && m.lado !== b.lado && Math.abs(m.x - b.x) < 36 && Math.abs(m.y - b.y) < 20);
    if (m) { m.v--; b.x0 = 1; p.ev.push({ k: "muro", x: b.x, y: b.y, roto: !m.v, lado: b.lado }); continue; }
    // Una bola de Témpano recompone un nivel al atravesarlo (una vez por bola) y sigue su camino
    const u = p.j[b.lado].h.ataque === "nevada" && p.nieves.find(u => !u.x0 && b.rehizo !== u && u.lado !== b.lado && u.nivel < HIELO.max && !(u.sale > 0) && Math.hypot(u.x - b.x, u.y - 20 - b.y) < 27);
    if (u) { u.nivel++; u.t = NIEVE.cada; b.rehizo = u; p.ev.push({ k: "rehace", x: u.x, y: u.y }); }
    const t = p.brotes.find(t => !t.x0 && t.lado !== b.lado && Math.hypot(t.x - b.x, t.y - 16 - b.y) < 25);
    if (t) { t.x0 = b.x0 = 1; p.ev.push({ k: "roto", n: t.lado, x: t.x, y: t.y - 14 }); continue; }
    // La contra del caos: pasado un instante, sus bolas también hieren a los suyos
    const e = [...p.j, ...p.copias].find(e => e.vida > 0 && (e.lado !== b.lado || (b.caos && b.t > CAOS.gracia)) && Math.hypot(e.x - b.x, (e.y - b.y) * .92) < R.radio + 9);
    if (e) {
      b.x0 = 1; const q = hiere(p, e, e.lado === b.lado ? 1 : b.dano * doble); if (!q) continue; e.golpe = 0;
      p.ev.push({ k: "golpe", n: e.lado, x: b.x, y: b.y, q });
      if (b.lado !== e.lado && p.j[b.lado].h.defensa === "escarcha") enfria(p, e);
    }
  }
  p.bolas = p.bolas.filter(b => !b.x0); p.muros = p.muros.filter(m => m.t > 0 && m.v > 0); p.zonas = p.zonas.filter(z => z.t > 0); p.rayos = p.rayos.filter(r => r.t > 0); if (p.rastros.some(t => t.x0)) p.rastros = p.rastros.filter(t => !t.x0); p.brotes = p.brotes.filter(b => !b.x0); p.nieves = p.nieves.filter(m => !m.x0);
  p.copias = p.copias.filter(c => { if (c.vida > 0) return true; p.ev.push({ k: "adios", n: c.lado, x: c.x, y: c.y }); return false; });
  const [r, y] = p.j;
  if (!r.vida || !y.vida || p.t >= R.limite) p.fin = { gana: y.vida > r.vida, empate: y.vida === r.vida };
}

// La ola de Marea apaga la lava del enemigo (con las enredaderas no puede), conforme avanza
function barre(p, r) {
  const l = CONO.sale + 760 * Math.min(1, (1 - r.t / CONO.dura) / .3); let u = null;
  for (const t of p.rastros) if (t.tipo === "lava" && t.lado !== r.lado && !t.x0 && alcanza(r, t.x, t.y, 6) && Math.hypot(t.x - r.x, t.y - r.y) < l) { t.x0 = 1; u = t; }
  if (u) { p.rv++; p.ev.push({ k: "rompe", tipo: u.tipo, x: u.x, y: u.y }); }
}

// La copia del Multiverso va por libre: pasea por el campo y dispara con peor puntería.
function guia(p, j, h) {
  const z = p.azar, [a, c] = topeY(p);
  if (!j.ir || (j.piensa -= h) <= 0) { j.piensa = 1 + z() * 1.2; j.fallo = (z() - .5) * .6; j.ir = { x: R.margen + z() * (ANCHO - 2 * R.margen), y: a + z() * (c - a) }; }
  return j.ir;
}

// El rival lo mueve la máquina con tus mismas reglas, pero es más lenta y apunta peor
// (`nivel` de 0 a 1). Esquiva, rodea los rastros, recoge sus brotes y se equivoca.
function piensa(p, h) {
  const b = p.bot, [yo, tu] = p.j, [a, c] = topeY(p), z = p.azar, n = p.nivel;
  // Reflejos: cada bola y cada rayo se los mira una vez; si los ve, se aparta de lado, que es lo que se hace con el dedo
  if (!(yo.helado > 0 || yo.aturdido > 0)) {
    const aparta = (ux, uy, s, d) => { const cabe = (k) => { const x = yo.x + ux * k, y = yo.y + uy * k; return x > R.margen && x < ANCHO - R.margen && y > a && y < c; };
      if (!cabe(s * d) && cabe(-s * d)) s = -s; b.x = Math.max(R.margen, Math.min(ANCHO - R.margen, yo.x + ux * s * d)); b.y = Math.max(a, Math.min(c, yo.y + uy * s * d)); b.t = .3; };
    for (const r of p.rayos) if (r.lado && !r.visto && r.carga > 0 && (!r.cono || r.carga <= CONO.fija) && alcanza(r, yo.x, yo.y, 22)) {
      r.visto = 1; if (z() < .4 + n * .5) { const ux = Math.cos(r.a), uy = -Math.sin(r.a); aparta(ux, uy, (yo.x - r.x) * ux + (yo.y - r.y) * uy < 0 ? -1 : 1, 85); return; } }
    for (const o of p.bolas) { if (o.visto || (!o.lado && !(o.caos && o.t > CAOS.gracia))) continue;
      const v = Math.hypot(o.vx, o.vy), ux = o.vy / v, uy = -o.vx / v, dx = yo.x - o.x, dy = yo.y - o.y, t = (dx * o.vx + dy * o.vy) / (v * v), q = dx * ux + dy * uy;
      if (t < .1 || t > .6 || Math.abs(q) > 30) continue;
      o.visto = 1; if (z() < R.reflejo + n * .5) { aparta(ux, uy, q < 0 ? -1 : 1, 48 + z() * 34); return; } }
  }
  const lejos = Math.hypot(b.x - yo.x, b.y ? b.y - yo.y : 0) > 7;
  if ((b.t -= h) > 0) return;
  b.t = .22 + z() * (.6 - n * .3); b.fallo = (z() - .5) * (.6 - n * .5);
  const viene = p.bolas.find(o => { if (!o.lado && !(o.caos && o.t > CAOS.gracia)) return false; const t = ((yo.x - o.x) * o.vx + (yo.y - o.y) * o.vy) / (o.vx * o.vx + o.vy * o.vy); return t > 0 && t < .75 && Math.hypot(o.x + o.vx * t - yo.x, o.y + o.vy * t - yo.y) < 32; });
  const zona = p.zonas.find(q => !q.lado && Math.abs(q.x - yo.x) < ZONA.rx + 14 && Math.abs(q.y - yo.y - PIE) < ZONA.ry + 10);
  const lava = yo.vida < VIDA - 8 ? p.rastros.filter(t => !t.lado && t.tipo === "lava" && Math.hypot(t.x - yo.x, t.py - PIE - yo.y) < 170) : [], sana = lava.length && lava[z() * lava.length | 0];
  const frio = !(yo.helado > 0) && p.nieves.find(m => !m.lado && Math.hypot(m.x - yo.x, m.y - yo.y - PIE) < 72);
  const junto = Math.hypot(tu.x - yo.x, tu.y - yo.y) < 125 && !(tu.helado > 0 || tu.aturdido > 0), ajeno = p.brotes.find(q => q.lado && Math.hypot(q.x - tu.x, q.y - tu.y) > 90);
  const goma = p.zonas.find(q => q.chicle && q.lado && q.t > 1 && Math.hypot(q.x - tu.x, q.y - tu.y - PIE) > 60);
  const brote = p.brotes.find(q => !q.lado && (q.dulce ? yo.glucosa + DULCE.sube < 100 : yo.vida < VIDA));
  if (zona && z() < .35 + n * .5) b.x = zona.x + (zona.x > ANCHO / 2 ? -1 : 1) * (ZONA.rx + 45);
  else if (frio && z() < .35 + n * .5) { const s = frio.x > yo.x ? -1 : 1; b.x = yo.x + s * 80; if (b.x < R.margen || b.x > ANCHO - R.margen) { b.x = yo.x; b.y = Math.max(a, Math.min(c, yo.y + (frio.y > yo.y + PIE ? -90 : 90))); } }
  else if (sana && !viene && z() < .1 + n * .4) { b.x = sana.x; b.y = Math.max(a, Math.min(c, sana.py - PIE)); }
  else if (brote && z() < .15 + n * .5) { b.x = brote.x; b.y = Math.max(a, Math.min(c, brote.y - PIE)); }
  else if (goma && z() < .2 + n * .5) { b.x = goma.x; b.y = Math.max(a, Math.min(c, goma.y - PIE)); }
  else if (junto && z() < .5) { b.x = Math.max(R.margen, Math.min(ANCHO - R.margen, yo.x + (yo.x - tu.x) * .8)); b.y = Math.max(a, Math.min(c, yo.y + (yo.y > tu.y ? 110 : -110))); if (Math.abs(b.y - yo.y) < 30) b.x = tu.x > ANCHO / 2 ? 70 : 290; }
  else if (ajeno && !lejos && z() < .1 + n * .2) { b.x = ajeno.x; b.y = Math.max(a, Math.min(c, ajeno.y - PIE)); }
  else if (!lejos && z() < .9) { // nunca se queda plantada: pasea por donde menos rastros tenga que romper
    let mejor = 1e9; for (let i = 0; i < 3; i++) { const x = R.margen + z() * (ANCHO - 2 * R.margen), y = a + z() * (c - a), q = estorban(p, yo, x, y); if (q < mejor) { mejor = q; b.x = x; b.y = y; } } }
  if (!yo.defensa && (viene || yo.vida < 55) && z() < .04 + n * .2) usaPoder(p, 0, "defensa");
}
