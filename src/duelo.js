// Duelo de Ovejas en tiempo real (27-dic-2026): elegir héroe → emparejar → campo → resultado.
// Las reglas están en dueloLogica.js y los dibujos en dueloSuelos.js; aquí solo se pinta y se toca.
import { crearBo } from "./boBola.js";
import { urlBo, lienzo } from "./boImagen.js";
import { ANCHO, HEROES, PODERES, R, creaPartida, heroe, paso, usaPoder } from "./dueloLogica.js";
import { urlBola, urlPaja, urlSuelo, urlValla } from "./dueloSuelos.js";

const CSS = `
.dl{position:relative;width:100%;height:100%;overflow:hidden;background:#0F4A2A;color:#0d2818;font-family:inherit;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.dl *{box-sizing:border-box}.dl canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.dl button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.dl-e{position:absolute;inset:0;display:flex;flex-direction:column;background:#fafdf6}
.dl-v{position:relative;flex:1 1 0;min-height:170px;background-size:cover;background-position:center;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.dl-v svg{height:min(92%,250px);width:auto;aspect-ratio:300/296;touch-action:none;overflow:visible;margin-bottom:6px}
.dl-n{padding:12px 16px 4px;text-align:center;font-weight:900;font-size:22px;line-height:1.15}
.dl-p{display:flex;gap:8px;padding:8px 16px 10px}.dl-p>div{flex:1;border:2px solid #dfe9dc;border-radius:14px;padding:8px 10px;font-size:13px;font-weight:800;line-height:1.25;display:flex;gap:8px;align-items:center;background:#fff}
.dl-p b{font-size:22px;line-height:1}.dl-p small{display:block;font-size:11px;font-weight:700;color:#5b6f61}
.dl-g{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:2px 12px 12px}
.dl-g button{padding:0;border:2px solid #dfe9dc;border-bottom-width:4px;border-radius:14px;background:#fff;aspect-ratio:1;overflow:hidden}
.dl-g img{width:100%;height:100%;display:block}.dl-g button[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 18%,#fff)}
.dl-b{margin:0 16px 16px;padding:15px;border:0;border-radius:16px;color:#fff;font-weight:900;font-size:18px;background:var(--c);box-shadow:0 5px 0 var(--o);flex:none}
.dl-b:active,.dl-h button:active{transform:translateY(4px);box-shadow:none}.dl-b.s{background:#fff;color:#1e5c33;box-shadow:0 0 0 2px #dfe9dc,0 5px 0 2px #dfe9dc}
.dl-m{position:absolute;left:0;right:0;height:50%;background-size:cover;background-position:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dl-m img{height:52%;max-height:210px}.dl-m span{background:#fff;border-radius:99px;padding:7px 16px;font-weight:900;font-size:16px;text-align:center;max-width:88%}.dl-m small{display:block;font-size:12px;font-weight:700;color:#5b6f61}
.dl-x{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;pointer-events:none}.dl-x img{width:100%;display:block}
.dl-x i{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px;border-radius:50%;background:#FFC928;box-shadow:0 5px 0 #C98A00;font-weight:900;font-size:30px;line-height:76px;color:#5a3a00;font-style:normal}
.dl-h{position:absolute;right:10px;bottom:10px;display:flex;gap:10px}
.dl-h button{position:relative;width:66px;height:66px;border-radius:20px;border:0;color:#fff;background:var(--c);box-shadow:0 5px 0 var(--o);font-size:38px;line-height:1;padding:0;overflow:hidden;touch-action:none}
.dl-h i{position:absolute;inset:0;background:rgba(10,30,18,.62);transform-origin:top;font-style:normal;pointer-events:none}.dl-h u{position:absolute;inset:0;font-weight:900;font-size:26px;line-height:66px;text-decoration:none;text-align:center;pointer-events:none}
.dl-h .ok{animation:dl-ok .45s}@keyframes dl-ok{40%{transform:scale(1.14)}}
.dl-f{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(10,30,18,.55);animation:dl-in .25s}
.dl-f>div{background:#fafdf6;border-radius:26px 26px 0 0;padding:16px 0 4px;display:flex;flex-direction:column;animation:dl-up .35s cubic-bezier(.2,1.3,.5,1)}
.dl-f svg{height:190px;aspect-ratio:300/296;margin:-96px auto 0;overflow:visible}.dl-f h2{margin:4px 16px 2px;text-align:center;font-size:26px;font-weight:900}.dl-f p{margin:0 20px 16px;text-align:center;font-weight:700;color:#1e5c33;font-size:15px}
@keyframes dl-in{from{opacity:0}}@keyframes dl-up{from{transform:translateY(60%)}}
@media(prefers-reduced-motion:reduce){.dl *{animation:none!important}}`;

const NS = "http://www.w3.org/2000/svg";
const nodo = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };
const lana = (h) => ({ id: h.id, W: h.W, w: h.w, bandas: h.bandas });
const cara = (h) => urlBo(lana(h), h.ropa, "feliz", "cara");
// Poses del campo: el rival de frente, la mía de espaldas (se le ve la capa).
const GIRO = { frente: 0, espalda: Math.PI };
function boCampo(h, vista, estado = "feliz") {
  const s = document.createElementNS(NS, "svg"), b = crearBo(s, { estado, quieto: true, color: lana(h), ropa: h.ropa });
  b.pose(GIRO[vista]); b.para();
  s.setAttribute("viewBox", "-20 -34 300 296"); s.setAttribute("width", 300); s.setAttribute("height", 296);
  const so = s.querySelector('[data-p="sombra"]'); if (so) so.remove();
  s.querySelectorAll("*").forEach(n => { if (n.style && n.style.display === "none") n.remove(); });
  return "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(s));
}

/* op: { nombre, heroe, buscaRival(): Promise<{id,nombre}>, sonido(k), alTerminar({gana,empate,rival,heroe}), alSalir() }
   Devuelve { destruye() }. */
export function montaDuelo(raiz, op = {}) {
  const son = (k) => { try { op.sonido && op.sonido(k); } catch { /* sin sonido se juega igual */ } };
  const quieto = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!document.getElementById("dl-css")) { const s = document.createElement("style"); s.id = "dl-css"; s.textContent = CSS; document.head.appendChild(s); }
  const caja = nodo('<div class="dl"></div>'); raiz.appendChild(caja);
  let vivo = true, limpia = () => {}, mio = heroe(op.heroe || HEROES[Math.floor(Math.random() * 6)].id).id;
  const pantalla = (n) => { limpia(); limpia = () => {}; caja.replaceChildren(n); return n; };

  // ── 1 · Elegir héroe ──
  function elige() {
    const e = pantalla(nodo('<div class="dl-e"><div class="dl-v"></div><div class="dl-n"></div><div class="dl-p"></div><div class="dl-g" role="group" aria-label="Elige tu héroe"></div><button class="dl-b">¡A duelo!</button></div>'));
    const [v, n, p, g, b] = e.children; let bo = null;
    const pon = () => {
      const h = heroe(mio), q = (k, t) => { const o = PODERES[h[k]]; return `<div><b>${o.icono}</b><span>${o.nombre}<small>${t}${o.provisional ? " (provisional)" : ""}</small></span></div>`; };
      e.style.setProperty("--c", h.ui[0]); e.style.setProperty("--o", h.ui[1]);
      v.style.backgroundImage = `url("${urlSuelo(h.id)}")`; n.textContent = h.nombre;
      p.innerHTML = q("ataque", "Ataque") + q("defensa", "Defensa");
      if (bo) bo.para();
      const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "-20 -34 300 296"); v.replaceChildren(s);
      bo = crearBo(s, { estado: "feliz", quieto, color: lana(h), ropa: h.ropa });
      [...g.children].forEach(x => x.setAttribute("aria-pressed", x.dataset.h === mio));
    };
    for (const h of HEROES) {
      const x = nodo(`<button data-h="${h.id}" aria-label="${h.nombre}" style="--c:${h.ui[0]}"><img alt="" src="${cara(h)}"></button>`);
      x.onclick = () => { mio = h.id; son("carta"); pon(); }; g.appendChild(x);
    }
    b.onclick = () => { son("rival"); empareja(); };
    pon(); limpia = () => bo && bo.para();
  }

  // ── 2 · Emparejar: rival y héroe al azar ──
  async function empareja() {
    const m = heroe(mio), otros = HEROES.filter(h => h.id !== mio), el = otros[Math.floor(Math.random() * otros.length)]; // nunca el mismo: las bolas serían iguales
    const mitad = (h, y) => `<div class="dl-m" style="${y};background-image:url(&quot;${urlSuelo(h.id)}&quot;)"><img alt="" src="${cara(h)}"><span></span></div>`;
    const e = pantalla(nodo(`<div class="dl-e">${mitad(el, "top:0")}${mitad(m, "bottom:0")}<div class="dl-x"><img alt="" src="${urlValla}"><i>VS</i></div></div>`));
    const [ar, ab] = e.children, im = ar.querySelector("img"), tx = ar.querySelector("span"), et = (o, a, b) => { o.textContent = a; const s = document.createElement("small"); s.textContent = b; o.appendChild(s); };
    et(ab.querySelector("span"), op.nombre || "Tú", m.nombre); tx.textContent = "Buscando rival en el rebaño…";
    let k = 0, sigue = true; limpia = () => { sigue = false; };
    const rul = setInterval(() => { if (!sigue) return clearInterval(rul); const h = HEROES[k++ % 6]; im.src = cara(h); ar.style.backgroundImage = `url("${urlSuelo(h.id)}")`; }, 130);
    const espera = (ms) => new Promise(r => setTimeout(r, ms));
    let rival = null;
    try { [rival] = await Promise.all([op.buscaRival ? op.buscaRival() : null, espera(1700)]); } catch { await espera(900); }
    clearInterval(rul); if (!sigue || !vivo) return;
    rival = rival || { id: null, nombre: "Bo entrenador" };
    im.src = cara(el); ar.style.backgroundImage = `url("${urlSuelo(el.id)}")`; et(tx, rival.nombre, el.nombre); son("carta");
    await espera(1500); if (sigue && vivo) campo(m, el, rival);
  }

  // ── 3 · El campo ──
  function campo(m, el, rival) {
    const e = pantalla(nodo(`<div style="position:absolute;inset:0"><canvas></canvas><div class="dl-h" style="--c:${m.ui[0]};--o:${m.ui[1]}">${["ataque", "defensa"].map(k => `<button data-k="${k}" aria-label="${PODERES[m[k]].nombre}">${PODERES[m[k]].icono}<i></i><u></u></button>`).join("")}</div></div>`));
    const cv = e.firstChild, ctx = cv.getContext("2d", { alpha: false }), W = ANCHO;
    const caj = caja.getBoundingClientRect(), k = caj.width / W, H = caj.height / k, D = Math.min(window.devicePixelRatio || 1, 2.5) * k;
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const arriba = 54, abajo = H - 90 / k, mitad = Math.round((arriba + abajo) / 2 + 6), L = Math.min(108, (abajo - arriba) * .2);
    const p = creaPartida({ yo: m.id, rival: el.id, arriba, mitad, abajo, nivel: op.nivel ?? .25 });
    const img = (u, w, h) => lienzo(u, w, h, D), bw = L * 1.36, bh = L * 1.342;
    const dib = {
      yo: img(boCampo(m, "espalda"), bw, bh), el: img(boCampo(el, "frente"), bw, bh), elMal: img(boCampo(el, "frente", "triste"), bw, bh),
      b: [img(urlBola(...el.bola), 26, 26), img(urlBola(...m.bola), 26, 26)], paja: img(urlPaja, 64, 44),
      cYo: img(cara(m), 44, 44), cEl: img(cara(el), 44, 44), valla: img(urlValla, W, 58),
    };
    // Fondo: los dos suelos, una vez
    const fondo = document.createElement("canvas"); fondo.width = cv.width; fondo.height = cv.height;
    const f = fondo.getContext("2d"); f.scale(D, D); f.fillStyle = "#0F4A2A"; f.fillRect(0, 0, W, H);
    const suelo = (h, y, al) => { const i = new Image(); i.onload = () => { const s = Math.max(1, al / 360); f.save(); f.beginPath(); f.rect(0, y, W, al); f.clip(); f.drawImage(i, (W - 360 * s) / 2, y, 360 * s, 360 * s); f.restore(); }; i.src = urlSuelo(h.id); };
    suelo(el, arriba, mitad - arriba); suelo(m, mitad, abajo - mitad);

    const pelusas = [], textos = []; let tiembla = 0, cuenta = 3.4, fin = 0, aviso = 0, raf = 0, ant = 0, resto = 0, pausa = false, oido = 4;
    const obj = { x: p.j[1].x, y: p.j[1].y }; let dedo = null;
    const pelusa = (x, y, c, n) => { for (let i = 0; i < n && pelusas.length < 70; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 90; pelusas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, r: 3 + Math.random() * 4, c }); } };

    // Dedo: arrastre relativo, así la mano nunca tapa a la oveja
    const pt = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
    cv.onpointerdown = (ev) => { if (dedo) return; const [x, y] = pt(ev); dedo = { id: ev.pointerId, x, y }; obj.x = p.j[1].x; obj.y = p.j[1].y; try { cv.setPointerCapture(ev.pointerId); } catch { /* da igual */ } };
    cv.onpointermove = (ev) => { if (!dedo || ev.pointerId !== dedo.id) return; const [x, y] = pt(ev);
      obj.x = Math.max(R.margen, Math.min(W - R.margen, obj.x + (x - dedo.x) * 1.25)); obj.y = Math.max(mitad + 58, Math.min(abajo - 34, obj.y + (y - dedo.y) * 1.25)); dedo.x = x; dedo.y = y; };
    cv.onpointerup = cv.onpointercancel = (ev) => { if (dedo && ev.pointerId === dedo.id) dedo = null; };
    const bot = [...e.querySelectorAll(".dl-h button")];
    const lanzaPoder = (c) => { if (cuenta <= 0 && usaPoder(p, 1, c)) son("cura"); };
    bot.forEach(b => { b.onpointerdown = (ev) => { ev.preventDefault(); lanzaPoder(b.dataset.k); }; b.onclick = () => lanzaPoder(b.dataset.k); });
    const tecla = (ev) => { const d = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -34], ArrowDown: [0, 34] }[ev.key]; if (d) { obj.x = Math.max(R.margen, Math.min(W - R.margen, obj.x + d[0])); obj.y = Math.max(mitad + 58, Math.min(abajo - 34, obj.y + d[1])); ev.preventDefault(); } if (ev.key === "1") lanzaPoder("ataque"); if (ev.key === "2") lanzaPoder("defensa"); };
    window.addEventListener("keydown", tecla);
    const oculta = () => { pausa = document.hidden; ant = 0; }; document.addEventListener("visibilitychange", oculta);

    const pon = (o, x, y, w, h) => { if (o.c) ctx.drawImage(o.c, x, y, w, h); };
    const letra = (t, x, y, px, c, borde, al = "center") => { ctx.font = `900 ${px}px Nunito, system-ui, sans-serif`; ctx.textAlign = al; ctx.textBaseline = "middle"; if (borde) { ctx.lineWidth = px * .28; ctx.lineJoin = "round"; ctx.strokeStyle = borde; ctx.strokeText(t, x, y); } ctx.fillStyle = c; ctx.fillText(t, x, y); };
    const pildora = (x, y, w, h, c) => { const r = h / 2; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + r, y + r, r, 1.571, 4.712); ctx.arc(x + w - r, y + r, r, 4.712, 1.571); ctx.fill(); };
    const barra = (x, y, w, v, nombre) => { letra(nombre, x + 2, y - 11, 13, "#fff", null, "left"); pildora(x, y, w, 15, "#0a2e1a"); const g = v / 100, c = g > .5 ? "#4dc97a" : g > .25 ? "#FFC928" : "#F05A4F"; if (v > 0) { pildora(x + 2, y + 2, Math.max(11, (w - 4) * g), 11, c); } letra(String(Math.ceil(v)), x + w - 8, y + 8, 11, "#fff", "rgba(10,46,26,.55)", "right"); };
    const oveja = (n, o) => {
      const j = p.j[n], b = quieto ? 0 : Math.abs(Math.sin(p.t * 7 + n)) * Math.min(1, .25 + Math.abs(j.vx) / 160) * 6, s = n ? -1 : 1;
      const re = Math.max(0, 1 - j.dispara / .16) * 4, g = Math.max(0, 1 - j.golpe / .28), sx = 1 + g * .16, sy = 1 - g * .16;
      ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(j.x, j.y + L * .43, L * .36 - b * .5, L * .1, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(j.x, j.y + L * .45 - b - s * re); ctx.rotate(Math.max(-.2, Math.min(.2, j.vx * .0011))); ctx.scale(sx, sy);
      if (g > .4 && Math.floor(j.golpe * 30) % 2) ctx.globalAlpha = .55;
      pon(o, -bw / 2, -bh * .955, bw, bh); ctx.restore();
    };
    const muro = (n) => { for (const u of p.muros) if (u.lado === n) { ctx.globalAlpha = u.t < 1.2 ? .45 + .55 * Math.abs(Math.sin(u.t * 9)) : 1; const c = 1 - (3 - u.v) * .1; pon(dib.paja, u.x - 32 * c, u.y - 22 * c, 64 * c, 44 * c); ctx.globalAlpha = 1; } };

    function pinta(h) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fondo, 0, 0);
      const te = !quieto && tiembla > 0 ? Math.sin(p.t * 90) * tiembla * 5 : 0; ctx.setTransform(D, 0, 0, D, te * D, 0);
      muro(0); oveja(0, p.j[0].vida < 30 ? dib.elMal : dib.el); pon(dib.valla, 0, mitad - 40, W, 58); muro(1); oveja(1, dib.yo);
      for (const b of p.bolas) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.g); const z = b.dano > R.dano ? 30 : 25; pon(dib.b[b.lado], -z / 2, -z / 2, z, z); ctx.restore(); }
      for (const q of pelusas) { q.t += h; q.x += q.vx * h; q.y += q.vy * h; ctx.globalAlpha = Math.max(0, 1 - q.t / .45); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; while (pelusas.length && pelusas[0].t > .45) pelusas.shift();
      for (const q of textos) { q.t += h; ctx.globalAlpha = Math.max(0, 1 - q.t / .8); letra(q.s, q.x, q.y - q.t * 34, 20, "#fff", q.c); } ctx.globalAlpha = 1; while (textos.length && textos[0].t > .8) textos.shift();
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.fillStyle = "#0F4A2A"; ctx.fillRect(0, 0, W, arriba); ctx.fillRect(0, abajo, W, H - abajo);
      pon(dib.cEl, 8, 5, 44, 44); barra(58, 29, 196, p.j[0].vida, String(rival.nombre).slice(0, 24));
      const s = Math.max(0, Math.ceil(R.limite - p.t)); letra(`${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`, W - 14, 29, 20, p.prisa ? "#FFC928" : "#fff", null, "right");
      const y = abajo + (H - abajo) / 2; pon(dib.cYo, 8, y - 22, 44, 44); barra(58, y + 2, 138, p.j[1].vida, op.nombre || "Tú");
      if (cuenta > 0) { const c = Math.ceil(cuenta - .4), z = quieto ? 1 : 1 + (cuenta - .4 - Math.floor(cuenta - .4)) * .35; letra(c > 0 ? String(c) : "¡Ya!", W / 2, mitad - 6, 84 * (c > 0 ? z : 1), "#fff", "#0F4A2A"); if (c > 0) letra("Desliza el dedo para moverte", W / 2, abajo - 24, 16, "#fff", "#0F4A2A"); if (c < oido) { oido = c; son(c > 0 ? "carta" : "rival"); } }
      if (aviso > 0) { aviso -= h; ctx.globalAlpha = Math.min(1, aviso); letra("¡Lana doble!", W / 2, mitad - 6, 44, "#FFC928", "#5a3a00"); ctx.globalAlpha = 1; }
    }
    const bots = {}; const botones = () => bot.forEach(b => {
      const c = b.dataset.k, q = PODERES[m[c]], v = p.j[1][c], s = Math.ceil(v); if (bots[c] === undefined) bots[c] = 1;
      b.children[0].style.transform = `scaleY(${v / q.espera})`; const t = s ? String(s) : ""; if (b.children[1].textContent !== t) { b.children[1].textContent = t; b.classList.toggle("ok", !s); }
    });
    const sucesos = () => { for (const v of p.ev) {
      const c = heroe(p.j[v.k === "golpe" ? 1 - v.n : v.lado ?? 0].h.id).bola[0];
      if (v.k === "golpe") { pelusa(v.x, v.y, c, 7); textos.push({ x: v.x, y: v.y - 22, s: "-" + v.q, t: 0, c: v.n ? "#B3261E" : "#1a6b3c" }); if (v.n) { tiembla = .25; if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* sin vibración */ } } son(v.n ? "golpe" : "acierto"); }
      if (v.k === "muro") pelusa(v.x, v.y, "#F5C84C", v.roto ? 12 : 4);
      if (v.k === "poder") { const j = p.j[v.n]; textos.push({ x: Math.max(80, Math.min(W - 80, j.x)), y: j.y - L * .55, s: PODERES[v.id].nombre, t: -.4, c: j.h.ui[1] }); }
      if (v.k === "prisa") { aviso = 1.8; son("rival"); }
    } p.ev.length = 0; };

    function bucle(t) {
      if (!vivo) return; raf = requestAnimationFrame(bucle);
      if (pausa) return; if (!ant) { ant = t; return; }
      const h = Math.min(.1, (t - ant) / 1000); ant = t; if (tiembla > 0) tiembla -= h;
      if (cuenta > 0) cuenta -= h;
      if (cuenta <= .4 && !p.fin) { resto += h; while (resto >= 1 / 60) { paso(p, 1 / 60, obj); resto -= 1 / 60; } sucesos(); botones(); }
      pinta(h);
      if (p.fin && (fin += h) > .7) { cancelAnimationFrame(raf); raf = 0; acaba(p.fin); }
    }
    raf = requestAnimationFrame(bucle); e._p = p;
    limpia = () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", tecla); document.removeEventListener("visibilitychange", oculta); };

    // ── 4 · Resultado ──
    function acaba({ gana, empate }) {
      son(gana ? "victoria" : "derrota");
      const t = gana ? "¡Has ganado!" : empate ? "¡Empate!" : "Esta vez no", s = gana ? `${m.nombre} se queda con el campo de ${rival.nombre}.` : empate ? "Los dos campos siguen en pie." : `${rival.nombre} ha defendido su campo. ¿Revancha?`;
      const q = nodo(`<div class="dl-f" style="--c:${m.ui[0]};--o:${m.ui[1]}"><div><svg viewBox="-20 -34 300 296"></svg><h2></h2><p></p><button class="dl-b">Otro duelo</button><button class="dl-b s">Cambiar de héroe</button></div></div>`);
      q.querySelector("h2").textContent = t; q.querySelector("p").textContent = s;
      const bo = crearBo(q.querySelector("svg"), { estado: gana ? "feliz" : empate ? "normal" : "triste", quieto, color: lana(m), ropa: m.ropa }), [b1, b2] = q.querySelectorAll("button");
      if (gana && !quieto && op.gesto) try { bo.gesto(op.gesto); } catch { /* sin baile */ }
      b1.onclick = () => { bo.para(); empareja(); }; b2.onclick = () => { bo.para(); elige(); };
      e.appendChild(q); if (op.alTerminar) op.alTerminar({ gana, empate, rival, heroe: m.id });
    }
  }
  elige();
  return { destruye() { vivo = false; limpia(); caja.remove(); }, caja, _campo: (a, b) => campo(heroe(a), heroe(b), { id: null, nombre: "Rival de prueba" }) };
}

