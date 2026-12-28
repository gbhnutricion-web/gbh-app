import { tomasPrevistas, resumenSemana, tomasDelDia, claveRespuesta, respuestaSemana, RESPUESTAS } from "../src/semanaPasada.js";
const F = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
const dd = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true };
const plan = (fecha_gen, ts) => ({ fecha_gen, tomas: Object.fromEntries(ts.map((t) => [t, dd])) });
const T4 = ["Desayuno", "Comida", "Merienda", "Cena"];
const P = [plan("2026-12-26T12:00:00Z", T4), plan("2026-12-19T12:00:00Z", T4)];
const todo = (e, ts = T4, n = 7) => Object.fromEntries(F.slice(0, n).map((k) => [k, Object.fromEntries(ts.map((t) => [t, e]))]));
const real = { [F[2]]: { Desayuno: "seguida", Comida: "seguida", "supl|Creatina": true }, [F[3]]: {}, ...Object.fromEntries([F[5], F[6]].map((k) => [k, Object.fromEntries(T4.map((t) => [t, "seguida"]))])) };
const r = (registros, planes = P) => resumenSemana({ registros, planes, fechas: F });
export const CASOS = [
  { que: "10 de 28 comidas es 36 %, no 100 %", prueba: () => { const x = r(real); return x.cumpl === 36 && x.seguidas === 10 && x.previstas === 28 && x.apuntadas === 10; } },
  { que: "un día con 2 de 4 no es un día completo", prueba: () => { const d = r(real).dias; return d[2].seguidas === 2 && d[2].previstas === 4 && d[0].apuntadas === 0 && d[6].seguidas === 4; } },
  { que: "la mejor toma se mide sobre los 7 días", prueba: () => r(real).mejor.p === 43 },
  { que: "semana entera seguida: 100 y trofeo", prueba: () => { const x = r(todo("seguida")); return x.cumpl === 100 && claveRespuesta(x) === "completa"; } },
  { que: "con una comida de menos nunca pone 100", prueba: () => { const m = todo("seguida"); m[F[0]] = { ...m[F[0]], Cena: "saltada" }; const x = r(m); return x.cumpl === 96 && claveRespuesta(x) === "casi"; } },
  { que: "sin registros no hay resumen", prueba: () => r({}) === null && r({ [F[0]]: { "supl|Creatina": true } }) === null },
  { que: "alta a mitad de semana: los días previos no cuentan", prueba: () => { const m = {}; F.slice(3).forEach((k) => { m[k] = Object.fromEntries(T4.map((t) => [t, "seguida"])); }); const x = r(m, [plan("2026-12-24T12:00:00Z", T4)]); return x.previstas === 16 && x.cumpl === 100; } },
  { que: "cada día manda el plan vigente ese día", prueba: () => tomasDelDia([plan("2026-12-26T12:00:00Z", ["Cena"]), plan("2026-12-19T12:00:00Z", T4)], F[1], 2).length === 4 },
  { que: "sin plan: las tomas que usó, los 7 días", prueba: () => { const x = r({ [F[0]]: { Desayuno: "seguida", Cena: "seguida" } }, []); return x.previstas === 14 && x.cumpl === 14; } },
  { que: "apuntó poco pero bien: invita a apuntar", prueba: () => claveRespuesta(r(real)) === "apunta" },
  { que: "todo apuntado y nada seguido: arranque, sin trofeo", prueba: () => claveRespuesta(r(todo("fuera"))) === "arranque" },
  { que: "seis tramos distintos según el progreso", prueba: () => new Set([100, 92, 80, 60, 30, 5].map((c) => claveRespuesta({ cumpl: c, apuntadas: 28, previstas: 28, seguidas: 28 * c / 100 }))).size === 6 },
  { que: "la frase cambia de una semana a otra", prueba: () => respuestaSemana(r(real), 1).es !== respuestaSemana(r(real), 2).es },
  { que: "ninguna frase riñe", prueba: () => Object.values(RESPUESTAS).every((x) => x.es.length === x.en.length && x.es.every((f) => !["solo", "deberías", "deberias", "te has saltado", "otra vez"].some((m) => f.toLowerCase().includes(m)))) },
  { que: "calendario: lo que tocaba y no se apuntó entra en la cuenta; hoy y antes de empezar, no", prueba: () => {
      const reg = { [F[2]]: { Comida: "seguida" }, [F[5]]: { Cena: "fuera" } };
      const x = tomasPrevistas({ registros: reg, planes: P, fechas: F, desde: F[2], hasta: F[4] });
      return x[F[0]].length === 0 && x[F[2]].length > 1 && x[F[3]].length > 1 && x[F[5]].join() === "Cena" && x[F[6]].length === 0; } },
  { que: "calendario sin plan: cuentan sus comidas habituales", prueba: () => {
      const x = tomasPrevistas({ registros: { [F[0]]: { Comida: "seguida", Cena: "menos" } }, planes: [], fechas: F, desde: F[0], hasta: F[6] });
      return x[F[3]].join() === "Comida,Cena"; } },
  { que: "una comida sin apuntar nunca deja el resumen en 100 %", prueba: () => {
      const reg = JSON.parse(JSON.stringify(todo("seguida"))); const antes = r(reg).cumpl; delete reg[F[3]].Comida; return antes === 100 && r(reg).cumpl < 100; } },
];
