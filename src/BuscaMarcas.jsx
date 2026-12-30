// Marcas oficiales por nombre (30-dic-2026, por orden de Alejandro): buscar → comprobar que eres tú → traerlas.
// Lee gbh-server (/haltero/*), que a su vez lee la web pública de la federación. Aquí nadie escribe marcas a mano.
// Qué federaciones están abiertas lo dice el servidor (HALTERO_FEDERACIONES): cerrada, esto no se pinta.
import React, { useState } from "react";
import { Atras, NIVEL_DETALLE } from "./atras.js";

export const porqueFed = (motivo, en) => ({
  nombre_corto: en ? "Write your name and surname." : "Escribe tu nombre y tu apellido.",
  nadie: en ? "We can’t find anyone with that name. Write it exactly as on your licence, with your language’s own letters." : "No encontramos a nadie con ese nombre. Escríbelo como en tu licencia, con las letras propias de tu idioma.",
  sin_marcas: en ? "Your federation hasn’t published any results for this athlete yet." : "Tu federación todavía no ha publicado marcas de este deportista.",
  no_cuadra: en ? "This athlete’s details don’t match the sex or age in your profile. Check your profile." : "Los datos de este deportista no encajan con el sexo o la edad de tu perfil. Revisa tu perfil.",
  otro_deportista: en ? "You already have another athlete’s history here. Delete it first if it isn’t yours." : "Ya tienes aquí el historial de otro deportista. Bórralo antes si no es el tuyo.",
  freno: en ? "You’ve searched many times in a row. Wait ten minutes and try again." : "Has buscado muchas veces seguidas. Espera diez minutos y vuelve a probar.",
  web_caida: en ? "The federation’s website isn’t answering. Nothing has changed; try again in a while." : "La web de la federación no responde. No ha cambiado nada; prueba dentro de un rato.",
}[motivo] || null);

export default function BuscaMarcas({ fed, deportista, pedir, alTraer, ponAviso, porque, num, en, T, E, sfx }) {
  const [nombre, setNombre] = useState(deportista || "");
  const [lista, setLista] = useState(null);      // candidatos de la última búsqueda
  const [ficha, setFicha] = useState(null);      // { id, nombre, club, competiciones, ultimas }
  const [ocupado, setOcupado] = useState(false);
  const hacer = async (ruta, cuerpo, alIrBien) => {
    if (ocupado) return;
    sfx && sfx("tap"); setOcupado(true); ponAviso(null);
    const r = await pedir(ruta, { fed, ...cuerpo });
    if (r?.ok) await alIrBien(r); else ponAviso({ mal: true, texto: porque(r?.motivo || "red") });
    setOcupado(false);
  };
  const buscar = () => hacer("buscar", { nombre }, (r) => { setLista(r.candidatos); if (!r.candidatos.length) ponAviso({ mal: true, texto: porque("nadie") }); });
  const abrir = (c) => hacer("ficha", { id: c.id }, (r) => setFicha({ ...r, id: c.id }));
  const traer = () => hacer("importar", { id: ficha.id }, async (r) => { await alTraer(r); setFicha(null); setLista(null); });
  const volver = () => { setFicha(null); ponAviso(null); };
  const apagado = { opacity: ocupado ? 0.6 : 1 };

  if (ficha) return (
    <div data-haltero-confirmar>
      <Atras nivel={NIVEL_DETALLE} cerrar={volver} />
      <div style={E.titulo}>{en ? "Is this you?" : "¿Eres tú?"}</div>
      <div translate="no" style={{ ...E.letra, color: T.t1, fontWeight: 800 }}>{ficha.nombre}</div>
      {ficha.club && <div translate="no" style={E.letra}>{ficha.club}</div>}
      <div style={{ ...E.letra, margin: "10px 0 2px" }}>{en ? "Latest competitions" : "Últimas competiciones"}</div>
      {ficha.ultimas.map((f, i) => (
        <div key={i} data-ultima style={{ padding: "8px 0", borderTop: `1px solid ${T.bW}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, ...E.letra, color: T.t1, fontWeight: 700 }}>
            <span translate="no" style={{ minWidth: 0, overflowWrap: "anywhere" }}>{f.competicion}</span><span style={{ flexShrink: 0, color: T.au2 }}>{f.anio}</span></div>
          <div style={{ ...E.letra, color: T.t1 }}>{num(f.arrancada)} + {num(f.dosTiempos)} = <b>{num(f.total)}</b></div>
        </div>))}
      <button data-haltero-si disabled={ocupado} onClick={traer} style={{ ...E.boton, ...apagado, marginTop: 12 }}>{ocupado ? (en ? "Bringing your results…" : "Trayendo tus marcas…") : (en ? "Yes, bring my results" : "Sí, traer mis marcas")}</button>
      <button data-haltero-no disabled={ocupado} onClick={() => { sfx && sfx("tap"); volver(); }} style={{ ...E.hueco, marginTop: 8 }}>{en ? "It’s not me" : "No soy yo"}</button>
    </div>
  );
  return (
    <form data-haltero-buscar onSubmit={(e) => { e.preventDefault(); buscar(); }}>
      <div style={E.titulo}>{en ? "Bring your official results" : "Trae tus marcas oficiales"}</div>
      <label style={{ ...E.letra, display: "block", color: T.t1 }}>{en ? "Your name and surname, as on your licence" : "Tu nombre y apellidos, como en tu licencia"}
        <input type="text" value={nombre} maxLength={80} autoComplete="name" enterKeyHint="search" onChange={(e) => setNombre(e.target.value)}
          style={{ width: "100%", boxSizing: "border-box", minHeight: 48, borderRadius: 14, border: `2px solid ${T.bW}`, background: "rgba(0,0,0,0.25)", color: T.t1, fontSize: 16, padding: "0 14px", margin: "8px 0 10px" }} /></label>
      <button type="submit" disabled={ocupado} style={{ ...E.boton, ...apagado }}>{ocupado ? (en ? "Searching…" : "Buscando…") : (en ? "Search" : "Buscar")}</button>
      {lista?.length > 0 && <div style={{ marginTop: 14 }}>
        <div style={{ ...E.letra, marginBottom: 6 }}>{en ? "Tap your name" : "Toca tu nombre"}</div>
        {lista.map((c) => (
          <button key={c.id} type="button" data-candidato={c.id} disabled={ocupado} onClick={() => abrir(c)}
            style={{ ...E.hueco, ...apagado, borderColor: T.bW, textAlign: "left", marginBottom: 8 }}>
            <span translate="no" style={{ display: "block" }}>{c.nombre}</span>
            {c.club && <span translate="no" style={{ ...E.letra, display: "block", fontSize: 12.5, fontWeight: 600 }}>{c.club}</span>}
          </button>))}
      </div>}
      <div data-nota-fuente style={{ ...E.letra, fontSize: 12.5, lineHeight: 1.4, marginTop: 14 }}>{en ? "Data taken from the results your federation publishes on its website. This app is not sponsored by it and is not a collaboration with it." : "Datos extraídos de los resultados que tu federación publica en su web. Esta app no está patrocinada por ella ni es una colaboración con ella."}</div>
    </form>
  );
}
