import React, { useEffect, useState } from "react";
import { normalizarCodigo, textoMotivoSocio } from "./gimnasios.js";

// «Tu gimnasio» en el perfil. El código se escribe una vez: en cuanto el servidor lo acepta queda fijo y aquí
// solo se enseña el nombre. No cambia el plan ni el precio, por eso puede estar también en las apps de tienda.
export default function CodigoGimnasio({ id, lang, T, rpc, guardar, leer, alUnirse }) {
  const en = lang === "en";
  const [mio, setMio] = useState(() => leer(id));   // {gimnasio, puede} | null = aún no se sabe
  const [txt, setTxt] = useState("");
  const [visto, setVisto] = useState(null);         // {codigo, gimnasio}: comprobado, falta confirmar
  const [err, setErr] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const apuntar = (v) => { guardar(id, v); setMio(v); };
  useEffect(() => {
    let vivo = true;
    rpc("gbh_gimnasio_socio_mio", { p_profile: id }).then((r) => { if (vivo && r && r.ok) apuntar({ gimnasio: r.gimnasio || null, puede: !!r.puede }); });
    return () => { vivo = false; };
  }, [id]);
  if (!mio || (!mio.gimnasio && !mio.puede)) return null;

  const comprobar = async () => {
    const codigo = normalizarCodigo(txt, "SOC");
    if (!codigo) { setErr(textoMotivoSocio({ motivo: normalizarCodigo(txt) ? "es_del_dueno" : "no_existe" }, en)); return; }
    setOcupado(true); setErr("");
    const r = await rpc("gbh_gimnasio_socio_ver", { p_codigo: codigo });
    setOcupado(false);
    if (r && r.ok) setVisto({ codigo, gimnasio: r.gimnasio }); else setErr(textoMotivoSocio(r, en));
  };
  const confirmar = async () => {
    setOcupado(true); setErr("");
    const r = await rpc("gbh_gimnasio_socio_unir", { p_profile: id, p_codigo: visto.codigo });
    setOcupado(false);
    if (r && r.ok) { apuntar({ gimnasio: r.gimnasio || visto.gimnasio, puede: false }); alUnirse && alUnirse(); return; }
    if (r && r.motivo === "ya_usado" && r.gimnasio) { apuntar({ gimnasio: r.gimnasio, puede: false }); alUnirse && alUnirse(); return; }
    setErr(textoMotivoSocio(r, en)); if (r) setVisto(null);
  };
  const boton = { background: T.g1, border: "none", borderRadius: 10, padding: "10px 14px", color: T.t1, fontWeight: 900, fontSize: 13,
    fontFamily: "'Nunito',sans-serif", cursor: ocupado ? "wait" : "pointer", opacity: ocupado ? 0.6 : 1, flexShrink: 0 };
  const nota = { fontSize: 12, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.45, marginTop: 6 };
  return (
    <div data-consejo="gimnasio" style={{ padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
      <div style={{ fontSize: 10, color: T.t2, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'DM Sans',sans-serif", marginBottom: 3 }}>
        {en ? "Your gym" : "Tu gimnasio"}</div>
      {mio.gimnasio ? (
        <div style={{ fontSize: 14, fontWeight: 800, color: T.wh, fontFamily: "'DM Sans',sans-serif" }}>{"🏋\uFE0F"} {mio.gimnasio}</div>
      ) : visto ? (<>
        <div style={{ fontSize: 14, color: T.wh, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.45 }}>
          {en ? <>Is <b>{visto.gimnasio}</b> your gym? You won’t be able to change it later.</> : <>¿Tu gimnasio es <b>{visto.gimnasio}</b>? Después no se puede cambiar.</>}</div>
        <div style={nota}>{en ? "The people in your gym will see your first name, streak, game points and weight change in its ranking. The owner doesn’t see your weight."
          : "La gente de tu gimnasio verá en su ranking tu nombre de pila, tu racha, tus puntos de juego y tu cambio de peso. El dueño no ve tu peso."}</div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button onClick={confirmar} disabled={ocupado} style={boton}>{en ? "Yes, that’s it" : "Sí, es ese"}</button>
          <button onClick={() => { setVisto(null); setErr(""); }} disabled={ocupado} style={{ ...boton, background: "rgba(255,255,255,0.08)", color: T.t2 }}>{en ? "No, go back" : "No, volver"}</button>
        </div>
      </>) : (<>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={txt} onChange={(e) => { setTxt(e.target.value.toUpperCase()); setErr(""); }} maxLength={16} placeholder="SOC-XXXXXXXX"
            aria-label={en ? "Your gym’s code" : "Código de tu gimnasio"} autoCapitalize="characters" autoComplete="off"
            onKeyDown={(e) => e.key === "Enter" && txt.trim() && !ocupado && comprobar()}
            style={{ flex: 1, minWidth: 0, boxSizing: "border-box", background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.18)", borderRadius: 10,
              padding: "9px 11px", color: T.t1, fontSize: 16, fontWeight: 700, fontFamily: "'DM Sans',sans-serif" }} />
          <button onClick={comprobar} disabled={ocupado || !txt.trim()} style={{ ...boton, opacity: ocupado || !txt.trim() ? 0.5 : 1 }}>{en ? "Check" : "Comprobar"}</button>
        </div>
        <div style={nota}>{en ? "If your gym gave you a code, enter it here. It doesn’t change your plan or your price." : "Si tu gimnasio te ha dado un código, escríbelo aquí. No cambia tu plan ni tu precio."}</div>
      </>)}
      {err && <div role="alert" style={{ ...nota, color: "#FF8080" }}>{err}</div>}
    </div>
  );
}
