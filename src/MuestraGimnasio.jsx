// Lo que se enseña en /gimnasios, /g y /p: la app de verdad (capturas, cuenta de muestra) y un gimnasio de ejemplo con
// su cartel, su QR y su enlace hechos con las mismas funciones que usa el dueño (Alejandro, 31-dic-2026).
// Nada de aquí toca el servidor: GBH-EXAMPLE no existe en la base ni en Stripe.
import React, { useEffect, useRef, useState } from "react";
import { cartelPlazas, qrPlazas } from "./cartelPlazas.js";
import { dinero } from "./gimnasios.js";
import { encima, enMx } from "./i18n/capa.js";

export const EJEMPLO = "GBH-EXAMPLE";
export const enMuestra = () => { try { return /^\/[gp]\/gbh-example\/?$/i.test(window.location.pathname); } catch { return false; } };
export const precioMuestra = () => { try { const n = Math.round(Number(new URLSearchParams(window.location.search).get("precio"))); return n >= 1 && n <= 999 ? n : 15; } catch { return 15; } };

const idi = (en) => encima() || (enMx() ? "mx" : en ? "en" : "es");
const conCap = (en) => { const l = idi(en); return ["es", "mx", "en", "de", "fr", "pt"].includes(l) ? l : "en"; };
const cap = (en, n) => `https://gbhnutricion.es/cap/${conCap(en)}/${n}.webp`;
const quieto = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return true; } };

const CSS = `
.gy .ejem{margin:0 0 14px;padding:12px 16px;border-radius:12px;background:#fbf3dc;border:1px solid #c9a84c;color:#0d2818}
.gy .ejem a{color:#1a6b3c;font-weight:700}
.gy .ejem+.caja{margin-top:14px}
.gy .btn:disabled{cursor:not-allowed}
.gy .inv .caja{margin:12px 0 0}

.gy .fono{width:min(264px,74vw);aspect-ratio:560/1134;margin:0 auto;border-radius:34px;border:7px solid #1d2b23;outline:1px solid #4dc97a55;overflow:hidden;background:#0a2e1a;position:relative;box-shadow:0 18px 44px #0009}
.gy .fono img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;animation:gyentra .45s ease both}
@keyframes gyentra{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
.gy .pest{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:none}
.gy .pest::-webkit-scrollbar{display:none}
.gy .pest button{flex:none;font:inherit;font-size:15px;font-weight:700;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid #2f5a42;background:#12301f;color:#cfe9da;cursor:pointer}
.gy .pest button[aria-pressed=true]{background:#4dc97a;border-color:#4dc97a;color:#0a2e1a}
.gy .lee{text-align:center;min-height:52px;margin:12px auto 0;max-width:420px}
.gy .tira{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 0 10px}
.gy .tira figure{flex:none;width:148px;margin:0;scroll-snap-align:start}
.gy .tira img{width:148px;height:300px;object-fit:cover;object-position:top;border-radius:16px;border:1px solid #2f5a42;display:block;background:#0a2e1a}
.gy .tira figcaption{font-size:14px;line-height:1.35;margin-top:7px;text-align:center}
.gy .ej{display:grid;gap:14px}
.gy .ej label{display:block;font-weight:700;margin-bottom:6px}
.gy .ej .pon{display:grid;gap:12px}
.gy .ej .pon.dos{grid-template-columns:1fr 120px}
.gy .ej input{width:100%;box-sizing:border-box;margin:0;min-height:50px;border-radius:12px;border:1px solid #4dc97a;background:#0a2e1a;color:#fff;font:inherit;font-weight:700;padding:0 14px}
.gy .sale{display:grid;grid-template-columns:1.35fr 1fr;gap:12px;align-items:start}
.gy .sale .pieza{background:#0a2013;border:1px solid #2f5a42;border-radius:16px;padding:10px;text-align:center;font-size:14px}
.gy .sale img{width:100%;height:auto;display:block;border-radius:10px;animation:gypop .4s ease both}
.gy .sale .hueco{aspect-ratio:5/7;border-radius:10px;background:#163a26}
.gy .sale b{display:block;margin:8px 0 2px;font-size:15px}
.gy .sale .der{display:grid;gap:12px}
.gy .dir{overflow-wrap:break-word;color:#7fe89c;font-weight:700;font-size:12px;line-height:1.4}
@keyframes gypop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.gy .panel{margin:14px 0;background:#0a2013;border:1px solid #2f5a42;border-radius:16px;padding:14px}
.gy .panel .tot{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px}
.gy .panel .tot b{font-size:26px;color:#e0bd55}
.gy .panel ul{list-style:none;margin:0;padding:0}
.gy .panel li{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid #1f4630;margin:0;font-size:15px;opacity:0;animation:gysube .4s ease forwards}
.gy .panel li em{font-style:normal;color:#7fe89c;font-weight:700}
@keyframes gysube{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.gy .dosv{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0 14px}
.gy .dosv .v{border-radius:16px;border:1px solid #2f5a42;background:#0a2013;padding:10px;text-align:center;font-size:14px;line-height:1.35}
.gy .dosv .v.no{border-color:#8a4a4a}
.gy .dosv .m{height:240px;border-radius:10px;overflow:hidden;position:relative;margin-bottom:8px;background:#0a2e1a}
.gy .dosv .m img{width:100%;height:100%;object-fit:cover;object-position:top}
.gy .dosv .no .m img{filter:blur(9px);transform:scale(1.08)}
.gy .dosv .no .m span{position:absolute;inset:0;display:grid;place-items:center;font-size:46px;animation:gylate 2.4s ease-in-out infinite}
@keyframes gylate{50%{transform:scale(1.12)}}
.gy .nos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.gy .nos div{background:#0a2013;border:1px solid #2f5a42;border-radius:16px;padding:14px 8px;text-align:center;font-size:14px;line-height:1.35;animation:gypop .45s ease both}
.gy .nos i{display:block;position:relative;width:56px;height:56px;margin:0 auto 8px;font-size:34px;line-height:56px;font-style:normal}
.gy .nos i::after{content:"";position:absolute;left:0;top:50%;width:100%;height:4px;border-radius:2px;background:#e07a7a;transform:rotate(-45deg);transform-origin:center;animation:gytacha .6s .35s ease both}
@keyframes gytacha{from{width:0}to{width:100%}}
.gy .flu{display:flex;align-items:stretch;gap:6px;margin:4px 0 14px}
.gy .flu div{flex:1;background:#0a2013;border:1px solid #2f5a42;border-radius:14px;padding:12px 6px;text-align:center;font-size:14px;line-height:1.3;animation:gyluz 4.5s ease-in-out infinite}
.gy .flu div:nth-of-type(2){animation-delay:1.5s}.gy .flu div:nth-of-type(3){animation-delay:3s}
.gy .flu i{display:block;font-size:30px;font-style:normal;margin-bottom:4px}
.gy .flu>span{align-self:center;color:#4dc97a;font-weight:800}
@keyframes gyluz{0%,30%,100%{border-color:#2f5a42}12%{border-color:#e0bd55}}
@media(max-width:430px){.gy .tira figure,.gy .tira img{width:132px}.gy .tira img{height:268px}}
@media(prefers-reduced-motion:reduce){.gy .fono img,.gy .sale img,.gy .panel li,.gy .dosv span,.gy .nos div,.gy .nos i::after,.gy .flu div{animation:none!important;opacity:1}}
`;
export const EstiloMuestra = () => <style>{CSS}</style>;

// La app por dentro: pantallas reales que pasan solas hasta que alguien toca una.
const PANTALLAS = [
  ["inicio", ["Hoy", "Today"], ["Su día de un vistazo, con Bo animando.", "The day at a glance, with Bo cheering them on."]],
  ["platos", ["Plan", "Plan"], ["Toda la semana, con platos que casan con sus calorías.", "The whole week, with meals that match their calories."]],
  ["receta", ["Receta", "Recipe"], ["Cantidades exactas y pasos, plato a plato.", "Exact amounts and steps for every meal."]],
  ["compra", ["Compra", "Shopping"], ["La lista de la compra sale sola del plan.", "The shopping list builds itself from the plan."]],
  ["recetas", ["Recetario", "Recipe book"], ["Un recetario para buscar y cambiar platos.", "A recipe book to search and swap meals."]],
  ["peso", ["Progreso", "Progress"], ["Su peso y su tendencia, solo para ellos.", "Their weight and trend, for their eyes only."]],
  ["ranking", ["Ranking", "Ranking"], ["Rachas y puntos: vuelven cada día.", "Streaks and points that bring them back every day."]],
  ["duelo", ["Duelo", "Duel"], ["Duelo de Ovejas: juegan entre compañeros.", "Sheep Duel: they play against each other."]],
];
export function Recorrido({ en }) {
  const t = (es, ing) => (en ? ing : es);
  const [i, setI] = useState(0);
  const [solo, setSolo] = useState(() => !quieto());
  const caja = useRef(null), dentro = useRef(false);
  useEffect(() => {
    if (!solo || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver((e) => { dentro.current = e[0].isIntersecting; }, { threshold: .3 });
    o.observe(caja.current);
    const r = setInterval(() => { if (dentro.current) setI((x) => (x + 1) % PANTALLAS.length); }, 3200);
    return () => { o.disconnect(); clearInterval(r); };
  }, [solo]);
  const elige = (n) => { setSolo(false); setI((n + PANTALLAS.length) % PANTALLAS.length); };
  const [n, nombre, frase] = PANTALLAS[i];
  return (
    <div ref={caja} data-recorrido>
      <div className="pest">{PANTALLAS.map(([k, r], j) => <button key={k} type="button" aria-pressed={j === i} onClick={() => elige(j)}>{t(...r)}</button>)}</div>
      <div className="fono" onClick={() => elige(i + 1)}><img key={n} src={cap(en, n)} loading="lazy" alt={t(...nombre)} /></div>
      <p className="lee" aria-live={solo ? "off" : "polite"}>{t(...frase)}</p>
    </div>
  );
}

export function QueRecibe({ en }) {
  const t = (es, ing) => (en ? ing : es);
  const F = [["platos", ["Plan de la semana", "Weekly plan"]], ["receta", ["Receta paso a paso", "Step-by-step recipe"]], ["compra", ["Lista de la compra", "Shopping list"]], ["recetas", ["Recetario", "Recipe book"]], ["peso", ["Su progreso", "Progress"]]];
  return <div className="tira" tabIndex={0} role="group" aria-label={t("Capturas de la app", "App screenshots")}>{F.map(([n, r]) => <figure key={n}><img src={cap(en, n)} loading="lazy" alt="" /><figcaption>{t(...r)}</figcaption></figure>)}</div>;
}

// Panel del dueño, con datos inventados. Con plazas: lo que cobra; con comisión: lo que gana.
export function PanelMuestra({ en, moneda, precio }) {
  const t = (es, ing) => (en ? ing : es);
  const G = ["Alex", "Sam", "Nora", "Leo"];
  return (
    <div className="panel">
      <div className="tot"><span>{t("Tus ingresos al mes", "Your monthly income")}</span><b>{dinero(8 * precio, moneda)}</b></div>
      <ul>{G.map((x, i) => <li key={x} style={{ animationDelay: `${i * .15}s` }}><span>{x}</span><em>+{dinero(precio, moneda)} ✓</em></li>)}
        <li style={{ animationDelay: ".6s" }}><span>{t("y 4 socios más", "and 4 more members")}</span><em>+{dinero(4 * precio, moneda)} ✓</em></li></ul>
      <p className="nota" style={{ marginBottom: 0 }}>{t("Datos de ejemplo.", "Sample data.")}</p>
    </div>
  );
}

export function VeNoVe({ en, socio }) {
  const t = (es, ing) => (en ? ing : es);
  return (
    <div className="dosv">
      <div className="v"><div className="m"><img src={cap(en, "ranking")} loading="lazy" alt="" /></div>✅ {socio ? t("Tu gimnasio ve el ranking", "Your gym sees the ranking") : t("Ves el ranking", "You see the ranking")}</div>
      <div className="v no"><div className="m"><img src={cap(en, "peso")} loading="lazy" alt="" /><span aria-hidden="true">🔒</span></div>{socio ? t("No ve tu peso", "It doesn’t see your weight") : t("No ves su peso", "You don’t see their weight")}</div>
    </div>
  );
}

export function NoIncluye({ en }) {
  const t = (es, ing) => (en ? ing : es);
  return <div className="nos">{[["💬", ["Consultas ni seguimiento personal", "Consultations or personal follow-up"]], ["🩺", ["Dietas para enfermedades: eso va en consulta", "Diets for medical conditions: that needs a consultation"]], ["🧒", ["Menores de edad", "Under-18s"]]].map(([e, r], i) => <div key={e} style={{ animationDelay: `${i * .12}s` }}><i aria-hidden="true">{e}</i>{t(...r)}</div>)}</div>;
}

export function FlujoCuota({ en }) {
  const t = (es, ing) => (en ? ing : es);
  return <div className="flu"><div><i aria-hidden="true">🏋️</i>{t("Tu cuota de siempre", "Your usual fee")}</div><span aria-hidden="true">→</span><div><i aria-hidden="true">📱</i>{t("La app, incluida", "The app, included")}</div><span aria-hidden="true">→</span><div><i aria-hidden="true">🤝</i>{t("Una razón más para quedarse", "One more reason to stay")}</div></div>;
}

// El gimnasio de ejemplo: escribe un nombre (y un precio, donde ya se venden plazas) y salen su cartel, su QR y su enlace.
export function EjemploGimnasio({ en, plaza, moneda, comision, nombre }) {
  const t = (es, ing) => (en ? ing : es);
  const [gim, setGim] = useState(nombre || EJEMPLO);
  const [precio, setPrecio] = useState("15");
  const [f, setF] = useState({});
  const [mal, setMal] = useState(false);
  useEffect(() => { if (nombre) setGim(nombre); }, [nombre]);
  const p = Math.min(999, Math.max(1, Math.round(Number(precio)) || 15)), l = idi(en);
  const ruta = `/${plaza ? "p" : "g"}/${EJEMPLO}`;
  useEffect(() => {
    let vivo = true;
    const r = setTimeout(async () => {
      const url = `https://app.gbhnutricion.es${ruta}?lang=${l}${plaza ? `&precio=${p}` : ""}`;
      const d = { gimnasio: gim.trim() || EJEMPLO, codigo: EJEMPLO, precio: p, moneda, conPrecio: !!plaza && l === "en", url, rotulo: `app.gbhnutricion.es${ruta}`, fondo: conCap(en) };
      try {
        const [c, q] = await Promise.all([cartelPlazas(d), qrPlazas(d)]);
        if (vivo) { setMal(false); setF({ c: URL.createObjectURL(c), q: URL.createObjectURL(q) }); }
      } catch { if (vivo) setMal(true); }
    }, 350);
    return () => { vivo = false; clearTimeout(r); };
  }, [gim, p, l, plaza, moneda]);
  useEffect(() => () => { if (f.c) { URL.revokeObjectURL(f.c); URL.revokeObjectURL(f.q); } }, [f]);
  return (
    <div className="ej" data-gbh-example>
      <div className={"pon" + (plaza ? " dos" : "")}>
        <div><label htmlFor="ej-g">{t("Nombre del gimnasio", "Gym name")}</label><input id="ej-g" value={gim} maxLength={28} autoComplete="off" spellCheck={false} onChange={(e) => setGim(e.target.value)} /></div>
        {plaza ? <div><label htmlFor="ej-p">{t("Precio al mes", "Monthly price")}</label><input id="ej-p" inputMode="numeric" value={precio} maxLength={3} onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ""))} /></div> : null}
      </div>
      {mal ? <p className="nota mal">{t("No hemos podido montar el ejemplo. Recarga la página.", "We couldn’t build the example. Reload the page.")}</p> : <div className="sale">
        <div className="pieza">{f.c ? <a href={f.c} target="_blank" rel="noreferrer"><img key={f.c} src={f.c} alt={t("Cartel de ejemplo", "Sample poster")} /></a> : <div className="hueco" />}<b>{t("Tu cartel", "Your poster")}</b>{t("Listo para imprimir", "Ready to print")}</div>
        <div className="der">
          <div className="pieza">{f.q ? <img key={f.q} src={f.q} alt={t("QR de ejemplo", "Sample QR code")} /> : <div className="hueco" />}<b>{t("Tu QR", "Your QR code")}</b>{t("Escanéalo y pruébalo", "Scan it and try it")}</div>
          <div className="pieza"><b style={{ marginTop: 0 }}>{t("Tu enlace", "Your link")}</b><a className="dir" href={`${ruta}?lang=${l}${plaza ? `&precio=${p}` : ""}`} target="_blank" rel="noreferrer">app.gbhnutricion.es<wbr />{ruta}</a></div>
        </div>
      </div>}
      <div><p style={{ margin: "0 0 8px", fontWeight: 700 }}>{t("Y así ves tus ingresos en la app:", "And this is how you see your income in the app:")}</p>
        <PanelMuestra en={en} moneda={moneda} precio={plaza ? p : comision} /></div>
    </div>
  );
}
