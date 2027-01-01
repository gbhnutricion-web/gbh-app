// ════════════════════════════════════════════════════════════════════════════
// SelectorPrograma.jsx — «ELIGE TU PROGRAMACIÓN», con la Bo del paciente en 3D.
//
// Por orden de Alejandro (1-ene-2027) deja el píxel y la letra de máquina recreativa
// que tenía desde el 6-sep-2026: la oveja es la misma Bo articulada del resto de la app,
// con un gesto propio en cada ficha, y cada tipo lleva un objeto en volumen
// (`public/programas/<objeto>.webp`, fondo transparente).
//
// · `v` es el valor EXACTO que lee el generador (D50 del Excel). No se toca.
// · `Sheep`, `T` y `profile` llegan por props desde App.jsx: importarlos de allí sería
//   un ciclo. `FICHAS` la usa también PresentacionApp.jsx.
// ════════════════════════════════════════════════════════════════════════════
import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Atras } from "./atras.js";
import { enIngles } from "./textosJuegoEn";
import { FONDO_ESCENA } from "./EscenaBo.jsx";

// ── Fichas ────────────────────────────────────────────────────────────────────
export const FICHAS = [
  { v: "Simple", prop: "plato", acento: "#F5B800",
    nombre: { es: "NORMAL", en: "NORMAL" },
    estilo: { es: "De todo", en: "Everything" },
    para:   { es: "Sin restricciones", en: "No restrictions" },
    desc:   { es: "Carne, pescado, huevo, lácteos y vegetales: el recetario completo. Hidratos normales repartidos en tus cinco tomas.",
              en: "Meat, fish, eggs, dairy and vegetables: the full recipe book. Regular carbs spread across your five meals." } },
  { v: "Vegetariana", prop: "huevo", acento: "#FFD84D",
    nombre: { es: "VEGETARIANO", en: "VEGETARIAN" },
    estilo: { es: "Sin carne, con pescado", en: "No meat, with fish" },
    para:   { es: "Ovolacto y pescetarianos", en: "Ovo-lacto & pescatarians" },
    desc:   { es: "Huevo, lácteos, pescado, legumbres, cereales y vegetales. La misma variedad de tomas, sin carne.",
              en: "Eggs, dairy, fish, legumes, grains and vegetables. Same variety of meals, without meat." } },
  { v: "Vegana", prop: "verdura", acento: "#7ED957",
    nombre: { es: "VEGANO", en: "VEGAN" },
    estilo: { es: "100 % vegetal", en: "100 % plant-based" },
    para:   { es: "Sin productos animales", en: "No animal products" },
    desc:   { es: "Sin carne, pescado, huevo ni lácteos. Legumbres, cereales, frutos secos y vegetales.",
              en: "No meat, fish, eggs or dairy. Legumes, grains, nuts and vegetables." } },
  { v: "Celíaco", prop: "arroz", acento: "#7EC8E3",
    nombre: { es: "SIN GLUTEN", en: "GLUTEN-FREE" },
    estilo: { es: "Apta para celíacos", en: "Coeliac-safe" },
    para:   { es: "Celíacos y sensibles al gluten", en: "Coeliacs and gluten-sensitive" },
    desc:   { es: "Las recetas de la programación normal sin trigo, cebada, centeno ni avena: sin pan, pasta, rebozados ni salsa de soja. 507 recetas.",
              en: "The normal programme without wheat, barley, rye or oats: no bread, pasta, batter or soy sauce. 507 recipes." } },
  { v: "Cetogénica", prop: "aguacate", acento: "#B57EDC",
    nombre: { es: "CETOGÉNICA", en: "KETO" },
    estilo: { es: "Proteína y grasa", en: "Protein and fat" },
    para:   { es: "Casi cero hidratos", en: "Near-zero carbs" },
    desc:   { es: "Sin pan, arroz, pasta, patata, legumbre ni fruta dulce. Huevo, carne, pescado, queso, aguacate, frutos secos y verdura. 107 recetas, plato único en comida y cena.",
              en: "No bread, rice, pasta, potato, legumes or sweet fruit. Eggs, meat, fish, cheese, avocado, nuts and vegetables. 107 recipes, single dish at lunch and dinner." } },
  { v: "Descarga", prop: "pesas", acento: "#FF7A59",
    nombre: { es: "DESCARGA", en: "WEIGH-IN" },
    estilo: { es: "Precompetición", en: "Pre-competition" },
    para:   { es: "Deportes de categoría de peso", en: "Weight-class sports" },
    desc:   { es: "Las dos semanas antes de competir: sin fibra apreciable, sin sodio añadido e hidratos contenidos. Plato único. La hidratación la pauta tu nutricionista.",
              en: "The two weeks before competing: no noticeable fibre, no added sodium, contained carbs. Single dish. Hydration is set by your nutritionist." } },
];

const LETRA = "'Nunito','DM Sans',sans-serif";

// Gesto de Bo en la ficha que está delante. Las demás la tienen quieta: seis ovejas
// moviéndose a la vez cuestan batería y no se ve ninguna.
const GESTO = { Simple: "come", Vegetariana: "guino", Vegana: "baila", "Celíaco": "aplaude", "Cetogénica": "flexiona", Descarga: "saluda" };

// Dónde se apoya cada objeto: siempre en el suelo y por delante de Bo.
const SITIO = {
  plato:    { right: "2%", bottom: "4%", width: "47%" },
  huevo:    { right: "4%", bottom: "5%", width: "40%" },
  verdura:  { right: "3%", bottom: "4%", width: "43%" },
  arroz:    { right: "2%", bottom: "4%", width: "46%" },
  aguacate: { right: "4%", bottom: "5%", width: "42%" },
  pesas:    { left: "6%", bottom: "3%", width: "88%" },
};

const Objeto = ({ id, style }) => (
  <img src={`/programas/${id}.webp`} alt="" aria-hidden="true" draggable={false}
    style={{ display: "block", height: "auto", filter: "drop-shadow(0 5px 6px rgba(0,0,0,0.38))", ...style }} />
);

const TXT = {
  es: { titulo: "ELIGE TU PROGRAMACIÓN", sub: "Desliza las fichas y elige la tuya", estilo: "Estilo:", para: "Para:",
        elegir: "¡Elijo esta!", elegida: "✓ Elegida", volver: "Volver", tuya: "La tuya", ayuda: "Podrás cambiarla cuando quieras desde el organizador." },
  en: { titulo: "SELECT YOUR PROGRAM", sub: "Swipe the cards and pick yours", estilo: "Style:", para: "For:",
        elegir: "I choose this!", elegida: "✓ Chosen", volver: "Back", tuya: "Yours", ayuda: "You can change it any time from the organiser." },
};

const Punta = ({ haciaAtras }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ display: "block", transform: haciaAtras ? "scaleX(-1)" : "none" }}>
    <path d="M6.2 3.2 L12 9 L6.2 14.8" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Alto de la escena: que la ficha entera, con su botón, quepa sin recortar a Bo.
function medidas() {
  const w = typeof window !== "undefined" ? window.innerWidth : 390;
  const h = typeof window !== "undefined" ? window.innerHeight : 844;
  const ficha = Math.min(w * 0.82, 360);
  return { ficha, escena: Math.round(Math.min(ficha * 0.98, h * (h < 720 ? 0.29 : h < 800 ? 0.37 : 0.43))) };
}

export function SelectorPrograma({ lang = "es", T, Sheep, profile, valor, onElegir, onClose, sfx }) {
  const t = TXT[lang] || TXT.es;
  const L = lang === "en" ? "en" : "es";
  const tira = useRef(null);
  const inicial = Math.max(0, FICHAS.findIndex(f => f.v === valor));
  const [idx, setIdx] = useState(inicial);
  const [med, setMed] = useState(medidas);

  // Al abrir, la ficha del paciente ya centrada.
  useEffect(() => {
    const el = tira.current;
    if (!el || !el.children[inicial]) return;
    const hijo = el.children[inicial];
    el.scrollLeft = hijo.offsetLeft - (el.clientWidth - hijo.clientWidth) / 2;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const alGirar = () => setMed(medidas());
    window.addEventListener("resize", alGirar);
    return () => window.removeEventListener("resize", alGirar);
  }, []);

  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose && onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const alScroll = useCallback(() => {
    const el = tira.current;
    if (!el) return;
    const centro = el.scrollLeft + el.clientWidth / 2;
    let mejor = 0, dist = Infinity;
    for (let i = 0; i < FICHAS.length; i++) {
      const h = el.children[i];
      if (!h) continue;
      const d = Math.abs(h.offsetLeft + h.clientWidth / 2 - centro);
      if (d < dist) { dist = d; mejor = i; }
    }
    if (mejor !== idx) { setIdx(mejor); sfx && sfx("step"); }
  }, [idx, sfx]);

  const ir = (i) => {
    const el = tira.current;
    const n = Math.max(0, Math.min(FICHAS.length - 1, i));
    const hijo = el && el.children[n];
    if (hijo) el.scrollTo({ left: hijo.offsetLeft - (el.clientWidth - hijo.clientWidth) / 2, behavior: "smooth" });
  };
  const elegir = (v) => { sfx && sfx("coin"); onElegir && onElegir(v); };

  const colorBo = profile?.bo_color || "blanca";
  const equipados = Array.isArray(profile?.bo_equipados) ? profile.bo_equipados : [];
  const lado = Math.round(med.escena * 0.94);
  const flecha = { position: "absolute", top: med.escena / 2 - 16, zIndex: 3, width: 40, height: 40, borderRadius: 999,
    border: "1.5px solid rgba(255,255,255,0.28)", background: "rgba(8,23,13,0.72)", color: "#fff", cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", padding: 0, boxShadow: "0 3px 10px rgba(0,0,0,0.35)" };

  const cuerpo = (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: FONDO_ESCENA, display: "flex", flexDirection: "column", fontFamily: LETRA, color: "#fff" }}>
      <Atras cerrar={onClose} />
      {/* ── Cabecera ── */}
      <div style={{ padding: "max(14px, env(safe-area-inset-top)) 14px 6px", display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={() => { sfx && sfx("tap"); onClose && onClose(); }}
          style={{ background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.2)", borderRadius: 999, minHeight: 40, padding: "0 14px 0 10px",
                   color: "#fff", fontSize: 14, fontWeight: 800, fontFamily: LETRA, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
          <Punta haciaAtras />{t.volver}
        </button>
      </div>
      <div style={{ textAlign: "center", padding: "2px 16px 10px" }}>
        <div style={{ fontSize: 23, fontWeight: 900, color: T?.au1 || "#F5B800", lineHeight: 1.15, letterSpacing: "0.01em", textWrap: "balance" }}>{t.titulo}</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.78)", marginTop: 4 }}>{t.sub}</div>
      </div>

      {/* ── Fichas ── */}
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        {idx > 0 && (
          <button onClick={() => ir(idx - 1)} aria-label={enIngles() ? "previous" : "anterior"} style={{ ...flecha, left: 6 }}><Punta haciaAtras /></button>
        )}
        {idx < FICHAS.length - 1 && (
          <button onClick={() => ir(idx + 1)} aria-label={enIngles() ? "next" : "siguiente"} style={{ ...flecha, right: 6 }}><Punta /></button>
        )}
        <div ref={tira} className="gbh-sel-tira" onScroll={alScroll}
          style={{ display: "flex", gap: 14, overflowX: "auto", overflowY: "auto", scrollSnapType: "x mandatory", height: "100%",
                   padding: "4px max(9%, calc(50% - 180px)) 12px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch", alignItems: "flex-start" }}>
          {FICHAS.map((f, i) => {
            const activa = i === idx;
            const esLaTuya = f.v === valor;
            return (
              <div key={f.v} style={{ flex: "0 0 min(82%, 360px)", scrollSnapAlign: "center", boxSizing: "border-box", borderRadius: 26, overflow: "hidden",
                    background: "linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))",
                    border: `2px solid ${activa ? f.acento : "rgba(255,255,255,0.14)"}`,
                    boxShadow: activa ? `0 14px 34px rgba(0,0,0,0.42), 0 0 26px ${f.acento}3d` : "0 8px 20px rgba(0,0,0,0.3)",
                    opacity: activa ? 1 : 0.62, transition: "opacity .25s, border-color .25s, box-shadow .25s" }}>
                {/* Escena: Bo entera y el objeto apoyado delante */}
                <div style={{ position: "relative", height: med.escena, overflow: "hidden",
                      background: `radial-gradient(ellipse at 50% 30%, ${f.acento}59 0%, ${f.acento}1f 46%, rgba(0,0,0,0) 74%)` }}>
                  <div aria-hidden="true" style={{ position: "absolute", left: "8%", right: "8%", bottom: "3%", height: "13%", borderRadius: "50%",
                        background: "radial-gradient(ellipse, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 70%)" }} />
                  <div style={{ position: "absolute", bottom: f.prop === "pesas" ? "9%" : "4%", left: f.prop === "pesas" ? "50%" : "43%", transform: "translateX(-50%)", width: lado, height: lado }}>
                    {Sheep && <Sheep estado="feliz" equipados={equipados} color={colorBo} size={lado} quieto={!activa} gesto={activa ? GESTO[f.v] : undefined} />}
                  </div>
                  <Objeto id={f.prop} style={{ position: "absolute", ...SITIO[f.prop] }} />
                  {esLaTuya && (
                    <div style={{ position: "absolute", top: 10, left: 10, background: T?.au1 || "#F5B800", color: "#12261a", borderRadius: 999,
                                  padding: "4px 12px", fontSize: 13, fontWeight: 900, boxShadow: "0 3px 8px rgba(0,0,0,0.3)" }}>{t.tuya}</div>
                  )}
                </div>
                <div style={{ padding: "10px 16px 16px", textAlign: "center" }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: f.acento, lineHeight: 1.1 }}>{f.nombre[L]}</div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.4, marginTop: 6, color: "rgba(255,255,255,0.9)" }}>
                    <b style={{ color: "rgba(255,255,255,0.62)" }}>{t.estilo}</b> {f.estilo[L]}<br />
                    <b style={{ color: "rgba(255,255,255,0.62)" }}>{t.para}</b> {f.para[L]}
                  </div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.45, color: "rgba(255,255,255,0.78)", marginTop: 6, minHeight: 56 }}>{f.desc[L]}</div>
                  <button onClick={() => elegir(f.v)}
                    style={{ width: "100%", marginTop: 10, minHeight: 48, borderRadius: 16, border: "none", cursor: "pointer", fontFamily: LETRA,
                             fontSize: 17, fontWeight: 900, color: esLaTuya ? "#fff" : "#12261a",
                             background: esLaTuya ? "linear-gradient(180deg,#3bb36c,#2D9B5A)" : `linear-gradient(180deg, ${f.acento}, ${f.acento}d9)`,
                             boxShadow: "inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -3px 0 rgba(0,0,0,0.18), 0 5px 12px rgba(0,0,0,0.3)" }}>
                    {esLaTuya ? t.elegida : t.elegir}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Puntos y ayuda ── */}
      <div style={{ padding: "6px 16px max(12px, env(safe-area-inset-bottom))", textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 2 }}>
          {FICHAS.map((f, i) => (
            <button key={f.v} onClick={() => ir(i)} aria-label={f.nombre[L]}
              style={{ width: 28, height: 28, padding: 0, border: "none", background: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ width: i === idx ? 20 : 9, height: 9, borderRadius: 999, background: i === idx ? f.acento : "rgba(255,255,255,0.3)", transition: "width .2s, background .2s" }} />
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.66)", marginTop: 2 }}>{t.ayuda}</div>
      </div>
      <style>{`.gbh-sel-tira::-webkit-scrollbar{display:none}`}</style>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(cuerpo, document.body) : cuerpo;
}

// ── Botón-ficha que abre el selector desde «Configura tu plan» ───────────────
export function BotonPrograma({ lang = "es", T, valor, onAbrir }) {
  const L = lang === "en" ? "en" : "es";
  const f = FICHAS.find(x => x.v === valor) || FICHAS[0];
  return (
    <button onClick={onAbrir}
      style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, textAlign: "left", cursor: "pointer", fontFamily: LETRA,
               background: `linear-gradient(100deg, ${f.acento}38, rgba(255,255,255,0.05) 62%)`, border: `1.5px solid ${f.acento}`, borderRadius: 20, padding: "10px 12px",
               boxShadow: "0 6px 16px rgba(0,0,0,0.25)" }}>
      <div style={{ width: 66, height: 60, flex: "0 0 66px", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Objeto id={f.prop} style={{ width: f.prop === "pesas" ? 66 : 60 }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: f.acento, lineHeight: 1.15 }}>{f.nombre[L]}</div>
        <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.74)", marginTop: 3, lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{f.estilo[L]} · {f.para[L]}</div>
      </div>
      <div style={{ fontSize: 13, fontWeight: 900, color: "#12261a", background: T?.au1 || "#C9A227", borderRadius: 999,
                    padding: "9px 13px", whiteSpace: "nowrap", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.35), 0 3px 8px rgba(0,0,0,0.3)" }}>
        {L === "en" ? "Change" : "Cambiar"}
      </div>
    </button>
  );
}
