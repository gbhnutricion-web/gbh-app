import React, { useEffect, useRef, useState } from "react";
import { MIN_PLAZAS, dinero } from "./gimnasios.js";
import { regional } from "./i18n/capa.js";
import { cartelPlazas, enlacePlaza, qrPlazas } from "./cartelPlazas.js";
import { conCap } from "./MuestraGimnasio.jsx";

// Plazas del gimnasio: las compra, conecta su banco, pone su precio y salen su QR y su cartel. Los socios pagan a su cuenta.
// Comisión de tarjeta: aproximada; la cobra Stripe al gimnasio.
export const cuentasVenta = (n, precio, cuesta) => {
  const cobra = n * precio, plazas = Math.max(n, MIN_PLAZAS) * cuesta, tarjeta = n * (precio * 0.036 + 0.3);
  return { cobra, plazas, tarjeta, gana: cobra - plazas - tarjeta };
};
const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : 0; };

export function CalculadoraPlazas({ cuesta, moneda, comision, en, T, precio0 = 15, soloVenta }) {
  const t = (es, ing) => (en ? ing : es);
  const [modo, setModo] = useState("plazas"), [n, setN] = useState(20), [pv, setPv] = useState(String(precio0));
  const v = cuentasVenta(n, num(pv), cuesta), d = (x) => dinero(Math.round(x), moneda);
  const fila = (a, b) => <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: `1px solid ${T.bG}`, fontSize: 15 }}><span>{a}</span><b style={{ whiteSpace: "nowrap" }}>{b}</b></div>;
  const pest = (id, txt) => <button type="button" aria-pressed={modo === id} onClick={() => setModo(id)} style={{ flex: 1, padding: "10px 8px", borderRadius: 12, border: `2px solid ${modo === id ? T.cta1 : T.bG}`, background: modo === id ? T.cta1 : "transparent", color: modo === id ? T.bg : T.t1, fontWeight: 800, fontSize: 14, fontFamily: "'Nunito',sans-serif", cursor: "pointer" }}>{txt}</button>;
  return (
    <div>
      {!soloVenta && <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>{pest("plazas", t("Tú pones el precio", "You set the price"))}{pest("comision", t("Comisión", "Commission"))}</div>}
      <label style={{ display: "block", fontWeight: 700, fontSize: 15 }}>{t("Socios apuntados", "Members signed up")}: <b>{n}</b>
        <input type="range" min="5" max="100" step="5" value={n} onChange={(e) => setN(+e.target.value)} style={{ width: "100%", accentColor: T.cta1, margin: "8px 0 10px" }} />
      </label>
      {modo === "plazas" ? <>
        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{t("Tu precio al mes por socio", "Your monthly price per member")}
          <input inputMode="decimal" value={pv} onChange={(e) => setPv(e.target.value)} style={{ width: 84, padding: "8px 10px", borderRadius: 10, border: `2px solid ${T.bG}`, background: "transparent", color: T.t1, fontWeight: 800, fontSize: 16, textAlign: "right" }} />
        </label>
        {fila(t("Pagan tus socios", "Your members pay"), d(v.cobra))}
        {fila(t(`Tus plazas (${dinero(cuesta, moneda)} cada una, mínimo ${MIN_PLAZAS})`, `Your places (${dinero(cuesta, moneda)} each, minimum ${MIN_PLAZAS})`), "− " + d(v.plazas))}
        {fila(t("Comisión de tarjeta, aprox.", "Card fees, approx."), "− " + d(v.tarjeta))}
      </> : fila(t(`${dinero(comision, moneda)} por socio que paga`, `${dinero(comision, moneda)} per paying member`), `${n} × ${dinero(comision, moneda)}`)}
      <div role="status" style={{ marginTop: 12, fontWeight: 900, fontSize: 22, color: T.au1 }}>{t("Ganas ", "You earn ")}{d(modo === "plazas" ? v.gana : n * comision)}{t(" al mes", " a month")}</div>
      <p style={{ color: T.t2, fontSize: 13, margin: "4px 0 0" }}>{t("Antes de tus impuestos.", "Before your own taxes.")}</p>
    </div>
  );
}

function Archivo({ titulo, blob, nombre, en, T, boton }) {
  const [url, setUrl] = useState(null);
  useEffect(() => { if (!blob) return; const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  const fich = blob && typeof File === "function" ? new File([blob], nombre, { type: blob.type }) : null;
  const comparte = !!(fich && navigator.canShare && navigator.canShare({ files: [fich] }) && /iPhone|iPad|Android/i.test(navigator.userAgent));
  if (!url) return <div style={{ flex: 1, minHeight: 200 }} />;
  return (
    <div style={{ flex: 1, minWidth: 0, textAlign: "center" }}>
      <div style={{ height: 210, display: "flex", alignItems: "center", justifyContent: "center" }}><img src={url} alt={titulo} style={{ maxWidth: "100%", maxHeight: 210, borderRadius: 10, border: `1px solid ${T.bG}` }} /></div>
      <b style={{ display: "block", margin: "8px 0" }}>{titulo}</b>
      {comparte
        ? <button type="button" style={{ ...boton, fontSize: 14 }} onClick={() => navigator.share({ files: [fich] }).catch(() => {})}>{en ? "Save or share" : "Guardar o enviar"}</button>
        : <a href={url} download={nombre} style={{ ...boton, fontSize: 14, textDecoration: "none", boxSizing: "border-box", textAlign: "center" }}>{en ? "Download" : "Descargar"}</a>}
    </div>
  );
}

// Seguimiento del dueño: qué cobra al mes y quién le paga. Se relee solo cada minuto con la pantalla a la vista.
function Seguimiento({ p, dn, en, T, recargar, caja, nota }) {
  const t = (es, ing) => (en ? ing : es), [todos, setTodos] = useState(false), [hora, setHora] = useState(() => new Date());
  const lee = useRef(recargar); lee.current = recargar;
  useEffect(() => {
    let vivo = true, ult = 0;
    const mira = async () => { if (document.visibilityState !== "visible" || Date.now() - ult < 5000) return; ult = Date.now(); try { await lee.current(); if (vivo) setHora(new Date()); } catch { /* sin red: se queda lo último */ } };
    mira(); const reloj = setInterval(mira, 60000);
    document.addEventListener("visibilitychange", mira); window.addEventListener("focus", mira);
    return () => { vivo = false; clearInterval(reloj); document.removeEventListener("visibilitychange", mira); window.removeEventListener("focus", mira); };
  }, []);
  const socios = p.socios || [], pagan = socios.filter((s) => !s.se_va && !s.impago), cobra = pagan.reduce((a, s) => a + Number(s.precio || 0), 0);
  const coste = p.compradas * p.cuesta, tarjeta = pagan.length ? cobra * 0.036 + pagan.length * 0.3 : 0, gana = cobra - coste - tarjeta;
  const loc = regional(en), dia = (d) => { const x = d && new Date(d); return x && !isNaN(x) ? x.toLocaleDateString(loc, { day: "numeric", month: "short" }) : ""; };
  const estado = (s) => s.impago ? [t("Pago fallido", "Payment failed"), T.au1] : s.se_va ? [t("Se va", "Leaving") + (dia(s.cuota) ? ` · ${dia(s.cuota)}` : ""), T.au1] : [(s.activa ? "" : t("Sin entrar aún · ", "Not signed in yet · ")) + (dia(s.cuota) ? t(`Próxima cuota ${dia(s.cuota)}`, `Next payment ${dia(s.cuota)}`) : t("Al día", "Up to date")), T.t2];
  const fila = (a, b, fuerte) => <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "7px 0", fontSize: 15, borderTop: fuerte ? `1px solid ${T.bG}` : 0, fontWeight: fuerte ? 900 : 500 }}><span>{a}</span><b style={{ color: fuerte ? T.cta1 : T.t1, whiteSpace: "nowrap" }}>{b}</b></div>;
  return (
    <div style={caja} data-seguimiento="1">
      <b style={{ fontSize: 18 }}>{t("Lo que cobras al mes", "What you collect each month")}</b>
      <div style={{ fontSize: 40, fontWeight: 900, color: T.cta1, lineHeight: 1.2, marginTop: 4 }}>{dn(cobra)}</div>
      <p style={{ ...nota, marginTop: 0 }}>{pagan.length === 1 ? t("1 socio pagando", "1 member paying") : t(`${pagan.length} socios pagando`, `${pagan.length} members paying`)} · {t(`${Math.max(0, p.compradas - p.ocupadas)} plazas libres`, `${Math.max(0, p.compradas - p.ocupadas)} places free`)}</p>
      {!socios.length ? <p style={nota}>{t("Tu primer socio aparecerá aquí en cuanto pague.", "Your first member will show up here as soon as they pay.")}</p> : <div style={{ marginTop: 8 }}>
        {fila(t(`Tus ${p.compradas} plazas`, `Your ${p.compradas} places`), `− ${dn(coste)}`)}
        {tarjeta > 0 && fila(t("Comisión de tarjeta, aprox.", "Card fees, approx."), `− ${dn(tarjeta)}`)}
        {fila(t("Te queda al mes", "You keep each month"), `${gana < 0 ? "− " : ""}${dn(Math.abs(gana))}`, true)}
      </div>}
      {socios.length > 0 && <div style={{ marginTop: 10 }}>
        {(todos ? socios : socios.slice(0, 6)).map((s) => { const [txt, col] = estado(s); return (
          <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 0", borderTop: `1px solid ${T.bG}` }}>
            <span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 15, overflow: "hidden", textOverflow: "ellipsis" }}>{s.nombre || t("Socio", "Member")}</b><span style={{ fontSize: 13, color: col }}>{txt}</span></span>
            <b style={{ whiteSpace: "nowrap", opacity: s.impago || s.se_va ? 0.5 : 1 }}>{dn(s.precio)}</b>
          </div>); })}
        {socios.length > 6 && <button type="button" onClick={() => setTodos(!todos)} style={{ background: "none", border: 0, color: T.cta1, fontWeight: 800, fontSize: 14, padding: "8px 0", cursor: "pointer", textDecoration: "underline" }}>{todos ? t("Ver menos", "Show fewer") : t(`Ver los ${socios.length}`, `Show all ${socios.length}`)}</button>}
      </div>}
      <p style={{ ...nota, fontSize: 12 }}>{t("Actualizado a las", "Updated at")} {hora.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })}. {t("Los pagos nuevos entran al momento; las bajas pueden tardar una hora.", "New payments show right away; cancellations can take an hour.")}</p>
    </div>
  );
}

export default function Plazas({ panel, en, T, api, ponPrecio, recargar, nativo, vuelta, caja, nota, boton }) {
  const t = (es, ing) => (en ? ing : es), p = panel.plazas, mon = panel.moneda, dn = (x) => dinero(x, mon);
  const [n, setN] = useState(MIN_PLAZAS), [pv, setPv] = useState(p.precio ? String(p.precio) : ""), [ver, setVer] = useState(false);
  const [oc, setOc] = useState(false), [msg, setMsg] = useState(""), [arch, setArch] = useState(null), [mas, setMas] = useState(false);
  const toco = useRef(false), url = enlacePlaza(panel.enlace);
  // El cartel sale en el idioma del dueño; las letras pintadas solo saben escribir «$25 A MONTH».
  const idioma = conCap(en), conPvp = mon === "USD" && idioma === "en";
  const activa = p.estado === "activa", hechos = [activa, !!p.cobra, !!p.precio && !!p.cobra];

  // Al volver de pagar o del banco se pregunta a Stripe sin esperar al aviso; se reintenta un rato.
  useEffect(() => {
    if (nativo || (p.cobra && vuelta !== "ok") || (!p.banco && vuelta !== "ok")) return;
    let vivo = true, i = 0, reloj;
    const mira = async () => { if (p.banco) await api("/plazas/estado", {}); if (!vivo) return; await recargar(); if (vivo && vuelta && ++i < 5) reloj = setTimeout(mira, 4000); };
    mira(); return () => { vivo = false; clearTimeout(reloj); };
  }, [p.banco, p.cobra, p.estado, vuelta]);

  useEffect(() => {
    if (!hechos[2] || nativo) return;
    let vivo = true; const d = { gimnasio: panel.gimnasio, codigo: panel.enlace, precio: p.precio, moneda: mon, conPrecio: ver && conPvp, fondo: idioma };
    Promise.all([qrPlazas(d), cartelPlazas(d)]).then((a) => vivo && setArch(a)).catch(() => vivo && setMsg(t("No se ha podido componer el cartel. Recarga la página.", "The poster could not be made. Reload the page.")));
    return () => { vivo = false; };
  }, [hechos[2], p.precio, ver, panel.enlace, idioma]);

  const falla = (r) => setMsg(r && r.motivo === "precio" ? t("Pon un precio entre 1 y 5.000.", "Set a price between 1 and 5,000.") : t("No se ha podido. Inténtalo otra vez en un minuto.", "That did not work. Try again in a minute."));
  const ir = async (ruta, cuerpo) => { if (oc) return; setOc(true); setMsg(""); const r = await api(ruta, cuerpo || {}); if (r && r.url) { window.location.href = r.url; return; } setOc(false); if (r && r.ok) { setMsg(t("Hecho.", "Done.")); recargar(); } else falla(r); };
  const guarda = async () => { const x = num(pv); if (oc) return; if (!(x >= 1 && x <= 5000)) return falla({ motivo: "precio" }); setOc(true); setMsg(""); const r = await ponPrecio(x); setOc(false); if (r && r.ok) { toco.current = false; if (r.socios > 0) setMsg(t("Precio cambiado. A quien ya paga se le aplica solo, desde una de sus próximas cuotas. Si sube, le avisamos antes por correo.", "Price changed. It reaches members who already pay on its own, from one of their next payments. If it goes up, we email them first.")); recargar(); } else falla(r); };

  const campo = { padding: "12px 14px", borderRadius: 12, border: `2px solid ${T.bG}`, background: "transparent", color: T.t1, fontWeight: 900, fontSize: 20, width: 110, textAlign: "center" };
  const paso = (i, tit, dentro) => (
    <div style={{ display: "flex", gap: 12, padding: "14px 0", borderTop: i ? `1px solid ${T.bG}` : 0, opacity: i && !hechos[i - 1] ? 0.45 : 1 }}>
      <span aria-hidden="true" style={{ flex: "0 0 30px", height: 30, borderRadius: 15, display: "grid", placeItems: "center", fontWeight: 900, background: hechos[i] ? T.cta1 : "transparent", color: hechos[i] ? T.bg : T.t1, border: `2px solid ${T.cta1}` }}>{hechos[i] ? "✓" : i + 1}</span>
      <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 17 }}>{tit}</b>{(!i || hechos[i - 1]) && dentro}</div>
    </div>);
  const selector = <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0" }}>
    <input type="number" min={MIN_PLAZAS} max="500" step="5" value={n} onChange={(e) => setN(e.target.value)} aria-label={t("Plazas", "Places")} style={campo} />
    <span>{t("plazas", "places")} · <b>{dn(Math.max(MIN_PLAZAS, Math.floor(num(n))) * p.cuesta)}{t("/mes", "/month")}</b></span></div>;
  const pide = Math.min(5000, Math.max(MIN_PLAZAS, Math.floor(num(n))));

  const sigue = activa && Array.isArray(p.socios) && <Seguimiento p={p} dn={dn} en={en} T={T} recargar={recargar} caja={caja} nota={nota} />;

  if (nativo) return <>{sigue}<div style={caja}><b style={{ fontSize: 18 }}>{t("Tus plazas y tu cartel", "Your places and your poster")}</b><p style={nota}>{t("Se gestionan desde el navegador, con esta misma cuenta: app.gbhnutricion.es", "You manage them in your browser, with this same account: app.gbhnutricion.es")}</p>{activa && <p style={nota}>{p.ocupadas} / {p.compradas} {t("ocupadas", "taken")}</p>}</div></>;

  return (<>
    {sigue}
    <div style={caja}>
      <b style={{ fontSize: 20 }}>{t("Vende la app a tu precio", "Sell the app at your price")}</b>
      <p style={nota}>{t(`Cada plaza te cuesta ${dn(p.cuesta)} al mes. Tú decides cuánto cobras y tus socios te pagan a ti, cada mes, sin que hagas nada.`, `Each place costs you ${dn(p.cuesta)} a month. You decide what to charge, and your members pay you, every month, automatically.`)}</p>
      <div style={{ marginTop: 10 }}>
        {paso(0, t("Compra tus plazas", "Buy your places"), activa
          ? <div style={nota}>{p.ocupadas} / {p.compradas} {t("ocupadas", "taken")}. <button type="button" onClick={() => { setMas(!mas); setN(p.compradas + 10); }} style={{ background: "none", border: 0, color: T.cta1, fontWeight: 800, fontSize: 14, cursor: "pointer", padding: 0, textDecoration: "underline" }}>{t("Cambiar", "Change")}</button>
            {mas && <span style={{ display: "block" }}>{selector}<button type="button" disabled={oc} style={boton} onClick={() => ir("/plazas/ampliar", { plazas: pide })}>{t(`Pasar a ${pide} plazas`, `Change to ${pide} places`)}</button><button type="button" disabled={oc} style={{ ...boton, background: "transparent", color: T.t1, border: `2px solid ${T.bG}`, marginTop: 8 }} onClick={() => ir("/plazas/portal")}>{t("Facturas, tarjeta o baja", "Invoices, card or cancel")}</button></span>}</div>
          : <>{p.estado === "impago" && <p style={{ ...nota, color: T.au1 }}>{t("El último pago no ha pasado. Actualiza la tarjeta para no perder las plazas.", "Your last payment failed. Update your card to keep your places.")}</p>}
            {p.estado === "impago" ? <button type="button" disabled={oc} style={{ ...boton, marginTop: 10 }} onClick={() => ir("/plazas/portal")}>{t("Actualizar tarjeta", "Update card")}</button>
              : <>{selector}<button type="button" disabled={oc} style={boton} onClick={() => ir("/plazas/comprar", { plazas: pide })}>{vuelta === "ok" ? t("Confirmando tu pago…", "Confirming your payment…") : t("Comprar plazas", "Buy places")}</button><p style={nota}>{t("Se renueva cada mes. Cancelas cuando quieras.", "Renews monthly. Cancel any time.")}</p></>}</>)}
        {paso(1, t("Di dónde quieres cobrar", "Choose where you get paid"), p.cobra
          ? <p style={nota}>{t("Tu cuenta está lista. El dinero de tus socios va directo a ella.", "Your account is ready. Your members’ money goes straight to it.")}</p>
          : <><p style={nota}>{p.banco ? t("Falta terminar el alta, o Stripe la está revisando.", "Setup is not finished, or Stripe is reviewing it.") : t("Una sola vez, con Stripe: tus datos y tu cuenta bancaria. Nosotros no los vemos.", "Just once, with Stripe: your details and your bank account. We never see them.")}</p><button type="button" disabled={oc} style={{ ...boton, marginTop: 10 }} onClick={() => ir("/plazas/conectar")}>{p.banco ? t("Continuar", "Continue") : t("Conectar mi banco", "Connect my bank")}</button></>)}
        {paso(2, t("Pon tu precio", "Set your price"), <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0" }}><input inputMode="decimal" value={pv} placeholder="15" onChange={(e) => { toco.current = true; setPv(e.target.value); }} aria-label={t("Tu precio al mes", "Your monthly price")} style={campo} /><span>{mon} {t("al mes por socio", "a month per member")}</span></div>
          {num(pv) > 0 && <p style={nota}>{t(`Con ${p.compradas} socios ganas unos `, `With ${p.compradas} members you earn about `)}<b style={{ color: T.au1 }}>{dn(Math.round(cuentasVenta(p.compradas, num(pv), p.cuesta).gana))}{t(" al mes", " a month")}</b>.</p>}
          {(num(pv) !== Number(p.precio)) && <button type="button" disabled={oc} style={{ ...boton, marginTop: 10 }} onClick={guarda}>{p.precio ? t("Cambiar precio", "Change price") : t("Crear mi QR y mi cartel", "Create my QR and my poster")}</button>}
          {!!p.precio && <p style={nota}>{t("Cámbialo cuando quieras: el QR es siempre el mismo y el precio nuevo llega también a quien ya paga, con aviso si sube.", "Change it any time: the QR stays the same, and the new price also reaches current members, with notice if it goes up.")}</p>}
        </>)}
      </div>
      {msg && <p role="alert" style={{ ...nota, color: T.au1 }}>{msg}</p>}
    </div>

    {hechos[2] && <div style={caja}>
      <b style={{ fontSize: 18 }}>{t("Listo para vender", "Ready to sell")}</b>
      <p style={nota}>{t("Cuelga el cartel o manda el enlace. El socio escanea, paga y entra.", "Hang the poster or send the link. Members scan, pay and they’re in.")}</p>
      <div style={{ display: "flex", gap: 14, margin: "14px 0" }}>
        <Archivo titulo={t("QR y enlace", "QR and link")} blob={arch && arch[0]} nombre="GBH-QR.png" en={en} T={T} boton={boton} />
        <Archivo titulo={t("Tu cartel", "Your poster")} blob={arch && arch[1]} nombre="GBH-poster.jpg" en={en} T={T} boton={boton} />
      </div>
      {conPvp && <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginBottom: 10 }}><input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />{t("Mostrar mi precio en el cartel", "Show my price on the poster")}</label>}
      <button type="button" style={{ ...boton, background: "transparent", color: T.t1, border: `2px solid ${T.cta1}`, fontSize: 14, overflowWrap: "anywhere" }} onClick={() => { try { navigator.clipboard.writeText(url).then(() => setMsg(t("Enlace copiado.", "Link copied."))); } catch { /* sin portapapeles: el enlace se ve igual */ } }}>{url.replace("https://", "")}<br /><span style={{ fontWeight: 600 }}>{t("Tocar para copiar", "Tap to copy")}</span></button>
    </div>}

    {(p.sin_activar || []).length > 0 && <div style={caja}>
      <b style={{ fontSize: 17 }}>{t("Han pagado y no han entrado", "Paid but not signed in yet")}</b>
      <p style={nota}>{t("Mándales su enlace: abre su plaza ya pagada.", "Send them their link: it opens the place they already paid for.")}</p>
      {p.sin_activar.map((s) => <button key={s.id} type="button" onClick={() => navigator.clipboard && navigator.clipboard.writeText(`${url}?ok=${s.id}`).then(() => setMsg(t("Enlace copiado.", "Link copied.")))} style={{ display: "flex", width: "100%", justifyContent: "space-between", padding: "10px 0", background: "none", border: 0, borderTop: `1px solid ${T.bG}`, color: T.t1, fontSize: 15, cursor: "pointer" }}><span>{s.nombre || t("Socio", "Member")}</span><b style={{ color: T.cta1 }}>{t("Copiar enlace", "Copy link")}</b></button>)}
    </div>}

    <div style={caja}><b style={{ fontSize: 17, display: "block", marginBottom: 12 }}>{t("¿Cuánto ganarías?", "What would you earn?")}</b><CalculadoraPlazas cuesta={p.cuesta} moneda={mon} comision={panel.comision} en={en} T={T} precio0={p.precio || 15} /></div>
  </>);
}
