// Reglas del Duelo de Ovejas (27-dic-2026), sin pantalla: se pueden simular miles de partidas.
// El campo mide 360 de ancho y es de los dos: cada uno empieza en su mitad (yo abajo, lado 1; el rival arriba, lado 0) y va por donde quiera.
// Cada oveja apunta SOLA al enemigo más cercano (rival o copia); el jugador solo decide por dónde se mueve.
// `mira`: en radianes, 0 = hacia abajo, π/2 = derecha, π = arriba.
// Todo va por SEGUNDOS, nunca por fotogramas (un iPhone en ahorro baja a 30).
export const ANCHO = 360, VIDA = 100;
export const R = { margen: 30, vel: 560, velBot: 220, reflejo: .3, cadencia: .5, bola: 330, dano: 4, radio: 18, limite: 90, prisa: 60, gira: 14, adelanta: .6, botes: 1, junto: 54 };

// ── Los héroes. `ataque` y `defensa` son los dos poderes: cada uno apunta a una pieza de PODERES.
const PROPIOS = { brocoli: { ataque: "enredaderas", defensa: "brotes" }, cometa: { ataque: "multiverso", defensa: "caos" }, marea: { ataque: "submarino", defensa: "burbuja" }, azucar: { ataque: "chicle", defensa: "pegote" }, brasa: { ataque: "llamas", defensa: "magma" }, tempano: { ataque: "nevada", defensa: "escarcha" } };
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
  chicle: { dice: "Tres charcazos de chicle, cortesía de la casa. Si mi rival pisa uno, se queda clavado un buen rato y le duele. Si lo piso yo, me lo como: un buen subidón de azúcar, pero cuidado con el empacho. Y donde cae mi chicle no aguanta la escarcha.",
    nombre: "Lluvia de chicle", icono: "🫠", espera: 8,
    usa(p, yo, el) { // tres charcos grandes: dos junto al rival y otro entre los dos. Avisan antes de caer y se quedan
      const ya = [];
      for (let k = 0; k < 3; k++) { const [a, c] = cerca(p, PIE + (k > 1 ? (yo.y + el.y) / 2 : el.y), 80); let x, y, i = 0; do { x = 56 + p.azar() * (ANCHO - 112); y = a + p.azar() * (c - a); } while (i++ < 14 && ya.some(q => Math.hypot(x - q.x, (y - q.y) * 1.4) < 100));
        const q = { lado: yo.lado, x, y, m: GOMA.grande, aviso: GOMA.avisa, t: 0 }; ya.push(q); p.gomas.push(q); }
    } },
  multiverso: { dice: "Me traigo a otra yo de un universo vecino. Dispara conmigo unos segundos y, mientras mi rival duda, se lleva los golpes que eran para mí. También recoge el chicle del suelo sin pegarse, pero un muñeco de nieve la hace añicos.",
    nombre: "Multiverso", icono: "👯", espera: 13,
    usa(p, yo) { const s = yo.x > ANCHO / 2 ? -1 : 1; p.copias.push({ ...lado(yo.lado, yo.h, yo.y), x: yo.x + s * 70, mira: yo.mira, vida: COPIA.vida, t: COPIA.dura, tiro: .4, copia: true, ir: null, fallo: 0, piensa: 0 }); } },
  submarino: { dice: "Tomo aire un segundo, apunto y suelto una ola larga y estrecha que cruza el campo. Hace mucho daño, retrasa la habilidad de mi rival y apaga la lava que pille por delante. Con las enredaderas no puede.",
    nombre: "Viaje submarino", icono: "🌊", espera: 10.5, usa(p, yo) { p.rayos.push({ cono: true, lado: yo.lado, x: yo.x, y: yo.y, a: yo.mira, i: 0, carga: CONO.avisa, t: CONO.dura, dio: [] }); } },
  llamas: { dice: "¡Arrodillaos! Lanzo fuego en cuatro direcciones y la lava se queda en el suelo: a mi rival lo quema cada vez que la pisa y a mí me cura. Además, arrasa las enredaderas. Solo la ola de Marea la apaga.",
    nombre: "Columna de llamas", icono: "🔥", espera: 10, usa(p, yo) { cruz(p, yo, "lava"); } },
  nevada: { dice: "Suelto dos muñecos de nieve que se deslizan a toda velocidad, rebotan en las paredes y en la lana, y hielan a mi rival si lo pillan. Dejan escarcha en el suelo y, mientras pasan sobre ella, no se derriten. Solo el chicle me la estropea.",
    nombre: "Nevada", icono: "⛄", espera: 9,
    usa(p, yo, el) { // dos muñecos por el campo, lejos de las dos ovejas y entre sí, cada uno hacia un lado al azar
      const [a, c] = pies(p), ya = [{ x: el.x, y: el.y + PIE }, { x: yo.x, y: yo.y + PIE }];
      for (let k = 0; k < 2; k++) { let x, y, i = 0; do { x = 40 + p.azar() * (ANCHO - 80); y = a + p.azar() * (c - a); } while (i++ < 20 && ya.some(q => Math.hypot(x - q.x, y - q.y) < 110));
        const r = (.35 + p.azar() * .87), u = p.azar() < .5 ? -1 : 1, v = p.azar() < .5 ? -1 : 1; // nunca en horizontal ni en vertical puras
        ya.push({ x, y }); p.nieves.push({ lado: el.lado, x, y, vx: u * Math.cos(r) * NIEVE.vel, vy: v * Math.sin(r) * NIEVE.vel, hx: x, hy: y, nivel: HIELO.max, t: NIEVE.cada, sale: NIEVE.sale, fija: false }); }
      const m = p.nieves.filter(q => q.lado === el.lado); if (m.length > NIEVE.max) m.slice(0, -NIEVE.max).forEach(q => { q.x0 = 1; }); } },
  burbuja: { dice: "Mi burbuja para dos golpes por mí. Cuando estalla, mi rival y yo recuperamos antes la habilidad, y al rato me soplo otra. Pero si me la pinchan las espinas de Brócoli, solo él la recupera antes.",
    nombre: "Burbuja de jabón", icono: "🫧", espera: 14, pasivo: true,
    usa(p, yo) { if (yo.burbuja > 0) return false; yo.burbuja = BURBUJA.aguanta; } },
  pegote: { dice: "Mis bolas dejan un charquito de chicle donde golpean, y ahí se queda. Si mi rival lo pisa, se pega al suelo. Si lo piso yo, me lo como: corro más, disparo más seguido y entro en calor. Pero si me paso de dulce, me empacho y me mareo.",
    nombre: "Bolas de chicle", icono: "🍬", espera: 1, pasivo: true },
  magma: { dice: "Llevo hasta tres placas de magma. Cada una para un golpe y lo devuelve con tres bolas de fuego. Con el tiempo me crece otra.",
    nombre: "Escudo de magma", icono: "🌋", espera: 15, pasivo: true,
    usa(p, yo) { if (yo.magma >= MAGMA.max) return false; yo.magma++; } },
  escarcha: { dice: "Cada bola mía enfría un poco más a quien toca, y lo va frenando. A la cuarta seguida… bloque de hielo, y no se mueve. Y alguna es tan dura que ni las bolas de Cometa la paran.",
    nombre: "Escarcha", icono: "❄️", espera: 1, pasivo: true },
  caos: { dice: "En el espacio nada se para: mis bolas rebotan por los bordes una y otra vez hasta que chocan con algo, y arrancan el chicle que pillan. Ten cuidado, ¡también pueden darme a mí!",
    nombre: "Caos espacial", icono: "🌀", espera: 1, pasivo: true },
  brotes: { dice: "Voy sembrando brócolis por el campo, hasta tres a la vez. Paso por encima, me lo como y recupero vida. ¡Ojo, que mi rival puede pisotearlos!",
    nombre: "Brotes", icono: "🥦", espera: 10, pasivo: true,
    usa(p, yo) { if (p.brotes.filter(b => b.lado === yo.lado).length >= BROTE.max) return false; brota(p, yo); } },
  andanada: { nombre: "Andanada", icono: "🧶", espera: 8, provisional: true,
    usa(p, yo) { for (const a of [-.34, -.17, 0, .17, .34]) lanza(p, yo, a, 1.15, 4); } },
  muro: { nombre: "Muro de paja", icono: "🌾", espera: 13, provisional: true,
    usa(p, yo) { for (const d of [-62, 0, 62]) p.muros.push({ lado: yo.lado, x: Math.max(32, Math.min(ANCHO - 32, yo.x + d)), y: p.mitad + (yo.lado ? 50 : -50), t: 7, v: 3 }); } },
};

export const PIE = 26, ZONA = { freno: .5 }, MAGMA = { max: 3, dano: 1, abre: .3 },
  // Rastros: las crucetas se quedan en el suelo toda la partida, en tramos sueltos. Al dueño no le hacen nada malo.
  // Piedra, papel, tijera: la lava no se rompe al pisarla y quema las enredaderas; el cono de Marea apaga la lava, pero no puede con las enredaderas.
  // `dano` = el golpe al lanzarla. Lava: quien la pisa arde `resto` segundos más, a 1 cada `cada`; su dueño se cura 1 cada `sana`.
  // Enredadera: pincha `pincha` como mucho cada `cada` y frena `pega` segundos
  LAVA = { dano: 5, cada: 1.1, resto: .8, sana: 3 }, ZARZA = { dano: 5, pincha: 2.4, cada: .5, pega: .6 }, TRAMO = { paso: 18, junta: 13, pie: 21, quema: 24 }, BROTE = { max: 3, cura: 12 }, COPIA = { vida: 18, dura: 5.2 }, CAOS = { max: 10, gracia: .5 }, BURBUJA = { aguanta: 8, adelanta: 3, espina: 8, tarda: 4 }, RAYO = { carga: .35, dura: .4, ancho: 14, roba: 2.5 },
  // Viaje submarino: un cono estrecho y larguísimo. Avisa `avisa` segundos siguiendo al enemigo y los últimos `fija` ya no se mueve
  CONO = { sale: 60, avisa: 1, fija: .45, dura: .45, base: 13, abre: .09, dano: 14 },
  // Escarcha: cada disparo que hiere sube un nivel y frena `freno` más (andar y disparar). Con `max` en `plazo` segundos
  // desde el primero, se congela `dura` y luego es inmune `inmune` segundos; si no llega a tiempo, se deshiela del todo
  HIELO = { una: 3, max: 4, plazo: 5, freno: .12, dura: 1.4, inmune: 5 },
  // Muñecos de Nevada: se deslizan en línea recta y rebotan. Pierden un nivel cada `cada` segundos y al chocar dejan tantas
  // cargas de escarcha como niveles les queden. Su rastro dura `suelo` segundos; encima de él no se derriten (el recién
  // dejado, de menos de `reciente`, no cuenta: si no, cada uno se salvaría con el suyo)
  NIEVE = { cada: 1.35, vel: 230, sale: .6, max: 4, copia: 1, suelo: 5, reciente: .5, ancho: 17, paso: 14, bulto: 40 },
  // Chicle del Barón: charcos que no caducan. Desaparecen cuando alguien los pisa: al rival lo clavan `pega` segundos
  // y le quitan `dano`; el Barón se los come y sube `sube` de glucosa. `cuaja` = lo que tarda en pegar uno recién caído.
  // Tras soltarse, el rival tiene `libre` segundos sin volver a pegarse
  GOMA = { chica: { rx: 19, ry: 14, dano: 2, pega: .6, sube: 14 }, grande: { rx: 40, ry: 28, dano: 4, pega: 1.4, sube: 30 }, cuaja: .8, avisa: .8, junta: 24, libre: 1.4 },
  // Glucosa del Barón Azúcar, de 0 a 100: cada charco la sube, baja sola y, al llenarse, lo deja aturdido
  DULCE = { baja: 5, corre: .5, dispara: .9, aturde: 1.2, templa: .5 };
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
const engoma = (q, o) => ((o.x - q.x) / (q.m.rx + 8)) ** 2 + ((o.y + PIE - q.y) / (q.m.ry + 6)) ** 2 <= 1;
// El chicle quita la escarcha de donde cae, y encima de él no agarra otra nueva. Al revés no: el hielo no le hace nada
const sobre = (q, x, y) => ((x - q.x) / (q.m.rx + 9)) ** 2 + ((y - q.y) / (q.m.ry + 9)) ** 2 < 1;
function derrite(p, q) { p.hielos = p.hielos.filter(k => !sobre(q, (k.x + k.ax) / 2, (k.y + k.ay) / 2)); }
// El charquito que deja una bola del Barón donde acaba. No se amontonan
function pega(p, b, x, y) {
  if (p.j[b.lado].h.defensa !== "pegote") return; const [a, c] = pies(p);
  x = Math.max(24, Math.min(ANCHO - 24, x)); y = Math.max(a, Math.min(c, y));
  if (!p.gomas.some(q => !q.x0 && q.lado === b.lado && Math.hypot(q.x - x, (q.y - y) * 1.3) < GOMA.junta)) p.gomas.push({ lado: b.lado, x, y, m: GOMA.chica, aviso: GOMA.cuaja, t: 0 });
}
// Cuántos tramos y charcos enemigos hay de camino a (x, y)
export const estorban = (p, j, x, y) => { const dx = x - j.x, dy = y - j.y, q = dx * dx + dy * dy || 1; let n = 0;
  for (const q of p.gomas) if (!q.x0 && (q.lado !== j.lado || j.glucosa + q.m.sube >= 100)) { const k = Math.max(0, Math.min(1, ((q.x - j.x) * dx + (q.y - PIE - j.y) * dy) / (dx * dx + dy * dy || 1))); if (engoma(q, { x: j.x + dx * k, y: j.y + dy * k })) n += 2; }
  for (const t of p.rastros) if (t.lado !== j.lado) { const k = Math.max(0, Math.min(1, ((t.x - j.x) * dx + (t.py - PIE - j.y) * dy) / q)); if (Math.hypot(j.x + dx * k - t.x, j.y + dy * k + PIE - t.py) < TRAMO.pie) n++; } return n; };
// ¿Le da el rayo a lo que hay en (x, y)? El cono se ensancha con la distancia; la cruz, no
export const alcanza = (r, x, y, m) => { const dx = x - r.x, dy = y - r.y, s = Math.sin(r.a), c = Math.cos(r.a), d = dx * s + dy * c; return d > 0 && Math.abs(dx * c - dy * s) < (r.cono ? CONO.base + d * CONO.abre : RAYO.ancho) + m; };
// A quién dispara: al enemigo que tenga más cerca. Las copias del Multiverso sirven de señuelo
const blanco = (p, j) => [p.j[1 - j.lado], ...p.copias.filter(c => c.lado !== j.lado && c.vida > 0)].reduce((a, b) => Math.hypot(b.x - j.x, b.y - j.y) < Math.hypot(a.x - j.x, a.y - j.y) ? b : a);
function brota(p, yo) { // en su mitad y lejos de la oveja: hay que ir a por él
  const [a, c] = yo.lado ? [p.mitad + 96, p.abajo - 14] : [p.arriba + 102, p.mitad - 28]; let x, y, i = 0;
  do { x = 44 + p.azar() * (ANCHO - 88); y = a + p.azar() * (c - a); } while (i++ < 8 && Math.hypot(x - yo.x, y - yo.y - PIE) < 80);
  p.brotes.push({ lado: yo.lado, x, y, t: 0 });
}
// Todo el daño pasa por aquí: primero lo para la burbuja. Al romperse, los DOS adelantan su poder de botón
// y Marea empieza a contar para la siguiente. Devuelve lo que ha llegado a la vida.
function hiere(p, e, q, espina) {
  if (e.burbuja > 0) {
    if ((e.burbuja -= q) > 0) { p.ev.push({ k: "bloquea", n: e.lado, x: e.x, y: e.y }); return 0; }
    e.burbuja = 0; e.defensa = PODERES[e.h.defensa].espera + (espina ? BURBUJA.tarda : 0); for (const j of p.j) if (!espina || j !== e) j.ataque = Math.max(0, j.ataque - BURBUJA.adelanta); // si la revienta una espina, solo lo aprovecha Brócoli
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
const lado = (n, h, y) => ({ lado: n, h, x: ANCHO / 2, y, vx: 0, vy: 0, mira: n ? Math.PI : 0, burbuja: 0, magma: h.defensa === "magma" ? MAGMA.max : 0, glucosa: 0, aturdido: 0, pegado: 0, suelto: 0, arde: 0, tic: 0, sana: 0, zarza: 0, pincho: 0, frio: 0, friot: 0, helado: 0, inmune: 0, preso: false, vida: VIDA, tiro: .5 + n * .1, ataque: 3, defensa: 5, golpe: 9, dispara: 9, obj: null });
// arriba/mitad/abajo: alturas del campo en unidades del juego
export function creaPartida({ yo, rival, arriba = 60, mitad = 340, abajo = 620, nivel = .5, azar = Math.random }) {
  return { t: 0, arriba, mitad, abajo, nivel, azar, bolas: [], muros: [], gomas: [], rayos: [], rastros: [], rv: 0, nieves: [], hielos: [], brotes: [], copias: [], ev: [], fin: null,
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
    const n = j.lado, g = j.glucosa / 100, frena = 1 - HIELO.freno * j.frio, o = j.aturdido > 0 || j.helado > 0 ? null : j.copia ? guia(p, j, h) : n ? obj : p.bot, v = (n && !j.copia ? R.vel : R.velBot) * h * (1 + g * DULCE.corre) * (j.pegado > 0 ? 0 : j.preso ? ZONA.freno : 1) * frena, [a, b] = topeY(p), x0 = j.x, y0 = j.y;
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
    if (j.pegado > 0) { if ((j.pegado -= h) <= 0) j.suelto = GOMA.libre; } else if (j.suelto > 0) j.suelto -= h;
    if (j.helado > 0) { if ((j.helado -= h) <= 0) { j.frio = 0; j.inmune = HIELO.inmune; p.ev.push({ k: "deshiela", n, x: j.x, y: j.y }); } }
    else if (j.frio && (j.friot -= h) <= 0) j.frio = 0;
    if (j.aturdido > 0) { j.aturdido -= h; j.glucosa = Math.max(0, 100 * j.aturdido / DULCE.aturde); return; } // quieto, sin disparar y sin botón
    if (j.helado > 0) return;
    j.glucosa = Math.max(0, j.glucosa - DULCE.baja * h);
    if ((j.tiro -= h * (1 + g * DULCE.dispara) * frena) <= 0) { j.tiro += R.cadencia; j.dispara = 0; lanza(p, j); p.ev.push({ k: "tiro", n }); }
    if (j.copia && (j.t -= h) <= 0) j.vida = 0;
  });
  { // Las ovejas se empujan: no se pisan una a otra
    const [r, y] = p.j, dx = y.x - r.x, dy = y.y - r.y, d = Math.hypot(dx, dy);
    if (d < R.junto) { const [a, c] = topeY(p), k = (R.junto - d) / 2, sx = d ? dx / d : 0, sy = d ? dy / d : 1;
      for (const [j, s] of [[r, -k], [y, k]]) { j.x = Math.max(R.margen, Math.min(ANCHO - R.margen, j.x + sx * s)); j.y = Math.max(a, Math.min(c, j.y + sy * s)); } }
  }
  p.j.forEach(j => { const q = PODERES[j.h.defensa]; if (q.pasivo && q.usa && !j.defensa) { j.defensa = q.espera; if (q.usa(p, j, p.j[1 - j.lado]) !== false) p.ev.push({ k: "brote", n: j.lado }); } j.preso0 = j.preso; j.preso = false; });
  // Chicle: el rival que lo pisa se queda clavado y se lleva el charco en las pezuñas; el Barón se lo come
  for (const q of p.gomas) {
    q.t += h; if (q.x0) continue; if (q.aviso > 0) { if ((q.aviso -= h) <= 0) derrite(p, q); continue; }
    const j = p.j[q.lado], e = p.j[1 - q.lado], c = p.copias.find(c => c.lado !== q.lado && c.vida > 0 && engoma(q, c));
    if (c) { q.x0 = 1; continue; } // la copia del Multiverso no es de este mundo: se lleva el charco sin pegarse
    if (engoma(q, e) && !(e.pegado > 0 || e.suelto > 0)) {
      q.x0 = 1; e.pegado = q.m.pega; p.ev.push({ k: "atrapa", chicle: true, n: e.lado, x: e.x, y: e.y });
      const d = hiere(p, e, q.m.dano); if (d) { e.golpe = Math.min(e.golpe, .1); p.ev.push({ k: "roba", chicle: true, n: e.lado, x: e.x, y: e.y, q: d }); }
      continue;
    }
    if (!engoma(q, j) || j.aturdido > 0) continue;
    q.x0 = 1; j.glucosa += q.m.sube; if (j.helado <= 0) j.frio = Math.max(0, j.frio - DULCE.templa); /* el chicle quita el hielo, también el suyo */ const pasa = j.glucosa >= 100; if (pasa) { j.glucosa = 100; j.aturdido = DULCE.aturde; }
    p.ev.push({ k: pasa ? "empacho" : "dulce", n: j.lado, x: j.x, y: j.y });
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
    if (roto && j.pincho <= 0) { j.pincho = ZARZA.cada; const q = hiere(p, j, ZARZA.pincha * (j.burbuja > 0 ? BURBUJA.espina : 1), true); if (q) { j.golpe = Math.min(j.golpe, .1); p.ev.push({ k: "roba", n: j.lado, x: j.x, y: j.y, q }); } }
  }
  for (const j of p.j) {
    if (j.arde <= 0) { j.tic = 0; continue; }
    j.arde -= h; if ((j.tic -= h) > 0) continue; j.tic = LAVA.cada;
    if (hiere(p, j, 1)) { j.golpe = Math.min(j.golpe, .1); p.ev.push({ k: "roba", fuego: true, n: j.lado, x: j.x, y: j.y }); }
  }
  // Brotes: solo aprovechan a su dueño; el rival, si los pisa, los aplasta
  for (const b of p.brotes) { b.t += h; const j = p.j[b.lado], e = p.j[1 - b.lado]; if (b.x0) continue;
    if (Math.hypot(e.x - b.x, e.y + PIE - b.y) < 28) { b.x0 = 1; p.ev.push({ k: "roto", n: b.lado, x: b.x, y: b.y - 14 }); continue; }
    if (Math.hypot(j.x - b.x, j.y + PIE - b.y) < 34) {
    if (j.aturdido > 0) continue; b.x0 = 1; cura(p, j, BROTE.cura, b.x, b.y);
  } }
  // Escarcha del suelo: cada trozo es un segmento; están en orden de edad, así que caducan por delante
  { let k = 0; for (const q of p.hielos) q.t += h; while (k < p.hielos.length && p.hielos[k].t > NIEVE.suelo) k++; if (k) p.hielos.splice(0, k); }
  p.nieves.forEach((m, i) => {
    if (m.x0) return; if (m.sale > 0) { m.sale -= h; return; }
    const e = p.j[m.lado], yo = p.j[1 - m.lado], [a, c] = pies(p), raya = () => { if (!p.gomas.some(q => !q.x0 && !(q.aviso > 0) && sobre(q, (m.x + m.hx) / 2, (m.y + m.hy) / 2))) p.hielos.push({ lado: yo.lado, ax: m.hx, ay: m.hy, x: m.x, y: m.y, t: 0 }); m.hx = m.x; m.hy = m.y; };
    m.x += m.vx * h; m.y += m.vy * h; let bota = false;
    if (m.x < 24 || m.x > ANCHO - 24) { m.x = Math.max(24, Math.min(ANCHO - 24, m.x)); m.vx = m.x < 99 ? Math.abs(m.vx) : -Math.abs(m.vx); bota = true; }
    if (m.y < a || m.y > c) { m.y = Math.max(a, Math.min(c, m.y)); m.vy = m.y === a ? Math.abs(m.vy) : -Math.abs(m.vy); bota = true; }
    for (let k = i + 1; k < p.nieves.length; k++) { // entre muñecos: se intercambian el empuje en la dirección del golpe
      const o = p.nieves[k]; if (o.x0 || o.sale > 0) continue; const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy); if (!d || d > NIEVE.bulto) continue;
      const nx = dx / d, ny = dy / d, q = (m.vx - o.vx) * nx + (m.vy - o.vy) * ny; if (q <= 0) continue;
      m.vx -= q * nx; m.vy -= q * ny; o.vx += q * nx; o.vy += q * ny; o.visto = 0; bota = true;
      for (const w of [m, o]) { let v = Math.hypot(w.vx, w.vy); if (v < 1) { w.vx = w === m ? -nx : nx; w.vy = w === m ? -ny : ny; v = 1; } w.vx *= NIEVE.vel / v; w.vy *= NIEVE.vel / v; }
    }
    if (bota) { m.visto = 0; p.ev.push({ k: "bota", x: m.x, y: m.y }); }
    if (bota || Math.hypot(m.x - m.hx, m.y - m.hy) >= NIEVE.paso) raya();
    m.fija = p.hielos.some(q => q.t > NIEVE.reciente && Math.hypot((q.x + q.ax) / 2 - m.x, (q.y + q.ay) / 2 - m.y) < NIEVE.ancho);
    if (!m.fija && (m.t -= h) <= 0) { m.t = NIEVE.cada; p.ev.push({ k: "gotea", x: m.x, y: m.y }); if (!--m.nivel) { m.x0 = 1; return; } }
    const toca = (j) => Math.hypot(j.x - m.x, (j.y + PIE - m.y) * 1.3) < 34;
    const co = NIEVE.copia && p.copias.find(c => c.lado === m.lado && c.vida > 0 && toca(c)); if (co) { co.vida = 0; m.x0 = 1; p.ev.push({ k: "nieve", n: co.lado, x: m.x, y: m.y, q: HIELO.max }); return; }
    if (toca(yo)) { m.x0 = 1; p.ev.push({ k: "parte", x: m.x, y: m.y }); return; } // contra su propia dueña se rompe y ya está
    if (!(e.helado > 0) && toca(e)) { m.x0 = 1; p.ev.push({ k: "nieve", n: e.lado, x: m.x, y: m.y, q: m.nivel }); enfria(p, e, m.nivel, true); }
  });
  for (const m of p.muros) m.t -= h;
  // Una bola del caos se deshace al chocar con cualquier otra, y se lleva a la otra por delante
  p.bolas.forEach((b, i) => { if (!b.x0) for (let k = i + 1; k < p.bolas.length; k++) { const o = p.bolas[k]; if (!o.x0 && (b.caos || o.caos) && Math.hypot(b.x - o.x, b.y - o.y) < 21 && b.choca !== o && o.choca !== b) { const dura = (w, s) => { if (!w.caos && !w.dura && p.j[w.lado].h.defensa === "escarcha" && (p.j[w.lado].duras = (p.j[w.lado].duras || 0) + 1) % HIELO.una === 0) { w.dura = 1; w.choca = s; } else w.x0 = 1; }; dura(b, o); dura(o, b); p.ev.push({ k: "choque", x: (b.x + o.x) / 2, y: (b.y + o.y) / 2, lado: b.lado }); break; } } });
  for (const b of p.bolas) {
    if (b.x0) continue;
    b.t += h; b.x += b.vx * h; b.y += b.vy * h; b.g += h * 7;
    if (b.x < 12 || b.x > ANCHO - 12) { if (!b.caos && b.botes++ >= R.botes) { b.x0 = 1; pega(p, b, b.x, b.y); continue; } b.vx *= -1; b.x = Math.max(12, Math.min(ANCHO - 12, b.x)); }
    if (b.caos && (b.y < p.arriba + 12 || b.y > p.abajo - 12)) { b.vy *= -1; b.y = Math.max(p.arriba + 12, Math.min(p.abajo - 12, b.y)); }
    if (b.y < p.arriba - 20 || b.y > p.abajo + 20) { b.x0 = 1; pega(p, b, b.x, b.y); continue; }
    // El chicle atrapa las bolas del caos que pasan por encima
    const m = p.muros.find(m => m.t > 0 && m.v > 0 && m.lado !== b.lado && Math.abs(m.x - b.x) < 36 && Math.abs(m.y - b.y) < 20);
    if (m) { m.v--; b.x0 = 1; p.ev.push({ k: "muro", x: b.x, y: b.y, roto: !m.v, lado: b.lado }); continue; }
    // Las del caos atraviesan los muñecos de nieve y los rompen
    // Cualquier bola de lana que da en un muñeco lo desvía. La de Cometa rebota también y sigue; la de Témpano lo atraviesa y
    // le repone un nivel; las demás se quedan ahí. `b.dio` y `b.antes` evitan que lo golpee dos veces seguidas al rozarlo
    const u = p.nieves.find(u => !u.x0 && !(u.sale > 0) && !(b.dio === u && (!b.caos || b.t - b.antes < .25)) && Math.hypot(u.x - b.x, u.y - 20 - b.y) < 27);
    if (u) {
      const dx = u.x - b.x, dy = u.y - 20 - b.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, v = Math.hypot(b.vx, b.vy) || 1;
      b.dio = u; b.antes = b.t; u.visto = 0;
      const wx = u.vx / NIEVE.vel * .5 + nx + b.vx / v * .6, wy = u.vy / NIEVE.vel * .5 + ny + b.vy / v * .6, w = Math.hypot(wx, wy) || 1; u.vx = wx / w * NIEVE.vel; u.vy = wy / w * NIEVE.vel;
      p.ev.push({ k: "bota", x: u.x, y: u.y - 14 });
      if (u.lado !== b.lado) { if (u.nivel < HIELO.max) { u.nivel++; u.t = NIEVE.cada; p.ev.push({ k: "rehace", x: u.x, y: u.y }); } }
      else if (b.caos) { const q = b.vx * nx + b.vy * ny; if (q > 0) { b.vx -= 2 * q * nx; b.vy -= 2 * q * ny; } }
      else { b.x0 = 1; pega(p, b, u.x, u.y); continue; }
    }
    const t = p.brotes.find(t => !t.x0 && t.lado !== b.lado && Math.hypot(t.x - b.x, t.y - 16 - b.y) < 25);
    if (t) { t.x0 = b.x0 = 1; pega(p, b, t.x, t.y); p.ev.push({ k: "roto", n: t.lado, x: t.x, y: t.y - 14 }); continue; }
    // La contra del caos: pasado un instante, sus bolas también hieren a los suyos
    // Las bolas de Cometa arrancan los charcos de chicle que tocan y siguen su camino
    if (b.caos) { const q = p.gomas.find(q => !q.x0 && !(q.aviso > 0) && q.lado !== b.lado && Math.hypot((b.x - q.x) / (q.m.rx + 4), (b.y - q.y) / (q.m.ry + 4)) < 1); if (q) { q.x0 = 1; p.ev.push({ k: "arranca", x: q.x, y: q.y }); } }
    const e = [...p.j, ...p.copias].find(e => e.vida > 0 && (e.lado !== b.lado || (b.caos && b.t > CAOS.gracia)) && Math.hypot(e.x - b.x, (e.y - b.y) * .92) < R.radio + 9);
    if (e) {
      b.x0 = 1; pega(p, b, e.x, e.y + PIE); const q = hiere(p, e, e.lado === b.lado ? 1 : b.dano * doble); if (!q) continue; e.golpe = 0;
      p.ev.push({ k: "golpe", n: e.lado, x: b.x, y: b.y, q });
      if (b.lado !== e.lado && p.j[b.lado].h.defensa === "escarcha") enfria(p, e);
    }
  }
  p.bolas = p.bolas.filter(b => !b.x0); p.muros = p.muros.filter(m => m.t > 0 && m.v > 0); if (p.gomas.some(q => q.x0)) p.gomas = p.gomas.filter(q => !q.x0); p.rayos = p.rayos.filter(r => r.t > 0); if (p.rastros.some(t => t.x0)) p.rastros = p.rastros.filter(t => !t.x0); p.brotes = p.brotes.filter(b => !b.x0); p.nieves = p.nieves.filter(m => !m.x0);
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
    for (const m of p.nieves) { if (m.visto || m.sale > 0) continue; // las suyas también las esquiva: si las toca, las rompe
      const v = NIEVE.vel, ux = m.vy / v, uy = -m.vx / v, dx = yo.x - m.x, dy = yo.y + PIE - m.y, t = (dx * m.vx + dy * m.vy) / (v * v), q = dx * ux + dy * uy;
      if (t < .1 || t > .6 || Math.abs(q) > 36) continue;
      m.visto = 1; if (z() < R.reflejo + n * .5) { aparta(ux, uy, q < 0 ? -1 : 1, 60); return; } }
    for (const o of p.bolas) { if (o.visto || (!o.lado && !(o.caos && o.t > CAOS.gracia))) continue;
      const v = Math.hypot(o.vx, o.vy), ux = o.vy / v, uy = -o.vx / v, dx = yo.x - o.x, dy = yo.y - o.y, t = (dx * o.vx + dy * o.vy) / (v * v), q = dx * ux + dy * uy;
      if (t < .1 || t > .6 || Math.abs(q) > 30) continue;
      o.visto = 1; if (z() < R.reflejo + n * .5) { aparta(ux, uy, q < 0 ? -1 : 1, 48 + z() * 34); return; } }
  }
  const lejos = Math.hypot(b.x - yo.x, b.y ? b.y - yo.y : 0) > 7;
  if ((b.t -= h) > 0) return;
  b.t = .22 + z() * (.6 - n * .3); b.fallo = (z() - .5) * (.6 - n * .5);
  const viene = p.bolas.find(o => { if (!o.lado && !(o.caos && o.t > CAOS.gracia)) return false; const t = ((yo.x - o.x) * o.vx + (yo.y - o.y) * o.vy) / (o.vx * o.vx + o.vy * o.vy); return t > 0 && t < .75 && Math.hypot(o.x + o.vx * t - yo.x, o.y + o.vy * t - yo.y) < 32; });
  const zona = p.gomas.find(q => q.lado && q.aviso > 0 && Math.abs(q.x - yo.x) < q.m.rx + 14 && Math.abs(q.y - yo.y - PIE) < q.m.ry + 10);
  const lava = yo.vida < VIDA - 8 ? p.rastros.filter(t => !t.lado && t.tipo === "lava" && Math.hypot(t.x - yo.x, t.py - PIE - yo.y) < 170) : [], sana = lava.length && lava[z() * lava.length | 0];
  const junto = Math.hypot(tu.x - yo.x, tu.y - yo.y) < 125 && !(tu.helado > 0 || tu.aturdido > 0), ajeno = p.brotes.find(q => q.lado && Math.hypot(q.x - tu.x, q.y - tu.y) > 90);
  const goma = p.gomas.filter(q => !q.lado && !(q.aviso > 0) && yo.glucosa + q.m.sube < 90 && Math.hypot(q.x - tu.x, q.y - tu.y - PIE) > 70).sort((q, r) => Math.hypot(q.x - yo.x, q.y - yo.y) - Math.hypot(r.x - yo.x, r.y - yo.y))[0];
  const brote = p.brotes.find(q => !q.lado && yo.vida < VIDA);
  if (zona && z() < .35 + n * .5) b.x = zona.x + (zona.x > ANCHO / 2 ? -1 : 1) * (zona.m.rx + 45);
  else if (sana && !viene && z() < .1 + n * .4) { b.x = sana.x; b.y = Math.max(a, Math.min(c, sana.py - PIE)); }
  else if (brote && z() < .15 + n * .5) { b.x = brote.x; b.y = Math.max(a, Math.min(c, brote.y - PIE)); }
  else if (goma && z() < .2 + n * .5) { b.x = goma.x; b.y = Math.max(a, Math.min(c, goma.y - PIE)); }
  else if (junto && z() < .5) { b.x = Math.max(R.margen, Math.min(ANCHO - R.margen, yo.x + (yo.x - tu.x) * .8)); b.y = Math.max(a, Math.min(c, yo.y + (yo.y > tu.y ? 110 : -110))); if (Math.abs(b.y - yo.y) < 30) b.x = tu.x > ANCHO / 2 ? 70 : 290; }
  else if (ajeno && !lejos && z() < .1 + n * .2) { b.x = ajeno.x; b.y = Math.max(a, Math.min(c, ajeno.y - PIE)); }
  else if (!lejos && z() < .9) { // nunca se queda plantada: pasea por donde menos rastros tenga que romper
    let mejor = 1e9; for (let i = 0; i < 3; i++) { const x = R.margen + z() * (ANCHO - 2 * R.margen), y = a + z() * (c - a), q = estorban(p, yo, x, y); if (q < mejor) { mejor = q; b.x = x; b.y = y; } } }
  if (!yo.defensa && (viene || yo.vida < 55) && z() < .04 + n * .2) usaPoder(p, 0, "defensa");
}
