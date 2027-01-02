// Paso «evitar» del alta: alergias, rechazos y dieta ANTES del primer menú (PEND-2026-508, 2-ene-2027).
import React from "react";
import { encima } from "./i18n/capa.js";
import { alergiaIdioma } from "./alergiasIdioma.js";
import { EVITA_FICHAS, alimentoEscrito, alternaEvita, sumaEvita, paraGuardar } from "./evitaAlta.js";

const DIETAS = [
  { v: "Vegetariana", e: "🥗", es: "Vegetariano", en: "Vegetarian", des: "Sin carne; con huevo, lácteos y pescado", den: "No meat; egg, dairy & fish" },
  { v: "Vegana", e: "🌱", es: "Vegano", en: "Vegan", des: "100% vegetal", den: "Plant-based" },
];

export function AltaEvitar({ dato, setDato, lang, T, btnG, btnSec, inp2, setErr, onSeguir, sfx }) {
  const EN = lang === "en";
  const idioma = encima() || (EN ? "en" : "es");
  const [otra, setOtra] = React.useState("");
  const evita = dato.evita || [];
  const dieta = DIETAS.find((x) => x.v === dato.dieta);
  const tap = () => { sfx && sfx(); setErr && setErr(""); };
  const pon = (lista) => setDato((x) => ({ ...x, evita: lista }));
  const anade = () => {                                    // devuelve la lista con lo escrito, o null si no se reconoce
    if (!otra.trim()) return evita;
    const n = alimentoEscrito(otra, idioma);
    if (!n.length) {
      setErr && setErr(EN ? "We don't recognise that food. Try another word or tap one from the list."
        : "No reconocemos ese alimento. Prueba con otra palabra o toca uno de la lista.");
      return null;
    }
    const l = sumaEvita(evita, n);
    tap(); pon(l); setOtra("");
    return l;
  };
  // Lo escrito y sin añadir también cuenta: nadie debe quedarse sin su alergia por no pulsar «Añadir»
  const seguir = (tipo) => {
    const l = anade();
    if (!l) return;
    const visto = [...(dieta ? [EN ? dieta.en : dieta.es] : []), ...l.map((n) => alergiaIdioma(n, idioma))].join(", ");
    onSeguir(visto || (EN ? "I eat everything" : "Como de todo"), { evita: l, evitaTipo: l.length ? tipo : "", evitaGuardar: paraGuardar(l, tipo) });
  };
  // En una pantalla baja todo se aprieta: el panel no puede tapar la pregunta de Bo
  const bajo = window.innerHeight < 700, hueco = bajo ? 6 : 8;
  const ficha = (on) => ({
    minHeight: bajo ? 42 : 48, borderRadius: 14, border: `2px solid ${on ? T.g1 : "rgba(255,255,255,0.14)"}`,
    background: on ? "rgba(45,155,90,0.25)" : "rgba(255,255,255,0.05)", color: on ? T.g2 : T.cr,
    fontSize: 13, fontWeight: 800, cursor: "pointer", padding: bajo ? "3px 3px" : "6px 4px", lineHeight: bajo ? 1.05 : 1.15,
    fontFamily: "'Nunito',sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: bajo ? 0 : 2,
    overflowWrap: "anywhere",
  });
  const apretado = { padding: "8px 6px", fontSize: 13, lineHeight: 1.15, minHeight: 44 };
  const fijas = EVITA_FICHAS.map(([v]) => v);
  const fichas = [...EVITA_FICHAS, ...evita.filter((n) => !fijas.includes(n)).map((n) => [n, "🚫"])];
  const hay = evita.length > 0 || otra.trim().length > 0;
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: bajo ? 5 : 7 }}>
        {fichas.map(([v, e]) => {
          const on = evita.includes(v);
          return (
            <button key={v} type="button" aria-pressed={on} data-evita={v} onClick={() => { tap(); pon(alternaEvita(evita, v)); }} style={{ ...ficha(on), fontSize: bajo ? 11 : 12 }}>
              <span style={{ fontSize: bajo ? 16 : 20 }}>{e}</span><span>{alergiaIdioma(v, idioma)}</span>
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: hueco }}>
        <input value={otra} onChange={(ev) => { setOtra(ev.target.value); setErr && setErr(""); }} maxLength={40} enterKeyHint="done"
          onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); anade(); } }}
          placeholder={EN ? "Another food…" : "Otro alimento…"} aria-label={EN ? "Another food…" : "Otro alimento…"}
          style={{ ...inp2, flex: 1, minWidth: 0, width: "auto", padding: bajo ? "7px 12px" : "11px 14px" }}/>
        {otra.trim() && <button type="button" onClick={anade} style={{ ...btnSec, flexShrink: 0 }}>{EN ? "Add" : "Añadir"}</button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginTop: hueco }}>
        {DIETAS.map((d) => {
          const on = dato.dieta === d.v;
          return (
            <button key={d.v} type="button" aria-pressed={on} data-dieta={d.v} onClick={() => { tap(); setDato((x) => ({ ...x, dieta: on ? "" : d.v })); }} style={ficha(on)}>
              <span>{d.e} {EN ? d.en : d.es}</span>
              <span style={{ fontSize: 10.5, fontWeight: 600, color: T.t2, fontFamily: "'DM Sans',sans-serif" }}>{EN ? d.den : d.des}</span>
            </button>
          );
        })}
      </div>
      {hay ? (
        <div style={bajo ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginTop: 8 } : { display: "flex", flexDirection: "column", gap: 9, marginTop: 12 }}>
          <button type="button" data-seguir="alergia" onClick={() => seguir("alergia")} style={bajo ? { ...btnG, ...apretado } : btnG}>{EN ? "It’s an allergy or intolerance →" : "Es alergia o intolerancia →"}</button>
          <button type="button" data-seguir="gusto" onClick={() => seguir("gusto")} style={{ ...btnSec, width: "100%", fontSize: 14, color: T.cr, ...(bajo ? apretado : {}) }}>{EN ? "I just don’t like it →" : "Solo es que no me gusta →"}</button>
        </div>
      ) : (
        <button type="button" data-seguir="nada" onClick={() => seguir("gusto")} style={{ ...btnG, marginTop: bajo ? 8 : 12, ...(bajo ? { padding: "11px 14px" } : {}) }}>
          {dieta ? (EN ? "Continue →" : "Continuar →") : (EN ? "I eat everything →" : "Como de todo →")}
        </button>
      )}
    </div>
  );
}
