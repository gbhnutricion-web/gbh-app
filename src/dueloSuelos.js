// Suelos del Duelo de Ovejas (27-dic-2026): uno por héroe, dibujados en vector y pintados
// una sola vez en el fondo. Un solo bioma de punta a punta, sin bordes ni objetos: todo se pisa.
// Poco contraste a propósito: las marcas que dejen los poderes tienen que verse encima.
const W = 360, H = 360;
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;   // siempre el mismo dibujo
const en = (x, y, e, g, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${e})">${g}</g>`;
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// Reparto regular con un poco de desorden: llena el suelo sin amontonar ni dejar calvas.
const reparte = (r, nx, ny, f, H = 360) => veces(nx * ny, i => f((i % nx + .5 + ((i / nx | 0) % 2 ? .25 : -.25) + (r() - .5) * .5) * W / nx, ((i / nx | 0) + .5 + (r() - .5) * .5) * H / ny, i));
const flor = (c) => `${veces(5, i => `<circle cy="-3.200" r="2.500" fill="${c}" transform="rotate(${i * 72})"/>`)}<circle r="2" fill="#FFD23E"/>`;
const caramelo = `<g fill="#FF9DC2"><path d="M-9 0l-9-7q3 7 0 14zM9 0l9-7q-3 7 0 14z"/><circle r="10"/></g><path d="M-6-6q6 3 4 14M1-9q6 5 4 16" fill="none" stroke="#FFE3EE" stroke-width="2.600" stroke-linecap="round"/>`;
const copo = `<path d="M0-7V7M-6-3.500L6 3.500M-6 3.500L6-3.500" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>`;

// ── Los seis suelos ──
const SUELOS = {
  // Prado verde con florecillas
  brocoli(r) {
    return `<rect width="${W}" height="${H}" fill="#7FC95B"/>${reparte(r, 4, 4, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${34 + r() * 22}" ry="${15 + r() * 9}" fill="#88D064"/>`)}
      ${reparte(r, 8, 9, (x, y) => `<path d="M${x - 4} ${y}q0-5-2-7M${x} ${y}v-9M${x + 4} ${y}q0-5 2-7" fill="none" stroke="#6CB94B" stroke-width="2" stroke-linecap="round"/>`)}
      ${reparte(r, 5, 6, (x, y, i) => en(x, y, .8 + r() * .35, flor(["#fff", "#FFF3B8", "#FFD3E4"][i % 3]), r() * 70))}`;
  },
  // Espacio con estrellas
  cometa(r) {
    return `<rect width="${W}" height="${H}" fill="#232A70"/>${reparte(r, 3, 3, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${80 + r() * 30}" ry="${26 + r() * 12}" fill="#2B3280" opacity=".7" transform="rotate(-20 ${x} ${y})"/>`)}
      ${reparte(r, 11, 11, (x, y) => `<circle cx="${x}" cy="${y}" r="${.7 + r() * 1.100}" fill="#fff" opacity="${.3 + r() * .45}"/>`)}
      ${reparte(r, 4, 5, (x, y) => en(x, y, .5 + r() * .45, `<path d="M0-8Q1-1 8 0 1 1 0 8-1 1-8 0-1-1 0-8z" fill="#FFF1B8" opacity=".85"/>`))}`;
  },
  // Mar con olas pequeñas
  marea(r) {
    return `<rect width="${W}" height="${H}" fill="#2FB3CB"/>${veces(9, i => `<path d="M-20 ${i * 44 + 10}q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v20q-25 14-50 0t-50 0-50 0-50 0-50 0-50 0-50 0-50 0z" fill="#38BCD2" opacity=".75"/>`)}
      ${reparte(r, 5, 9, (x, y) => en(x, y, .8 + r() * .35, `<path d="M-16 1q5.500-7 11 0t11 0 11 0" fill="none" stroke="#8FE3EA" stroke-width="2.600" stroke-linecap="round"/>`))}`;
  },
  // Baldosas rosas y blancas con un caramelo
  azucar() {
    const L = 60;
    return `<rect width="${W}" height="${H}" fill="#FFF7FA"/>${veces(36, i => { const x = i % 6, y = i / 6 | 0, z = (x + y) % 2; return (z ? `<rect x="${x * L}" y="${y * L}" width="${L}" height="${L}" fill="#FFD0E1"/>` : "") + (z ? "" : en(x * L + 30, y * L + 30, .85, `<g opacity=".6">${caramelo}</g>`, -28)); })}
      <path d="${veces(7, i => `M${i * L} 0V${H}M0 ${i * L}H${W}`)}" stroke="#F7BCD2" stroke-width="1.600"/>`;
  },
  // Roca volcánica con grietas encendidas, finas
  brasa(r) {
    // Losas de lava enfriada: panal con los vértices movidos (el mismo vértice, el mismo desvío)
    const A = 92, B = 74, mov = {}, v = (x, y) => (mov[`${Math.round(x)},${Math.round(y)}`] ||= [x + (r() - .5) * 30, y + (r() - .5) * 26]).map(n => n.toFixed(1)).join(" ");
    let d = "", l = "";
    for (let j = -1; j < 7; j++) for (let i = -1; i < 6; i++) {
      const x = i * A + (j & 1) * A / 2, y = j * B, h = A / 2, c = B / 3, a = v(x, y - 2 * c), b = v(x + h, y - c), e = v(x + h, y + c), g = v(x, y + 2 * c);
      d += `M${a}L${b}L${e}L${g}`; if ((i * 2 + j + 9) % 3 === 0) l += `<path d="M${a}L${b}L${e}L${g}L${v(x - h, y + c)}L${v(x - h, y - c)}z" fill="#564246"/>`;
    }
    return `<rect width="${W}" height="${H}" fill="#4D3B3F"/>${l}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#3B2C30" stroke-width="7"/><path d="${d}" stroke="#A8461F" stroke-width="1.800"/></g>
      ${reparte(r, 7, 7, (x, y) => `<circle cx="${x}" cy="${y}" r="${1 + r()}" fill="#6B5458"/>`)}`;
  },
  // Hielo
  tempano(r) {
    return `<rect width="${W}" height="${H}" fill="#C6E8F7"/><g fill="#D3EFFB"><path d="M60-10h60L-10 190V95zM230-10h34L20 370h-30v-10zM370 20v70L190 370h-50z"/></g>
      ${reparte(r, 3, 4, (x, y) => en(x, y, .9 + r() * .3, `<path d="M-26-8l16 7 8 13 18 3M-10-1l-4-13M-2 12l-9 9" fill="none" stroke="#A3D3EA" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`, r() * 360))}
      ${reparte(r, 5, 5, (x, y) => en(x, y, .6 + r() * .4, copo, r() * 60))}`;
  },
};

const svg = (w, h, d, extra = "") => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${d}</svg>`);
const urls = {};
// ── Campos neutrales (27-dic-2026) ── El terreno no es de ninguna de las dos: toca uno al azar en cada partida.
// Tonos apagados que no usa ningún poder (ni verde, ni rosa, ni naranja, ni azul, ni blanco), para que sus marcas resalten.
const A = 640;
const CAMPOS = [
  // Tierra batida
  (r) => `<rect width="${W}" height="${A}" fill="#B8906A"/>${reparte(r, 3, 7, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${46 + r() * 26}" ry="${17 + r() * 9}" fill="#C09872"/>`, A)}
    ${reparte(r, 6, 12, (x, y) => `<path d="M${x - 9} ${y}q9 ${2 + r() * 4} 18 0" fill="none" stroke="#AB845F" stroke-width="2.400" stroke-linecap="round"/>`, A)}${reparte(r, 7, 13, (x, y, i) => i % 3 ? "" : `<ellipse cx="${x}" cy="${y}" rx="${2.500 + r() * 2}" ry="${2 + r()}" fill="#A07A57"/>`, A)}`,
  // Adoquín
  (r) => `<rect width="${W}" height="${A}" fill="#A39D92"/>${veces(16, f => veces(8, i => `<rect x="${i * 52 - 26 * (f % 2) - 4}" y="${f * 40 + 2}" width="48" height="36" rx="10" fill="${["#B4AEA2", "#B0AA9E", "#B9B3A8"][r() * 3 | 0]}"/>`))}`,
  // Tablas de madera
  (r) => `<rect width="${W}" height="${A}" fill="#D3AC7C"/>${veces(16, f => { const y = f * 40, c = 40 + r() * 280; return `<rect y="${y}" width="${W}" height="40" fill="${["#D3AC7C", "#D8B285", "#CFA776"][f % 3]}"/><path d="M0 ${y}H${W}M${c} ${y}v40" stroke="#BF9763" stroke-width="2.200"/><path d="M${c - 150} ${y + 14}q40 5 90 0M${c + 40} ${y + 27}q50-5 100 0" fill="none" stroke="#C69F6C" stroke-width="1.800" stroke-linecap="round"/>`; })}`,
  // Suelo de goma de gimnasio
  (r) => `<rect width="${W}" height="${A}" fill="#6A6E78"/>${veces(6, f => veces(4, i => (f + i) % 2 ? `<rect x="${i * 120 - 60}" y="${f * 120 - 40}" width="120" height="120" fill="#70747E"/>` : ""))}${reparte(r, 13, 24, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${.9 + r() * 1.200}" fill="${i % 3 ? "#7D818B" : "#5D616B"}"/>`, A)}`,
  // Paja seca
  (r) => `<rect width="${W}" height="${A}" fill="#DCC78C"/>${reparte(r, 3, 7, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${44 + r() * 26}" ry="${16 + r() * 9}" fill="#E2CF98"/>`, A)}
    ${reparte(r, 9, 17, (x, y, i) => `<path d="M-8 0q8-3 16 0" transform="translate(${x} ${y}) rotate(${r() * 180})" fill="none" stroke="${i % 3 ? "#CDB677" : "#EDDFB4"}" stroke-width="2.200" stroke-linecap="round"/>`, A)}`,
];
export const urlCampo = (i) => svg(W, A, CAMPOS[i % CAMPOS.length](azar(1013 + i % CAMPOS.length * 97)));
export const urlSuelo = (id) => urls[id] || (urls[id] = svg(W, H, (SUELOS[id] || SUELOS.brocoli)(azar(id.length * 7919 + 13))));

// Brote de brócoli que cura, 44×48: contorno blanco para que se vea sobre cualquier suelo.
const brote = `<path d="M17 24h10l2 17q-7 5-14 0z"/><circle cx="12" cy="20" r="9"/><circle cx="32" cy="20" r="9"/><circle cx="22" cy="13" r="11"/>`;
export const urlChicle = svg(120, 92, `<path d="M8 50q-4-18 16-22q8-18 32-14q24-12 38 6q22 4 18 26q6 20-16 24q-14 16-34 8q-24 10-36-6q-20-4-18-22z" fill="#C2186A" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M12 47q-2-14 15-17q8-16 30-12q22-11 34 5q20 4 17 21q4 14-14 18q-14 13-32 6q-22 8-33-5q-17-3-17-16z" fill="#FF6FB5"/><g fill="#FFA6D2"><ellipse cx="40" cy="36" rx="15" ry="7"/><ellipse cx="80" cy="50" rx="12" ry="6"/><circle cx="30" cy="54" r="5"/></g><g fill="#fff" opacity=".9"><ellipse cx="35" cy="33" rx="6" ry="2.600"/><ellipse cx="77" cy="48" rx="4" ry="2"/></g><g stroke="#C2186A" stroke-width="3" stroke-linecap="round" fill="none"><path d="M54 56q6 6 13 1M88 34q5 3 8 0"/></g>`);
export const urlMagma = svg(30, 30, `<path d="M15 3l7 3 5 7-2 9-8 5-9-3-5-7 3-9z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M15 3l7 3 5 7-2 9-8 5-9-3-5-7 3-9z" fill="#4A2622"/><path d="M8 8l6 5 8-6M14 13l-1 7-7 1M13 20l6 5M14 13l7 4 5-3" fill="none" stroke="#FF6A1A" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 8l6 5 8-6M14 13l-1 7M14 13l7 4" fill="none" stroke="#FFD23F" stroke-width="1.400" stroke-linecap="round"/>`);
// Muñeco de nieve entero, con los pies a 12 del borde. Se derrite desde abajo: el lienzo lo hunde en su charco
export const urlNieve = (() => {
  const ojos = (x, y, d = 9) => `<g fill="#1B2A3A" stroke="none"><circle cx="${x - d}" cy="${y}" r="3.600"/><circle cx="${x + d}" cy="${y}" r="3.600"/></g><path d="M${x - 3} ${y + 5}l20 4-19 5z" fill="#FF8A1E" stroke="#A84A05" stroke-width="2.500"/>`,
    cubo = (x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M-15 0l4-20h22l4 20z" fill="#3F7FC4"/><path d="M-20 0h40" stroke-width="6.500" stroke-linecap="round"/><path d="M-12 -8h24" stroke="#BFE3F7" stroke-width="4"/></g>`,
    palo = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="8"/><path d="${d}" fill="none" stroke="#6B4426" stroke-width="4.500"/>`;
  return svg(110, 122, `<g stroke="#24567D" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">${palo("M30 74L8 58M80 74l22-16M14 62l-3-9M96 62l4-9") + `<circle cx="55" cy="82" r="28" fill="#fff"/><path d="M34 100a28 28 0 0 0 46-7 30 30 0 0 1-46 7z" fill="#BFE3F7" stroke="none"/><circle cx="55" cy="43" r="22" fill="#fff"/><path d="M36 58q19 11 38 0l7 24" stroke="#3F7FC4" stroke-width="9" fill="none"/><g fill="#1B2A3A" stroke="none"><circle cx="55" cy="79" r="3.300"/><circle cx="55" cy="91" r="3.300"/></g>` + ojos(55, 40) + cubo(55, 24, -6)}</g>`);
})();
// Bloque de hielo que encierra a la oveja: translúcido, con canto blanco y brillos
export const urlHielo = svg(120, 124, `<path d="M22 14L60 5l40 10 13 36-5 54-24 14H34L11 106 6 50z" fill="#8FD6FA" fill-opacity=".52" stroke="#2F78A8" stroke-width="9" stroke-linejoin="round"/><path d="M22 14L60 5l40 10 13 36-5 54-24 14H34L11 106 6 50z" fill="none" stroke="#fff" stroke-width="4.500" stroke-linejoin="round"/><g fill="#fff"><path d="M22 14L60 5l-22 34L6 50z" opacity=".62"/><path d="M60 5l40 10-20 26-42-2z" opacity=".34"/><path d="M113 51l-5 54-24 14 6-40z" opacity=".3"/></g><path d="M38 39l42 2 10 38-6 40M38 39L26 82l8 37M80 41l33 10M26 82l-15 24" fill="none" stroke="#fff" stroke-width="2.500" opacity=".8" stroke-linejoin="round"/><g fill="#fff" stroke="#2F78A8" stroke-width="2.500" stroke-linejoin="round"><path d="M4 124l8-26 11 26zM20 124l9-17 10 17zM116 124l-7-28-12 28zM99 124l-8-16-10 16z"/></g>`);
export const urlDulce = svg(52, 40, `<ellipse cx="26" cy="35" rx="15" ry="4" fill="#000" opacity=".22"/><g stroke="#fff" stroke-width="7" stroke-linejoin="round" fill="#fff"><path d="M14 19L3 9v20zM38 19l11-10v20z"/><circle cx="26" cy="19" r="13"/></g><g stroke="#8E1F58" stroke-width="2.200" stroke-linejoin="round"><path d="M14 19L3 9v20zM38 19l11-10v20z" fill="#FFC928"/><circle cx="26" cy="19" r="13" fill="#E8327F"/></g><path d="M20 9q8 9 1 21M30 7q8 11 1 24" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/>`);
export const urlBrote = svg(44, 48, `<ellipse cx="22" cy="43" rx="14" ry="4" fill="#000" opacity=".22"/><g fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round">${brote}</g><path d="M17 24h10l2 17q-7 5-14 0z" fill="#B7DE8C"/><g fill="#2F8F3A"><circle cx="12" cy="20" r="9"/><circle cx="32" cy="20" r="9"/><circle cx="22" cy="13" r="11"/></g><g fill="#5CC25B"><circle cx="10" cy="17" r="4.500"/><circle cx="30" cy="17" r="4.500"/><circle cx="20" cy="9" r="6"/></g><circle cx="18" cy="29" r="1.900" fill="#1D3B1C"/><circle cx="26" cy="29" r="1.900" fill="#1D3B1C"/><path d="M19.500 33q2.500 2.500 5 0" fill="none" stroke="#1D3B1C" stroke-width="1.600" stroke-linecap="round"/>`);

// Enredadera, 120×92: se extiende por el suelo y ocupa la elipse que frena.
export const urlEnredadera = (() => {
  const r = azar(977), hoja = (x, y, g, e) => en(x, y, e, '<path d="M0 0q-9-7-1-17q11 7 1 17z" fill="#5CC25B" stroke="#14501F" stroke-width="1.600"/><path d="M0-2v-9" stroke="#C6F0A0" stroke-width="1.300"/>', g);
  const brazos = veces(8, i => { const a = i * Math.PI / 4 + .2, x = 60 + Math.cos(a) * 46, y = 48 + Math.sin(a) * 32, cx = 60 + Math.cos(a + .75) * 32, cy = 48 + Math.sin(a + .75) * 22; return `M60 48Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; });
  return svg(120, 92, `<ellipse cx="60" cy="48" rx="54" ry="39" fill="#123D1C" opacity=".42"/><path d="${brazos}" fill="none" stroke="#14501F" stroke-width="9" stroke-linecap="round"/><path d="${brazos}" fill="none" stroke="#2F8F3A" stroke-width="5.500" stroke-linecap="round"/>${veces(15, i => { const a = i * 2.4, d = .35 + (i % 4) * .2; return hoja((60 + Math.cos(a) * 48 * d).toFixed(1), (52 + Math.sin(a) * 34 * d).toFixed(1), (r() * 150 - 75).toFixed(0), .95); })}`);
})();

// Bola de lana 40×40 en los colores de quien la lanza.
export const urlBola = (a, b, borde) => svg(40, 40, `<circle cx="20" cy="20" r="18.500" fill="${borde}"/><circle cx="20" cy="20" r="16" fill="${a}"/>
<g fill="none" stroke="${b}" stroke-width="2.600" stroke-linecap="round"><path d="M7 15c8-7 18-8 26 0M5 21c9-7 21-8 30 0M8 28c7-5 17-6 24-1"/><path d="M14 7c-4 8-4 17 0 26M22 5c-3 4-4 8-4 12" opacity=".65"/></g><ellipse cx="14" cy="12" rx="4" ry="2.500" fill="#fff" opacity=".55" transform="rotate(-35 14 12)"/>`);
// Bala de paja 64×44 (el muro de reserva).
export const urlPaja = svg(64, 44, `<ellipse cx="32" cy="39" rx="31" ry="5" fill="#000" opacity=".18"/><rect x="2" y="6" width="60" height="33" rx="8" fill="#D9A02E"/><rect x="2" y="4" width="60" height="28" rx="8" fill="#F5C84C"/><g stroke="#E0AC35" stroke-width="2.500" stroke-linecap="round"><path d="M9 12h12M26 10h14M46 13h9M12 20h16M34 21h18M8 27h11M27 27h14"/></g><path d="M20 4v35M44 4v35" stroke="#B4552D" stroke-width="3.500"/>`);
