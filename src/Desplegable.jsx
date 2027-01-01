// Banderas dibujadas y desplegable de idiomas (30-dic-2026). Ocho botones en fila no caben en un móvil, y Windows
// no dibuja las banderas en emoji: enseña dos letras. La lista va en un portal con posición fija, así ninguna
// tarjeta la recorta, y se ajusta siempre a la ventana (móvil y ordenador).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BANDERAS, elegirIdioma, idiomaApp, regional, cadena } from "./i18n/capa.js";

// Franjas: [dirección, colores, pesos]; cruces nórdicas: [fondo, cruz, borde]
const FRANJAS = {
  es: ["h", ["#c60b1e", "#ffc400", "#c60b1e"], [1, 2, 1]], de: ["h", ["#111", "#d00", "#ffce00"]], fr: ["v", ["#0055a4", "#fff", "#ef4135"]],
  it: ["v", ["#009246", "#fff", "#ce2b37"]], ie: ["v", ["#169b62", "#fff", "#ff883e"]], at: ["h", ["#ed2939", "#fff", "#ed2939"]],
  be: ["v", ["#111", "#fae042", "#ed2939"]], nl: ["h", ["#ae1c28", "#fff", "#21468b"]], lu: ["h", ["#ed2939", "#fff", "#00a1de"]],
  pt: ["v", ["#006600", "#ff0000"], [2, 3]], mx: ["v", ["#006847", "#fff", "#ce1126"]],
  pl: ["h", ["#fff", "#dc143c"]], hu: ["h", ["#ce2939", "#fff", "#477050"]], ar: ["h", ["#74acdf", "#fff", "#74acdf"]], tr: ["h", ["#e30a17"]],
};
const CRUZ = { se: ["#006aa7", "#fecc00"], fi: ["#fff", "#003580"], dk: ["#c8102e", "#fff"], no: ["#ba0c2f", "#00205b", "#fff"], is: ["#02529c", "#dc1e35", "#fff"] };
const IGUAL = { sv: "se" };
// El inglés lleva las dos: Estados Unidos arriba a la izquierda y Reino Unido abajo a la derecha, partidas en diagonal.
// En las federaciones cada país conserva la suya (`gb`, `us`).
const RU = <><rect width="30" height="20" fill="#012169" /><path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4" /><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" strokeWidth="1.6" /><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6.6" /><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="4" /></>;
const EEUU = <><rect width="30" height="20" fill="#fff" />{[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={i * 20 / 13} width="30" height={20 / 13} fill="#b22234" />)}<rect width="13" height={140 / 13} fill="#3c3b6e" />{[2, 5.3, 8.6].flatMap((y) => [2.2, 5.1, 8, 10.9].map((x) => <circle key={x + "-" + y} cx={x} cy={y} r=".85" fill="#fff" />))}</>;

export function Bandera({ code, w = 26 }) {
  const c = IGUAL[code] || code, h = Math.round(w * 2 / 3);
  let d = null;
  if (FRANJAS[c]) {
    const [dir, col, pesos = col.map(() => 1)] = FRANJAS[c], suma = pesos.reduce((a, b) => a + b, 0);
    let y = 0;
    d = col.map((f, i) => {
      const t = pesos[i] / suma * (dir === "h" ? 20 : 30), r = dir === "h" ? { x: 0, y, width: 30, height: t } : { x: y, y: 0, width: t, height: 20 };
      y += t;
      return <rect key={i} {...r} fill={f} />;
    });
    if (c === "pt") d.push(<circle key="e" cx="12" cy="10" r="4" fill="#ffcc00" />, <path key="s" d="M10 8h4v2.4a2 2 0 0 1-4 0z" fill="#d00" stroke="#fff" strokeWidth=".7" />);
    if (c === "mx") d.push(<path key="r" d="M12.2 10.6a2.9 2.9 0 0 0 5.6 0" fill="none" stroke="#006847" strokeWidth="1" />, <path key="e" d="M15 6.8c1.5.3 2.2 1.500 1.900 2.900-.2 1.100-1 1.800-1.900 1.800s-1.700-.7-1.900-1.800c.7.2 1.100-.1 1.200-.7-.6-.2-.7-1.600.7-2.200z" fill="#8c5a2b" />);
    if (c === "ar") d.push(<circle key="e" cx="15" cy="10" r="2.3" fill="#f6b40e" />);
    if (c === "tr") d.push(<circle key="e" cx="11" cy="10" r="5" fill="#fff" />, <circle key="i" cx="12.3" cy="10" r="4" fill="#e30a17" />, <path key="s" d="M15.4 10l2.9-.9-1.8 2.4V8.5l1.8 2.4z" fill="#fff" />);
    if (c === "es") d.push(<rect key="e" x="7" y="7.6" width="3.4" height="4.8" rx="1" fill="#ad1519" />);
  } else if (CRUZ[c]) {
    const [fondo, cruz, borde] = CRUZ[c];
    d = <><rect width="30" height="20" fill={fondo} />{borde && <path d="M10.5 0v20M0 10h30" stroke={borde} strokeWidth="5.4" />}<path d="M10.5 0v20M0 10h30" stroke={cruz} strokeWidth={borde ? 2.7 : 4} /></>;
  } else if (c === "gb") d = RU;
  else if (c === "us") d = EEUU;
  else if (c === "en") d = <>{EEUU}<g style={{ clipPath: "polygon(30px 0, 30px 20px, 0 20px)" }}>{RU}</g><path d="M30 0L0 20" stroke="#fff" strokeWidth="1.2" /></>;
  else if (c === "ch") d = <><rect width="30" height="20" fill="#d52b1e" /><path d="M15 4v12M9 10h12" stroke="#fff" strokeWidth="3.8" /></>;
  return <svg viewBox="0 0 30 20" width={w} height={h} aria-hidden="true" focusable="false" style={{ display: "block", flexShrink: 0, borderRadius: 3, boxShadow: "0 0 0 1px rgba(255,255,255,0.28)" }}>{d}</svg>;
}

const mayus = (t) => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
const conNombre = (tipo, region, code, si) => { try { return mayus(new Intl.DisplayNames([region], { type: tipo }).of(code)) || si; } catch { return si; } };
/** El país en el idioma de la app, sin diccionario: lo da el navegador. */
export const nombrePais = (code, en, si) => conNombre("region", regional(en), code.toUpperCase(), si);

export function SelectorIdioma({ setLang, alTocar, en }) {
  const guardado = idiomaApp(), ya = guardado === "es" && en ? "en" : guardado;   // en la primera visita aún no hay nada guardado
  const esp = ya === "es" || ya === "mx", boton = useRef(null), lista = useRef(null);
  const [sitio, setSitio] = useState(null);
  // En español: «Alemán · Deutsch». En los demás, primero el nombre propio, para que cualquiera encuentre el suyo.
  const nombres = (b) => { if (b.code === "mx") return [b.nombre, conNombre("region", esp ? "es" : regional(true), "MX", "México")]; const t = conNombre("language", esp ? "es" : regional(true), b.code, b.nombre); return esp ? [t, b.nombre] : [b.nombre, t]; };
  const actual = BANDERAS.find((b) => b.code === ya) || BANDERAS[0];

  const abrir = () => {
    alTocar && alTocar();
    if (sitio) return setSitio(null);
    const r = boton.current.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
    const ancho = Math.min(256, W - 24), alto = BANDERAS.length * 46 + 12, bajo = H - r.bottom - 18, sobre = r.top - 18, arriba = bajo < alto && sobre > bajo;
    setSitio({ width: ancho, left: Math.max(12, Math.min(r.right - ancho, W - ancho - 12)), maxHeight: Math.max(150, Math.min(alto, arriba ? sobre : bajo)), ...(arriba ? { bottom: H - r.top + 6 } : { top: r.bottom + 6 }) });
  };
  const cerrar = (foco) => { setSitio(null); if (foco) boton.current?.focus(); };
  useLayoutEffect(() => { if (sitio) (lista.current?.querySelector("[aria-selected=true]") || lista.current?.firstChild)?.focus({ preventScroll: true }); }, [!!sitio]);
  useEffect(() => {
    if (!sitio) return;
    const fuera = (e) => { if (!lista.current?.contains(e.target) && !boton.current?.contains(e.target)) setSitio(null); };
    const mueve = (e) => { if (e.type === "resize" || !lista.current?.contains(e.target)) setSitio(null); };
    document.addEventListener("pointerdown", fuera, true); window.addEventListener("scroll", mueve, true); window.addEventListener("resize", mueve);
    return () => { document.removeEventListener("pointerdown", fuera, true); window.removeEventListener("scroll", mueve, true); window.removeEventListener("resize", mueve); };
  }, [!!sitio]);
  const teclas = (e) => {
    const o = [...lista.current.children], i = o.indexOf(document.activeElement);
    const a = { ArrowDown: Math.min(i + 1, o.length - 1), ArrowUp: Math.max(i - 1, 0), Home: 0, End: o.length - 1 }[e.key];
    if (a !== undefined) { e.preventDefault(); o[a].focus(); }
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); cerrar(true); }
  };
  const letra = { fontFamily: "'Nunito',system-ui,sans-serif", fontWeight: 800, fontSize: 15, color: "#e8faf0" };
  return (
    <>
      <button ref={boton} type="button" data-idioma={ya} translate="no" aria-haspopup="listbox" aria-expanded={!!sitio} aria-label={`${cadena(esp ? "Idioma" : "Language")}: ${nombres(actual)[0]}`} onClick={abrir}
        style={{ ...letra, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "6px 12px", background: "rgba(16,58,35,0.92)", border: "1.5px solid rgba(127,232,156,0.55)", borderRadius: 12, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
        <Bandera code={ya} w={24} /><span>{nombres(actual)[0]}</span>
        <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true" style={{ transform: sitio ? "rotate(180deg)" : "none" }}><path d="M1 1l4 4 4-4" fill="none" stroke="#7fe89c" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      {sitio && createPortal(
        <div ref={lista} role="listbox" data-idiomas aria-label={cadena(esp ? "Idioma" : "Language")} translate="no" onKeyDown={teclas}
          style={{ position: "fixed", ...sitio, zIndex: 99999, overflowY: "auto", overscrollBehavior: "contain", boxSizing: "border-box", padding: 5, background: "#0f3a22", border: "1.5px solid rgba(127,232,156,0.55)", borderRadius: 14, boxShadow: "0 14px 40px rgba(0,0,0,0.6)" }}>
          {BANDERAS.map((b) => { const [uno, dos] = nombres(b), a = b.code === ya; return (
            <button key={b.code} type="button" role="option" aria-selected={a} lang={b.code === "mx" ? "es-MX" : b.code} data-code={b.code} onClick={() => { cerrar(true); if (!a) { alTocar && alTocar(); elegirIdioma(b.code, setLang); } }}
              style={{ ...letra, display: "flex", alignItems: "center", gap: 11, width: "100%", minHeight: 46, padding: "6px 10px", background: a ? "rgba(77,201,122,0.24)" : "transparent", border: "none", borderRadius: 10, cursor: "pointer", textAlign: "left" }}>
              <Bandera code={b.code} w={28} /><span style={{ flex: 1, minWidth: 0 }}>{uno}{dos && dos.toLowerCase() !== uno.toLowerCase() && <span style={{ fontWeight: 600, fontSize: 12.5, color: "#a9d9b8" }}> · {dos}</span>}</span>
              {a && <span aria-hidden="true" style={{ color: "#7fe89c" }}>✓</span>}
            </button>); })}
        </div>, document.body)}
    </>
  );
}
