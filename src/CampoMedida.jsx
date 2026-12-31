// ─── Campo de peso o estatura (30-dic-2026) ─── quien lo usa recibe siempre kg o cm; en libras y pies
// guarda aparte lo tecleado, para que «5'» o «15» a medio escribir no se conviertan solos.
import React from "react";
import { esAmericano, leerEstatura, leerPeso, verEstatura, verPeso } from "./unidades.js";

export function CampoMedida({ de, valor, alCambiar, ...resto }) {
  const ver = de === "peso" ? verPeso : verEstatura, leer = de === "peso" ? leerPeso : leerEstatura;
  const dado = React.useRef(valor);
  const [texto, setTexto] = React.useState(() => String(ver(valor) ?? ""));
  React.useEffect(() => { if (valor !== dado.current) { dado.current = valor; setTexto(String(ver(valor) ?? "")); } }, [valor]);
  if (!esAmericano()) return <input type="number" value={valor} onChange={(e) => alCambiar(e.target.value)} {...resto} />;
  const { min, max, step, ...r } = resto;
  return <input type="text" inputMode={de === "peso" ? "decimal" : "text"} value={texto} {...r}
    onChange={(e) => { const v = e.target.value; setTexto(v); dado.current = String(leer(v) ?? ""); alCambiar(dado.current); }} />;
}
