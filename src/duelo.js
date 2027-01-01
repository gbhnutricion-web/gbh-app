// Duelo de Ovejas en tiempo real (27-dic-2026): elegir héroe → emparejar → campo → resultado.
// Las reglas están en dueloLogica.js y los dibujos en dueloSuelos.js; aquí solo se pinta y se toca.
import { crearBo } from "./boBola.js";
import { urlIcono } from "./iconos3d.js";
import { urlBo, lienzo } from "./boImagen.js";
import { ANCHO, VIDA, HEROES, PIE, PODERES, R, GOMA, COPIA, BURBUJA, RAYO, CONO, DULCE, HIELO, NIEVE, RACHA, sumaRacha, creaPartida, heroe, paso, topeY } from "./dueloLogica.js";
import { urlBola, urlBrote, urlChicle, urlHielo, urlNieve, urlMagma, urlCampo } from "./dueloSuelos.js";
import { urlTitulo, urlVs } from "./dueloTitulos.js";

// El rayo que parte la pantalla del VS: de arriba a la izquierda a abajo a la derecha, en % de la pantalla.
const TAJO = [[0, 34], [30, 40.5], [24, 45], [54, 48], [46, 53], [78, 57.5], [71, 61], [100, 67]];
const pc = (l) => l.map(([x, y]) => `${x}% ${y}%`).join(",");
// Los emojis de un texto, dibujados (el duelo no pasa por React, así que lo hace aquí).
const EMOJI = /\p{Extended_Pictographic}\ufe0f?/gu;
const ponTexto = (el, txt) => {
  if (el.dataset.txt === txt) return;
  el.dataset.txt = txt; el.textContent = "";
  let i = 0;
  for (const m of txt.matchAll(EMOJI)) {
    const src = urlIcono(m[0]); if (!src) continue;
    el.append(txt.slice(i, m.index)); i = m.index + m[0].length;
    const im = new Image(); im.src = src; im.alt = ""; im.style.cssText = "width:1.25em;height:1.25em;vertical-align:-.25em;display:inline-block;margin:0";
    el.append(im);
  }
  el.append(txt.slice(i));
};
const iconos = {};
const imgIcono = (e) => { if (!iconos[e]) { iconos[e] = new Image(); iconos[e].src = urlIcono(e); } return iconos[e]; };
const CSS = `
.dl{position:relative;width:100%;height:100%;overflow:hidden;background:#0F4A2A;color:#0d2818;font-family:inherit;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.dl *{box-sizing:border-box}.dl canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.dl button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.dl-e{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;background:var(--f);overflow:hidden}
.dl-r{position:absolute;inset:0 0 auto;width:100%;aspect-ratio:9/16;min-height:82%;object-fit:cover;object-position:50% 0;animation:dl-re .45s cubic-bezier(.2,.9,.3,1)}
.dl-e:before{content:"";position:absolute;inset:auto 0 0;height:62%;background:linear-gradient(transparent,var(--f) 62%);z-index:1}.dl-e>*{z-index:2}.dl-e>.dl-r{z-index:0}
.dl-n{position:relative;display:block;width:min(82%,340px);height:auto;margin:0 auto 6px;animation:dl-ti .4s cubic-bezier(.2,1.6,.5,1)}
@keyframes dl-re{from{transform:scale(1.12);opacity:.2}}@keyframes dl-ti{from{transform:scale(1.5);opacity:0}}
.dl-p{position:relative;display:flex;gap:8px;padding:8px 16px 10px}.dl-p>button{flex:1;text-align:left;color:inherit;border:2px solid #dfe9dc;border-bottom-width:4px;border-radius:14px;padding:8px 10px;font-size:13px;font-weight:800;line-height:1.25;display:flex;gap:8px;align-items:center;background:#fff}
.dl-p img{width:46px;height:46px;border-radius:12px;flex:none;margin:-2px 0 -2px -3px}.dl-p small{display:block;font-size:11px;font-weight:700;color:#5b6f61}
.dl-g{position:relative;display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:2px 12px 12px}
.dl-g button{padding:0;border:2px solid #dfe9dc;border-bottom-width:4px;border-radius:14px;background:#fff;aspect-ratio:1;overflow:hidden}
.dl-g img{width:100%;height:100%;display:block}.dl-g button[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 18%,#fff)}
.dl-b{position:relative;margin:0 16px 18px;padding:15px;border:0;border-radius:16px;color:#fff;font-weight:900;font-size:18px;background:var(--c);box-shadow:0 5px 0 var(--o);flex:none}
.dl-b small{display:block;margin-top:1px;font-size:12.5px;font-weight:800;opacity:.92}.dl-b small:empty{display:none}.dl-b:disabled{filter:saturate(.35);opacity:.8;cursor:default}.dl-f p.pt{color:#0d2818;font-size:19px;font-weight:900;margin-top:-8px}
.dl-b:active,.dl-h button:active{transform:translateY(4px);box-shadow:none}.dl-b.s{background:#fff;color:#1e5c33;box-shadow:0 0 0 2px #dfe9dc,0 5px 0 2px #dfe9dc}
.dl-m{position:absolute;inset:0;overflow:hidden;background:#140a24}.dl-m>img:first-child{position:absolute;display:block;max-width:none}
.dl-m>div{position:absolute;display:flex;flex-direction:column;align-items:center;gap:2px}.dl-m>div img{width:min(56vw,250px);display:block}.dl-m span{background:#fff;border-radius:99px;padding:5px 14px;font-weight:900;font-size:15px;max-width:100%;text-align:center}
.dl-m.a{clip-path:polygon(0 0,100% 0,${pc([...TAJO].reverse())})}.dl-m.b{clip-path:polygon(${pc(TAJO)},100% 100%,0 100%);animation:dl-ba .4s cubic-bezier(.2,.9,.3,1)}
.dl-m.a>div{right:10px;top:10px}.dl-m.b>div{left:10px;bottom:16px}.dl-m.a.busca>img:first-child{filter:brightness(.22) saturate(.4)}.dl-m.a.busca>div img{visibility:hidden}
.dl-m.a.ya{animation:dl-ar .3s cubic-bezier(.2,.9,.3,1)}@keyframes dl-ar{from{transform:translate(70%,-45%)}}@keyframes dl-ba{from{transform:translate(-70%,45%)}}
.dl-z{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 0 7px #FFE27A)}.dl-z.ya{animation:dl-za .7s steps(1)}@keyframes dl-za{0%{opacity:0}18%{opacity:1}30%{opacity:.15}42%{opacity:1}58%{opacity:.4}70%{opacity:1}}
.dl-l{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}.dl-l.ya{animation:dl-lu .5s .12s ease-out}@keyframes dl-lu{0%{opacity:.95}}
.dl-w{position:absolute;left:50%;top:50%;width:min(44%,190px);transform:translate(-50%,-50%);visibility:hidden;pointer-events:none}.dl-w.ya{visibility:visible;animation:dl-wi .42s .16s cubic-bezier(.2,1.5,.5,1) backwards,dl-wo .9s .7s ease-in-out infinite alternate}
@keyframes dl-wi{from{transform:translate(-50%,-50%) scale(4) rotate(-20deg);opacity:0}}@keyframes dl-wo{to{transform:translate(-50%,-50%) scale(1.07)}}
.dl-h{position:absolute;right:10px;bottom:8px;width:74px;height:74px;border-radius:50%;overflow:hidden;background:var(--o);box-shadow:0 0 0 3px #fff,0 4px 0 3px rgba(0,0,0,.25);pointer-events:none;font-size:46px;line-height:74px;text-align:center}
.dl-h img{position:absolute;inset:0;width:100%;height:100%}.dl-h .va{filter:blur(2.5px) grayscale(.55) brightness(.6);transform:scale(1.08)}.dl-h .ll{clip-path:inset(100% 0 0 0)}
.dl-h.hel:after{content:"";position:absolute;inset:0;background:url("${urlIcono("❄️")}") center/58% no-repeat rgba(143,214,250,.8)}
.dl-h.ok{animation:dl-ok .45s}@keyframes dl-ok{40%{transform:scale(1.14)}}
.dl-f{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(10,30,18,.55);animation:dl-in .25s}
.dl-f>div{background:#fafdf6;border-radius:26px 26px 0 0;padding:16px 0 4px;display:flex;flex-direction:column;animation:dl-up .35s cubic-bezier(.2,1.3,.5,1)}
.dl-f svg{height:190px;aspect-ratio:300/296;margin:-96px auto 0;overflow:visible}.dl-f h2{margin:4px 16px 2px;text-align:center;font-size:26px;font-weight:900}.dl-f p{margin:0 20px 16px;text-align:center;font-weight:700;color:#1e5c33;font-size:15px}
@keyframes dl-in{from{opacity:0}}@keyframes dl-up{from{transform:translateY(60%)}}
.dl-x{position:absolute;inset:0;z-index:9!important;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(transparent 38%,rgba(6,18,12,.72) 58%);animation:dl-in .2s}
.dl-x>div{position:relative;margin:0 14px 18px;background:#fff;border-radius:24px;padding:18px 16px 16px;animation:dl-po .32s cubic-bezier(.2,1.5,.5,1);transform-origin:50% 0}
.dl-x>div:before{content:"";position:absolute;left:50%;top:-19px;margin-left:-16px;border:16px solid transparent;border-top-width:0;border-bottom:20px solid #fff}
.dl-x header{display:flex;gap:12px;align-items:center;padding-right:40px}.dl-x header img{width:76px;height:76px;border-radius:18px;flex:none}.dl-x h3{margin:0;font-size:21px;font-weight:900;line-height:1.15}.dl-x small{display:block;margin-top:3px;font-size:13px;font-weight:800;color:#5b6f61}
.dl-x p{margin:14px 2px 16px;font-size:16.5px;line-height:1.45;font-weight:600}.dl-x .dl-b{width:100%;margin:0 0 5px}
.dl-x .c{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;border-radius:50%;background:#eef4ec;color:#1e5c33;font-size:20px;font-weight:900;line-height:1;padding:0}
@keyframes dl-po{from{transform:scale(.7);opacity:0}}
@media(prefers-reduced-motion:reduce){.dl *{animation:none!important}}`;

const NS = "http://www.w3.org/2000/svg";
const nodo = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };
const lana = (h) => ({ id: h.id, W: h.W, w: h.w, bandas: h.bandas });
// Fondo de cada héroe en su pantalla y dónde tiene la cara en su retrato 3D (fracción de ancho y alto).
const FICHA = { brocoli: ["#0E3A1C", .5, .34], cometa: ["#15103F", .48, .4], marea: ["#06475A", .48, .41], azucar: ["#5E1238", .46, .39], brasa: ["#241012", .53, .37], tempano: ["#123A63", .52, .42] };
const cara = (h) => urlBo(lana(h), h.ropa, "feliz", "cara");
// Bo girado hacia donde mira (0 = de frente, π = de espaldas, se le ve la capa).
const VISTAS = 16;
function boCampo(h, giro, estado = "feliz", espiral = null) {
  const s = document.createElementNS(NS, "svg"), b = crearBo(s, { estado, quieto: true, color: lana(h), ropa: h.ropa });
  b.pose(giro); b.para();
  if (espiral != null) ["l", "d"].forEach((l, i) => { const q = (k) => s.querySelector(`[data-p="${k}${l}"]`); q("iris").style.display = "none"; q("esp").style.display = "inline"; q("esp").setAttribute("transform", `translate(${i ? 156 : 104} 126) rotate(${(i ? 1 : -1) * espiral})`); });
  s.setAttribute("viewBox", "-20 -34 300 296"); s.setAttribute("width", 300); s.setAttribute("height", 296);
  const so = s.querySelector('[data-p="sombra"]'); if (so) so.remove();
  s.querySelectorAll("*").forEach(n => { if (n.style && n.style.display === "none") n.remove(); });
  return "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(s));
}

/* op: { nombre, heroe, buscaRival(): Promise<{id,nombre}>, sonido(k),
     traduce(s)            textos en el idioma de la app (por defecto, tal cual)
     coma                  decimales con coma
     estado(): {texto,puede}   línea pequeña de los botones de jugar; paga(): bool cobra la partida
     alMarcar(pts)         marcador vivo: lo ganado en la racha más el duelo en curso
     alDuelo({gana,empate,rival,heroe,puntos,victorias}) → línea extra del resultado, al acabar cada duelo
     alCerrar(puntos)      la partida ha terminado: se registra UNA vez, con todo lo de la racha }
   Devuelve { atras(), refresca(), avisa(), destruye() }. */
// Puntos de la partida: mandan los golpes; ganar vale más cuanta más vida te queda.
export const puntosDuelo = (p, gana, empate) => gana ? Math.round(240 + 2 * Math.max(0, p.j[1].vida)) : empate ? 150 : Math.min(150, Math.round((100 - Math.max(0, p.j[0].vida)) * 1.5));
export function montaDuelo(raiz, op = {}) {
  const son = (k) => { try { op.sonido && op.sonido(k); } catch { /* sin sonido se juega igual */ } };
  const quieto = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!document.getElementById("dl-css")) { const s = document.createElement("style"); s.id = "dl-css"; s.textContent = CSS; document.head.appendChild(s); }
  const caja = nodo('<div class="dl"></div>'); raiz.appendChild(caja);
  const memo = new Map(), t = (s) => { if (!op.traduce) return s; let r = memo.get(s); if (r == null) { try { r = op.traduce(s) || s; } catch { r = s; } if (memo.size > 600) memo.clear(); memo.set(s, r); } return r; };
  const coma = (s) => op.coma ? s.replace(/(\d)\.(\d)/g, "$1,$2") : s;
  const jugar = (txt) => `<button class="dl-b" data-juega>${t(txt)}<small></small></button>`;
  const FIN = () => `${jugar("Otro duelo")}<button class="dl-b s">${t("Cambiar de héroe")}</button>`;
  const refresca = () => { const q = op.estado ? op.estado() : { texto: "", puede: true }; caja.querySelectorAll("[data-juega]").forEach(b => { b.disabled = !q.puede; ponTexto(b.lastElementChild, q.texto || ""); }); };
  let ultimo = null, vivo = true, limpia = () => {}, mio = heroe(op.heroe || HEROES[Math.floor(Math.random() * 6)].id).id;
  const pantalla = (n) => { if (cierra) cierra(); limpia(); limpia = () => {}; caja.replaceChildren(n); return n; };

  // racha: { n: victorias, total: puntos ganados, vida: con la que sale en el siguiente }. null = no hay partida por cerrar
  let racha = null;
  const cobra = () => { if (!racha) return; const v = racha.total; racha = null; if (op.alCerrar) op.alCerrar(v); refresca(); };
  const oculta = () => { if (document.hidden && racha && racha.espera) racha.espera(); };   // si se va con la racha en el aire, se guarda
  document.addEventListener("visibilitychange", oculta);

  const arte = op.arte || ((id) => `/duelo/${id}.webp`);   // retratos 3D del vídeo, 630×1120
  // El rótulo del héroe en el idioma de la app: en español va dentro; los demás, en public/duelo/titulos (scripts/duelo/titulos_idiomas.py).
  const ponTitulo = (img, h) => { img.onerror = () => { img.onerror = null; img.src = urlTitulo(h.id); }; img.src = op.idioma && op.idioma !== "es" && op.idioma !== "mx" ? `/duelo/titulos/${op.idioma}/${h.id}.svg` : urlTitulo(h.id); img.alt = op.traduce ? op.traduce(h.nombre) : h.nombre; };
  const icono = op.icono || ((k) => `/duelo/poder-${k}.webp`);   // 160×160
  // El héroe cuenta su poder: bocadillo que sale de su retrato. Se cierra con la X, el botón, tocando fuera, Escape o atrás().
  let cierra = null, pendiente = null;
  function ventana(dentro, nombre, e, vuelve) {
    if (cierra) cierra();
    const v = nodo(`<div class="dl-x" role="dialog" aria-modal="true"><div>${dentro}<button class="c" aria-label="${t("Cerrar")}">✕</button></div></div>`); v.setAttribute("aria-label", nombre);
    const tecla = (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); cierra(); } else if (ev.key === "Tab") { ev.preventDefault(); const b = [...v.querySelectorAll("button")]; b[document.activeElement === b[0] ? 1 : 0].focus(); } };
    cierra = () => { cierra = null; document.removeEventListener("keydown", tecla, true); v.remove(); if (vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true }); };
    v.onclick = (ev) => { if (ev.target === v || ev.target.closest("button")) cierra(); };
    document.addEventListener("keydown", tecla, true); e.appendChild(v); son("carta"); v.querySelector(".dl-b").focus({ preventScroll: true });
  }
  function cuenta(k, e, vuelve) {
    const id = heroe(mio)[k], o = PODERES[id];
    ventana(`<header><img alt="" src="${icono(id)}"><div><h3>${t(o.nombre)}</h3><small>${o.pasivo ? t("Pasivo · actúa solo") : coma(t(`Habilidad · cada ${o.espera} segundos`))}</small></div></header><p>«${t(o.dice || "")}»</p><button class="dl-b">${t("Entendido")}</button>`, t(o.nombre), e, vuelve);
  }
  // Aviso de la casa (te han retado…): solo encima del selector; si llega en otro momento, espera a que se vuelva a él
  const avisa = (a) => { pendiente = a; const e = caja.querySelector(".dl-e[data-elige]"); if (e && !cierra) saca(e); };
  const saca = (e) => { const a = pendiente; if (!a) return; pendiente = null; const o = document.createElement("i"), x = (s) => { o.textContent = s; return o.innerHTML; };
    ventana(`<header style="padding-left:2px"><div><h3>${x(a.titulo)}</h3></div></header><p>${a.lineas.map(x).join("<br>")}</p><button class="dl-b">${x(a.boton)}</button>`, a.titulo, e); if (a.visto) a.visto(); };
  // ── 1 · Elegir héroe ──
  function elige() {
    const e = pantalla(nodo(`<div class="dl-e" data-elige><img class="dl-r" alt=""><img class="dl-n"><div class="dl-p"></div><div class="dl-g" role="group" aria-label="${t("Elige tu héroe")}"></div>${jugar("¡A duelo!")}</div>`));
    const [, , p, g, b] = e.children;
    const pon = () => {
      const h = heroe(mio), q = (k, tipo) => { const o = PODERES[h[k]]; return `<button data-k="${k}" aria-label="${t(o.nombre)} · ${t("Qué hace")}"><img alt="" src="${icono(h[k])}"><span>${t(o.nombre)}<small>${t(tipo)} ⓘ</small></span></button>`; };
      e.style.setProperty("--c", h.ui[0]); e.style.setProperty("--o", h.ui[1]); e.style.setProperty("--f", FICHA[h.id][0]);
      // nodos nuevos para que la entrada se repita con cada héroe
      const r = nodo('<img class="dl-r" alt="">'), n = nodo('<img class="dl-n" width="720" height="316">'); r.src = arte(h.id); ponTitulo(n, h);
      e.children[0].replaceWith(r); e.children[1].replaceWith(n);
      p.innerHTML = ["ataque", "defensa"].map(k => q(k, PODERES[h[k]].pasivo ? "Pasivo" : "Habilidad")).join("");
      p.querySelectorAll("button").forEach(x => { x.onclick = () => cuenta(x.dataset.k, e, x); });
      [...g.children].forEach(x => x.setAttribute("aria-pressed", x.dataset.h === mio));
    };
    for (const h of HEROES) {
      const x = nodo(`<button data-h="${h.id}" aria-label="${t(h.nombre)}" style="--c:${h.ui[0]}"><img alt="" src="${cara(h)}"></button>`);
      x.onclick = () => { mio = h.id; son("carta"); pon(); }; g.appendChild(x);
      new Image().src = arte(h.id);
    }
    b.onclick = () => juega();
    pon(); refresca(); saca(e);
  }

  // ── 2 · Emparejar: rival y héroe al azar, y pantalla de VS partida por un rayo ──
  const juega = () => { if (op.paga && !op.paga()) return; racha = { n: 0, total: 0, vida: VIDA }; son("rival"); empareja(); };
  async function empareja() {
    const m = heroe(mio), otros = HEROES.filter(h => h.id !== mio), el = otros[Math.floor(Math.random() * otros.length)]; // nunca el mismo: las bolas serían iguales
    const e = pantalla(nodo(`<div class="dl-e" style="--f:#140a24"><div class="dl-m a busca"><img alt=""><div><img alt=""><span></span></div></div><div class="dl-m b"><img alt=""><div><span></span><img alt=""></div></div>
      <svg class="dl-z" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon fill="#FFD23E" points="${[...TAJO.map(([x, y]) => [x, y - 1.1]), ...[...TAJO].reverse().map(([x, y]) => [x, y + 1.1])].join(" ")}"/><polygon fill="#fff" points="${[...TAJO.map(([x, y]) => [x, y - .45]), ...[...TAJO].reverse().map(([x, y]) => [x, y + .45])].join(" ")}"/></svg>
      <div class="dl-l"></div><img class="dl-w" alt="VS" src="${urlVs}"></div>`));
    const [ar, ab, z, luz, vs] = e.children, { width: W, height: H } = caja.getBoundingClientRect();
    // Encaja el retrato con la cara en (x, y) de la pantalla sin dejar huecos en su mitad
    const encaja = (lado, h, x, y) => { const i = lado.firstChild, [, cx, cy] = FICHA[h.id], w = Math.max(W * 1.3, H * .74), a = w * 16 / 9, abajo = lado === ab;
      i.src = arte(h.id); i.style.width = w + "px"; i.style.left = Math.min(0, Math.max(W - w, x * W - cx * w)) + "px"; i.style.top = Math.max(H * (abajo ? 1 : .67) - a, Math.min(abajo ? H * .33 : 0, y * H - cy * a)) + "px"; };
    const cartel = (lado, nombre, h) => { lado.querySelector("span").textContent = nombre; const t = lado.lastChild.querySelector("img"); if (h) { ponTitulo(t, h); } };
    encaja(ab, m, .4, .67); cartel(ab, op.nombre || t("Tú"), m); cartel(ar, t("Buscando rival en el rebaño…"));
    let k = 0, sigue = true; limpia = () => { sigue = false; };
    const gira = () => { const h = otros[k++ % otros.length]; encaja(ar, h, .6, .27); }; gira();
    const rul = setInterval(() => sigue ? gira() : clearInterval(rul), 150);
    const espera = (ms) => new Promise(r => setTimeout(r, ms));
    let rival = null;
    try { [rival] = await Promise.all([op.buscaRival ? op.buscaRival() : null, espera(1500)]); } catch { await espera(900); }
    clearInterval(rul); if (!sigue || !vivo) return;
    rival = rival || { id: null, nombre: t("Bo entrenador") };
    encaja(ar, el, .6, .27); cartel(ar, rival.nombre, el); ar.classList.remove("busca");
    [ar, z, luz, vs].forEach(x => x.classList.add("ya")); son("rival");
    await espera(2000); if (sigue && vivo) campo(m, el, rival);
  }

  // ── 3 · El campo ──
  function campo(m, el, rival) {
    const e = pantalla(nodo(`<div style="position:absolute;inset:0"><canvas></canvas><div class="dl-h" role="img" aria-label="${t(PODERES[m.ataque].nombre)}" style="--c:${m.ui[0]};--o:${m.ui[1]}"><img class="va" alt="" src="${icono(m.ataque)}"><img class="ll" alt="" src="${icono(m.ataque)}"></div></div>`));
    const cv = e.firstChild, ctx = cv.getContext("2d", { alpha: false }), W = ANCHO;
    const caj = caja.getBoundingClientRect(), k = caj.width / W, H = caj.height / k, D = Math.min(window.devicePixelRatio || 1, 2.5) * k;
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const arriba = 54, abajo = H - 90 / k, mitad = Math.round((arriba + abajo) / 2 + 6), L = Math.min(72, (abajo - arriba) * .13);
    const p = creaPartida({ yo: m.id, rival: el.id, arriba, mitad, abajo, nivel: op.nivel ?? .25, vida: racha ? racha.vida : VIDA }); ultimo = p;
    const img = (u, w, h) => lienzo(u, w, h, D), bw = L * 1.36, bh = L * 1.342;
    const dib = {
      b: [img(urlBola(...el.bola), 26, 26), img(urlBola(...m.bola), 26, 26)],
      cYo: img(cara(m), 44, 44), cEl: img(cara(el), 44, 44), brote: img(urlBrote, 44, 48), nieve: img(urlNieve, 66, 73), hielo: img(urlHielo, L * 1.2, L * 1.24), magma: img(urlMagma, 30, 30), chicle: img(urlChicle, 120, 92),
    };
    // Cada oveja en 16 giros; se pintan de una en una durante el VS y la cuenta para no dar tirones
    const giros = [{}, {}], vista = (n, i, mal) => { const k = i + (mal ? "t" : ""), g = giros[n]; return g[k] || (g[k] = img(boCampo(n ? m : el, i * 2 * Math.PI / VISTAS, mal ? "triste" : "feliz"), bw, bh)); };
    const cola = []; for (const mal of [0, 1]) for (const i of [0, 1, 15, 2, 14, 3, 13, 4, 12, 5, 11, 6, 10, 7, 9, 8]) { if (!mal) cola.push([1, (i + 8) % VISTAS, 0]); cola.push([0, i, mal]); }
    for (let i = 0; i < 6; i++) cola.push([0, i], [1, i]);
    vista(1, 8); vista(0, 0); const pinceles = setInterval(() => { const v = cola.shift(); if (v) (v.length > 2 ? vista : mareada)(...v); else clearInterval(pinceles); }, 24);
    // Fondo: un campo neutral al azar, el mismo para las dos, pintado una vez
    const fondo = document.createElement("canvas"); fondo.width = cv.width; fondo.height = cv.height;
    const f = fondo.getContext("2d"); f.scale(D, D); f.fillStyle = "#0F4A2A"; f.fillRect(0, 0, W, H);
    const suelo = new Image(); suelo.onload = () => { const s = Math.max(W / 360, (abajo - arriba) / 640); f.save(); f.beginPath(); f.rect(0, arriba, W, abajo - arriba); f.clip(); f.drawImage(suelo, (W - 360 * s) / 2, arriba, 360 * s, 640 * s); f.restore(); };
    suelo.src = urlCampo(op.campo ?? Math.random() * 99 | 0);

    const pelusas = [], textos = []; let tiembla = 0, cuenta = 1.5, fin = 0, aviso = 0, raf = 0, ant = 0, resto = 0, pausa = false, oido = 3;
    const obj = { x: p.j[1].x, y: p.j[1].y }, [alto, bajo] = topeY(p); let dedo = null;
    const pelusa = (x, y, c, n) => { for (let i = 0; i < n && pelusas.length < 70; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 90; pelusas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, r: 3 + Math.random() * 4, c }); } };

    // Dedo: arrastre relativo, así la mano nunca tapa a la oveja
    const pt = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
    cv.onpointerdown = (ev) => { if (dedo) return; const [x, y] = pt(ev); dedo = { id: ev.pointerId, x, y }; obj.x = p.j[1].x; obj.y = p.j[1].y; try { cv.setPointerCapture(ev.pointerId); } catch { /* da igual */ } };
    cv.onpointermove = (ev) => { if (!dedo || ev.pointerId !== dedo.id) return; const [x, y] = pt(ev);
      obj.x = Math.max(R.margen, Math.min(W - R.margen, obj.x + (x - dedo.x) * 1.25)); obj.y = Math.max(alto, Math.min(bajo, obj.y + (y - dedo.y) * 1.25)); dedo.x = x; dedo.y = y; };
    cv.onpointerup = cv.onpointercancel = (ev) => { if (dedo && ev.pointerId === dedo.id) dedo = null; };
    const circulo = e.querySelector(".dl-h"), nitida = circulo.lastElementChild;
    const tecla = (ev) => { const d = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -34], ArrowDown: [0, 34] }[ev.key]; if (d) { obj.x = Math.max(R.margen, Math.min(W - R.margen, obj.x + d[0])); obj.y = Math.max(alto, Math.min(bajo, obj.y + d[1])); ev.preventDefault(); } };
    window.addEventListener("keydown", tecla);
    const oculta = () => { pausa = document.hidden; ant = 0; }; document.addEventListener("visibilitychange", oculta);

    const pon = (o, x, y, w, h) => { if (o.c) ctx.drawImage(o.c, x, y, w, h); };
    const letra = (t, x, y, px, c, borde, al = "center") => { ctx.font = `900 ${px}px Nunito, system-ui, sans-serif`; ctx.textAlign = al; ctx.textBaseline = "middle"; if (al === "center") { const a = ctx.measureText(t).width; if (a > W - 24) ctx.font = `900 ${px *= (W - 24) / a}px Nunito, system-ui, sans-serif`; } if (borde) { ctx.lineWidth = px * .28; ctx.lineJoin = "round"; ctx.strokeStyle = borde; ctx.strokeText(t, x, y); } ctx.fillStyle = c; ctx.fillText(t, x, y); };
    const pildora = (x, y, w, h, c) => { const r = h / 2; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + r, y + r, r, 1.571, 4.712); ctx.arc(x + w - r, y + r, r, 4.712, 1.571); ctx.fill(); };
    const barra = (x, y, w, j, nombre) => { const v = j.vida, dulce = j.h.defensa === "pegote";
      if (dulce) { // glucosa: fina y rosa, sobre la vida; late en blanco cuando el siguiente caramelo ya empacha
        const q = j.glucosa / 100, ojo = j.aturdido > 0 || j.glucosa + GOMA.grande.sube >= 100; pildora(x, y - 9, w, 8, ojo && Math.sin(p.t * 14) > 0 ? "#fff" : "#4A1230"); if (q > .02) pildora(x + 1.5, y - 7.5, Math.max(5, (w - 3) * q), 5, "#FF5FA8"); }
      letra(nombre, x + 2, y - (dulce ? 17 : 11), 13, "#fff", null, "left"); pildora(x, y, w, 23, "#0a2e1a"); const g = v / 100, c = g > .5 ? "#4dc97a" : g > .25 ? "#FFC928" : "#F05A4F"; if (v > 0) { pildora(x + 2.5, y + 2.5, Math.max(18, (w - 5) * g), 18, c); } letra(String(Math.ceil(v)), x + w - 10, y + 12.5, 16, "#fff", "rgba(10,46,26,.55)", "right"); };
    // Escarcha del suelo: se queda todo el duelo. Se guarda pintada en dos lienzos (hielo y brillos) y solo se añade lo nuevo;
    // se repinta entera cuando el chicle borra algo, que es cuando la lista cambia por otra
    const capa = () => { const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const x = c.getContext("2d"); x.setTransform(D, 0, 0, D, 0, 0); x.lineCap = "round"; return x; };
    let hie = null, bri = null, hlista = null, hn = 0;
    const escarcha = () => { const l = p.hielos; if (!l.length) return; if (!hie) { hie = capa(); bri = capa(); bri.setLineDash([3, 15]); }
      if (l !== hlista) { hlista = l; hn = 0; for (const x of [hie, bri]) x.clearRect(0, 0, W, H); }
      if (hn < l.length) { const tira = (x, w, c, dy, modo) => { x.globalCompositeOperation = modo; x.beginPath(); for (let i = hn; i < l.length; i++) { const q = l[i]; x.moveTo(q.ax, q.ay + dy); x.lineTo(q.x, q.y + dy); } x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
        tira(hie, 28, "#D8F1FE", 0, "source-over"); tira(hie, 34, "#7CC4EC", 2, "destination-over"); tira(bri, 9, "#fff", -3, "source-over"); hn = l.length; }
      ctx.drawImage(hie.canvas, 0, 0, W, H); ctx.drawImage(bri.canvas, 0, 0, W, H); };
    // Muñecos: se balancean al andar y se derriten desde abajo, hundiéndose poco a poco en su propio charco
    const nieve = (m) => { {
      const c = Math.max(.05, 1 - m.sale / NIEVE.sale), b = quieto ? 0 : m.vx / NIEVE.vel * .2 + Math.sin(p.t * 14) * .04, w = 1 - (m.nivel - 1 + m.t / NIEVE.cada) / HIELO.max;
      m.q = m.q == null ? w : m.q + (w - m.q) * .15; const q = m.q, r = (14 + q * 14) * c, hondo = q * 40, y = m.y + 2;
      const o = (rx, ry, f, l) => { ctx.beginPath(); ctx.ellipse(m.x, y, rx, ry, 0, 0, 7); ctx.fillStyle = f; ctx.fill(); if (l) { ctx.lineWidth = 2.5; ctx.strokeStyle = l; ctx.stroke(); } };
      o(r, r * .3, m.fija ? "#fff" : "#8FD6FA", "#24567D"); if (q > .06) o(16 * c, 5 * c, "#fff");
      ctx.save(); ctx.beginPath(); ctx.rect(m.x - 60, y - 100, 120, 100); ctx.ellipse(m.x, y, 17, 5, 0, 0, 3.1416); ctx.clip();
      ctx.translate(m.x, y + hondo); ctx.rotate(b); pon(dib.nieve, -26 * c, -53 * c, 53 * c, 58 * c); ctx.restore(); } };
    // Oveja mareada: siempre de cara, con los ojos en espiral dando vueltas
    const mareada = (n, i) => { const g = giros[n], k = "m" + i; return g[k] || (g[k] = img(boCampo(n ? m : el, 0, "mareado", i * 60), bw, bh)); };
    // Escarcha: la oveja se va azulando y el hielo le sube desde las pezuñas, un cuarto por nivel
    const tinta = document.createElement("canvas"), tx2 = tinta.getContext("2d");
    const helada = (o, q) => { if (!o.c || q < .02) return o; const w = o.c.width, h = o.c.height; if (tinta.width !== w || tinta.height !== h) { tinta.width = w; tinta.height = h; }
      tx2.globalCompositeOperation = "source-over"; tx2.clearRect(0, 0, w, h); tx2.drawImage(o.c, 0, 0); tx2.globalCompositeOperation = "source-atop";
      tx2.fillStyle = `rgba(70,170,240,${.34 * q})`; tx2.fillRect(0, 0, w, h);
      const y = h * (.97 - .85 * q), g = tx2.createLinearGradient(0, y - h * .14, 0, h); g.addColorStop(0, "rgba(90,185,245,0)"); g.addColorStop(.3, "rgba(105,195,248,.5)"); g.addColorStop(1, "rgba(200,238,255,.66)"); tx2.fillStyle = g; tx2.fillRect(0, 0, w, h);
      return { c: tinta }; };
    const oveja = (n, j = p.j[n]) => {
      const b = quieto ? 0 : Math.abs(Math.sin(p.t * 7 + n)) * Math.min(1, .25 + Math.abs(j.vx) / 160) * 6, sm = Math.sin(j.mira), cm = Math.cos(j.mira);
      let o = vista(n, ((Math.round(j.mira / (2 * Math.PI) * VISTAS) % VISTAS) + VISTAS) % VISTAS, !n && j.vida < 30); if (o.c) j.ult = o; else o = j.ult || o;
      const ido = !j.copia && (j.aturdido > 0 || j.helado > 0); if (ido) { const q = mareada(n, quieto ? 0 : Math.floor(p.t * 9) % 6); if (q.c) o = q; }
      const fr = j.helado > 0 ? .4 : j.frio / HIELO.max * (j.friot < 1.2 && !quieto ? .72 + .28 * Math.sin(p.t * 14) : 1); j.fq = (j.fq || 0) + (fr - (j.fq || 0)) * .16; o = helada(o, j.fq);
      const re = Math.max(0, 1 - j.dispara / .16) * 4, g = Math.max(0, 1 - j.golpe / .28), sx = 1 + g * .16, sy = 1 - g * .16;
      ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(j.x, j.y + L * .43, L * .36 - b * .5, L * .1, 0, 0, 7); ctx.fill();
      if (n && !j.copia) { ctx.lineWidth = 6; ctx.strokeStyle = "rgba(10,46,26,.45)"; ctx.beginPath(); ctx.ellipse(j.x, j.y + L * .43, L * .44, L * .15, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); } // aro: esta es la mía
      // Bolas de magma: giran alrededor, unas por detrás y otras por delante
      const magma = (de) => { for (let i = 0; i < j.magma; i++) { const a = (quieto ? .5 : p.t * 2.6) + i * 2 * Math.PI / j.magma, s = Math.sin(a); if (s > 0 === de) { const r = 18 + s * 3; pon(dib.magma, j.x + Math.cos(a) * L * .62 - r / 2, j.y + L * .06 + s * L * .24 - r / 2, r, r); } } };
      magma(false);
      if (j.inmune > 0) { ctx.lineWidth = 5; ctx.lineCap = "round"; for (const [w, c] of [[8, "#fff"], [4, "#F08A1E"]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(j.x, j.y + L * .4, L * .5, L * .17, 0, -1.571, -1.571 + 6.283 * j.inmune / HIELO.inmune); ctx.stroke(); } } // calor: lo que le queda de inmunidad
      // Flecha en el suelo: hacia dónde mira y dispara
      if (!ido) { ctx.save(); ctx.translate(j.x + sm * L * .68, j.y + L * .04 + cm * L * .7); ctx.rotate(-j.mira); ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(0, 7); ctx.lineTo(8, -4); ctx.lineTo(0, 0); ctx.closePath(); ctx.lineJoin = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.fillStyle = j.h.ui[1]; ctx.fill(); ctx.restore(); }
      if (j.pegado > 0) pon(dib.chicle, j.x - 34, j.y + L * .45 - 30, 68, 52);
      ctx.save(); ctx.translate(j.x - sm * re, j.y + L * .45 - b - cm * re); ctx.rotate(j.aturdido > 0 && !quieto ? Math.sin(p.t * 4.2) * .16 : j.helado > 0 ? 0 : Math.max(-.2, Math.min(.2, j.vx * .0011))); ctx.scale(sx, sy);
      if (j.copia) ctx.globalAlpha = j.t < 1.5 ? .35 + .35 * Math.abs(Math.sin(j.t * 9)) : .72;
      if (g > .4 && Math.floor(j.golpe * 30) % 2) ctx.globalAlpha = .55;
      pon(o, -bw / 2, -bh * .955, bw, bh); ctx.restore(); magma(true);
      if (j.burbuja > 0) { // pompa irisada que late; cuanto menos aguanta, más se transparenta
        const r = L * .62 + (quieto ? 0 : Math.sin(p.t * 5) * 2), y = j.y - L * .02, f = .45 + .55 * j.burbuja / BURBUJA.aguanta, g = ctx.createRadialGradient(j.x - r * .3, y - r * .35, r * .1, j.x, y, r);
        g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(.7, "rgba(170,225,255,.16)"); g.addColorStop(.88, "rgba(255,170,225,.42)"); g.addColorStop(1, "rgba(120,235,255,.75)");
        ctx.save(); ctx.globalAlpha = f; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(j.x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
        ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(j.x, y, r * .8, 3.6, 4.5); ctx.stroke(); ctx.restore(); }
      if (j.aturdido > 0) for (let i = 0; i < 4; i++) { const a = (quieto ? 0 : p.t * 5) + i * 1.571; ctx.globalAlpha = Math.sin(a) < 0 ? .7 : 1; { const im = imgIcono(i % 2 ? "⭐" : "🍬"), d = i % 2 ? 24 : 21; if (im.complete && im.naturalWidth) ctx.drawImage(im, j.x + Math.cos(a) * L * .4 - d / 2, j.y - L * .46 + Math.sin(a) * L * .1 - d / 2, d, d); } ctx.globalAlpha = 1; }
      if (j.helado > 0) { const s = quieto || j.helado > .5 ? 0 : Math.sin(p.t * 60) * 2, c = Math.min(1, (HIELO.dura - j.helado) / .12 + .4); pon(dib.hielo, j.x - L * .6 * c + s, j.y + L * .55 - L * 1.24 * c, L * 1.2 * c, L * 1.24 * c); }
      if (j.copia) { pildora(j.x - 25, j.y - L * .6, 50, 9, "#0a2e1a"); pildora(j.x - 23, j.y - L * .6 + 2, Math.max(5, 46 * j.vida / COPIA.vida), 5, "#B98AE8"); }
    };

    // Chicle: los charcos grandes avisan antes de caer (rojo solo si me hacen daño a mí); los pequeños cuajan donde da la bola
    const goma = (z) => { const { rx, ry } = z.m;
      if (z.aviso > 0 && z.m === GOMA.grande) { const T = z.lado ? "240,96,154" : "214,40,40", k = 1 - z.aviso / GOMA.avisa, l = quieto ? .5 : .5 + .5 * Math.sin(p.t * 16);
        ctx.fillStyle = `rgba(${T},${.2 + l * .16})`; ctx.beginPath(); ctx.ellipse(z.x, z.y, rx, ry, 0, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = `rgb(${T})`; ctx.stroke();
        ctx.fillStyle = `rgba(${T},.45)`; ctx.beginPath(); ctx.ellipse(z.x, z.y, rx * k, ry * k, 0, 0, 7); ctx.fill(); if (!z.lado) letra("!", z.x, z.y, 34, "#fff", "#8E1414"); return; }
      const q = z.m === GOMA.grande, c = Math.min(1, (z.t - (q ? GOMA.avisa : 0)) / .22) * rx * 2.4; ctx.globalAlpha = z.aviso > 0 ? .55 : 1; if (c > 0) pon(dib.chicle, z.x - c / 2, z.y - c * .4, c, c * .77); ctx.globalAlpha = 1;
    };
    // Cono de Marea: primero se marca en el suelo y se va llenando; luego sale la ola
    const cono = (r) => {
      const borde = (y, q = 0) => CONO.base + y * CONO.abre + q, cuna = (l, q = 0) => { ctx.beginPath(); ctx.moveTo(-borde(20, q), 20 - q); ctx.lineTo(-borde(l, q), l); ctx.quadraticCurveTo(0, l + borde(l, q) * .7, borde(l, q), l); ctx.lineTo(borde(20, q), 20 - q); ctx.closePath(); };
      ctx.save(); ctx.beginPath(); ctx.rect(0, arriba, W, abajo - arriba); ctx.clip(); ctx.translate(r.x, r.y); ctx.rotate(-r.a); ctx.lineJoin = "round";
      if (r.carga > 0) { const T = r.lado ? "28,127,194" : "214,40,40", fijo = r.carga < CONO.fija, l = quieto ? .5 : .5 + .5 * Math.sin(p.t * (fijo ? 34 : 14));
        cuna(800); ctx.fillStyle = `rgba(${T},${.2 + l * .14})`; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = `rgb(${T})`; ctx.stroke();
        cuna(20 + 700 * (1 - r.carga / CONO.avisa)); ctx.fillStyle = `rgba(${T},.42)`; ctx.fill(); ctx.restore(); return; }
      const u = 1 - r.t / CONO.dura, l = CONO.sale + 760 * Math.min(1, u / .3), v = Math.min(1, r.t / .13); ctx.globalAlpha = v;
      for (const [q, c] of [[4, "#fff"], [1, "#1C7FC2"], [-4, "#3FB0E6"]]) { cuna(l, q); ctx.fillStyle = c; ctx.fill(); }
      ctx.lineCap = "round"; for (let i = 0; i < 12; i++) { const y = 40 + (i * 66 + (quieto ? 0 : p.t * 520)) % 780; if (y > l) continue; const b = borde(y, -7); ctx.lineWidth = 3 + y * .008; ctx.strokeStyle = i % 2 ? "#E9FBFF" : "#8FDCF7"; ctx.beginPath(); ctx.moveTo(-b, y - b * .35); ctx.quadraticCurveTo(0, y + b * .75, b, y - b * .35); ctx.stroke(); }
      ctx.restore();
    };
    // Brazo de una cruceta: línea de puntos mientras carga y luego el fuego o la enredadera que sale disparada
    const rayo = (r) => {
      if (r.cono) return cono(r);
      ctx.save(); ctx.beginPath(); ctx.rect(0, arriba, W, abajo - arriba); ctx.clip(); ctx.translate(r.x, r.y + PIE); ctx.rotate(-r.a); ctx.lineCap = "round";
      if (r.carga > 0) { ctx.setLineDash([4, 14]); ctx.lineWidth = 6; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 800); ctx.stroke(); ctx.restore(); return; }
      const f = Math.min(1, r.t / .12, (RAYO.dura - r.t) / .05 + .3), a = RAYO.ancho * f, l = 60 + 740 * Math.min(1, (RAYO.dura - r.t) / .16);
      for (const [w, c, am] of r.tipo === "lava" ? [[2.3, "#fff", 4], [2, "#C62A0A", 5], [1.35, "#FF7A1A", 6], [.6, "#FFE27A", 7]] : [[2.1, "#fff", 4], [1.8, "#1F5A2A", 5], [1.1, "#4DA83F", 6], [.4, "#A6E07A", 7]]) { ctx.lineWidth = a * w; ctx.strokeStyle = c; ctx.beginPath(); for (let y = 0; y < l; y += 14) ctx.lineTo(quieto ? 0 : Math.sin(y * .06 - p.t * 40) * am, y); ctx.stroke(); }
      ctx.restore();
    };
    // Los rastros viven en un lienzo aparte, que solo se repinta cuando cambia alguno. Borde blanco: es mío; granate: me hace daño
    const piso = document.createElement("canvas"); piso.width = cv.width; piso.height = cv.height; const pc = piso.getContext("2d"); let visto = 0;
    const rastros = () => {
      if (p.rv !== visto) { visto = p.rv; pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, piso.width, piso.height); pc.setTransform(D, 0, 0, D, 0, 0); pc.lineCap = "round";
        for (const n of [1, 0]) { const g = p.rastros.filter(t => t.lado === n); if (!g.length) continue; const lava = g[0].tipo === "lava";
          const bola = (r, c, f = () => [0, 0, 1]) => { pc.fillStyle = c; pc.beginPath(); for (const t of g) { const [x, y, e] = f(t); pc.moveTo(t.x + x + r * e, t.y + y); pc.arc(t.x + x, t.y + y, r * e, 0, 7); } pc.fill(); };
          bola(14.5, n ? "#fff" : "#7A0E22");
          if (lava) { bola(12, "#5A1206"); bola(9.5, "#F2480C"); bola(5, "#FFC928", t => [(t.g - .5) * 7, (t.g * 7 % 1 - .5) * 7, .6 + t.g * .6]); }
          else { bola(12, "#1F5A2A"); const s = (t) => [Math.sin(t.a), Math.cos(t.a)];
            for (const [w, c] of [[7, "#4DA83F"], [2.5, "#A6E07A"]]) { pc.lineWidth = w; pc.strokeStyle = c; pc.beginPath(); for (const t of g) { const [u, v] = s(t); for (let q = -9; q <= 9; q += 3) { const o = Math.sin(q * .349) * 5; pc[q === -9 ? "moveTo" : "lineTo"](t.x + u * q + v * o, t.y + v * q - u * o); } } pc.stroke(); }
            for (const [w, c, l] of [[7, "#123D1B", 14], [4.5, "#7CCB52", 14]]) { pc.lineWidth = w; pc.strokeStyle = c; pc.beginPath(); for (const t of g) { const [u, v] = s(t), d = t.g < .5 ? -1 : 1; pc.moveTo(t.x + v * 7 * d, t.y - u * 7 * d); pc.lineTo(t.x + v * l * d + u * 4, t.y - u * l * d + v * 4); } pc.stroke(); }
            pc.fillStyle = "#FFF3D6"; pc.beginPath(); for (const t of g) { const [u, v] = s(t), d = t.g < .5 ? 1 : -1, x = t.x + v * 7 * d, y = t.y - u * 7 * d; pc.moveTo(x - u * 3, y - v * 3); pc.lineTo(x + v * 8 * d, y - u * 8 * d); pc.lineTo(x + u * 3, y + v * 3); } pc.fill(); } } }
      if (!p.rastros.length) return; ctx.drawImage(piso, 0, 0, W, H);
      if (!quieto) { ctx.fillStyle = "#FFF1A8"; ctx.beginPath(); p.rastros.forEach((t, i) => { if (t.tipo !== "lava" || i % 3) return; const q = (p.t * .8 + t.g) % 1, r = 3.6 * Math.sin(q * 3.14); ctx.moveTo(t.x + r, t.y); ctx.arc(t.x, t.y, r, 0, 7); }); ctx.fill(); }
    };
    const brote = (b) => { const c = Math.min(1, b.t / .25), y = quieto ? 0 : Math.sin(b.t * 4) * 2; pon(dib.brote, b.x - 18 * c, b.y - 36 * c + y, 37 * c, 40 * c); };
    function pinta(h) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fondo, 0, 0);
      const te = !quieto && tiembla > 0 ? Math.sin(p.t * 90) * tiembla * 5 : 0; ctx.setTransform(D, 0, 0, D, te * D, 0);
      rastros(); escarcha(); p.rayos.forEach(r => r.cono || rayo(r)); p.gomas.forEach(goma); p.brotes.forEach(brote);
      // Por orden de altura: quien está más abajo tapa a quien está detrás
      [...p.j, ...p.copias].map(j => [j.y + PIE, () => oveja(j.lado, j)]).concat(p.nieves.map(m => [m.y, () => nieve(m)])).sort((a, b) => a[0] - b[0]).forEach(o => o[1]()); p.rayos.forEach(r => r.cono && rayo(r));
      for (const b of p.bolas) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.g); const z = b.dano > R.dano ? 24 : 20; pon(dib.b[b.lado], -z / 2, -z / 2, z, z); ctx.restore(); }
      for (const q of pelusas) { q.t += h; q.x += q.vx * h; q.y += q.vy * h; ctx.globalAlpha = Math.max(0, 1 - q.t / .45); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; while (pelusas.length && pelusas[0].t > .45) pelusas.shift();
      for (const q of textos) { q.t += h; ctx.globalAlpha = Math.max(0, 1 - q.t / .8); letra(t(q.s), q.x, q.y - q.t * 34, 20, "#fff", q.c); } ctx.globalAlpha = 1; while (textos.length && textos[0].t > .8) textos.shift();
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.fillStyle = "#0F4A2A"; ctx.fillRect(0, 0, W, arriba); ctx.fillRect(0, abajo, W, H - abajo);
      pon(dib.cEl, 8, 5, 44, 44); barra(58, 28, 206, p.j[0], String(rival.nombre).slice(0, 24));
      const s = Math.max(0, Math.ceil(R.limite - p.t)); letra(`${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`, W - 14, 29, 20, p.prisa ? "#FFC928" : "#fff", null, "right");
      const y = abajo + (H - abajo) / 2; pon(dib.cYo, 8, y - 22, 44, 44); barra(58, y, 206, p.j[1], op.nombre || t("Tú"));
      if (cuenta > 0) { const c = Math.ceil(cuenta - .4); letra(t(c > 0 ? "¿Listos?" : "¡Ya!"), W / 2, mitad - 6, c > 0 ? 58 : 84, "#fff", "#0F4A2A"); letra(t("Desliza el dedo para moverte: dispara sola"), W / 2, abajo - 24, 16, "#fff", "#0F4A2A"); if (c < oido) { oido = c; son(c > 0 ? "carta" : "rival"); } }
      if (aviso > 0) { aviso -= h; ctx.globalAlpha = Math.min(1, aviso); letra(t("¡Lana doble!"), W / 2, mitad - 6, 44, "#FFC928", "#5a3a00"); ctx.globalAlpha = 1; }
    }
    // El círculo de la habilidad: la imagen nítida sube desde abajo sobre la difuminada; al llenarse, sale sola
    let lleno = -1; const carga = () => { const q = PODERES[m.ataque].espera, j = p.j[1], v = Math.round(100 * (1 - Math.min(q, j.ataque) / q)); circulo.classList.toggle("hel", j.helado > 0); if (v === lleno) return;
      if (v < lleno - 40) { circulo.classList.remove("ok"); void circulo.offsetWidth; circulo.classList.add("ok"); } lleno = v; nitida.style.clipPath = `inset(${100 - v}% 0 0 0)`; };
    const sucesos = () => { for (const v of p.ev) {
      const c = heroe(p.j[v.k === "golpe" ? 1 - v.n : v.lado ?? 0].h.id).bola[0];
      if (v.k === "cura" && v.q > 0) { if (v.q > 2) { pelusa(v.x, v.y, "#8FE07A", 9); son("cura"); } textos.push({ x: v.x + (v.q > 2 ? 0 : Math.random() * 40 - 20), y: v.y - 40, s: "+" + v.q, t: 0, c: "#1a6b3c" }); }
      if (v.k === "marea") { pelusa(v.x, v.y, "#5CC8F2", 16); textos.push({ x: Math.max(80, Math.min(W - 80, v.x)), y: v.y - L * .6, s: coma(t("Poder +" + RAYO.roba + " s")), t: -.3, c: "#1C5F9B" }); }
      if (v.k === "parte") pelusa(v.x, v.y - 20, "#FFFFFF", 16);
      if (v.k === "dulce") { pelusa(v.x, v.y, "#FF8FC2", 9); if (v.n) son("cura"); textos.push({ x: v.x, y: v.y - L * .5, s: "¡Ñam!", t: 0, c: "#B93A70" }); }
      if (v.k === "empacho") { pelusa(v.x, v.y, "#FF8FC2", 18); textos.push({ x: Math.max(80, Math.min(W - 80, v.x)), y: v.y - L * .65, s: "¡Empacho!", t: -.6, c: "#B3261E" }); son("golpe"); }
      if (v.k === "hiela") { pelusa(v.x, v.y, "#CDEBFA", 22); textos.push({ x: Math.max(90, Math.min(W - 90, v.x)), y: v.y - L * .7, s: "¡Congelado!", t: -.6, c: "#2F78A8" }); son("golpe"); if (v.n && navigator.vibrate) try { navigator.vibrate(60); } catch { /* sin vibración */ } }
      if (v.k === "nieve") { pelusa(v.x, v.y - 20, "#fff", 18); son("golpe"); if (v.q < HIELO.max) textos.push({ x: Math.max(90, Math.min(W - 90, v.x)), y: v.y - L * .9, s: `¡Frío +${v.q}!`, t: -.2, c: "#2F78A8" }); }
      if (v.k === "rompe") pelusa(v.x, v.y, v.tipo === "lava" ? "#FF7A1A" : "#5CC25B", 4);
      if (v.k === "bota") pelusa(v.x, v.y - 6, "#fff", 4);
      if (v.k === "arranca") pelusa(v.x, v.y, "#FF9CC8", 7);
      if (v.k === "gotea") pelusa(v.x, v.y, "#8FD6FA", 5);
      if (v.k === "rehace") pelusa(v.x, v.y - 20, "#fff", 8);
      if (v.k === "deshiela") pelusa(v.x, v.y, "#BDEBFF", 18);
      if (v.k === "magma") { pelusa(v.x, v.y, "#FF6A1A", 14); son("golpe"); }
      if (v.k === "llamas") { tiembla = .2; son("golpe"); }
      if (v.k === "bloquea") pelusa(v.x, v.y - L * .3, "#BDEBFF", 4);
      if (v.k === "pop") { pelusa(v.x, v.y, "#BDEBFF", 22); textos.push({ x: Math.max(70, Math.min(W - 70, v.x)), y: v.y - L * .6, s: "¡Pop!", t: -.2, c: "#1F6F9B" }); son("acierto"); }
      if (v.k === "choque") pelusa(v.x, v.y, c, 5);
      if (v.k === "adios") pelusa(v.x, v.y, "#B98AE8", 18);
      if (v.k === "roto") { pelusa(v.x, v.y, "#5CC25B", 9); son("golpe"); }
      if (v.k === "roba") { textos.push({ x: v.x + Math.random() * 30 - 15, y: v.y - 22, s: "-" + Math.ceil(v.q || 1), t: .1, c: "#B3261E" }); pelusa(v.x, v.y + PIE, v.fuego ? "#FF7A1A" : v.chicle ? "#FF6FB5" : "#5CC25B", v.fuego ? 4 : 2); }
      if (v.k === "atrapa") { textos.push({ x: Math.max(70, Math.min(W - 70, v.x)), y: v.y - L * .5, s: v.chicle ? "¡Pegado!" : "¡Atrapado!", t: -.3, c: v.chicle ? "#B93A70" : "#1F6B2A" }); if (v.n && navigator.vibrate) try { navigator.vibrate(30); } catch { /* sin vibración */ } }
      if (v.k === "golpe") { pelusa(v.x, v.y, c, 7); textos.push({ x: v.x, y: v.y - 22, s: "-" + Math.max(1, Math.round(v.q)), t: 0, c: v.n ? "#B3261E" : "#1a6b3c" }); if (v.n) { tiembla = .25; if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* sin vibración */ } } son(v.n ? "golpe" : "acierto"); }
      if (v.k === "poder") { const j = p.j[v.n]; if (v.n) son("cura"); textos.push({ x: Math.max(80, Math.min(W - 80, j.x)), y: j.y - L * .55, s: PODERES[v.id].nombre, t: -.4, c: j.h.ui[1] }); }
      if (v.k === "prisa") { aviso = 1.8; son("rival"); }
    } p.ev.length = 0; };

    let marca = -1, cerrado = false; const anota = () => { const v = sumaRacha(racha ? racha.total : 0, puntosDuelo(p, false, false), false, 0); if (v !== marca && op.alMarcar) op.alMarcar(marca = v); };
    function bucle(ya) {
      if (!vivo || cerrado) return; raf = requestAnimationFrame(bucle);
      if (pausa) return; if (!ant) { ant = ya; return; }
      const h = Math.min(.1, (ya - ant) / 1000); ant = ya; if (tiembla > 0) tiembla -= h;
      if (cuenta > 0) cuenta -= h;
      if (cuenta <= .4 && !p.fin) { resto += h; while (resto >= 1 / 60) { paso(p, 1 / 60, obj); resto -= 1 / 60; } sucesos(); carga(); anota(); }
      pinta(h);
      if (p.fin && !cerrado && (fin += h) > .7) { cerrado = true; cancelAnimationFrame(raf); raf = 0; acaba(p.fin); }
    }
    raf = requestAnimationFrame(bucle); e._p = p;
    limpia = () => { cancelAnimationFrame(raf); clearInterval(pinceles); window.removeEventListener("keydown", tecla); document.removeEventListener("visibilitychange", oculta); };

    // ── 4 · Resultado ──
    function acaba({ gana, empate }) {
      son(gana ? "victoria" : "derrota");
      const r = racha || (racha = { n: 0, total: 0, vida: VIDA }), v = r.n, base = puntosDuelo(p, gana, empate), antes = r.total;
      r.total = sumaRacha(antes, base, gana, v); if (gana) { r.n++; r.vida = Math.min(VIDA, p.j[1].vida + RACHA.cura); }
      const puntos = r.total - antes, sigue = gana && r.total < RACHA.tope;
      const q = nodo(`<div class="dl-f" style="--c:${m.ui[0]};--o:${m.ui[1]}"><div><svg viewBox="-20 -34 300 296"></svg><h2>${t(gana ? "¡Has ganado!" : empate ? "¡Empate!" : "Esta vez no")}</h2><p>${t(gana ? (v ? `¡${v + 1} victorias seguidas!` : "El campo entero es tuyo.") : empate ? "Las dos ovejas siguen en pie." : "Esta vez el campo es suyo. ¿Revancha?")}</p><p class="pt"></p>${sigue ? `<button class="dl-b" data-sigue>${t("Siguiente partida")}<small>${t("Duplica tus ganancias")}</small></button><button class="dl-b s">${t("Guardar puntos")}</button>` : FIN()}</div></div>`);
      const bo = crearBo(q.querySelector("svg"), { estado: gana ? "feliz" : empate ? "normal" : "triste", quieto, color: lana(m), ropa: m.ropa }), pie = q.firstChild;
      if (gana && !quieto && op.gesto) try { bo.gesto(op.gesto); } catch { /* sin baile */ }
      const ata = () => { const [a, b] = pie.querySelectorAll("button"); a.onclick = () => juega(); b.onclick = () => elige(); };
      e.appendChild(q); const para = limpia; limpia = () => { bo.para(); para(); };
      const extra = op.alDuelo && op.alDuelo({ gana, empate, rival, heroe: m.id, puntos, victorias: v });
      q.querySelector(".pt").textContent = [t(`+${puntos} puntos`), v ? t(`Total: ${r.total}`) : "", extra].filter(Boolean).join(" · ");
      if (!sigue) { ata(); cobra(); refresca(); return; }
      if (op.alMarcar) op.alMarcar(r.total);
      const [b1, b2] = pie.querySelectorAll("button");
      // Guardar deja la pantalla en su sitio y cambia los botones: el siguiente toque ya es otra partida
      r.espera = () => { r.espera = null; b1.remove(); b2.remove(); pie.insertAdjacentHTML("beforeend", FIN()); ata(); cobra(); refresca(); };
      b1.onclick = () => { if (!r.espera) return; r.espera = null; son("rival"); empareja(); };
      b2.onclick = () => { if (r.espera) r.espera(); };
    }
  }
  elige();
  return { atras() { if (!cierra) return false; cierra(); return true; }, refresca, avisa, destruye() { if (cierra) cierra(); vivo = false; document.removeEventListener("visibilitychange", oculta); limpia(); caja.remove(); }, caja, _campo: (a, b) => campo(heroe(a), heroe(b), { id: null, nombre: "Rival de prueba" }), get _p() { return ultimo; } };
}

