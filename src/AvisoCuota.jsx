// Aviso al socio de un gimnasio: su cuota cambia y desde cuándo (31-dic-2026). El correo sale del servidor;
// esto lo repite dentro de la app hasta que lo cierra. Se pregunta una vez al día por móvil.
import React, { useEffect, useState } from "react";
import { dinero } from "./gimnasios.js";
import { regional } from "./i18n/capa.js";

export default function AvisoCuota({ id, lang, T, rpc, leer, guardar }) {
  const [a, setA] = useState(null), en = lang === "en";
  useEffect(() => {
    if (!id) return;
    const k = `gbh:cuota:${id}`, hoy = new Date().toDateString(), g = leer(k, null) || {};
    if (g.dia === hoy) { setA(g.aviso && g.vista !== g.aviso.clave ? g.aviso : null); return; }
    let vivo = true;
    rpc("gbh_plaza_cuota", { p_profile: id }).then((r) => {
      if (!r) return;
      const aviso = r.ok ? { gimnasio: r.gimnasio, moneda: r.moneda, nuevo: r.nuevo, desde: r.desde, clave: `${r.nuevo}|${r.desde}` } : null;
      guardar(k, { ...g, dia: hoy, aviso });
      if (vivo) setA(aviso && g.vista !== aviso.clave ? aviso : null);
    }).catch(() => {});
    return () => { vivo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!a || new Date(a.desde) < new Date()) return null;
  const cierra = () => { const k = `gbh:cuota:${id}`; guardar(k, { ...(leer(k, null) || {}), vista: a.clave }); setA(null); };
  const dia = new Date(a.desde).toLocaleDateString(regional(en), { day: "numeric", month: "long" }), imp = dinero(a.nuevo, a.moneda);
  return (
    <div role="status" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(86px + env(safe-area-inset-bottom, 0px))", zIndex: 102, maxWidth: 396, margin: "0 auto", background: T.bgCard, border: `2px solid ${T.au1}`, borderRadius: 18, padding: "12px 14px", boxShadow: "0 6px 0 rgba(0,0,0,0.35)", display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 900, fontSize: 15, color: T.t1, fontFamily: "'Nunito',sans-serif" }}>{en ? `Your plan changes to ${imp} a month` : `Tu cuota pasa a ${imp} al mes`}</div>
        <div style={{ fontSize: 13, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.45, marginTop: 3 }}>{en ? `${a.gimnasio} has changed its price. It applies from your payment on ${dia}. You can cancel before then from your profile.` : `${a.gimnasio} ha cambiado su precio. Se aplica desde tu pago del ${dia}. Puedes darte de baja antes desde tu perfil.`}</div>
      </div>
      <button type="button" aria-label={en ? "Close" : "Cerrar"} onClick={cierra} style={{ background: "transparent", border: "none", color: T.t2, fontSize: 18, cursor: "pointer", padding: "4px 6px" }}>✕</button>
    </div>
  );
}
