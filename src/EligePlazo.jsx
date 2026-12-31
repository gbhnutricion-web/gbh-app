// ─── ¿En cuánto tiempo? (26-dic-2026, por orden de Alejandro) ───
// Botones de meses, los kilos por semana que salen y, si es demasiado rápido, un arreglo de un toque.
// Lo usan la calculadora, el alta con Bo y la renovación del objetivo. Las cuentas: src/plazoObjetivo.js
import React from "react";
import { T, alpha } from "./App.jsx";
import { DIAS_MES, MESES, evaluarPlazo, textoKg, textoPlazo } from "./plazoObjetivo.js";

/**
 *   peso, meta, dias  dias = "" hasta que elige · tdee, sexo  para contar el suelo de calorías, si se saben
 *   onElegir(dias) · onMeta(kg)  acepta una meta más cercana sin tocar el plazo
 */
export function EligePlazo({ peso, meta, dias, tdee, sexo, lang, onElegir, onMeta }) {
  const en = lang === "en";
  const ev = evaluarPlazo({ peso, meta, dias, tdee, sexo });
  const texto = { fontFamily: "'DM Sans',sans-serif", fontSize: 14, lineHeight: 1.45, color: T.cr, textWrap: "pretty" };
  const arreglo = { width: "100%", minHeight: 48, borderRadius: 14, border: "none", background: T.au1, color: "#231A02", fontWeight: 900, fontSize: 15.5, cursor: "pointer", fontFamily: "'Nunito',sans-serif", marginTop: 10, padding: "8px 12px" };
  const semana = (x) => (x < 0.05 ? (en ? "less than 0.05" : "menos de 0,05") : textoKg(x, lang));
  return (
    <div>
      <div role="radiogroup" aria-label={en ? "Time to reach your goal" : "Tiempo para llegar a tu objetivo"} style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
        {MESES.map((m) => {
          const on = Number(dias) === m * DIAS_MES;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} data-meses={m} onClick={() => onElegir(m * DIAS_MES)}
              style={{ minHeight: 48, borderRadius: 14, border: `2.5px solid ${on ? T.g1 : "rgba(255,255,255,0.12)"}`, background: on ? alpha(T.g1, 0.18) : "rgba(255,255,255,0.05)", color: on ? T.g1 : T.cr, fontSize: 15, fontWeight: 900, cursor: "pointer", fontFamily: "'Nunito',sans-serif", boxShadow: on ? `0 4px 0 ${T.g3}` : "0 3px 0 rgba(0,0,0,0.4)", padding: "4px 2px" }}>
              {textoPlazo(m * DIAS_MES, lang)}
            </button>
          );
        })}
      </div>
      {ev && (
        <div role="status" data-ritmo={ev.rapido ? "rapido" : "bien"} style={{ marginTop: 12, borderRadius: 14, padding: "12px 14px", textAlign: "center", border: `2px solid ${ev.rapido ? T.au1 : T.g1}`, background: alpha(ev.rapido ? T.au1 : T.g1, 0.12) }}>
          <div style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 18, lineHeight: 1.25, color: T.wh }}>
            {ev.sube ? (en ? "Gain" : "Subir") : (en ? "Lose" : "Bajar")} {semana(ev.semana)} {en ? "kg a week" : "kg por semana"}
          </div>
          {!ev.rapido && <div style={{ ...texto, marginTop: 4 }}>{en ? "A healthy pace." : "Un ritmo sano."}</div>}
          {ev.rapido && <>
            <div style={{ ...texto, marginTop: 4 }}>
              {!ev.mesesPropuestos && !ev.metaPropuesta
                ? (en ? "Your calories are already close to the healthy minimum, so we can't promise that date." : "Tus calorías ya están cerca del mínimo sano: no podemos prometerte esa fecha.")
                : ev.suelo ? (en ? `Too fast: without eating less than is healthy, up to ${semana(ev.max)} kg.` : `Demasiado rápido: sin comer menos de lo sano, como mucho ${semana(ev.max)} kg.`)
                : (en ? `Too fast. For you, up to ${semana(ev.max)} kg is best.` : `Demasiado rápido. En tu caso, mejor ${semana(ev.max)} kg como mucho.`)}
            </div>
            {ev.mesesPropuestos && <button type="button" data-arreglo="plazo" onClick={() => onElegir(ev.mesesPropuestos * DIAS_MES)} style={arreglo}>
              {en ? `Make it ${textoPlazo(ev.mesesPropuestos * DIAS_MES, lang)}` : `Mejor en ${textoPlazo(ev.mesesPropuestos * DIAS_MES, lang)}`}</button>}
            {ev.metaPropuesta && onMeta && <button type="button" data-arreglo="meta" onClick={() => onMeta(ev.metaPropuesta)} style={{ ...arreglo, background: "transparent", border: `2px solid ${T.au1}`, color: T.au1 }}>
              {en ? `First ${textoKg(ev.metaPropuesta, lang)} kg in ${textoPlazo(ev.dias, lang)}` : `Primero ${textoKg(ev.metaPropuesta, lang)} kg en ${textoPlazo(ev.dias, lang)}`}</button>}
            <div style={{ ...texto, fontSize: 13, color: T.t2, marginTop: 10 }}>
              {en ? "If you leave it like this, we'll set the fastest healthy pace and you'll need longer." : "Si lo dejas así, te pondremos el ritmo sano más rápido y tardarás más."}
            </div>
          </>}
        </div>
      )}
    </div>
  );
}
