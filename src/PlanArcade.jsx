// ═══ PLAN ARCADE · piezas de «Editar tu plan» con la estética del selector ═══
// Dos componentes para la pantalla de configuración del paciente estándar,
// con la misma estética que SelectorPrograma.jsx. Nacieron en píxel el 6-sep-2026;
// desde el 1-ene-2027, por orden de Alejandro, van al estilo 3D de Bo (luz arriba,
// canto abajo, letra redonda y nada de máquina recreativa):
//
//   · DistribucionKcal — la tabla de porcentajes por toma (antes en App.jsx con
//     el estilo genérico). La lógica (estado, ajustarToma, total) sigue en
//     PlanConfig; aquí solo se pinta.
//   · AlimentosDescartados — «Alimentos que no quieres»: lista de alimentos que
//     el paciente no quiere o a los que es alérgico, con «+ AÑADIR» que abre una
//     ventana aparte (nombre + sugerencias + no me gusta/alergia).
//
// CÓMO LLEGA AL GENERADOR (sin columna nueva ni SQL): la lista se guarda en
// `patient_config.notas` como dos líneas que el generador YA interpreta
// (gbh_automatizacion.interpretar_notas, el mismo lector que las notas del
// Excel premium):
//     Alimentos rechazados: kiwi, salmón, frutos secos
//     Alergias: marisco
// Las dos alimentan el filtro DURO de rechazados; «Alergias» solo se distingue
// para que el nutricionista lo vea. Las categorías se expanden allí (pescado →
// todos los pescados, lácteos → queso/yogur/nata…). Cualquier otra línea que
// hubiera en `notas` se conserva tal cual (leerDescartes / escribirDescartes).
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Atras } from "./atras.js";
import { aEspana, encima } from "./i18n/capa.js";
import { alergiaEspana, alergiaIdioma } from "./alergiasIdioma.js";
import { enIngles } from "./textosJuegoEn";

const FUENTE = "'Nunito','DM Sans',sans-serif";
/* Volumen de los botones y paneles: luz arriba, canto abajo, como los objetos de Bo. */
const ORO_3D = "linear-gradient(180deg,#FFE28C 0%,#F8C630 46%,#E0A100 100%)";
const CANTO_ORO = "inset 0 1.5px 0 rgba(255,255,255,0.65), 0 4px 0 #8F6200, 0 9px 16px rgba(0,0,0,0.35)";
const PANEL_3D = "linear-gradient(180deg,#17452A 0%,#0E2C1A 55%,#0A2013 100%)";
const BRILLO = "inset 0 1px 0 rgba(255,255,255,0.14), 0 8px 20px rgba(0,0,0,0.35)";
const VERDE = "#7ED957";
const VERDE_OSC = "#2D9B5A";
const ORO = "#F5B800";

// ── Persistencia en `notas` ───────────────────────────────────────────────────
const RE_RECH = /^\s*alimentos rechazados\s*:\s*(.*)$/i;
const RE_ALER = /^\s*alergias?\s*:\s*(.*)$/i;

const _partir = (s) => s.split(/\s*,\s*/).map(x => x.replace(/\.\s*$/, "").trim()).filter(Boolean);

/** {lista:[{nombre,tipo:'gusto'|'alergia'}], resto:'las demás líneas'} */
export function leerDescartes(notas) {
  const lista = [], resto = [];
  String(notas || "").split(/\r?\n/).forEach(linea => {
    let m;
    if ((m = linea.match(RE_RECH))) _partir(m[1]).forEach(n => lista.push({ nombre: n, tipo: "gusto" }));
    else if ((m = linea.match(RE_ALER))) _partir(m[1]).forEach(n => lista.push({ nombre: n, tipo: "alergia" }));
    else if (linea.trim()) resto.push(linea);
  });
  return { lista, resto: resto.join("\n") };
}

/** Recompone `notas`: las líneas ajenas + las dos líneas gestionadas (sin puntos: el
 *  generador corta el segmento en el primer punto). */
export function escribirDescartes(notasPrevias, lista) {
  const { resto } = leerDescartes(notasPrevias);
  const limpio = (n) => String(n || "").replace(/[.\n]/g, " ").replace(/\s+/g, " ").trim();
  const gusto = lista.filter(x => x.tipo !== "alergia").map(x => limpio(x.nombre)).filter(Boolean);
  const alerg = lista.filter(x => x.tipo === "alergia").map(x => limpio(x.nombre)).filter(Boolean);
  const lineas = [];
  if (resto) lineas.push(resto);
  if (gusto.length) lineas.push("Alimentos rechazados: " + gusto.join(", "));
  if (alerg.length) lineas.push("Alergias: " + alerg.join(", "));
  return lineas.join("\n");
}

// Sugerencias: las categorías que el generador sabe expandir van primero.
// En español; en pantalla se dicen en el idioma de quien mira (alergiaIdioma)
const SUGERENCIAS = {
  es: ["pescado", "marisco", "huevo", "lácteos", "lactosa", "gluten", "frutos secos", "cacahuete", "soja", "legumbres",
       "cerdo", "ternera", "pollo", "pavo", "atún", "salmón", "setas", "champiñones", "berenjena", "calabacín", "coliflor",
       "brócoli", "espinacas", "col", "cebolla", "ajo", "pimiento", "tomate", "aguacate", "plátano", "kiwi", "piña",
       "queso", "yogur", "leche", "pan", "arroz", "pasta", "patata", "picante", "cilantro", "apio", "pepino", "sésamo", "mostaza"],
};

const TXT = {
  es: { tit: "Alimentos que no quieres", sub: "Lo que añadas aquí no aparecerá en tu programación: ni el alimento ni las recetas que lo llevan.",
        vacio: "Todavía no has descartado ningún alimento.", anadir: "+ AÑADIR", quitar: "quitar",
        modalTit: "DESCARTAR ALIMENTO", nombre: "Alimento", ph: "Ej.: kiwi, marisco, frutos secos…", gusto: "NO ME GUSTA", alergia: "ALERGIA",
        sugerencias: "Toca una sugerencia o escribe el tuyo", ok: "AÑADIR", volver: "Volver", repetido: "Ya está en la lista", desconocido: "No reconocemos ese alimento. Prueba con otra palabra o toca uno de la lista.",
        etiqAlergia: "alergia", etiqGusto: "no me gusta",
        distReset: "Restablecer recomendado (20/10/30/10/30)", skip: "No haces esta toma" },
  en: { tit: "Foods you don't want", sub: "Anything you add here is kept out of your plan: the food and every recipe that uses it.",
        vacio: "You haven't excluded any food yet.", anadir: "+ ADD", quitar: "remove",
        modalTit: "EXCLUDE A FOOD", nombre: "Food", ph: "E.g.: kiwi, shellfish, nuts…", gusto: "DISLIKE", alergia: "ALLERGY",
        sugerencias: "Tap a suggestion or type your own", ok: "ADD", volver: "Back", repetido: "Already on the list", desconocido: "We don't recognise that food. Try another word or tap one from the list.",
        etiqAlergia: "allergy", etiqGusto: "dislike",
        distReset: "Reset to recommended (20/10/30/10/30)", skip: "Skipped" },
};

const panel = {
  background: PANEL_3D, border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, boxShadow: BRILLO, overflow: "hidden",
};

// ── Tabla de porcentajes por toma ───────────────────────────────────────────
export function DistribucionKcal({ lang = "es", T, TOMAS, dist, ajustarToma, kcalBase, onReset }) {
  const t = TXT[lang] || TXT.es;
  const Btn = ({ delta, dis, k, children }) => (
    <button onClick={() => { if (!dis) ajustarToma(k, delta); }} disabled={dis}
      style={{ width: 42, height: 42, borderRadius: 10, cursor: dis ? "default" : "pointer", flexShrink: 0,
               background: dis ? "rgba(255,255,255,0.05)" : "linear-gradient(180deg,#2F8F52 0%,#1D6337 100%)",
               border: `2px solid ${dis ? "rgba(255,255,255,0.08)" : VERDE_OSC}`,
               color: dis ? "rgba(255,255,255,0.2)" : "#FFFFFF", fontFamily: FUENTE, fontWeight: 900, fontSize: 21,
               boxShadow: dis ? "none" : "inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 0 #0D3A1E, 0 6px 12px rgba(0,0,0,0.3)" }}>
      {children}
    </button>
  );
  return (
    <div>
      <div style={panel}>
        {TOMAS.map((toma, i) => {
          const v = dist[toma.k] || 0;
          const kcal = (kcalBase > 0) ? `${Math.round(kcalBase * v / 100)} kcal` : "";
          return (
            <div key={toma.k} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                                        borderTop: i > 0 ? `1px solid ${VERDE_OSC}55` : "none",
                                        background: v === 0 ? "rgba(255,255,255,0.02)" : "transparent" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, color: v === 0 ? "rgba(255,255,255,0.3)" : "#FFFFFF", fontWeight: 800,
                              fontFamily: "'Nunito',sans-serif" }}>
                  {toma.ic} {toma.label}
                </div>
                <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 12, color: v === 0 ? "rgba(255,255,255,0.3)" : `${VERDE}AA`, marginTop: 4, letterSpacing: "0.02em" }}>
                  {v === 0 ? t.skip : kcal}
                </div>
              </div>
              <Btn delta={-5} dis={v <= 0} k={toma.k}>−</Btn>
              <div style={{ width: 58, textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 20,
                            color: v === 0 ? "rgba(255,255,255,0.3)" : VERDE, }}>
                {v}%
              </div>
              <Btn delta={5} dis={v >= 60} k={toma.k}>+</Btn>
            </div>
          );
        })}
      </div>
      <button onClick={onReset}
        style={{ marginTop: 12, background: "none", border: "none", color: `${VERDE}99`, fontSize: 12, fontWeight: 700,
                 cursor: "pointer", textDecoration: "underline", fontFamily: "'DM Sans',sans-serif" }}>
        {t.distReset}
      </button>
    </div>
  );
}

const idiomaVisto = (lang) => encima() || (lang === "en" ? "en" : "es");

// ── Alimentos que no quieres ────────────────────────────────────────────────
export function AlimentosDescartados({ lang = "es", T, lista, onChange, sfx }) {
  const t = TXT[lang] || TXT.es;
  const [abierto, setAbierto] = useState(false);
  const idioma = idiomaVisto(lang);

  const quitar = (i) => { sfx && sfx("tap"); onChange(lista.filter((_, j) => j !== i)); };
  const anadir = (item) => {
    const n = item.nombre.trim();
    if (!n) return false;
    // Se guarda SIEMPRE en español de España, que es como lo busca el filtro de alergias («cacahuate», «peanut» → «cacahuete»)
    const enEspana = [...new Set(aEspana(n).flatMap(v => alergiaEspana(v, idioma, item.tipo)))];
    if (!enEspana.length) return "desconocido";
    const nuevos = enEspana.filter(v => !lista.some(x => x.nombre.toLowerCase() === v.toLowerCase()));
    if (!nuevos.length) return false;
    sfx && sfx("coin");
    onChange([...lista, ...nuevos.map(nombre => ({ nombre, tipo: item.tipo }))]);
    return true;
  };

  return (
    <div>
      <div style={{ ...panel, padding: "12px 12px 10px" }}>
        {lista.length === 0 ? (
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", fontFamily: "'DM Sans',sans-serif", padding: "4px 2px 8px" }}>
            {t.vacio}
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            {lista.map((x, i) => {
              const al = x.tipo === "alergia";
              return (
                <div key={x.nombre + i}
                  style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(0,0,0,0.28)",
                           border: `2px solid ${al ? "#FF4B4B" : VERDE_OSC}`, borderRadius: 10, padding: "7px 8px 7px 10px" }}>
                  <span style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 13, color: al ? "#FF8A80" : VERDE, lineHeight: 1.3 }}>
                    {al ? "⚠ " : "🚫 "}{alergiaIdioma(x.nombre, idioma)}
                  </span>
                  <button onClick={() => quitar(i)} aria-label={t.quitar}
                    style={{ background: "transparent", border: "none", color: "#FF8A80", fontFamily: FUENTE, fontWeight: 900, fontSize: 15,
                             cursor: "pointer", padding: "2px 2px" }}>✕</button>
                </div>
              );
            })}
          </div>
        )}
        <button onClick={() => { sfx && sfx("tap"); setAbierto(true); }}
          style={{ width: "100%", fontFamily: FUENTE, fontWeight: 900, fontSize: 15, color: "#2A1E00", background: ORO_3D,
                   border: "none", borderRadius: 16, padding: "13px 12px", cursor: "pointer", boxShadow: CANTO_ORO }}>
          {t.anadir}
        </button>
      </div>
      {abierto && <VentanaAnadir lang={lang} T={T} onAnadir={anadir} onClose={() => setAbierto(false)} sfx={sfx} />}
    </div>
  );
}

// ── La ventana aparte para añadir uno ───────────────────────────────────────
function VentanaAnadir({ lang, T, onAnadir, onClose, sfx }) {
  const t = TXT[lang] || TXT.es;
  const idioma = idiomaVisto(lang);
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("gusto");
  const [aviso, setAviso] = useState("");
  const inp = useRef(null);

  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => inp.current && inp.current.focus(), 50);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const confirmar = () => {
    if (!nombre.trim()) { inp.current && inp.current.focus(); return; }
    const ok = onAnadir({ nombre, tipo });
    if (ok !== true) { setAviso(ok === "desconocido" ? t.desconocido : t.repetido); sfx && sfx("error"); return; }
    setNombre(""); setAviso("");
    // se queda abierta para poder añadir varios seguidos; «Volver» cierra
    inp.current && inp.current.focus();
  };

  const filtro = nombre.trim().toLowerCase();
  const sugeridas = SUGERENCIAS.es.map(s => alergiaIdioma(s, idioma)).filter(s => !filtro || s.includes(filtro) || aEspana(filtro).some(v => s.includes(v))).slice(0, 14);

  const cuerpo = (
    <div onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.78)", display: "flex",
               alignItems: "flex-end", justifyContent: "center", }}><Atras cerrar={onClose}/>
      <div onClick={e => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 480, maxHeight: "92vh", overflowY: "auto", background: PANEL_3D, border: "1px solid rgba(255,255,255,0.14)", borderBottom: "none", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 -14px 40px rgba(0,0,0,0.5)",
                 borderRadius: "26px 26px 0 0", padding: "18px 16px max(16px, env(safe-area-inset-bottom))",
                 fontFamily: "'DM Sans',sans-serif", color: "#FFFFFF" }}>
        <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 19, color: "#FF4B4B", textAlign: "center", lineHeight: 1.3 }}>
          {t.modalTit}
        </div>

        <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 13, color: VERDE, marginTop: 16, marginBottom: 6 }}>{t.nombre}</div>
        <input ref={inp} value={nombre} maxLength={40} placeholder={t.ph}
          onChange={e => { setNombre(e.target.value); setAviso(""); }}
          onKeyDown={e => { if (e.key === "Enter") confirmar(); }}
          style={{ width: "100%", boxSizing: "border-box", background: "rgba(0,0,0,0.28)", border: "1.5px solid rgba(143,224,163,0.28)", borderRadius: 10,
                   padding: "12px 12px", color: "#FFFFFF", fontSize: 15, fontWeight: 700, fontFamily: "'Nunito',sans-serif", outline: "none" }} />
        {aviso && <div style={{ fontSize: 11.5, color: "#FFB74D", fontWeight: 700, marginTop: 6 }}>⚠️ {aviso}</div>}

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {[["gusto", t.gusto, VERDE], ["alergia", t.alergia, "#FF8A80"]].map(([k, etiq, col]) => {
            const sel = tipo === k;
            return (
              <button key={k} onClick={() => { setTipo(k); sfx && sfx("step"); }}
                style={{ flex: 1, fontFamily: FUENTE, fontWeight: 900, fontSize: 13, padding: "10px 6px", borderRadius: 10, cursor: "pointer",
                         background: sel ? "rgba(0,0,0,0.32)" : "transparent", color: sel ? col : "rgba(255,255,255,0.35)",
                         border: `2px solid ${sel ? col : "rgba(255,255,255,0.15)"}` }}>
                {k === "gusto" ? "🚫 " : "⚠ "}{etiq}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", marginTop: 14, marginBottom: 6 }}>{t.sugerencias}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxHeight: 108, overflowY: "auto" }}>
          {sugeridas.map(s => (
            <button key={s} onClick={() => { setNombre(s); setAviso(""); sfx && sfx("step"); }}
              style={{ background: "rgba(0,0,0,0.28)", border: "1.5px solid rgba(143,224,163,0.28)", color: "#FFFFFF", borderRadius: 8,
                       padding: "6px 9px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Nunito',sans-serif" }}>
              {s}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button onClick={() => { sfx && sfx("tap"); onClose(); }}
            style={{ flex: 1, fontFamily: FUENTE, fontWeight: 900, fontSize: 15, color: "#FFFFFF", background: "transparent",
                     border: "2px solid rgba(255,255,255,0.25)", borderRadius: 10, padding: "12px 8px", cursor: "pointer" }}>
            ◀ {t.volver}
          </button>
          <button onClick={confirmar}
            style={{ flex: 2, fontFamily: FUENTE, fontWeight: 900, fontSize: 15, color: "#2A1E00", background: ORO_3D, border: "none",
                     borderRadius: 10, padding: "12px 8px", cursor: "pointer", boxShadow: CANTO_ORO }}>
            {t.ok}
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(cuerpo, document.body) : cuerpo;
}

// ── Aviso de semana nueva, arriba del todo de la pestaña Plan ────────────────
// Solo para el estándar y solo cuando el candado semanal está abierto: que el
// paciente vea al entrar que ya puede hacerse la semana nueva, sin bajar hasta
// el final (Alejandro, 6-sep-2026). `onGenerar` abre «Editar tu plan», cuyo
// botón «Guardar y generar plan» lanza la programación.
export function BannerSemanaNueva({ lang = "es", T, tienePlan, onGenerar, sfx, deDos = null }) {
  const L = lang === "en" ? "en" : "es";
  const tit = tienePlan
    ? (L === "en" ? "NEW WEEK UNLOCKED!" : "¡NUEVA SEMANA DESBLOQUEADA!")
    : (L === "en" ? "YOUR PLAN IS WAITING" : "TU PROGRAMACIÓN TE ESPERA");
  const sub = deDos
    ? (L === "en" ? `It comes out the same for you and ${deDos}, each with your own portion.` : `Os sale la misma a ${deDos} y a ti, cada uno con su ración.`)
    : tienePlan
    ? (L === "en" ? "Choose your programme and generate this week's plan." : "Elige tu programación y genera el plan de esta semana.")
    : (L === "en" ? "Set your preferences and generate your first plan." : "Define tus preferencias y genera tu primer plan.");
  return (
    <div style={{ margin: "8px 16px 4px", background: PANEL_3D, border: "1.5px solid rgba(248,198,48,0.55)", borderRadius: 20,
                  boxShadow: `0 0 16px ${ORO}44`, padding: "12px 12px 12px 14px", display: "flex", alignItems: "center", gap: 12, }}>
      <div style={{ fontSize: 26, flexShrink: 0, lineHeight: 1 }}>✨</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 15, color: ORO, lineHeight: 1.3 }}>{tit}</div>
        <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.65)", fontFamily: "'DM Sans',sans-serif", marginTop: 3, lineHeight: 1.35 }}>{sub}</div>
      </div>
      <button onClick={() => { sfx && sfx("coin"); onGenerar && onGenerar(); }}
        style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 13, color: "#2A1E00", background: ORO_3D, border: "none", borderRadius: 16,
                 padding: "11px 10px", cursor: "pointer", whiteSpace: "nowrap", boxShadow: CANTO_ORO, flexShrink: 0 }}>
        {L === "en" ? "GENERATE ▶" : "GENERAR ▶"}
      </button>
    </div>
  );
}

// ═══ Resto de «Editar tu plan» con la misma gama (6-sep-2026, «homogeneiza el
// estilo») ═══════════════════════════════════════════════════════════════════
export const LETRA_BO = FUENTE;

// Cabecera de la pantalla: emoji, título en píxel dorado, subtítulo.
export function CabeceraPlan({ lang = "es", primeraVez }) {
  const L = lang === "en" ? "en" : "es";
  const tit = primeraVez ? (L === "en" ? "SET UP YOUR PLAN" : "DEFINE TU PLAN") : (L === "en" ? "EDIT YOUR PLAN" : "EDITAR TU PLAN");
  const sub = L === "en" ? "Tell us your preferences so we can build your weekly plan" : "Cuéntanos tus preferencias para crear tu programación semanal";
  return (
    <div style={{ padding: "18px 16px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 34, marginBottom: 8 }}>🥗</div>
      <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: "min(21px, 5.6vw)", color: ORO, lineHeight: 1.3, padding: "0 8px" }}>{tit}</div>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", fontFamily: "'DM Sans',sans-serif", marginTop: 6, lineHeight: 1.3 }}>{sub}</div>
    </div>
  );
}

// Píldora del total de porcentajes (cabecera de la sección 2).
export function PillTotal({ lang = "es", total }) {
  const ok = total === 100;
  const L = lang === "en" ? "en" : "es";
  const txt = ok ? "✓ 100%"
    : (L === "en" ? `${total}% · ${total > 100 ? `remove ${total - 100}` : `add ${100 - total}`}`
                  : `${total}% · ${total > 100 ? `sobran ${total - 100}` : `faltan ${100 - total}`}`);
  return (
    <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 13, color: ok ? VERDE : "#FFB74D", background: "rgba(0,0,0,0.28)",
                  border: `2px solid ${ok ? VERDE_OSC : "rgba(255,183,77,0.6)"}`, borderRadius: 10, padding: "7px 10px",
                  whiteSpace: "nowrap" }}>
      {txt}
    </div>
  );
}

// Sección 3: ¿cuántas veces cocinas? — rejilla 2×2 de fichas.
export function PatronCocina({ lang = "es", T, opciones, valor, onChange, sfx }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {opciones.map(p => {
        const sel = valor === p.v;
        return (
          <button key={p.v} onClick={() => { sfx && sfx("step"); onChange(p.v); }}
            style={{ background: PANEL_3D, border: `2px solid ${sel ? ORO : "rgba(255,255,255,0.10)"}`, borderRadius: 18, padding: "12px 8px",
                     cursor: "pointer", textAlign: "center", boxShadow: sel ? `0 0 14px ${ORO}55` : "none", position: "relative" }}>
          {sel && <div aria-hidden="true" style={{ position: "absolute", right: 8, top: 8, width: 22, height: 22, borderRadius: 11, background: ORO_3D, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7), 0 2px 5px rgba(0,0,0,0.4)", color: "#3A2A00", fontFamily: FUENTE, fontWeight: 900, fontSize: 13, lineHeight: "22px", textAlign: "center" }}>✓</div>}
            <div style={{ fontSize: 24, marginBottom: 6 }}>{p.ic}</div>
            <div style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 13, color: sel ? ORO : VERDE, lineHeight: 1.3 }}>{p.label}</div>
            <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.5)", marginTop: 4, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.3 }}>{p.sub}</div>
          </button>
        );
      })}
    </div>
  );
}

// Sección 5: recordatorios de suplementación/medicación (la lógica sigue en PlanConfig).
export function Recordatorios({ lang = "es", T, recs, setRecs, max, horaOk, iconos, aMedias, sfx }) {
  const L = lang === "en" ? "en" : "es";
  const campo = (extra) => ({ background: "rgba(0,0,0,0.28)", border: "1.5px solid rgba(143,224,163,0.28)", borderRadius: 10, padding: "10px 12px",
                              color: "#FFFFFF", fontSize: 13.5, fontWeight: 700, fontFamily: "'Nunito',sans-serif", outline: "none", ...extra });
  return (
    <div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {recs.map((r, i) => (
          <div key={i} style={{ ...panel, border: `2px dashed ${ORO}`, boxShadow: "none", padding: "10px 12px" }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input value={r.nombre} maxLength={40}
                placeholder={L === "en" ? "Name (e.g. Creatine 5g)" : "Nombre (ej: Creatina 5g)"}
                onChange={e => setRecs(rs => rs.map((x, j) => j === i ? { ...x, nombre: e.target.value } : x))}
                style={campo({ flex: 1, minWidth: 0 })} />
              <button onClick={() => { sfx && sfx("tap"); setRecs(rs => rs.filter((_, j) => j !== i)); }} aria-label={enIngles() ? "remove" : "quitar"}
                style={{ width: 42, flexShrink: 0, background: "rgba(0,0,0,0.28)", border: "2px solid #FF4B4B", borderRadius: 10,
                         color: "#FF8A80", fontFamily: FUENTE, fontWeight: 900, fontSize: 16, cursor: "pointer" }}>✕</button>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
              {["Suplemento", "Medicación"].map(tp => {
                const sel = r.tipo === tp;
                return (
                  <button key={tp} onClick={() => { sfx && sfx("step"); setRecs(rs => rs.map((x, j) => j === i ? { ...x, tipo: tp } : x)); }}
                    style={{ flex: 1, background: sel ? "rgba(0,0,0,0.32)" : "transparent", border: `2px solid ${sel ? ORO : "rgba(255,255,255,0.15)"}`,
                             borderRadius: 10, padding: "8px 4px", cursor: "pointer", fontFamily: FUENTE, fontWeight: 900, fontSize: 11.5,
                             color: sel ? ORO : "rgba(255,255,255,0.35)", lineHeight: 1.3 }}>
                    {(iconos && iconos[tp]) || ""} {L === "en" ? (tp === "Medicación" ? "MEDICATION" : "SUPPLEMENT") : tp.toUpperCase()}
                  </button>
                );
              })}
              <input type="time" value={r.hora}
                onChange={e => setRecs(rs => rs.map((x, j) => j === i ? { ...x, hora: e.target.value } : x))}
                style={campo({ width: 108, flexShrink: 0, padding: "8px 10px", fontWeight: 800, colorScheme: "dark",
                               border: `2px solid ${horaOk(r.hora) ? VERDE_OSC : "rgba(255,183,77,0.7)"}` })} />
            </div>
          </div>
        ))}
        {recs.length < max && (
          <button onClick={() => { sfx && sfx("tap"); setRecs(rs => [...rs, { nombre: "", tipo: "Suplemento", hora: "" }]); }}
            style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 15, color: "#2A1E00", background: ORO_3D, border: "none", borderRadius: 16,
                     padding: "12px 12px", cursor: "pointer", boxShadow: CANTO_ORO }}>
            {L === "en" ? "+ ADD REMINDER" : "+ AÑADIR RECORDATORIO"} ({recs.length}/{max})
          </button>
        )}
      </div>
      {aMedias && (
        <div style={{ marginTop: 8, fontSize: 11.5, color: "#FFB74D", fontWeight: 700, fontFamily: "'DM Sans',sans-serif" }}>
          ⚠️ {L === "en" ? "Complete name AND time on every reminder (or remove it)." : "Completa nombre Y hora en cada recordatorio (o elimínalo)."}
        </div>
      )}
    </div>
  );
}

// Botones finales: guardar/generar (dorado, píxel) y cancelar.
export function BotonesGuardar({ lang = "es", T, onGuardar, guardando, total, aMedias, generaAlGuardar, primeraVez, onCancelar, sfx }) {
  const L = lang === "en" ? "en" : "es";
  const listo = total === 100 && !aMedias && !guardando;
  const txt = guardando ? (L === "en" ? "GENERATING…" : "GENERANDO…")
    : total !== 100 ? (L === "en" ? "MUST TOTAL 100%" : "DEBE SUMAR 100%")
    : aMedias ? (L === "en" ? "FINISH REMINDERS" : "COMPLETA LOS RECORDATORIOS")
    : generaAlGuardar ? (L === "en" ? "SAVE & GENERATE ▶" : "GUARDAR Y GENERAR ▶")
    : (L === "en" ? "SAVE MY PLAN" : "GUARDAR MI PLAN");
  return (
    <div style={{ padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 12 }}>
      <button onClick={() => { if (!listo) return; sfx && sfx("coin"); onGuardar(); }} disabled={!listo}
        style={{ fontFamily: FUENTE, fontWeight: 900, fontSize: 18, color: listo ? "#2A1E00" : "rgba(255,255,255,0.3)",
                 background: listo ? ORO_3D : "rgba(255,255,255,0.06)", border: listo ? "none" : "2px solid rgba(255,255,255,0.1)",
                 borderRadius: 14, padding: "18px 16px", cursor: listo ? "pointer" : "default",
                 boxShadow: listo ? CANTO_ORO : "none", lineHeight: 1.3 }}>
        {txt}
      </button>
      {!primeraVez && (
        <button onClick={() => { sfx && sfx("tap"); onCancelar && onCancelar(); }}
          style={{ background: "none", border: "none", color: "rgba(255,255,255,0.45)", fontFamily: FUENTE, fontWeight: 900, fontSize: 13, cursor: "pointer", padding: 6 }}>
          ◀ {L === "en" ? "CANCEL" : "CANCELAR"}
        </button>
      )}
    </div>
  );
}
