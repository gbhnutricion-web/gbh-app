import React from "react";
import { createPortal } from "react-dom";
import { itemsDesdeFoto, mensajeFoto, olvidarEstadoFoto, avisarGuardado } from "./fotoIA";
import { sumaItems, kcalItem, fmtKcal, num } from "./kcalDia";
import { Atras } from "./atras.js";
import { idiomaApp } from "./i18n/capa.js";

// ─── «¿Qué comiste?» con foto (MAESTRO-2026-1629, por orden de Alejandro) ──────
// El paciente hace (o elige) la foto del plato; la app la reduce a ≤ 1024 px y la manda a
// /foto/estimar (Railway), que se la pasa a Claude y devuelve alimentos de NUESTRA tabla con
// gramos. Los ítems vuelven a «¿Qué comiste?» marcados «estimado», donde se corrigen o se quitan
// antes de guardar. La foto no se guarda en ningún sitio; el resultado en texto, sí (anexo 5: aprender y «Mis platos»). La primera vez pide permiso: dice que
// la foto va a Anthropic (base legal: política de privacidad, encargado Anthropic desde la v4).
const FT = "'Nunito',sans-serif", FD = "'DM Sans',sans-serif";
const LADO = 1024;
const TOMA_TXT = { es: { Desayuno: 'Desayuno', Almuerzo: 'Almuerzo', Comida: 'Comida', Merienda: 'Merienda', Cena: 'Cena' },
                   en: { Desayuno: 'Breakfast', Almuerzo: 'Snack 1', Comida: 'Lunch', Merienda: 'Snack 2', Cena: 'Dinner' } };
const TOMA_IC = { Desayuno: '☕', Almuerzo: '🍎', Comida: '🍽️', Merienda: '🥪', Cena: '🌙' };

function reducir(file) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      try {
        const k = Math.min(1, LADO / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const d = c.toDataURL('image/jpeg', 0.8);
        URL.revokeObjectURL(url);
        ok(d.slice(d.indexOf(',') + 1));
      } catch (e) { URL.revokeObjectURL(url); mal(e); }
    };
    im.onerror = () => { URL.revokeObjectURL(url); mal(new Error('imagen')); };
    im.src = url;
  });
}

// Desde Inicio (28-nov, por orden de Alejandro: «que te dé una descripción de los macros y calorías, y
// puedas guardarla con un nombre de receta; luego, un botón para poner esa comida en una de las tomas»):
// con `tomas`, tras la foto sale la FICHA (nombre editable, kcal, macros y alimentos) y un botón por toma
// del día; `onPoner(toma, items, {id, plato})` la sustituye. Sin `tomas`, todo vuelve a «¿Qué comiste?».
export function FotoPlato({ T, lang, servidor, sesion, estado, nutri, onAnadir, onCerrar, tomas = null, tomaSugerida = null, onPoner = null }) {
  const EN = lang === 'en';
  const [consentido, setConsentido] = React.useState(!!(estado && estado.consentido));
  const [fase, setFase] = React.useState(consentido ? 'elegir' : 'permiso');   // permiso · elegir · enviando · error
  const [aviso, setAviso] = React.useState('');
  const [res, setRes] = React.useState(null);            // {items, id, nombre} tras la foto (modo ficha)
  const [guardado, setGuardado] = React.useState(false);
  const inputRef = React.useRef(null);
  const vivo = React.useRef(true);
  React.useEffect(() => () => { vivo.current = false; }, []);
  const cab = { 'Content-Type': 'application/json', 'X-GBH-Sesion': (sesion && sesion.token) || '' };

  const aceptar = async () => {
    setFase('enviando'); setAviso('');
    try {
      const r = await fetch(`${servidor}/foto/consentir`, { method: 'POST', headers: cab });
      if (!r.ok) throw new Error(String(r.status));
      olvidarEstadoFoto();                         // la próxima vez el estado ya dirá «consentido»
      if (vivo.current) { setConsentido(true); setFase('elegir'); }
    } catch { if (vivo.current) { setFase('error'); setAviso(mensajeFoto('red', EN)); } }
  };

  const enviar = async (file) => {
    if (!file) return;
    setFase('enviando'); setAviso('');
    let img;
    try { img = await reducir(file); } catch { setFase('error'); setAviso(mensajeFoto('imagen', EN)); return; }
    const ctl = new AbortController(); const tope = setTimeout(() => ctl.abort(), 60000);
    try {
      const r = await fetch(`${servidor}/foto/estimar`, { method: 'POST', headers: cab, body: JSON.stringify({ imagen: img, tipo: 'image/jpeg' }), signal: ctl.signal });
      const d = await r.json().catch(() => null);
      if (!vivo.current) return;
      if (!r.ok) { setFase('error'); setAviso(mensajeFoto(d && d.detail, EN)); return; }
      const its = itemsDesdeFoto(d, nutri);
      if (!its.length) { setFase('error'); setAviso(mensajeFoto('sin_comida', EN)); return; }
      olvidarEstadoFoto();                         // «quedan_hoy» ha cambiado
      if (Array.isArray(tomas) && tomas.length && onPoner) { setRes({ items: its, id: d.id || null, nombre: d.plato || '' }); setFase('resultado'); return; }
      onAnadir(its, { id: d.id || null, plato: d.plato || '' });
    } catch { if (vivo.current) { setFase('error'); setAviso(mensajeFoto('red', EN)); } }
    finally { clearTimeout(tope); }
  };

  const btn = { fontFamily: FT, fontWeight: 900, fontSize: 14, padding: '12px 14px', borderRadius: 13, cursor: 'pointer', border: '2px solid rgba(255,255,255,0.14)', background: 'transparent', color: T.t2, width: '100%' };
  const prim = { ...btn, border: `3px solid ${T.g3}`, background: `linear-gradient(135deg,${T.g1},${T.g2})`, color: T.wh, boxShadow: `0 4px 0 ${T.g3}` };
  const quedan = estado && Number.isFinite(estado.quedan_hoy) ? estado.quedan_hoy : null;
  const tot = res ? sumaItems(res.items) : null;
  const nombreRes = res ? (res.nombre || '').trim().slice(0, 60) : '';
  const soloGuardar = () => { if (!res) return; avisarGuardado(servidor, sesion, res.id, '', res.items, nombreRes); setGuardado(true); };
  const inp = { font: `800 15px ${FT}`, color: T.t1, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.14)', borderRadius: 12, padding: '10px 12px', width: '100%', boxSizing: 'border-box', outline: 'none' };

  return createPortal(
    <div onClick={onCerrar} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 2100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><Atras cerrar={onCerrar}/>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, maxHeight: '92vh', overflowY: 'auto', background: 'linear-gradient(180deg,#1d3a14,#142a0e)', border: '2px solid rgba(255,255,255,0.14)', borderBottom: 'none', borderRadius: '22px 22px 0 0', padding: '18px 16px 24px', boxSizing: 'border-box', color: T.t1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 900, fontFamily: FT }}>📸 {EN ? 'Photo of your plate' : 'Foto de tu plato'}</div>
        {fase === 'permiso' && (<>
          <div style={{ fontSize: 13, color: T.t2, fontFamily: FD, lineHeight: 1.45 }}>
            {EN
              ? <><b style={{ display: 'block', fontSize: 15, color: T.t1, fontFamily: FT, marginBottom: 4 }}>Shall we decode your plate? 🍽️</b>Snap it and our AI (<b>Claude, by Anthropic</b>) tells you what is in it and how much it weighs, in a few seconds. It looks at the photo and forgets it: <b>the photo is not kept anywhere</b>. What we do jot down is what it sees (foods and grams), so it keeps learning and saves your <b>My dishes</b>. It is its best guess, so give the grams a quick look before saving. 😉</>
              : <><b style={{ display: 'block', fontSize: 15, color: T.t1, fontFamily: FT, marginBottom: 4 }}>¿Te ayudamos a descifrar tu plato? 🍽️</b>Hazle una foto y nuestra IA (<b>Claude, de Anthropic</b>) te dice qué lleva y cuánto pesa en unos segundos. Mira la foto y se olvida de ella: <b>la foto no se guarda en ningún sitio</b>. Lo que sí apuntamos es lo que ve (alimentos y gramos), para que vaya aprendiendo y para guardarte tus <b>Mis platos</b>. Es su mejor cálculo, así que échale un vistazo a los gramos antes de guardar. 😉</>}
          </div>
          <a href={"https://app.gbhnutricion.es/legal/?lang=" + idiomaApp()} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: T.au1, fontFamily: FD }}>{EN ? 'Privacy policy' : 'Política de privacidad'}</a>
          <button onClick={aceptar} style={prim}>{EN ? "Let's go! 📸" : '¡Vamos allá! 📸'}</button>
          <button onClick={onCerrar} style={btn}>{EN ? 'Not now' : 'Ahora no'}</button>
        </>)}
        {fase === 'elegir' && (<>
          <div style={{ fontSize: 13, color: T.t2, fontFamily: FD, lineHeight: 1.45 }}>
            {EN ? 'Take it from above, with the whole plate in view. You will be able to fix every food before saving.' : 'Hazla desde arriba, con el plato entero a la vista. Podrás corregir cada alimento antes de guardar.'}
            {quedan !== null && <span style={{ display: 'block', marginTop: 4, color: T.t3, fontSize: 11.5 }}>{EN ? `Photos left today: ${quedan}` : `Fotos que te quedan hoy: ${quedan}`}</span>}
          </div>
          <input ref={inputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; enviar(f); }} />
          <button onClick={() => inputRef.current && inputRef.current.click()} style={prim}>{EN ? 'Take or choose a photo' : 'Hacer o elegir foto'}</button>
          <button onClick={onCerrar} style={btn}>{EN ? 'Cancel' : 'Cancelar'}</button>
        </>)}
        {fase === 'enviando' && (
          <div style={{ padding: '22px 0', textAlign: 'center', fontSize: 14, fontWeight: 800, fontFamily: FT, color: T.t2 }}>{EN ? 'Looking at your plate…' : 'Mirando tu plato…'}</div>
        )}
        {fase === 'resultado' && res && (<>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: T.au1, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: FT }}>{EN ? 'Name of the dish' : 'Nombre del plato'}</label>
            <input value={res.nombre} onChange={(e) => setRes((r) => ({ ...r, nombre: e.target.value }))} maxLength={60} placeholder={EN ? 'e.g. Chicken and rice' : 'p. ej. Arroz con pollo'} style={inp} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 14, background: 'rgba(45,155,90,0.14)', border: '1.5px solid rgba(45,155,90,0.45)' }}>
            <b style={{ fontSize: 24, fontWeight: 900, fontFamily: FT }}>≈ {fmtKcal(tot.kcal, lang)} kcal</b>
            <span style={{ fontSize: 12.5, color: T.t2, fontFamily: FD, fontWeight: 700 }}>P {Math.round(tot.p)} g · {EN?'C':'H'} {Math.round(tot.h)} g · {EN?'F':'G'} {Math.round(tot.g)} g</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 170, overflowY: 'auto' }}>
            {res.items.map((x, i) => { const v = kcalItem(x); return (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5, fontFamily: FD, color: T.t2 }}>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}><b style={{ color: T.t1 }}>{x.n}</b> · {/^cocido /.test(x.u || '') ? x.u.replace(/^cocido /, '') + (EN ? ' cooked' : ' cocido') : `${Math.round(num(x.ug) * (num(x.q) || 1))} g`}</span>
                <span style={{ whiteSpace: 'nowrap', fontWeight: 800, color: T.t1 }}>{fmtKcal(v.kcal, lang)} kcal</span>
              </div>); })}
          </div>
          <div style={{ fontSize: 11, color: T.t3, fontFamily: FD }}>{EN ? 'An estimate: you can fix the grams later in your plan.' : 'Es una estimación: puedes ajustar los gramos luego en tu plan.'}</div>
          <div style={{ fontSize: 12.5, fontWeight: 900, fontFamily: FT, marginTop: 2 }}>{EN ? 'Which meal does it replace today?' : '¿Qué comida de hoy sustituye?'}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {tomas.map((tm) => (
              <button key={tm} onClick={() => onPoner(tm, res.items, { id: res.id, plato: nombreRes })}
                style={{ ...(tm === tomaSugerida ? prim : btn), width: 'auto', flex: '1 1 30%', padding: '11px 8px', fontSize: 13 }}>
                {TOMA_IC[tm] || '🍽️'} {(TOMA_TXT[EN ? 'en' : 'es'][tm]) || tm}
              </button>))}
          </div>
          <button onClick={soloGuardar} disabled={guardado} style={{ ...btn, color: guardado ? T.g2 : T.t2 }}>
            {guardado ? (EN ? '✓ Saved in My dishes' : '✓ Guardado en Mis platos') : (EN ? 'Just save it in My dishes' : 'Solo guardarlo en Mis platos')}
          </button>
          <button onClick={onCerrar} style={btn}>{guardado ? (EN ? 'Close' : 'Cerrar') : (EN ? 'Cancel' : 'Cancelar')}</button>
        </>)}
        {fase === 'error' && (<>
          <div style={{ fontSize: 13, color: T.t1, fontFamily: FD, lineHeight: 1.45, padding: '8px 10px', borderRadius: 11, background: 'rgba(201,162,39,0.10)', border: '1.5px solid rgba(201,162,39,0.4)' }}>{aviso}</div>
          <button onClick={() => { setFase(consentido ? 'elegir' : 'permiso'); setAviso(''); }} style={prim}>{EN ? 'Try again' : 'Volver a probar'}</button>
          <button onClick={onCerrar} style={btn}>{EN ? 'Close' : 'Cerrar'}</button>
        </>)}
      </div>
    </div>,
    document.body);
}
