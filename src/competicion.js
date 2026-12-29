// 🏆 Mi próxima competición (29-dic-2026): qué toca enseñar y qué toca preguntar. Solo cuentas, sin pantalla ni red.
// Entra lo que devuelve gbh_compe_ver. Nada cambia sin un «sí»: quien cambia la dieta es gbh_compe_responder.
import { ritmoMaximo } from "./plazoObjetivo.js";
import { esDiaDeMedicion } from "./ventanaMedicion.js";

export const VENTANA = 14;          // días de Descarga antes de competir
const PESAJE_VALE = 7;              // un peso más viejo no dice cómo llega
const MINIMO_DESCARGA = 3;          // con menos días ya no da tiempo a nada
const MARGEN_KG = 0.5;              // lo que se mueve la báscula de un día a otro
const DIA = 86400000;
const n = (f) => Math.round(Date.parse(`${f}T00:00:00Z`) / DIA);
export const sumaDias = (f, d) => new Date((n(f) + d) * DIA).toISOString().slice(0, 10);
export const diasEntre = (a, b) => n(b) - n(a);
const r1 = (x) => Math.round(x * 10) / 10;

/** La categoría del Excel («85», «-85 kg», «+110») si está en la lista oficial vigente que manda la base; si es antigua, null. */
export const categoriaVigente = (cat, vigentes) => {
  const m = String(cat ?? "").trim().match(/^([+>]?)\s*-?\s*(\d+(?:[.,]\d+)?)\s*(\+?)/);
  const k = m && (m[1] || m[3] ? "+" : "") + m[2].replace(",", ".");
  return k && vigentes?.includes(k) ? k : null;
};

/** Cómo va. null si no hay competición viva. */
export function estadoCompeticion(v) {
  const c = v?.activo ? v.competicion : null;
  if (!c || c.cerrada) return null;
  const dias = diasEntre(v.hoy, c.fecha);
  const pesos = (v.pesos || []).map((p) => ({ f: p.f, kg: Number(p.kg) })).filter((p) => p.kg > 0);
  const ult = pesos[pesos.length - 1] || null;
  const reciente = !!ult && diasEntre(ult.f, v.hoy) <= PESAJE_VALE;
  const adulto = !!v.adulto, limite = adulto && c.limite != null ? Number(c.limite) : null;
  const e = {
    fecha: c.fecha, nombre: c.nombre || "", dias, adulto, limite, pesos, ultimo: ult?.kg ?? null, peso: reciente ? ult.kg : null,
    descargaDesde: sumaDias(c.fecha, -VENTANA), activa: v.dieta === "Descarga" && !!c.dieta_anterior, dietaAnterior: c.dieta_anterior || null,
    respuesta: c.respuesta || null, sobran: null, semana: null, maxSemana: null, maxHasta: null, ritmo: null,
    // quién puede activarla desde aquí
    modo: v.plan === "premium" ? "nutricionista" : v.plan !== "standard" ? "plan" : v.dieta === "Simple" ? "activar" : "dieta",
  };
  if (e.activa) {
    e.dia = Math.min(VENTANA, Math.max(1, diasEntre(c.descarga_desde, v.hoy) + 1));
    e.total = Math.max(e.dia, diasEntre(c.descarga_desde, c.fecha));
    const antes = pesos.filter((p) => p.f <= c.descarga_desde).pop() || pesos.find((p) => p.f >= c.descarga_desde);
    if (antes && e.peso != null) e.bajado = r1(antes.kg - e.peso);
  }
  if (limite != null && e.peso != null) {
    e.sobran = r1(e.peso - limite);
    if (e.sobran > 0 && dias > 0) {
      e.maxSemana = ritmoMaximo({ peso: e.peso, meta: limite, tdee: v.tdee, sexo: v.sexo }).kg;
      e.maxHasta = r1(Math.max(MARGEN_KG, (e.maxSemana * dias) / 7));
      e.semana = r1((e.sobran * 7) / Math.max(7, dias));
    }
    e.ritmo = e.sobran <= 0 ? "enpeso" : dias <= 0 ? null : e.sobran <= e.maxHasta ? "sano" : "lejos";
  }
  return e;
}

/** El aviso de hoy al abrir Inicio, o null: {tipo, ...estado}. */
export function avisoCompeticion(v) {
  const e = estadoCompeticion(v);
  if (!e) return null;
  const con = (tipo) => ({ tipo, ...e }), c = v.competicion;
  if (e.dias < 0) {
    if (e.activa) return c.prorroga && c.prorroga > v.hoy ? null : con("volver");
    return e.dias >= -VENTANA ? con("hecha") : null;
  }
  if (e.dias > VENTANA) return e.activa && !(c.prorroga && c.prorroga > v.hoy) ? con("adelantada") : null;
  if (e.activa || e.respuesta || !e.adulto || v.dieta === "Descarga" || e.limite == null || e.dias < MINIMO_DESCARGA) return null;
  // La báscula solo abre miércoles y fin de semana: pedir el peso otro día acabaría en «vuelve el miércoles».
  if (e.peso == null) return esDiaDeMedicion(new Date(`${v.hoy}T12:00:00`)) ? con("pesate") : null;
  return con(e.ritmo === "enpeso" ? "enpeso" : e.ritmo === "lejos" ? "lejos" : "descarga");
}

/** Puntos de la gráfica en una caja de w × h: pesajes, límite, tramo de Descarga y proyección. null con menos de 2 pesajes. */
export function trazaCompeticion(e, hoy, w = 300, h = 128) {
  if (!e || e.limite == null || e.pesos.length < 2 || e.dias < 0) return null;
  const desde = e.pesos[0].f, tramo = Math.max(1, diasEntre(desde, e.fecha));
  const kgs = [...e.pesos.map((p) => p.kg), e.limite], hi = Math.max(...kgs), lo = Math.min(...kgs), alto = Math.max(1, hi - lo);
  const x = (f) => r1(10 + ((w - 34) * diasEntre(desde, f)) / tramo), y = (kg) => r1(30 + ((h - 62) * (hi - kg)) / alto);
  const u = e.pesos[e.pesos.length - 1];
  const inicio = e.descargaDesde < desde ? desde : e.descargaDesde;
  return {
    puntos: e.pesos.map((p) => [x(p.f), y(p.kg)]), hoy: [x(u.f), y(u.kg)], limite: y(e.limite), fin: x(e.fecha), descarga: [x(inicio), x(e.fecha)],
    proyecta: u.kg > e.limite && diasEntre(u.f, hoy) <= PESAJE_VALE,
  };
}

/** Tras un cambio de dieta queda pendiente rehacer la programación: PlanTab lo lee al abrirse y lo borra cuando sale bien. */
export const claveRegen = (id) => `gbh:compe:regen:${id}`;
