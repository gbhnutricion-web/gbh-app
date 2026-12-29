// Quitar o poner mi fila en el ranking Sinclair al momento, sin esperar al servidor (29-dic-2026).
// `mio` es mi mejor marca del año, que el servidor manda aunque no participe. Al salir de un top 10
// lleno queda un hueco abajo: lo rellena la carga que va detrás.
export const conmigo = (r, dentro) => {
  if (!r?.ok) return r;
  const resto = (r.filas || []).filter((f) => !f.yo), mio = dentro ? r.mio : null;
  let filas = resto;
  if (mio) {
    const ajenas = resto.filter((f) => f.sexo !== mio.sexo);
    const mias = [...resto.filter((f) => f.sexo === mio.sexo), { ...mio, yo: true }].sort((a, b) => b.sinclair - a.sinclair).slice(0, 10);
    filas = [...ajenas, ...mias];
  }
  const cuenta = {};
  filas = filas.map((f) => ({ ...f, pos: (cuenta[f.sexo] = (cuenta[f.sexo] || 0) + 1) }));
  return { ...r, dentro, filas, yo: mio && !filas.some((f) => f.yo) ? { ...mio, yo: true } : null };
};
