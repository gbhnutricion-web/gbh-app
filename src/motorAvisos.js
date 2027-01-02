// ─── Avisos fuera de la app · fase 1: notificaciones LOCALES (28-sep-2026) ─────
// Motor PURO. Con lo que la app ya sabe (tomas del plan y su plato, lo marcado hoy,
// suplementos, pesajes y el horario de comidas del paciente) calcula los avisos de
// los próximos HORIZONTE_DIAS días. No toca el complemento nativo ni el
// almacenamiento: eso es src/avisosNativos.js. Plan y reglas en
// 07. App GBH/BRIEF_notificaciones.md (MAESTRO-2026-682). Casos:
// tests/motorAvisos.test.mjs (sin Node: 07. App GBH/arnes_avisos.py).
import { esDiaDeMedicion, ventanaKeys, claveDia } from './ventanaMedicion.js';

export const HORIZONTE_DIAS = 3;      // quien no abre la app en 3 días deja de recibir avisos (§3.4)
export const MAX_AVISOS = 60;         // iOS guarda como mucho 64 pendientes por app
export const TOMAS_ORDEN = ['Desayuno', 'Almuerzo', 'Comida', 'Merienda', 'Cena'];
export const HORA_REGISTRO = '20:00';
export const HORA_PESAJE = { 3: '09:30', 6: '09:30', 0: '10:30' };   // getDay(): miércoles, sábado, domingo
export const HORA_SEMANA = '09:30';   // lunes: la semana nueva del estándar ya se puede generar
// La racha NO tiene aviso propio: el de las 20:00 la nombra (orden de Alejandro, 28-sep-2026,
// MAESTRO-2026-695: «la de registro y racha se pisan entre sí, deja la de registro solo»).
export const RACHA_MINIMA = 3;        // como el rescate de dentro: una racha corta no se nombra
export const FRANJA_CASA = ['09:00', '21:30'];   // avisos de la casa; los del paciente suenan a su hora (§3.5)
export const PREFS_POR_DEFECTO = { comidas: false, tomas: true, registro: true, pesaje: true, semana: true, informe: true };
// El informe de la semana llega por correo el domingo por la mañana; el aviso va después y lejos
// del de pesarse (10:30). Se programa con una semana de margen porque quien no abra la app desde
// el viernes también tiene que enterarse.
export const HORA_INFORME = '11:30';
export const HORIZONTE_INFORME = 7;
// Dibujo de cada aviso. Ya no va dentro del título (ahí cada móvil pone su emoji): se pinta en la
// miniatura, sobre la oveja del paciente, con los mismos dibujos en relieve que lleva la app.
export const SELLOS = { comidas: '🍽️', medicacion: '💊', suplemento: '💪', registro: '📝', pesaje: '⚖️', semana: '🗓️', informe: '📊' };
export const TURNOS = ['manana', 'tarde'];
// Horas que se proponen al encender «Comidas» con el turno vacío, solo para las comidas del
// plan del paciente; él las cambia por las suyas (orden de Alejandro, 28-sep-2026, MAESTRO-2026-698).
export const HORAS_TIPICAS = { Desayuno: '08:00', Almuerzo: '11:00', Comida: '14:00', Merienda: '17:30', Cena: '21:00' };
export const horasTipicas = (tomas) => {
  const r = {};
  for (const tm of (tomas || [])) if (HORAS_TIPICAS[tm]) r[tm] = HORAS_TIPICAS[tm];
  return r;
};

// «7am», «7», «7:00», «07.00», «12:30», «1730», «7pm» → «HH:MM»; lo que no es una hora → null.
export function normHora(h) {
  if (h == null) return null;
  const s = String(h).trim().toLowerCase().replace(/\s+/g, '').replace(/h$/, '');
  const m = s.match(/^(\d{1,2})(?:[:.])?(\d{2})?(am|pm)?$/);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  const mm = m[2] ? parseInt(m[2], 10) : 0;
  if (m[3] === 'pm' && hh < 12) hh += 12;
  if (m[3] === 'am' && hh === 12) hh = 0;
  if (hh > 23 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Día del plan: 1 = lunes … 7 = domingo, como las celdas de plan_json.
export const diaPlan = (d) => { const w = d.getDay(); return String(w === 0 ? 7 : w); };

// ID estable (FNV-1a de 32 bits) → entero positivo de 31 bits: Android los exige enteros, y
// reprogramar lo mismo da el mismo número.
export function idAviso(clave) {
  let h = 0x811c9dc5;
  for (let i = 0; i < clave.length; i++) { h ^= clave.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h & 0x7fffffff) || 1;
}

// Horas del turno activo, ya validadas: {Toma: 'HH:MM'}.
export function horarioDeTurno(horario) {
  const h = horario || {};
  const turno = h.turno === 'tarde' ? 'tarde' : 'manana';
  const src = h[turno] || {};
  const r = {};
  for (const tm of TOMAS_ORDEN) { const v = normHora(src[tm]); if (v) r[tm] = v; }
  return r;
}

// Plato de cada toma y día del plan vigente: {Toma: {'1': 'Nombre', …}}. Los cambios de
// receta con gemas se guardan en el mismo plan_json, así que el nombre es el de verdad.
export function nombresDePlan(pj) {
  const m = {};
  for (const tm of TOMAS_ORDEN) {
    const celdas = pj && pj[tm];
    if (!celdas || typeof celdas !== 'object') continue;
    const dd = {};
    for (let d = 1; d <= 7; d++) {
      const n = celdas[String(d)] && celdas[String(d)].Nombre_Receta;
      if (n) dd[String(d)] = String(n).trim().slice(0, 80);
    }
    if (Object.keys(dd).length) m[tm] = dd;
  }
  return Object.keys(m).length ? m : null;
}

const TX = {
  es: {
    toma: { Desayuno: 'Desayuno', Almuerzo: 'Almuerzo', Comida: 'Comida', Merienda: 'Merienda', Cena: 'Cena' },
    art: { Desayuno: 'el desayuno', Almuerzo: 'el almuerzo', Comida: 'la comida', Merienda: 'la merienda', Cena: 'la cena' },
    y: ' y ',
    comidaCon: (n) => `Hoy: ${n}. Toca para ver la receta.`,
    comidaSin: 'Toca para ver tu receta de hoy.',
    yRegistro: ' Y de paso, marca lo de hoy.',
    registroTit: '¿Qué tal ha ido hoy?',
    registroQueda: (l, n) => `Te ${n === 1 ? 'queda' : 'quedan'} ${l} por marcar.`,
    registroGen: 'Marca lo que has comido: son diez segundos.',
    racha: (n) => ` Tu racha de ${n} días te espera.`,
    medTit: (h) => `Tu toma de las ${h}`,
    suplTit: (n, h) => `${n} · ${h}`,
    tomaCuerpo: 'Toca para marcarla como hecha.',
    pesoTit: 'Hoy toca pesarse',
    pesoCuerpo: 'Te llevo directamente a Medidas.',
    semanaTit: 'Tu semana nueva ya se puede generar',
    semanaCuerpo: 'Elige tu programación y en un minuto la tienes.',
    informeTit: 'Tu informe de la semana ya está listo',
    informeCuerpo: 'Comidas, sueño, pasos y peso de tus últimos siete días. Toca para verlo.',
  },
  en: {
    toma: { Desayuno: 'Breakfast', Almuerzo: 'Morning snack', Comida: 'Lunch', Merienda: 'Afternoon snack', Cena: 'Dinner' },
    art: { Desayuno: 'breakfast', Almuerzo: 'your morning snack', Comida: 'lunch', Merienda: 'your afternoon snack', Cena: 'dinner' },
    y: ' and ',
    comidaCon: (n) => `Today: ${n}. Tap to see the recipe.`,
    comidaSin: "Tap to see today's recipe.",
    yRegistro: " And while you're at it, log today.",
    registroTit: 'How did today go?',
    registroQueda: (l) => `You still have ${l} to log.`,
    registroGen: 'Log what you ate: it takes ten seconds.',
    racha: (n) => ` Your ${n}-day streak is waiting.`,
    medTit: (h) => `Your ${h} dose`,
    suplTit: (n, h) => `${n} · ${h}`,
    tomaCuerpo: 'Tap to mark it as done.',
    pesoTit: 'Weigh-in day',
    pesoCuerpo: "I'll take you straight to Measurements.",
    semanaTit: 'Your new week is ready to generate',
    semanaCuerpo: 'Pick your programme and have it in a minute.',
    informeTit: 'Your weekly report is ready',
    informeCuerpo: 'Meals, sleep, steps and weight from your last seven days. Tap to see it.',
  },
};

const unir = (xs, y) => (xs.length <= 1 ? (xs[0] || '') : `${xs.slice(0, -1).join(', ')}${y}${xs[xs.length - 1]}`);
const enFecha = (d, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0); };
const masDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0);
// Lunes de la semana natural de una fecha, como clave de día (la del candado del estándar).
export const lunesDe = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); const w = x.getDay(); x.setDate(x.getDate() - (w === 0 ? 6 : w - 1)); return claveDia(x); };

// Entrada (todo opcional salvo ahora):
//   ahora, lang, prefs {comidas,tomas,registro,pesaje,semana}, horario {turno, manana:{Toma:hora}, tarde:{…}},
//   planTomas {Toma:{'1':true…}}, planNombres {Toma:{'1':'Nombre'…}}, marcadasHoy {Toma:x},
//   dietaHoy (día cerrado), racha (la `streak` de la app: hasta ayer si hoy sigue abierto),
//   supl [{nombre,tipo,hora}], suplHechosHoy {nombre:true}, pesadoVentanaActual (ya hay peso
//   en la ventana en curso), semana {activa (estándar fuera de la prueba), fechaGen (del plan
//   más reciente)}, horizonteDias.
// Salida: [{id, at, titulo, cuerpo, tipo, destino, fecha, sello, toma?}] por hora, sin nada pasado.
export function planificarAvisos(e = {}) {
  const ahora = e.ahora instanceof Date ? e.ahora : new Date();
  const t = TX[e.lang === 'en' ? 'en' : 'es'];
  const prefs = { ...PREFS_POR_DEFECTO, ...(e.prefs || {}) };
  const verH = e.verHora || ((h) => h);   // cómo se LEEN la hora y el suplemento (en EE. UU., «3:00 PM»)
  const horas = horarioDeTurno(e.horario);
  const H = Math.max(1, Math.min(7, e.horizonteDias || HORIZONTE_DIAS));
  const out = [];
  const poner = (a) => { if (a.at > ahora) out.push({ ...a, id: idAviso(`${a.tipo}|${a.fecha}|${a.clave || ''}`) }); };

  for (let i = 0; i < H; i++) {
    const dia = masDias(ahora, i);
    const fecha = claveDia(dia);
    const hoy = i === 0;
    const dp = diaPlan(dia);
    const tomas = TOMAS_ORDEN.filter((tm) => e.planTomas && e.planTomas[tm] && e.planTomas[tm][dp]);
    const marcadas = hoy ? (e.marcadasHoy || {}) : {};
    const cerrado = hoy && !!e.dietaHoy;

    // 1 · Comidas: a la hora de cada toma del plan de ese día, con su plato.
    const conHora = prefs.comidas ? tomas.filter((tm) => horas[tm]) : [];
    const ultima = conHora.slice().sort((a, b) => horas[a].localeCompare(horas[b])).pop();
    if (!cerrado) for (const tm of conHora) {
      if (marcadas[tm]) continue;
      const plato = ((e.planNombres && e.planNombres[tm] && e.planNombres[tm][dp]) || '').trim();
      let cuerpo = plato ? t.comidaCon(plato) : t.comidaSin;
      if (prefs.registro && tm === ultima) cuerpo += t.yRegistro;      // el de las 20:00 va dentro
      poner({ tipo: 'comidas', fecha, clave: tm, toma: tm, at: enFecha(dia, horas[tm]),
              titulo: `${t.toma[tm]} · ${verH(horas[tm])}`, cuerpo, destino: 'plan', sello: 'comidas' });
    }

    // 2 · Registro de las 20:00, solo si ese día no hay avisos de comida.
    if (prefs.registro && !conHora.length && tomas.length && !cerrado) {
      const pend = tomas.filter((tm) => !marcadas[tm]);
      if (pend.length) {
        let cuerpo = hoy ? t.registroQueda(unir(pend.map((tm) => t.art[tm]), t.y), pend.length) : t.registroGen;
        // La racha va aquí dentro y no en un aviso aparte (MAESTRO-2026-695).
        if (hoy && (e.racha || 0) >= RACHA_MINIMA) cuerpo += t.racha(e.racha);
        poner({ tipo: 'registro', fecha, at: enFecha(dia, HORA_REGISTRO), titulo: t.registroTit, cuerpo, destino: 'plan', sello: 'registro' });
      }
    }

    // 3 · Tomas de suplementos y medicación, a la hora que puso el paciente o su plan.
    if (prefs.tomas) for (const it of (e.supl || [])) {
      const h = normHora(it && it.hora);
      const nombre = String((it && it.nombre) || '').trim();
      if (!h || !nombre) continue;
      if (hoy && e.suplHechosHoy && e.suplHechosHoy[nombre]) continue;
      const med = /^medicaci[oó]n$/i.test(String((it && it.tipo) || '').trim());   // en la pantalla de bloqueo, sin nombre (§3.7)
      poner({ tipo: 'tomas', fecha, clave: nombre, at: enFecha(dia, h),
              titulo: med ? t.medTit(verH(h)) : t.suplTit(e.verSupl ? e.verSupl(nombre) : nombre, verH(h)), cuerpo: t.tomaCuerpo, destino: 'home', sello: med ? 'medicacion' : 'suplemento' });
    }

    // 4 · Pesaje: miércoles y fin de semana, salvo que la ventana en curso ya tenga peso.
    if (prefs.pesaje && esDiaDeMedicion(dia)) {
      const deLaVentanaActual = ventanaKeys(ahora).includes(fecha);
      if (!(deLaVentanaActual && e.pesadoVentanaActual)) {
        poner({ tipo: 'pesaje', fecha, at: enFecha(dia, HORA_PESAJE[dia.getDay()]),
                titulo: t.pesoTit, cuerpo: t.pesoCuerpo, destino: 'medidas', sello: 'pesaje' });
      }
    }

    // 5 · Semana nueva del estándar: los lunes, mientras su plan sea de una semana anterior
    //     (el mismo candado que la pestaña Plan: se abre el lunes siguiente al de generarlo).
    if (prefs.semana && e.semana && e.semana.activa && dia.getDay() === 1) {
      const fg = e.semana.fechaGen ? new Date(e.semana.fechaGen) : null;
      const deEstaSemana = !!(fg && !isNaN(fg) && lunesDe(fg) >= fecha);
      if (!deEstaSemana) {
        poner({ tipo: 'semana', fecha, at: enFecha(dia, HORA_SEMANA),
                titulo: t.semanaTit, cuerpo: t.semanaCuerpo, destino: 'plan', sello: 'semana' });
      }
    }
  }
  // 6 · Informe de la semana: el domingo, solo a quien le sale (estándar y con días registrados).
  if (prefs.informe && e.informe && e.informe.activa) {
    for (let i = 0; i < HORIZONTE_INFORME; i++) {
      const dia = masDias(ahora, i);
      if (dia.getDay() !== 0) continue;
      poner({ tipo: 'informe', fecha: claveDia(dia), at: enFecha(dia, HORA_INFORME),
              titulo: t.informeTit, cuerpo: t.informeCuerpo, destino: 'informe', sello: 'informe' });
    }
  }
  out.sort((a, b) => a.at - b.at);
  return out.slice(0, MAX_AVISOS);
}
