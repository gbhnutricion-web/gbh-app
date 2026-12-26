// Qué hace Bo en cada momento (26-dic-2026). Sin React ni dibujo: solo elige.
// Regla de la casa: Bo celebra o acompaña, nunca riñe ni se pone triste.

const LARGA = [
  ["flexiona", "Esto ya va solo. {b} saca músculo por ti.", "It runs on its own now. {b} is flexing for you."],
  ["voltereta", "Otro día más. {b} no se cansa de celebrarlo.", "One more day. {b} never gets tired of it."],
  ["corre", "{b} va a tu ritmo, sin parar.", "{b} is keeping up with you."],
];
export const HITOS_RACHA = [50, 100, 200, 365];

export function reaccionRacha(n) {
  const r =
    HITOS_RACHA.includes(n) ? ["apoteosis", "{n} días. Hoy la corona es tuya.", "{n} days. Today the crown is yours."] :
    n <= 1 ? ["brinco", "Día 1 en marcha. {b} va contigo.", "Day 1 is on. {b} is with you."] :
    n <= 3 ? ["puno", "¡Vamos! {b} ya nota el calor.", "Let's go! {b} can feel the heat."] :
    n <= 6 ? ["baila", "Ya tienes ritmo, y {b} lo baila.", "You've got rhythm, and {b} is dancing to it."] :
    n === 7 ? ["trofeo", "Una semana entera. Este trofeo es tuyo.", "A full week. This trophy is yours."] :
    n <= 13 ? ["flexiona", "Cada día más fuerte. Mira a {b}.", "Stronger every day. Look at {b}."] :
    n === 14 ? ["voltereta", "¡Dos semanas! Toca voltereta.", "Two weeks! That deserves a somersault."] :
    n <= 29 ? ["corre", "{b} va a tu ritmo, sin parar.", "{b} is keeping up with you."] :
    n === 30 ? ["fuego", "¡Un mes! {b} hace malabares con fuego.", "A whole month! {b} is juggling fire."] :
    LARGA[n % LARGA.length];
  // Llama: naranja, dorada (una semana), azul (un mes) y violeta (cien días).
  const llama = n >= 100 ? ["#8E44E8", "#C58BFF", "#F3E2FF"] : n >= 30 ? ["#1E88E5", "#5CC8FF", "#E4F8FF"]
    : n >= 7 ? ["#F39A12", "#FFC93C", "#FFF6CF"] : ["#EF5A16", "#FF9A2E", "#FFE9A8"];
  return { gesto: r[0], es: r[1], en: r[2], llama };
}

const CONSEJOS = {
  s_pausa_fin: "saluda", s_mes: "abraza", s_semana: "abraza", s_dias: "saluda", s_ayer: "saluda",
  s_sin_objetivo: "piensa", s_sin_plan: "lee", s_peso_hoy: "bascula", s_peso_ventanas: "bascula", s_peso_sube: "bascula",
  s_meta_cerca: "aplaude", s_fuera: "come", s_agua: "bebe", v_agua: "bebe", v_lista: "lee", v_cambiar: "come",
  v_foto: "foto", v_barras: "foto", v_pasos: "corre", v_medidas: "bascula", v_seguimiento: "lee", v_densidad: "piensa",
  v_creatina: "pesas", v_quiz: "piensa", v_ruleta: "voltereta", v_desafios: "puno", v_juego: "baila", v_bo: "saluda",
  v_gym: "pesas", v_rank_gym: "flexiona", v_ranking: "trofeo", v_pareja: "corazon", v_invitar: "corazon", v_fuentes: "lee",
};
export const gestoConsejo = (id) => CONSEJOS[id] || "guino";

const PERFECTO = ["baila", "voltereta", "aplaude", "brinco"];
export const gestoDiaPerfecto = (d = new Date()) => PERFECTO[d.getDate() % PERFECTO.length];
