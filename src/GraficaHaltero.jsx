/** @jsxImportSource gbh-i18n-kg */
// Gráficas de la pestaña Halterofilia, en su trozo aparte (recharts). El Excel de la federación solo trae el año,
// así que el eje es el orden de las competiciones. El peso va debajo, con su propia escala y el mismo eje.
import React from "react";
import { ComposedChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

const COLOR = (T) => ({ arrancada: T.blue, dosTiempos: T.au2, total: T.au2, sinclair: T.au2, peso: T.xp });

export default function GraficaHaltero({ datos, series, nombres, num, pesoHoy, T }) {
  const col = COLOR(T);
  const anios = datos.filter((d, i) => i === 0 || d.anio !== datos[i - 1].anio).map((d) => d.i);
  // Un año solo se rotula si cabe: a un octavo del eje, como poco, del rótulo anterior.
  const hueco = datos.length / 8, marcas = anios.reduce((m, i) => (m.length && i - m[m.length - 1] < hueco ? m : [...m, i]), []);
  const anioDe = (i) => datos[i]?.anio ?? "";
  const Caja = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div style={{ background: T.bg, border: `1.5px solid ${T.bA}`, borderRadius: 12, padding: "8px 10px", maxWidth: 210, fontFamily: "'DM Sans',sans-serif", fontSize: 12, color: T.t1 }}>
        <div style={{ color: T.t2, marginBottom: 3 }}>{d.anio} · {d.competicion}</div>
        {[...series, "peso"].map((k) => d[k] != null && <div key={k}><span style={{ color: col[k] }}>●</span> {nombres[k]}: <b>{num(d[k], k)}</b></div>)}
      </div>
    );
  };
  const eje = { tick: { fontSize: 9, fill: T.t2 }, tickLine: false, axisLine: false };
  const x = (oculto) => <XAxis dataKey="i" type="number" domain={[0, Math.max(1, datos.length - 1)]} ticks={marcas} interval={0} tickFormatter={anioDe} hide={oculto} padding={{ left: 8, right: 8 }} {...eje} />;
  const punto = (c) => ({ r: datos.length > 25 ? 2.2 : 3.6, fill: c, strokeWidth: 0 });
  return (
    <>
      <ResponsiveContainer width="100%" height={190}>
        <ComposedChart data={datos} syncId="haltero" margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
          {x(true)}
          <YAxis domain={[(v) => Math.floor(v * 0.95), (v) => Math.ceil(v * 1.02)]} allowDecimals={false} {...eje} />
          <Tooltip content={<Caja />} />
          {series.map((k) => <Line key={k} type="monotone" dataKey={k} stroke={col[k]} strokeWidth={2.5} dot={punto(col[k])} activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />)}
        </ComposedChart>
      </ResponsiveContainer>
      <div style={{ fontSize: 11, fontWeight: 800, color: T.t2, margin: "6px 0 0", fontFamily: "'DM Sans',sans-serif" }}><span style={{ color: col.peso }}>●</span> {nombres.peso} (kg)</div>
      <ResponsiveContainer width="100%" height={100}>
        <ComposedChart data={datos} syncId="haltero" margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
          {x(false)}
          <YAxis domain={[(v) => Math.floor(Math.min(v, pesoHoy || v) - 1), (v) => Math.ceil(Math.max(v, pesoHoy || v) + 1)]} tickCount={3} allowDecimals={false} {...eje} />
          <Tooltip content={() => null} />
          {pesoHoy ? <ReferenceLine y={pesoHoy} stroke={T.t2} strokeDasharray="5 4" /> : null}
          <Line type="monotone" dataKey="peso" stroke={col.peso} strokeWidth={2} dot={punto(col.peso)} connectNulls isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </>
  );
}
