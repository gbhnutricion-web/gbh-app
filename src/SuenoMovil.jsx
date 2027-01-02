// La línea del sueño dentro de su misión (2-ene-2027). Breve a propósito: el número y nada más.
// Sin datos no dice nada: no todo el mundo duerme con reloj, y a esa persona le queda su botón.
import { META_MIN, horasMin } from './motorSueno';

const TXT = {
  es: { h: (a, b) => `${a} h ${b} min dormidas, según tu móvil`, poco: "Hoy te has quedado por debajo de 7 horas.",
    pedir: "Que se marque solo con el sueño de tu móvil", ajustes: "Abrir los permisos de sueño" },
  en: { h: (a, b) => `${a} h ${b} min of sleep, from your phone`, poco: "You slept less than 7 hours today.",
    pedir: "Tick it automatically with your phone's sleep data", ajustes: "Open sleep permissions" },
};

export function FilaSuenoMovil({ T, lang, estado, plataforma, minutos, ocupado, pedir, abrirAjustes }) {
  const t = lang === "en" ? TXT.en : TXT.es;
  const caja = { marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.08)",
    fontSize: 11.5, color: T.t2, fontFamily: "'DM Sans',sans-serif", lineHeight: 1.45 };
  if (estado === "vivo") {
    const [h, m] = horasMin(minutos);
    return (
      <div data-sueno="vivo" style={caja}>
        <span style={{ color: T.t1, fontWeight: 800 }}>{t.h(h, m)}</span>
        {minutos < META_MIN ? <div style={{ marginTop: 2 }}>{t.poco}</div> : null}
      </div>
    );
  }
  // «denegado» en iPhone no se puede arreglar desde aquí (Apple no da atajo a ese ajuste): no se enseña.
  const accion = estado === "pedir" ? pedir : (estado === "denegado" && plataforma === "android") ? abrirAjustes : null;
  if (!accion) return null;
  return (
    <div data-sueno={estado} style={caja}>
      <button onClick={accion} disabled={ocupado} style={{ background: "rgba(255,255,255,0.06)", border: "1.5px solid rgba(255,255,255,0.16)",
        borderRadius: 12, padding: "9px 12px", color: T.t2, fontWeight: 800, fontSize: 12.5, cursor: "pointer",
        fontFamily: "'DM Sans',sans-serif" }}>{estado === "pedir" ? t.pedir : t.ajustes}</button>
    </div>
  );
}
