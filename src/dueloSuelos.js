// Suelos del Duelo de Ovejas (27-dic-2026): uno por héroe, dibujados en vector y pintados
// una sola vez en el fondo. El centro va limpio a propósito: ahí es donde se esquiva.
const W = 360, H = 360;
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;   // siempre el mismo dibujo
const en = (x, y, e, g, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${e})">${g}</g>`;
const sombra = (rx, ry = rx * .34) => `<ellipse rx="${rx}" ry="${ry}" cy="2" fill="#000" opacity=".16"/>`;
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// ── Piezas ──
const brocoli = `${sombra(21)}<path d="M-6-16h12l3 17c-5 4-13 4-18 0z" fill="#A9D77C"/><path d="M-6-14h5l-1 17-6-2z" fill="#C8EBA0"/>
<g fill="#2F8A3C"><circle cx="-13" cy="-21" r="11"/><circle cx="13" cy="-21" r="11"/><circle cy="-30" r="14"/><circle cy="-18" r="11"/></g>
<g fill="#4DB04F"><circle cx="-14" cy="-24" r="8"/><circle cx="11" cy="-25" r="8"/><circle cx="-2" cy="-35" r="10"/></g>
<g fill="#8FD07A"><circle cx="-16" cy="-27" r="3"/><circle cx="-5" cy="-39" r="4"/><circle cx="9" cy="-28" r="3"/></g>`;
const zanahoria = `<path d="M-6-1C-7-7 7-7 6-1z" fill="#FF8A2B"/><path d="M0-5c-7-3-9-9-8-14 4 2 6 5 7 8 0-5 1-9 4-12 2 5 1 9-1 13 2-3 5-5 9-5-1 5-5 9-11 10z" fill="#3E9A4B"/>`;
const margarita = `${veces(6, i => `<ellipse cx="0" cy="-4.500" rx="2.200" ry="3.600" fill="#fff" transform="rotate(${i * 60})"/>`)}<circle r="2.400" fill="#FFC928"/>`;
const mata = `<path d="M-8 0c-1-5 0-8 2-10 2 3 3 5 3 8 0-5 1-9 3-12 2 4 3 8 2 12 1-3 3-5 5-6 1 3 0 5-2 8z" fill="#4FA146"/>`;
const crater = `<ellipse rx="22" ry="12" fill="#1C2260"/><ellipse cy="2.500" rx="18" ry="8.500" fill="#3A449E"/><path d="M-22 0a22 12 0 0 1 44 0 22 10 0 0 0-44 0z" fill="#6A76D8"/>`;
const estrella = `<path d="M0-8l2.200 5.300L8-2 3.600 1.800 5 8 0 4.600-5 8l1.400-6.200L-8-2l5.800-.7z" fill="#FFE27A"/>`;
const planeta = `<circle r="25" fill="#E58BD8"/><path d="M-24-7c14 6 34 4 47-3a25 25 0 0 1 2 9c-14 7-36 8-50 2z" fill="#B85CC4"/><path d="M-19 16c12 4 26 3 37-2a25 25 0 0 1-37 2z" fill="#B85CC4"/><ellipse cx="-9" cy="-12" rx="7" ry="5" fill="#FBC6F2" transform="rotate(-30 -9 -12)"/>
<path d="M-24 6C-46 18-40 24-10 15 18 7 44-9 38-15c-2-3-8-2-15 1" fill="none" stroke="#FFD27A" stroke-width="5" stroke-linecap="round"/>`;
const estela = `<path d="M0 0L-62-9-46-2-74 3-44 5-58 12z" fill="#7C5CE0" opacity=".75"/><path d="M0 0L-40-5-30 0-44 4z" fill="#B98AE8"/><circle r="9" fill="#FFE27A"/><circle cx="2" cy="-2" r="5" fill="#fff"/>`;
const palmera = `${sombra(16)}<path d="M-5 2C-3-18-7-34 2-50l8 3C3-32 6-16 6 2z" fill="#B98548"/><path d="M-4-10l10-1M-4-22l9-1M-2-34l8 0" stroke="#8E6130" stroke-width="2.500"/>
<g fill="#2FA05A"><path d="M5-49C-8-66-26-62-32-46c12-6 24-6 37-3z"/><path d="M5-49C16-68 36-64 40-47c-12-6-22-6-35-2z"/><path d="M5-49c-20-4-32 8-30 24 8-12 18-19 30-24z"/><path d="M5-49c20-4 30 8 28 23-7-11-17-18-28-23z"/></g>
<g fill="#5CC77F"><path d="M5-49C-6-61-20-60-28-51c11-3 21-2 33 2zM5-49c9-13 24-13 31-5-11-2-19-1-31 5z"/></g><circle cx="2" cy="-46" r="4" fill="#7A4C22"/><circle cx="9" cy="-45" r="4" fill="#8E5B2B"/>`;
const estrellaMar = `${sombra(11)}<path d="M0-13l4 8 9 1-6 7 2 9-9-4-9 4 2-9-6-7 9-1z" fill="#FF7A59" stroke="#FF7A59" stroke-width="4" stroke-linejoin="round"/><g fill="#FFC3AE"><circle cy="-7" r="1.500"/><circle cx="7" cy="-1" r="1.500"/><circle cx="-7" cy="-1" r="1.500"/><circle cx="4" cy="6" r="1.500"/><circle cx="-4" cy="6" r="1.500"/><circle r="1.800"/></g>`;
const concha = `<path d="M-11 0a11 11 0 0 1 22 0L4 9h-8z" fill="#FFD7E4"/><path d="M0 8v-18M-3 8L-8-6M3 8L8-6" stroke="#EE9DB8" stroke-width="1.800" stroke-linecap="round"/>`;
const piruleta = (a, b) => `${sombra(9)}<rect x="-2.500" y="-34" width="5" height="36" rx="2.500" fill="#fff"/><circle cy="-44" r="19" fill="${a}"/><path d="M0-44a5 5 0 0 1 5 5 10 10 0 0 1-15-5 14 14 0 0 1 25-6" fill="none" stroke="${b}" stroke-width="5.500" stroke-linecap="round"/><ellipse cx="-8" cy="-54" rx="5" ry="3" fill="#fff" opacity=".7" transform="rotate(-35 -8 -54)"/>`;
const baston = `${sombra(8)}<path d="M0 0v-34a10 10 0 0 1 20 0" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M0 0v-34a10 10 0 0 1 20 0" fill="none" stroke="#F0466E" stroke-width="9" stroke-dasharray="6 7"/>`;
const gominola = (c, o) => `${sombra(12)}<path d="M-12 1c-2-16 4-22 12-22s14 6 12 22c-6 4-18 4-24 0z" fill="${c}"/><path d="M-12 1c0-5 0-7 1-9 6 4 16 4 22 0 1 2 1 5 1 9-6 4-18 4-24 0z" fill="${o}"/><ellipse cx="-4" cy="-15" rx="3" ry="2.200" fill="#fff" opacity=".7"/>`;
const volcan = `${sombra(34, 9)}<path d="M-34 2L-13-38h26L34 2C18 8-18 8-34 2z" fill="#2B2023"/><path d="M-13-38h26l5 9c-3 7-6 2-8 9s-5 8-6 0-4-4-6 4-8 5-7-3-5-5-9-8z" fill="#FF6A1A"/><path d="M-13-38h26l2 4c-9 4-20 4-30 0z" fill="#FFD23E"/><path d="M-26-2l6-13M24-3l-5-11" stroke="#4A383B" stroke-width="4" stroke-linecap="round"/>`;
const roca = `${sombra(17)}<path d="M-18 1l4-14 11-7 13 4 9 12-2 6c-10 4-26 4-35-1z" fill="#2B2023"/><path d="M-14-13l11-7 13 4-9 6z" fill="#5E494C"/><path d="M-6 1l3-8-4-4" stroke="#FF7A22" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;
const abeto = `${sombra(18)}<rect x="-4" y="-8" width="8" height="10" rx="2" fill="#7A5234"/><path d="M0-62L16-38H8l13 18H11L24-5C10 0-10 0-24-5l13-15h-10L-8-38h-8z" fill="#2F8F86"/><path d="M0-62l11 17c-4 4-7-1-10 2-4 3-8-1-12-1zM-14-29c4 5 8 0 12 3s8 0 15-3l8 9c-6 4-9-1-14 2s-9-1-13 0-8 1-14-3zM-24-5l5-6c6 5 9 1 14 3s8-1 12 0 8 0 12-3l5 6C10 0-10 0-24-5z" fill="#fff"/>`;
const cristal = `${sombra(17)}<path d="M-16 0l-4-20 8-10 8 12zM16 0l5-15-7-9-9 11z" fill="#6FB9EA"/><path d="M-8 2l-3-34L0-48l10 16L8 2z" fill="#9BDCF8"/><path d="M-8 2l-3-34L0-48v50z" fill="#D7F4FF"/><path d="M-16 0l-4-20 8-10v28z" fill="#A6DDF6"/>`;
const monton = `<path d="M-40 4c0-14 12-18 20-14 4-12 22-14 28-2 12-6 30 2 32 16z" fill="#fff"/><path d="M-40 4c16-6 60-7 80 0-20 5-62 5-80 0z" fill="#C5E6F6"/>`;

// ── Los seis suelos ──
const SUELOS = {
  brocoli(r) {
    const surco = (x) => `<rect x="${x}" y="-10" width="50" height="380" rx="14" fill="#8A5A35"/><rect x="${x + 6}" y="-10" width="38" height="380" rx="12" fill="#9C6A41"/>${veces(26, i => `<ellipse cx="${x + 9 + r() * 32}" cy="${i * 14 + r() * 8}" rx="4" ry="2" fill="#7C4E2C"/>`)}`;
    return `<rect width="${W}" height="${H}" fill="#86CF62"/>${veces(5, i => `<rect y="${i * 72}" width="${W}" height="36" fill="#7AC457"/>`)}
      ${surco(-14)}${surco(324)}${veces(16, () => en(60 + r() * 240, 16 + r() * 330, .75 + r() * .4, mata))}${veces(9, () => en(58 + r() * 244, 16 + r() * 330, .9 + r() * .3, margarita))}
      ${veces(5, i => en(17, 52 + i * 74, .8, brocoli) + en(343, 52 + i * 74, .8, brocoli))}${veces(5, i => en(19, 82 + i * 74, 1.1, zanahoria) + en(341, 82 + i * 74, 1.1, zanahoria))}`;
  },
  cometa(r) {
    return `<rect width="${W}" height="${H}" fill="#262E7C"/><g opacity=".5"><ellipse cx="80" cy="90" rx="150" ry="60" fill="#3F3A9E" transform="rotate(-18 80 90)"/><ellipse cx="290" cy="260" rx="160" ry="64" fill="#4A3AA0" transform="rotate(-18 290 260)"/><ellipse cx="190" cy="170" rx="120" ry="34" fill="#5A48B8" transform="rotate(-18 190 170)"/></g>
      ${veces(70, () => `<circle cx="${r() * W}" cy="${r() * H}" r="${.7 + r() * 1.500}" fill="#fff" opacity="${.35 + r() * .5}"/>`)}
      ${en(120, 88, .9, crater)}${en(244, 150, .7, crater)}${en(152, 250, 1.050, crater)}${en(262, 306, .75, crater)}
      ${en(28, 60, .95, planeta)}${en(332, 214, 1, estela, -24)}${en(66, 306, .8, estela, -24)}
      ${en(338, 44, 1.200, estrella, 12)}${en(24, 190, 1.100, estrella, -10)}${en(318, 128, .7, estrella)}${en(56, 142, .6, estrella)}${en(330, 330, 1, estrella, 20)}${en(196, 40, .55, estrella)}`;
  },
  marea(r) {
    const orilla = (d) => { const p = veces(7, i => ` q${d * (i % 2 ? -12 : 12)} 30 0 60`); return p; };
    const agua = (x, d) => `<path d="M${x + d * 62}-20${orilla(d)} H${x - d * 60} V-20z" fill="#fff"/><path d="M${x + d * 54}-20${orilla(d)} H${x - d * 60} V-20z" fill="#6FDCE0"/><path d="M${x + d * 38}-20${orilla(d)} H${x - d * 60} V-20z" fill="#37C2CF"/><path d="M${x + d * 18}-20${orilla(d)} H${x - d * 60} V-20z" fill="#1FA9C4"/>`;
    return `<rect width="${W}" height="${H}" fill="#F9E2A8"/>${veces(9, i => `<path d="M60 ${22 + i * 41}q30-12 60 0t60 0 60 0 60 0" fill="none" stroke="#EFD08A" stroke-width="5" stroke-linecap="round"/>`)}
      ${veces(40, () => `<circle cx="${60 + r() * 240}" cy="${r() * H}" r="${1 + r()}" fill="#E2BE74"/>`)}${agua(0, 1)}${agua(360, -1)}
      ${en(92, 122, .85, estrellaMar, 14)}${en(268, 262, .8, estrellaMar, -20)}${en(262, 92, .9, concha, 18)}${en(98, 286, .85, concha, -24)}${en(180, 334, .7, concha, 8)}
      ${en(24, 112, .95, palmera)}${en(336, 176, .95, palmera)}${en(26, 330, .95, palmera)}`;
  },
  azucar(r) {
    const C = ["#FF6FA5", "#7CD0F2", "#FFD23E", "#9BE08A", "#fff"];
    return `<rect width="${W}" height="${H}" fill="#FFE1EC"/>${veces(64, i => (i % 8 + (i >> 3)) % 2 ? `<rect x="${(i % 8) * 45}" y="${(i >> 3) * 45}" width="45" height="45" fill="#FFCBDD"/>` : "")}
      ${veces(56, i => `<rect x="${r() * W}" y="${r() * H}" width="9" height="3.500" rx="1.700" fill="${C[i % 5]}" transform="rotate(${r() * 180} ${r() * W} ${r() * H})"/>`)}
      ${en(24, 80, .9, piruleta("#FF6FA5", "#fff"), -5)}${en(336, 92, .85, baston)}${en(28, 158, 1, gominola("#9BE08A", "#6CC45A"))}${en(337, 172, 1, gominola("#FFD23E", "#EDB012"))}
      ${en(22, 250, .85, baston)}${en(336, 264, .9, piruleta("#8B6BE0", "#FFE27A"), 5)}${en(30, 330, 1, gominola("#7CD0F2", "#46AEDC"))}${en(334, 340, 1, gominola("#FF8FB8", "#EC5F93"))}`;
  },
  brasa(r) {
    const rio = (x, d) => `<path d="M${x + d * 46}-20q${d * -26} 50 ${d * -8} 100t${d * 6} 100 ${d * -10} 100 ${d * 4} 120H${x - d * 40}V-20z" fill="#E8450E"/><path d="M${x + d * 36}-20q${d * -26} 50 ${d * -8} 100t${d * 6} 100 ${d * -10} 100 ${d * 4} 120H${x - d * 40}V-20z" fill="#FF8A1E"/><path d="M${x + d * 20}-20q${d * -20} 50 ${d * -6} 100t${d * 4} 100 ${d * -8} 100 ${d * 4} 120H${x - d * 40}V-20z" fill="#FFC93A"/>`;
    const losa = veces(35, i => { const x = (i % 5) * 80 + ((i / 5 | 0) % 2 ? -34 : 4), y = (i / 5 | 0) * 54 - 6, j = () => r() * 9 - 4; return `<path d="M${x + 6 + j()} ${y + j()}l${56 + j()} ${j()} 11 ${22 + j()}-13 ${23 + j()}-${52 + j()} 2-13-${22 + j()}z" fill="${i % 3 ? "#5E4A4C" : "#665154"}"/>`; });
    return `<rect width="${W}" height="${H}" fill="#46363A"/>${losa}
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M96 70l22 12 8 24M250 210l-18 16 4 22-14 12M140 300l26-6 14 14M246 60l16 14-4 14" stroke="#E8450E" stroke-width="7"/><path d="M96 70l22 12 8 24M250 210l-18 16 4 22-14 12M140 300l26-6 14 14M246 60l16 14-4 14" stroke="#FFB52E" stroke-width="3"/></g>
      ${rio(0, 1)}${rio(360, -1)}${veces(26, () => `<circle cx="${50 + r() * 260}" cy="${r() * H}" r="${1 + r() * 1.500}" fill="#FFB52E" opacity=".8"/>`)}
      ${en(30, 96, .8, volcan)}${en(334, 190, .8, roca)}${en(28, 208, .8, roca)}${en(330, 300, .8, volcan)}${en(332, 66, .75, roca)}${en(30, 320, .85, roca)}`;
  },
  tempano(r) {
    return `<rect width="${W}" height="${H}" fill="#CBEBF9"/><g fill="#DDF4FD"><path d="M40-10h70L-10 150V60zM190-10h44L40 370H-10v-30zM300-10h70v60L200 370h-90z"/></g><g fill="#EEFAFF"><path d="M130-10h14L-10 210v-20zM270-10h12L80 370H66z"/></g>
      <g fill="none" stroke="#93CBE8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M92 128l24 10 10 20 26 4M116 138l-6 22M262 86l-20 14 2 20M242 100l-16-4M232 270l-22 10-6 22-22 8M210 280l-14-10"/></g>
      ${veces(34, () => `<circle cx="${50 + r() * 260}" cy="${r() * H}" r="${1.200 + r() * 1.800}" fill="#fff"/>`)}
      ${en(10, 112, .9, monton)}${en(352, 126, .9, monton)}${en(6, 236, .8, monton)}${en(354, 262, .9, monton)}${en(16, 356, .9, monton)}
      ${en(28, 96, .85, abeto)}${en(334, 112, .85, cristal)}${en(26, 222, .85, cristal)}${en(334, 250, .85, abeto)}${en(30, 342, .8, abeto)}${en(336, 344, .7, cristal)}`;
  },
};

const svg = (w, h, d, extra = "") => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${d}</svg>`);
const urls = {};
export const urlSuelo = (id) => urls[id] || (urls[id] = svg(W, H, (SUELOS[id] || SUELOS.brocoli)(azar(id.length * 7919 + 13))));

// Vallita de granja, 360×58: la base pisa y ≈ 50.
const poste = (x) => `<path d="M${x - 8} 52V14l8-9 8 9v38z" fill="#fff"/><path d="M${x + 2} 7.500L${x} 5l8 9v38h-6z" fill="#D9CDBB"/><circle cx="${x - 2}" cy="23" r="1.800" fill="#A08B6C"/><circle cx="${x - 2}" cy="39" r="1.800" fill="#A08B6C"/>`;
export const urlValla = svg(W, 58, `<rect y="47" width="${W}" height="9" rx="4" fill="#000" opacity=".16"/>
<g><rect x="-4" y="18" width="368" height="10" rx="3" fill="#F6EFE2"/><rect x="-4" y="25" width="368" height="3.500" fill="#D9CDBB"/><rect x="-4" y="34" width="368" height="10" rx="3" fill="#F6EFE2"/><rect x="-4" y="41" width="368" height="3.500" fill="#D9CDBB"/></g>
${veces(8, i => poste(23 + i * 45))}${veces(8, i => en(i * 48 + 2, 55, .8, mata))}`);

// Bola de lana 40×40 en los colores de quien la lanza.
export const urlBola = (a, b, borde) => svg(40, 40, `<circle cx="20" cy="20" r="18.500" fill="${borde}"/><circle cx="20" cy="20" r="16" fill="${a}"/>
<g fill="none" stroke="${b}" stroke-width="2.600" stroke-linecap="round"><path d="M7 15c8-7 18-8 26 0M5 21c9-7 21-8 30 0M8 28c7-5 17-6 24-1"/><path d="M14 7c-4 8-4 17 0 26M22 5c-3 4-4 8-4 12" opacity=".65"/></g><ellipse cx="14" cy="12" rx="4" ry="2.500" fill="#fff" opacity=".55" transform="rotate(-35 14 12)"/>`);
// Bala de paja 64×44 (el muro de reserva).
export const urlPaja = svg(64, 44, `<ellipse cx="32" cy="39" rx="31" ry="5" fill="#000" opacity=".18"/><rect x="2" y="6" width="60" height="33" rx="8" fill="#D9A02E"/><rect x="2" y="4" width="60" height="28" rx="8" fill="#F5C84C"/><g stroke="#E0AC35" stroke-width="2.500" stroke-linecap="round"><path d="M9 12h12M26 10h14M46 13h9M12 20h16M34 21h18M8 27h11M27 27h14"/></g><path d="M20 4v35M44 4v35" stroke="#B4552D" stroke-width="3.500"/>`);
