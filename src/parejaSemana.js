// Semana común de una pareja (24-dic-2026). Con el plan estándar los dos, el servidor sortea UNA
// semana y raciona cada plato para cada uno. Aquí solo se casa mi plan con el suyo y se explica
// el resultado. Funciones puras: sin red ni React.
//
// plan_json.conjunta = {con: <perfil de la pareja>, semana: <número del plan de la pareja>}.
// Los números de semana de los dos pueden no coincidir: cada uno lleva su propia cuenta.

const DIA = 864e5;

/** ¿Mi plan y el suyo son la misma semana preparada para los dos? */
export function esConjunta(mio, suyo, miId, parejaId) {
  const a = mio?.plan_json?.conjunta, b = suyo?.plan_json?.conjunta;
  return !!mio && !!suyo && !!parejaId && (
    (a?.con === parejaId && Number(a.semana) === Number(suyo.semana)) ||
    (!!miId && b?.con === miId && Number(b.semana) === Number(mio.semana)));
}

/** Filtro de PostgREST con los planes de la pareja que pueden casar con el mío. */
export function filtroPlanPareja(mio, miId) {
  const n = encodeURIComponent(mio.semana), c = mio.plan_json?.conjunta?.semana;
  const nums = [n, ...(c != null && String(c) !== String(mio.semana) ? [encodeURIComponent(c)] : [])];
  return `or=(${nums.map(x => `semana.eq.${x}`).join(',')},and(plan_json->conjunta->>con.eq.${miId},plan_json->conjunta->>semana.eq.${n}))`;
}

/** De esos planes, el que corresponde a mi semana. Sin semana común vale el mismo número, como
 *  siempre; en el estándar además tienen que ser de los mismos días, porque cada uno empezó a
 *  contar cuando se dio de alta. */
export function planDeLaPareja(mio, filas, miId, parejaId, estandar) {
  const f = (Array.isArray(filas) ? filas : []).filter(x => x?.plan_json)
    .sort((x, y) => (Date.parse(y.fecha_gen) || 0) - (Date.parse(x.fecha_gen) || 0));
  const comun = f.find(x => esConjunta(mio, x, miId, parejaId));
  if (comun) return comun;
  return f.find(x => String(x.semana) === String(mio?.semana) &&
    (!estandar || Math.abs(Date.parse(x.fecha_gen) - Date.parse(mio.fecha_gen)) < 7 * DIA)) || null;
}

/** Lo que se dice al terminar de generar. `p` = clave `pareja` de la respuesta (o null). */
export function avisoGenerada(p, nombre, lang) {
  const en = lang === 'en', n = nombre || (en ? 'your partner' : 'tu pareja');
  if (p?.estado === 'juntos') return { icon: '💑',
    title: en ? 'Your week, for both of you!' : '¡Semana lista para los dos!',
    sub: p.nueva_para_los_dos === false
      ? (en ? `The same dishes ${n} already has, in your portions` : `Los mismos platos que ya tiene ${n}, con tus raciones`)
      : (en ? `The same dishes for you and ${n}, each with your own portion` : `Los mismos platos para ti y para ${n}, cada uno con su ración`) };
  const base = { icon: '🎉', title: en ? 'Plan ready!' : '¡Programación lista!' };
  if (p?.estado !== 'individual') return { ...base, sub: en ? 'Your weekly plan is here' : 'Tu plan semanal ya está disponible' };
  const M = {
    pareja_sin_estandar: [`Esta sale solo para ti: para compartirla, ${n} necesita el plan estándar y su objetivo puesto`,
      `This one is just for you: to share it, ${n} needs the standard plan and a goal set`],
    dietas: [`Esta sale solo para ti: tu tipo de dieta y el de ${n} no se pueden juntar`,
      `This one is just for you: your diet type and ${n}'s can't be combined`],
    tomas: [`Esta sale solo para ti: ${n} y tú no coincidís en ninguna comida del día`,
      `This one is just for you: you and ${n} don't share any meal of the day`],
  }[p.motivo] || [`Esta vez sale solo para ti. ${n[0].toUpperCase() + n.slice(1)} conserva la suya`,
    `This time it's just for you. ${n[0].toUpperCase() + n.slice(1)} keeps their own`];
  return { ...base, sub: M[en ? 1 : 0] };
}
