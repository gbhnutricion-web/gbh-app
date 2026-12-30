// Federaciones de halterofilia por país, en tarjetas que se deslizan (30-dic-2026, por orden de Alejandro, con sus logos).
// Quitar un logo = `logo: ""` en su línea: la tarjeta enseña el nombre. `lista` = se importa con el Excel oficial.
// Logo en gris hasta que la federación dé el visto bueno; al recibirlo, `aprobada: true` en su línea y sale a todo color (orden de Alejandro, 30-dic-2026).
// El gris no apaga nada: qué federaciones traen marcas lo dice el servidor.
import React, { useEffect, useRef, useState } from "react";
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
const DE_IDIOMA = { de: "de", fr: "fr", pt: "pt", sv: "se", fi: "fi", it: "it", en: "ie" };
/** España primero; después la del idioma de la app; el resto, por orden alfabético en ese idioma. */
export const enOrden = (idioma, nombre = (f) => f.pais) => {
  const p = (f) => (f.lista ? 0 : pais(f) === DE_IDIOMA[idioma] ? 1 : 2);
  return FEDERACIONES.slice().sort((a, b) => p(a) - p(b) || nombre(a).localeCompare(nombre(b)) || a.id.localeCompare(b.id));
};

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

export default function Federaciones({ elegida, alElegir, en, T }) {
  const tira = useRef(null), NUN = "'Nunito',sans-serif", DM = "'DM Sans',sans-serif";
  const lista = enOrden(idiomaApp(), (f) => nombrePais(pais(f), en, f.pais));
  const [idx, setIdx] = useState(() => Math.max(0, lista.findIndex((f) => f.id === elegida)));
  const [busca, setBusca] = useState("");
  const halladas = buscarFederacion(lista, busca, (f) => nombrePais(pais(f), en, f.pais));
  const elegir = (f) => { setBusca(""); ir(lista.indexOf(f)); alElegir(f.id); };
  const raton = useRef(null), arrastrado = useRef(false);
  const ir = (i, suave = true) => {
    const t = tira.current, c = t?.children[i];
    if (c) t.scrollTo({ left: c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior: suave ? "smooth" : "auto" });
  };
  useEffect(() => { ir(idx, false); }, []);   // solo al abrir: después manda el dedo
  // La del centro es la activa, igual que en el selector de programación.
  const alDeslizar = () => {
    const t = tira.current, centro = t.scrollLeft + t.clientWidth / 2;
    let mejor = 0, dist = Infinity;
    [...t.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centro); if (d < dist) { dist = d; mejor = i; } });
    setIdx(mejor);
  };
  // Con el dedo desliza el navegador; con ratón, en ordenador, se arrastra igual.
  const bajar = (e) => { arrastrado.current = false; if (e.pointerType === "mouse" && e.button === 0) raton.current = { x: e.clientX, s: tira.current.scrollLeft }; };
  useEffect(() => {
    const mover = (e) => {
      const r = raton.current, t = tira.current; if (!r || !t) return;
      if (Math.abs(e.clientX - r.x) > 6) { arrastrado.current = true; t.style.scrollSnapType = "none"; t.style.cursor = "grabbing"; }
      if (arrastrado.current) t.scrollLeft = r.s - (e.clientX - r.x);
    };
    const soltar = () => {
      const t = tira.current; if (!raton.current) return; raton.current = null;
      if (t && arrastrado.current) { t.style.scrollSnapType = "x mandatory"; t.style.cursor = "grab"; setTimeout(() => { arrastrado.current = false; }, 60); }   // el clic de soltar no cuenta
    };
    window.addEventListener("pointermove", mover); window.addEventListener("pointerup", soltar); window.addEventListener("pointercancel", soltar);
    return () => { window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar); window.removeEventListener("pointercancel", soltar); };
  }, []);
  // Tocar la del centro la elige; tocar una de los lados la trae al centro.
  const tocar = (f, i) => { if (arrastrado.current) { arrastrado.current = false; return; } if (i === idx) alElegir(f.id); else ir(i); };
  return (
    <div data-federaciones={elegida || ""} style={{ marginBottom: 16 }}>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 900, color: T.t1, fontFamily: NUN, lineHeight: 1.25 }}>{en ? "Your federation" : "Tu federación"}</div>
        <div style={{ fontSize: 13, color: T.t2, fontFamily: DM }}>{en ? "Swipe and tap your country" : "Desliza y toca tu país"}</div>
      </div>
      <div ref={tira} className="gbh-fed-tira" onScroll={alDeslizar} onPointerDown={bajar} role="radiogroup" aria-label={en ? "Your federation" : "Tu federación"}
        style={{ position: "relative", display: "flex", gap: 12, overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", overscrollBehaviorX: "contain", margin: "0 -16px", padding: "6px max(14%, calc(50% - 107px)) 10px", boxSizing: "border-box", cursor: "grab", userSelect: "none", WebkitUserSelect: "none" }}>
        {lista.map((f, i) => { const a = f.id === elegida, activa = i === idx; return (
          <button key={f.id} type="button" role="radio" aria-checked={a} data-federacion={f.id} title={f.nombre} data-activa={activa ? "" : undefined} onClick={() => tocar(f, i)}
            style={{ flex: "0 0 min(100%, 214px)", scrollSnapAlign: "center", display: "flex", flexDirection: "column", gap: 9, padding: 7, background: a ? "rgba(77,201,122,0.2)" : "rgba(255,255,255,0.05)", border: `2px solid ${activa ? T.g2 : T.bW}`, borderRadius: 18, cursor: "inherit", opacity: activa ? 1 : 0.55, transform: activa ? "scale(1)" : "scale(0.92)", transition: "transform .25s, opacity .25s" }}>
            <span style={{ height: 140, width: "100%", boxSizing: "border-box", padding: 12, borderRadius: 12, background: f.fondo || "#fff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", filter: f.aprobada ? "none" : "grayscale(1)" }} data-logo={f.aprobada ? "color" : "gris"}>
              {f.logo ? <img src={f.logo} alt={f.nombre} draggable="false" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
                : <span translate="no" style={{ fontSize: 14.5, fontWeight: 900, color: "#0d2818", fontFamily: NUN, lineHeight: 1.2, textAlign: "center" }}>{f.nombre}</span>}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "0 3px 3px", boxSizing: "border-box" }}>
              <Bandera code={pais(f)} w={30} />
              <span style={{ flex: 1, minWidth: 0, textAlign: "left", fontSize: 16, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.15, overflowWrap: "anywhere" }}>{nombrePais(pais(f), en, f.pais)}</span>
              {a && <span aria-hidden="true" style={{ color: T.g1, fontWeight: 900 }}>✓</span>}
            </span>
          </button>); })}
      </div>
      <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", gap: 5, margin: "2px 0 8px" }}>
        {lista.map((f, i) => <span key={f.id} style={{ width: i === idx ? 16 : 6, height: 6, borderRadius: 3, background: i === idx ? T.g2 : "rgba(255,255,255,0.25)", transition: "width .2s" }} />)}
      </div>
      <form data-busca-federacion onSubmit={(e) => { e.preventDefault(); if (halladas.length) elegir(halladas[0]); }} style={{ margin: "4px 0 10px" }}>
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          placeholder={en ? "Or type your country" : "O escribe tu país"} aria-label={en ? "Type your country" : "Escribe tu país"}
          style={{ width: "100%", boxSizing: "border-box", minHeight: 48, padding: "10px 14px", fontSize: 16, fontFamily: DM, color: T.t1, background: "rgba(255,255,255,0.06)", border: `1.5px solid ${T.bW}`, borderRadius: 14 }} />
        {halladas.map((f) => (
          <button key={f.id} type="button" data-hallada={f.id} onClick={() => elegir(f)}
            style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 48, marginTop: 6, padding: "8px 12px", boxSizing: "border-box", textAlign: "left", background: "rgba(77,201,122,0.12)", border: `1.5px solid ${T.bW}`, borderRadius: 14, cursor: "pointer" }}>
            <Bandera code={pais(f)} w={30} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 15.5, fontWeight: 800, color: T.t1, fontFamily: NUN, lineHeight: 1.2 }}>{nombrePais(pais(f), en, f.pais)}</span>
              <span translate="no" style={{ display: "block", fontSize: 12.5, color: T.t2, fontFamily: DM, lineHeight: 1.3 }}>{f.nombre}</span>
            </span>
          </button>))}
        {llano(busca) && !halladas.length && <div data-sin-pais role="status" style={{ fontSize: 13.5, lineHeight: 1.4, color: T.t2, fontFamily: DM, marginTop: 8, textAlign: "center" }}>{en ? "Your country isn’t on the list yet." : "Tu país todavía no está en la lista."}</div>}
      </form>
      <style>{`.gbh-fed-tira::-webkit-scrollbar{display:none}`}</style>
      <div data-nota-logos style={{ fontSize: 12.5, lineHeight: 1.4, color: T.t2, fontFamily: DM, marginTop: 6 }}>{en ? "Logos only identify each federation: there is no sponsorship or collaboration." : "Los logos solo identifican a cada federación: no hay patrocinio ni colaboración."}</div>
    </div>
  );
}
