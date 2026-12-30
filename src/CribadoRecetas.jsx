// «🎯 Encuentra tu plato»: cribado por kcal y orden por macros de una categoría del recetario completo
// (3-dic-2026, anexo 5 de MAESTRO-2026-1685, por orden de Alejandro: «visualmente estético e interactivo,
// fácil de guiarse uno mismo y ágil»). Pinta de 24 en 24 (y sigue sola al llegar al final): una categoría
// tiene hasta ~2.300 recetas y pintarlas todas de golpe era lo que la hacía lenta.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { encima } from "./i18n/capa.js";
import { tramosDe, rangoTramo, ORDENES, ORDEN_DEFECTO, contarTramos, cribar, repartoMacros,
  TOMAS, filtrarToma, contarTomas } from "./recetarioFiltros";

const TANDA = 24;
export const COLOR_MACRO = { p: "#64B5F6", h: "#FFD54F", g: "#F48FB1" };
const NOMBRE_MACRO = { p: { es: "proteína", en: "protein" }, h: { es: "hidratos", en: "carbs" }, g: { es: "grasa", en: "fat" } };

const rgba = (hex, a) => {
  const h = String(hex || "#ffffff").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// Barra fina con el reparto de kcal de la receta (proteína · hidratos · grasa). La usa también la tarjeta.
export function BarraMacros({ rec, alto = 5, resalta = null }) {
  const m = repartoMacros(rec);
  if (!m.p && !m.h && !m.g) return null;
  return (
    <div data-cr="barra" style={{ display: "flex", height: alto, borderRadius: alto, overflow: "hidden", background: "rgba(255,255,255,0.06)" }}>
      {["p", "h", "g"].map((k) => (
        <div key={k} style={{ width: `${m[k]}%`, background: COLOR_MACRO[k], opacity: resalta && resalta !== k ? 0.35 : 1, transition: "opacity .2s" }} />
      ))}
    </div>
  );
}

const Paso = ({ n, children, T }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
    <div style={{ width: 18, height: 18, borderRadius: 9, background: rgba(T.au1, 0.18), border: `1px solid ${rgba(T.au1, 0.5)}`,
      color: T.au1, fontSize: 10.5, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n}</div>
    <div style={{ fontSize: 11, color: T.au1, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.09em" }}>{children}</div>
  </div>
);

// `conToma` (búsqueda por ingrediente, anexo 6): paso previo «¿Para qué comida?», porque los resultados mezclan
// desayunos y platos; los tramos de kcal siguen a la comida elegida. `titulo` sustituye a «Encuentra tu plato».
export function CribadoRecetas({ recetas, cat, lang, T, renderCard, conToma = false, titulo = null }) {
  const en = lang === "en";
  const [toma, setToma] = useState(null);
  const tramos = useMemo(() => tramosDe(toma === "desayuno" ? "desayuno" : cat.id), [cat.id, toma]);
  const [tramo, setTramo] = useState(null);
  const [orden, setOrden] = useState(ORDEN_DEFECTO);
  const [vis, setVis] = useState(TANDA);
  const [panelFuera, setPanelFuera] = useState(false);
  const panelRef = useRef(null), finRef = useRef(null);
  const color = cat.color || T.g1;

  const cuentasToma = useMemo(() => (conToma ? contarTomas(recetas) : null), [recetas, conToma]);
  const base = useMemo(() => filtrarToma(recetas, conToma ? toma : null), [recetas, toma, conToma]);
  const cuentas = useMemo(() => contarTramos(base, tramos), [base, tramos]);
  const lista = useMemo(() => cribar(base, tramos, tramo, orden), [base, tramos, tramo, orden]);
  const ord = ORDENES.find((o) => o.id === orden) || ORDENES[0];
  const tSel = tramos.find((t) => t.id === tramo);
  const tmSel = TOMAS.find((x) => x.id === toma);
  useEffect(() => { setVis(TANDA); }, [tramo, orden, base]);
  const elegirToma = (id) => { setToma(id); setTramo(null); };   // los cortes de kcal cambian con la comida
  const nPaso = conToma ? 1 : 0;

  // La barra resumen aparece cuando el panel sale de la pantalla; tocarla vuelve a él.
  useEffect(() => {
    const el = panelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPanelFuera(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // Al acercarse al final, la siguiente tanda se pinta sola (el botón queda por si el navegador no observa).
  useEffect(() => {
    const el = finRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis((v) => Math.min(v + TANDA, lista.length)); },
      { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [lista.length, vis]);

  const volverAlPanel = () => panelRef.current && panelRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  const quitar = () => { setToma(null); setTramo(null); setOrden(ORDEN_DEFECTO); };
  const hayFiltro = toma || tramo || orden !== ORDEN_DEFECTO;
  const resumen = `${tmSel ? `${tmSel.icon} ${en ? tmSel.en : tmSel.es} · ` : ""}${tSel ? `${tSel.icon} ${rangoTramo(tSel)} kcal · ` : ""}${ord.icon} ${en ? ord.en : ord.es}`;
  const chip = (activo, extra) => ({
    borderRadius: 14, cursor: "pointer", fontFamily: "'Nunito',sans-serif", transition: "all .15s",
    background: activo ? rgba(color, 0.28) : "rgba(255,255,255,0.04)",
    border: `1.5px solid ${activo ? color : "rgba(255,255,255,0.10)"}`,
    boxShadow: activo ? `0 0 0 3px ${rgba(color, 0.15)}` : "none", color: T.wh, ...extra,
  });

  return (
    <div data-cr="raiz">
      {/* hueco de altura 0: la barra aparece sin empujar la lista */}
      <div style={{ position: "sticky", top: 8, zIndex: 5, height: 0 }}>
      {panelFuera && (
        <button data-cr="mini" onClick={volverAlPanel} style={{
          position: "absolute", left: 0, right: 0, top: 0, padding: "9px 14px", borderRadius: 14,
          background: "rgba(11,26,17,0.95)", border: `1.5px solid ${rgba(color, 0.6)}`,
          color: T.wh, fontSize: 12, fontWeight: 800, fontFamily: "'Nunito',sans-serif", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>🎯 {resumen} · <b style={{ color }}>{lista.length}</b></span>
          <span style={{ color: T.au1, flexShrink: 0 }}>{en ? "Change ▴" : "Cambiar ▴"}</span>
        </button>
      )}
      </div>

      <div ref={panelRef} data-cr="panel" style={{ background: `linear-gradient(160deg, ${rgba(color, 0.14)}, rgba(255,255,255,0.02))`,
        border: `1.5px solid ${rgba(color, 0.35)}`, borderRadius: 18, padding: "14px 13px 12px", marginBottom: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: T.wh, fontFamily: "'Nunito',sans-serif", marginBottom: 2 }}>
          🎯 {titulo || (en ? "Find your dish" : "Encuentra tu plato")}</div>
        <div style={{ fontSize: 11.5, color: T.t2, fontFamily: "'DM Sans',sans-serif", marginBottom: 12, lineHeight: 1.4 }}>
          {conToma
            ? (en ? "Pick the meal, how many calories and what matters most to you. Tap again to undo." : "Elige para qué comida, cuántas calorías y qué te importa más. Toca otra vez para quitarlo.")
            : (en ? "Pick how many calories and what matters most to you. Tap again to undo." : "Elige cuántas calorías y qué te importa más. Toca otra vez para quitarlo.")}</div>

        {conToma && (<>
          <Paso n={1} T={T}>{en ? "Which meal?" : "¿Para qué comida?"}</Paso>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6, marginBottom: 14 }}>
            {TOMAS.map((x) => {
              const n = cuentasToma[x.id] || 0, act = toma === x.id;
              return (
                <button key={x.id} data-cr={`toma-${x.id}`} data-n={n} disabled={!n} onClick={() => elegirToma(act ? null : x.id)}
                  style={chip(act, { padding: "9px 6px", opacity: n ? 1 : 0.35, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 })}>
                  <span style={{ fontSize: 17 }}>{x.icon}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 900, lineHeight: 1.15, textAlign: "left" }}>{en ? x.en : x.es}</span>
                  <span style={{ fontSize: 10, fontWeight: 900, color: act ? T.wh : color }}>{n}</span>
                </button>
              );
            })}
          </div>
        </>)}

        <Paso n={nPaso + 1} T={T}>{en ? "Calories per serving" : "Calorías por ración"}</Paso>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginBottom: 14 }}>
          {tramos.map((t) => {
            const n = cuentas[t.id] || 0, act = tramo === t.id;
            return (
              <button key={t.id} data-cr={`tramo-${t.id}`} data-n={n} disabled={!n} onClick={() => setTramo(act ? null : t.id)}
                style={chip(act, { padding: "8px 2px 7px", opacity: n ? 1 : 0.35, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 })}>
                <span style={{ fontSize: 19, lineHeight: 1.1 }}>{t.icon}</span>
                <span style={{ fontSize: 11, fontWeight: 900 }}>{en ? t.en : t.es}</span>
                <span style={{ fontSize: 9.5, color: act ? T.wh : T.t2, fontFamily: "'DM Sans',sans-serif" }}>{rangoTramo(t)}</span>
                <span style={{ fontSize: 9.5, fontWeight: 900, color: act ? T.wh : color, marginTop: 2 }}>{n}</span>
              </button>
            );
          })}
        </div>

        <Paso n={nPaso + 2} T={T}>{en ? "What matters most?" : "¿Qué priorizas?"}</Paso>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${en && encima() ? 2 : 3}, minmax(0, 1fr))`, gap: 6, marginBottom: 9 }}>
          {ORDENES.map((o) => {
            const act = orden === o.id;
            return (
              <button key={o.id} data-cr={`orden-${o.id}`} onClick={() => setOrden(act && o.id !== ORDEN_DEFECTO ? ORDEN_DEFECTO : o.id)}
                style={chip(act, { padding: "8px 4px", fontSize: 11.5, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 })}>
                <span style={{ fontSize: 14 }}>{o.icon}</span><span>{en ? o.en : o.es}</span>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.4, minHeight: 15, display: "flex", alignItems: "center", gap: 6 }}>
          {ord.macro && <span style={{ width: 9, height: 9, borderRadius: 3, background: COLOR_MACRO[ord.macro], flexShrink: 0 }} />}
          <span>{en ? ord.pistaEn : ord.pistaEs}</span>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 10, paddingTop: 9, borderTop: "1px solid rgba(255,255,255,0.07)", alignItems: "center", flexWrap: "wrap" }}>
          {["p", "h", "g"].map((k) => (
            <span key={k} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: T.t2, fontFamily: "'DM Sans',sans-serif" }}>
              <span style={{ width: 14, height: 5, borderRadius: 3, background: COLOR_MACRO[k] }} />{NOMBRE_MACRO[k][en ? "en" : "es"]}</span>
          ))}
          <span style={{ fontSize: 10, color: T.t3, fontFamily: "'DM Sans',sans-serif" }}>{en ? "· share of calories" : "· reparto de las kcal"}</span>
        </div>
      </div>

      <div data-cr="cuenta" data-n={lista.length} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 }}>
        <div style={{ fontSize: 12, color: T.t2, fontFamily: "'DM Sans',sans-serif" }}>
          <b style={{ color: T.wh, fontSize: 14 }}>{lista.length}</b> {en ? "recipes" : "recetas"}{hayFiltro ? ` · ${resumen}` : ""}</div>
        {hayFiltro && <button data-cr="quitar" onClick={quitar} style={{ background: "none", border: "none", color: T.au1, fontSize: 12, fontWeight: 900,
          cursor: "pointer", fontFamily: "'Nunito',sans-serif", flexShrink: 0 }}>✕ {en ? "Clear" : "Quitar filtros"}</button>}
      </div>

      {lista.length === 0 ? (
        <div style={{ textAlign: "center", padding: "30px 10px" }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>🔎</div>
          <div style={{ fontSize: 13, color: T.t2, fontFamily: "'DM Sans',sans-serif", marginBottom: 12 }}>{en ? "Nothing in this range" : "Nada en este tramo"}</div>
          <button onClick={quitar} style={chip(true, { padding: "8px 16px", fontSize: 12, fontWeight: 900 })}>{en ? "See all" : "Ver todas"}</button>
        </div>
      ) : (
        <div data-cr="lista" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {lista.slice(0, vis).map((rec) => renderCard(rec, ord.macro
            ? { macro: ord.macro, color: COLOR_MACRO[ord.macro], texto: `${Math.round(repartoMacros(rec)[ord.macro])} % ${NOMBRE_MACRO[ord.macro][en ? "en" : "es"]}` }
            : null))}
          {vis < lista.length && (
            <button ref={finRef} data-cr="mas" onClick={() => setVis((v) => v + TANDA)} style={chip(false, {
              padding: "12px", fontSize: 12.5, fontWeight: 900, color: T.au1, border: `1.5px dashed ${rgba(T.au1, 0.4)}` })}>
              {en ? `Show ${Math.min(TANDA, lista.length - vis)} more · ${lista.length - vis} left` : `Ver ${Math.min(TANDA, lista.length - vis)} más · quedan ${lista.length - vis}`}
            </button>
          )}
          {vis >= lista.length && lista.length > TANDA && (
            <button onClick={volverAlPanel} style={{ background: "none", border: "none", color: T.t2, fontSize: 12, padding: 10, cursor: "pointer",
              fontFamily: "'Nunito',sans-serif" }}>{en ? "That's all · back to filters ▴" : "Eso es todo · volver a los filtros ▴"}</button>
          )}
        </div>
      )}
    </div>
  );
}
