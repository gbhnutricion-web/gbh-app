// Federaciones de halterofilia por país, con buscador y lista por orden alfabético (30-dic-2026, por orden de Alejandro). El logo sale en la tarjeta de la elegida.
// Quitar un logo = `logo: ""` en su línea: la tarjeta enseña solo el nombre. `lista` = se importa con el Excel oficial.
// Logo en gris hasta que la federación dé el visto bueno; al recibirlo, `aprobada: true` en su línea y sale a todo color (orden de Alejandro, 30-dic-2026).
// El gris no apaga nada: qué federaciones traen marcas lo dice el servidor.
import React, { useState } from "react";
import { idiomaApp } from "./i18n/capa.js";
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

/** `propias`: las de su país cuando hay más de una (Bélgica). Se enseñan solo esas, con un botón para ver el resto. */
export default function Federaciones({ elegida, alElegir, en, T, propias = [] }) {
  const NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif", nombre = (f) => nombrePais(pais(f), en, f.pais);
  const [busca, setBusca] = useState(""), [todas, setTodas] = useState(false);
  const pocas = propias.length > 1 && !todas, lista = pocas ? propias : enOrden(nombre);
  const buscando = !!llano(busca), halladas = buscando ? buscarFederacion(lista, busca, nombre) : lista;
  return (
    <div data-federaciones={elegida || ""} style={{ marginBottom: 12 }}>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 900, color: T.t1, fontFamily: NUN, lineHeight: 1.25 }}>{en ? "Your federation" : "Tu federación"}</div>
        <div style={{ fontSize: 13, color: T.t2, fontFamily: DM }}>{pocas ? (en ? "There is more than one in your country: choose yours" : "En tu país hay más de una: elige la tuya") : (en ? "Type your country or choose it from the list" : "Escribe tu país o elígelo en la lista")}</div>
      </div>
      {!pocas && <form data-busca-federacion onSubmit={(e) => { e.preventDefault(); if (buscando && halladas.length) alElegir(halladas[0].id); }} style={{ margin: "0 0 8px" }}>
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          placeholder={en ? "Type your country" : "Escribe tu país"} aria-label={en ? "Type your country" : "Escribe tu país"}
          style={{ width: "100%", boxSizing: "border-box", minHeight: 48, padding: "10px 14px", fontSize: 16, fontFamily: DM, color: T.t1, background: "rgba(255,255,255,0.06)", border: `1.5px solid ${T.bW}`, borderRadius: 14 }} />
      </form>}
      {halladas.map((f) => { const a = f.id === elegida; return (
        <button key={f.id} type="button" data-federacion={f.id} aria-pressed={a} onClick={() => alElegir(f.id)}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 48, padding: "7px 8px", boxSizing: "border-box", textAlign: "left", background: a ? "rgba(77,201,122,0.2)" : "transparent", border: "none", borderBottom: `1px solid ${T.bW}`, cursor: "pointer" }}>
          <Bandera code={pais(f)} w={28} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.2 }}>{nombre(f)}</span>
            <span translate="no" style={{ display: "block", fontSize: 12, color: T.t2, fontFamily: DM, lineHeight: 1.25, overflowWrap: "anywhere" }}>{f.nombre}</span>
          </span>
          {a && <span aria-hidden="true" style={{ color: T.g1, fontWeight: 900 }}>✓</span>}
        </button>); })}
      {buscando && !halladas.length && <div data-sin-pais role="status" style={{ fontSize: 13.5, lineHeight: 1.4, color: T.t2, fontFamily: DM, marginTop: 8, textAlign: "center" }}>{en ? "Your country isn’t on the list yet." : "Tu país todavía no está en la lista."}</div>}
      {pocas && <div style={{ textAlign: "center" }}><button type="button" data-todas-federaciones onClick={() => setTodas(true)} style={{ background: "none", border: "none", minHeight: 44, padding: "10px 4px", color: T.t2, fontSize: 13, fontWeight: 700, fontFamily: DM, textDecoration: "underline", cursor: "pointer" }}>{en ? "See all countries" : "Ver todos los países"}</button></div>}
    </div>
  );
}
