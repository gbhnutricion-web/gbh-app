// Duelo de Ovejas: el único juego de la app desde el 27-dic-2026. «Jugar» abre directamente la
// pantalla de elegir héroe. El juego vive en duelo.js + dueloLogica.js (sin React); aquí solo se
// conecta con la app: quién juega, contra quién, cobro de la partida, puntos y avisos de reto.
import { useEffect, useRef } from "react";
import { cadena, idiomaApp } from "./i18n/capa.js";
import { tx } from "./textosJuegoEn.js";
import { pausaBos } from "./BoVivo.jsx";
import { montaDuelo } from "./duelo.js";
import { jfx, sbReq } from "./App.jsx";

const conPlazo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
const t = (s) => cadena(tx(s));

// Rivales: pacientes que han jugado esta semana. Los perfiles ajenos se leen de la vista perfiles_publicos.
async function cargaRivales(perfilId) {
  try {
    const jr = await conPlazo(sbReq("GET", "v_ranking_juego_semanal?select=profile_id,puntos_semana&order=puntos_semana.desc&limit=14"), 8000);
    const ids = (Array.isArray(jr) ? jr : []).map(r => r.profile_id).filter(id => id && id !== perfilId).slice(0, 10);
    if (!ids.length) return [];
    const p = await conPlazo(sbReq("GET", `perfiles_publicos?id=in.(${ids.join(",")})&select=id,name`), 8000);
    return (Array.isArray(p) ? p : []).map(x => ({ id: x.id, nombre: (x.name || t("Paciente")).split(" ")[0] }));
  } catch { return []; }
}

export default function DueloOvejas(props) {
  const { perfilId, partidasProp, esperaSeg, cargandoPartidas } = props;
  const caja = useRef(null), juego = useRef(null), P = useRef(props);
  P.current = props;
  useEffect(() => pausaBos(), []);   // el Bo animado de la pantalla de debajo descansa mientras se juega

  useEffect(() => {
    let vivo = true;
    const marcador = (v) => { const q = P.current; if (q.scoreRef) q.scoreRef.current = v; if (q.onScoreVivo) q.onScoreVivo(v); };
    const rivales = cargaRivales(perfilId);
    let reto = null;
    const resuelve = async () => { const r = reto; reto = null; if (r) try { await sbReq("POST", "rpc/resolver_duelo", r); } catch (e) { console.warn("duelo", e); } };
    const j = montaDuelo(caja.current, {
      nombre: P.current.nombre, sonido: jfx, traduce: t, idioma: idiomaApp(), coma: P.current.lang !== "en",
      buscaRival: async () => { const l = await rivales; return l.length ? l[Math.floor(Math.random() * l.length)] : null; },
      estado: () => { const q = P.current;
        if (q.cargandoPartidas) return { texto: t("⏳ Leyendo tus partidas…"), puede: false };
        if (q.partidasProp <= 0) return { texto: t("Sin partidas por hoy — ¡vuelve mañana!"), puede: false };
        if (q.esperaSeg > 0) return { texto: t(`⏳ Siguiente partida en ${q.esperaSeg} s`), puede: false };
        return { texto: `💎 1 · ${t(`Te quedan ${q.partidasProp} hoy`)}`, puede: true }; },
      // La app cobra y, solo si acepta la partida, llama a arrancarRef en el mismo instante
      paga: () => { let ok = false; const q = P.current; q.arrancarRef.current = () => { ok = true; }; q.onPagarYJugar("duelo"); q.arrancarRef.current = null; if (ok) marcador(0); return ok; },
      alMarcar: marcador,
      // Los 100 puntos que se cruzan con el rival van solo en el primer duelo de la partida (el que cuesta la gema):
      // en los encadenados se dobla el premio propio y no se le quita nada a nadie
      alDuelo: ({ gana, empate, rival, puntos, victorias }) => { const q = P.current;
        const real = perfilId && rival && rival.id && !empate && !victorias, quita = Math.min(100, (q.puntosSemana || 0) + puntos);
        reto = real ? { p_reta: perfilId, p_rival: rival.id, p_gana: gana } : null;
        if (reto && gana) resuelve();   // ganar no depende de los puntos de esta partida: se apunta ya
        return real ? (gana ? "⚔️ +100" : `⚔️ −${quita}`) : ""; },
      alCerrar: async (puntos) => { const q = P.current; if (q.scoreRef) q.scoreRef.current = null;
        // primero la partida y luego el duelo perdido: el servidor descuenta sobre los puntos ya sumados
        try { await q.onFinPartida(puntos); await resuelve(); } catch (e) { console.warn("duelo", e); } },
    });
    juego.current = j;
    if (P.current.atrasRef) P.current.atrasRef.current = () => j.atras();

    // Duelos recibidos desde la última visita
    if (perfilId) (async () => {
      try {
        const pf = await sbReq("GET", `profiles?id=eq.${perfilId}&select=duelos_vistos_at`);
        const desde = Array.isArray(pf) && pf[0] ? pf[0].duelos_vistos_at : null;
        const filas = await sbReq("GET", `duelos?rival_id=eq.${perfilId}${desde ? `&creado=gt.${encodeURIComponent(desde)}` : ""}&select=gana,puntos`);
        if (!vivo || !Array.isArray(filas) || !filas.length) return;
        // gana = ganó quien me retó: para mí, derrota
        const der = filas.filter(f => f.gana).length, vic = filas.length - der;
        const saldo = filas.reduce((s, f) => s + (f.gana ? -(f.puntos || 0) : (f.puntos || 0)), 0);
        const pl = (n, uno, varios) => t(`${n} ${n === 1 ? uno : varios}`);
        j.avisa({ titulo: t(`⚔️ Te han retado ${filas.length} ${filas.length === 1 ? "vez" : "veces"}`),
          lineas: [`${pl(vic, "victoria", "victorias")} · ${pl(der, "derrota", "derrotas")}`, `${saldo < 0 ? "−" : "+"}${Math.abs(saldo)} ${t("puntos")}`],
          boton: t("⚔️ Devolver el golpe"),
          visto: () => { sbReq("PATCH", `profiles?id=eq.${perfilId}`, { duelos_vistos_at: new Date().toISOString() }).catch(() => {}); } });
      } catch { /* sin aviso se juega igual */ }
    })();
    return () => { vivo = false; juego.current = null; if (P.current.atrasRef) P.current.atrasRef.current = null; if (P.current.scoreRef) P.current.scoreRef.current = null; j.destruye(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfilId]);

  useEffect(() => { if (juego.current) juego.current.refresca(); }, [partidasProp, esperaSeg, cargandoPartidas]);
  return <div ref={caja} style={{ flex: 1, minHeight: 0, position: "relative" }}/>;
}
