// Federaciones de halterofilia por país, en tarjetas que se deslizan (30-dic-2026, por orden de Alejandro, con sus logos).
// Quitar un logo = `logo: ""` en su línea: la tarjeta enseña el nombre. `lista` = se puede importar su historial.
import React, { useEffect, useRef } from "react";
import { idiomaApp } from "./i18n/capa.js";
import { Bandera, nombrePais } from "./Desplegable.jsx";

const w = (c) => `/haltero/${c}.webp`;
export const FEDERACIONES = [
  { id: "es", pais: "España", nombre: "Real Federación Española de Halterofilia", logo: w("es"), lista: true },
  { id: "ie", pais: "Irlanda", nombre: "Weightlifting Ireland", logo: w("ie") },
  { id: "gb", pais: "Reino Unido", nombre: "British Weight Lifting", logo: w("gb") },
  { id: "fr", pais: "Francia", nombre: "Fédération Française d’Haltérophilie-Musculation", logo: w("fr") },
  { id: "de", pais: "Alemania", nombre: "Bundesverband Deutscher Gewichtheber", logo: w("de"), fondo: "#0a2e1a" },
  { id: "at", pais: "Austria", nombre: "Österreichischer Gewichtheberverband", logo: w("at") },
  { id: "ch", pais: "Suiza", nombre: "Swiss Weightlifting", logo: "" },
  { id: "be-fr", pais: "Bélgica", nombre: "Ligue Francophone des Poids & Haltères", logo: w("be-fr") },
  { id: "be-vl", pais: "Bélgica", nombre: "Vlaamse Gewichtheffers Federatie", logo: w("be-vl") },
  { id: "nl", pais: "Países Bajos", nombre: "Nederlandse Gewichthef Bond", logo: w("nl") },
  { id: "lu", pais: "Luxemburgo", nombre: "Powerlifting & Weightlifting Federation Luxembourg", logo: w("lu") },
  { id: "it", pais: "Italia", nombre: "Federazione Italiana Pesistica", logo: w("it"), fondo: "#14305c" },
  { id: "pt", pais: "Portugal", nombre: "Federação de Halterofilismo de Portugal", logo: w("pt") },
  { id: "se", pais: "Suecia", nombre: "Svenska Tyngdlyftningsförbundet", logo: w("se") },
  { id: "fi", pais: "Finlandia", nombre: "Suomen Painonnostoliitto", logo: w("fi") },
  { id: "no", pais: "Noruega", nombre: "Norges Vektløfterforbund", logo: w("no") },
  { id: "dk", pais: "Dinamarca", nombre: "Dansk Vægtløftning", logo: "/haltero/dk.svg", fondo: "#0a2e1a" },
];
const pais = (f) => f.id.slice(0, 2);
const DE_IDIOMA = { de: "de", fr: "fr", pt: "pt", sv: "se", fi: "fi", it: "it", en: "ie" };
/** España primero (es la que funciona); después la del idioma de la app; el resto, por orden alfabético en ese idioma. */
export const enOrden = (idioma, nombre = (f) => f.pais) => {
  const p = (f) => (f.lista ? 0 : pais(f) === DE_IDIOMA[idioma] ? 1 : 2);
  return FEDERACIONES.slice().sort((a, b) => p(a) - p(b) || nombre(a).localeCompare(nombre(b)) || a.id.localeCompare(b.id));
};

export default function Federaciones({ elegida, alElegir, en, T }) {
  const tira = useRef(null), NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif";
  const lista = enOrden(idiomaApp(), (f) => nombrePais(pais(f), en, f.pais));
  useEffect(() => {
    const t = tira.current, c = t?.querySelector("[aria-checked=true]");
    if (c) t.scrollLeft = c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2;
  }, []);   // solo al abrir: después manda el dedo
  const mover = (s) => tira.current?.scrollBy({ left: s * tira.current.clientWidth * 0.8, behavior: "smooth" });
  const flecha = (s, t) => (
    <button type="button" aria-label={t} onClick={() => mover(s)} style={{ width: 44, height: 44, borderRadius: 12, border: `1.5px solid ${T.bW}`, background: "rgba(255,255,255,0.07)", color: T.t1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg viewBox="0 0 8 12" width="9" height="14" aria-hidden="true"><path d={s < 0 ? "M6.5 1l-5 5 5 5" : "M1.5 1l5 5-5 5"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>);
  return (
    <div data-federaciones={elegida || ""} style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: T.t1, fontFamily: NUN, lineHeight: 1.25 }}>{en ? "Your federation" : "Tu federación"}</div>
          <div style={{ fontSize: 13, color: T.t2, fontFamily: DM }}>{en ? "Swipe and tap your country" : "Desliza y toca tu país"}</div>
        </div>
        {flecha(-1, en ? "Previous" : "Anterior")}{flecha(1, en ? "Next" : "Siguiente")}
      </div>
      <div ref={tira} role="radiogroup" aria-label={en ? "Your federation" : "Tu federación"}
        style={{ position: "relative", display: "flex", gap: 10, overflowX: "auto", scrollSnapType: "x proximity", scrollbarWidth: "none", overscrollBehaviorX: "contain", margin: "0 -16px", padding: "3px 16px 6px", scrollPadding: 16 }}>
        {lista.map((f) => { const a = f.id === elegida; return (
          <button key={f.id} type="button" role="radio" aria-checked={a} data-federacion={f.id} title={f.nombre} onClick={() => alElegir(f.id)}
            style={{ flex: "0 0 148px", scrollSnapAlign: "start", display: "flex", flexDirection: "column", gap: 9, padding: 7, background: a ? "rgba(77,201,122,0.2)" : "rgba(255,255,255,0.05)", border: `2px solid ${a ? T.g2 : T.bW}`, borderRadius: 16, cursor: "pointer", opacity: 1 }}>
            <span style={{ height: 88, width: "100%", boxSizing: "border-box", padding: 8, borderRadius: 10, background: f.fondo || "#fff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {f.logo ? <img src={f.logo} alt={f.nombre} draggable="false" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
                : <span translate="no" style={{ fontSize: 14.5, fontWeight: 900, color: "#0d2818", fontFamily: NUN, lineHeight: 1.2, textAlign: "center" }}>{f.nombre}</span>}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "0 3px 3px", boxSizing: "border-box" }}>
              <Bandera code={pais(f)} w={24} />
              <span style={{ flex: 1, minWidth: 0, textAlign: "left", fontSize: 13.5, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.15, overflowWrap: "anywhere" }}>{nombrePais(pais(f), en, f.pais)}</span>
              {a && <span aria-hidden="true" style={{ color: T.g1, fontWeight: 900 }}>✓</span>}
            </span>
          </button>); })}
      </div>
      <div data-nota-logos style={{ fontSize: 12.5, lineHeight: 1.4, color: T.t2, fontFamily: DM, marginTop: 6 }}>{en ? "Logos only identify each federation: there is no sponsorship or collaboration." : "Los logos solo identifican a cada federación: no hay patrocinio ni colaboración."}</div>
    </div>
  );
}
