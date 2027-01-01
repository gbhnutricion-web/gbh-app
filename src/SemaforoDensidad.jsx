// ═══ SEMÁFORO DE DENSIDAD CALÓRICA · Bo de policía ═══════════════════════════
// Pantalla que abre «Configura tu plan» (paciente estándar) para elegir la
// densidad calórica de las recetas de su programación. Bo, vestido de policía
// (accesorio `policia` de boBola.js, con el color del paciente), está junto a un
// semáforo con volumen y tres luces que son botones. Al tocar una, Bo
// explica qué platos tendrá la programación; el botón de abajo la confirma y
// devuelve al organizador con la elección hecha.
//
// Luz → valor que lee el generador (gbh_automatizacion._densidad_de_texto, vía
// interpretar_notas sobre patient_config.notas):
//   🟢 verde    → «baja-media»: solo platos de densidad baja y media (más volumen)
//   🟡 amarillo → «todas»: sin línea en las notas; las tres densidades (por defecto)
//   🔴 rojo     → «media-alta»: solo platos de densidad media y alta (menos volumen)
// Mismos colores que el semáforo del PDF de la programación (baja verde, alta roja).
//
// La elección vive en UNA línea de notas, «Densidad calórica: media-alta», sin
// puntos (el generador corta segmentos en el primer punto). Las demás líneas se
// conservan, como hacen leerDescartes/escribirDescartes (PlanArcade.jsx).
//
// Pedido por Alejandro el 1-nov-2026 («tu avatar vestido de policía al lado de
// un semáforo interactivo con tres botones rojo amarillo y verde»).
import React, { useState, useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { Atras } from "./atras.js";

const FUENTE = "'Nunito','DM Sans',sans-serif";

// ── La línea de notas ─────────────────────────────────────────────────────────
const RE_DENS = /^\s*densidad\s+cal[oó]rica\s*:\s*(media-alta|baja-media)\s*$/i;

/** 'media-alta' · 'baja-media' · 'todas' a partir de patient_config.notas. */
export function leerDensidad(notas) {
  for (const linea of String(notas || "").split(/\r?\n/)) {
    const m = linea.match(RE_DENS);
    if (m) return m[1].toLowerCase();
  }
  return "todas";
}

/** Recompone `notas`: las líneas ajenas + la línea de densidad (ninguna si es «todas»). */
export function escribirDensidad(notasPrevias, valor) {
  const resto = String(notasPrevias || "").split(/\r?\n/).filter(l => l.trim() && !RE_DENS.test(l));
  if (valor === "media-alta" || valor === "baja-media") resto.push("Densidad calórica: " + valor);
  return resto.join("\n");
}

// ── Las tres luces ────────────────────────────────────────────────────────────
export const LUCES = [
  { v: "media-alta", luz: "rojo", on: "#FF4B4B", off: "#4A1414", brillo: "#FFB3B3",
    nombre: { es: "MEDIA-ALTA", en: "MEDIUM-HIGH" },
    corto:  { es: "Más energía en menos volumen", en: "More energy in less volume" },
    grito:  { es: "¡ALTO AHÍ! 🚨", en: "STOP RIGHT THERE! 🚨" },
    texto:  { es: "Con la luz roja tu programación lleva solo platos de densidad media y alta: concentran la energía en menos volumen. Llegas a tus calorías sin acabar lleno. Es tu luz si te llenas enseguida, entrenas mucho o te cuesta terminarte el plan.",
              en: "With the red light your plan only has medium and high density dishes: they pack the energy into less volume. You reach your calories without feeling stuffed. It's your light if you fill up quickly, train a lot or struggle to finish your plan." } },
  { v: "todas", luz: "amarillo", on: "#FFD23F", off: "#4A3C0E", brillo: "#FFF1B0",
    nombre: { es: "EQUILIBRADA", en: "BALANCED" },
    corto:  { es: "Las tres densidades · máxima variedad", en: "All three densities · most variety" },
    grito:  { es: "¡PRECAUCIÓN… DE LA BUENA! ⚠️", en: "CAUTION… THE GOOD KIND! ⚠️" },
    texto:  { es: "Con la luz ámbar mezclas las tres densidades: unos días platos con mucho volumen y otros más concentrados. Es la que tiene más variedad de recetas y la recomendada si no pasas hambre ni te cuesta llegar a tus calorías.",
              en: "With the amber light you mix all three densities: some days high-volume dishes, other days more concentrated ones. It has the widest choice of recipes and it's the recommended one if you're not hungry and reach your calories easily." } },
  { v: "baja-media", luz: "verde", on: "#3DDC6B", off: "#123D20", brillo: "#B8F5C8",
    nombre: { es: "BAJA-MEDIA", en: "LOW-MEDIUM" },
    corto:  { es: "Mucho volumen, pocas calorías por bocado", en: "Lots of volume, few calories per bite" },
    grito:  { es: "¡LUZ VERDE A LLENAR EL PLATO! 🟢", en: "GREEN LIGHT TO FILL YOUR PLATE! 🟢" },
    texto:  { es: "Con la luz verde tu programación lleva solo platos de densidad baja y media: mucho volumen y pocas calorías por bocado, platos con más verdura y agua. Comes más cantidad y te sacias antes. Es tu luz si sueles quedarte con hambre.",
              en: "With the green light your plan only has low and medium density dishes: lots of volume and few calories per bite, dishes with more vegetables and water. You eat more food and feel full sooner. It's your light if you often end up hungry." } },
];

const TXT = {
  es: { titulo: "DENSIDAD CALÓRICA", sub: "Toca una luz del semáforo", volver: "Volver",
        hola: (n) => `¡Alto! Soy el agente ${n} 👮. Toca una luz del semáforo y te cuento qué platos tendrá tu programación.`,
        nota: "Tus calorías del día no cambian: solo el volumen del plato. Tus recetas favoritas siguen entrando y, si en una toma no hay platos de esa densidad, se completa con las demás.",
        confirmar: (x) => `CONFIRMAR ${x}`, tocaUna: "TOCA UNA LUZ", actual: "ACTUAL", saltar: "toca para leerlo entero" },
  en: { titulo: "CALORIE DENSITY", sub: "Tap a traffic light", volver: "Back",
        hola: (n) => `Stop! I'm officer ${n} 👮. Tap a light and I'll tell you what dishes your plan will have.`,
        nota: "Your daily calories don't change: only the volume on your plate. Your favourite recipes still come in and, if a meal has no dishes of that density, it's filled with the others.",
        confirmar: (x) => `CONFIRM ${x}`, tocaUna: "TAP A LIGHT", actual: "CURRENT", saltar: "tap to read it all" },
};

// ── Luces con volumen ─────────────────────────────────────────────────────
// Cristal redondo: aro, degradado, reflejo y, encendida, más brillo.
function Lampara({ color, brillo, encendida }) {
  const id = "lz" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" style={{ display: "block" }} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="36%" cy="30%" r="80%">
          <stop offset="0" stopColor={brillo} stopOpacity={encendida ? 1 : 0.45} />
          <stop offset=".38" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity={encendida ? 0.82 : 1} />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill="#15100C" />
      <circle cx="24" cy="24" r="19.5" fill={color} />
      <circle cx="24" cy="24" r="19.5" fill={`url(#${id})`} />
      <ellipse cx="18" cy="15" rx="7" ry="4.2" fill="#FFFFFF" opacity={encendida ? 0.75 : 0.18} transform="rotate(-28 18 15)" />
    </svg>
  );
}

// Semáforo mini (sin botones) para el botón-ficha del organizador.
function SemaforoMini({ valor }) {
  return (
    <div style={{ width: 24, padding: "4px 0", background: "linear-gradient(160deg,#4A4F55,#1F2327)", border: "2px solid #15100C", borderRadius: 9,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 1, boxShadow: "inset 0 1px 0 rgba(255,255,255,.35), 0 3px 6px rgba(0,0,0,.35)" }}>
      {LUCES.map(l => (
        <div key={l.v} style={{ width: 13, height: 13, filter: l.v === valor ? `drop-shadow(0 0 4px ${l.on})` : "none" }}>
          <Lampara color={l.v === valor ? l.on : l.off} brillo={l.brillo} encendida={l.v === valor} />
        </div>
      ))}
    </div>
  );
}

// ── La pantalla ───────────────────────────────────────────────────────────────
export function SemaforoDensidad({ lang = "es", T, Sheep, profile, valor, onElegir, onClose, sfx }) {
  const t = TXT[lang] || TXT.es;
  const L = lang === "en" ? "en" : "es";
  const [sel, setSel] = useState(null);           // luz tocada (null = Bo se presenta)
  const [letras, setLetras] = useState(0);        // efecto máquina de escribir del bocadillo
  const reloj = useRef(null);


  // Escape cierra; el scroll de la página de detrás se congela mientras está abierto.
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose && onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const nombreBo = (profile?.bo_nombre || "Bo").toString().slice(0, 16);
  const luz = LUCES.find(l => l.v === sel);
  const texto = luz ? luz.texto[L] : t.hola(nombreBo);

  // Cada texto nuevo se escribe letra a letra (≈ 1,5 s); tocar el bocadillo lo completa.
  useEffect(() => {
    clearInterval(reloj.current);
    setLetras(0);
    reloj.current = setInterval(() => {
      setLetras(n => {
        if (n >= texto.length) { clearInterval(reloj.current); return n; }
        return n + 3;
      });
    }, 16);
    return () => clearInterval(reloj.current);
  }, [texto]);

  const tocar = (v) => { sfx && sfx("tap"); setSel(v); };
  const confirmar = () => { if (!luz) return; sfx && sfx("coin"); onElegir && onElegir(luz.v); };

  const colorBo = profile?.bo_color || "blanca";

  const gesto = { "media-alta": "sorpresa", "todas": "piensa", "baja-media": "aplaude" }[sel] || "saluda";
  const tono = luz ? luz.on : "#F5B800";
  const cuerpo = (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, overflowY: "auto", WebkitOverflowScrolling: "touch", color: "#fff", fontFamily: FUENTE,
                  background: "radial-gradient(120% 70% at 50% 18%, #17452A 0%, #0C2315 55%, #07150D 100%)" }}>
      <Atras cerrar={onClose} />
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "calc(env(safe-area-inset-top, 0px) + 14px) 16px calc(env(safe-area-inset-bottom, 0px) + 28px)", boxSizing: "border-box" }}>
        <div style={{ position: "relative", textAlign: "center", marginBottom: 14 }}>
          <button type="button" onClick={() => { sfx && sfx("tap"); onClose && onClose(); }}
            style={{ position: "absolute", left: 0, top: 0, minHeight: 40, display: "inline-flex", alignItems: "center", gap: 7, padding: "0 14px 0 11px", cursor: "pointer",
                     background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, color: "#fff", fontFamily: FUENTE, fontWeight: 800, fontSize: 14 }}>
            <svg width="9" height="14" viewBox="0 0 9 14" aria-hidden="true"><path d="M7.5 1.5 2 7l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {t.volver}
          </button>
          <div style={{ paddingTop: 50, color: "#F5B800", fontWeight: 900, fontSize: "min(22px, 6vw)", lineHeight: 1.2 }}>{t.titulo}</div>
          <div style={{ marginTop: 5, fontSize: 13, lineHeight: 1.4, color: "rgba(255,255,255,.78)" }}>{t.sub}</div>
        </div>

        <div style={{ position: "relative", height: 252, borderRadius: 24, overflow: "hidden", border: `2px solid ${tono}`,
                      background: "linear-gradient(180deg,#2C6B46 0%,#1B4A2F 66%,#3B4A3F 66%,#26332B 100%)",
                      boxShadow: `inset 0 2px 0 rgba(255,255,255,.18), inset 0 -18px 30px rgba(0,0,0,.28), 0 0 22px ${tono}44, 0 12px 26px rgba(0,0,0,.4)`, transition: "border-color .25s, box-shadow .25s" }}>
          <div style={{ position: "absolute", left: "5%", bottom: 22, width: 168, height: 20, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,.5), transparent)" }} />
          <div style={{ position: "absolute", left: "1%", bottom: 22 }}>
            <Sheep estado="normal" equipados={["policia"]} color={colorBo} size={200} gesto={gesto} />
          </div>
          <div style={{ position: "absolute", right: "7%", bottom: 26, width: 78, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 78, boxSizing: "border-box", padding: "9px 0", borderRadius: 20, border: "3px solid #15100C", background: "linear-gradient(160deg,#4A4F55,#1F2327)",
                          boxShadow: "inset 0 2px 0 rgba(255,255,255,.35), 0 8px 16px rgba(0,0,0,.4)", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
              {LUCES.map(l => {
                const on = l.v === sel;
                return (
                  <button key={l.v} type="button" onClick={() => tocar(l.v)} aria-label={l.nombre[L]} aria-pressed={on}
                    style={{ position: "relative", width: 50, height: 50, padding: 0, border: "none", background: "transparent", cursor: "pointer", borderRadius: "50%",
                             transform: on ? "scale(1.06)" : "none", transition: "transform .18s", filter: on ? `drop-shadow(0 0 10px ${l.on})` : "none" }}>
                    <Lampara color={on ? l.on : l.off} brillo={l.brillo} encendida={on} />
                    <span aria-hidden="true" style={{ position: "absolute", left: 3, right: 3, top: -2, height: 15, borderRadius: "26px 26px 0 0 / 15px 15px 0 0", background: "linear-gradient(180deg,#3A3F45,rgba(21,16,12,.0))" }} />
                  </button>
                );
              })}
            </div>
            <div style={{ width: 14, height: 16, background: "linear-gradient(90deg,#5A6068,#23272B)", border: "3px solid #15100C", borderTop: "none", boxSizing: "border-box" }} />
            <div style={{ width: 46, height: 9, borderRadius: 6, background: "linear-gradient(180deg,#5A6068,#23272B)", border: "2px solid #15100C", boxSizing: "border-box" }} />
          </div>
        </div>

        <div onClick={() => setLetras(9999)} style={{ position: "relative", marginTop: 20, padding: "14px 16px 15px", background: "#FFFDF5", color: "#1B2A20", border: "1px solid #E8DFC8", borderRadius: 20, minHeight: 128, boxShadow: "0 10px 24px rgba(0,0,0,.32)" }}>
          <svg width="30" height="17" viewBox="0 0 30 17" aria-hidden="true" style={{ position: "absolute", left: 84, top: -15 }}><path d="M0 17C8 15 12 9 13 0c3 9 8 15 17 17Z" fill="#FFFDF5" /></svg>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontWeight: 900, fontSize: 13, color: "#1A6B3C" }}>
            <span>{nombreBo}</span>
            {luz && <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#4A4030" }}><i style={{ width: 11, height: 11, borderRadius: "50%", background: luz.on, boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.25)" }} />{luz.nombre[L]}</span>}
            {luz && luz.v === valor && <span style={{ marginLeft: "auto", padding: "3px 9px", borderRadius: 999, background: "#1A6B3C", color: "#FFFDF5", fontSize: 11, whiteSpace: "nowrap" }}>{t.actual}</span>}
          </div>
          {luz && <div style={{ marginTop: 6, fontWeight: 900, fontSize: 16, lineHeight: 1.25 }}>{luz.grito[L]}</div>}
          <div style={{ marginTop: 5, fontSize: 15, lineHeight: 1.5, fontWeight: 600 }}>{texto.slice(0, letras)}</div>
          {luz && letras >= texto.length && <div style={{ marginTop: 9, paddingTop: 8, borderTop: "1px solid #E8DFC8", fontSize: 12.5, lineHeight: 1.45, color: "#5B5344" }}>{t.nota}</div>}
        </div>

        <button type="button" onClick={confirmar} disabled={!luz}
          style={{ width: "100%", marginTop: 18, minHeight: 54, padding: "12px 14px", borderRadius: 16, border: "none", fontFamily: FUENTE, fontWeight: 900, fontSize: 16, lineHeight: 1.25, cursor: luz ? "pointer" : "default",
                   background: luz ? "linear-gradient(180deg,#FFD95A,#F0B400)" : "rgba(255,255,255,.1)", color: luz ? "#2A1E00" : "rgba(255,255,255,.72)",
                   boxShadow: luz ? "0 4px 0 #B07F00, 0 8px 16px rgba(0,0,0,.35)" : "none" }}>
          {luz ? t.confirmar(luz.nombre[L]) : t.tocaUna}
        </button>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(cuerpo, document.body) : cuerpo;
}

// ── Botón-ficha que abre el semáforo desde «Configura tu plan» ───────────────
export function BotonDensidad({ lang = "es", T, valor, onAbrir }) {
  const L = lang === "en" ? "en" : "es";
  const l = LUCES.find(x => x.v === valor) || LUCES[1];
  return (
    <button onClick={onAbrir}
      style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, textAlign: "left", cursor: "pointer", fontFamily: FUENTE,
               background: `linear-gradient(100deg, ${l.on}30, rgba(255,255,255,0.05) 62%)`, border: `1.5px solid ${l.on}`, borderRadius: 20, padding: "10px 12px",
               boxShadow: "0 6px 16px rgba(0,0,0,0.25)" }}>
      <div style={{ width: 52, height: 60, flex: "0 0 52px", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <SemaforoMini valor={l.v} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: "rgba(255,255,255,0.74)", lineHeight: 1.3 }}>{L === "en" ? "Calorie density" : "Densidad calórica"}</div>
        <div style={{ fontSize: l.nombre[L].length > 9 ? 14.5 : 18, fontWeight: 900, color: l.on, lineHeight: 1.15, marginTop: 1 }}>{l.nombre[L]}</div>
        <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.74)", marginTop: 3, lineHeight: 1.3 }}>{l.corto[L]}</div>
      </div>
      <div style={{ fontSize: 13, fontWeight: 900, color: "#12261a", background: T?.au1 || "#C9A227", borderRadius: 999,
                    padding: "9px 10px", whiteSpace: "nowrap", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.35), 0 3px 8px rgba(0,0,0,0.3)" }}>
        {L === "en" ? "Change" : "Cambiar"}
      </div>
    </button>
  );
}
