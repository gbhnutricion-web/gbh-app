// Federaciones de halterofilia por país, con buscador y lista por orden alfabético (30-dic-2026, por orden de Alejandro). El logo sale en la tarjeta de la elegida.
// Quitar un logo = `logo: ""` en su línea: la tarjeta enseña solo el nombre. `lista` = se importa con el Excel oficial.
// Logo en gris hasta que la federación dé el visto bueno; al recibirlo, `aprobada: true` en su línea y sale a todo color (orden de Alejandro, 30-dic-2026).
// El gris no apaga nada: qué federaciones traen marcas lo dice el servidor.
import React, { useState, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { idiomaApp } from "./i18n/capa.js";
import { Atras } from "./atras.js";
import { Bandera, nombrePais } from "./Desplegable.jsx";

const w = (c) => `/haltero/${c}.webp`;
export const FEDERACIONES = [
  { id: "es", pais: "España", nombre: "Real Federación Española de Halterofilia", logo: w("es"), lista: true, aprobada: true },
  { id: "ie", pais: "Irlanda", nombre: "Weightlifting Ireland", logo: w("ie") },
  { id: "gb", pais: "Reino Unido", nombre: "British Weight Lifting", logo: w("gb"), tambien: "Gran Bretaña Inglaterra Escocia Gales Great Britain England Scotland Wales UK" },
  { id: "fr", pais: "Francia", nombre: "Fédération Française d’Haltérophilie-Musculation", logo: w("fr") },
  { id: "de", pais: "Alemania", nombre: "Bundesverband Deutscher Gewichtheber", logo: w("de"), fondo: "#0a2e1a" },
  { id: "at", pais: "Austria", nombre: "Österreichischer Gewichtheberverband", logo: w("at") },
  { id: "ch", pais: "Suiza", nombre: "Swiss Weightlifting", logo: w("ch") },
  { id: "be-fr", pais: "Bélgica", nombre: "Ligue Francophone des Poids & Haltères", logo: w("be-fr") },
  { id: "be-vl", pais: "Bélgica", nombre: "Vlaamse Gewichtheffers Federatie", logo: w("be-vl") },
  { id: "nl", pais: "Países Bajos", nombre: "Nederlandse Gewichthef Bond", logo: w("nl"), tambien: "Holanda Holland" },
  { id: "lu", pais: "Luxemburgo", nombre: "Powerlifting & Weightlifting Federation Luxembourg", logo: w("lu") },
  { id: "it", pais: "Italia", nombre: "Federazione Italiana Pesistica", logo: w("it"), fondo: "#14305c" },
  { id: "pt", pais: "Portugal", nombre: "Federação de Halterofilismo de Portugal", logo: w("pt") },
  { id: "se", pais: "Suecia", nombre: "Svenska Tyngdlyftningsförbundet", logo: w("se") },
  { id: "fi", pais: "Finlandia", nombre: "Suomen Painonnostoliitto", logo: w("fi") },
  { id: "no", pais: "Noruega", nombre: "Norges Vektløfterforbund", logo: w("no") },
  { id: "is", pais: "Islandia", nombre: "Lyftingasamband Íslands", logo: w("is") },
  { id: "pl", pais: "Polonia", nombre: "Polski Związek Podnoszenia Ciężarów", logo: "/haltero/pl.svg" },
  { id: "hu", pais: "Hungría", nombre: "Magyar Súlyemelő Szövetség", logo: w("hu") },
  { id: "tr", pais: "Turquía", nombre: "Türkiye Halter Federasyonu", logo: w("tr") },
  { id: "ar", pais: "Argentina", nombre: "Federación Argentina de Pesas", logo: w("ar") },
  { id: "dk", pais: "Dinamarca", nombre: "Dansk Vægtløftning", logo: "/haltero/dk.svg", fondo: "#0a2e1a" },
];
const pais = (f) => f.id.slice(0, 2);
/** Por orden alfabético del país en el idioma de la app. */
export const enOrden = (nombre = (f) => f.pais) => FEDERACIONES.slice().sort((a, b) => nombre(a).localeCompare(nombre(b), idiomaApp()) || a.id.localeCompare(b.id));

/** El logo de una federación: en gris hasta su visto bueno. */
export const LogoFederacion = ({ f, lado = 72 }) => (f.logo ? (
  <span data-logo={f.aprobada ? "color" : "gris"} style={{ flexShrink: 0, width: lado, height: lado, boxSizing: "border-box", padding: 6, borderRadius: 14, background: f.fondo || "#fff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", filter: f.aprobada ? "none" : "grayscale(1)" }}>
    <img src={f.logo} alt={f.nombre} draggable="false" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
  </span>) : null);

const SUELTAS = { ø: "o", ł: "l", ı: "i", ß: "ss", æ: "ae", ð: "d", þ: "th" };
/** Sin mayúsculas, acentos ni signos: «Turquía», «TURQUIA» y «turquia» son lo mismo. */
export const llano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øłıßæðþ]/g, (c) => SUELTAS[c]).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const enIngles = (f) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(pais(f).toUpperCase()); } catch { return ""; } };
/** Lo escrito casa con el principio de cualquier palabra del país (idioma de la app, español o inglés) o de la federación. */
export const buscarFederacion = (lista, texto, nombre = (f) => f.pais) => {
  const q = llano(texto); if (!q) return [];
  const casa = (t) => (" " + llano(t)).includes(" " + q);
  const porPais = (f) => casa(nombre(f)) || casa(f.pais) || casa(enIngles(f)) || casa(f.tambien);
  return [...lista.filter(porPais), ...lista.filter((f) => !porPais(f) && casa(f.nombre))];
};

/** `propias`: las de su país cuando hay más de una (Bélgica). Se enseñan solo esas, con un botón para ver el resto.
 *  Arriba, la tira de logos que se desliza; debajo, un botón despliega el buscador y el listado (orden de Alejandro, 31-dic-2026). */
export default function Federaciones({ elegida, alElegir, en, T, propias = [] }) {
  const NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif", nombre = (f) => nombrePais(pais(f), en, f.pais);
  const [busca, setBusca] = useState(""), [todas, setTodas] = useState(false), [abierto, setAbierto] = useState(false), tira = useRef(null);
  const pocas = propias.length > 1 && !todas, lista = pocas ? propias : enOrden(nombre);
  const buscando = !!llano(busca), halladas = buscando ? buscarFederacion(lista, busca, nombre) : lista;
  // La tira se abre por la que tiene puesta.
  useLayoutEffect(() => {
    const c = tira.current, a = c && c.querySelector('[aria-pressed="true"]');
    if (a) c.scrollLeft = a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2;
  }, [elegida, pocas]);
  const cerrar = () => { setAbierto(false); setBusca(""); }, elige = (id) => { cerrar(); alElegir(id); };
  const repetida = (f) => FEDERACIONES.filter((x) => pais(x) === pais(f)).length > 1;
  return (
    <div data-federaciones={elegida || ""} style={{ marginBottom: 12 }}>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 900, color: T.t1, fontFamily: NUN, lineHeight: 1.25 }}>{en ? "Your federation" : "Tu federación"}</div>
        <div style={{ fontSize: 13, color: T.t2, fontFamily: DM }}>{pocas ? (en ? "There is more than one in your country: choose yours" : "En tu país hay más de una: elige la tuya") : (en ? "Swipe and tap yours" : "Desliza y toca la tuya")}</div>
      </div>
      <div ref={tira} data-tira-federaciones style={{ position: "relative", display: "flex", gap: 8, overflowX: "auto", padding: "2px 2px 8px", scrollbarWidth: "thin", scrollbarColor: `${T.bW} transparent`, WebkitOverflowScrolling: "touch" }}>
        {(pocas ? propias : enOrden(nombre)).map((f, i, l) => { const a = f.id === elegida; return (
          <button key={f.id} type="button" data-logo-federacion={f.id} aria-pressed={a} aria-label={`${nombre(f)}: ${f.nombre}`} onClick={() => alElegir(f.id)}
            style={{ flex: "0 0 108px", marginLeft: pocas && !i ? "auto" : 0, marginRight: pocas && i === l.length - 1 ? "auto" : 0, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "10px 6px", borderRadius: 16, cursor: "pointer",
              background: a ? "rgba(77,201,122,0.2)" : "rgba(255,255,255,0.04)", border: `2px solid ${a ? T.g1 : T.bW}` }}>
            <LogoFederacion f={f} lado={76} />
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontSize: 13, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.15 }}><Bandera code={pais(f)} w={18} />{nombre(f)}</span>
            {repetida(f) && <span translate="no" style={{ fontSize: 11, color: T.t2, fontFamily: DM, lineHeight: 1.2 }}>{f.nombre}</span>}
          </button>); })}
      </div>
      {!pocas && <button type="button" data-abrir-buscador aria-haspopup="dialog" onClick={() => setAbierto(true)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", minHeight: 48, margin: "4px 0 8px", padding: "10px 14px", boxSizing: "border-box", background: "rgba(255,255,255,0.06)", border: `1.5px solid ${T.bW}`, borderRadius: 14, color: T.t1, fontSize: 15, fontWeight: 800, fontFamily: NUN, cursor: "pointer" }}>
        <span>{en ? "Search by country" : "Buscar por país"}</span><span aria-hidden="true">🔎</span></button>}
      {!pocas && abierto && createPortal(
      <div role="dialog" aria-modal="true" aria-label={en ? "Search by country" : "Buscar por país"} data-paises onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}
        style={{ position: "fixed", inset: 0, zIndex: 2500, background: "rgba(6,20,9,0.9)", display: "flex", alignItems: "flex-start", justifyContent: "center", boxSizing: "border-box",
          padding: "calc(20px + env(safe-area-inset-top,0px)) 16px calc(20px + env(safe-area-inset-bottom,0px))" }}><Atras cerrar={cerrar}/>
      <div style={{ width: "100%", maxWidth: 420, height: "min(600px,100%)", display: "flex", flexDirection: "column", boxSizing: "border-box", overflow: "hidden", background: "linear-gradient(180deg,#1d3a14,#142a0e)", border: `1.5px solid ${T.bW}`, borderRadius: 22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 8px 8px 18px", flexShrink: 0 }}>
        <span style={{ fontSize: 17, fontWeight: 900, color: T.t1, fontFamily: NUN }}>{en ? "Search by country" : "Buscar por país"}</span>
        <button type="button" data-cerrar-paises onClick={cerrar} aria-label={en ? "Close" : "Cerrar"}
          style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 22, border: "none", background: "rgba(255,255,255,0.1)", color: T.t1, fontSize: 18, fontWeight: 900, cursor: "pointer" }}>✕</button>
      </div>
      <form data-busca-federacion onSubmit={(e) => { e.preventDefault(); if (buscando && halladas.length) elige(halladas[0].id); }} style={{ margin: "0 14px 8px", flexShrink: 0 }}>
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          placeholder={en ? "Type your country" : "Escribe tu país"} aria-label={en ? "Type your country" : "Escribe tu país"}
          style={{ width: "100%", boxSizing: "border-box", minHeight: 48, padding: "10px 14px", fontSize: 16, fontFamily: DM, color: T.t1, background: "rgba(255,255,255,0.06)", border: `1.5px solid ${T.bW}`, borderRadius: 14 }} />
      </form>
      <div data-lista-paises style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch", padding: "0 14px 14px" }}>
      {halladas.map((f) => { const a = f.id === elegida; return (
        <button key={f.id} type="button" data-federacion={f.id} aria-pressed={a} onClick={() => elige(f.id)}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 48, padding: "7px 8px", boxSizing: "border-box", textAlign: "left", background: a ? "rgba(77,201,122,0.2)" : "transparent", border: "none", borderBottom: `1px solid ${T.bW}`, cursor: "pointer" }}>
          <Bandera code={pais(f)} w={28} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.2 }}>{nombre(f)}</span>
            <span translate="no" style={{ display: "block", fontSize: 12, color: T.t2, fontFamily: DM, lineHeight: 1.25, overflowWrap: "anywhere" }}>{f.nombre}</span>
          </span>
          {a && <span aria-hidden="true" style={{ color: T.g1, fontWeight: 900 }}>✓</span>}
        </button>); })}
      {buscando && !halladas.length && <div data-sin-pais role="status" style={{ fontSize: 13.5, lineHeight: 1.4, color: T.t2, fontFamily: DM, marginTop: 8, textAlign: "center" }}>{en ? "Your country isn’t on the list yet." : "Tu país todavía no está en la lista."}</div>}
      </div></div></div>, document.body)}
      {pocas && <div style={{ textAlign: "center" }}><button type="button" data-todas-federaciones onClick={() => setTodas(true)} style={{ background: "none", border: "none", minHeight: 44, padding: "10px 4px", color: T.t2, fontSize: 13, fontWeight: 700, fontFamily: DM, textDecoration: "underline", cursor: "pointer" }}>{en ? "See all countries" : "Ver todos los países"}</button></div>}
    </div>
  );
}
