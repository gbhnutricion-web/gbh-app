// Recetario emergente del botón «Cambiar» (28-dic-2026). Enseña SOLO platos que caben en el hueco:
// misma franja, las kcal del plato original ±25 y sus macros parecidos, por alimento (comida y cena) o por tipo de plato (resto).
// Abrir y mirar es gratis; se cobra al pulsar «Elegir este». El cálculo vive en cambioReceta.js.
import React from "react";
import { createPortal } from "react-dom";
import { Atras } from "./atras.js";
import { nomEn } from "./recetasEn";

export const GRUPO_UI = {
  carne:    { ic: "🥩", es: "Carne",      en: "Meat",       c: "#E57373" },
  pescado:  { ic: "🐟", es: "Pescado",    en: "Fish",       c: "#64B5F6" },
  huevo:    { ic: "🥚", es: "Huevo",      en: "Eggs",       c: "#FFD54F" },
  vegetal:  { ic: "🥦", es: "Vegetal",    en: "Veggie",     c: "#81C784" },
  legumbre: { ic: "🫘", es: "Legumbre",   en: "Legumes",    c: "#D7A97B" },
  ensalada: { ic: "🥗", es: "Ensalada",   en: "Salads",     c: "#AED581" },
  sopa:     { ic: "🍲", es: "Sopa y crema", en: "Soups",    c: "#FFB74D" },
  dulce:    { ic: "🍓", es: "Dulce",      en: "Sweet",      c: "#F06292" },
  // desayuno, almuerzo, merienda y postre
  desayuno: { ic: "🥣", es: "Desayuno",   en: "Breakfast",  c: "#FFCC80" },
  tostada:  { ic: "🍞", es: "Tostada",    en: "Toast",      c: "#E0A96D" },
  postre:   { ic: "🍰", es: "Postre",     en: "Desserts",   c: "#F06292" },
  tortitas: { ic: "🥞", es: "Tortitas",   en: "Pancakes",   c: "#FFB74D" },
  batido:   { ic: "🥤", es: "Batido",     en: "Smoothies",  c: "#BA68C8" },
  fruta:    { ic: "🍓", es: "Fruta",      en: "Fruit",      c: "#FF8A80" },
  picoteo:  { ic: "🥜", es: "Picoteo",    en: "Snacks",     c: "#D7A97B" },
  otros:    { ic: "🍽️", es: "Otros",      en: "Other",      c: "#B0BEC5" },
};
const FT = "'Nunito',sans-serif", FD = "'DM Sans',sans-serif", PAGINA = 12;

export default function RecetarioCambio({ T, lang, original, kcal, cargar, ingredientesDe, coste, gemas, onElegir, onCerrar }) {
  const EN = lang === "en";
  const [grupos, setGrupos] = React.useState(null);         // null = cargando · [] = nada que ofrecer
  const [sel, setSel] = React.useState(null);
  const [cuantos, setCuantos] = React.useState({});
  const [activa, setActiva] = React.useState(null);
  const [ocupado, setOcupado] = React.useState(false);
  const caja = React.useRef(null), secs = React.useRef({}), pest = React.useRef({}), enCurso = React.useRef(false);
  React.useEffect(() => {
    let vivo = true;
    Promise.resolve().then(cargar).catch(() => []).then((g) => { if (vivo) { setGrupos(g || []); setActiva(g?.[0]?.grupo || null); } });
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const marcar = (g) => { setActiva(g); pest.current[g]?.scrollIntoView?.({ block: "nearest", inline: "center" }); };
  const alDeslizar = () => {
    const el = caja.current; if (!el || !grupos?.length) return;
    let g = grupos[0].grupo;
    for (const x of grupos) if ((secs.current[x.grupo]?.offsetTop ?? Infinity) <= el.scrollTop + 24) g = x.grupo;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2 && secs.current[activa]?.offsetTop > el.scrollTop) g = activa;
    if (g !== activa) marcar(g);
  };
  const irA = (g) => { const el = caja.current, s = secs.current[g]; if (el && s) el.scrollTop = s.offsetTop; marcar(g); };
  const faltan = coste > 0 && gemas < coste;
  const elegir = async () => {
    if (!sel || faltan || enCurso.current) return;            // dos toques seguidos no cobran dos veces
    enCurso.current = true; setOcupado(true);
    try { const r = await onElegir(sel); if (r?.ok) { onCerrar(); return; } } catch { /* se queda abierto para reintentar */ }
    enCurso.current = false; setOcupado(false);
  };
  const chip = { fontSize: 11, fontFamily: FD, color: T.t2 };

  return createPortal(
    <div onClick={onCerrar} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 2000, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <Atras cerrar={onCerrar} /><span data-tuto-pausa="" hidden />
      <div role="dialog" aria-modal="true" aria-label={EN ? "Change the dish" : "Cambiar el plato"} data-recetario-cambio onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 520, height: "90vh", display: "flex", flexDirection: "column", background: "linear-gradient(180deg,#1d3a14,#142a0e)", border: "2px solid rgba(255,255,255,0.14)", borderBottom: "none", borderRadius: "22px 22px 0 0", boxSizing: "border-box", animation: "popIn 0.2s ease", color: T.t1 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "16px 14px 10px 16px" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 900, fontFamily: FT }}>{EN ? "Pick another dish" : "Elige otro plato"}</div>
            <div style={{ ...chip, fontSize: 12, marginTop: 3, lineHeight: 1.4 }}>{EN ? "Instead of" : "En lugar de"} <b style={{ color: T.t1 }}>{nomEn(original)}</b></div>
            <div style={{ ...chip, fontSize: 12, marginTop: 2 }}>{EN ? "All around" : "Todos rondan las"} <b style={{ color: T.g1 }}>{kcal} kcal</b> (±25)</div>
          </div>
          <button onClick={onCerrar} aria-label={EN ? "Close" : "Cerrar"} style={{ flex: "0 0 auto", width: 40, height: 40, borderRadius: 14, background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.18)", color: T.t1, fontSize: 18, fontWeight: 900, cursor: "pointer" }}>✕</button>
        </div>
        {!!grupos?.length && (
          <div role="tablist" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 14px 10px", scrollbarWidth: "none", flex: "0 0 auto" }}>
            {grupos.map(({ grupo }) => { const u = GRUPO_UI[grupo], on = activa === grupo; return (
              <button key={grupo} role="tab" aria-selected={on} ref={(n) => { pest.current[grupo] = n; }} onClick={() => irA(grupo)}
                style={{ flex: "0 0 auto", display: "flex", alignItems: "center", gap: 5, padding: "9px 12px", borderRadius: 14, cursor: "pointer", background: on ? u.c + "33" : "rgba(255,255,255,0.05)", border: `1.5px solid ${on ? u.c : "rgba(255,255,255,0.12)"}`, color: on ? u.c : T.t2, fontFamily: FT, fontWeight: 900, fontSize: 12.5, whiteSpace: "nowrap" }}>
                <span style={{ fontSize: 16 }}>{u.ic}</span>{EN ? u.en : u.es}
              </button>); })}
          </div>)}
        <div ref={caja} onScroll={alDeslizar} style={{ position: "relative", flex: 1, minHeight: 0, overflowY: "auto", padding: "0 14px 14px", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>
          {grupos === null && <div style={{ textAlign: "center", padding: "48px 0", color: T.t2, fontFamily: FD, fontSize: 13 }}>{EN ? "Looking for dishes that fit…" : "Buscando platos que encajan…"}</div>}
          {grupos && !grupos.length && <div style={{ textAlign: "center", padding: "48px 16px", color: T.t2, fontFamily: FD, fontSize: 13, lineHeight: 1.5 }}>{EN ? "There's no other dish with these calories that respects your preferences." : "No hay otro plato con estas calorías que respete tus preferencias."}</div>}
          {(grupos || []).map(({ grupo, platos }) => { const u = GRUPO_UI[grupo], n = cuantos[grupo] || PAGINA; return (
            <section key={grupo} ref={(x) => { secs.current[grupo] = x; }} style={{ paddingTop: 6 }}>
              <div style={{ fontFamily: FT, fontWeight: 900, fontSize: 15, color: u.c, padding: "6px 2px 8px" }}>{u.ic} {EN ? u.en : u.es}</div>
              {platos.slice(0, n).map((p) => { const on = sel?.n === p.n; return (
                <button key={p.n} data-plato aria-pressed={on} onClick={() => setSel(on ? null : p)}
                  style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8, padding: "12px 13px", borderRadius: 16, cursor: "pointer", background: on ? "rgba(77,201,122,0.18)" : "rgba(255,255,255,0.05)", border: `2px solid ${on ? T.g1 : "rgba(255,255,255,0.10)"}`, color: T.t1 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0, fontFamily: FT, fontWeight: 800, fontSize: 14, lineHeight: 1.3 }}>{p.favorita ? "📖 " : ""}{nomEn(p.receta.nombre || p.receta.nombre_receta)}</div>
                    <div style={{ flex: "0 0 auto", fontFamily: FT, fontWeight: 900, fontSize: 14, color: on ? T.g1 : T.au1 }}>{on ? "✓ " : ""}{p.kcal} kcal</div>
                  </div>
                  <div style={{ ...chip, marginTop: 5, display: "flex", flexWrap: "wrap", gap: "2px 12px" }}>
                    <span>💪 {p.p} g</span><span>🌾 {p.h} g</span><span>🥑 {p.g} g</span>
                    {p.repe && <span style={{ color: T.t3 }}>{EN ? "already this week" : "ya sale esta semana"}</span>}
                  </div>
                  {on && <div style={{ ...chip, marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.12)", lineHeight: 1.5 }}>{ingredientesDe(p).join(" · ")}</div>}
                </button>); })}
              {platos.length > n && <button onClick={() => setCuantos((c) => ({ ...c, [grupo]: n + PAGINA * 2 }))} style={{ width: "100%", padding: "11px 0", marginBottom: 6, borderRadius: 14, background: "none", border: "1.5px dashed rgba(255,255,255,0.2)", color: T.t2, fontFamily: FT, fontWeight: 800, fontSize: 12.5, cursor: "pointer" }}>{EN ? "See more" : "Ver más"} ({platos.length - n})</button>}
            </section>); })}
        </div>
        {sel && (
          <div style={{ flex: "0 0 auto", padding: "10px 14px calc(14px + env(safe-area-inset-bottom))", borderTop: "1.5px solid rgba(255,255,255,0.12)", background: "#142a0e" }}>
            <button data-elegir-este onClick={elegir} disabled={faltan || ocupado}
              style={{ width: "100%", padding: "15px 10px", borderRadius: 16, border: "none", cursor: faltan ? "default" : "pointer", background: faltan ? "rgba(255,255,255,0.10)" : T.g1, color: faltan ? T.t2 : "#0a2e1a", fontFamily: FT, fontWeight: 900, fontSize: 16, opacity: ocupado ? 0.6 : 1 }}>
              {faltan ? (EN ? `You need ${coste} 💎 and you have ${gemas}` : `Necesitas ${coste} 💎 y tienes ${gemas}`)
                : `${EN ? "Choose this one" : "Elegir este"} · ${coste > 0 ? coste + " 💎" : (EN ? "free" : "gratis")}`}
            </button>
          </div>)}
      </div>
    </div>, document.body);
}
