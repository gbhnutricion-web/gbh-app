// Gráfica de peso de Progreso → Peso, en su propio trozo (MAESTRO-2026-1234): recharts solo se
// descarga cuando hace falta. El JSX es el que vivía en WeightChart de App.jsx, sin cambios salvo
// que T, t y el tooltip llegan por props.
import { esAmericano, lbAKg, verPeso } from "./unidades.js";
import React from "react";
import { fechaDM } from "./textosJuegoEn";
import { ComposedChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// Con unidades americanas las marcas van en libras enteras (de 2, 5, 10 o 20) y se devuelven a kg, que es como van los datos.
function ejeLibras(chartData, goalWeight) {
  const v = [...chartData.flatMap(x => [x.weight, x.ma]), goalWeight].map(Number).filter(x => x > 0).map(verPeso);
  if (!esAmericano() || !v.length) return null;
  const mn = Math.min(...v), mx = Math.max(...v);
  const salto = [2, 5, 10, 20].find(s => (mx - mn) / s <= 5) || 50;
  const ticks = [];
  for (let i = Math.floor(mn / salto); i <= Math.ceil(mx / salto); i++) ticks.push(lbAKg(i * salto));
  return { domain: [ticks[0], ticks[ticks.length - 1]], ticks, tickFormatter: x => Math.round(verPeso(x)) };
}

export default function GraficaPeso({ chartData, goalWeight, T, t, tooltip }) {
  const libras = ejeLibras(chartData, goalWeight);
  return (
    <ResponsiveContainer width="100%" height={200}>
      <ComposedChart data={chartData} margin={{top:5,right:5,left:-22,bottom:0}}>
        <XAxis dataKey="date" tickFormatter={fechaDM} tick={{fontSize:9,fill:T.t2}} tickLine={false} axisLine={false}/>
        <YAxis domain={goalWeight?[d=>{const mn=Math.min(...chartData.map(x=>x.weight||99),goalWeight)-2;return Math.floor(mn);},"auto"]:(["auto","auto"])} tickFormatter={v=>Math.round(verPeso(v)*10)/10} tick={{fontSize:9,fill:T.t2}} tickLine={false} axisLine={false} {...(libras||{})}/>
        <Tooltip content={tooltip}/>
        {goalWeight&&<Line type="monotone" dataKey={()=>goalWeight} stroke="#FF6B9D" strokeWidth={2} strokeDasharray="6 4" dot={false} name={t("chartGoalLabel")}/>}
        <Line type="monotone" dataKey="weight" stroke={T.au1} strokeWidth={2.5} dot={{r:4.5,fill:T.au1,strokeWidth:0}} activeDot={{r:7,fill:T.au2}}/>
        <Line type="monotone" dataKey="ma" stroke={T.xp} strokeWidth={2} strokeDasharray="5 3" dot={false}/>
      </ComposedChart>
    </ResponsiveContainer>
  );
}
