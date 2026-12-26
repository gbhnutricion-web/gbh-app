import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { tramosBo32 } from "./bo32_render";
import { LEMA_EN, marca } from "./marca.js";
import { SPR, U, sprite, spriteCaja, bloque, suelo as dibujarSuelo, matas } from "./juego32";
// Medidas corporales (silueta por zonas, perímetros y pliegues): módulo aparte,
// recibe sbReq/T/Card por props para que este fichero solo cambie en 3 sitios.
import { SelectorMedidas, MedidasCorporales } from "./MedidasCorporales";
// Carga diferida (MAESTRO-2026-1234): la gráfica de peso, el ciclo, la cafeína y la creatina
// van en trozos aparte; recharts (540 KB) ya no se descarga al abrir Inicio. Extensión explícita:
// en Mac/Windows «./Cafeina» encontraba cafeina.js (comprobar_mayusculas.py).
const CicloPeso = React.lazy(() => import("./CicloPeso.jsx").then(m => ({ default: m.CicloPeso })));
const GraficaPeso = React.lazy(() => import("./GraficaPeso.jsx"));
const JuegoOveja = React.lazy(() => import("./JuegoOveja.jsx"));
const FotoPlatoInicio = React.lazy(() => import("./FotoPlato.jsx").then(m => ({ default: m.FotoPlato })));   // 📸 en Inicio
const PlanTab = React.lazy(() => import("./PlanTab.jsx"));
const Gimnasios = React.lazy(() => import("./Gimnasios.jsx"));   // landing /gimnasios
const SocioGimnasio = React.lazy(() => import("./Gimnasios.jsx").then(m => ({ default: m.SocioGimnasio })));   // /g/SOC-…
const Afiliados = React.lazy(() => import("./Afiliados.jsx"));   // 🏋️ panel del dueño de un gimnasio
const QuizModal = React.lazy(() => import("./QuizModal.jsx"));
// Inglés bajo demanda (MAESTRO-2026-1238): TRANS.en llega de transEn.js; mientras, t() usa el español.
let _inglesPromesa = null;
export const cargarIngles = () => {
  if (TRANS.en) return Promise.resolve(true);
  if (!_inglesPromesa) _inglesPromesa = import("./transEn.js")
    .then(m => { TRANS.en = m.default; return true; })
    .catch(() => { _inglesPromesa = null; return false; });
  return _inglesPromesa;
};
import { SelectorPrograma, BotonPrograma } from "./SelectorPrograma";
import { SemaforoDensidad, BotonDensidad, leerDensidad, escribirDensidad } from "./SemaforoDensidad"; // densidad calórica con Bo de policía (1-nov-2026)
import { TuDia } from "./TuDia";                                              // Kcal reales, fase 1
import { FRACCIONES_MENOS, FRAC_MENOS_DEFECTO, fraccionValida, previstoToma, realToma, sumaItems } from "./kcalDia";
import { QueComiste } from "./QueComiste";
import { escanerDisponible } from "./codigoBarras";   // tour B4_comida: nombra el 📷 solo si hay cámara
import { fotoDisponible, estadoFoto, leerMisPlatos, marcarPlato } from "./fotoIA";                          // 📸 en Inicio (MAESTRO-2026-1629)                                    // Kcal reales, fase 2: la hoja «¿Qué comiste?»
import { _NUTRI_ING } from "./nutriIng";                                     // diccionario de alimentos (GENERADO, no editar)
import { esDiaDeMedicion, ventanaKeys, proximoDiaMedicion } from "./ventanaMedicion"; // peso y medidas: miércoles + fin de semana (15-sep-2026)
import { TOPE_PUNTOS, clasificarRespuesta, yaEstaEnElServidor, opDePartidaCaducada, esPendienteDeHoy } from "./partidaPendiente"; // la partida es del paciente hasta que el servidor la confirma (26-sep-2026)
import { racionesDeLaLista, costePorRacion, textosCajaRacion } from "./raciones";   // qué cocinar y cuánto comer (17-sep-2026)
import { elegirRecetaCambio, permitidasDePlanes, normNombreCambio, claveMemoriaCambio, leerMemoriaCambio, guardarMemoriaCambio, permitidasTodas, puedeComer, recetaDelDiaAlAzar, recetaDelDiaFija, estacionDe, CATEGORIAS_GENERALES } from "./cambioReceta"; // cambio de receta con gemas y receta del día: lista del servidor, sin repetir (28-sep-2026)
import { rolPlatoMenu, listasPlatoMenu, elegirPlatoMenu, recomponerMenu } from "./cambioReceta"; // menús de 1º y 2º: cada plato se cambia por separado (12-oct-2026)
import { CribadoRecetas, BarraMacros } from "./CribadoRecetas";          // 🎯 cribado por kcal y orden por macros en cada categoría (3-dic-2026)
import { precioEstandar, yaPaga } from "./precioEstandar.js";                     // 7 € / 9,99 €: precio y enlace, juntos (MAESTRO-2026-1944)
import { canjeCerrado, leerPendiente, normalizarCodigo, textoBienvenida, textoMotivo, textoMotivoSocio, guardarPendiente, filasRankingGimnasio } from "./gimnasios.js";
import { AGE_LABELS, ACT_LABELS, ENTRENOS, entrenosACategoria, textoEntrenos, calcularKcal } from "./calculoKcal.js";
import { AmbitoRanking, SinGimnasio, SinRedGimnasio, PocosEnGimnasio } from "./RankingGimnasio.jsx";
import CodigoGimnasio from "./CodigoGimnasio.jsx"; // invitación del dueño de un gimnasio y sus socios
import { prevision, fechaLarga } from "./prevision";                       // 📅 previsión de llegada al peso objetivo (3-dic-2026)
import { leerTodo } from "./leerTodo";                                // recetas en bloques: PostgREST corta en 1.000 filas sin avisar (12-oct-2026)
import { crearRegistro, instalarGlobales } from "./registroErrores";   // 🩹 fallos de la App a app_errores (4-dic-2026, PEND-2026-479)
import { persistirCelda, fusionarPlanes } from "./celdaPlan";            // el plan se escribe por CELDAS: ya no pisa lo cambiado en otro dispositivo (15-oct-2026)
const Cafeina = React.lazy(() => import("./Cafeina.jsx").then(m => ({ default: m.Cafeina })));
const Creatina = React.lazy(() => import("./Creatina.jsx").then(m => ({ default: m.Creatina })));
// Tras pintar, se piden en segundo plano: el service worker los guarda y sin red siguen abriendo.
if (typeof window !== "undefined") {
  const _precargar = () => setTimeout(() => {
    [() => import("./PlanTab.jsx"), () => import("./GraficaPeso.jsx"), () => import("./JuegoOveja.jsx"), () => import("./QuizModal.jsx"), () => import("./CicloPeso.jsx"), () => import("./Cafeina.jsx"), () => import("./Creatina.jsx")]
      .forEach(f => { try { f().catch(() => {}); } catch {} });
  }, 4000);
  if (document.readyState === "complete") _precargar(); else window.addEventListener("load", _precargar, { once: true });
}
import { Suplementacion } from "./Suplementacion";                       // pestaña 💊 Suplementación: ☕ Cafeína y 💪 Creatina (próximamente) (26-sep-2026)
import { BarraPestanas } from "./BarraPestanas";                         // la barra de pestañas de abajo (26-sep-2026)
import { FuentesCientificas, EnlaceFuentes, abrirFuentes } from "./FuentesCientificas"; // fuentes con enlace de cada recomendación (Apple 1.4.1, 7-nov-2026)
import { HojaCompraApple, ControlSuscripcionIOS, abrirCompraApple } from "./CompraApple"; // compra de Apple del Estándar en iOS (PEND-2026-319, 11-nov-2026)
import { escucharComprasApple, sincronizarComprasApple } from "./comprasApple";
import { planificarAvisos, nombresDePlan, PREFS_POR_DEFECTO as AVISOS_PREFS, TOMAS_ORDEN as AVISOS_TOMAS } from "./motorAvisos"; // avisos fuera de la app, fase 1 (28-sep-2026)
import { estadoPermiso, pedirPermiso, sincronizarAvisos, cancelarAvisos, alTocarAviso, plataforma as plataformaNativa } from "./avisosNativos";
import { TarjetaPermisoAvisos, FilaRecordatorios, PanelRecordatorios } from "./PanelAvisos";
import { usePasosMovil } from "./usePasosMovil";                            // pasos del móvil, solos y en vivo (30-sep-2026)
import { FilaPasosMovil } from "./PasosMovil";
import { DistribucionKcal, AlimentosDescartados, leerDescartes, escribirDescartes, BannerSemanaNueva,
         CabeceraPlan, PillTotal, PatronCocina, Recordatorios, BotonesGuardar, FUENTE_PIXEL } from "./PlanArcade";
import { hechos, elegirConsejo, unirVistos } from "./consejosBo";                 // consejos de la oveja: uno al día, una vez cada uno (24-dic-2026)
import { ConsejoBo } from "./ConsejoBo.jsx";
import { leerObjetivo } from "./AvisoPeso.jsx";
import { RenovarObjetivo, textosCaduco } from "./RenovarObjetivo.jsx";                // objetivo desfasado: se renueva en un minuto (24-dic-2026)
import { EligePlazo } from "./EligePlazo.jsx";
import { GiraBo, Cofre3D, Moneda3D } from "./Volumen.jsx";                    // volumen sin librerías (26-dic-2026)
import { PLAZO_ANTIGUO, llegaEnPlazo, pidePlazo, plazoValido, textoKg, textoPlazo } from "./plazoObjetivo.js";
import { claveVisto, metaNoVale, objetivoCaduco, pesoMinimoSano, sePuedePreguntar } from "./objetivoCaduco.js";
import { PreguntaBo, BoMomento } from "./PreguntaBo";                     // «Pregúntale a Bo», fase 1 sin IA (2-oct-2026, BRIEF_pregunta_a_bo.md): interruptor profiles.bo_activo
import { alLlegarIngles, claveNombre, idiomaRecetas, ingEn, insEn, nomEn, terminosEs, tipoEn, decimal } from "./recetasEn"; // recetario en inglés: se traduce solo al pintar
import { boActivo, planBo, filaMomento, textoTema, firmaTema, momentoVisto, marcarMomentoVisto, enPrimeraSemana, contieneIngrediente } from "./boLogica";
import { tx, fechaDM, dec1, enIngles } from "./textosJuegoEn";                         // inglés del juego, la oveja, la ruleta y los avisos (25-dic-2026)
import { Atras, usarSitio, NIVEL_PESTANA, NIVEL_VISTA, NIVEL_DETALLE } from "./atras.js";

// ─── Servidor de generación de programaciones (Railway) ─────────────────────
// Rellena estos dos valores tras desplegar el servidor (ver GUIA_DESPLIEGUE_RAILWAY.md)
export const GBH_SERVER_URL = "https://web-production-98efe.up.railway.app";
export const GBH_GEN_TOKEN  = "gbh_nutricion_2026";

// ─── Internacionalización (ES / EN) ─────────────────────────────────────────
const LangCtx = React.createContext("es");

const TRANS = {
  es:{
    tagline:"Tu compañero de hábitos saludables 🌱",
    loading:"Cargando GBH…",
    email:"Email", emailPH:"nombre@ejemplo.com",
    fullName:"Nombre completo", namePH:"Nombre Apellido",
    currentWeight:"Peso actual", goalWeight:"Peso objetivo",
    weightHint:"💡 Será tu punto de partida en la gráfica de evolución",
    goalHint:"🎯 Opcional — te ayuda a ver cuánto te queda para llegar",
    checkingAccount:"Verificando cuenta...",
    welcomeBack:"¡Bienvenido de nuevo, {n}!",
    accountExists:"Tu cuenta existe — introduce tu contraseña para entrar.",
    verifying:"Verificando...",
    recoverAccount:"Entrar 🔓",
    startAdventure:"¡Empezar mi aventura! 🚀",
    noConnRecover:"Sin conexión. Conéctate a internet para recuperar tu cuenta.",
    // Contraseña
    password:"Contraseña", passwordPH:"Mínimo 6 caracteres",
    passwordConfirm:"Confirmar contraseña", passwordConfirmPH:"Repite tu contraseña",
    passwordShow:"Mostrar", passwordHide:"Ocultar",
    passwordMismatch:"Las contraseñas no coinciden.",
    passwordTooShort:"La contraseña debe tener al menos 6 caracteres.",
    passwordWrong:"Contraseña incorrecta. Inténtalo de nuevo.",
    forgotPassword:"¿Olvidaste tu contraseña?",
    forgotPasswordSent:"📧 Te hemos enviado un email para restablecer tu contraseña.",
    forgotPasswordErr:"No se pudo enviar el email. Inténtalo de nuevo.",
    // PIN de acceso
    pinLabel:"PIN de acceso", pinPH:"4–6 dígitos",
    pinWrong:"PIN incorrecto. Inténtalo de nuevo.",
    pinNoNet:"Sin conexión. No se pudo verificar el PIN.",
    pinForgot:"¿Has olvidado tu PIN?",
    pinEnterHint:"Introduce tu PIN para entrar",
    pinSinPinHint:"Tu cuenta todavía no tiene PIN.",
    pinSinPinExpl:"Para protegerla, te mandamos uno a tu correo: pulsa el botón, envía el correo que se abre y en unos 5 minutos te llegará tu PIN a {e}.",
    pinSinPinBtn:"📩 Recibir mi PIN por correo",
    pinYaLlego:"Ya me ha llegado el PIN",
    pinCreateTitle:"Protege tu cuenta 🔐",
    pinCreateDesc:"Crea un PIN de 4 a 6 dígitos. Te lo pediremos al entrar con tu correo en un dispositivo nuevo, para que nadie más pueda acceder a tus datos.",
    pinNew:"Nuevo PIN", pinRepeat:"Repite el PIN",
    pinMismatch:"Los PIN no coinciden.",
    pinFormat:"El PIN debe tener entre 4 y 6 dígitos.",
    pinSaveBtn:"Guardar mi PIN 🔐", pinLater:"Ahora no",
    pinCreateReq:"Desde ahora es necesario para seguir usando la app: protege tus datos.",
    pinBloqueado:"Demasiados intentos. Espera 15 minutos y vuelve a probar.",
    sesionRenovar:"Hemos reforzado la seguridad: vuelve a entrar con tu PIN una vez.",
    pinLaterOffline:"Sin conexión — continuar sin PIN por ahora",
    pinSaved:"PIN guardado", pinSavedSub:"Tu cuenta queda protegida",
    pinSaveErr:"No se pudo guardar el PIN. Inténtalo de nuevo.",
    // Cambiar el PIN desde el perfil (30-sep-2026, MAESTRO-2026-715)
    pinChangeBtn:"Cambiar", pinCurrent:"PIN actual",
    pinChangeDesc:"Pon tu PIN actual y elige uno nuevo que recuerdes.",
    pinChangeSave:"Guardar el PIN nuevo", pinCancel:"Cancelar",
    pinChanged:"PIN cambiado. Usa el nuevo la próxima vez que entres.",
    // Migración usuarios existentes sin contraseña
    migrateTitle:"¡Protege tu cuenta! 🔐",
    migrateDesc:"Para mayor seguridad, crea una contraseña para tu cuenta. Tus datos, racha y progreso no se tocarán.",
    migrateBtn:"Crear mi contraseña 🔐",
    authErrGeneric:"Error al iniciar sesión. Inténtalo de nuevo.",
    // Nav
    tabHome:"Inicio", tabRecipe:"Recetas", tabWeight:"Medidas", tabProgreso:"Progreso", tabTu:"Tú",
    tabRanking:"Ranking", tabAchievements:"Logros", tabCalc:"Objetivo",
    // Tiers / levels
    tiers:["Novato","Aprendiz","Constante","Comprometido","Disciplinado","Atleta","Experto","Élite","Maestro","Leyenda"],
    champion:"Campeón GBH",
    // Days (Mon→Sun)
    dayLabels:["L","M","X","J","V","S","D"],
    // Home
    dailyMissions:"🩺 Misiones Diarias",
    dietBtn:"Registrar Dieta Diaria",
    sleepLabel:"Dormir al menos 7 horas",
    dietDone:"¡Dieta del día registrada! +15 XP",
    completedBadge:"¡Completado!",
    quiz:"Quiz", quizDone:"Quiz ✓", earnXP:"Gana XP y 💎",
    roulette:"Ruleta", rouletteDone:"Ruleta ✓",
    spinFree:"Gira gratis", untilTomorrow:"Hasta mañana",
    streakShield:"🛡️ Escudo de Racha",
    shieldDesc:"Protege tu racha 1 día · {n} disponibles",
    streakLabel:"Racha", gemsLabel:"Gemas", progressLabel:"Progreso",
    // WeekPath
    weeklyProgress:"📅 Progreso semanal",
    daysUnit:"días", dayUnit:"día",
    chestUnlocked:"¡Cofre desbloqueado! Toca para abrirlo 🎉",
    chestOpenedWeek:"Cofre abierto esta semana ✅",
    chestDaysLeft:"{n} {d} más para el cofre semanal",
    // XP goal
    weeklyXPGoal:"⚡ Meta semanal de XP",
    weeklyXPDone:"🎉 ¡Meta semanal completada! Bonus: +20 XP",
    // Calculadora calórica
    calcTitle:"🔢 Calculadora Calórica",
    calcSubtitle:"Calorías diarias para llegar a tu objetivo",
    calcSex:"Sexo", calcMan:"♂ Hombre", calcWoman:"♀ Mujer",
    calcHeight:"Estatura (cm)", calcHeightPH:"Ej: 170",
    calcAge:"Rango de edad", calcActivity:"¿Cuántas veces entrenas a la semana?",
    calcBtn:"Calcular mis calorías 🔢",
    calcResultTitle:"Tu objetivo diario",
    calcKcal:"kcal / día", calcBMR:"Metabolismo basal (BMR)",
    calcTDEE:"Gasto total (TDEE)", calcAdj:"Ajuste por objetivo",
    calcDeficit:"déficit", calcSurplus:"superávit",
    calcNote:"📌 Consulta siempre a tu nutricionista antes de hacer cambios en tu dieta.",
    calcNoGoal:"⚠️ Añade un peso objetivo en tu perfil para ver el ajuste de calorías.",
    calcNoWeight:"⚠️ Registra tu peso actual primero.",
    calcSaved:"📊 Tu cálculo guardado",
    calcEditBtn:"✏️ Editar cálculo",
    calcResetBtn:"🔄 Recalcular",
    backToHome:"← Volver a inicio",
    calcAgeRanges:["18 – 25 años","26 – 35 años","36 – 45 años","46 – 55 años","56 – 65 años","Más de 65 años"],
    // Bubbles
    b_celebrating:"🎉 ¡Día perfecto, {n}! Misiones completadas",
    b_legend:"👑 ¡{s} días, {n}! Leyenda absoluta",
    b_excited:"🔥 ¡{s} días seguidos! ¡Imparable, {n}!",
    b_happy:"✅ ¡Dieta registrada! Sigue así, {n}",
    b_sleeping:"😴 Buen descanso, {n}. ¡Mañana a tope!",
    b_sad_late:"🥗 {n}, ¿me cuentas qué has comido hoy? Aún estamos a tiempo 💚",
    b_sad:"💚 Hola {n}! Hoy es el día para empezar",
    b_default:"¡Hola {n}! ¿Listo para marcar el día? 🌱",
    // Weight tab
    scaleResting:"La báscula está descansando",
    scaleRestingDesc:"Pesarse cada día genera ansiedad innecesaria.",
    scaleRestingBack:"Vuelve {d}",
    scaleRestingDesc2:"para ver tu evolución real sin distorsión diaria. La báscula se abre los miércoles y el fin de semana.",
    editWeightTitle:"Editar pesaje de hoy",
    howMuchToday:"¿Cuánto pesas hoy?",
    fastingHint:"💡 En ayunas, antes de desayunar",
    editNote:"✏️ Edición — no suma gemas ni XP",
    saveChanges:"💾 Guardar cambios",
    saveWeight:"✅ Guardar peso",
    seeChart:"← Ver gráfica",
    registerWeightToday:"⚖️ Registrar peso de hoy",
    weightBannerTitle:"¡Registra tu peso esta semana!",
    weightBannerCta:"Pulsa para ir al pesaje →",
    weekendWeighLabel:"✅ Pesaje del fin de semana",
    midweekWeighLabel:"✅ Pesaje del miércoles",
    firstWeighLine1:"Registra tu primer pesaje",
    firstWeighLine2:"para ver tu evolución",
    // Recipe tab
    recipeOfDay:"🍰 Receta del día",
    calories:"Calorías", protein:"Proteína", carbs:"Hidratos", fat:"Grasas",
    ingredients:"🛒 Ingredientes", preparation:"👨‍🍳 Preparación",
    buyBtn:"🛒 Comprar", buyListSub:"Marca lo que vayas metiendo en el carro",
    // Etiqueta "¿para cuántos son estas cantidades?" (Fase 0). Desde el 17-sep dice
    // QUÉ HACER con la lista (ver src/raciones.js): el ajuste va en la caja dorada.
    racionTuya:"Tu ración (1 persona): cocina y come estas cantidades tal cual",
    racionReparto:"Lista para {r} raciones: cocínala entera y reparte en {r} platos iguales; tú comes 1",
    racionBase:"Cantidades de la receta (1 ración)",
    racionBaseRinde:"Cantidades para {n} raciones · las kcal son de 1 ración",
    // ── Pareja / cocinar para los dos (Fase 1) ──
    parejaTitulo:"Cocinar para los dos",
    parejaIntro:"Vincula tu cuenta con la de tu pareja y podréis cocinar una vez, para dos, sin hacer cuentas.",
    parejaConsent:"Al vincularos, cada uno verá las recetas y las cantidades del plan del otro. Los dos tenéis que aceptar, y cualquiera de los dos puede deshacerlo cuando quiera.",
    parejaEstandar:"Si los dos tenéis el plan estándar, la semana sale igual para ambos: cuando uno la prepara, el otro la tiene también. Mismos platos, cada uno con su ración, y una sola lista de la compra.",
    parejaMismaSemana:"Misma semana que {n}: mismos platos, cada uno con su ración",
    parejaVerCompra:"Ver la compra de los dos",
    parejaTu:"tu pareja",
    parejaTuCodigo:"Tu código",
    parejaPedirCodigo:"Código de tu pareja",
    parejaInvitar:"Enviar invitación",
    parejaEnviada:"Invitación enviada a {n}. Falta que la acepte desde su cuenta.",
    parejaRecibida:"{n} quiere cocinar contigo",
    parejaAceptar:"Aceptar",
    parejaRechazar:"Rechazar",
    parejaVinculada:"Vinculado con {n}",
    parejaDesvincular:"Deshacer vínculo",
    parejaCancelar:"Cancelar invitación",
    parejaConfirmar:"Toca otra vez para confirmar ↺",
    parejaNoEncontrado:"No encuentro ese código. Revisa que esté bien escrito.",
    parejaEsTuyo:"Ese es tu propio código.",
    parejaSinCodigo:"Tu cuenta todavía no tiene código, así que tu pareja no puede invitarte a ti. Tú sí puedes invitarla con el suyo; si no lo tiene ninguno de los dos, escríbenos.",
    parejaYaTiene:"Una de las dos cuentas ya está vinculada. Deshaz el vínculo anterior primero.",
    cocinarDosToggle:"Cocinar para los dos",
    cocinarDosCantidades:"Cantidades para los dos (tu ración + la de {n})",
    cocinarDosCantidadesRinde:"Cantidades para los dos: {k} raciones tuyas y {k} de {n}",
    cocinarDosReparto:"Al repartir: {a} % para ti · {b} % para {n}",
    cocinarDosNota:"Se cocina para dos, come uno: las kcal y los macros de arriba siguen siendo TU ración.",
    cocinarDosNotaRinde:"Tu parte da para {k} raciones: repártela y come 1. Las kcal y los macros de arriba son de 1 ración.",
    cocinarDosAviso:"{ing}: no he podido sumarlo (las dos recetas lo miden distinto), te muestro las dos cantidades.",
    cocinarMasTitulo:"Cocinar de más",
    cocinarMasNormal:"Normal",
    cocinarMasNota:"Es la misma lista multiplicada, para batch cooking o para servir a alguien más. Tus kcal siguen siendo las de una ración.",
    cocinarMasPregunta:"¿Cuántas raciones quieres cocinar?",
    cocinarDosOpSolo:"Individual", cocinarDosOpPareja:"Para los dos",
    listaSoloMia:"Solo la mía",
    listaDeDos:"Para los dos",
    listaDeDosNota:"Esta lista suma tu programación y la de {n}. Lo que tachéis se sincroniza entre los dos, para que nadie compre lo que el otro ya ha comprado. Se actualiza al abrir la lista.",
    listReset:"🔄 Regenerar lista", listConfirm:"Toca otra vez para confirmar ↺",
    loadingRecipe:"Cargando receta...",
    recipeLoadError:"No se pudo cargar la receta.\nComprueba tu conexión.",
    retry:"Reintentar",
    recipeLocked:"🔒 Bloqueado", recipeNoGems:"💎 Sin gemas",
    recipeChange:"🔄 Cambiar · 10💎",
    availableTomorrow:"Disponible mañana",
    changesLeft:"{n} cambio{s} restante{s}",
    // Ranking
    rankingTitle:"Ranking",
    rankStreak:"Racha", rankXP:"XP", rankWeight:"Peso",
    rankStreakSub:"Días consecutivos", rankXPSub:"Experiencia total",
    rankWeightSub:"Progreso desde inicio · solo quien se pesó esta semana",
    rankFueraTit:"No sales en esta tabla",
    rankFueraDesc:"El ranking de peso solo cuenta a quien se ha pesado en los últimos {d} días. Registra tu peso y vuelves a entrar.",
    rankFueraCta:"⚖️ Registrar mi peso",
    rankNadieTit:"Nadie se ha pesado esta semana",
    rankNadieDesc:"Esta tabla se llena con los pesajes de los últimos {d} días. Sé el primero.",
    rankDays:"días", rankLoading:"Cargando…",
    rankEmpty:"Sin datos aún",
    rankEmptyDesc:"El ranking se llenará cuando más pacientes usen la app",
    rankUpdateBtn:"🔄 Actualizar",
    // Achievements
    achievementsLabel:"logros", xpTotalLabel:"XP total",
    gemsStatLabel:"💎 gemas",
    noAchievements:"Completa misiones para desbloquear logros",
    // Profile
    profileFullName:"Nombre completo", profileEmail:"Email",
    profileInitialWeight:"Peso inicial", profileGoalWeight:"Peso objetivo",
    profileHeight:"Estatura",
    closeBtn:"✕ Cerrar",
    // Height
    heightTitle:"¿Cuánto mides?",
    heightHint:"📏 Tu altura nos ayuda a calcular tu IMC y personalizar tu plan",
    // Update banner
    updateAvailable:"Nueva versión disponible",
    updateDesc:"Toca para actualizar la app ahora",
    updateBtn:"Actualizar",
    // Offline
    offlineBanner:"📵 Sin conexión — datos guardados localmente",
    // Toasts
    insufficientGems:"Gemas insuficientes",
    needGemsRecipe:"Necesitas 10 💎 para cambiar la receta",
    needGemsShield:"Necesitas 200 💎 para un Escudo",
    shieldActivated:"¡Escudo activado!",
    shieldProtected:"Tu racha está protegida por 1 día",
    // Error
    errorTitle:"Error en la app", retryBtn:"Reintentar",
    // Language
    langLabel:"Idioma",
    // Steps widget
    stepsLabel:"Dar 10.000 pasos",
    stepsXP:"+5 XP · {n} / 10.000 pasos",
    // Hydration
    hydrationLabel:"Beber 1.5 - 2 L de agua",
    hydrationXP:"+5 XP · {g}/{target} vasos",
    hydrationDone:"¡Completado!",
    hydrationHint:"Pulsa cada vaso al beberlo — meta: {target} vasos (≈ 2L)",
    // Tomorrow card
    tomorrowTitle:"¡Día completado, {n}!",
    tomorrowDesc:"Has completado todas las misiones.",
    tomorrowStreak:"Tu racha es de {s} 🔥 días.",
    tomorrowBack:"🕐 Vuelve mañana",
    // Weight chart
    chartTitle:"📈 Evolución de peso",
    chartReal:"Real", chartTrend:"Tendencia", chartGoalLabel:"Objetivo",
    chartTotalChange:"Cambio total · {n} pesajes",
    chartLost:"perdidos", chartGained:"ganados", chartNoChange:"sin cambios ⚖️",
    chartInitialWeight:"Peso inicial ({d})",
    chartGoalReached:"🎯 ¡Objetivo alcanzado!", chartGoalSection:"🎯 Objetivo",
    chartGoalTarget:"Meta: {n} kg",
    chartGoalUpdate:"¡Actualiza tu objetivo!",
    chartGoalRemaining:"Te faltan {n} kg", chartGoalExcess:"Te sobran {n} kg",
    chartTooltipTrend:"Tendencia:",
    // Rewards modal
    rewardsTitle:"Recompensas", rewardsByLevel:"Por nivel", rewardsClose:"✕ Cerrar",
    rewardsAll:"Todos", rewardsFreeMeal:"🍽️ Comida libre",
    rewardsReports:"📊 Informes", rewardsFrames:"🖼️ Marcos",
    rewardsFreeMealTag:"🍽️ Comida libre", rewardsChampion:"🏆 CAMPEÓN",
    rewardsShowingLevels:"Mostrando primeros 200 niveles · {n} niveles restantes para el máximo",
    // Challenges banner
    challengeBanner:"Racha en peligro · Pesaje semanal · Dieta diaria",
    // Register weight button
    registerWeightBtn:"⚖️ Registrar peso de hoy",
    // Recetario personal
    myRecipeBook:"📖 Mi recetario",
    recipeBookEmpty:"Aún no tienes recetas guardadas",
    recipeBookEmptyDesc:"Guarda la receta del día para construir tu colección personal.",
    saveRecipe:"💾 Guardar · 20 💎",
    recipeAlreadySaved:"✓ Guardada en tu recetario",
    recipeSavedToast:"¡Receta guardada! -20 💎",
    recipeDeleteFromBook:"Eliminar del recetario",
    recipeTabDaily:"Receta del día",
    recipeTabBook:"Mi recetario",
    // Landing page
    landingHeadline:"Tu dieta, convertida en juego",
    landingTagline:"Registra hábitos, sube de nivel y alcanza tu objetivo de peso.",
    landingF1:"Registra dieta, agua, pasos y sueño",
    landingF2:"Sube de nivel y gana recompensas",
    landingF3:"Compite en el ranking con otros",
    landingF4:"Sigue tu evolución de peso real",
    landingCTA:"Empezar gratis 🚀",
    landingLogin:"Ya tengo cuenta → Entrar",
    landingFree:"Gratis · Sin publicidad · Sin suscripción",
    // ── Actividad real (panel admin) ──
    admVistoHoy:"Visto hoy",
    admVistoDias:"Visto hace {d}d",
    admCaida:"En caída",
    admSinActivar:"Sin activar",
    admRiesgo:"Riesgo",
    admGratis:"Gratis",
    admWspCopiado:"Mensaje copiado",
    admWspCopiadoSub:"Pégalo en WhatsApp para {n}",
    admWspError:"No se pudo copiar el mensaje",
    admWspMsgCaida:"¡Hola {n}! 👋 Soy Alejandro, de GBH Nutrición. He visto que llevas unos días sin pasarte por la app y quería saber qué tal estás. ¿Cómo va todo con el plan? Si algo no te encaja o esta etapa te viene mal, dímelo y lo ajustamos — para eso estoy. ¡Un abrazo! 💪",
    admWspMsgSinActivar:"¡Hola {n}! 👋 Soy Alejandro, de GBH Nutrición. Quería asegurarme de que has podido entrar en la app y ver tu plan. Si tienes cualquier problema con el acceso o dudas para empezar, escríbeme y lo resolvemos en un minuto. ¡Un abrazo! 💪",
    // ── Calculadora de cafeína (src/Cafeina.jsx; fase 1, 25-sep-2026). «**x**» = negrita ──
    cafTitulo:"☕ Tu cafeína",
    cafSub:"Cuánta tomar, cuándo y cuánto te dura",
    cafAbrir:"Abrir la calculadora de cafeína",
    cafFuentesBtn:"¿De dónde sale?",
    cafCerrar:"Cerrar",
    cafFuentesTit:"De dónde sale",
    cafFuentesIntro:"Un modelo de un compartimento con absorción oral, el estándar para la cafeína, con parámetros de estudios en adultos sanos:",
    cafFu_blanchard1983:"se absorbe prácticamente entera por vía oral",
    cafFu_tantcheva1999:"cuánto tarda en eliminarse, y cuánto lo cambian el tabaco y los anticonceptivos (786 personas)",
    cafFu_kamimori2002:"la cápsula tarda más en subir que el chicle",
    cafFu_abernethy1985:"los anticonceptivos con estrógeno la frenan",
    cafFu_lieberman1987:"32 mg ya mejoran la vigilancia y el tiempo de reacción",
    cafFu_efsa2011:"≥ 75 mg por toma para la alerta; 3 mg/kg una hora antes para la resistencia",
    cafFu_guest2021:"3-6 mg/kg unos 60 min antes; desde ~2 mg/kg; el consumo habitual no cambia la dosis",
    cafFu_bell2002:"en quien la toma a diario el efecto es menor y dura menos: con 5 mg/kg, a las 3 h sí y a las 6 h ya no",
    cafFu_gardiner2023:"un café, ≥ 8,8 h antes de acostarse; ~217 mg, ≥ 13,2 h",
    cafFu_efsa2015:"200 mg por toma y 400 mg al día; 200 mg al día en embarazo y lactancia",
    cafAntes:"Antes de calcular",
    cafSaludOk:"Nada que impida calcular ✓",
    cafSaludMal:"Hay algo que impide calcular",
    cafEmbarazo:"Embarazo o lactancia",
    cafMenor:"Menor de 18 años",
    cafCorazon:"Corazón o tensión",
    cafCorazonX:"arritmias, palpitaciones, tensión alta",
    cafAnsiedad:"Ansiedad o crisis de pánico",
    cafHigado:"Enfermedad del hígado",
    cafReaccion:"Alguna vez te sentó mal",
    cafReaccionX:"taquicardia, temblor, angustia",
    cafNo:"No",
    cafSi:"Sí",
    cafMedTit:"Tu medicación",
    cafMedMal:"{que} no casa con la cafeína",
    cafMedOkLista:"revisada: nada que la frene ({lista})",
    cafMedVacia:"no consta medicación en tu plan",
    cafInt_fluvoxamina:"la fluvoxamina",
    cafInt_quinolona:"un antibiótico quinolona",
    cafInt_clozapina:"la clozapina",
    cafInt_litio:"el litio",
    cafInt_teofilina:"la teofilina",
    cafInt_disulfiram:"el disulfiram",
    cafInt_imao:"un IMAO",
    cafInt_estimulante:"un estimulante",
    cafInt_betabloqueante:"un betabloqueante",
    cafInt_tension:"la medicación para la tensión",
    cafInt_inhibidor_cyp1a2:"un fármaco que la frena",
    cafTu:"Tú",
    cafTuSub:"de tus datos",
    cafPeso:"Tu peso",
    cafPesoPesaje:"tu último pesaje, del {f}",
    cafPesoAlta:"el de tu alta (aún no hay pesajes)",
    cafPesoAjustado:" · se calcula con {p} kg (IMC {imc})",
    cafSinPeso:"Aún no tenemos tu peso: regístralo en Medidas y aquí saldrá tu dosis.",
    cafSinPesoCorto:"Falta tu peso",
    cafMeses:["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"],
    cafAntiComb:"Anticonceptivo hormonal",
    cafAntiCombX:"{item} · en tu medicación: la eliminas más despacio",
    cafAntiSolo:"Anticonceptivo sin estrógeno",
    cafAntiSoloX:"{item} · no cambia cómo eliminas la cafeína",
    cafAntiNo:"Anticonceptivos hormonales",
    cafAntiNoX:"no constan en tu medicación",
    cafTolAria:"Tu tolerancia a la cafeína",
    cafTolSensible:"🐣 Sensible",
    cafTolSensibleX:"Un café te activa mucho",
    cafTolNormal:"🙂 Normal",
    cafTolNormalX:"Notas el efecto al tomarlo",
    cafTolTolerante:"😫 Tolerante",
    cafTolToleranteX:"Apenas notas un café",
    cafFumo:"Fumo",
    cafFumoX:"el tabaco la elimina más deprisa",
    cafUnaVez:"Tu tolerancia, el tabaco y cómo la tomas se preguntan una vez y se guardan solo en este teléfono.",
    cafGuardadoTel:"Guardado solo en este teléfono. Tus respuestas de salud no se guardan.",
    cafParaQue:"¿Para qué?",
    cafConc:"Concentración",
    cafConcX:"estudio, trabajo, conducir",
    cafRend:"Rendimiento",
    cafRendX:"entreno o competición",
    cafComo:"Cómo",
    cafFormaCafe:"☕ Café",
    cafFormaCapsula:"💊 Cápsula",
    cafFormaChicle:"🍬 Chicle",
    cafFormaEnergetica:"🥤 Energética",
    cafComida:"Con comida",
    cafComidaX:"tarda más en subir",
    cafDesde:"La necesito desde las",
    cafDurante:"Durante",
    cafDormir:"Me acuesto a las",
    cafLlevo:"Hoy ya llevo",
    cafOtras0:"Nada",
    cafOtras1:"1 café",
    cafOtras2:"2 cafés",
    cafOtras3:"3 cafés",
    cafTuDosis:"Tu dosis",
    cafProbando:"Probando otra dosis",
    cafPauta:"Tu pauta: {n} tomas",
    cafParaRendir:"para rendir",
    cafParaConc:"para concentrarte",
    cafEnTotal:" en total",
    cafPorKilo:"{v} mg por kilo",
    cafCafeVaria:"(el café cambia mucho de una cafetera a otra)",
    cafRecomendada:" · la recomendada para ti son **{mg} mg**",
    cafEqCafeFiltro:"de café de filtro",
    cafEqEspresso:"de espresso",
    cafEqEnergetica:"de bebida energética (32 mg por 100 mL; mira la etiqueta)",
    cafEqCapsula200:["cápsula de 200 mg","cápsulas de 200 mg"],
    cafEqCapsula100:["cápsula de 100 mg","cápsulas de 100 mg"],
    cafEqChicle100:["chicle de 100 mg","chicles de 100 mg"],
    cafBloq:"🩺 Con {motivos}, tu dosis te la tiene que dar tu nutricionista o tu médico.",
    cafBloqEmb:"En embarazo y lactancia, la EFSA considera seguro no pasar de **200 mg al día** entre todas las fuentes: café, té, cola y chocolate.",
    cafBloqSano:"La calculadora es para adultos sanos. Con esto, la misma dosis puede sentarte muy distinto.",
    cafMot_embarazo:"embarazo o lactancia",
    cafMot_lactancia:"lactancia",
    cafMot_menor:"menor de 18 años",
    cafMot_corazon:"corazón o tensión",
    cafMot_ansiedad:"ansiedad o pánico",
    cafMot_higado:"enfermedad del hígado",
    cafMot_reaccion:"te sentó mal otras veces",
    cafMot_medicacion:"tu medicación ({items})",
    cafServidoTxt:"✋ Hoy ya llevas {mg} mg. Con otra toma pasarías de los **400 mg al día** que la EFSA considera seguros.",
    cafServidoX:"Mejor lo dejamos aquí por hoy.",
    cafCmpTol:"😫 Con la dosis de alguien de tolerancia normal ({mg} mg), {que}",
    cafCmpNada:"no llegarías a notarla.",
    cafCmpSolo:"te duraría solo {d}.",
    cafCmpTolX:"Por eso te toca más. Con la tuya te dura {d}.",
    cafCmpSens:"🐣 Con la dosis de alguien de tolerancia normal ({mg} mg), te duraría {d}{nerv}",
    cafCmpNervios:" y en el pico notarías nervios.",
    cafCmpSensX:"Por eso te basta menos. Con la tuya te dura {d}.",
    cafPorqueNervios:"✂️ En una sola toma de {mg} mg, el pico llegaría a {p} mg/L, en tu zona de nervios. Repartida no pasa de {q}.",
    cafPorqueTope:"✂️ En una sola toma, el tope de seguridad ({mg} mg) solo cubría el {pct} % de {obj}. Repartida lo cubre{fin}",
    cafEntero:" entero.",
    cafMejor:" mejor.",
    cafPorqueX:"Cada toma, cuando tu nivel iba a bajar de tu línea de efecto, y siempre al menos 1 h después de la anterior.",
    cafProbar:"¿Y si tomas otra cantidad? Mira cuánto te duraría.",
    cafMenos10:"10 mg menos",
    cafMas10:"10 mg más",
    cafVolver:"volver a la recomendada ({mg} mg)",
    cafMinAntes:"{n} min antes",
    cafAntesEmpezar:"antes de empezar",
    cafDuranteToma:"durante",
    cafTomala:"Tómala a las **{h}**",
    cafEfecto:"Te hace efecto de **{a} a {b}**",
    cafSinEfecto:"Con esta dosis no llegas a tu nivel de efecto",
    cafCubreTodo:"Cubre todo {obj} ({a}–{b})",
    cafCubrePct:"Cubre el {pct} % de {obj}",
    cafObjEntreno:"tu entreno",
    cafObjTiempo:"tu tiempo",
    cafGrafAria:"Tu nivel de cafeína en sangre a lo largo del día",
    cafScrubAria:"Mueve para ver tu nivel a cada hora",
    cafLineaRend:"rendimiento",           // la gráfica enseña siempre las dos líneas de efecto (26-sep): antes «nivel eficaz»
    cafLineaConc:"concentración",
    cafLineaNervios:"nervios",
    cafLectura:"A las {h} · **{c} mg/L**",
    cafZonaNada:"sin efecto",
    cafZonaEfecto:"efecto",
    cafZonaPleno:"efecto pleno",
    cafZonaNervios:"nervios, taquicardia",
    cafSuenoOk:"🌙 A las {h} tendrás {c} mg/L: no debería quitarte el sueño.",
    cafSuenoMal:"🌙 A las {h} aún tendrás {c} mg/L, y eso puede quitarte sueño.",
    cafSuenoUltima:"Tu última toma es a las **{h}**. Sin ella, a esa hora tendrías {c} mg/L",
    cafSuenoQuitala:": si el final del entreno no es clave, quítala.",
    cafSuenoAunAsi:". Aun así sería de más: si puedes, entrena antes.",
    cafSuenoLimite:"Para dormir bien con esta dosis, tómala antes de las **{h}**",
    cafSuenoLimite6:"Para que esta dosis no te quite el sueño tendrías que tomarla antes de las 6:00",
    cafSuenoMax:". A la hora que la tomas, no pases de **{mg} mg**.",
    cafSuenoSin:". A la hora que la tomas, mejor sin cafeína.",
    cafAvTope:"**Tope de seguridad:** harían falta {n} mg para cubrir todo {obj}. Te damos {mg} mg, el máximo de una toma para ti{extra}",
    cafAvTopeConc:" (200 mg o 3 mg/kg, EFSA).",
    cafAvSobreEfsa:"**Más de 200 mg:** es la dosis de las guías deportivas para tu peso, pero pasa de los 200 mg por toma que la EFSA evaluó sin riesgo. Pruébala antes en un entreno, nunca por primera vez el día de la competición.",
    cafAvNoLineal:"**Dosis alta:** por encima de 300 mg el hígado la elimina más despacio, así que te durará algo más de lo que dibuja la curva.",
    cafAvNervios:"**Para ti es mucha:** en el pico podrías notar nervios o el corazón acelerado.",
    cafAvTolerante:"**Tolerante:** te toca algo más que la guía para cubrir el entreno, y aun así te dura menos que a alguien que no la toma a diario (Bell y McLellan 2002). Tomarla a diario hace que la notes menos: resérvala para los entrenos clave.",
    cafAvSesionLarga:"**Sesión larga:** para lo que pase de hora y media, parte de la dosis puede tomarse durante el ejercicio (consenso del COI).",
    cafAvPesoAjustado:"**Calculada con tu peso ajustado:** con IMC por encima de 30, la cafeína no se reparte por todo el peso, y contarlo entero daría de más.",
    cafAvFumador:"**Fumas:** el tabaco acelera su eliminación y te dura menos. Si lo dejas, la misma dosis te durará bastante más.",
    cafAvAnti:"**Anticonceptivo con estrógeno:** la eliminas más despacio. Te dura más y es más fácil que te quite el sueño.",
    cafAvChicle:"**Chicle:** mastícalo unos 5-10 min. Sube antes que en cápsula, por eso se toma más cerca del momento.",
    cafPildBloq:"🩺 Sin dosis: te la pauta tu nutricionista",
    cafPildServido:"✋ Hoy ya vas servido",
    cafPildTomas:"{n} tomas · ",
    cafPildProbando:"probando · ",
    cafPildLa1:"la 1.ª a las ",
    cafPildA:"a las ",
    cafPildHasta:" · efecto hasta las {h}",
    cafPildVer:"ver ↓",
    cafLegal:"Orientativo, para adultos sanos. No sustituye el consejo de tu nutricionista o de tu médico.",
    // ── Calculadora de creatina (src/Creatina.jsx; fase 1, 5-oct-2026) ──
    creTitulo:"💪 Tu creatina",
    creSub:"Tu dosis, cuándo se llena tu músculo y cuánta tiras",
    creAbrir:"Abrir la calculadora de creatina",
    creFuentesBtn:"¿De dónde sale?",
    creCerrar:"Cerrar",
    creFuentesTit:"De dónde sale",
    creFuentesIntro:"La dosis sale de las guías de la ISSN. El día en que se llena tu músculo, de un metaanálisis de 10 estudios que miden la creatina del músculo, publicado en gbhnutricion.es.",
    creDosisCarga:"{g} g al día {d} días ({n} tomas de {x} g), luego {m} g al día",
    creDosisMant:"{m} g al día",
    creLlenoYa:"ya estás lleno",
    creLlenoNo:"no llega a lleno en 12 semanas",
    creLleno1Dia:"lleno en 1 día{mas}",
    creLlenoDias:"lleno en unos {n} días{mas}",
    creLlenoSem:"lleno en unas {n} semanas{mas}",
    creMas:" más",
    creFranjaDias:"los estudios van de {a} a {b} días",
    creFranjaSem:"los estudios van de {a} a {b} semanas",
    creFranjaDiasMas:"los estudios van de {a} días a más de 12 semanas",
    creFranjaSemMas:"los estudios van de {a} a más de 12 semanas",
    creDejar:"si la dejas, deja de notarse en {a}-{b} semanas",
    creBloqTit:"No te damos una dosis",
    creBloq:"Por {motivos}, la creatina se decide en consulta.",
    creBloqX:"Pide cita y lo vemos juntos.",
    creY:" y ",
    creMotRinon:"enfermedad del riñón",
    creMotEmbarazo:"embarazo o lactancia",
    creMotMenor:"tener menos de 18 años",
    creMotReaccion:"una mala reacción previa",
    creMotMedicacion:"tu medicación",
    creFaltaTit:"Nos falta un dato",
    creFaltaPeso:"Tu peso: regístralo en la pestaña Medidas.",
    creFaltaSexo:"Tu sexo: complétalo en tu perfil.",
    creFaltaAltura:"Tu altura: complétala en tu perfil, o registra tus pliegues.",
    creFaltaEdad:"Tu edad: escríbela aquí abajo.",
    creSaludTit:"Antes de nada",
    creSaludOk:"todo bien",
    creSaludMal:"revisar",
    creSi:"Sí",
    creNo:"No",
    creCribRinon:"¿Enfermedad del riñón o un solo riñón?",
    creCribEmbarazo:"¿Embarazo o lactancia?",
    creCribMenor:"¿Menos de 18 años?",
    creCribReaccion:"¿Te sentó mal la creatina alguna vez?",
    creMedTit:"Tu medicación",
    creMedOk:"Nada de tu plan carga el riñón",
    creMedVacia:"No hay medicación en tu plan",
    creMedMal:"{items}: carga el riñón, así que se decide en consulta",
    creTu:"Tú",
    creTuSub:"lo que ya sabe la app",
    crePeso:"Peso",
    crePesoPesaje:"de tu pesaje del {f}",
    crePesoAlta:"de tu alta",
    creGrasa:"% graso",
    creGrasaPliegues:"de tus pliegues",
    creGrasaEstimada:"estimado con tu IMC, tu edad y tu sexo",
    creDieta:"Dieta",
    creDietaTodo:"de todo",
    creDietaVeg:"vegetariana",
    creVegPreg:"¿Eres vegetariano o vegano?",
    creVegPregX:"Sin carne ni pescado, el músculo parte más bajo y sube más",
    creEdadPreg:"Tu edad",
    creEdadGuardar:"Guardar",
    creYaTomas:"Ya la tomas",
    creYaTomasG:"{g} g en tu plan",
    creYaTomasSinG:"en tu plan",
    creGuardadoTel:"Tus respuestas se guardan solo en este teléfono.",
    creComo:"¿Cómo empiezas?",
    creRapido:"Rápido",
    creRapidoX:"con carga",
    creSinPrisa:"Sin prisa",
    creSinPrisaX:"solo la dosis diaria",
    creYaLaTomo:"Ya la tomo",
    creYaLaTomoX:"sigue desde donde vas",
    creDescargaNo:"En Descarga no hay carga: solo la dosis diaria.",
    creCuanta:"Cuánta",
    creDesde:"Desde hace",
    creYa1sem:"1 semana",
    creYa2sem:"2 semanas",
    creYa1mes:"1 mes",
    creYa2mes:"2 meses o más",
    creDeposito:"Tu depósito",
    creEstimacion:"estimación",
    creCacitos:"{c} cacitos al día · mira la etiqueta",
    creCacito1:"1 cacito al día · mira la etiqueta",
    creGrafAria:"Tu depósito de creatina por semanas",
    creEjeLleno:"lleno",
    creEjeNivel:"tu nivel",
    creEjeSem:"sem.",
    creFranjaNota:"La franja sobre «lleno» es lo que cambia de un estudio a otro. A una persona le puede subir más o menos; a quien ya parte alto, apenas.",
    creProbar:"Prueba otra dosis",
    creMenos:"Quitar 1 g",
    creMas1:"Añadir 1 g",
    creLlega:"¿Llega a lleno?",
    creNoLlega:"no llega",
    creSeVa:"Se va sin usar",
    creSeVaX:"{g} g a la semana",
    creVolver:"Volver a {g} g",
    creTomarTit:"Cómo tomarla",
    creTomarHidratos:"Con una comida que lleve hidratos: se retiene más.",
    creTomarDiario:"Todos los días, también los de descanso.",
    creTomarHora:"La hora da igual: antes o después de entrenar.",
    creTomarAlto:"A quien ya parte alto apenas le sube: es normal.",
    creAvBascula:"La báscula puede subir 1-3 kg la primera semana de carga: es agua dentro del músculo, no grasa.",
    creAvAnalitica:"Si te haces una analítica, di que tomas creatina: sube la creatinina en sangre sin que el riñón vaya peor.",
    creAvDescarga:"Estás en Descarga: sin carga. Solo la dosis diaria, y cuenta con el agua antes del pesaje.",
    creLegal:"Orientativo, para adultos sanos. No sustituye el consejo de tu nutricionista o de tu médico.",
    creMeses:["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"],
    // ── Pestaña 💊 Suplementación (src/Suplementacion.jsx; 26-sep-2026). La tarjeta de ☕ usa cafSub y cafAbrir ──
    tabSupl:"Suplementos",                 // en la barra; el título de la pantalla (suplTitulo) dice «Suplementación»
    suplTitulo:"💊 Suplementación",
    suplIntro:"Cuánto tomar, calculado con tus datos.",
    suplCafeina:"Cafeína",
    suplCreatina:"Creatina",
    suplCreatinaSub:"Cuánta tomar según tu peso",
    suplProximamente:"(próximamente)",
    suplNoDisponible:"Creatina: próximamente, todavía no está disponible",
  },
  // en: en src/transEn.js, se carga solo en inglés (cargarIngles, MAESTRO-2026-1238)
};

// Hook de traducción — usar en cualquier componente funcional
function useLang(){
  const lang = React.useContext(LangCtx);
  return (key, vars={}) => {
    let str = (TRANS[lang]?.[key] ?? TRANS.es[key] ?? key);
    if(Array.isArray(str)) return str; // devuelve array directamente (ej: dayLabels, tiers)
    for(const [k,v] of Object.entries(vars)) str = str.split(`{${k}}`).join(String(v));
    return str;
  };
}

// Traduce el nombre de nivel en tiempo de render
function translateLvName(name, lang){
  if(lang==="es" || !name) return name;
  if(name==="Campeón GBH") return "GBH Champion";
  const es=["Novato","Aprendiz","Constante","Comprometido","Disciplinado","Atleta","Experto","Élite","Maestro","Leyenda"];
  const en=["Beginner","Apprentice","Consistent","Committed","Disciplined","Athlete","Expert","Elite","Master","Legend"];
  for(let i=0;i<es.length;i++) if(name.startsWith(es[i])) return name.replace(es[i],en[i]);
  return name;
}

// ─── Datos de contacto GBH — editar aquí ─────────────────────────────────────
export const GBH_WHATSAPP = "34697848500";
const GBH_CALENDLY = "https://calendly.com/gbh-nutricion/20min";

// ─── Sistema de sonido GBH — Web Audio API (sin archivos externos) ────────────
const AudioCtx = (() => {
  let ctx = null;
  return () => {
    if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if(ctx.state === "suspended") ctx.resume();
    return ctx;
  };
})();

export const SFX = {
  // Tono suave con envelope
  _tone(freq, type="sine", dur=0.18, vol=0.35, delay=0){
    try{
      const c=AudioCtx(), g=c.createGain(), o=c.createOscillator();
      o.type=type; o.frequency.setValueAtTime(freq,c.currentTime+delay);
      g.gain.setValueAtTime(0,c.currentTime+delay);
      g.gain.linearRampToValueAtTime(vol,c.currentTime+delay+0.01);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+delay+dur);
      o.connect(g); g.connect(c.destination);
      o.start(c.currentTime+delay); o.stop(c.currentTime+delay+dur+0.05);
    }catch{}
  },
  // Ruido filtrado (para efectos de agua, pasos)
  _noise(dur=0.12, freq=800, vol=0.15, delay=0){
    try{
      const c=AudioCtx(), buf=c.createBuffer(1,c.sampleRate*dur,c.sampleRate);
      const d=buf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      const src=c.createBufferSource(), flt=c.createBiquadFilter(), g=c.createGain();
      src.buffer=buf; flt.type="bandpass"; flt.frequency.value=freq; flt.Q.value=2;
      g.gain.setValueAtTime(vol,c.currentTime+delay);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+delay+dur);
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      src.start(c.currentTime+delay); src.stop(c.currentTime+delay+dur+0.05);
    }catch{}
  },

  // ── Sonidos específicos ───────────────────────────────────────────────────

  // Completar misión diaria (dieta) — acorde triunfal
  complete(){
    this._tone(523,  "sine", 0.15, 0.3,  0);
    this._tone(659,  "sine", 0.15, 0.3,  0.08);
    this._tone(784,  "sine", 0.22, 0.35, 0.16);
  },
  // Misión menor completada (sueño, pasos) — ding doble
  missionDone(){
    this._tone(880, "sine", 0.12, 0.25, 0);
    this._tone(1109,"sine", 0.14, 0.25, 0.1);
  },
  // Ganar XP/gemas — coin clásico
  coin(){
    this._tone(988, "sine",   0.08, 0.3,  0);
    this._tone(1319,"triangle",0.15, 0.28, 0.06);
  },
  // Level up — fanfare épica
  levelUp(){
    [[523,0],[659,0.1],[784,0.2],[1047,0.32]].forEach(([f,d])=>
      this._tone(f,"square",0.18,0.22,d));
    this._tone(1319,"sine",0.4,0.3,0.52);
  },
  // Logro desbloqueado — brillo mágico
  badge(){
    [1047,1319,1568,2093].forEach((f,i)=>this._tone(f,"sine",0.12,0.2,i*0.07));
  },
  // Quiz correcto — éxito
  quizOk(){
    this._tone(659,"sine",  0.1,  0.3, 0);
    this._tone(880,"sine",  0.16, 0.3, 0.09);
  },
  // Quiz incorrecto — error suave
  quizFail(){
    this._tone(330,"triangle",0.12,0.3, 0);
    this._tone(277,"triangle",0.18,0.25,0.1);
  },
  // Ruleta girando — tick repetido
  roulette(ticks=8){
    for(let i=0;i<ticks;i++)
      this._tone(400+Math.random()*200,"square",0.04,0.1,i*0.08);
  },
  // Premio ruleta — fanfare corta
  ruletteWin(){
    this._tone(784,"sine",0.12,0.3,0);
    this._tone(988,"sine",0.12,0.3,0.1);
    this._tone(1175,"sine",0.2,0.35,0.2);
  },
  // Cofre semanal — apertura épica
  chest(){
    this._noise(0.15, 600, 0.2, 0);
    this._tone(392,"sine",0.12,0.25,0.1);
    this._tone(523,"sine",0.12,0.25,0.22);
    this._tone(659,"sine",0.12,0.3, 0.34);
    this._tone(784,"sine",0.3, 0.4, 0.46);
  },
  // Vaso de agua — gota
  water(){
    this._tone(1400,"sine",0.06,0.2,0);
    this._tone(1800,"sine",0.08,0.15,0.04);
    this._tone(2200,"sine",0.05,0.1,0.08);
  },
  // Pasos — tap ligero
  step(){
    this._noise(0.07,1200,0.12,0);
    this._tone(200,"triangle",0.07,0.12,0.02);
  },
  // Error / sin gemas — buzz suave
  error(){
    this._tone(220,"sawtooth",0.08,0.25,0);
    this._tone(196,"sawtooth",0.12,0.2,0.07);
  },
  // Escudo activado — protección mágica
  shield(){
    this._tone(523,"sine",0.1,0.2,0);
    this._tone(784,"sine",0.1,0.2,0.12);
    this._tone(1047,"sine",0.2,0.3,0.24);
  },
  // Nueva receta — plato servido
  recipe(){
    this._tone(659,"sine",0.1,0.2,0);
    this._tone(784,"sine",0.15,0.25,0.1);
  },
  // Tab click — tap suave
  tap(){
    this._tone(600,"sine",0.06,0.12,0);
  },
  // Confetti / celebración — cascada
  confetti(){
    this._tone(880,"sine",0.12,0.18,0);
    this._tone(1047,"sine",0.10,0.15,0.08);
    this._tone(1319,"sine",0.14,0.20,0.16);
    this._tone(1568,"sine",0.10,0.18,0.26);
    this._noise(0.06,1600,0.15,0.10);
  },
  // Celebración de racha — fanfare ascendente con acorde final
  streakCelebration(){
    // Intro: tres notas rápidas ascendentes
    this._tone(523,"sine",  0.12, 0.15, 0);
    this._tone(659,"sine",  0.14, 0.15, 0.12);
    this._tone(784,"sine",  0.16, 0.18, 0.24);
    // Redoble de emoción
    this._noise(0.05, 800, 0.18, 0.38);
    // Acorde triunfal final
    this._tone(1047,"sine",  0.18, 0.35, 0.42);
    this._tone(1319,"triangle",0.14,0.3,  0.50);
    this._tone(1568,"sine",  0.20, 0.5,  0.58);
    // Brillo final
    this._tone(2093,"sine",  0.10, 0.4,  0.85);
  },
};

// ── Háptica (Tarea A del brief de "juice") ───────────────────────────────────
// navigator.vibrate no aparecía NI UNA VEZ en el fichero, y la mitad de la
// sensación táctil de referencia es vibración. Misma disciplina que SFX:
// respeta el MISMO mute persistido ("gbh:mute") y nunca rompe donde no existe
// (iOS Safari no soporta vibrate → feature-check + try/catch, cero errores en
// consola). REGLA INNEGOCIABLE: solo se llama desde gestos del usuario. Un
// pop-up automático que vibra sobresalta (base 45+ con fricción tecnológica
// alta): los avisos automáticos (escudo auto-consumido, espejo, paywall de
// victoria, racha en peligro, recordatorio de las 20:00) NO vibran.
const HAPTIC_PATRONES = {
  toma:        [10],                  // marcar una toma: pulso corto
  doble:       [0,25,60,25],          // misión completada / día completo
  celebracion: [0,30,60,30,60,90],    // overlay de racha (una sola vez, en toggleM)
  error:       [0,45,70,45],          // gemas insuficientes / acción inválida
};
const haptic = (patron)=>{
  try{
    if(lsGet("gbh:mute",false)) return;                    // mismo flag que el sonido
    if(typeof navigator==="undefined"||typeof navigator.vibrate!=="function") return;
    navigator.vibrate(HAPTIC_PATRONES[patron]||patron||10);
  }catch{}
};
// Sonidos que SIEMPRE llevan su háptica de serie (todos suenan únicamente en
// gestos directos: chips de estado, flechas de pasos, botones con gemas
// insuficientes). El resto se engancha explícito en su sitio, porque el mismo
// sonido significa cosas distintas (missionDone al marcar una toma en Inicio
// vs al completar una misión) y porque hay sonidos automáticos que no deben
// vibrar (el escudo que se consume solo al abrir la app).
const HAPTIC_DE_SFX = { step:"toma", error:"error" };

// prefers-reduced-motion: las animaciones nuevas degradan a cambio de estado
// simple sin perder información (el color/emoji del botón ya la lleva).
// Se consulta en vivo, no se cachea: el usuario puede cambiarlo con la app abierta.
// Las celebraciones y pops SON producto (retención): no se apagan por el ajuste
// del SISTEMA, porque MIUI/ahorro de batería activan prefers-reduced-motion por
// su cuenta y en el móvil desaparecían los pops de registro y los popIn. Solo se
// reducen si el propio usuario lo pide DENTRO de la app (clave gbh:reducemotion;
// pendiente exponer el toggle en ajustes).
export const REDUCED_MOTION = ()=>{ try{ return lsGet("gbh:reducemotion", false)===true; }catch{ return false; } };

// Capa de movimiento (brief 7-ago-2026): entradas, barras que crecen y
// contadores. ESTA capa sí obedece al ajuste del SISTEMA, porque no lleva
// información que se pierda al apagarla (el número y la barra se ven igual,
// solo que sin recorrido). Las celebraciones siguen rigiéndose por REDUCED_MOTION.
const MOVIMIENTO_REDUCIDO = ()=>{
  if(REDUCED_MOTION()) return true;
  try{ return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch{ return false; }
};

// Retardo escalonado de una lista, con TOPE de 8 elementos: a partir del octavo
// todos entran a la vez, porque una lista de 20 filas escalonada es una lista
// lenta. A 60 ms el último de una lista de 10 (el ranking) acababa a 680 ms del
// inicio y se notaba. A 30 ms acaba a 470 ms: la cascada se sigue leyendo y ya
// no tiene cola. Constante única: es la palanca de TODO el escalonado de la app.
const ESCALON_S = 0.03;
export const escalon = (i)=>`${Math.min(i,7)*ESCALON_S}s`;

// Monta a 0 y salta al valor real en el siguiente frame: la barra CRECE en vez
// de aparecer llena. Devuelve false en el primer render y true después.
function useCrecer(){
  const [listo,setListo]=React.useState(false);
  React.useEffect(()=>{
    if(MOVIMIENTO_REDUCIDO()){ setListo(true); return; }
    const id=requestAnimationFrame(()=>requestAnimationFrame(()=>setListo(true)));
    return ()=>cancelAnimationFrame(id);
  },[]);
  return listo;
}

// Barra de progreso que crece desde 0 al montarse.
function BarraProgreso({pct, color, alto=8, fondo="rgba(255,255,255,0.06)", radio=5, style={}}){
  const listo=useCrecer();
  const p=Math.max(0,Math.min(100,pct||0));
  return(
    <div style={{height:alto,borderRadius:radio,background:fondo,overflow:"hidden",...style}}>
      <div className="bar-grow" style={{height:"100%",width:`${listo?p:0}%`,borderRadius:radio,background:color}}/>
    </div>
  );
}

// Número que sube contando cuando CAMBIA por una acción del paciente. En el
// primer render pinta el valor tal cual: un contador animado en un dato que no
// ha tocado distrae en vez de premiar.
function Contador({value, duracion=500}){
  const destino=Number(value)||0;
  const [n,setN]=React.useState(destino);
  const prevRef=React.useRef(destino);
  React.useEffect(()=>{
    const desde=prevRef.current; prevRef.current=destino;
    if(desde===destino) return;
    if(MOVIMIENTO_REDUCIDO()){ setN(destino); return; }
    const t0=performance.now();
    let raf=0;
    const paso=(t)=>{
      const k=Math.min(1,(t-t0)/duracion);
      const e=1-Math.pow(1-k,3);                       // ease-out
      setN(Math.round(desde+(destino-desde)*e));
      if(k<1) raf=requestAnimationFrame(paso);
    };
    raf=requestAnimationFrame(paso);
    return ()=>cancelAnimationFrame(raf);
  },[destino,duracion]);
  return <>{n}</>;
}

// Hook para usar sonido con mute toggle persistido
function useSFX(){
  const muted = lsGet("gbh:mute",false);
  return (name,...args)=>{
    if(muted) return;
    SFX[name]?.(...args);
    if(HAPTIC_DE_SFX[name]) haptic(HAPTIC_DE_SFX[name]);
  };
}
const GBH_EMAIL    = "gbh.nutricion@gmail.com";
const GBH_NOMBRE   = "GBH Nutrición";
const GBH_PRIVACY_URL = "https://app.gbhnutricion.es/legal/";
// ─────────────────────────────────────────────────────────────────────────────

// ─── Supabase ────────────────────────────────────────────────────────────────
const SB  = "https://kszytoufvqogcitzbzqs.supabase.co";
const KEY = "sb_publishable_pwP1RUUIoI84hzQWk9IYqg_Pe1yrCc5";

// ─── Stripe (suscripción Estándar): precio y enlace de pago viven en precioEstandar.js ───
const STRIPE_API          = "https://gbh-stripe-production.up.railway.app";

// ─── Capacitor: detección de app nativa (iOS/Android) ────────────────────────
// En el contenedor Capacitor (carga remota), el runtime nativo inyecta
// window.Capacitor en la página. En web normal, ES_NATIVO es false y nada cambia.
// ES_IOS_NATIVO gobierna el ocultado de TODO el checkout/tarifas dentro de la
// app de iOS (directriz 3.1.1 de Apple: sin CTAs ni enlaces de compra externa).
const CAPN = (typeof window !== "undefined" && window.Capacitor) || null;
export const ES_NATIVO = !!(CAPN && CAPN.isNativePlatform && CAPN.isNativePlatform());
export const ES_IOS_NATIVO = ES_NATIVO && CAPN.getPlatform && CAPN.getPlatform() === "ios";
// Android también es de «solo consumo» (PEND-2026-316, orden de Alejandro del 30-sep:
// «si a la recomendacion»; MAESTRO-2026-717): la política de Pagos de Google Play no deja
// vender el Estándar con Stripe desde la app. Donde iOS no enseña nada, Android dice SIN
// enlace dónde se contrata, que Google sí permite. En iOS y en la web no cambia nada.
export const ES_ANDROID_NATIVO = ES_NATIVO && !ES_IOS_NATIVO;
// iOS: «solo gratis + Premium 1:1» (7-nov-2026; Apple 3.1.1 del 4-nov; PEND-2026-319, por orden de
// Alejandro: «la primera, si los pacientes premium pueden seguir recibiendo sus semanas y todas las
// funcionalidades como hasta ahora»). En la app de iOS el Estándar no existe: quien lo tiene, por Stripe o
// por la semana de prueba, ve la app gratuita, y en iOS el alta no trae prueba. El Premium, el servicio 1:1
// con la dietista que se acuerda fuera de la app (3.1.3(d)), sigue entero. Es solo VISTA: nada de esto se
// escribe en la base, así que la web y Android no cambian, y quien paga por la web lo sigue teniendo allí.
// 11-nov-2026 (Apple 3.1.1 del 11-nov; PEND-2026-319, por orden de Alejandro: «Compra de Apple del Estándar»): el Estándar
// vuelve a iOS y se vende DENTRO con la compra de Apple (src/CompraApple.jsx). Con eso, quien lo pagó por la web también
// lo usa en el iPhone (3.1.3(b)) y vistaTienda queda neutra. La semana de prueba y los referidos siguen fuera de iOS.
const vistaTienda = (p) => p;
export const txtWebAndroid = (lang, que) => que === "gestionar"
  ? (lang === "en" ? "Your subscription is managed on the web: app.gbhnutricion.es" : "Tu suscripción se gestiona en la web: app.gbhnutricion.es")
  : (lang === "en" ? "The Standard plan is available on the web: app.gbhnutricion.es" : "El plan Estándar se contrata en la web: app.gbhnutricion.es");

// Abre el checkout de Stripe con el paciente enganchado (client_reference_id):
// el webhook usa ese id para poner plan=standard al completarse el pago.
// En las apps nativas NUNCA se abre: iOS (App Store 3.1.1) y, desde el 30-sep, Android
// (Pagos de Google Play, PEND-2026-316). Los botones que lo llaman están además ocultos.
export const abrirCheckoutStripe = (perfil, anual=false) => {
  if(!perfil?.id || ES_NATIVO) return;
  // Con un plan pagado en vigor no se abre otra compra: puede venir de la App Store y se cobraría dos veces.
  if(yaPaga(perfil)){
    alert(lsGet("gbh:lang","es")==="en"
      ? "You already have an active subscription. If you pay through the App Store, manage it on your iPhone: Settings → your name → Subscriptions."
      : "Ya tienes una suscripción activa. Si pagas por la App Store, se gestiona en tu iPhone: Ajustes → tu nombre → Suscripciones.");
    return;
  }
  const pr = precioEstandar(perfil);
  window.open(`${anual&&pr.anual ? pr.anual.enlace : pr.enlace}?client_reference_id=${perfil.id}`, "_blank", "noopener");
};
// «o 79,99 € al año», bajo el botón mensual. No pinta nada a quien tiene el precio de 7 €.
export const EnlaceAnual = ({perfil, lang}) => {
  const an = !ES_NATIVO && precioEstandar(perfil).anual;
  if(!an) return null;
  return(
    <button onClick={()=>abrirCheckoutStripe(perfil,true)} style={{background:"none",border:"none",color:T.t2,
      fontWeight:800,fontSize:12.5,cursor:"pointer",textDecoration:"underline",padding:"4px 6px 10px",
      width:"100%",textAlign:"center",fontFamily:"'Nunito',sans-serif"}}>
      {lang==="en"?`or ${an.en} a year`:`o ${an.es} al año`}
    </button>
  );
};

// Portal de clientes de Stripe (cancelar suscripción / cambiar método de pago).
// Pide la URL de sesión al servicio de Railway y navega a ella.
const abrirPortalStripe = async (profileId) => {
  // Segunda red de la PEND-2026-317 (MAESTRO-2026-690): fuera de EE. UU., Apple no deja
  // enlazar desde la app a un portal de pago externo (3.1.1(a) y 3.1.3). En las apps de
  // tienda el botón «Gestionar» ya no se pinta; si algo llegara a llamar aquí, no abre nada.
  if(ES_NATIVO) return false;
  try{
    // El servidor abre el portal SOLO del perfil de esta sesión (PEND-2026-321):
    // la cabecera X-GBH-Sesion es la identidad; el profile_id del cuerpo lo ignora.
    const _s = getSesion();
    const r = await fetch(`${STRIPE_API}/stripe/portal`, {
      method:"POST",
      headers:{ "Content-Type":"application/json", ...(_s?.token ? { "X-GBH-Sesion": _s.token } : {}) },
      body: JSON.stringify({ profile_id: profileId }),
    });
    const d = await r.json().catch(()=>null);
    if(r.ok && d?.url){ window.location.href = d.url; return true; }
  }catch(e){ /* sin conexión o servicio caído */ }
  return false;
};

// ─── Supabase Auth helpers (email + password) ─────────────────────────────────
const sbAuth = {
  signUp: async (email, password) => {
    const r = await fetch(`${SB}/auth/v1/signup`, {
      method: "POST",
      headers: { "apikey": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json();
    if (!r.ok) return { error: d.error_description || d.msg || d.message || "Error en registro" };
    // d.user = el usuario creado, d.session = sesión (null si confirm email está ON)
    return { user: d.user, session: d.session };
  },

  signIn: async (email, password) => {
    const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "apikey": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json();
    if (!r.ok) return { error: d.error_description || d.msg || d.message || "Contraseña incorrecta" };
    // El endpoint /token devuelve access_token, refresh_token, user directamente en d
    // (no en d.session ni d.data)
    const user = d.user || null;
    const access_token = d.access_token || null;
    if(!user || !access_token) return { error: "Respuesta inesperada de Supabase: " + JSON.stringify(d).substring(0,100) };
    return { user, session: d, access_token };
  },

  resetPassword: async (email) => {
    const r = await fetch(`${SB}/auth/v1/recover`, {
      method: "POST",
      headers: { "apikey": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return r.ok;
  },

  saveSession: (session) => {
    try {
      if(session?.access_token)
        localStorage.setItem(`sb-kszytoufvqogcitzbzqs-auth-token`, JSON.stringify(session));
    } catch {}
  },

  clearSession: () => {
    try { localStorage.removeItem(`sb-kszytoufvqogcitzbzqs-auth-token`); } catch {}
  },
};

// ─── Sesión: validez y refresco automático del token ─────────────────────────
// El access_token de Supabase caduca (~1 h). Si se usa caducado, TODAS las
// peticiones devuelven 401 y la app se queda "muda" (sin plan, sin ranking,
// sin sincronizar peso). Estos helpers comprueban la caducidad y renuevan la
// sesión con el refresh_token sin molestar al usuario.
const getStoredSession = () => {
  try {
    const k = Object.keys(localStorage).find(x => x.includes("auth-token") || x.includes("supabase.auth.token"));
    if(!k) return null;
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch { return null; }
};
const sesionValida = (s) => {
  const tk = s?.access_token || s?.currentSession?.access_token;
  if(!tk) return false;
  let exp = s?.expires_at || s?.currentSession?.expires_at; // epoch en segundos
  if(!exp){
    try { exp = JSON.parse(atob(tk.split(".")[1])).exp; } catch { return true; }
  }
  return (exp * 1000 - Date.now()) > 60000; // margen de 1 min
};
let __refreshPromise = null;
const refreshSession = () => {
  if(__refreshPromise) return __refreshPromise;
  __refreshPromise = (async () => {
    try {
      const s = getStoredSession();
      const rt = s?.refresh_token || s?.currentSession?.refresh_token;
      if(!rt) return null;
      const r = await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { "apikey": KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: rt }),
      });
      const d = await r.json().catch(() => null);
      if(r.ok && d?.access_token){ sbAuth.saveSession(d); return d; }
      // refresh_token inválido/caducado: limpiar para que sbReq use la anon key
      if(r.status === 400 || r.status === 401) sbAuth.clearSession();
      return null;
    } catch { return null; }
    finally { setTimeout(() => { __refreshPromise = null; }, 0); }
  })();
  return __refreshPromise;
};

// ─── Raciones: escalado de recetas en cliente ─────────────────────────────────
// El generador ya entrega cada receta escalada (kcal, macros e ingredientes son
// los de LA RACIÓN del paciente). Estos helpers replican ese escalado para la
// función "Cambiar receta", que coge recetas base del recetario.
//
// ⚠️ GEMELO de _escalar_ingredientes() en gbh_automatizacion.py: si tocas uno,
//    toca el otro. Si divergen, la receta y la lista de la compra dejan de
//    decir lo mismo y nadie lo detecta hasta que lo sufre un paciente.
//    Tests: tests/escalado.test.mjs (leen las funciones de ESTE fichero).
const RACION_FRACCIONES = [[0.25,"¼"],[0.33,"⅓"],[0.5,"½"],[0.67,"⅔"],[0.75,"¾"]];
// Redondeo a la MITAD PAR, el mismo que round() de Python. No es un capricho:
// el generador usa round() (mitad par) y JS usa Math.round (mitad arriba), así
// que 45×0,5=22,5 daba "20 g" en el PDF y "25 g" en la app PARA EL MISMO
// ingrediente. 1.468 de 6.815 salidas del recetario se contradecían.
// Se alinea la app AL GENERADOR, no al revés: así ni los planes ya guardados en
// weekly_plans ni los PDF ya enviados cambian un solo número.
// La granularidad de 5 g NO se toca (§7) por ENCIMA de 7,5 g/ml: solo se decide
// igual el empate. Por DEBAJO, un decimal (PEND-2026-328, 3-oct-2026, por orden de
// Alejandro): «¼ cucharadita de sal (1,5 g)» salía «(5 g)» y 1 g de aceite «5 g»
// (174 recetas, 425 casos). Igual que `_fmt_cantidad` del generador.
const racionRedondeo = (x) => {
  const f=Math.floor(x), d=x-f;
  if(Math.abs(d-0.5)>1e-9) return Math.round(x);
  return (f%2===0)? f : f+1;
};
const racionFmtCantidad = (v, esPeso) => {
  if(esPeso){
    if(v < 7.5) return String(Math.max(0.1, racionRedondeo(v*10)/10));
    return String(Math.max(5, racionRedondeo(v/5)*5));
  }
  v = racionRedondeo(v*4)/4; // unidades sueltas: a cuartos (2.1 → 2, 1.3 → 1 ¼)
  const ent = Math.floor(v); const resto = v - ent;
  for(const [f,s] of RACION_FRACCIONES){ if(Math.abs(resto-f)<=0.06) return ent? `${ent} ${s}` : s; }
  if(resto<=0.06) return String(v>=0.5?Math.max(ent,1):"¼");
  if(resto>=0.94) return String(ent+1);
  return String(Math.round(v*10)/10);
};
// ── Números que NO son cantidades: nunca deben escalarse ─────────────────────
// Medido sobre las 1.363 listas de ingredientes del recetario (CSV + volcado
// SQL): 18 porcentajes ("70% cacao", "35% de grasa", "0% MG"), 17 graduaciones
// ("vino blanco 11º") y tiempos ("cocido 7 minutos"). Sin estas guardas, con
// factor 2 el paciente leía "140% cacao", "22º" y "14 minutos", y "0% MG" se
// convertía en "¼ % MG".
// Detrás del número: %, grados, tiempos.
const RACION_NO_CANT_DETRAS = /^\s*(?:%|[º°]|(?:grados?|min(?:uto)?s?|h|horas?|seg(?:undo)?s?|d[ií]as?)\b)/i;
// Delante del número: "nº 3", "calibre 20", "talla 2", "omega 3". El \b inicial
// es imprescindible: sin él, "aceite de lino 20 g" casaría por el "no" de
// "lino" y dejaría de escalar una cantidad real.
const RACION_NO_CANT_DELANTE = /\b(?:n[ºo°]\.?|n\.[ºo°]?|núm(?:ero)?\.?|nro\.?|calibre|talla|tamaños?|omega|vitamina\s*[a-z]?)\s*$/i;
// Dígito pegado a letra: "B12", "omega-3", "D3" no son cantidades.
const RACION_NUM_PEGADO = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]-?$/;
// Tamaño comercial del envase: "(bote del Mercadona de 210 g)" es el formato
// del producto, no la cantidad de la receta. Guarda que el generador ya tenía
// y que a esta copia le faltaba.
const RACION_RE_ENVASE = /\([^)]*\b(?:bote|lata|tarro|brick|paquete|bolsa|frasco|envase|sobre|malla|docena)\b[^)]*\)/gi;

// Recorre las cantidades ESCALABLES de un texto y las transforma. Es LA
// definición de "esto es una cantidad" de la app: la usan el escalado por
// ración y la suma de dos raciones. Una sola definición, un solo sitio que
// arreglar cuando aparezca el siguiente "70%".
const racionMapCantidades = (t, fn) =>
  String(t).replace(/(\d+(?:[.,]\d+)?)(\s*)(kg|gr|ml|g|l)?\b/g,(m,num,sep,un,off,str)=>{
    const antes = str.slice(0,off), despues = str.slice(off+m.length);
    if(RACION_NUM_PEGADO.test(antes))       return m;
    if(RACION_NO_CANT_DELANTE.test(antes))  return m;
    if(RACION_NO_CANT_DETRAS.test(despues)) return m;
    const valor = parseFloat(num.replace(",","."));
    // \b de JS no conoce las tildes: en "1 lámina" toma la "l" por LITROS y
    // devolvía "0.5 lámina" en vez de "½ lámina". Python sí es unicode-aware,
    // así que el generador acertaba y la app no. Si detrás de la "unidad" viene
    // una vocal acentuada, no era una unidad: se le devuelve la letra al texto.
    if(un && /^[ÁÉÍÓÚÜÑáéíóúüñ]/.test(despues))
      return fn({valor, sep, un:"", original:m.slice(0, m.length-un.length)}) + un;
    return fn({valor, sep, un:un||"", original:m});
  });
// Reescribe una cantidad con el redondeo de siempre (múltiplos de 5 g, cuartos
// en unidades sueltas). NO tocar: los pacientes están acostumbrados.
const racionEscribirCantidad = (v, sep, un) => {
  if(un==="kg"||un==="l") return (racionRedondeo(v*100)/100)+sep+un;   // mismo empate que "%.2f" de Python
  const esPeso = un==="g"||un==="gr"||un==="ml";
  let cant = racionFmtCantidad(v, esPeso);
  if(!un && !sep && !/\d$/.test(cant)) sep=" ";
  return cant + sep + (un||"");
};
// Fracciones unicode y quebrados → decimal, para poder operar con los números.
const racionNormalizarNumeros = (t) => {
  const _FR={"½":0.5,"¼":0.25,"¾":0.75,"⅓":1/3,"⅔":2/3,"⅛":0.125};
  return String(t)
    .replace(/(\d+)?(\s*)([½¼¾⅓⅔⅛])/g,(m,e,sp,f)=>(e?"":sp)+String(Math.round(((e?+e:0)+_FR[f])*1000)/1000))
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g,(m,a,b)=>String(Math.round(a/b*100)/100));
};
export const escalarIngredientesJS = (texto, factor) => {
  if(!texto || Math.abs(factor-1)<0.02) return texto;
  const NO_ESCALAR = ["pizca","al gusto","opcional","para decorar"];
  // Split por comas RESPETANDO paréntesis: "(132,5 g)" es un decimal español,
  // no dos ingredientes. Con el split plano salía "(264,10 g)".
  return String(texto).split(/[,;](?![^(]*\))/).map(tr=>{
    const trNorm = tr.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    if(NO_ESCALAR.some(k=>trNorm.includes(k))) return tr;
    let t = tr;
    // 1) proteger tamaños de envase con un marcador SIN dígitos
    const envases = [];
    t = t.replace(RACION_RE_ENVASE, m=>{ envases.push(m); return "\u0000"+String.fromCharCode(64+envases.length)+"\u0000"; });
    // 2) entero+fracción unicode → decimal correcto ("1½"→1.5, no "10.5"): captura
    // el entero pegado a la fracción. El replace ingenuo inflaba las cantidades.
    // Se conserva el separador cuando NO hay entero delante ("g ½"→"g 0.5").
    t = racionNormalizarNumeros(t);
    // 3) escalar solo lo que de verdad es una cantidad
    t = racionMapCantidades(t, ({valor,sep,un}) => racionEscribirCantidad(valor*factor, sep, un));
    // 4) restaurar los envases con su texto original intacto
    t = t.replace(/\u0000([A-Z])\u0000/g,(m,c)=>envases[c.charCodeAt(0)-65]);
    return t;
  }).join(",");
};
export const racionTextoJS = (factor, lang) => {
  const es = [[0.5,"media ración"],[0.67,"2/3 de la receta"],[0.75,"3/4 de la receta"],
              [1.25,"ración y cuarto"],[1.5,"ración y media"],[1.75,"casi ración doble"],[2,"ración doble"]];
  const en = [[0.5,"half portion"],[0.67,"2/3 of the recipe"],[0.75,"3/4 of the recipe"],
              [1.25,"1¼ portion"],[1.5,"1½ portion"],[1.75,"almost double portion"],[2,"double portion"]];
  for(const [v,txt] of (lang==="en"?en:es)){ if(Math.abs(factor-v)<=0.06) return txt; }
  return (lang==="en"?"x":"x")+factor.toFixed(2).replace(".",",")+(lang==="en"?" of the recipe":" de la receta");
};

// Etiqueta de "¿para cuántos son estas cantidades?". El paciente NO sabe que lo
// que ve ya está escalado a su ración: por eso "¿esto es para un día?" es una de
// las preguntas más repetidas en los chats. La respuesta va pegada a la lista de
// ingredientes, no en un FAQ.
//   base=true  → recetario (cantidades de la receta tal cual, sin personalizar)
//   base=false → plan del paciente (cantidades ya escaladas a SU ración); x es el
//                «¿Cuántas raciones quieres cocinar?» (1|2|3)
// El ajuste del generador (x0,90…) NO va aquí desde el 17-sep: pegado a la lista se
// leía como una resta pendiente. Va en la caja dorada (textosCajaRacion).
export const racionEtiqueta = (t, {raciones=1, x=1, base=false}={}) => {
  const n = parseInt(raciones,10)||1;
  if(base)  return n>1 ? t("racionBaseRinde",{n}) : t("racionBase");
  const r = racionesDeLaLista(n, x);
  return r>1 ? t("racionReparto",{r}) : t("racionTuya");   // p.ej. bizcocho: rinde 4, comes 1
};

// ─── Mascot image path (upload avatar.jpg to /public in GitHub) ───────────────

// ─── Design tokens ───────────────────────────────────────────────────────────
export const T = {
  // ── Paleta de MARCA GBH (verde oscuro #122B1D · dorado #C9A227 · crema
  //    #F5F0E8). Sustituye por completo a la paleta Duolingo anterior. ──
  // Backgrounds
  bg:     "#0B1A11",
  bgCard: "#122B1D",
  bgWood: "#1C1208",
  // Greens — gama de marca (skill gbh-diseno: 1a6b3c / 2d9b5a / 4dc97a)
  g1: "#2D9B5A", g2: "#4DC97A", g3: "#1A6B3C",
  // Gold — dorado de marca
  au1: "#C9A227", au2: "#E0B94B", au3: "#8F741C",
  // CTA principal de marca (dorado sobre verde oscuro)
  cta1: "#C9A227",
  // Neutrals — crema de marca
  wh: "#FFFFFF", cr: "#F5F0E8",
  t1: "#FFFFFF", t2: "rgba(255,255,255,0.6)", t3: "rgba(255,255,255,0.3)",
  // Accents
  red: "#FF4B4B", blue: "#1CB0F6", pur: "#CE82FF", xp: "#30D5C8",
  // Borders
  bG: "rgba(45,155,90,0.3)", bA: "rgba(201,162,39,0.25)", bW: "rgba(139,100,60,0.5)",
  // ── FASE 1 de normalización (BRIEF_paleta_marca): tokens SEMÁNTICOS nuevos.
  //    Valores idénticos a los literales que sustituyen — cero cambio visual.
  compra: "#FF8C3C",   // naranja de la lista de la compra
  platos: "#64B5F6",   // azul de platos/macros del día
  moneda: "#FFD700",   // dorado BRILLANTE de moneda y premio (gemas, marcos, medallas).
                       // ⚠️ NO es au1 (dorado de ACCIÓN): en la fase 2 divergen a propósito
                       //    para que la moneda no se confunda con el CTA (§2.1 del brief).
  llama1: "#FFE066", llama2: "#FF8C00", llama3: "#FF3300", llama4: "#FF4500",
  llamaGlow: "#FF6600",  // el fuego de la racha: NO es color de marca (la llama es
                         // fuego), pero con token para poder ajustarlo luego (§F1.4)
};
// alpha(): hex del tema + opacidad → "rgba(r,g,b,a)". Todos los rgba de colores
// de tema pasan por aquí para que en la fase 2 cambiar T recoloree TAMBIÉN las
// transparencias (sombras, bordes, fondos suaves). Sin dependencias.
export const alpha=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;};

// ─── Levels ──────────────────────────────────────────────────────────────────
// ─── Sistema de 500 niveles ──────────────────────────────────────────────────
const TIER_NAMES = [
  "Novato","Aprendiz","Constante","Comprometido","Disciplinado",
  "Atleta","Experto","Élite","Maestro","Leyenda"
];
// XP por tramo: niveles 1-100→30xp, 101-200→60xp, 201-300→90xp, 301-400→120xp, 401-500→150xp
function _xpForLevel(l){ return l<=100?30:l<=200?60:l<=300?90:l<=400?120:150; }
const LEVELS=(()=>{
  const arr=[]; let total=0;
  for(let i=1;i<=500;i++){
    const tier=Math.floor((i-1)/50); // 0-9
    const sub=((i-1)%50)+1;          // 1-50
    const name=i===500?"Campeón GBH":`${TIER_NAMES[Math.min(tier,9)]} ${sub}`;
    arr.push({l:i,n:name,min:total});
    total+=_xpForLevel(i);
  }
  return arr;
})();
// Recompensas por nivel
const LEVEL_REWARDS=(()=>{
  const r={};
  for(let i=1;i<=500;i++){
    const gems = i%50===0?50 : i%25===0?25 : i%10===0?15 : i%5===0?10 : 5;
    const shield  = i%25===0;
    const freeMeal = i%5===0;
    // Informe PDF: nivel 25, luego cada 50 (75, 125, 175...)
    const report = i===25 || (i>25 && (i-25)%50===0);
    // Marco de avatar: nivel 100, 200, 300, 400, 500
    const frame = i%100===0 ? i/100 : 0; // 1-5
    const special = i===500?"🏆 Campeón GBH — Leyenda del programa"
                  : i%100===0?"👑 Hito centenario — 50💎 + Marco Legendario"
                  : i%50===0?"🌟 Hito cincuentena — 50💎 + Escudo"
                  : i%25===0?"💫 Hito — 25💎 + Escudo"
                  : report?"📊 Informe de progreso desbloqueado"
                  : freeMeal?"🍽️ Comida libre ganada"
                  : null;
    r[i]={gems,shield,freeMeal,report,frame,special};
  }
  return r;
})();

// ─── Marcos de avatar por hito ────────────────────────────────────────────────
// frame 0 = sin marco, 1-5 = cada 100 niveles
const FRAMES = {
  0: null,
  1: { // Lv 100 — Plata
    label:"Marco Plata", color:"#C0C0C0",
    border:"3px solid #C0C0C0",
    boxShadow:"0 0 0 2px #888, 0 0 12px rgba(192,192,192,0.6)",
    css:"silver",
  },
  2: { // Lv 200 — Oro
    label:"Marco Oro", color:T.moneda,
    border:`3px solid ${T.moneda}`,
    boxShadow:"0 0 0 2px #B8860B, 0 0 16px rgba(255,215,0,0.7)",
    css:"gold",
  },
  3: { // Lv 300 — Esmeralda
    label:"Marco Esmeralda", color:"#50C878",
    border:"3px solid #50C878",
    boxShadow:"0 0 0 2px #2E8B57, 0 0 18px rgba(80,200,120,0.7)",
    css:"emerald",
  },
  4: { // Lv 400 — Diamante
    label:"Marco Diamante", color:"#89CFF0",
    border:"3px solid #89CFF0",
    boxShadow:"0 0 0 2px #4169E1, 0 0 20px rgba(137,207,240,0.8)",
    css:"diamond",
  },
  5: { // Lv 500 — Leyenda
    label:"Marco Leyenda", color:T.moneda,
    border:"3px solid transparent",
    boxShadow:"0 0 0 3px #7B2FBE, 0 0 24px rgba(255,100,0,0.9)",
    css:"legend",
  },
};

// Devuelve el marco más alto desbloqueado para un nivel dado
function getFrame(level){ return FRAMES[Math.floor(Math.min(level,500)/100)]||FRAMES[0]; }
const getLevel=(xp)=>LEVELS.slice().reverse().find(lv=>xp>=lv.min)||LEVELS[0];
const getNextLevel=(lv)=>LEVELS[lv.l]||lv; // lv.l is 1-based, LEVELS[lv.l] = next

// ─── Badges ──────────────────────────────────────────────────────────────────
const BADGES=[
  {id:"d1",   icon:"🌱",t:"Primer Paso",       t_en:"First Step",          d:"Primer check-in",            d_en:"First check-in",               xp:20, g:10},
  {id:"s7",   icon:"🔥",t:"Semana de Fuego",    t_en:"Week on Fire",        d:"7 días consecutivos",        d_en:"7 days in a row",              xp:70, g:50},
  {id:"s30",  icon:"💪",t:"Hábito Forjado",     t_en:"Habit Forged",        d:"30 días consecutivos",       d_en:"30 days in a row",             xp:200,g:150,r:"📄 PDF extra de recetas",    r_en:"📄 Extra recipe PDF"},
  {id:"s100", icon:"🏆",t:"Centenario",         t_en:"Centurion",           d:"100 días consecutivos",      d_en:"100 days in a row",            xp:500,g:300,r:"🤝 Consulta presencial gratuita",r_en:"🤝 Free in-person consultation"},
  {id:"s365", icon:"👑",t:"Leyenda GBH",        t_en:"GBH Legend",          d:"365 días seguidos",          d_en:"365 days in a row",            xp:1500,g:1000,r:"📚 Recetario anual completo",r_en:"📚 Full annual recipe book"},
  {id:"w1",   icon:"⚖️",t:"Báscula Activada",   t_en:"Scale Activated",     d:"Primera medición de peso",   d_en:"First weight measurement",     xp:15, g:10},
  {id:"w8",   icon:"📊",t:"8 Semanas al Día",   t_en:"8 Weeks Strong",      d:"8 pesajes registrados",      d_en:"8 weigh-ins logged",           xp:100,g:80},
  {id:"w12",  icon:"📈",t:"Trimestre Fiel",     t_en:"Faithful Quarter",    d:"12 pesajes registrados",     d_en:"12 weigh-ins logged",          xp:200,g:150,r:"🎯 Análisis trimestral personalizado",r_en:"🎯 Personalised quarterly analysis"},
  {id:"pW",   icon:"⭐",t:"Semana Perfecta",    t_en:"Perfect Week",        d:"4 misiones 7 días seguidos", d_en:"4 missions 7 days in a row",   xp:100,g:60},
];

// ─── Helper: obtener pregunta/opciones en el idioma activo ──────────────────
// Las preguntas del QUIZ_RECETARIO sin q_en siguen siempre el mismo patrón.
// En lugar de añadir 50+ campos, usamos sustitución automática.
const MACRO_MAP = {
  "calorías":"calories","grasas":"fat","proteínas":"protein",
  "hidratos de carbono":"carbohydrates"
};
const FACT_MAP  = {
  " grasa":" fat"," prot":" protein"," HC":" carbs"
};
export function getQuizQ(q, lang){
  if(lang!=="en") return q.q;
  if(q.q_en) return q.q_en;
  // Auto-traducir: "¿Cuál de estos platos del recetario GBH tiene más X?"
  let out = q.q
    .replace("¿Cuál de estos platos del recetario GBH tiene más ","Which GBH recipe has the most ")
    .replace("?","?");
  Object.entries(MACRO_MAP).forEach(([es,en])=>{ out = out.replace(es,en); });
  return out;
}
export function getQuizOpts(q, lang){
  if(lang!=="en") return q.opts;
  return q.opts_en || q.opts.map(nomEn); // los platos, por el recetario en ingles
}
export function getQuizFact(q, lang){
  if(lang!=="en"||!q.fact) return q.fact||"";
  if(q.fact_en) return q.fact_en;
  let out = q.fact.split(" · ").map((p,i)=>i===0?nomEn(p):p).join(" · ");
  Object.entries(FACT_MAP).forEach(([es,en])=>{ out = out.replace(es,en); });
  return out;
}
// ─── Ventana de PESAJE (orden de Alejandro, 15-sep-2026): MIÉRCOLES + FIN DE SEMANA ───
// Antes solo el fin de semana. La regla vive en src/ventanaMedicion.js y la comparte
// MedidasCorporales.jsx (perímetros y pliegues, que hasta hoy se registraban cualquier día).
const puedePesarseHoy=()=>esDiaDeMedicion();
// Clave de día en hora LOCAL (no UTC) → evita que a partir de medianoche en España
// el día se adelante. Formato YYYY-MM-DD, idéntico al anterior.
export const toKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
// Pesaje ya registrado en la ventana EN CURSO ([miércoles] o [sábado, domingo] de la semana
// actual, anclada al lunes como weekDates), excluyendo el punto inicial. El del miércoles y
// el del fin de semana son filas distintas: dos puntos por semana.
const pesajeEnVentana=(ws)=>{const ks=ventanaKeys();return (ws||[]).find(w=>!w.isInitial&&ks.includes(w.date))||null;};
// ─── Regularidad del ranking de PESO (orden de Alejandro, 8-sep-2026) ────────
// El ranking premiaba un progreso FÓSIL: el 8-sep el líder llevaba 45 días sin
// pesarse y seguía primero desde hacía meses. Solo entra en la tabla de peso
// quien tenga un pesaje dentro de esta ventana; al volver a pesarse, vuelve.
// MEDIDO el 8-sep sobre 101 huecos entre pesajes consecutivos de los 20 perfiles
// vivos: mediana 7 días, p90 8 (el pesaje es semanal y de sábado, 61 de 87).
// Con 7 el que se pesa cada sábado entra JUSTO (se compara con >=, no con >),
// pero la semana que se le va un día se cae hasta que se pese. Subirlo a 8 es
// cambiar el número de esta línea; no hay ningún otro sitio que lo sepa.
const DIAS_REGULARIDAD = 7;
// El camino de la RPC no traía fecha y el cliente rellenaba con este centinela.
// No es "hoy": hay que descartarlo antes de medir regularidad con él.
const FECHA_RELLENO = "9999-12-31";
// Fecha (YYYY-MM-DD) a partir de la cual un pesaje cuenta como reciente. Se
// resta por calendario (setDate) y no en milisegundos: el cambio de hora de
// octubre correría un día la ventana justo en la franja de medianoche.
const limiteRegularidad=()=>{const d=new Date();d.setDate(d.getDate()-DIAS_REGULARIDAD);return toKey(d);};
const WLABELS=["L","M","X","J","V","S","D"];


// ─── localStorage helpers ────────────────────────────────────────────────────
export const lsGet=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch{return f;}};
export const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};

// ?lang=es|en en la URL fija el idioma al arrancar (el CV enlaza ?lang=en).
// Corre a nivel de módulo, ANTES de cualquier lsGet("gbh:lang"): el parámetro
// GANA a localStorage y se guarda ahí para persistir en visitas posteriores.
try{
  const urlLang=new URLSearchParams(window.location.search).get("lang");
  if(urlLang==="es"||urlLang==="en") lsSet("gbh:lang",urlLang);
}catch{}

// ?from=… (o utm_source) en la URL: de dónde llega quien abre la app. Gana el
// PRIMER contacto: si ya hay uno guardado, no se pisa. El perfil lo recibe una
// sola vez, al darse de alta (efecto «origen» junto al de la plataforma).
// B de wiki/inversiones-2026-11.md, por orden de Alejandro (18-nov-2026).
try{
  const pq=new URLSearchParams(window.location.search);
  const fo=String(pq.get("from")||pq.get("utm_source")||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,40);
  if(fo && !lsGet("gbh:origen",null)) lsSet("gbh:origen",{o:fo,t:new Date().toISOString()});
}catch{}

// Cookie helpers — sobreviven al borrado de caché del navegador
const cookieSet=(k,v,days=365)=>{try{const d=new Date();d.setTime(d.getTime()+days*864e5);document.cookie=`${k}=${encodeURIComponent(JSON.stringify(v))};expires=${d.toUTCString()};path=/;SameSite=Lax`;}catch{}};
const cookieGet=(k,f=null)=>{try{const m=document.cookie.match(new RegExp('(?:^|; )'+k+'=([^;]*)'));return m?JSON.parse(decodeURIComponent(m[1])):f;}catch{return f;}};

// Guardar lastEmail siempre en cookie además de localStorage
const saveLastEmail=(email)=>{lsSet("gbh:lastEmail",email);cookieSet("gbh_lastEmail",email);};
// Leer lastEmail: primero localStorage, luego cookie
const getLastEmail=()=>lsGet("gbh:lastEmail",null)||cookieGet("gbh_lastEmail",null);

// ─── Cola de sincronización offline ──────────────────────────────────────────
// Cada operación que no llega a Supabase se encola en localStorage.
// Cuando vuelve la conexión, se vacía automáticamente.
const QUEUE_KEY_BASE = "gbh:sync_queue";
// La cola se escopa por profile_id para evitar que operaciones pendientes de
// un usuario se ejecuten en la sesión de otro (varios usuarios en 1 móvil).
let _activeProfileId = null;
const getQueueKey  = () => _activeProfileId ? `${QUEUE_KEY_BASE}:${_activeProfileId}` : QUEUE_KEY_BASE;
const migrateQueue = (pid) => {
  try{
    const old = lsGet(QUEUE_KEY_BASE, []);
    if(old.length){ lsSet(`${QUEUE_KEY_BASE}:${pid}`, [...lsGet(`${QUEUE_KEY_BASE}:${pid}`,[]), ...old]); lsSet(QUEUE_KEY_BASE, []); }
  }catch{}
};

export function enqueue(op){
  // op = { id, method, path, body, ts }
  if(!op || !op.path) return;
  const q = lsGet(getQueueKey(), []);
  const esPatchPerfil = op.method === "PATCH" && op.path.indexOf("profiles?id=eq.") === 0;
  const esLogFechado  = op.method === "POST" && /^(daily_logs|weight_logs)\?/.test(op.path);
  if(esPatchPerfil){
    // PATCH de perfil (valores absolutos): FUSIONAR campos para no perder
    // ninguno (antes un PATCH de otro campo pisaba xp/gems/etc. sin querer).
    const idx = q.findIndex(x => x.method === "PATCH" && x.path === op.path);
    if(idx >= 0) q[idx] = { ...q[idx], ...op, body: { ...(q[idx].body||{}), ...(op.body||{}) } };
    else q.push(op);
  } else if(esLogFechado){
    // Logs/pesos: deduplicar POR DÍA (log_date en el cuerpo). Antes todos
    // compartían path y el último día pisaba a los anteriores -> se perdían
    // días registrados sin conexión (y con ello se rompían rachas).
    // FUSIONAR campos, no sustituir (24-ago-2026): por este MISMO path viajan
    // cuerpos distintos del mismo día — {meals_log} desde el registro de tomas
    // y {diet_followed,steps_done,…} desde saveLog. Con `q[idx] = op`, el
    // segundo REEMPLAZABA al primero y sin conexión se perdía uno de los dos.
    // Mismo remedio que la rama de PATCH de perfil de aquí arriba. El último
    // valor de cada CAMPO gana (meals_log siempre viaja completo, así que
    // pisarlo entero es correcto); lo que no viene, sobrevive.
    const dia = op.body && op.body.log_date;
    const idx = q.findIndex(x => x.method === "POST" && x.path === op.path && x.body && x.body.log_date === dia);
    if(idx >= 0) q[idx] = { ...op, body: { ...(q[idx].body||{}), ...(op.body||{}) } }; else q.push(op);
  } else {
    // RPC (incrementos), DELETE y demás: NUNCA fusionar.
    q.push(op);
  }
  lsSet(getQueueKey(), q);
}

// ─── Sesión GBH por PIN (RLS Fase 2b, 4-sep-2026) ───────────────────────────
// El PIN no crea sesión de Supabase Auth, así que la identidad viaja en una
// cabecera propia, X-GBH-Sesion: <uuid>, que la base convierte en el id del
// perfil (función gbh_pid). Mientras las políticas sigan abiertas (Parte 1) la
// cabecera es inocua; cuando se cierren (Parte 2) será la única llave.
const SESION_KEY = "gbh:sesion";
// Interruptor del cierre (Parte 2): cuando sea true, arrancar sin sesión manda
// a la landing a volver a entrar con el PIN. Se pone a true el día del cierre.
const SESION_OBLIGATORIA = true;   // 13-sep-2026: ENCENDIDO en la rama rls-cierre; se fusiona el día del cierre, junto a la Parte 2 del SQL
export const getSesion = () => lsGet(SESION_KEY, null);            // {token, pid, admin}
const setSesion = (s) => lsSet(SESION_KEY, s);
const gbhHeaders = (extra={}) => {
  const s = getSesion();
  return {
    "apikey": KEY, "Authorization": `Bearer ${KEY}`, "Content-Type": "application/json",
    ...(s?.token ? { "X-GBH-Sesion": s.token } : {}),
    ...extra,
  };
};

// Descartes de la cola (MAESTRO-2026-1234): antes solo quedaba un console.warn y el paciente no se
// enteraba de que un cambio no se había guardado. Se guardan los 20 últimos y se avisa en pantalla.
const DESCARTES_KEY = "gbh:cola_descartes";
const avisarDescarte = (op, status) => {
  try{
    const l = lsGet(DESCARTES_KEY, []);
    l.push({ ts: Date.now(), method: op.method, path: String(op.path||"").split("?")[0], status });
    lsSet(DESCARTES_KEY, l.slice(-20));
    window.dispatchEvent(new CustomEvent("gbh:cola-descarte", { detail: { status } }));
  }catch{}
};

// Recetario completo, UNA descarga por sesión (MAESTRO-2026-1234): la búsqueda por ingrediente y el
// cambio de receta lo bajaban cada uno por su lado (1.112 recetas, select=*). Si la lectura falla
// devuelve null y NO se guarda: el siguiente intento vuelve a pedirlo (antes la búsqueda guardaba []
// para siempre y no reintentaba).
let _recetarioCompleto = null, _recetarioPromesa = null;
export const leerRecetarioCompleto = async () => {
  if(_recetarioCompleto) return _recetarioCompleto;
  if(_recetarioPromesa) return _recetarioPromesa;
  _recetarioPromesa = (async ()=>{
    try{
      const d = await sbLeerTodo("recipes?select=*&order=id_receta.asc");
      if(Array.isArray(d)) _recetarioCompleto = d;
      return Array.isArray(d) ? d : null;
    } finally { _recetarioPromesa = null; }
  })();
  return _recetarioPromesa;
};
// El recetario entero si ya se bajó en esta sesión (búsqueda, cambio de receta): las categorías se sacan de
// ahí sin otra descarga (anexo 5 de MAESTRO-2026-1685).
export const recetarioEnMemoria = () => _recetarioCompleto;
// Lista LIGERA de una categoría: todo menos las instrucciones, que son la mitad del peso (Carnes, 2.261
// recetas: 2,20 MB → 0,98 MB; medido el 3-dic-2026). Las instrucciones se piden al abrir la tarjeta.
export const CAMPOS_LISTA_RECETAS = "id_receta,nombre,tipo,categoria,calorias,proteinas_g,hidratos_g,grasas_g,raciones,ingredientes";
const _instrucciones = {};
export const leerInstrucciones = async (idReceta) => {
  if(_instrucciones[idReceta] !== undefined) return _instrucciones[idReceta];
  const enMem = _recetarioCompleto && _recetarioCompleto.find(r=>r.id_receta===idReceta);
  if(enMem) return (_instrucciones[idReceta] = enMem.instrucciones || "");
  const d = await sbReq("GET", `recipes?id_receta=eq.${encodeURIComponent(idReceta)}&select=instrucciones`);
  if(!Array.isArray(d) || !d.length) return null;   // sin red: null, y el siguiente intento vuelve a pedirla
  return (_instrucciones[idReceta] = d[0].instrucciones || "");
};
// El mismo orden que pedía la búsqueda a la base (calorias.asc, id_receta.asc; los NULL al final).
const ordenPorKcal = (lista) => (lista||[]).slice().sort((a,b)=>
  ((a.calorias==null)-(b.calorias==null)) || ((a.calorias??0)-(b.calorias??0)) ||
  (a.id_receta<b.id_receta?-1:a.id_receta>b.id_receta?1:0));

async function flushQueue(){
  const q = lsGet(getQueueKey(), []);
  if(!q.length) return;
  const failed = [];
  for(const op of q){
    // Las partidas ya no viajan por esta cola (MAESTRO-2026-655); las que quedaron
    // de versiones anteriores caducan con su día (ver partidaPendiente.js)
    if(opDePartidaCaducada(op)){ console.warn("[cola] partida de otro día descartada:", op.body); continue; }
    try{
      const r = await fetch(`${SB}/rest/v1/${op.path}`, {
        method: op.method,
        headers: gbhHeaders({
          "Prefer": op.method==="POST" ? "return=representation, resolution=merge-duplicates" : "",
        }),
        body: op.body ? JSON.stringify(op.body) : null,
      });
      if(!r.ok){
        op.tries = (op.tries || 0) + 1;
        // 4xx persistente (columna/índice inexistente…): descartar tras 10 intentos
        if(op.tries < 10 || r.status >= 500) failed.push(op);
        else { console.warn("[cola] operación descartada tras 10 fallos:", op.method, op.path, r.status); avisarDescarte(op, r.status); }
      }
    } catch {
      failed.push(op); // sin red, volver a encolar
    }
  }
  lsSet(getQueueKey(), failed); // sólo quedan los que fallaron
  return failed.length === 0;
}

// ─── Actividad real: marcar que el paciente ha abierto la app ────────────────
// UNA sola escritura por paciente y día (guard en localStorage), a través de la
// cola de sincronización para que funcione sin cobertura. La fusión de PATCHes
// por path que ya hace enqueue() evita pisar otros campos pendientes del perfil.
// SOLO se llama desde sesiones de paciente: el panel de administrador nunca
// escribe last_seen_at (mirar el panel no es actividad del paciente).
const marcarVisto = (pid) => {
  try{
    if(!pid) return;
    const hoy = new Date().toISOString().slice(0,10);
    if(lsGet(`gbh:seen:${pid}`, null) === hoy) return;
    lsSet(`gbh:seen:${pid}`, hoy);           // guard al encolar, como el resto de la app
    enqueue({ id:`seen-${pid}-${hoy}`, method:"PATCH",
              path:`profiles?id=eq.${pid}`,
              body:{ last_seen_at: new Date().toISOString() }, ts:Date.now() });
    if(navigator.onLine) flushQueue();
  }catch{}
};

// ─── Estado semanal persistente (profiles.weekly_state) ──────────────────────
// Desafíos reclamados, cofres y XP semanal vivían SOLO en localStorage: al
// borrar caché se podían volver a reclamar (gemas infinitas). Ahora todo se
// guarda también en Supabase y se restaura al iniciar sesión.
const WSTATE_KEY = (id) => `gbh:wstate:${id}`;
const mergeWeeklyState = (profileId, patch) => {
  const cur = lsGet(WSTATE_KEY(profileId), {}) || {};
  const merged = { ...cur };
  for(const [k, v] of Object.entries(patch || {})){
    if(v && typeof v === "object" && !Array.isArray(v)) merged[k] = { ...(cur[k] || {}), ...v };
    else merged[k] = v;
  }
  // Poda: conservar solo las 6 semanas más recientes por clave
  for(const k of ["challenges", "weekChest", "weekXP"]){
    const o = merged[k]; if(!o) continue;
    const keys = Object.keys(o).sort();
    if(keys.length > 6) keys.slice(0, keys.length - 6).forEach(kk => delete o[kk]);
  }
  lsSet(WSTATE_KEY(profileId), merged);
  return merged;
};

// ─── sbDirect: petición directa SIN cola offline ──────────────────────────────
// Para (a) escrituras opcionales que no deben envenenar la cola si la columna
// aún no existe en Supabase, y (b) reintentos con payload reducido.
export const sbDirect = async (method, path, body) => {
  try{
    const r = await fetch(`${SB}/rest/v1/${path}`, {
      method,
      headers: gbhHeaders(method === "POST" ? { "Prefer": "return=representation, resolution=merge-duplicates" } : {}),
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, data };
  } catch { return { ok: false, status: 0, data: null }; }
};

// ─── «Pregúntale a Bo»: el registro es SOLO alta ──────────────────────────────
// sbDirect pide «resolution=merge-duplicates» en todo POST (un upsert), y eso exige
// permiso y regla de ACTUALIZAR, que bo_registro no da a propósito: la base contestaba
// 401 a cada escritura (medido el 2-oct-2026 en la cuenta de Alejandro, MAESTRO-2026-753).
// Sin cola offline: una pregunta que no llega se le dice al paciente y se queda en su caja.
// 07. App GBH/bo_prueba_vivo.py lee BO_PREFER de aquí y lo prueba contra la base real.
const BO_PREFER = "return=minimal";
export const boRegistrar = async (fila) => {
  try{
    const r = await fetch(`${SB}/rest/v1/bo_registro`, { method:"POST", headers: gbhHeaders({ "Prefer": BO_PREFER }), body: JSON.stringify(fila) });
    return { ok: r.ok, status: r.status };
  } catch { return { ok: false, status: 0 }; }
};
// ─── 🩹 Registro de errores (PEND-2026-479 P1, anexo 13 de MAESTRO-2026-1685) ───────────────
// Solo alta (como bo_registro: BO_PREFER); profile_id lo pone la base con gbh_pid(). Sin cola: un
// fallo que no llega se pierde. La versión es la caché del service worker (gbh-v…) o «nativa».
let _versionApp = "";
try { globalThis.caches?.keys?.().then(ks => { _versionApp = ks.find(k => k.startsWith("gbh-v")) || ""; }).catch(()=>{}); } catch {}
export const anotarError = crearRegistro({
  enviar: (fila) => fetch(`${SB}/rest/v1/app_errores`, { method:"POST", keepalive:true,
    headers: gbhHeaders({ "Prefer": BO_PREFER }), body: JSON.stringify(fila) }).catch(()=>{}),
  version: () => _versionApp || (plataformaNativa() !== "web" ? "nativa" : ""),
  plataforma: () => plataformaNativa(),
});
if (typeof window !== "undefined") instalarGlobales(window, anotarError);
// «Pregúntale a Bo» pide una consulta (3-oct-2026, BRIEF §18, parte A de Alejandro): la solicitud
// queda en consulta_solicitudes (solo alta y lectura propias, como bo_registro: BO_PREFER) y
// Alejandro la ve en la matinal; la hora la elige el paciente en el Calendly.
const boPedirConsulta = async (pid, preferencia) => {
  try{
    const r = await fetch(`${SB}/rest/v1/consulta_solicitudes`, { method:"POST", headers: gbhHeaders({ "Prefer": BO_PREFER }),
      body: JSON.stringify({ profile_id: pid, preferencia }) });
    return { ok: r.ok, status: r.status };
  } catch { return { ok: false, status: 0 }; }
};
// «Pregúntale a Bo» cambia la configuración del ESTÁNDAR (3-oct-2026, BRIEF §19, orden de Alejandro):
// solo lo que el paciente ya cambia en «Configura tu plan» y con sus MISMOS valores (las DIETAS y
// PATRONES_OPC de PlanConfig, que lee el generador). El upsert de sbDirect solo pisa los campos enviados
// (como la calculadora, ≈6498). Los alimentos que no quiere van a patient_config.notas con
// leerDescartes/escribirDescartes, como «Alimentos que no quieres». Se aplica en la próxima programación.
const BO_DIETAS = ["Simple", "Vegetariana", "Vegana", "Celíaco", "Cetogénica", "Descarga"];
const BO_PATRONES = { "1": "Todo igual (LMXJVSD)", "3": "3+2+2 (LXV/MJ/SD)", "4": "Estándar (LJ/MS/XV/D)", "4_seguidos": "Alta repetición (LM/XJ/VS/D)" };
const boGuardarConfig = async (pid, cambio = {}) => {
  if (!pid) return { ok: false };
  const fila = { profile_id: pid };
  if (cambio.tipo_dieta) { if (!BO_DIETAS.includes(cambio.tipo_dieta)) return { ok: false }; fila.tipo_dieta = cambio.tipo_dieta; }
  if (cambio.menus) { if (!BO_PATRONES[cambio.menus]) return { ok: false }; fila.patron_dias = BO_PATRONES[cambio.menus]; }
  if (cambio.excluir) {
    const nombre = String(cambio.excluir).replace(/[.\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!nombre) return { ok: false };
    const g = await sbDirect("GET", `patient_config?profile_id=eq.${pid}&select=notas&limit=1`);
    if (!g.ok) return { ok: false };
    const notas = (Array.isArray(g.data) && g.data[0] && g.data[0].notas) || "";
    const { lista } = leerDescartes(notas);
    if (!lista.some((x) => String(x.nombre).toLowerCase() === nombre.toLowerCase())) lista.push({ nombre, tipo: "gusto" });
    fila.notas = escribirDescartes(notas, lista);
  }
  if (Object.keys(fila).length === 1) return { ok: false };
  const r = await sbDirect("POST", "patient_config?on_conflict=profile_id", fila);
  return { ok: !!(r && r.ok), status: r && r.status };
};
// «Pregúntale a Bo», fase 2 (2-oct-2026, BRIEF §16): escribir con IA. El servidor (gbh_bo.py en
// Railway) saca al paciente de su sesión, mira los interruptores (bo_activo, bo_ia_activo), el
// permiso (bo_ia_ok) y la edad, y CLASIFICA la frase; la IA no redacta nada que vea el paciente.
// Al servidor solo va la sesión (X-GBH-Sesion), nunca la clave de Supabase.
export const boIA = {
  estado: async () => {
    const s = getSesion(); if(!s?.token) return { ia:false, motivo:"sin_sesion" };
    try{ const r = await fetch(`${GBH_SERVER_URL}/bo/estado`, { method:"POST", headers:{ "X-GBH-Sesion": s.token } });
         return r.ok ? await r.json() : { ia:false, status:r.status }; }
    catch { return { ia:false, motivo:"red" }; }
  },
  entender: async (cuerpo) => {
    const s = getSesion(); if(!s?.token) return { ok:false, status:401 };
    try{ const r = await fetch(`${GBH_SERVER_URL}/bo/entender`, { method:"POST", headers:{ "Content-Type":"application/json", "X-GBH-Sesion": s.token }, body: JSON.stringify(cuerpo) });
         let data = null; try{ data = await r.json(); }catch{}
         return { ok:r.ok, status:r.status, data }; }
    catch { return { ok:false, status:0 }; }
  },
};
// El permiso del paciente (Apple 5.1.2(i), RGPD): cuándo aceptó que su frase vaya a la IA.
export const boIAConsentir = async (pid) => {
  if(!pid) return false;
  const r = await sbDirect("PATCH", `profiles?id=eq.${pid}`, { bo_ia_ok: new Date().toISOString() });
  if(r.ok){ try{ const p = lsGet(`gbh:p:${pid}`, null); if(p) lsSet(`gbh:p:${pid}`, { ...p, bo_ia_ok: new Date().toISOString() }); }catch{} }
  return !!r.ok;
};

// Escritura best-effort de weekly_state: si la columna aún no existe (SQL
// pendiente), falla en silencio sin romper nada ni encolar reintentos.
const patchWeeklyState = (profileId, merged) => {
  sbDirect("PATCH", `profiles?id=eq.${profileId}`, { weekly_state: merged });
};

// ─── sbReq: offline-first ────────────────────────────────────────────────────
// GET → siempre intenta red, sin encolar si falla
// POST/PATCH → intenta red; si falla, encola para después
// Tope de las lecturas (MAESTRO-2026-1234): con mala cobertura un GET podía quedarse esperando sin fin.
const LECTURA_TOPE_MS = 20000;
const senalConTope = (ms) => {
  try{
    if(typeof AbortSignal!=="undefined" && typeof AbortSignal.timeout==="function") return AbortSignal.timeout(ms);
    const c = new AbortController(); setTimeout(()=>c.abort(), ms); return c.signal;
  }catch{ return undefined; }
};
export const sbReq = async(method, path, body=null) => {
  // SIEMPRE la anon key para las llamadas de datos.
  // Lección aprendida: enviar el token del usuario rompía las lecturas de
  // recipes/saved_recipes (las políticas RLS están definidas para el rol
  // anon; el rol authenticated no las hereda si se crearon con TO anon).
  // Las políticas de la app no usan auth.uid() en ningún sitio, así que el
  // token de usuario no aporta nada aquí: queda SOLO para el login (sbAuth).
  const bearerToken = KEY;
  try {
    const sesion = getStoredSession();
    if(sesion && !sesionValida(sesion)) refreshSession(); // mantener viva la sesión del login
  } catch {}
  const headers = gbhHeaders({
    "Authorization": `Bearer ${bearerToken}`,
    "Prefer": method==="POST" ? "return=representation, resolution=merge-duplicates" : "",
  });
  try {
    const r = await fetch(`${SB}/rest/v1/${path}`, {
      method, headers, body: body ? JSON.stringify(body) : null,
      ...(method==="GET" ? { signal: senalConTope(LECTURA_TOPE_MS) } : {}),
    });
    if(!r.ok) throw new Error(`${r.status}`);
    if(method==="DELETE") return true;
    // `return r.json()` devolvía una PROMESA sin await: si el cuerpo no era
    // JSON válido (200 vacío, respuesta de un proxy/portal cautivo, HTML de
    // error), el rechazo se producía FUERA de este try y llegaba intacto al
    // llamante, abortando la función que hubiera hecho `await sbReq(...)`.
    try{ return await r.json(); }catch{ return null; }
  } catch(e) {
    // Sin red o error — encolar si es escritura
    if(method !== "GET" && body){
      enqueue({ id: crypto.randomUUID(), method, path, body, ts: Date.now() });
    }
    return null;
  }
};

// ─── sbLeerTodo: una consulta ENTERA, en bloques (12-oct-2026, MAESTRO-2026-906) ─
// PostgREST corta cada respuesta en 1.000 filas (max_rows del proyecto) aunque se
// pida más, y sin error: recipes iba por 927 el 12-oct y crece a rachas. leerTodo
// pide bloques hasta tener el total que dice Content-Range (el CORS de Supabase lo
// expone; medido) o hasta una página vacía. La ruta lleva un order que acaba en
// id_receta (único): sin él, dos bloques pueden repetir o saltarse recetas.
// GET sin cola, como sbReq: null si algo falla, nunca un recetario a medias.
const sbPagina = async (path) => {
  try{
    const r = await fetch(`${SB}/rest/v1/${path}`, { headers: gbhHeaders({ "Prefer": "count=exact" }) });
    if(!r.ok) return null;
    const filas = await r.json();
    const total = parseInt(String(r.headers.get("Content-Range")||"").split("/")[1], 10);
    return { filas, total: Number.isFinite(total) ? total : null };
  }catch{ return null; }
};
const sbLeerTodo = (path) => leerTodo(sbPagina, path);

// RPC directo para el PIN: SIN cola offline (verificar/crear PIN exige red;
// encolar un check de PIN para "más tarde" no tiene sentido y ensuciaría la cola).
const sbPinRpc = async (fn, body) => {
  try{
    const r = await fetch(`${SB}/rest/v1/rpc/${fn}`,{
      method:"POST",
      headers: gbhHeaders(),
      body: JSON.stringify(body),
    });
    if(!r.ok) return null;
    return await r.json();
  }catch{ return null; }
};



// ─── Avatar base GBH (oveja 3D) — fondo transparente ────────────────────────
// Las 3 resoluciones evitan re-escalar en cada uso

// ─── Paleta del sprite ───────────────────────────────────────────────────────
const PAL = {
  W: "#FDF6E3", w: "#E3D5B3", F: "#4A3728", f: "#6B5140",
  L: "#3A2A1E", E: "#FFFFFF", B: "#1A120C", P: "#E8837A",
  T: "#7EC8E3", R: "#C0392B", r: "#E74C3C", G: "#F5B800",
  g: "#2D9B5A", K: "#111111", k: "#3A3A3A",
  M: "#CE82FF",  // lana lila de la oveja: coincide con el ANTIGUO T.pur por
                 // casualidad. Es ARTE, no tema: NO tokenizar — si en fase 2
                 // T.pur baja de saturación, la oveja no debe despintarse.
  C: "#A07848", c: "#8B6040", N: "#1B2A5E", n: "#2E4590",
  D: "#9C9C9C", d: "#7A7A7A", O: "#E8802A", o: "#C4661B",
};

// ─── Colores de lana (desbloqueo por nivel) ──────────────────────────────────
const COLORES = [
  { id:"blanca",  nombre:"Blanca",    W:"#FDF6E3", w:"#E3D5B3", nivel:1  },
  { id:"marron",  nombre:"Marrón",    W:"#9C6B3F", w:"#7D5330", nivel:12 },
  { id:"gris",    nombre:"Gris",      W:"#C9C9C9", w:"#A5A5A5", nivel:15 },
  { id:"azul",    nombre:"Azul",      W:"#6EB9E8", w:"#4E97C6", nivel:33 },
  { id:"negra",   nombre:"Negra",     W:"#4A4A4A", w:"#333333", nivel:50 },
  { id:"roja",    nombre:"Roja",      W:"#E85D5D", w:"#C64444", nivel:62 },
  { id:"naranja", nombre:"Naranja",   W:"#F09A4A", w:"#D57E2E", nivel:82 },
  { id:"rosa",    nombre:"Rosa",      W:"#F7C6D9", w:"#E39BB8", nivel:100 },
  { id:"morada",  nombre:"Morada",    W:"#B78BE0", w:"#9B6CC8", nivel:118 },
  { id:"dalmata", nombre:"Dálmata",   W:"#FDFDFD", w:"#E8E8E8", nivel:130, patron:"dalmata", emoji:"🐶" },
  { id:"payasa",  nombre:"Payasa",    W:"#FDFDFD", w:"#EDEDED", nivel:170, patron:"payaso", emoji:"🤡", caraPropia:true },
  { id:"verde",   nombre:"Verde GBH", W:T.g2, w:T.g1, nivel:200 },  // la ÚNICA skin tokenizada: se llama como la marca, sigue al tema
  { id:"esqueleto", nombre:"Esqueleto", W:"#3E3E3E", w:"#2A2A2A", nivel:230, patron:"esqueleto", emoji:"💀", caraPropia:true },
  { id:"arcoiris", nombre:"Arcoíris", W:"#FDF6E3", w:"#E3D5B3", nivel:310, patron:"arcoiris", emoji:"🌈" },
  { id:"dorada",  nombre:"Dorada",    W:"#FFD84D", w:"#E0B000", nivel:400 },
  // ── 🏆 Selecciones Mundial 2026 (skins de bandera, disponibles desde Nv 1) ──
  // Se pintan como bandas horizontales sobre la lana (mismo mecanismo que Arcoíris).
  { id:"sel_arg", nombre:"Argentina",      emoji:"🇦🇷", nivel:1, mundial:true, W:"#75AADB", w:"#5E92C4", bandas:["#75AADB","#FFFFFF","#75AADB"] },
  { id:"sel_bra", nombre:"Brasil",         emoji:"🇧🇷", nivel:1, mundial:true, W:"#009C3B", w:"#00812F", bandas:["#009C3B","#FFDF00","#002776"] },
  { id:"sel_fra", nombre:"Francia",        emoji:"🇫🇷", nivel:1, mundial:true, W:"#0055A4", w:"#004488", bandas:["#0055A4","#FFFFFF","#EF4135"] },
  { id:"sel_esp", nombre:"España",         emoji:"🇪🇸", nivel:1, mundial:true, W:"#AA151B", w:"#8E1116", bandas:["#AA151B","#F1BF00","#AA151B"] },
  { id:"sel_ing", nombre:"Inglaterra",     emoji:"🏴", nivel:1, mundial:true, W:"#FFFFFF", w:"#E6E6E6", bandas:["#FFFFFF","#CF142B","#FFFFFF"] },
  { id:"sel_ale", nombre:"Alemania",       emoji:"🇩🇪", nivel:1, mundial:true, W:"#222222", w:"#111111", bandas:["#1A1A1A","#DD0000","#FFCE00"] },
  { id:"sel_por", nombre:"Portugal",       emoji:"🇵🇹", nivel:1, mundial:true, W:"#046A38", w:"#03502B", bandas:["#046A38","#DA291C","#FFD34D"] },
  { id:"sel_ned", nombre:"Países Bajos",   emoji:"🇳🇱", nivel:1, mundial:true, W:"#AE1C28", w:"#921520", bandas:["#AE1C28","#FFFFFF","#21468B"] },
  { id:"sel_bel", nombre:"Bélgica",        emoji:"🇧🇪", nivel:1, mundial:true, W:"#F31830", w:"#CE1428", bandas:["#1A1A1A","#FFD90C","#F31830"] },
  { id:"sel_cro", nombre:"Croacia",        emoji:"🇭🇷", nivel:1, mundial:true, W:"#FF0000", w:"#CC0000", bandas:["#FF0000","#FFFFFF","#171796"] },
  { id:"sel_nor", nombre:"Noruega",        emoji:"🇳🇴", nivel:1, mundial:true, W:"#BA0C2F", w:"#9A0A27", bandas:["#BA0C2F","#FFFFFF","#00205B"] },
  { id:"sel_uru", nombre:"Uruguay",        emoji:"🇺🇾", nivel:1, mundial:true, W:"#0038A8", w:"#002E8A", bandas:["#0038A8","#FFFFFF","#FCD116"] },
  { id:"sel_col", nombre:"Colombia",       emoji:"🇨🇴", nivel:1, mundial:true, W:"#FCD116", w:"#E0B900", bandas:["#FCD116","#003893","#CE1126"] },
  { id:"sel_mex", nombre:"México",         emoji:"🇲🇽", nivel:1, mundial:true, W:"#006847", w:"#00543A", bandas:["#006847","#FFFFFF","#CE1126"] },
  { id:"sel_usa", nombre:"EE. UU.",        emoji:"🇺🇸", nivel:1, mundial:true, W:"#3C3B6E", w:"#2E2D57", bandas:["#3C3B6E","#FFFFFF","#B22234"] },
  { id:"sel_can", nombre:"Canadá",         emoji:"🇨🇦", nivel:1, mundial:true, W:"#D80621", w:"#B4051B", bandas:["#D80621","#FFFFFF","#D80621"] },
  { id:"sel_mar", nombre:"Marruecos",      emoji:"🇲🇦", nivel:1, mundial:true, W:"#C1272D", w:"#9F2025", bandas:["#C1272D","#006233","#C1272D"] },
  { id:"sel_jpn", nombre:"Japón",          emoji:"🇯🇵", nivel:1, mundial:true, W:"#FFFFFF", w:"#E6E6E6", bandas:["#FFFFFF","#BC002D","#FFFFFF"] },
];

// Fondo de la muestra del selector: bandera (bandas nítidas), arcoíris o color plano
const swatchBg = (c) => {
  if (c.bandas) {
    const n = c.bandas.length;
    return `linear-gradient(180deg,${c.bandas
      .map((col, i) => `${col} ${Math.round((i * 100) / n)}%,${col} ${Math.round(((i + 1) * 100) / n)}%`)
      .join(",")})`;
  }
  if (c.patron === "arcoiris") return "linear-gradient(180deg,#FF5555,#FFD84D,#7ED957,#4FA8F5,#B57EDC)";
  return c.W;
};

// Overlays y transformaciones de los patrones especiales
const ARCOIRIS_FILAS = ["#FF5555","#FF9944","#FFD84D","#7ED957","#4FA8F5","#B57EDC"];
const PATRON_PX = {
  // Patrón de color: mantiene la cara de oveja
  dalmata: [ [4,1,"#333333"],[9,2,"#333333"],[13,3,"#333333"],[2,10,"#333333"],[6,12,"#333333"],[11,11,"#333333"],[3,3,"#333333"] ],
  // Skins de TRANSFORMACIÓN: cara propia fija; la skin manda sobre la oveja
  payaso: [
    // ojos
    [5,7,"#111111"],[10,7,"#111111"],
    // rombos azules de maquillaje sobre y bajo los ojos
    [5,6,"#4FA8F5"],[10,6,"#4FA8F5"],[5,8,"#4FA8F5"],[10,8,"#4FA8F5"],
    // nariz roja de bola
    [7,8,"#E74C3C"],[8,8,"#E74C3C"],[7,9,"#C0392B"],[8,9,"#C0392B"],
    // sonrisa gigante pintada, de comisura a comisura
    [4,9,"#E74C3C"],[11,9,"#E74C3C"],
    [5,10,"#E74C3C"],[6,10,"#E74C3C"],[7,10,"#E74C3C"],[8,10,"#E74C3C"],[9,10,"#E74C3C"],[10,10,"#E74C3C"],
  ],
  esqueleto: [
    // cuencas negras grandes (2x2)
    [5,6,"#111111"],[6,6,"#111111"],[5,7,"#111111"],[6,7,"#111111"],
    [9,6,"#111111"],[10,6,"#111111"],[9,7,"#111111"],[10,7,"#111111"],
    // hueco nasal
    [7,8,"#111111"],[8,8,"#111111"],
    // boca: barra negra con dentadura blanca separada debajo
    [5,9,"#111111"],[6,9,"#111111"],[7,9,"#111111"],[8,9,"#111111"],[9,9,"#111111"],[10,9,"#111111"],
    [6,10,"#111111"],[8,10,"#111111"],[10,10,"#111111"],
  ],
};

const BASE = [
  "................",
  "....WWWWWWWW....",
  "..WWWWWWWWWWWW..",
  ".WWWWWWWWWWWWWW.",
  "FFWWWWWWWWWWWWFF",
  "FFWWFFFFFFFFWWFF",
  ".WWFFFFFFFFFFWW.",
  ".WWFFFFFFFFFFWW.",
  ".WWFFFFFFFFFFWW.",
  ".WWFFFFFFFFFFWW.",
  ".WWWFFFFFFFFWWW.",
  "..WWWWWWWWWWWW..",
  "..wWWWWWWWWWWw..",
  "....LL....LL....",
  "....LL....LL....",
  "................",
];

// Overlays de cara por estado: [x, y, colorKey]
const FACES = {
  feliz: [
    [5,7,"E"],[6,7,"E"],[9,7,"E"],[10,7,"E"],[5,6,"E"],[10,6,"E"],
    [4,8,"P"],[11,8,"P"],
    [6,9,"f"],[7,10,"f"],[8,10,"f"],[9,9,"f"],
  ],
  normal: [
    [5,7,"E"],[6,7,"B"],[9,7,"B"],[10,7,"E"],
    [7,9,"f"],[8,9,"f"],
  ],
  hambrienta: [
    [5,7,"E"],[6,7,"B"],[9,7,"B"],[10,7,"E"],
    [6,9,"f"],[7,9,"B"],[8,9,"B"],[9,9,"f"],[7,10,"B"],[8,10,"B"],
  ],
  triste: [
    [5,7,"B"],[6,7,"E"],[9,7,"E"],[10,7,"B"],
    [5,8,"T"],[5,9,"T"],
    [6,10,"f"],[7,9,"f"],[8,9,"f"],[9,10,"f"],
  ],
  dormida: [
    [5,7,"f"],[6,7,"f"],[9,7,"f"],[10,7,"f"],
    [7,9,"f"],
  ],
};

// ─── Accesorios (desbloqueo por nivel) ───────────────────────────────────────
const ACCESORIOS = [
  // ── Piezas sueltas ──
  { id:"flor", zona:"cabeza", nombre:"Flor", emoji:"🌸", nivel:3, px:[
    [3,1,"P"],[5,1,"P"],[4,2,"P"],[4,1,"G"] ]},
  { id:"gorro", zona:"cabeza", nombre:"Gorro de lana", emoji:"🧢", nivel:10, px:[
    [7,0,"G"],[8,0,"G"],
    [4,1,"R"],[5,1,"R"],[6,1,"R"],[7,1,"r"],[8,1,"r"],[9,1,"R"],[10,1,"R"],[11,1,"R"],
    [3,2,"r"],[4,2,"R"],[5,2,"r"],[6,2,"R"],[7,2,"R"],[8,2,"R"],[9,2,"r"],[10,2,"R"],[11,2,"r"],[12,2,"R"] ]},
  { id:"corbata", zona:"cuello", nombre:"Corbata", emoji:"👔", nivel:20, px:[
    [7,11,"R"],[8,11,"R"],[7,12,"r"],[8,12,"r"] ]},
  { id:"gafas", zona:"cara", nombre:"Gafas de sol", emoji:"🕶️", nivel:14, px:[
    [3,7,"K"],[4,7,"K"],[5,7,"k"],[6,7,"k"],[7,7,"K"],[8,7,"K"],[9,7,"k"],[10,7,"k"],[11,7,"K"],[12,7,"K"],
    [5,8,"K"],[6,8,"K"],[9,8,"K"],[10,8,"K"] ]},
  // ── Set Chef 👨‍🍳 ──
  { id:"gorrochef", zona:"cabeza", set:"chef", nombre:"Gorro de chef", emoji:"👨‍🍳", nivel:40, px:[
    [5,0,"E"],[6,0,"E"],[7,0,"E"],[8,0,"E"],[9,0,"E"],[10,0,"E"],
    [4,1,"E"],[5,1,"E"],[6,1,"E"],[7,1,"E"],[8,1,"E"],[9,1,"E"],[10,1,"E"],[11,1,"E"],
    [5,2,"E"],[6,2,"w"],[7,2,"E"],[8,2,"E"],[9,2,"w"],[10,2,"E"] ]},
  { id:"panuelochef", zona:"cuello", set:"chef", nombre:"Pañuelo de cocina", emoji:"🍳", nivel:48, px:[
    [5,11,"R"],[6,11,"R"],[7,11,"R"],[8,11,"R"],[9,11,"R"],[10,11,"R"],[10,12,"r"] ]},
  { id:"gorrodormir", zona:"cabeza", nombre:"Gorro de dormir", emoji:"🌙", nivel:55, px:[
    [4,2,"T"],[5,2,"T"],[6,2,"T"],[7,2,"T"],[8,2,"T"],[9,2,"T"],[10,2,"T"],[11,2,"T"],
    [5,1,"T"],[6,1,"T"],[7,1,"T"],[8,1,"T"],[9,1,"T"],[9,0,"T"],[10,0,"T"],[11,0,"E"] ]},
  { id:"bufanda", zona:"cuello", nombre:"Bufanda GBH", emoji:"🧣", nivel:65, px:[
    [3,11,"g"],[4,11,"G"],[5,11,"g"],[6,11,"G"],[7,11,"g"],[8,11,"G"],[9,11,"g"],[10,11,"G"],[11,11,"g"],[12,11,"G"],
    [11,12,"g"],[11,13,"G"] ]},
  // ── Set Vaquero 🤠 ──
  { id:"sombrerovaquero", zona:"cabeza", set:"vaquero", nombre:"Sombrero vaquero", emoji:"🤠", nivel:70, px:[
    [6,0,"C"],[7,0,"C"],[8,0,"C"],[9,0,"C"],
    [5,1,"c"],[6,1,"C"],[7,1,"C"],[8,1,"C"],[9,1,"C"],[10,1,"c"],
    [2,2,"C"],[3,2,"C"],[4,2,"C"],[5,2,"C"],[6,2,"c"],[7,2,"c"],[8,2,"c"],[9,2,"c"],[10,2,"C"],[11,2,"C"],[12,2,"C"],[13,2,"C"] ]},
  { id:"bandana", zona:"cuello", set:"vaquero", nombre:"Bandana", emoji:"🪢", nivel:78, px:[
    [5,11,"C"],[6,11,"C"],[7,11,"C"],[8,11,"C"],[9,11,"C"],[10,11,"C"],[7,12,"c"],[8,12,"c"] ]},
  { id:"cuernos", zona:"cuernos", nombre:"Cuernos de demonio", emoji:"😈", nivel:20, px:[
    [2,0,"R"],[3,0,"r"],[3,1,"R"],[13,0,"R"],[12,0,"r"],[12,1,"R"] ]},
  { id:"cinta", zona:"cabeza", nombre:"Cinta deportiva", emoji:"🏃", nivel:95, px:[
    [3,4,"R"],[4,4,"R"],[5,4,"r"],[6,4,"R"],[7,4,"E"],[8,4,"E"],[9,4,"R"],[10,4,"r"],[11,4,"R"],[12,4,"R"] ]},
  // ── Set Payaso 🤡 ──
  { id:"narizpayaso", zona:"cara", set:"payaso", nombre:"Nariz de payaso", emoji:"🔴", nivel:105, px:[
    [7,8,"R"],[8,8,"R"],[7,9,"r"],[8,9,"r"] ]},
  { id:"peluca", zona:"cabeza", set:"payaso", nombre:"Peluca de colores", emoji:"🤡", nivel:112, px:[
    [3,1,"R"],[4,1,"G"],[5,1,"T"],[10,1,"M"],[11,1,"G"],[12,1,"R"],
    [2,2,"M"],[3,2,"T"],[12,2,"G"],[13,2,"T"],[4,0,"T"],[5,0,"M"],[10,0,"G"],[11,0,"M"] ]},
  { id:"pajarita", zona:"cuello", nombre:"Pajarita", emoji:"🎀", nivel:115, px:[
    [6,11,"M"],[7,11,"M"],[8,11,"G"],[9,11,"M"],[10,11,"M"],[6,12,"M"],[10,12,"M"] ]},
  { id:"lazolunares", zona:"cuello", set:"payaso", nombre:"Lazo de lunares", emoji:"🎪", nivel:122, px:[
    [4,11,"M"],[5,11,"G"],[6,11,"M"],[7,11,"M"],[8,11,"M"],[9,11,"M"],[10,11,"G"],[11,11,"M"],
    [5,12,"M"],[6,12,"G"],[9,12,"G"],[10,12,"M"] ]},
  // ── Set Policía 👮 ──
  { id:"aviador", zona:"cara", set:"policia", nombre:"Gafas de aviador", emoji:"🕶️", nivel:125, px:[
    [4,7,"G"],[5,7,"K"],[6,7,"K"],[7,7,"G"],[8,7,"G"],[9,7,"K"],[10,7,"K"],[11,7,"G"],
    [5,8,"K"],[6,8,"K"],[9,8,"K"],[10,8,"K"] ]},
  { id:"policia", zona:"cabeza", set:"policia", nombre:"Gorra de policía", emoji:"👮", nivel:135, px:[
    [5,0,"N"],[6,0,"N"],[7,0,"N"],[8,0,"N"],[9,0,"N"],[10,0,"N"],
    [4,1,"N"],[5,1,"n"],[6,1,"N"],[7,1,"G"],[8,1,"G"],[9,1,"N"],[10,1,"n"],[11,1,"N"],
    [5,2,"K"],[6,2,"K"],[7,2,"K"],[8,2,"K"],[9,2,"K"],[10,2,"K"] ]},
  // ── Set Enfermería 👩‍⚕️ ──
  { id:"cofia", zona:"cabeza", set:"enfermeria", nombre:"Cofia sanitaria", emoji:"⚕️", nivel:145, px:[
    [5,1,"E"],[6,1,"E"],[7,1,"R"],[8,1,"R"],[9,1,"E"],[10,1,"E"],
    [4,2,"E"],[5,2,"E"],[6,2,"E"],[7,2,"R"],[8,2,"R"],[9,2,"E"],[10,2,"E"],[11,2,"E"] ]},
  { id:"mascarilla", zona:"cara", set:"enfermeria", nombre:"Mascarilla", emoji:"😷", nivel:150, px:[
    [5,9,"T"],[6,9,"T"],[7,9,"T"],[8,9,"T"],[9,9,"T"],[10,9,"T"],
    [6,10,"T"],[7,10,"T"],[8,10,"T"],[9,10,"T"] ]},
  { id:"aureola", zona:"cabeza", nombre:"Aureola de ángel", emoji:"😇", nivel:155, px:[
    [5,0,"G"],[6,0,"G"],[7,0,"G"],[8,0,"G"],[9,0,"G"],[10,0,"G"] ]},
  { id:"fonendo", zona:"cuello", set:"enfermeria", nombre:"Fonendoscopio", emoji:"🩺", nivel:160, px:[
    [5,11,"k"],[6,11,"k"],[7,11,"k"],[8,11,"k"],[9,11,"k"],[10,11,"k"],[8,12,"E"],[8,13,"G"] ]},
  { id:"capa", zona:"espalda", nombre:"Capa de héroe", emoji:"🦸", nivel:24, px:[
    [1,9,"R"],[1,10,"R"],[1,11,"r"],[1,12,"R"],[2,10,"r"],[2,11,"R"],[2,12,"r"],[2,13,"R"],[1,13,"r"] ]},
  // ── Set Pirata 🏴‍☠️ ──
  { id:"parche", zona:"cara", set:"pirata", nombre:"Parche pirata", emoji:"🏴‍☠️", nivel:190, px:[
    [4,6,"k"],[5,6,"k"],[6,6,"k"],[7,6,"k"],[8,6,"k"],[11,6,"k"],
    [9,6,"k"],[10,6,"k"],[9,7,"K"],[10,7,"K"],[9,8,"K"],[10,8,"K"] ]},
  { id:"tricornio", zona:"cabeza", set:"pirata", nombre:"Tricornio", emoji:"🦜", nivel:200, px:[
    [5,1,"K"],[6,1,"K"],[7,1,"E"],[8,1,"E"],[9,1,"K"],[10,1,"K"],
    [3,2,"K"],[4,2,"K"],[5,2,"K"],[6,2,"K"],[7,2,"K"],[8,2,"K"],[9,2,"K"],[10,2,"K"],[11,2,"K"],[12,2,"K"] ]},
  { id:"loro", zona:"espalda", set:"pirata", nombre:"Loro al hombro", emoji:"🦜", nivel:210, px:[
    [14,8,"g"],[15,8,"G"],[13,9,"g"],[14,9,"g"],[13,10,"R"],[14,10,"g"],[14,11,"g"] ]},
  { id:"soldado", zona:"cabeza", nombre:"Casco de soldado", emoji:"🪖", nivel:220, px:[
    [6,0,"g"],[7,0,"g"],[8,0,"g"],[9,0,"g"],
    [4,1,"g"],[5,1,"g"],[6,1,"g"],[7,1,"g"],[8,1,"g"],[9,1,"g"],[10,1,"g"],[11,1,"g"],
    [3,2,"g"],[4,2,"g"],[5,2,"g"],[6,2,"g"],[7,2,"g"],[8,2,"g"],[9,2,"g"],[10,2,"g"],[11,2,"g"],[12,2,"g"] ]},
  { id:"carnero", zona:"cuernos", nombre:"Cuernos de carnero", emoji:"🐏", nivel:240, px:[
    [2,2,"C"],[1,3,"C"],[1,4,"C"],[2,5,"C"],[3,5,"c"],[2,3,"c"],[2,4,"C"],
    [13,2,"C"],[14,3,"C"],[14,4,"C"],[13,5,"C"],[12,5,"c"],[13,3,"c"],[13,4,"C"] ]},
  // ── Set Mago 🧙 ──
  { id:"sombreromago", zona:"cabeza", set:"mago", nombre:"Sombrero de mago", emoji:"🧙", nivel:250, px:[
    [7,0,"M"],[8,0,"M"],[6,1,"M"],[7,1,"G"],[8,1,"M"],[9,1,"M"],
    [4,2,"M"],[5,2,"G"],[6,2,"M"],[7,2,"M"],[8,2,"M"],[9,2,"M"],[10,2,"G"],[11,2,"M"] ]},
  { id:"capaestrellas", zona:"espalda", set:"mago", nombre:"Capa estrellada", emoji:"✨", nivel:260, px:[
    [1,9,"M"],[1,10,"M"],[1,11,"G"],[1,12,"M"],[2,10,"M"],[2,11,"M"],[2,12,"G"],[2,13,"M"],[1,13,"M"] ]},
  { id:"alitas", zona:"espalda", nombre:"Alitas de ángel", emoji:"👼", nivel:280, px:[
    [0,8,"E"],[0,9,"E"],[1,9,"E"],[0,10,"E"],[1,10,"E"],[1,11,"E"],[0,11,"E"],
    [15,8,"E"],[15,9,"E"],[14,9,"E"],[15,10,"E"],[14,10,"E"],[14,11,"E"],[15,11,"E"] ]},
  // ── Set Ricachón 🎩 ──
  { id:"chistera", zona:"cabeza", set:"ricachon", nombre:"Chistera", emoji:"🎩", nivel:290, px:[
    [5,0,"K"],[6,0,"K"],[7,0,"K"],[8,0,"K"],[9,0,"K"],[10,0,"K"],
    [5,1,"K"],[6,1,"G"],[7,1,"G"],[8,1,"G"],[9,1,"G"],[10,1,"K"],
    [3,2,"K"],[4,2,"K"],[5,2,"K"],[6,2,"K"],[7,2,"K"],[8,2,"K"],[9,2,"K"],[10,2,"K"],[11,2,"K"],[12,2,"K"] ]},
  { id:"monoculo", zona:"cara", set:"ricachon", nombre:"Monóculo", emoji:"🧐", nivel:300, px:[
    [9,7,"G"],[10,7,"E"],[9,8,"E"],[10,8,"G"],[11,9,"G"],[11,10,"G"] ]},
  // ── Set Campeón 🥇 ──
  { id:"cinturon", zona:"cuello", set:"campeon", nombre:"Cinturón de campeón", emoji:"🥇", nivel:320, px:[
    [4,12,"G"],[5,12,"G"],[6,12,"G"],[7,12,"E"],[8,12,"E"],[9,12,"G"],[10,12,"G"],[11,12,"G"] ]},
  { id:"corona", zona:"cabeza", set:"campeon", nombre:"Corona Campeón", emoji:"👑", nivel:350, px:[
    [5,0,"G"],[7,0,"G"],[8,0,"G"],[10,0,"G"],
    [5,1,"G"],[6,1,"G"],[7,1,"G"],[8,1,"G"],[9,1,"G"],[10,1,"G"] ]},
  // ── Sets de animales ──
  { id:"orejasburro", zona:"orejas", set:"burro", nombre:"Orejas de burro", emoji:"🫏", nivel:16, px:[
    [1,0,"D"],[2,0,"D"],[1,1,"D"],[2,1,"P"],[1,2,"D"],[2,2,"D"],[2,3,"d"],
    [13,0,"D"],[14,0,"D"],[14,1,"D"],[13,1,"P"],[13,2,"D"],[14,2,"D"],[13,3,"d"] ]},
  { id:"colaburro", zona:"cola", set:"burro", nombre:"Cola de burro", emoji:"🪢", nivel:18, px:[
    [0,10,"D"],[0,11,"D"],[0,12,"D"],[0,13,"k"],[1,13,"k"] ]},
  { id:"orejasconejo", zona:"orejas", set:"conejo", nombre:"Orejas de conejo", emoji:"🐰", nivel:90, px:[
    [1,0,"E"],[2,0,"E"],[1,1,"E"],[2,1,"P"],[1,2,"E"],[2,2,"E"],
    [13,0,"E"],[14,0,"E"],[13,1,"P"],[14,1,"E"],[13,2,"E"],[14,2,"E"] ]},
  { id:"colaconejo", zona:"cola", set:"conejo", nombre:"Cola de pompón", emoji:"⚪", nivel:165, px:[
    [0,11,"E"],[1,11,"E"],[0,12,"E"],[1,12,"E"] ]},
  { id:"picobuho", zona:"cara", set:"buho", nombre:"Pico de búho", emoji:"🦉", nivel:235, px:[
    [7,8,"O"],[8,8,"O"],[7,9,"o"],[8,9,"o"] ]},
  { id:"penachos", zona:"orejas", set:"buho", nombre:"Penachos de búho", emoji:"🪶", nivel:270, px:[
    [2,0,"w"],[3,0,"w"],[2,1,"w"],[12,0,"w"],[13,0,"w"],[13,1,"w"] ]},
  { id:"orejaszorro", zona:"orejas", set:"zorro", nombre:"Orejas de zorro", emoji:"🦊", nivel:330, px:[
    [2,0,"o"],[1,1,"O"],[2,1,"O"],[3,1,"O"],[2,2,"O"],
    [13,0,"o"],[12,1,"O"],[13,1,"O"],[14,1,"O"],[13,2,"O"] ]},
  { id:"colazorro", zona:"cola", set:"zorro", nombre:"Cola de zorro", emoji:"🦊", nivel:360, px:[
    [0,10,"O"],[1,10,"O"],[0,11,"O"],[1,11,"O"],[0,12,"E"],[1,12,"E"] ]},
  { id:"cuernounicornio", zona:"cuernos", set:"unicornio", nombre:"Cuerno de unicornio", emoji:"🦄", nivel:380, px:[
    [7,0,"G"],[8,0,"P"],[7,1,"P"],[8,1,"G"] ]},
  { id:"colaunicornio", zona:"cola", set:"unicornio", nombre:"Cola de unicornio", emoji:"🌈", nivel:420, px:[
    [0,10,"R"],[1,10,"M"],[0,11,"G"],[1,11,"P"],[0,12,"T"],[1,12,"M"] ]},
];

// ─── Conjuntos temáticos: visten varias zonas de golpe ───────────────────────
const CONJUNTOS = [
  { id:"chef", nombre:"Chef", emoji:"👨‍🍳", piezas:["gorrochef","panuelochef"] },
  { id:"vaquero", nombre:"Vaquero", emoji:"🤠", piezas:["sombrerovaquero","bandana"] },
  { id:"payaso", nombre:"Payaso", emoji:"🤡", piezas:["peluca","narizpayaso","lazolunares"] },
  { id:"policia", nombre:"Policía", emoji:"👮", piezas:["policia","aviador","corbata"] },
  { id:"enfermeria", nombre:"Enfermería", emoji:"⚕️", piezas:["cofia","mascarilla","fonendo"] },
  { id:"angel", nombre:"Ángel", emoji:"😇", piezas:["aureola","alitas"] },
  { id:"pirata", nombre:"Pirata", emoji:"🏴‍☠️", piezas:["tricornio","parche","loro"] },
  { id:"mago", nombre:"Mago", emoji:"🧙", piezas:["sombreromago","capaestrellas"] },
  { id:"ricachon", nombre:"Ricachón", emoji:"🎩", piezas:["chistera","monoculo","pajarita"] },
  { id:"clasica", nombre:"Oveja clásica GBH", emoji:"🐏", piezas:["carnero"], color:"verde" },
  { id:"campeon", nombre:"Campeón GBH", emoji:"🥇", piezas:["corona","cinturon","capa"] },
  { id:"burro", nombre:"Burro", emoji:"🫏", piezas:["orejasburro","colaburro"], color:"gris" },
  { id:"conejo", nombre:"Conejo", emoji:"🐰", piezas:["orejasconejo","colaconejo"], color:"blanca" },
  { id:"buho", nombre:"Búho verde", emoji:"🦉", piezas:["penachos","picobuho"], color:"verde" },
  { id:"zorro", nombre:"Zorro", emoji:"🦊", piezas:["orejaszorro","colazorro"], color:"naranja" },
  { id:"unicornio", nombre:"Unicornio", emoji:"🦄", piezas:["cuernounicornio","colaunicornio"], color:"arcoiris" },
];

// ─── Repositorio de mensajes ─────────────────────────────────────────────────
// 50 píldoras de nutrición + mensajes de estado de la mascota.
// En producción: 60% probabilidad de consejo, 40% mensaje de estado.
const TIPS_NUTRICION = [
  "La proteína es el macro más saciante: inclúyela en cada comida 💪",
  "La fibra de verduras y legumbres alimenta a tus bacterias buenas 🦠",
  "Beber agua antes de comer ayuda a regular el apetito 💧",
  "Dormir menos de 7h aumenta el hambre al día siguiente 😴",
  "El peso diario oscila; lo que importa es la tendencia semanal 📈",
  "Los huevos son de las proteínas más completas que existen 🥚",
  "Caminar 10 min después de comer mejora tu glucosa 🚶",
  "La fruta entera sacia mucho más que su zumo 🍎",
  "Congelar pan y tostarlo baja su índice glucémico 🍞",
  "El pescado azul aporta omega-3: 2-3 veces por semana 🐟",
  "Cocinar en casa te da control total de lo que comes 👨‍🍳",
  "Las legumbres combinan proteína y fibra: dobles puntos ✌️",
  "Masticar despacio da tiempo a que llegue la señal de saciedad 🐢",
  "Un déficit pequeño y sostenido gana a una dieta extrema 🎯",
  "El café solo no rompe el ayuno y puede ayudar a entrenar ☕",
  "Los frutos secos sacian, pero mide el puñado: son densos 🥜",
  "La vitamina D se activa con el sol: sal a pasear ☀️",
  "El yogur natural sin azúcar es un básico proteico 🥛",
  "Planificar el menú semanal evita decisiones impulsivas 📋",
  "Más color en el plato = más variedad de micronutrientes 🌈",
  "La avena aporta beta-glucanos, aliados de tu colesterol 🌾",
  "El alcohol suma calorías vacías y frena la recuperación 🚫",
  "Entrenar fuerza protege tu músculo mientras pierdes grasa 🏋️",
  "Las especias dan sabor sin sumar calorías: úsalas sin miedo 🌶️",
  "Pésate siempre en las mismas condiciones: ayunas, sin ropa ⚖️",
  "El aceite de oliva virgen extra es grasa de calidad, con medida 🫒",
  "Verdura en comida y cena: la mitad del plato es buena regla 🥦",
  "Retener líquidos tras entrenar o con estrés es normal 💦",
  "El chocolate >85% puede caber en tu plan con moderación 🍫",
  "Saltarte una comida no arruina nada: retoma en la siguiente 🔄",
  "Los carbohidratos no engordan por sí solos: cuenta el total 🍚",
  "Batido de proteína: útil si no llegas con comida real 🥤",
  "Los ultraprocesados están diseñados para que no pares de comer ⚠️",
  "El desayuno no es obligatorio: hazlo si te sienta bien 🌅",
  "La sal en exceso retiene agua: ojo con salsas y snacks 🧂",
  "Comer proteína en la cena ayuda a la recuperación nocturna 🌙",
  "Las claras son proteína pura, pero la yema tiene los nutrientes 🍳",
  "10.000 pasos diarios queman más de lo que crees 👟",
  "El hambre emocional pasa; el hambre real crece poco a poco 🧠",
  "Los lácteos enteros sacian más que los desnatados 🧀",
  "Cocina de más y guarda raciones: tu yo del martes lo agradece 🍱",
  "El té verde hidrata y aporta antioxidantes 🍵",
  "Un gramo de grasa tiene 9 kcal; proteína y carbos, 4 ⚡",
  "La creatina es de los suplementos con más evidencia 🔬",
  "Comer despacio y sin pantallas reduce lo que ingieres 📵",
  "El pan integral de verdad lleva harina integral como 1er ingrediente 🔍",
  "Tus músculos son tu seguro de vida metabólico: cuídalos 🛡️",
  "Las palomitas caseras son el snack de cine más ligero 🍿",
  "Un capricho planificado no es un fracaso: es adherencia 🎉",
  "La constancia imperfecta gana a la perfección intermitente 🏆",
];

const MSGS_ESTADO = {
  feliz: [
    "¡Hoy lo has bordado! Estoy orgullosa de ti 🥰",
    "¡Beee! Cuando tú cumples, yo salto de alegría 🎉",
    "Racha viva y misiones hechas... ¡así se cuida a una oveja!",
  ],
  normal: [
    "Buen día para sumar: ¿registramos la dieta de hoy?",
    "Aquí ando, pastando tranquila... esperando tus misiones 🌱",
    "Un pasito hoy, otro mañana. Yo te acompaño 🐾",
  ],
  hambrienta: [
    "¡Beee! Tengo hambre... registra tu dieta y comemos juntas 🥗",
    "Mi lana pierde brillo cuando no registras... ¡aliméntame!",
    "¿Hoy no hay registro? Se me hace larga la tarde... 😋",
  ],
  triste: [
    "Te echo de menos... llevamos días sin registrar juntos 💔",
    "Nuestra racha peligra... ¡pero aún estamos a tiempo! 🔥",
    "Una ovejita triste se anima rápido: solo un registro 🥺",
  ],
  dormida: [
    "Zzz... mañana más y mejor... zzz 💤",
    "Día completado... me voy a soñar con praderas verdes 🌙",
    "Descansar también es parte del plan... zzz 😴",
  ],
};

// ─── Caracteres de la mascota (desbloqueo por nivel) ─────────────────────────
// El mensaje base es el mismo; el carácter añade una coletilla al final.
// Regla de oro: las pullitas van sobre la relación con la oveja,
// NUNCA sobre el cuerpo o la comida del paciente.
// ─── Mensajes por contexto (heredados del avatar del inicio) ─────────────────
// En producción son event-driven (getExpr: racha, dieta, hora) y tienen
// PRIORIDAD sobre el resto al abrir la pantalla. Personalizados con nombre y racha.
const MSGS_CONTEXTO = [
  "🎉 ¡Día perfecto, Alejandro! Misiones completadas",
  "👑 ¡112 días, Alejandro! Leyenda absoluta",
  "🔥 ¡12 días seguidos! ¡Imparable, Alejandro!",
  "✅ ¡Dieta registrada! Sigue así, Alejandro",
  "😴 Buen descanso, Alejandro. ¡Mañana a tope!",
  "⚠️ Alejandro, ¡aún puedes registrar la dieta! No pierdas la racha 🔥",
  "💚 ¡Hola Alejandro! Hoy es el día para empezar",
  "¡Hola Alejandro! ¿Listo para marcar el día? 🌱",
];

const PERSONALIDADES = [
  { id:"normal", nombre:"Normal", emoji:"🐑", nivel:1, coletillas:[] },
  { id:"optimista", nombre:"Optimista", emoji:"🌞", nivel:30, coletillas:[
    "¡Y recuerda: tú puedes con esto y con más! 💪",
    "¡Hoy va a ser un día ESTUPENDO, lo presiento!",
    "¡Cada día que pasa estás más cerca! ✨",
    "¡Beee-nial, sigamos así!",
    "¡El rebaño entero cree en ti! 🐑🐑🐑",
    "¡Si yo puedo con esta lana en agosto, tú puedes con todo!",
  ], frases:[
    "¡Tú fíjate en las ovejas americanas! Ellas no dicen 'beee', dicen '¡Yeah, I can do it!'. ¡Pues nosotros igual! ✨",
    "¡No lo llamemos dieta, llamémoslo 'El gran sueño metabólico del rebaño'! ¡Vamos equipo!",
    "¡Si Mahoma no va a la montaña, la oveja sube haciendo zancadas búlgaras! ¡Tú puedes! 💪",
    "¡Hoy eres un 10! Y si te caes, te levantas con más fuerza, ¡como un cordero recién nacido pero con más bíceps!",
    "¡Sonríe, que la vida es un prado sin vallas y tú eres el tractor que lo arrasa todo! 🚜💛",
  ]},
  { id:"gruñona", nombre:"Gruñona", emoji:"😤", nivel:70, coletillas:[
    "...no es que a ti te importe mucho, claro. 🙄",
    "Beee. Sí, lo dice una oveja. ¿Algún problema?",
    "...te lo repito porque ayer ni me escuchaste.",
    "Y no me hagas repetirlo, que se me gasta la lana.",
    "...aunque tú harás lo que te dé la gana, como siempre. 😒",
    "De nada, ¿eh? Un 'gracias' no estaría de más.",
  ], frases:[
    "Que digo yo... tanta proteína, tanto macro y tanta gaita. ¡En mi época pastábamos hierba seca y levantábamos tractores! 🙄",
    "Me traéis loca con la racha. ¡Una racha es lo que me daba mi pastor en el lomo cuando me perdía!",
    "Saben aquel que diu que va una oveja al nutricionista y... bah, déjalo, no tiene gracia. Como tener que repetirte las cosas.",
    "Mucho ayuno intermitente, pero a mí me tienes aquí esperando desde las ocho. 😒",
    "He visto esquilados a trasquilones con más orden que tu forma de registrar las comidas.",
  ]},
  { id:"melancolica", nombre:"Melancólica", emoji:"🌧️", nivel:140, coletillas:[
    "...en fin, todo pasa. Como el otoño en la pradera. ☁️",
    "*suspiro lanudo*... qué bonito era todo antes.",
    "...como decía mi abuela oveja: beee. Cuánta razón tenía.",
    "La vida es un prado... y a veces llueve. 🌧️",
    "...me he acordado de mi esquilada de 2019. No preguntes.",
    "Qué le vamos a hacer... *mira al horizonte*",
  ], frases:[
    "A veces me pregunto... ¿adónde va la pelusa de mi lana cuando me rasco en la valla? Al vacío... como todo. ☁️",
    "La vida es como un tupper mal cerrado en la mochila. Tarde o temprano, la tragedia ocurre. 🌧️",
    "Hoy he visto una nube con forma de brócoli. Luego se ha deshecho. Todo es una metáfora. *suspiro*",
    "¿Para qué contar ovejas para dormir, si al final todas despertamos en el mismo prado de la rutina? 🥺",
    "Ayer me comí un trébol de cuatro hojas. Sigo igual de triste, pero con más fibra. 🍀",
  ]},
  { id:"teatrera", nombre:"Teatrera", emoji:"🎭", nivel:260, coletillas:[
    "¡¡Y ESCRÍBELO EN TU CORAZÓN!! *cae sobre la hierba*",
    "...*pausa dramática*... eso es TODO. Telón. 🎭",
    "¡Oh, destino! ¡Qué sabia soy y qué poco me aplauden!",
    "*se desmaya de la emoción* ...estoy bien, estoy bien.",
    "¡Que conste en acta, ante todo el rebaño! 📜",
    "¡BEEE! Perdón, me he emocionado. *reverencia*",
  ], frases:[
    "¡Por la gloria de mi madre esquilada! ¡Has clavado el día, pedazo de fistro nutricional! 💃",
    "¡Te das cuén! ¡Esa racha tiene más fuego que las calderas del infierno lanudo! 🔥",
    "¡Alerta, alerta! ¡Poned las calles de alfombra verde que entra Su Majestad del Registro de Comidas! 👑",
    "¡Siete caballos vienen de Bonanza, y todos quieren saber tu secreto para esa constancia! 🐎",
    "*hace un moonwalk con las pezuñas* ¡Beee-llísimo! ¡Arte puro en movimiento!",
  ]},
];


// Zonas del cuerpo: un solo accesorio equipado por zona (intercambiables)
const ZONAS = [
  { id:"cabeza", nombre:"Cabeza", emoji:"🎩" },
  { id:"cuernos", nombre:"Cuernos", emoji:"🐏" },
  { id:"cara", nombre:"Cara", emoji:"🕶️" },
  { id:"cuello", nombre:"Cuello", emoji:"🧣" },
  { id:"espalda", nombre:"Espalda", emoji:"🦸" },
  { id:"orejas", nombre:"Orejas", emoji:"🐰" },
  { id:"cola", nombre:"Cola", emoji:"🦄" },
];

const ESTADOS = [
  { id:"feliz", label:"Feliz", emoji:"😊", desc:"Misiones de hoy completadas", felicidad:100, anim:"bounce" },
  { id:"normal", label:"Normal", emoji:"🙂", desc:"Día en curso, aún hay misiones", felicidad:70, anim:"idle" },
  { id:"hambrienta", label:"Hambrienta", emoji:"😋", desc:"Dieta de hoy sin registrar", felicidad:50, anim:"wiggle" },
  // ⚠️ "triste" NO se usa en Inicio (regla «Bo nunca culpabiliza»): queda para
  //    el panel de juego, donde el paciente entra a propósito.
  { id:"triste", label:"Triste", emoji:"😢", desc:"Solo panel de juego — nunca en Inicio", felicidad:25, anim:"droop" },
  { id:"dormida", label:"Dormida", emoji:"😴", desc:"Descansando: de noche, o esperándote sin juzgar", felicidad:80, anim:"breathe" },
];

// ─── Bo parpadea ─────────────────────────────────────────────────────────────
// Cada 4-7 s cierra los ojos 120 ms. Obedece a MOVIMIENTO_REDUCIDO() porque no
// lleva información: apagarlo no le quita nada al paciente.
function useParpadeo(estado, activo) {
  const [cerrado, setCerrado] = React.useState(false);
  React.useEffect(() => {
    if (!activo || estado === "dormida" || MOVIMIENTO_REDUCIDO()) { setCerrado(false); return; }
    let abrir, siguiente, vivo = true;
    const ciclo = () => {
      siguiente = setTimeout(() => {
        if (!vivo) return;
        if (!document.hidden) {              // en segundo plano no gasta nada
          setCerrado(true);
          abrir = setTimeout(() => { if (vivo) setCerrado(false); }, 120);
        }
        ciclo();
      }, 4000 + Math.random() * 3000);       // al azar: dos Bo no parpadean a la vez
    };
    ciclo();
    return () => { vivo = false; clearTimeout(abrir); clearTimeout(siguiente); };
  }, [estado, activo]);
  return cerrado ? estado + "_p" : estado;
}

// Solo se calcula al girarla (Volumen.jsx).
const boSinRopa = (color) => tramosBo32(COLORES.find(c => c.id === color) || COLORES[0], []);

export function Sheep({ estado, equipados, color, size = 200, mini = false }) {
  const col = COLORES.find(c => c.id === color) || COLORES[0];
  const eq = Array.isArray(equipados) ? equipados : [];
  // `!mini` no basta: los avatares de 44-48 px (tutorial, listas) no pasan mini y
  // parpadearían, contra lo que pide el brief. El umbral de tamaño lo cubre sin
  // apagarles la animación de cuerpo, que es lo que haría marcarlos como mini.
  const cara = useParpadeo(estado, !mini && size >= 90);
  const tramos = useMemo(() => tramosBo32(col, eq, cara),
                         [col.id, eq.join(","), cara]);
  // El estado BASE, no `cara`: con "feliz_p" no encontraría nada en ESTADOS y
  // el rebote se cortaría 120 ms en cada parpadeo.
  const anim = ESTADOS.find(e => e.id === estado)?.anim || "idle";

  return (
    <div style={{ position:"relative", width:size, height:size, margin:"0 auto" }}>
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" width={size} height={size}
        style={{ imageRendering:"pixelated", animation: mini ? "none" : `${anim} 2.2s ease-in-out infinite`, display:"block" }}>
        {tramos.map(([x,y,w,hex],i) =>
          <rect key={i} x={x} y={y} width={w} height={1} fill={hex} />)}
      </svg>
      {!mini && estado === "feliz" && <span className="float-fx" style={{ left:"8%", top:"6%" }}>💚</span>}
      {!mini && estado === "feliz" && <span className="float-fx" style={{ right:"6%", top:"14%", animationDelay:".7s" }}>✨</span>}
      {!mini && estado === "dormida" && <span className="float-fx" style={{ right:"4%", top:"2%" }}>💤</span>}
      {!mini && estado === "hambrienta" && <span className="float-fx" style={{ right:"2%", top:"10%" }}>🥗</span>}
      {!mini && estado === "triste" && <span className="float-fx" style={{ left:"10%", top:"4%" }}>🌧️</span>}
    </div>
  );
}

// ─── jfx: audio local del Duelo de Ovejas ────────────────────────────────────
// Se perdió en una integración y su ausencia era letal: jfx("golpe") lanzaba un
// ReferenceError DENTRO del bucle rAF en el frame 34 de la fase "revela" (justo
// al aplicar el daño), el bucle moría sin reprogramarse y el duelo quedaba
// congelado con las cartas boca arriba y 300/300. Blindado con try/catch para
// que un fallo de audio jamás vuelva a tumbar el juego.
let _jfxCtx = null;
export const jfx = (nombre) => {
  try{
    _jfxCtx = _jfxCtx || new (window.AudioContext || window.webkitAudioContext)();
    const actx = _jfxCtx;
    if (actx.state === "suspended") actx.resume().catch(()=>{});
    const SONS = {
      rival:    [[330,0,0.07,"square",0.05],[440,0.07,0.09,"square",0.05]],
      carta:    [[660,0,0.06,"triangle",0.06]],
      golpe:    [[150,0,0.05,"sawtooth",0.08],[85,0.05,0.10,"sawtooth",0.07]],
      cura:     [[523,0,0.06,"sine",0.05],[784,0.06,0.09,"sine",0.05]],
      victoria: [[523,0,0.09,"square",0.05],[659,0.09,0.09,"square",0.05],[784,0.18,0.14,"square",0.06]],
      derrota:  [[330,0,0.12,"square",0.05],[220,0.12,0.18,"square",0.05]],
    };
    (SONS[nombre] || []).forEach(([f,delay,dur,tipo,vol]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = tipo; o.frequency.value = f;
      const t0 = actx.currentTime + delay;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    });
  }catch{}
};

// ─── Avatar de ranking: la oveja del paciente, no su inicial ─────────────────
// En TODAS las tablas (🔥 Racha · ⚖️ Peso · 🎮 Juego) el avatar es la Bo
// personalizada de cada paciente. El marco de nivel (FRAMES) se conserva
// porque es una recompensa desbloqueable: la oveja va DENTRO del marco.
// `mini` evita la animación y los emojis flotantes: en una lista de 10 filas
// sería ruido y coste de render.
function AvatarRankBo({ color, equipados, nivel = 1, isMe = false, size = 38 }) {
  const fr = FRAMES[Math.floor(Math.min(nivel || 1, 500) / 100)] || null;
  return (
    <div style={{
      width: size, height: size, borderRadius: 12, flexShrink: 0, overflow: "hidden",
      display: "flex", alignItems: "center", justifyContent: "center",
      background: isMe
        ? `linear-gradient(135deg,${T.au1},${T.au2})`
        : "linear-gradient(135deg,#2A5A2A,#1A3A10)",
      border: fr ? fr.border : `2px solid ${isMe ? T.au3 : T.bW}`,
      boxShadow: fr ? fr.boxShadow : "0 3px 0 rgba(0,0,0,0.4)",
    }}>
      <Sheep estado="feliz" mini size={Math.round(size * 0.95)}
        color={color || "blanca"}
        equipados={Array.isArray(equipados) ? equipados : []} />
    </div>
  );
}

// ─── Píxeles compuestos de la oveja (para el canvas del juego) ───────────────
export function buildPixels(colorId, equipados) {
  // Mismo motor que el componente Sheep: ya no puede divergir del canvas.
  const col = COLORES.find(c => c.id === colorId) || COLORES[0];
  return tramosBo32(col, equipados || [], "normal");
}
export function buildPixelsEstado(colorId, equipados, estado) {
  // Reutiliza las caras que ya existen (feliz/triste) en vez de inventar tintes
  const col = COLORES.find(c => c.id === colorId) || COLORES[0];
  return tramosBo32(col, equipados || [], estado);
}

// ─── Corona del Rey Lobo ─────────────────────────────────────────────────────
// Dibujada en la MISMA rejilla que el sprite del lobo (1 px = 4 px de canvas),
// con contorno, luz arriba-izquierda, sombra abajo-derecha y tres gemas: el
// zigzag vectorial de antes era plano y desentonaba con la cabeza de píxeles.
// Formato [x, y, ancho, tono] igual que los tramos de bo32/juego32.
export const CORONA_PAL = { O:"#4A3A08", L:"#E8C766", B:T.au1, S:T.au3, R:"#D9484F", V:"#3FA96A" };
export const CORONA = [[1,0,1,"O"],[6,0,1,"O"],[11,0,1,"O"],[0,1,1,"O"],[1,1,1,"L"],[2,1,1,"O"],[5,1,1,"O"],[6,1,1,"L"],[7,1,1,"O"],[10,1,1,"O"],[11,1,1,"L"],[12,1,1,"O"],[0,2,1,"O"],[1,2,1,"L"],[2,2,1,"B"],[5,2,1,"O"],[6,2,1,"L"],[7,2,1,"B"],[10,2,1,"O"],[11,2,1,"L"],[12,2,1,"B"],[0,3,1,"O"],[1,3,1,"L"],[2,3,10,"B"],[12,3,1,"S"],[0,4,1,"O"],[1,4,1,"L"],[2,4,1,"B"],[3,4,1,"R"],[4,4,2,"B"],[6,4,1,"V"],[7,4,2,"B"],[9,4,1,"R"],[10,4,2,"B"],[12,4,1,"S"],[0,5,1,"O"],[1,5,1,"L"],[2,5,10,"B"],[12,5,1,"S"],[0,6,1,"O"],[1,6,11,"S"],[12,6,1,"O"]];

// El juego de la oveja vive en src/JuegoOveja.jsx desde el 10-nov (MAESTRO-2026-1234): se carga
// aparte, al abrir la zona de juego, y no con la app.


// ─── Desplegable reutilizable del modal de personalización ───────────────────
// Definido a nivel de módulo (NO dentro del componente) para que React no lo
// desmonte/remonte en cada render: antes eso causaba parpadeo y podía "comerse"
// un toque rápido en móviles lentos. El estado abierto/cerrado vive en el padre.
function Desple({ titulo, resumen, open, onToggle, children }) {
  return (
    <div style={{ marginTop:8 }}>
      <button onClick={onToggle}
        style={{ width:"100%", background: open ? alpha(T.g1,0.10) : "rgba(255,255,255,0.04)",
          border:`2px solid ${open ? T.bG : "rgba(255,255,255,0.10)"}`, borderRadius:13,
          color:T.cr, fontWeight:900, fontSize:12.5, padding:"10px 12px", cursor:"pointer",
          fontFamily:"inherit", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span>{titulo}</span>
        <span style={{ fontSize:10.5, color:T.t3, fontWeight:800, display:"flex", gap:7, alignItems:"center" }}>
          <span>{resumen}</span><span>{open ? "▲" : "▼"}</span>
        </span>
      </button>
      {open && <div style={{ animation:"popIn .18s ease-out", marginTop:8, marginBottom:4 }}>{children}</div>}
    </div>
  );
}

// ─── 🎨 Personalización de Bo (modal a pantalla completa) ────────────────────
function PersonalizacionBo({ nombre, setNombre, color, setColor, equipados, setEquipados, nivel, personalidad, setPersonalidad, onCerrar }) {
  const [borrador, setBorrador] = useState(nombre);
  const [verConjuntos, setVerConjuntos] = useState(false);
  const [abiertos, setAbiertos] = useState({});
  const nuevoMensaje = () => {};

  const seccion = { fontSize:11.5, fontWeight:900, color:T.t3, letterSpacing:1, textTransform:"uppercase", margin:"14px 0 8px" };

  const cambiarPersonalidad = (p) => {
    if (nivel < p.nivel) return;
    setPersonalidad(p.id);
    setMensaje(nuevoMensaje(estado, p.id));
  };

  const resetear = () => {
    setEquipados([]);
    setColor("blanca");
    setPersonalidad("normal");
    setMensaje(nuevoMensaje(estado, "normal"));
  };

  const btn = (active) => ({
    padding:"8px 12px", borderRadius:14, border:`2px solid ${active ? T.g1 : "rgba(255,255,255,0.12)"}`,
    background: active ? alpha(T.g1,0.18) : "rgba(255,255,255,0.04)",
    color: active ? T.g2 : T.t2, fontWeight:700, fontSize:13, cursor:"pointer",
    fontFamily:"inherit", transition:"all .15s",
  });

  const toggle = (id) => setAbiertos(a => ({ ...a, [id]: !a[id] }));

  const equiparConjunto = (c) => {
    const piezas = c.piezas
      .map(id => ACCESORIOS.find(a => a.id === id))
      .filter(a => a && nivel >= a.nivel);
    if (!piezas.length) return;
    const yaPuesto = piezas.every(p => equipados.includes(p.id));
    if (yaPuesto) {
      // Segundo clic: desequipar el conjunto completo
      setEquipados(eq => eq.filter(id => !piezas.some(p => p.id === id)));
      return;
    }
    setEquipados(eq => {
      const zonasNuevas = piezas.map(p => p.zona);
      const resto = eq.filter(id => {
        const a = ACCESORIOS.find(x => x.id === id);
        if (!a) return false;
        if (a.set) return false;               // fuera TODAS las piezas de conjuntos anteriores
        return !zonasNuevas.includes(a.zona);  // piezas sueltas: swap normal por zona
      });
      return [...resto, ...piezas.map(p => p.id)];
    });
    if (c.color && nivel >= (COLORES.find(x => x.id === c.color)?.nivel || 999)) setColor(c.color);
  };

  const toggleAcc = (a) => {
    if (nivel < a.nivel) return;
    setEquipados(eq => eq.includes(a.id)
      ? eq.filter(x => x !== a.id)                                    // desequipar
      : [...eq.filter(id => ACCESORIOS.find(x => x.id === id)?.zona !== a.zona), a.id]); // swap en su zona
  };
  return (

            <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:9000,
              display:"flex", justifyContent:"center", alignItems:"flex-start",
              overflowY:"auto", padding:"0" }}><Atras cerrar={onCerrar}/>
              <div style={{ background:T.bg, width:"100%", maxWidth:420, minHeight:"100%",
                animation:"popIn .2s ease-out", paddingBottom:0, display:"flex", flexDirection:"column" }}>
                {/* Cabecera fija del modal */}
                <div style={{ position:"sticky", top:0, zIndex:2, background:T.bg,
                  display:"flex", justifyContent:"space-between", alignItems:"center",
                  padding:"calc(16px + env(safe-area-inset-top, 0px)) 18px 16px", borderBottom:`1px solid rgba(255,255,255,0.08)` }}>
                  <div style={{ fontWeight:900, fontSize:17, color:T.g2 }}>{tx("🎨 Personalizar a {n}",{n:nombre})}</div>
                  <button onClick={() => onCerrar()}
                    style={{ background:"rgba(255,255,255,0.08)", border:"none", color:T.wh,
                      fontSize:18, cursor:"pointer", fontFamily:"inherit", fontWeight:900,
                      borderRadius:12, width:38, height:38 }}>✕</button>
                </div>

                {/* Vista previa de la oveja en el modal */}
                <div style={{ display:"flex", justifyContent:"center", padding:"14px 0 4px" }}>
                  <GiraBo size={150} sinRopa={()=>boSinRopa(color)} quieto={MOVIMIENTO_REDUCIDO()}><Sheep estado="feliz" equipados={equipados} color={color} size={150} /></GiraBo>
                </div>

                <div style={{ padding:"0 18px", flex:1 }}>
              {/* Nombre (siempre visible) */}
              <div style={seccion}>{tx("Nombre")}</div>
              <div style={{ display:"flex", gap:8, marginBottom:12 }}>
                <input value={nombre} maxLength={12}
                  onChange={e => setNombre(e.target.value)}
                  style={{ flex:1, background:"rgba(255,255,255,0.08)", border:`2px solid ${T.bG}`,
                    borderRadius:12, color:T.wh, fontWeight:900, fontSize:15, padding:"9px 12px",
                    fontFamily:"inherit", outline:"none", minWidth:0 }} />
                <div style={{ display:"flex", alignItems:"center", fontSize:11.5, color:T.t3, fontWeight:700 }}>
                  {tx("máx. 12")}
                </div>
              </div>

              {/* Carácter (desplegable) */}
              <Desple titulo={tx("🎭 Carácter")} open={!!abiertos.caracter} onToggle={() => toggle("caracter")}
                resumen={tx((PERSONALIDADES.find(p => p.id === personalidad) || {}).nombre)}>
                <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                  {PERSONALIDADES.map(p => {
                    const locked = nivel < p.nivel;
                    const on = personalidad === p.id;
                    return (
                      <button key={p.id} onClick={() => cambiarPersonalidad(p)}
                        style={{ ...btn(on), opacity: locked ? 0.45 : 1,
                          cursor: locked ? "not-allowed" : "pointer", padding:"8px 10px" }}>
                        {p.emoji} {tx(p.nombre)}
                        <span style={{ fontSize:10, marginLeft:5, fontWeight:900,
                          color: locked ? T.red : on ? T.g2 : T.au1 }}>
                          {locked ? `🔒 ${p.nivel}` : p.nivel > 1 ? tx(`Nv ${p.nivel}`) : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {personalidad !== "normal" && (
                  <div style={{ fontSize:11, color:T.t3, marginTop:6, fontStyle:"italic" }}>
                    {tx("El carácter añade coletillas a los mensajes de {n} — toca el bocadillo para probarlo.",{n:nombre})}
                  </div>
                )}
              </Desple>

              {/* Color y skins (desplegable) */}
              <Desple titulo={tx("🎨 Color y skins")} open={!!abiertos.color} onToggle={() => toggle("color")}
                resumen={tx((COLORES.find(c => c.id === color) || {}).nombre)}>
                {(() => {
                  const swatch = (c) => {
                    const locked = nivel < c.nivel;
                    const on = color === c.id;
                    return (
                      <button key={c.id} onClick={() => !locked && setColor(c.id)}
                        title={tx(c.nombre)}
                        style={{ width:52, borderRadius:14, border:`2.5px solid ${on ? T.au1 : "rgba(255,255,255,0.15)"}`,
                          background:"rgba(255,255,255,0.04)", padding:"6px 0 4px", cursor: locked ? "not-allowed" : "pointer",
                          opacity: locked ? 0.4 : 1, fontFamily:"inherit" }}>
                        <div style={{ width:24, height:24, borderRadius:8, margin:"0 auto",
                          background: swatchBg(c),
                          border:`2px solid ${c.bandas ? "rgba(0,0,0,0.25)" : c.w}`, display:"flex", alignItems:"center",
                          justifyContent:"center", fontSize:13 }}>{!c.bandas ? (c.emoji || "") : ""}</div>
                        <div style={{ fontSize:9.5, fontWeight:800, color: locked ? T.red : on ? T.au1 : T.t2, marginTop:3,
                          maxWidth:50, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                          {locked ? `🔒 ${c.nivel}` : (c.mundial ? `${c.emoji} ${tx(c.nombre)}` : tx(c.nombre.split(" ")[0]))}
                        </div>
                      </button>
                    );
                  };
                  return (<>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                      {COLORES.filter(c => !c.mundial).map(swatch)}
                    </div>
                    <div style={{ fontSize:11, fontWeight:900, color:T.au1, letterSpacing:0.5,
                      margin:"14px 0 8px", display:"flex", alignItems:"center", gap:6 }}>
                      {tx("🏆 Selecciones · Mundial 2026")}
                    </div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                      {COLORES.filter(c => c.mundial).map(swatch)}
                    </div>
                    <div style={{ fontSize:11, color:T.t3, marginTop:8, fontStyle:"italic" }}>
                      {tx("Viste a {n} con los colores de tu selección durante el Mundial. ⚽",{n:nombre})}
                    </div>
                  </>);
                })()}
              </Desple>

              {/* Accesorios: una zona = un desplegable */}
              {ZONAS.map(z => {
                const items = ACCESORIOS.filter(a => a.zona === z.id);
                if (!items.length) return null;
                const equipado = items.find(a => equipados.includes(a.id));
                const desbloq = items.filter(a => nivel >= a.nivel).length;
                const minNivel = Math.min(...items.map(a => a.nivel));
                // Resumen de cabecera: si hay algo puesto, se muestra; si no, progreso
                // de desbloqueo (para que NO parezca desactivado/roto cuando aún no toca).
                const resumen = equipado
                  ? `${equipado.emoji} ${tx(equipado.nombre)}`
                  : desbloq > 0
                    ? tx(`${desbloq}/${items.length} · libre`)
                    : tx(`🔒 desde Nv ${minNivel}`);
                return (
                  <Desple key={z.id} titulo={`${z.emoji} ${tx(z.nombre)}`}
                    open={!!abiertos["z-" + z.id]} onToggle={() => toggle("z-" + z.id)}
                    resumen={resumen}>
                    {desbloq === 0 && (
                      <div style={{ fontSize:11.5, color:T.t3, background:"rgba(255,255,255,0.04)",
                        border:"1px dashed rgba(255,255,255,0.14)", borderRadius:10, padding:"8px 10px",
                        marginBottom:8 }}>
                        {tx("Aún no hay nada desbloqueado aquí. La primera pieza llega al")} <b style={{color:T.au1}}>{tx(`Nv ${minNivel}`)}</b> {tx("— sigue registrando para subir de nivel. 💪")}
                      </div>
                    )}
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                      {items.map(a => {
                        const locked = nivel < a.nivel;
                        const on = equipados.includes(a.id);
                        return (
                          <button key={a.id} onClick={() => toggleAcc(a)} style={{
                            ...btn(on), opacity: locked ? 0.45 : 1, textAlign:"left",
                            display:"flex", justifyContent:"space-between", alignItems:"center",
                            cursor: locked ? "not-allowed" : "pointer", padding:"9px 10px",
                          }}>
                            <span style={{ fontSize:12.5 }}>{a.emoji} {tx(a.nombre)}</span>
                            <span style={{ fontSize:10.5, color: locked ? T.red : T.au1, fontWeight:900 }}>
                              {locked ? `🔒 ${a.nivel}` : on ? "✓" : tx(`Nv ${a.nivel}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </Desple>
                );
              })}

              {/* Conjuntos temáticos (desplegable, al final) */}
              <button onClick={() => setVerConjuntos(v => !v)}
                style={{ width:"100%", marginTop:16, background: verConjuntos ? alpha(T.pur,0.12) : "rgba(255,255,255,0.05)",
                  border:`2px solid ${verConjuntos ? "${alpha(T.pur,0.4)}" : "rgba(255,255,255,0.12)"}`,
                  borderRadius:14, color: verConjuntos ? T.pur : T.cr, fontWeight:900, fontSize:13.5,
                  padding:"10px 0", cursor:"pointer", fontFamily:"inherit" }}>
                {tx("🎭 Conjuntos completos")} {verConjuntos ? "▲" : "▼"}
              </button>
              {verConjuntos && (<div style={{ animation:"popIn .2s ease-out", marginTop:2 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {CONJUNTOS.map(c => {
                  const piezas = c.piezas.map(id => ACCESORIOS.find(a => a.id === id)).filter(Boolean);
                  const desbloq = piezas.filter(p => nivel >= p.nivel).length;
                  const completo = desbloq === piezas.length;
                  const puesto = completo && piezas.every(p => equipados.includes(p.id));
                  return (
                    <button key={c.id} onClick={() => equiparConjunto(c)}
                      style={{ ...btn(puesto), opacity: desbloq === 0 ? 0.4 : 1, textAlign:"left",
                        display:"flex", justifyContent:"space-between", alignItems:"center",
                        cursor: desbloq === 0 ? "not-allowed" : "pointer", padding:"9px 10px" }}>
                      <span style={{ fontSize:12.5 }}>{c.emoji} {tx(c.nombre)}</span>
                      <span style={{ fontSize:10.5, fontWeight:900,
                        color: completo ? T.au1 : T.t3 }}>
                        {desbloq}/{piezas.length}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize:11, color:T.t3, marginTop:6, marginBottom:4, fontStyle:"italic" }}>
                {tx("Tocar un conjunto equipa sus piezas desbloqueadas. Todas son combinables entre sets.")}
              </div>
              </div>)}

              {/* Reseteo a la oveja original */}
              <button onClick={resetear}
                style={{ width:"100%", marginTop:10, marginBottom:8, background:alpha(T.red,0.08),
                  border:`2px solid ${alpha(T.red,0.3)}`, borderRadius:13, color:"#FF8A8A",
                  fontWeight:900, fontSize:12.5, padding:"10px 0", cursor:"pointer",
                  fontFamily:"inherit" }}>
                {tx("↺ Restablecer oveja original")}
              </button>
                </div>

                {/* Footer fijo: el botón de aplicar queda SIEMPRE visible y por encima
                    del área segura de iOS (home indicator / barra inferior de Safari),
                    para que en iPhone no se corte y se pueda pulsar siempre. */}
                <div style={{ position:"sticky", bottom:0, zIndex:3, background:T.bg,
                  padding:"12px 18px calc(12px + env(safe-area-inset-bottom, 0px))",
                  borderTop:"1px solid rgba(255,255,255,0.08)",
                  boxShadow:"0 -10px 22px -10px rgba(0,0,0,0.55)" }}>
                  <button onClick={() => onCerrar()}
                    style={{ width:"100%", background:`linear-gradient(180deg,${T.g2},${T.g1})`,
                      border:"none", borderRadius:16, color:T.bg, fontWeight:900, fontSize:16,
                      padding:"14px 0", cursor:"pointer", fontFamily:"inherit", boxShadow:`0 4px 0 ${T.g3}` }}>
                    {tx("✓ Aplicar cambios")}
                  </button>
                </div>
              </div>
            </div>
          
  );
}

// ─── 🎉 Bienvenida de Bo (1ª vez): presentación y adopción con nombre propio ───
// ─── EL TUTORIAL INTERACTIVO (ago-2026) ──────────────────────────────────────
// Sustituye a BienvenidaBo: la adopción de Bo vive ahora en el paso 7 del alta
// conversacional, y el modal suelto desaparece del arranque (criterio 10).
//
// FASE A · AltaBo — alta conversacional estilo tutorial de videojuego: Bo habla
// en bocadillos, el usuario responde con inputs inline. Mismos campos que el
// formulario antiguo — ninguno nuevo (incluida la política de privacidad).
function AltaBo({lang, setLang, emailInicial, onVolver, onLogin, onCrear, css}){
  const EN = lang==='en';
  // En iOS no se pregunta el código de un amigo: daba el primer mes de Premium a mitad de precio, y
  // Apple no deja códigos que abaraten nada fuera de su compra (3.1.1, revisión del 4-nov-2026).
  // Allí el paso «codigo» solo admite el del gimnasio (SOC-…), que no cambia ni el plan ni el precio.
  const gym=ES_NATIVO?null:leerPendiente(lsGet('gbh:gimnasio',null));   // invitación comprobada en /gimnasios
  // Se mira una vez al abrir: si se leyera en cada pintada, guardar el código cambiaría los pasos a mitad del alta.
  const [socioPrevio]=React.useState(()=>!!leerPendiente(lsGet('gbh:socio',null),Date.now(),'SOC'));
  const PASOS=(gym||(ES_IOS_NATIVO&&socioPrevio))
    ? ['nombre','email','ti','medidas','entrenos','objetivo','plazo','bo','cierre']
    : ['nombre','email','ti','medidas','entrenos','objetivo','plazo','codigo','bo','cierre'];
  // 24-dic-2026: dos preguntas más (edad y entrenos) y una pantalla menos. Con ellas la cuenta nace
  // con sus calorías puestas y el tour no manda a nadie a rellenar otra vez lo que acaba de contestar.
  const [paso,setPaso]=React.useState(0);
  const [msgs,setMsgs]=React.useState([]);   // {de:'bo'|'yo', tx}
  const [dato,setDato]=React.useState({nombre:'',email:(emailInicial||''),altura:170,peso:'',sexo:null,edad:null,ent:null,objetivo:'',plazo:'',codigo:'',bo:'',privacidad:false});
  const [inputVal,setInputVal]=React.useState(emailInicial||'');
  const [err,setErr]=React.useState('');
  const [ocupado,setOcupado]=React.useState(false);
  const [cuentaExiste,setCuentaExiste]=React.useState(null); // {nombre,email}
  const finRef=React.useRef(null);
  // Las calorías con lo ya contestado: se enseñan antes de crear la cuenta. null si falta algo.
  const kcalDe=(d)=>calcularObjetivo({sex:d.sexo,height:String(d.altura),age:d.edad,ent:d.ent,goal:d.objetivo,currentW:parseFloat(d.peso),plazo:d.plazo},lang)?.res.target||null;
  const boDe=(p,d)=>{
    const n=(d.nombre||'').trim().split(' ')[0]||'';
    switch(p){
      case 'nombre':   return EN?'Hi! I\u2019m Bo, the GBH sheep. I\u2019ll walk you through this. What\u2019s your name? First and last name works best 😉'
                                :'¡Hola! Soy Bo, la oveja de GBH. Voy a acompañarte en esto. ¿Cómo te llamas? Mejor con nombre y apellido 😉';
      case 'email':    return EN?`Nice to meet you, ${n} 🐑 Your email? That\u2019s how you\u2019ll log in — no weird passwords.`
                                :`Encantado, ${n} 🐑 ¿Tu correo? Es con lo que entrarás — sin contraseñas raras.`;
      case 'ti':       return EN?'Now two taps so I can work out your calories: sex and age.'
                                :'Ahora dos toques para calcular tus calorías: sexo y edad.';
      case 'medidas':  return EN?'Your height and today\u2019s weight?':'¿Tu estatura y tu peso de hoy?';
      case 'objetivo': return EN?'Is there a weight you\u2019d like to reach? If you\u2019re not sure, we can leave it for later.'
                                :'¿Tienes un peso al que te gustaría llegar? Si no lo tienes claro, lo dejamos para luego.';
      case 'plazo':    return EN?'And how long would you like to take? Tap one and I\u2019ll tell you the pace.'
                                :'¿Y en cuánto tiempo te gustaría llegar? Toca uno y te digo el ritmo.';
      case 'entrenos': return EN?'How many times do you train per week?':'¿Cuántas veces entrenas a la semana?';
      case 'codigo':   return ES_IOS_NATIVO
        ? (EN?'Does your gym use GBH? If they gave you a code, drop it here. You enter it once and it can\u2019t be changed. If not, we just carry on.'
             :'¿Tu gimnasio usa GBH? Si te ha dado un código, ponlo aquí. Se pone una vez y no se puede cambiar. Si no, seguimos sin más.')
        : socioPrevio
        ? (EN?'Did someone invite you? If you have their code, drop it here and your first month of Premium is half price. If not, we just carry on.'
             :'¿Te ha invitado alguien? Si tienes su código, ponlo aquí y tu primer mes de Premium sale a mitad de precio. Si no, seguimos sin más.')
        : (EN?'Do you have a code? A friend\u2019s makes your first month of Premium half price. Your gym\u2019s links you to it: you enter it once and it can\u2019t be changed. If not, we just carry on.'
             :'¿Tienes un código? El de un amigo deja tu primer mes de Premium a mitad de precio. El de tu gimnasio te apunta a él: se pone una vez y no se puede cambiar. Si no, seguimos sin más.');
      case 'bo':       return EN?'One more thing: I need a name too. They call me Bo… but you\u2019re the boss.'
                                :'Una cosa más: yo también necesito nombre. Me llaman Bo… pero tú mandas.';
      case 'cierre':   return ES_IOS_NATIVO
                                ? (EN?'All set. These are your calories; the app starts from them.'
                                     :'Listo. Estas son tus calorías; la app parte de ellas.')
                                : gym
                                ? (EN?'All set. Your gym account is free, with no end date. Come in and let\u2019s set up your first week of meals.'
                                     :'Listo. Tu cuenta de gimnasio es gratis y sin plazo. Entra y montamos tu primera semana de comidas.')
                                : (EN?'All set. This week is on the house: 7 days of trial with the full Standard plan. Come in and let\u2019s set up your first week of meals.'
                                     :'Listo. Esta semana invita la casa: 7 días de prueba con todo el plan Estándar. Entra y montamos tu primera semana de comidas.');
      default: return '';
    }
  };
  // Primer bocadillo al montar
  React.useEffect(()=>{ setMsgs([{de:'bo',tx:boDe('nombre',dato)}]); // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  // El panel de respuesta va fijo abajo y mide distinto en cada paso: sin descontarlo, la pregunta nueva
  // quedaba tapada justo detrás de los botones (visto a 375 px el 24-dic-2026).
  const pieRef=React.useRef(null);
  const [altoPie,setAltoPie]=React.useState(0);
  React.useLayoutEffect(()=>{ setAltoPie(pieRef.current?pieRef.current.offsetHeight:0); },[paso,cuentaExiste,dato,lang]);
  React.useEffect(()=>{ try{ finRef.current&&finRef.current.scrollIntoView({behavior:'smooth',block:'end'}); }catch{} },[msgs,paso,err,cuentaExiste,altoPie]);
  // La flecha (y el atrás del móvil) deshace la última respuesta; solo en la primera pregunta se sale del
  // alta. Antes se salía siempre y había que volver a contestarlo todo.
  const previos=React.useRef([]);
  const socioAntes=React.useRef(lsGet('gbh:socio',null));   // el código de gimnasio, como estaba antes de esta respuesta
  const atras=()=>{
    if(ocupado) return;
    setErr('');
    if(cuentaExiste){ setCuentaExiste(null); return; }
    const a=previos.current.pop();
    if(!a){ onVolver(); return; }
    setPaso(a.paso); setMsgs(a.msgs); setDato(a.dato); setInputVal(a.inputVal); lsSet('gbh:socio',a.socio);
  };
  const avanza=(respuestaVisible, patchDato)=>{
    previos.current.push({paso,msgs,dato,inputVal,socio:socioAntes.current});
    socioAntes.current=lsGet('gbh:socio',null);
    const d={...dato,...patchDato}; setDato(d); setErr('');
    // Sin meta (o con la meta en su peso) no hay plazo que preguntar.
    const n=paso+(PASOS[paso+1]==='plazo'&&!pidePlazo(d.peso,d.objetivo)?2:1), sig=PASOS[n];
    setMsgs(m=>[...m,
      ...(respuestaVisible!=null?[{de:'yo',tx:respuestaVisible}]:[]),
      ...(sig?[{de:'bo',tx:boDe(sig,d)}]:[])]);
    setPaso(n); setInputVal('');
  };
  const enviarTexto=async()=>{
    const p=PASOS[paso]; const v=inputVal.trim();
    if(p==='nombre'){
      if(!v){ setErr(EN?'Tell me your name to continue':'Dime tu nombre para seguir'); return; }
      avanza(v,{nombre:v}); if(dato.email) setInputVal(dato.email); return;
    }
    if(p==='email'){
      const em=v.toLowerCase();
      if(!em.includes('@')||em.length<5){ setErr(EN?'That email doesn\u2019t look right':'Ese correo no parece válido'); return; }
      setOcupado(true);
      try{
        // Fase 2b: la RPC gbh_buscar_cuenta sustituye a la lectura abierta de profiles;
        // si no existiera (null) se cae al camino antiguo, que la Parte 2 cerrará.
        let r=await sbPinRpc("gbh_buscar_cuenta",{p_email:em});
        r = (r&&typeof r==="object"&&r.id) ? [r] : (r===null ? await sbReq("GET",`profiles?email=eq.${encodeURIComponent(em)}&select=id,name`) : []);
        if(Array.isArray(r)&&r.length){ setCuentaExiste({nombre:r[0].name||'',email:em}); setOcupado(false); return; }
      }catch{}
      setOcupado(false);
      avanza(em,{email:em}); return;
    }
    if(p==='medidas'){
      const w=parseFloat(v.replace(',','.'));
      if(isNaN(w)||w<20||w>300){ setErr(EN?'Enter your weight in kg (e.g. 75.5)':'Pon tu peso en kg (p. ej. 75,5)'); return; }
      avanza(`${dato.altura} cm · ${String(w).replace('.',EN?'.':',')} kg`,{peso:String(w)}); return;
    }
    if(p==='objetivo'){
      const g=parseFloat(v.replace(',','.'));
      if(isNaN(g)||g<20||g>300){ setErr(EN?'A weight in kg, or skip it':'Un peso en kg, o sáltalo'); return; }
      if(metaNoVale(g,{height_cm:dato.altura},parseFloat(dato.peso))==='bajo'){ const min=String(pesoMinimoSano(dato.altura)); setErr(EN?`For your height, a healthy weight starts at ${min} kg`:`Para tu altura, un peso sano empieza en ${min.replace('.',',')} kg`); return; }
      avanza(`${String(g).replace('.',EN?'.':',')} kg`,{objetivo:String(g),plazo:''}); return;
    }
    if(p==='codigo'){
      const soc=normalizarCodigo(v,'SOC');
      if(soc){
        if(ocupado) return;
        setOcupado(true);
        const r=await sbPinRpc("gbh_gimnasio_socio_ver",{p_codigo:soc});
        setOcupado(false);
        // null = sin red: se guarda igual y se comprueba al entrar. Un código que no existe se corrige aquí.
        if(r&&!r.ok){ setErr(textoMotivoSocio(r,EN)); return; }
        lsSet('gbh:socio',guardarPendiente(soc));
        avanza(r?.gimnasio?`🏋\uFE0F ${r.gimnasio}`:soc,{codigo:''}); return;
      }
      if(normalizarCodigo(v)){ setErr(textoMotivoSocio({motivo:'es_del_dueno'},EN)); return; }
      if(ES_IOS_NATIVO||/^\s*SOC/i.test(v)){ setErr(textoMotivoSocio({motivo:'no_existe'},EN)); return; }
      avanza(v.toUpperCase(),{codigo:v.toUpperCase()}); return;
    }
    if(p==='bo'){
      const nb=(v||'Bo').slice(0,12);
      avanza(nb,{bo:nb}); return;
    }
  };
  // Sexo y edad van juntos: al tener los dos se pasa solo, sin botón de continuar.
  const SEXOS=EN?['Man','Woman']:['Hombre','Mujer'];
  const tocarTi=(patch)=>{
    const d={...dato,...patch}; setDato(d); SFX.tap?.();
    if(d.sexo && d.edad!=null) avanza(`${d.sexo==='M'?SEXOS[0]:SEXOS[1]} · ${AGE_LABELS[d.edad]}`,patch);
  };
  const crear=async()=>{
    if(ocupado) return; setOcupado(true); setErr('');
    // El botón dice que se acepta la política: pulsarlo ES la aceptación.
    const e=await onCrear({...dato,privacidad:true});
    setOcupado(false);
    if(e) setErr(e);
  };
  const p=PASOS[paso];
  const inp2={width:'100%',boxSizing:'border-box',background:'rgba(255,255,255,0.07)',border:`2px solid ${T.bW}`,borderRadius:16,padding:'14px 16px',color:T.cr,fontSize:16,fontWeight:700,fontFamily:"'DM Sans',sans-serif",outline:'none'};
  const btnG={width:'100%',padding:'15px 18px',borderRadius:16,border:`3px solid ${T.g3}`,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:'#fff',fontSize:16,fontWeight:900,cursor:'pointer',boxShadow:`0 5px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"};
  const btnSec={background:'none',border:'1.5px solid rgba(255,255,255,0.18)',borderRadius:14,color:T.t2,fontSize:13,fontWeight:800,cursor:'pointer',padding:'11px 16px',fontFamily:"'Nunito',sans-serif"};
  return(
    <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:'100vh',maxWidth:420,margin:'0 auto',display:'flex',flexDirection:'column',color:T.t1}}>
      <style>{css}</style>
      {/* Cabecera: volver + progreso + idioma */}
      <div style={{position:'sticky',top:0,zIndex:20,background:'rgba(10,26,8,0.95)',padding:'12px 14px 10px',borderBottom:'1px solid rgba(255,255,255,0.06)'}}>
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:9}}>
          <Atras nivel={NIVEL_VISTA} cerrar={atras}/>
          <button onClick={atras} aria-label={EN?'Back':'Volver'} style={{background:'none',border:'none',color:T.t2,fontSize:20,cursor:'pointer',padding:'8px 12px',margin:'-8px 0 -8px -8px',lineHeight:1}}>←</button>
          <div style={{flex:1,fontWeight:900,fontSize:14,color:T.g2}}>{EN?'Sign-up with Bo':'Tu alta con Bo'} 🐑</div>
          {[{code:'es',flag:'🇪🇸'},{code:'en',flag:'🇬🇧'}].map(({code,flag})=>(
            <button key={code} onClick={()=>{ lsSet('gbh:lang',code); setLang(code); }}
              style={{fontSize:16,background:lang===code?'rgba(45,155,90,0.2)':'rgba(255,255,255,0.08)',
                border:`2px solid ${lang===code?T.g1:'rgba(255,255,255,0.15)'}`,borderRadius:9,padding:'2px 6px',cursor:'pointer'}}>
              {flag}
            </button>
          ))}
        </div>
        <div style={{height:7,borderRadius:5,background:'rgba(255,255,255,0.10)',overflow:'hidden'}}>
          <div style={{height:'100%',width:`${Math.round(paso/(PASOS.length-1)*100)}%`,borderRadius:5,background:`linear-gradient(90deg,${T.g1},${T.g2})`,transition:'width 0.35s'}}/>
        </div>
      </div>
      {/* Chat */}
      <div style={{flex:1,padding:`16px 14px ${altoPie+16}px`}}>
        {msgs.map((m,i)=>m.de==='bo'?(
          <div key={i} style={{display:'flex',gap:9,alignItems:'flex-end',marginBottom:12,animation:'scaleIn 0.25s'}}>
            <div style={{flexShrink:0}}><Sheep estado="feliz" equipados={[]} color="blanca" size={44}/></div>
            <div style={{background:'linear-gradient(180deg,#1d3a14,#142a0e)',border:`1.5px solid ${T.bG}`,borderRadius:'18px 18px 18px 6px',padding:'11px 14px',maxWidth:'78%',fontSize:14,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55}}>
              {m.tx}
            </div>
          </div>
        ):(
          <div key={i} style={{display:'flex',justifyContent:'flex-end',marginBottom:12,animation:'scaleIn 0.25s'}}>
            <div style={{background:'rgba(45,155,90,0.16)',border:`1.5px solid ${T.g1}`,borderRadius:'18px 18px 6px 18px',padding:'11px 14px',maxWidth:'78%',fontSize:14,fontWeight:800,color:T.g2,fontFamily:"'DM Sans',sans-serif"}}>
              {m.tx}
            </div>
          </div>
        ))}
        {cuentaExiste&&(
          <div style={{background:'rgba(45,155,90,0.10)',border:`1.5px solid ${T.g3}`,borderRadius:16,padding:'14px 16px',marginBottom:12}}>
            <div style={{fontSize:13.5,fontWeight:900,color:T.g2,marginBottom:4}}>
              {EN?`We already know each other${cuentaExiste.nombre?`, ${cuentaExiste.nombre.split(' ')[0]}`:''}! 👋`
                 :`¡Ya nos conocemos${cuentaExiste.nombre?`, ${cuentaExiste.nombre.split(' ')[0]}`:''}! 👋`}
            </div>
            <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:12}}>
              {EN?'That email already has a GBH account. Log in and everything will be right where you left it.'
                 :'Ese correo ya tiene cuenta en GBH. Entra con él y todo estará donde lo dejaste.'}
            </div>
            <button onClick={()=>onLogin(cuentaExiste.email)} style={btnG}>{EN?'Log in to my account':'Entrar con mi cuenta'}</button>
            <button onClick={()=>setCuentaExiste(null)} style={{...btnSec,width:'100%',marginTop:8}}>{EN?'Use another email':'Usar otro correo'}</button>
          </div>
        )}
        {err&&(
          <div style={{background:'rgba(255,75,75,0.12)',border:'1.5px solid rgba(255,75,75,0.4)',borderRadius:12,padding:'9px 13px',marginBottom:12,fontSize:12,color:'#FF8080',fontFamily:"'DM Sans',sans-serif"}}>
            ⚠️ {err}
          </div>
        )}
        <div ref={finRef} style={{scrollMarginBottom:altoPie+12}}/>
      </div>
      {/* Zona de respuesta inline (fija abajo) */}
      {!cuentaExiste&&(
      <div ref={pieRef} style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:420,background:'rgba(8,18,8,0.97)',borderTop:`2px solid ${T.bW}`,padding:'14px 14px calc(14px + env(safe-area-inset-bottom))',boxSizing:'border-box',zIndex:30}}>
        {(p==='nombre'||p==='bo')&&(<>
          <input value={inputVal} onChange={e=>setInputVal(e.target.value)} maxLength={p==='bo'?12:60}
            onKeyDown={e=>e.key==='Enter'&&enviarTexto()} autoFocus
            placeholder={p==='bo'?(EN?'Your sheep\u2019s name (Bo?)':'Nombre de tu oveja (¿Bo?)'):(EN?'First and last name':'Nombre y apellido')}
            style={{...inp2,marginBottom:10}}/>
          <div style={{display:'flex',gap:8}}>
            {p==='bo'&&<button onClick={()=>avanza('Bo 🐑',{bo:'Bo'})} style={btnSec}>{EN?'Keep "Bo"':'Se queda «Bo»'}</button>}
            <button onClick={enviarTexto} style={{...btnG,flex:1}}>{EN?'Continue':'Continuar'} →</button>
          </div>
        </>)}
        {p==='email'&&(<>
          <input type="email" value={inputVal} onChange={e=>setInputVal(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&enviarTexto()} autoFocus placeholder={EN?'you@email.com':'tu@correo.com'}
            style={{...inp2,marginBottom:10}}/>
          <button onClick={enviarTexto} disabled={ocupado} style={{...btnG,opacity:ocupado?0.6:1}}>{ocupado?(EN?'Checking…':'Comprobando…'):(EN?'Continue':'Continuar')+' →'}</button>
        </>)}
        {p==='ti'&&(<>
          <div style={{display:'flex',gap:10,marginBottom:14}}>
            {[{v:'M',l:SEXOS[0],c:'#64B5F6'},{v:'F',l:SEXOS[1],c:'#F48FB1'}].map(({v,l,c})=>(
              <button key={v} data-sexo={v} aria-pressed={dato.sexo===v} onClick={()=>tocarTi({sexo:v})}
                style={{flex:1,minHeight:52,borderRadius:16,border:`2.5px solid ${c}`,background:dato.sexo===v?c:`${c}22`,color:dato.sexo===v?'#0a1a08':c,fontSize:16,fontWeight:900,cursor:'pointer',fontFamily:"'Nunito',sans-serif"}}>
                {l}
              </button>
            ))}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>
            {AGE_LABELS.map((l,i)=>(
              <button key={l} data-edad={i} aria-pressed={dato.edad===i} onClick={()=>tocarTi({edad:i})}
                style={{minHeight:48,borderRadius:14,border:`2px solid ${dato.edad===i?T.g1:'rgba(255,255,255,0.14)'}`,background:dato.edad===i?'rgba(45,155,90,0.25)':'rgba(255,255,255,0.05)',color:dato.edad===i?T.g2:T.cr,fontSize:15,fontWeight:900,cursor:'pointer',fontFamily:"'Nunito',sans-serif"}}>
                {l}
              </button>
            ))}
          </div>
        </>)}
        {p==='entrenos'&&<BotonesEntrenos valor={dato.ent} lang={lang}
          onElegir={n=>{ SFX.tap?.(); avanza(textoEntrenos({ent:n},lang),{ent:n}); }}/>}
        {p==='medidas'&&(<>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:4}}>
            <span style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{EN?'Height':'Estatura'}</span>
            <div style={{display:'flex',alignItems:'baseline',gap:4}}>
              <span style={{fontSize:34,fontWeight:900,color:T.g2,lineHeight:1}}>{dato.altura}</span>
              <span style={{fontSize:15,color:T.t2,fontWeight:700}}>cm</span>
            </div>
          </div>
          <input type="range" className="gbh-slider" min={140} max={220} step={1} value={dato.altura}
            onChange={e=>setDato(d=>({...d,altura:Number(e.target.value)}))}/>
          <div style={{height:12}}/>
        </>)}
        {(p==='medidas'||p==='objetivo')&&(<>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
            <input type="number" inputMode="decimal" value={inputVal} onChange={e=>setInputVal(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&enviarTexto()} autoFocus={p==='objetivo'} key={p} aria-label={p==='medidas'?(EN?'Current weight in kg':'Peso actual en kg'):(EN?'Target weight in kg':'Peso objetivo en kg')} placeholder={p==='medidas'?(EN?'Your weight':'Tu peso'):(EN?'Target weight':'Peso objetivo')} step="0.1" min="20" max="300"
              style={{...inp2,flex:1}}/>
            <span style={{color:T.t2,fontSize:15,fontWeight:700,flexShrink:0}}>kg</span>
          </div>
          <div style={{display:'flex',gap:8}}>
            {p==='objetivo'&&<button onClick={()=>avanza(EN?'I\u2019ll decide later':'Lo decido luego',{objetivo:'',plazo:''})} style={btnSec}>{EN?'Later':'Para luego'}</button>}
            <button onClick={enviarTexto} style={{...btnG,flex:1}}>{EN?'Continue':'Continuar'} →</button>
          </div>
        </>)}
        {p==='plazo'&&(<>
          <EligePlazo peso={dato.peso} meta={dato.objetivo} dias={dato.plazo} sexo={dato.sexo} lang={lang}
            tdee={calcularObjetivo({sex:dato.sexo,height:String(dato.altura),age:dato.edad,ent:dato.ent,goal:'',currentW:parseFloat(dato.peso)},lang)?.res.tdee}
            onElegir={d=>{setDato(x=>({...x,plazo:d}));SFX.tap?.();}} onMeta={m=>setDato(x=>({...x,objetivo:String(m)}))}/>
          <button disabled={!plazoValido(dato.plazo)} onClick={()=>avanza(`${textoKg(dato.objetivo,lang)} kg · ${textoPlazo(dato.plazo,lang)}`,{})}
            style={{...btnG,marginTop:12,...(plazoValido(dato.plazo)?{}:{opacity:0.4,cursor:'not-allowed'})}}>{EN?'Continue →':'Continuar →'}</button>
        </>)}
        {p==='codigo'&&(<>
          <input value={inputVal} onChange={e=>setInputVal(e.target.value.toUpperCase())} maxLength={16}
            onKeyDown={e=>e.key==='Enter'&&inputVal.trim()&&!ocupado&&enviarTexto()} placeholder={ES_IOS_NATIVO?"SOC-XXXXXXXX":socioPrevio?"GBH-XXXXX":(EN?"GBH-… or SOC-…":"GBH-… o SOC-…")} autoCapitalize="characters"
            style={{...inp2,marginBottom:10}}/>
          <div style={{display:'flex',gap:8}}>
            <button onClick={()=>avanza(EN?'No code':'Sin código',{codigo:''})} style={btnSec}>{EN?'I don\u2019t have one':'No tengo'}</button>
            <button onClick={enviarTexto} disabled={!inputVal.trim()||ocupado} style={{...btnG,flex:1,opacity:inputVal.trim()&&!ocupado?1:0.5}}>{EN?'Apply code':'Aplicar código'} →</button>
          </div>
        </>)}
        {p==='cierre'&&(<>
          {kcalDe(dato)&&(
            <div data-alta-kcal style={{textAlign:'center',marginBottom:12,animation:'scaleIn 0.4s'}}>
              <div style={{fontSize:44,fontWeight:900,color:T.g2,lineHeight:1,fontFamily:"'Nunito',sans-serif"}}>{kcalDe(dato)}</div>
              <div style={{fontSize:14,color:T.t2,fontWeight:700,marginTop:4}}>{EN?'kcal a day':'kcal al día'}</div>
            </div>
          )}
          <button onClick={crear} disabled={ocupado} style={{...btnG,opacity:ocupado?0.6:1}}>
            {ocupado?(EN?'Creating your account…':'Creando tu cuenta…'):(EN?'Accept and create my account 🐑':'Aceptar y crear mi cuenta 🐑')}
          </button>
          <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginTop:12,textAlign:'center'}}>
            {EN?<span>By tapping it you accept the <span onClick={()=>window.open(GBH_PRIVACY_URL,'_blank','noopener')} style={{color:T.g2,fontWeight:700,textDecoration:'underline',cursor:'pointer'}}>privacy policy</span> and how it handles your data.</span>
               :<span>Al pulsarlo aceptas la <span onClick={()=>window.open(GBH_PRIVACY_URL,'_blank','noopener')} style={{color:T.g2,fontWeight:700,textDecoration:'underline',cursor:'pointer'}}>política de privacidad</span> y cómo se tratan tus datos.</span>}
          </div>
        </>)}
      </div>)}
    </div>
  );
}

// FASE B · TutorialOverlay — spotlight: fondo oscurecido (0.72, la convención de
// los overlays existentes), la zona a tocar iluminada y ÚNICA interactiva,
// bocadillo de Bo anclado cerca y «Saltar tutorial» siempre visible.
const TUTO_Z = 9400;
// `targetSel` admite varios objetivos separados por «|»: se ilumina el primero que esté en pantalla, así
// cada toque lleva al siguiente sin buscar. `texto` puede ser un objeto {objetivo: frase, _: por defecto}.
// `accion` = {en: objetivo, tx, fn}: botón dentro del bocadillo solo cuando se ilumina ese objetivo.
// Con un elemento [data-tuto-pausa] abierto (una hoja, un diálogo) el tour se quita de en medio.
function TutorialOverlay({targetSel, texto, onSkip, onNext, accion=null, lang, boNombre, avatar, children}){
  const EN=lang==='en';
  const [rect,setRect]=React.useState(null);
  const [cual,setCual]=React.useState(null);
  const [pausa,setPausa]=React.useState(false);
  const frase=texto&&typeof texto==='object'?(texto[cual]||texto._):texto;
  const pulsar=accion&&accion.en===cual?accion:null;
  // El bocadillo se APARTA para no tapar el formulario (p. ej. el botón
  // Calcular del objetivo): en pasos de ACCIÓN (sin «Siguiente» y sin selector
  // dentro del bocadillo), el primer toque del usuario en la zona iluminada lo
  // encoge a una ficha de Bo; tocándola se vuelve a leer. También hay botón
  // manual (▾) para esconderlo cuando se quiera.
  const [mini,setMini]=React.useState(false);
  const bubbleRef=React.useRef(null);
  React.useEffect(()=>{ setMini(false); },[targetSel,frase]);
  React.useEffect(()=>{
    if(onNext||children) return;
    const h=(e)=>{ try{ if(bubbleRef.current&&bubbleRef.current.contains(e.target)) return; }catch{} setMini(true); };
    document.addEventListener('pointerdown',h,true);
    return ()=>document.removeEventListener('pointerdown',h,true);
  },[onNext,children,targetSel]);
  React.useEffect(()=>{
    let vivo=true, scrolleado=null;
    const claves=targetSel?targetSel.split('|'):[];
    const medir=()=>{
      if(!vivo) return;
      setPausa(!!document.querySelector('[data-tuto-pausa]'));
      let el=null, clave=null;
      for(const k of claves){ el=document.querySelector(`[data-tuto="${k}"]`); if(el){ clave=k; break; } }
      setCual(clave);
      if(el){
        const r=el.getBoundingClientRect();
        if(scrolleado!==clave&&(r.top<70||r.bottom>window.innerHeight-110)){
          scrolleado=clave;
          try{ el.scrollIntoView({block:r.height>window.innerHeight*0.55?'start':'center',behavior:'smooth'}); }catch{}
        }
        const y=Math.max(0,r.top-6), fin=Math.min(window.innerHeight,r.bottom+6);
        setRect({x:Math.max(0,r.left-6),y,w:Math.min(window.innerWidth,r.width+12),h:Math.max(0,fin-y)});
      } else setRect(null);
    };
    medir();
    const id=setInterval(medir,350);
    window.addEventListener('resize',medir);
    window.addEventListener('scroll',medir,true);
    return ()=>{vivo=false;clearInterval(id);window.removeEventListener('resize',medir);window.removeEventListener('scroll',medir,true);};
  },[targetSel]);
  if(pausa) return null;
  const H=typeof window!=='undefined'?window.innerHeight:800;
  const zonaGrande=rect&&rect.h>H*0.55;
  const bubbleAbajo=rect&&!zonaGrande&&(rect.y+rect.h+240<H);
  const bubbleSt = !rect||zonaGrande
    ? {position:'fixed',left:'50%',transform:'translateX(-50%)',bottom:96,width:'calc(100% - 28px)',maxWidth:392}
    : bubbleAbajo
      ? {position:'fixed',left:'50%',transform:'translateX(-50%)',top:rect.y+rect.h+14,width:'calc(100% - 28px)',maxWidth:392}
      : {position:'fixed',left:'50%',transform:'translate(-50%,-100%)',top:Math.max(70,rect.y-14),width:'calc(100% - 28px)',maxWidth:392};
  return(<>
    {/* Oscurecido + recorte del objetivo */}
    {rect
      ? (<>
          <div style={{position:'fixed',left:rect.x,top:rect.y,width:rect.w,height:rect.h,borderRadius:18,
            boxShadow:'0 0 0 200vmax rgba(0,0,0,0.72)',pointerEvents:'none',zIndex:TUTO_Z,transition:'all 0.25s ease'}}/>
          {/* Bloqueadores: fuera del recorte NADA es interactivo */}
          <div style={{position:'fixed',left:0,top:0,right:0,height:rect.y,zIndex:TUTO_Z,pointerEvents:'auto'}}/>
          <div style={{position:'fixed',left:0,top:rect.y+rect.h,right:0,bottom:0,zIndex:TUTO_Z,pointerEvents:'auto'}}/>
          <div style={{position:'fixed',left:0,top:rect.y,width:rect.x,height:rect.h,zIndex:TUTO_Z,pointerEvents:'auto'}}/>
          <div style={{position:'fixed',left:rect.x+rect.w,top:rect.y,right:0,height:rect.h,zIndex:TUTO_Z,pointerEvents:'auto'}}/>
        </>)
      : (<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.72)',zIndex:TUTO_Z,pointerEvents:'auto'}}/>)}
    {/* La barra de pestañas queda SIEMPRE bloqueada: el tour cambia de pestaña él solo */}
    <div style={{position:'fixed',left:0,right:0,bottom:0,height:78,zIndex:TUTO_Z+1,pointerEvents:'auto'}}/>
    {/* Saltar tutorial — visible y discreto en todo momento */}
    <button onClick={onSkip} style={{position:'fixed',top:14,right:14,zIndex:TUTO_Z+3,
      background:'rgba(0,0,0,0.5)',border:'1px solid rgba(255,255,255,0.25)',borderRadius:20,
      color:'rgba(255,255,255,0.8)',fontSize:11.5,fontWeight:800,cursor:'pointer',padding:'7px 13px',
      fontFamily:"'Nunito',sans-serif"}}>
      {EN?'Skip tutorial':'Saltar tutorial'} ✕
    </button>
    {/* Bocadillo de Bo — o su ficha cuando está apartado */}
    {mini?(
      <button onClick={()=>setMini(false)} aria-label={EN?'Read Bo again':'Volver a leer a Bo'}
        style={{position:'fixed',left:12,bottom:96,zIndex:TUTO_Z+2,display:'flex',alignItems:'center',gap:8,
          background:'linear-gradient(180deg,#1d3a14,#142a0e)',border:`2px solid ${T.g1}`,borderRadius:26,
          padding:'6px 13px 6px 7px',cursor:'pointer',boxShadow:'0 6px 20px rgba(0,0,0,0.55)',
          animation:'scaleIn 0.25s'}}>
        <div style={{transform:'scale(0.82)',transformOrigin:'center'}}>{avatar}</div>
        <span style={{fontSize:12,fontWeight:900,color:T.g2,fontFamily:"'Nunito',sans-serif"}}>💬 {boNombre||'Bo'}</span>
      </button>
    ):(
    <div ref={bubbleRef} style={{...bubbleSt,zIndex:TUTO_Z+2,background:'linear-gradient(180deg,#1d3a14,#142a0e)',
      border:`2px solid ${T.g1}`,borderRadius:20,padding:'14px 16px',boxSizing:'border-box',
      boxShadow:'0 12px 44px rgba(0,0,0,0.6)',animation:'scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1)'}}>
      <div style={{display:'flex',gap:10,alignItems:'flex-start'}}>
        <div style={{flexShrink:0}}>{avatar}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:11,fontWeight:900,color:T.g2,marginBottom:3,fontFamily:"'Nunito',sans-serif"}}>🐑 {boNombre||'Bo'}</div>
          <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,whiteSpace:'pre-wrap'}}>{frase}</div>
        </div>
        {!onNext&&(
          <button onClick={()=>setMini(true)} aria-label={EN?'Tuck Bo away':'Apartar a Bo'}
            style={{flexShrink:0,width:26,height:26,borderRadius:9,border:'1.5px solid rgba(255,255,255,0.2)',
              background:'rgba(0,0,0,0.3)',color:T.t2,fontSize:13,cursor:'pointer',lineHeight:1,
              display:'flex',alignItems:'center',justifyContent:'center',padding:0}}>▾</button>
        )}
      </div>
      {children}
      {(onNext||pulsar)&&(
        <button onClick={onNext||pulsar.fn} style={{width:'100%',marginTop:12,padding:'12px 0',borderRadius:14,
          border:`2.5px solid ${T.g3}`,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:'#fff',
          fontSize:14.5,fontWeight:900,cursor:'pointer',boxShadow:`0 4px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"}}>
          {pulsar&&!onNext?pulsar.tx:(EN?'Next':'Siguiente')} →
        </button>
      )}
    </div>
    )}
  </>);
}

// B9 · Cierre — celebración a pantalla completa con la mascota personalizada y
// el resumen de lo YA HECHO. Los artefactos creados en el tour permanecen.
// `hecho` = lo que de verdad ha hecho en el tour: antes decía «semana creada» aunque hubiera fallado.
function TutoCierre({nombre, boNombre, boColor, boEquipados, lang, onFin, kcal=null, hecho={}, dueno=false, sinPrueba=false, meta=null}){
  const EN=lang==='en';
  const n=(nombre||'').split(' ')[0];
  const hechos=[
    kcal && (EN?`Your goal: ${kcal} kcal a day`:`Tu objetivo: ${kcal} kcal al día`),
    hecho.semana && (EN?'Your week of meals, created':'Tu semana de comidas, creada'),
    hecho.comida && (EN?'First meal, logged':'Primera comida, registrada'),
  ].filter(Boolean);
  return(
    <div style={{position:'fixed',inset:0,background:'radial-gradient(ellipse at top,#1A3A10,#0A1A08)',zIndex:TUTO_Z+5,
      display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'28px 22px',textAlign:'center'}}>
      {/* el <style> del componente principal ya está montado bajo esta pantalla */}
      <div style={{animation:'scaleIn 0.5s cubic-bezier(0.34,1.56,0.64,1)'}}>
        <Sheep estado="feliz" equipados={boEquipados||[]} color={boColor||'blanca'} size={175}/>
      </div>
      <div style={{fontSize:24,fontWeight:900,color:'#fff',margin:'14px 0 6px',fontFamily:"'Nunito',sans-serif",textShadow:'0 2px 12px rgba(0,0,0,0.5)'}}>
        {EN?`That\u2019s everything, ${n}!`:`¡Pues ya está todo, ${n}!`}
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:8,margin:'12px 0 6px',width:'100%',maxWidth:320}}>
        {hechos.map((h,i)=>(
          <div key={i} style={{display:'flex',alignItems:'center',gap:10,background:'rgba(45,155,90,0.10)',
            border:`1.5px solid ${T.bG}`,borderRadius:14,padding:'11px 14px',
            animation:`slideInLeft 0.4s ${0.15+i*0.12}s both cubic-bezier(0.34,1.12,0.64,1)`}}>
            <span style={{fontSize:17}}>✅</span>
            <span style={{fontSize:13.5,fontWeight:800,color:T.t1,fontFamily:"'DM Sans',sans-serif"}}>{h}</span>
          </div>
        ))}
      </div>
      <div style={{fontSize:14,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,margin:'8px 0 18px',maxWidth:310}}>
        {dueno?(EN?'Your account is free, with no end date.':'Tu cuenta es gratis y sin plazo.')
          :sinPrueba?(EN?'See you tomorrow.':'Nos vemos mañana.')
          :(EN?'This week is on the house.':'Esta semana invita la casa.')}
        {!meta&&<><br/><b style={{color:T.t1}}>{EN?'How many days in a row will you go for? 🔥':'¿A cuántos días seguidos vas a por ello? 🔥'}</b></>}
      </div>
      {!meta&&(
        <div style={{display:'flex',gap:8,width:'100%',maxWidth:320,marginBottom:12}}>
          {METAS_RACHA.map(nm=>(
            <button key={nm} data-meta={nm} onClick={()=>onFin(nm)}
              style={{flex:1,minHeight:64,borderRadius:16,border:`3px solid ${T.g3}`,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:'#fff',fontWeight:900,fontSize:21,lineHeight:1.1,cursor:'pointer',boxShadow:`0 5px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"}}>
              {nm}<div style={{fontSize:12,fontWeight:800}}>{EN?'days':'días'}</div>
            </button>
          ))}
        </div>
      )}
      <button onClick={()=>onFin()} style={meta?{width:'100%',maxWidth:320,padding:'17px 20px',borderRadius:18,
        border:`3px solid ${T.g3}`,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:'#fff',
        fontSize:17,fontWeight:900,cursor:'pointer',boxShadow:`0 6px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"}
        :{background:'none',border:'none',color:T.t2,fontSize:14,fontWeight:800,padding:'12px 20px',cursor:'pointer',fontFamily:"'Nunito',sans-serif"}}>
        {meta?(EN?'Let\u2019s do this! 🐑':'¡A por ello! 🐑'):(EN?'Not now':'Ahora no')}
      </button>
    </div>
  );
}

// Máquina de estados del tour (persistencia: localStorage gbh:tuto:{profileId})
// 24-dic-2026: de 19 pasos a los que llevan a comer con el plan (generar, abrir receta, marcar la
// comida, ver la compra). Lo demás se descubre usando la app: cada paso de más era gente que saltaba.
//   · Con plan:  B3_generar → B4_receta → B4_comida → B4_lista → B4_compra → (dueño: BA_socios) → B9_cierre
//   · iOS sin plan (tutoSinPlan): B1_agua → B6_recetas → B9_cierre
//   · B2_objetivo solo si la cuenta no tiene calorías; B6_recetas también si el plan no se generó.
const TUTO_ORDEN=['B1_agua','B2_objetivo','B3_generar','B4_receta','B4_comida','B4_lista','B4_compra','B6_recetas','BA_socios','B9_cierre'];
// Pasos del tour anterior guardados en un móvil → dónde seguir en este.
const tutoClave=(v)=>{
  if(typeof v!=='string') return null;
  if(v==='B4_compra') return 'B4_lista';   // al volver a entrar, la lista está cerrada
  if(TUTO_ORDEN.includes(v)) return v;
  if(/^B[123]_/.test(v)) return v==='B3_listo'?'B4_receta':'B2_objetivo';
  if(v==='B4_info') return 'B4_comida';
  return /^B[5-8]_/.test(v)?'B9_cierre':null;
};

// ─── AvatarDisplay usa directamente el Mascot SVG ──────────────────────────
function AvatarDisplay({expr="idle", size=200}){
  return <Mascot expr={expr} size={size}/>;
}


// ─── Mascot vectorial de Bo (v2) — cuernos y orejas delante de la lana, ─────
// ─── volumen por degradado, id único por instancia, 7 expresiones ──────────
function Mascot({expr="idle",size=200}){
  // Un id único por instancia: si dos Mascot comparten los ids de los
  // degradados, el segundo pisa al primero y uno de los dos sale plano.
  const idRef=useRef(null);
  if(!idRef.current) idRef.current="bo"+Math.random().toString(36).slice(2,7);
  const u=idRef.current;
  const aura={idle:false,happy:false,excited:true,celebrating:true,sad:false,sleeping:false,legend:true};
  const glow=aura[expr];
  const EY="#1A1414",SH="#FFFFFF",BL="#FF9999",TE="#64B5F6",MO="#4A2A18",GD="#FFD700",GD2="#FFA000";

  const Defs=()=>(<>
<radialGradient id={`lana${u}`} cx="34%" cy="26%" r="78%">
<stop offset="0%" stopColor="#8ADC90"/><stop offset="55%" stopColor="#4CAF50"/>
<stop offset="100%" stopColor="#2C7A33"/></radialGradient>
<radialGradient id={`bulto${u}`} cx="34%" cy="28%" r="72%">
<stop offset="0%" stopColor="#98E69E"/><stop offset="100%" stopColor="#54B958"/></radialGradient>
<radialGradient id={`cara${u}`} cx="38%" cy="30%" r="74%">
<stop offset="0%" stopColor="#BCEDB6"/><stop offset="65%" stopColor="#84CE88"/>
<stop offset="100%" stopColor="#5CAA62"/></radialGradient>
<radialGradient id={`hoc${u}`} cx="38%" cy="28%" r="80%">
<stop offset="0%" stopColor="#EAF6D6"/><stop offset="100%" stopColor="#C2E3AB"/></radialGradient>
<linearGradient id={`cuer${u}`} x1="0" y1="0" x2="0.9" y2="1">
<stop offset="0%" stopColor="#DCBB84"/><stop offset="45%" stopColor="#A07848"/>
<stop offset="100%" stopColor="#63421F"/></linearGradient>
<radialGradient id={`orej${u}`} cx="40%" cy="25%" r="80%">
<stop offset="0%" stopColor="#57BC5B"/><stop offset="100%" stopColor="#2E7D34"/></radialGradient>
<linearGradient id={`nar${u}`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#A87A4C"/><stop offset="100%" stopColor="#6B4526"/></linearGradient>
<linearGradient id={`oro${u}`} x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stopColor="#FFE47A"/><stop offset="55%" stopColor="#FFD700"/>
<stop offset="100%" stopColor="#FFA000"/></linearGradient>
<linearGradient id={`gorro${u}`} x1="0" y1="0" x2="0.6" y2="1">
<stop offset="0%" stopColor="#A9B6C4"/><stop offset="100%" stopColor="#5D6C7C"/></linearGradient>
<filter id={`b1${u}`} x="-30%" y="-30%" width="160%" height="160%">
<feGaussianBlur stdDeviation="1.1"/></filter>
<filter id={`b2${u}`} x="-40%" y="-40%" width="180%" height="180%">
<feGaussianBlur stdDeviation="2.1"/></filter>
<clipPath id={`cc${u}`}><ellipse cx="24" cy="32.5" rx="13.4" ry="12.4"/></clipPath>
</>);

  const Body=()=>(<g><ellipse cx="24" cy="46.8" rx="14" ry="2.4" fill="#08240F" opacity=".25" filter={`url(#b1${u})`}/><circle cx="24" cy="31" r="19" fill={`url(#lana${u})`}/><circle cx="11" cy="19" r="8.4" fill={`url(#bulto${u})`}/><circle cx="24" cy="15.4" r="9.2" fill={`url(#bulto${u})`}/><circle cx="37" cy="19" r="8.4" fill={`url(#bulto${u})`}/><circle cx="5.8" cy="29" r="6.4" fill={`url(#bulto${u})`}/><circle cx="42.2" cy="29" r="6.4" fill={`url(#bulto${u})`}/><circle cx="12" cy="41.6" r="6.8" fill={`url(#bulto${u})`}/><circle cx="24" cy="44.6" r="7.6" fill={`url(#bulto${u})`}/><circle cx="36" cy="41.6" r="6.8" fill={`url(#bulto${u})`}/><ellipse cx="24" cy="45" rx="17" ry="6.5" fill="#26702C" opacity=".30" filter={`url(#b2${u})`}/><ellipse cx="14.5" cy="16.5" rx="7.5" ry="5" fill="#FFFFFF" opacity=".22" filter={`url(#b2${u})`}/><path d="M8 27.5 C6.2 24 8.6 20.4 11.6 21" stroke="#2A6B30" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity=".7"/><path d="M40 27.5 C41.8 24 39.4 20.4 36.4 21" stroke="#2A6B30" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity=".7"/><path d="M20 12.4 C20.6 8.8 25.4 8 27 11" stroke="#2A6B30" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".55"/><ellipse cx="24" cy="32.5" rx="13.4" ry="12.4" fill={`url(#cara${u})`}/><g clipPath={`url(#cc${u})`}><ellipse cx="24" cy="19.5" rx="14.5" ry="7.5" fill="#3E8F45" opacity=".45" filter={`url(#b2${u})`}/></g><ellipse cx="24" cy="38.2" rx="8.4" ry="5.8" fill={`url(#hoc${u})`}/><path d="M20.6 34.2 h6.8 a2.4 2.4 0 0 1 2.3 2.5 c0 2 -2.5 3.4 -5.7 3.4 s-5.7 -1.4 -5.7 -3.4 a2.4 2.4 0 0 1 2.3 -2.5Z" fill={`url(#nar${u})`}/><ellipse cx="21.6" cy="37.1" rx="1" ry="1.3" fill="#3B2411" opacity=".65"/><ellipse cx="26.4" cy="37.1" rx="1" ry="1.3" fill="#3B2411" opacity=".65"/><ellipse cx="22.2" cy="35.2" rx="2" ry="1" fill="#FFFFFF" opacity=".30"/><g transform="rotate(-22 4.6 34)"><ellipse cx="4.6" cy="34" rx="4.2" ry="6.8" fill={`url(#orej${u})`}/><ellipse cx="4.6" cy="34.8" rx="2.1" ry="4.2" fill="#FF9999" opacity=".45"/></g><g transform="rotate(22 43.4 34)"><ellipse cx="43.4" cy="34" rx="4.2" ry="6.8" fill={`url(#orej${u})`}/><ellipse cx="43.4" cy="34.8" rx="2.1" ry="4.2" fill="#FF9999" opacity=".45"/></g><path d="M17.5 10.5 C9.5 5.5 1.8 10 2.2 18 C2.6 25.4 8.4 29.4 13.2 27.6 C9.2 26.2 6.2 22.4 6.4 18 C6.7 12.6 12 9.6 16.2 13Z" fill={`url(#cuer${u})`}/><path d="M16.6 11.6 C9.6 7.6 3.4 11.4 3.2 17.6" stroke="#E8CB9B" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".75"/><path d="M6.8 13.6 C9.4 12 12.4 12.2 14.6 13.8" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".55"/><path d="M4.2 18.6 C6.4 17.6 8.6 18.2 10 19.8" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".55"/><path d="M5.6 23.4 C7.4 22.8 9.4 23.6 10.6 25" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".5"/><g transform="translate(48,0) scale(-1,1)"><path d="M17.5 10.5 C9.5 5.5 1.8 10 2.2 18 C2.6 25.4 8.4 29.4 13.2 27.6 C9.2 26.2 6.2 22.4 6.4 18 C6.7 12.6 12 9.6 16.2 13Z" fill={`url(#cuer${u})`}/><path d="M16.6 11.6 C9.6 7.6 3.4 11.4 3.2 17.6" stroke="#E8CB9B" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".75"/><path d="M6.8 13.6 C9.4 12 12.4 12.2 14.6 13.8" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".55"/><path d="M4.2 18.6 C6.4 17.6 8.6 18.2 10 19.8" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".55"/><path d="M5.6 23.4 C7.4 22.8 9.4 23.6 10.6 25" stroke="#5A3A18" strokeWidth=".8" fill="none" strokeLinecap="round" opacity=".5"/></g></g>);

  const Expr={
    idle:(<g><circle cx="18" cy="28.5" r="4.2" fill="#1A1414"/><circle cx="16.40" cy="26.82" r="1.68" fill="#FFFFFF"/><circle cx="19.43" cy="30.10" r="0.71" fill="#FFFFFF" opacity=".7"/><circle cx="30" cy="28.5" r="4.2" fill="#1A1414"/><circle cx="28.40" cy="26.82" r="1.68" fill="#FFFFFF"/><circle cx="31.43" cy="30.10" r="0.71" fill="#FFFFFF" opacity=".7"/><path d="M20 40.8 Q24 43.4 28 40.8" stroke="#4A2A18" strokeWidth="1.8" fill="none" strokeLinecap="round"/></g>),
    happy:(<g><path d="M14 29.6 Q18 25 22 29.6" stroke="#1A1414" strokeWidth="3.2" fill="none" strokeLinecap="round"/><path d="M26 29.6 Q30 25 34 29.6" stroke="#1A1414" strokeWidth="3.2" fill="none" strokeLinecap="round"/><path d="M18.5 40.4 Q24 45 29.5 40.4" stroke="#4A2A18" strokeWidth="2.2" fill="none" strokeLinecap="round"/><ellipse cx="14.4" cy="34" rx="4" ry="2.8" fill="#FF9999" opacity="0.6"/><ellipse cx="33.6" cy="34" rx="4" ry="2.8" fill="#FF9999" opacity="0.6"/></g>),
    excited:(<g><path d="M12.8 21.6 Q18 18 23 21.6" stroke="#1A1414" strokeWidth="2" fill="none" strokeLinecap="round"/><path d="M25 21.6 Q30 18 35.2 21.6" stroke="#1A1414" strokeWidth="2" fill="none" strokeLinecap="round"/><circle cx="18" cy="28.2" r="5" fill="#1A1414"/><circle cx="16.10" cy="26.20" r="2.00" fill="#FFFFFF"/><circle cx="19.70" cy="30.10" r="0.85" fill="#FFFFFF" opacity=".7"/><circle cx="30" cy="28.2" r="5" fill="#1A1414"/><circle cx="28.10" cy="26.20" r="2.00" fill="#FFFFFF"/><circle cx="31.70" cy="30.10" r="0.85" fill="#FFFFFF" opacity=".7"/><ellipse cx="24" cy="41.4" rx="4.6" ry="3.4" fill="#1A1414"/><ellipse cx="24" cy="42.4" rx="3" ry="2" fill="#EF5350"/><polygon points="3.50,11.80 4.29,13.91 6.54,14.01 4.78,15.42 5.38,17.59 3.50,16.34 1.62,17.59 2.22,15.42 0.46,14.01 2.71,13.91" fill="#FFD700" opacity="1.0"/><polygon points="44.50,11.80 45.29,13.91 47.54,14.01 45.78,15.42 46.38,17.59 44.50,16.34 42.62,17.59 43.22,15.42 41.46,14.01 43.71,13.91" fill="#FFD700" opacity="1.0"/><polygon points="1.50,23.90 2.02,25.29 3.50,25.35 2.34,26.27 2.73,27.70 1.50,26.88 0.27,27.70 0.66,26.27 -0.50,25.35 0.98,25.29" fill="#FFD700" opacity="0.85"/><polygon points="46.50,23.90 47.02,25.29 48.50,25.35 47.34,26.27 47.73,27.70 46.50,26.88 45.27,27.70 45.66,26.27 44.50,25.35 45.98,25.29" fill="#FFD700" opacity="0.85"/></g>),
    celebrating:(<g><path d="M14 29 Q18 24.4 22 29" stroke="#1A1414" strokeWidth="3.2" fill="none" strokeLinecap="round"/><path d="M26 29 Q30 24.4 34 29" stroke="#1A1414" strokeWidth="3.2" fill="none" strokeLinecap="round"/><path d="M17.6 40 Q24 46.4 30.4 40Z" fill="#4A2A18"/><path d="M20.6 44.4 Q24 46.4 27.4 44.4Z" fill="#EF5350"/><ellipse cx="14.4" cy="34" rx="4" ry="2.8" fill="#FF9999" opacity="0.7"/><ellipse cx="33.6" cy="34" rx="4" ry="2.8" fill="#FF9999" opacity="0.7"/><polygon points="4.00,8.60 4.84,10.84 7.23,10.95 5.36,12.44 6.00,14.75 4.00,13.43 2.00,14.75 2.64,12.44 0.77,10.95 3.16,10.84" fill="#FFD700" opacity="1.0"/><polygon points="44.00,8.60 44.84,10.84 47.23,10.95 45.36,12.44 46.00,14.75 44.00,13.43 42.00,14.75 42.64,12.44 40.77,10.95 43.16,10.84" fill="#FFD700" opacity="1.0"/><polygon points="1.50,20.80 2.04,22.25 3.59,22.32 2.38,23.29 2.79,24.78 1.50,23.92 0.21,24.78 0.62,23.29 -0.59,22.32 0.96,22.25" fill="#FFE47A" opacity="1.0"/><polygon points="46.50,20.80 47.04,22.25 48.59,22.32 47.38,23.29 47.79,24.78 46.50,23.92 45.21,24.78 45.62,23.29 44.41,22.32 45.96,22.25" fill="#FFE47A" opacity="1.0"/><polygon points="9.00,2.00 9.49,3.32 10.90,3.38 9.80,4.26 10.18,5.62 9.00,4.84 7.82,5.62 8.20,4.26 7.10,3.38 8.51,3.32" fill="#FFD700" opacity="0.8"/><polygon points="39.00,2.00 39.49,3.32 40.90,3.38 39.80,4.26 40.18,5.62 39.00,4.84 37.82,5.62 38.20,4.26 37.10,3.38 38.51,3.32" fill="#FFD700" opacity="0.8"/></g>),
    sad:(<g><path d="M13.6 23.4 Q18 26.4 22.4 24.4" stroke="#1A1414" strokeWidth="2" fill="none" strokeLinecap="round"/><path d="M34.4 23.4 Q30 26.4 25.6 24.4" stroke="#1A1414" strokeWidth="2" fill="none" strokeLinecap="round"/><circle cx="18" cy="29.4" r="4" fill="#1A1414"/><circle cx="16.48" cy="27.80" r="1.60" fill="#FFFFFF"/><circle cx="19.36" cy="30.92" r="0.68" fill="#FFFFFF" opacity=".7"/><circle cx="30" cy="29.4" r="4" fill="#1A1414"/><circle cx="28.48" cy="27.80" r="1.60" fill="#FFFFFF"/><circle cx="31.36" cy="30.92" r="0.68" fill="#FFFFFF" opacity=".7"/><path d="M15.8 32 Q14 37.4 15.2 41.4" stroke="#64B5F6" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".85"/><circle cx="15.2" cy="42.6" r="2.6" fill="#64B5F6" opacity=".85"/><circle cx="14.4" cy="41.8" r=".9" fill="#FFFFFF" opacity=".7"/><path d="M32.2 32 Q34 37.4 32.8 41.4" stroke="#64B5F6" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".85"/><circle cx="32.8" cy="42.6" r="2.6" fill="#64B5F6" opacity=".85"/><circle cx="32" cy="41.8" r=".9" fill="#FFFFFF" opacity=".7"/><path d="M20.4 42 Q24 39.4 27.6 42" stroke="#4A2A18" strokeWidth="1.8" fill="none" strokeLinecap="round"/></g>),
    sleeping:(<g><path d="M11 22.5 C12.5 11 21 6 29 6.6 C34 7 38.6 9.2 40.2 12.4 C36 12 31.5 14 28 17 C24 20.4 17 22.8 11 22.5Z" fill={`url(#gorro${u})`}/><path d="M12.6 20.4 C14 11.4 21.6 7.4 28.6 7.8" fill="none" stroke="#C3D0DC" strokeWidth="1" strokeLinecap="round" opacity=".55"/><rect x="9.4" y="19.8" width="27.6" height="4.4" rx="2.2" fill="#E9EEF3"/><rect x="9.4" y="19.8" width="27.6" height="1.9" rx="1" fill="#FFFFFF" opacity=".6"/><circle cx="40.4" cy="13.2" r="3.4" fill="#E9EEF3"/><circle cx="39.3" cy="12.1" r="1.3" fill="#FFFFFF" opacity=".85"/><path d="M14 29.4 Q18 26 22 29.4" stroke="#1A1414" strokeWidth="2.6" fill="none" strokeLinecap="round"/><path d="M26 29.4 Q30 26 34 29.4" stroke="#1A1414" strokeWidth="2.6" fill="none" strokeLinecap="round"/><path d="M21 41 Q24 43.2 27 41" stroke="#4A2A18" strokeWidth="1.8" fill="none" strokeLinecap="round"/><text x="38.5" y="26" fontSize="6" fill="#8FA3B5" fontWeight="bold" fontFamily="Arial">z</text><text x="41" y="19.5" fontSize="7.5" fill="#A8BCCD" fontWeight="bold" fontFamily="Arial">Z</text><text x="43.5" y="11.5" fontSize="9" fill="#C3D4E1" fontWeight="bold" fontFamily="Arial">Z</text></g>),
    legend:(<g><path d="M12.5 20 L12.5 9.5 L18 14.5 L24 6.5 L30 14.5 L35.5 9.5 L35.5 20 Z" fill={`url(#oro${u})`}/><rect x="12.5" y="17.4" width="23" height="3.4" rx="1.4" fill="#FFA000"/><path d="M12.5 9.5 L18 14.5 L24 6.5" fill="none" stroke="#FFF3B0" strokeWidth="1" strokeLinecap="round" opacity=".8"/><circle cx="12.5" cy="8.6" r="1.9" fill="#E91E63"/><circle cx="11.9" cy="8" r=".7" fill="#FFFFFF" opacity=".8"/><circle cx="24" cy="5.4" r="2.2" fill="#4CAF50"/><circle cx="23.3" cy="4.7" r=".8" fill="#FFFFFF" opacity=".8"/><circle cx="35.5" cy="8.6" r="1.9" fill="#2196F3"/><circle cx="34.9" cy="8" r=".7" fill="#FFFFFF" opacity=".8"/><circle cx="18" cy="19.1" r="1.2" fill="#9C27B0"/><circle cx="30" cy="19.1" r="1.2" fill="#FF5722"/><path d="M14 29.4 Q18 25.2 22 29.4" stroke="#1A1414" strokeWidth="3" fill="none" strokeLinecap="round"/><circle cx="30" cy="28.4" r="4.4" fill="#1A1414"/><circle cx="28.33" cy="26.64" r="1.76" fill="#FFFFFF"/><circle cx="31.50" cy="30.07" r="0.75" fill="#FFFFFF" opacity=".7"/><path d="M19 40.4 Q25.5 45.4 30.4 39.6" stroke="#4A2A18" strokeWidth="2.2" fill="none" strokeLinecap="round"/><polygon points="4.00,20.80 4.79,22.91 7.04,23.01 5.28,24.42 5.88,26.59 4.00,25.34 2.12,26.59 2.72,24.42 0.96,23.01 3.21,22.91" fill="#FFD700" opacity="1.0"/><polygon points="44.50,17.20 45.19,19.05 47.16,19.13 45.62,20.36 46.15,22.27 44.50,21.18 42.85,22.27 43.38,20.36 41.84,19.13 43.81,19.05" fill="#FFD700" opacity="1.0"/><polygon points="42.00,31.00 42.49,32.32 43.90,32.38 42.80,33.26 43.18,34.62 42.00,33.84 40.82,34.62 41.20,33.26 40.10,32.38 41.51,32.32" fill="#FFE47A" opacity="0.9"/></g>),
  };

  return(
    <div style={{position:"relative",width:size,height:size,flexShrink:0}}>
      {glow&&<div style={{position:"absolute",inset:-Math.round(size*0.12),borderRadius:"50%",background:`radial-gradient(circle,${expr==="legend"?alpha(T.au1,0.45):alpha(T.g1,0.35)} 0%,transparent 65%)`,animation:"aura 2.5s ease-in-out infinite",pointerEvents:"none"}}/>}
      <svg viewBox="0 0 48 48" width={size} height={size} style={{display:"block",overflow:"visible"}}>
        <defs><Defs/></defs>
        <Body/>
        {Expr[expr]||Expr.idle}
      </svg>
    </div>
  );
}

function getExpr(streak,dietDone,allDone,sleepDone){
  if(allDone)return"celebrating";
  if(dietDone&&streak>=100)return"legend";
  if(dietDone&&streak>=7)return"excited";
  if(dietDone)return"happy";
  if(sleepDone&&!dietDone)return"sleeping";
  if(streak===0)return"sad";
  // Si son las 20h+ y no ha registrado la dieta → preocupado
  if(!dietDone&&new Date().getHours()>=20)return"sad";
  return"idle";
}

// ─── Bo en Inicio: la cara que el paciente ve al abrir ───────────────────────
// REGLA ÉTICA (decisión del operador, 6-ago-2026): **Bo nunca culpabiliza**.
// La culpa es motor de baja documentado en esta base, así que en Inicio NO
// existe el estado "triste": la ausencia se pinta como "dormida" — Bo descansa
// y espera, no juzga. Misma información, cero reproche.
//   feliz      (bounce)  · día resuelto o dieta ya registrada
//   hambrienta (wiggle)  · falta la dieta de hoy → «tiene ganas de saber qué has comido»
//   dormida    (breathe) · ha dormido, o lleva días sin aparecer (racha a 0)
//   normal     (idle)    · día en curso, aún es pronto
// "triste" sigue existiendo para el panel de juego, donde el paciente entra a
// propósito. Aquí no se devuelve NUNCA.
const BO_HORA_HAMBRE = 12;   // antes de esta hora, no haber registrado aún es normal

function getBoEstadoInicio(streak, dietDone, allDone, sleepDone, hora){
  const h = (typeof hora === "number") ? hora : new Date().getHours();
  const expr = getExpr(streak, dietDone, allDone, sleepDone);
  // 1 · Día resuelto o dieta ya registrada → celebra
  if(expr==="celebrating"||expr==="legend"||expr==="excited"||expr==="happy") return "feliz";
  // 2 · Racha a 0 = 2+ días sin registrar. Aquí iba "triste": ahora DESCANSA.
  if(!streak) return "dormida";
  // 3 · Falta la dieta de hoy y ya es hora → invita, no acusa
  if(!dietDone && h>=BO_HORA_HAMBRE) return "hambrienta";
  // 4 · Ha marcado el sueño y todavía es pronto
  if(expr==="sleeping") return "dormida";
  // 5 · Día en curso
  return "normal";
}

// ─── Speech bubble ─────────────────────────────────────────────────────────
// `onClick` y `pista` solo llegan con Bo encendido (profiles.bo_activo): el bocadillo abre
// «Pregúntale a Bo». Bo en sí NO se toca: sus 5 toques son la puerta de administración.
function Bubble({msg,onClick,pista}){
  return(
    <div onClick={onClick} role={onClick?"button":undefined} data-bo-bocadillo={onClick?"":undefined} style={{background:T.cr,borderRadius:22,padding:"11px 18px",maxWidth:230,position:"relative",boxShadow:"0 6px 20px rgba(0,0,0,0.45)",border:`3px solid ${T.au1}`,animation:"popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)",cursor:onClick?"pointer":"default"}}>
      <p style={{fontSize:13,fontWeight:800,color:"#2A1800",lineHeight:1.45,textAlign:"center",margin:0,fontFamily:"'Nunito',sans-serif"}}>{msg}</p>
      {pista&&<p style={{fontSize:11,fontWeight:900,color:"#7A5200",lineHeight:1.3,textAlign:"center",margin:"5px 0 0",fontFamily:"'Nunito',sans-serif"}}>{pista}</p>}
      <div style={{position:"absolute",bottom:-17,left:"50%",transform:"translateX(-50%)",width:0,height:0,borderLeft:"13px solid transparent",borderRight:"13px solid transparent",borderTop:`17px solid ${T.au1}`}}/>
      <div style={{position:"absolute",bottom:-12,left:"50%",transform:"translateX(-50%)",width:0,height:0,borderLeft:"10px solid transparent",borderRight:"10px solid transparent",borderTop:`12px solid ${T.cr}`}}/>
    </div>
  );
}

function getBubbleMsg(name,streak,expr,lang="es"){
  const n=name.split(" ")[0];
  const tr=TRANS[lang]||TRANS.es;
  const r=(k,v={})=>{let s=tr[k]||"";for(const[kk,vv] of Object.entries(v))s=s.split(`{${kk}}`).join(String(vv));return s;};
  if(expr==="celebrating") return r("b_celebrating",{n});
  if(expr==="legend")      return r("b_legend",{s:streak,n});
  if(expr==="excited")     return r("b_excited",{s:streak,n});
  if(expr==="happy")       return r("b_happy",{n});
  if(expr==="sleeping")    return r("b_sleeping",{n});
  if(expr==="sad"&&new Date().getHours()>=20) return r("b_sad_late",{n});
  if(expr==="sad")         return r("b_sad",{n});
  return r("b_default",{n});
}

// ─── Streak counter (big Duolingo-style) ─────────────────────────────────────
function StreakBadge({value,label,icon,color,bg}){
  return(
    <div style={{background:bg||"rgba(255,255,255,0.07)",borderRadius:18,padding:"8px 14px",display:"flex",alignItems:"center",gap:8,border:`1.5px solid ${color}30`}}>
      <span style={{fontSize:22,lineHeight:1}}>{icon}</span>
      <div>
        {/* Sube contando SOLO cuando el número cambia (registro, gemas ganadas,
            racha del día). En el primer render se pinta tal cual. */}
        <div style={{fontSize:18,fontWeight:900,color,lineHeight:1}}><Contador value={value}/></div>
        <div style={{fontSize:8,color:T.t2,textTransform:"uppercase",letterSpacing:"0.07em",marginTop:1}}>{label}</div>
      </div>
    </div>
  );
}

// ─── Weekly path (Duolingo-style nodes) ──────────────────────────────────────

// ─── Sistema de Desafíos Semanales ───────────────────────────────────────────
const CHALLENGE_POOL = [
  // Formato: {id, icon, title, title_en, desc, desc_en, type, goal, xp, gems}
  // type: "diet_days"|"perfect_days"|"steps_day"|"hydration_days"|"sleep_days"|"quiz_days"|"streak_keep"|"weight_reg"|"xp_week"
  {id:"c01",icon:"🥗",title:"Semana de dieta",       title_en:"Diet week",          desc:"Registra la dieta 5 días esta semana",        desc_en:"Log your diet 5 days this week",         type:"diet_days",       goal:5,  xp:40, gems:10},
  {id:"c02",icon:"💪",title:"Semana perfecta",        title_en:"Perfect week",       desc:"Completa 3 días perfectos (4 misiones)",      desc_en:"Complete 3 perfect days (4 missions)",   type:"perfect_days",    goal:3,  xp:60, gems:15},
  {id:"c03",icon:"👟",title:"10k tres veces",         title_en:"10k three times",    desc:"Llega a 10.000 pasos al menos 3 días",        desc_en:"Reach 10,000 steps at least 3 days",     type:"steps_day",       goal:3,  xp:45, gems:10},
  {id:"c04",icon:"💧",title:"Hidratación constante",  title_en:"Stay hydrated",      desc:"Completa la hidratación 4 días esta semana",  desc_en:"Complete hydration 4 days this week",    type:"hydration_days",  goal:4,  xp:35, gems:8 },
  {id:"c05",icon:"😴",title:"Duerme bien",            title_en:"Sleep well",         desc:"Duerme 7h al menos 4 días esta semana",       desc_en:"Sleep 7h at least 4 days this week",     type:"sleep_days",      goal:4,  xp:35, gems:8 },
  {id:"c06",icon:"🧠",title:"Semana quiz",            title_en:"Quiz week",          desc:"Haz el quiz 4 días esta semana",              desc_en:"Complete the quiz 4 days this week",     type:"quiz_days",       goal:4,  xp:50, gems:12},
  {id:"c07",icon:"🔥",title:"Mantén la racha",        title_en:"Keep the streak",    desc:"No pierdas la racha durante 5 días seguidos", desc_en:"Don't break your streak for 5 days",     type:"streak_keep",     goal:5,  xp:55, gems:12},
  {id:"c08",icon:"⚖️",title:"Pesaje semanal",         title_en:"Weekly weigh-in",    desc:"Registra tu peso el miércoles o el fin de semana", desc_en:"Log your weight on Wednesday or at the weekend", type:"weight_reg",      goal:1,  xp:30, gems:8 },
  {id:"c09",icon:"⚡",title:"Constante esta semana",    title_en:"Week consistency",   desc:"Registra la dieta al menos 4 días",           desc_en:"Log your diet at least 4 days",          type:"diet_days",       goal:4,  xp:50, gems:15},
  {id:"c10",icon:"🍽️",title:"Dieta impecable",        title_en:"Flawless diet",      desc:"Registra la dieta los 7 días de la semana",   desc_en:"Log your diet all 7 days this week",     type:"diet_days",       goal:7,  xp:80, gems:20},
  {id:"c11",icon:"🌟",title:"Semana de lujo",         title_en:"Luxury week",        desc:"Completa 5 días perfectos (4 misiones)",      desc_en:"Complete 5 perfect days (4 missions)",   type:"perfect_days",    goal:5,  xp:90, gems:25},
  {id:"c12",icon:"🏃",title:"Maratonista",            title_en:"Marathoner",         desc:"Llega a 10.000 pasos 5 días esta semana",     desc_en:"Reach 10,000 steps 5 days this week",    type:"steps_day",       goal:5,  xp:60, gems:15},
  {id:"c13",icon:"🚿",title:"Hidratación total",      title_en:"Full hydration",     desc:"Completa la hidratación los 7 días",          desc_en:"Complete hydration all 7 days",          type:"hydration_days",  goal:7,  xp:55, gems:14},
  {id:"c14",icon:"🛌",title:"Sueño de campeón",       title_en:"Champion sleep",     desc:"Duerme 7h los 7 días de la semana",           desc_en:"Sleep 7h all 7 days this week",          type:"sleep_days",      goal:7,  xp:55, gems:14},
  {id:"c15",icon:"📚",title:"Quiz adicto",            title_en:"Quiz addict",        desc:"Haz el quiz los 7 días de la semana",         desc_en:"Complete the quiz all 7 days",           type:"quiz_days",       goal:7,  xp:70, gems:18},
  {id:"c16",icon:"🐑",title:"Racha imparable",        title_en:"Unstoppable streak", desc:"Mantén la racha los 7 días de la semana",     desc_en:"Keep your streak all 7 days",            type:"streak_keep",     goal:7,  xp:75, gems:18},
  {id:"c17",icon:"📈",title:"Dieta consistente",      title_en:"Diet consistency",   desc:"Registra la dieta 5 días esta semana",        desc_en:"Log your diet 5 days this week",         type:"diet_days",       goal:5,  xp:75, gems:20},
  {id:"c18",icon:"🎯",title:"Constancia total",       title_en:"Total consistency",  desc:"Registra la dieta y duerme bien 5 días",      desc_en:"Log diet and sleep well 5 days",         type:"perfect_days",    goal:4,  xp:65, gems:16},
  {id:"c19",icon:"💦",title:"Semana saludable",       title_en:"Healthy week",       desc:"Hidratación y sueño completos 5 días",        desc_en:"Full hydration and sleep 5 days",        type:"hydration_days",  goal:5,  xp:50, gems:12},
  {id:"c20",icon:"🏆",title:"Campeón total",          title_en:"Total champion",     desc:"Completa las 4 misiones 6 días esta semana",  desc_en:"Complete all 4 missions 6 days this week",type:"perfect_days",   goal:6,  xp:100,gems:30},
  {id:"c21",icon:"💪",title:"Seis de seis",           title_en:"Six of six",         desc:"Registra la dieta 6 días esta semana",        desc_en:"Log your diet 6 days this week",         type:"diet_days",       goal:6,  xp:60, gems:18},
];

// Obtener los 3 desafíos de la semana actual (rotan cada lunes)
function getWeekChallenges(){
  const {w,y} = getISOWeek();
  const seed = y*100+w;
  const idx  = (seed % 7) * 3; // 0,3,6,9,12,15,18 (siempre 3 seguidos)
  return [
    CHALLENGE_POOL[idx % CHALLENGE_POOL.length],
    CHALLENGE_POOL[(idx+1) % CHALLENGE_POOL.length],
    CHALLENGE_POOL[(idx+2) % CHALLENGE_POOL.length],
  ];
}

// Calcular progreso de un desafío según los logs de la semana actual
function getChallengeProgress(ch, logs, weights, xp, streak){
  const today = new Date();
  const dow   = today.getDay();
  // Fechas de esta semana (lunes a hoy)
  const weekDates = Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(today.getDate()-(dow===0?6:dow-1)+i);
    return toKey(d);
  }).filter(d=>d<=toKey());

  switch(ch.type){
    case "diet_days":
      return weekDates.filter(d=>logs.find(l=>l.date===d&&l.diet)).length;
    case "perfect_days":
      return weekDates.filter(d=>logs.find(l=>l.date===d&&l.diet&&l.steps&&l.hydration&&l.sleep)).length;
    case "steps_day":
      return weekDates.filter(d=>logs.find(l=>l.date===d&&l.steps)).length;
    case "hydration_days":
      return weekDates.filter(d=>logs.find(l=>l.date===d&&l.hydration)).length;
    case "sleep_days":
      return weekDates.filter(d=>logs.find(l=>l.date===d&&l.sleep)).length;
    case "quiz_days":
      return weekDates.filter(d=>lsGet("gbh:quiz:"+(window.__gbhUID||"")+":"+d,false)).length;
    case "streak_keep":
      return Math.min(streak, ch.goal);
    case "weight_reg":
      return weights.filter(w=>weekDates.includes(w.date)&&!w.isInitial).length>0?1:0;
    case "xp_week":{
      // XP ganado esta semana (guardado por semana)
      const {w:wn,y:yn}=getISOWeek();
      return lsGet(`gbh:weekXP:${yn}:${wn}`,0);
    }
    default: return 0;
  }
}

// helper: número de semana ISO del año
function getISOWeek(d=new Date()){
  const tmp=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  tmp.setUTCDate(tmp.getUTCDate()+4-(tmp.getUTCDay()||7));
  const yearStart=new Date(Date.UTC(tmp.getUTCFullYear(),0,1));
  return{w:Math.ceil((((tmp-yearStart)/86400000)+1)/7),y:tmp.getUTCFullYear()};
}

function WeekPath({logs,onOpenChest}){
  const t=useLang();
  const today=new Date(),dow=today.getDay();
  const dayLbls=t("dayLabels");
  const days=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(today.getDate()-(dow===0?6:dow-1)+i);
    const key=toKey(d),isToday=key===toKey(),done=!!logs.find(l=>l.date===key&&l.diet);
    return{label:dayLbls[i],key,isToday,done,isPast:d<today&&!isToday};
  });
  const completedCount=days.filter(d=>d.done).length;
  const weekUnlocked=completedCount===7;
  // Clave del cofre: año+semana → se resetea cada lunes
  const {w,y}=getISOWeek();
  const chestKey=`gbh:weekChest:${y}:${w}`;
  const chestOpened=lsGet(chestKey,false);
  const chestReady=weekUnlocked&&!chestOpened;

  return(
    <div style={{background:T.bgWood,borderRadius:24,padding:"16px 18px",border:`2px solid ${chestReady?T.au1:T.bW}`,boxShadow:chestReady?`0 6px 0 ${T.au3},0 0 20px ${T.au1}40`:"0 6px 0 rgba(0,0,0,0.4)",marginBottom:14,transition:"all 0.4s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontSize:11,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900}}>{t("weeklyProgress")}</div>
        <div style={{fontSize:12,fontWeight:800,color:T.t2}}>{completedCount}/7 {t("daysUnit")}</div>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        {/* Burbujas de días */}
        <div style={{display:"flex",alignItems:"center",flex:1}}>
          {days.map((day,i)=>(
            <div key={day.key} style={{display:"flex",alignItems:"center",flex:1}}>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flex:"0 0 auto",zIndex:2}}>
                <div style={{
                  width:day.isToday?40:34,height:day.isToday?40:34,borderRadius:"50%",
                  background:day.done?`linear-gradient(135deg,${T.g1},${T.g2})`:day.isToday?'linear-gradient(135deg,'+T.au1+','+T.au2+')':"rgba(255,255,255,0.07)",
                  border:`3px solid ${day.done?T.g3:day.isToday?T.au3:"rgba(255,255,255,0.12)"}`,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  boxShadow:day.done?`0 4px 0 ${T.g3}`:day.isToday?`0 4px 0 ${T.au3}`:"0 3px 0 rgba(0,0,0,0.4)",
                  animation:day.isToday&&!day.done?"pulse 2s ease-in-out infinite":"none",
                  transition:"all 0.3s",
                }}>
                  {day.done?<span style={{fontSize:16,color:T.t1,fontWeight:900}}>✓</span>
                  :<span style={{fontSize:10,fontWeight:900,color:day.isToday?"#1A1000":T.t3}}>{day.label}</span>}
                </div>
                {day.isToday&&<div style={{width:5,height:5,borderRadius:"50%",background:T.au1,boxShadow:`0 0 8px ${T.au1}`}}/>}
              </div>
              {i<days.length-1&&(
                <div style={{flex:1,height:5,margin:"0 2px",marginBottom:day.isToday?12:5,background:day.done&&days[i+1]?.done?`linear-gradient(90deg,${T.g1},${T.g2})`:"rgba(255,255,255,0.08)",borderRadius:4}}/>
              )}
            </div>
          ))}
        </div>

        {/* Cofre semanal a la derecha */}
        <div
          onClick={chestReady?onOpenChest:undefined}
          title={chestReady?t("chestUnlocked"):weekUnlocked&&chestOpened?t("chestOpenedWeek"):t("chestDaysLeft",{n:7-completedCount,d:7-completedCount!==1?t("daysUnit"):t("dayUnit")})}
          style={{
            width:52,height:52,borderRadius:16,flexShrink:0,
            background:chestReady?'linear-gradient(135deg,'+T.au1+','+T.au2+')'
              :weekUnlocked&&chestOpened?`linear-gradient(135deg,${alpha(T.g1,0.3)},${alpha(T.g3,0.2)})`
              :"rgba(255,255,255,0.06)",
            border:`3px solid ${chestReady?T.au1:weekUnlocked&&chestOpened?T.g1:"rgba(255,255,255,0.1)"}`,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:26,cursor:chestReady?"pointer":"default",
            boxShadow:chestReady?`0 5px 0 ${T.au3},0 0 16px ${T.au1}60`:"0 3px 0 rgba(0,0,0,0.4)",
            animation:chestReady?"pulse 1.5s ease-in-out infinite":"none",
            transition:"all 0.4s",
            filter:chestReady?"none":"grayscale(0.7) brightness(0.6)",
          }}>
          {chestOpened&&weekUnlocked?"✅":chestReady?"🎁":"🎁"}
        </div>
      </div>
      {/* Texto de progreso hacia el cofre */}
      <div style={{fontSize:10,color:chestReady?T.au1:T.t2,marginTop:10,fontFamily:"'DM Sans',sans-serif",textAlign:"right",fontWeight:chestReady?900:400}}>
        {chestReady?t("chestUnlocked")
          :chestOpened&&weekUnlocked?t("chestOpenedWeek")
          :t("chestDaysLeft",{n:7-completedCount,d:7-completedCount!==1?t("daysUnit"):t("dayUnit")})}
      </div>
    </div>
  );
}

// ─── Big action button (Duolingo green pill) ──────────────────────────────────
function BigBtn({icon,label,done,onClick}){
  const t=useLang();
  return done?(
    <div style={{background:`linear-gradient(135deg,${alpha(T.g3,0.5)},${alpha(T.g1,0.25)})`,border:`3px solid ${T.g1}`,borderRadius:20,padding:"17px 20px",marginBottom:12,display:"flex",alignItems:"center",justifyContent:"center",gap:12,boxShadow:`0 6px 0 ${T.g3}`}}>
      <span style={{fontSize:28}}>✅</span>
      <span style={{fontWeight:900,fontSize:16,color:T.g2}}>{t("dietDone")}</span>
    </div>
  ):(
    <button onClick={onClick} style={{width:"100%",padding:"18px 20px",borderRadius:20,border:`3px solid ${T.g3}`,cursor:"pointer",fontSize:17,fontWeight:900,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,boxShadow:`0 6px 0 ${T.g3}`,transition:"all 0.15s",letterSpacing:"0.02em",display:"flex",alignItems:"center",justifyContent:"center",gap:14,animation:"glow 2.5s ease-in-out infinite",marginBottom:12,fontFamily:"'Nunito',sans-serif"}}>
      <span style={{fontSize:28}}>🍽️</span>{label}
    </button>
  );
}

// ─── Desglose de dieta: mini-botones por toma (☀️🍎🍽️🥤🌙) ────────────────────
// Sustituye al botón único de dieta cuando el paciente tiene plan publicado.
// Cada botón refleja el estado registrado con el color de PLAN_CUMPL; sin
// registrar se ve apagado. La tarjeta se pone verde al registrar TODAS las tomas.
function MealBtns({tomas, meals, done, lang, onTap}){
  const reg = tomas.filter(tm=>meals[tm]).length;
  // ── Micro-feedback al marcar (Tarea B del brief de "juice") ────────────────
  // Marcar una toma es el gesto MÁS repetido de la app (5/día): pop de escala
  // en el botón (bounceIn, ya existente) + el icono del estado subiendo y
  // desvaneciéndose (floatUp, ya existente). Sin overlays, sin bloquear nada.
  // Se detecta la transición sin-registro → registrada comparando con el render
  // anterior, así el pop salta igual si la marca viene del tap aquí o del plan
  // diario (onMealRegistered repinta este mismo `meals`).
  // Con prefers-reduced-motion no se anima: el color y el emoji ya informan.
  const [pops,setPops]=React.useState({});          // {toma:true} animación en curso
  const prevMealsRef=React.useRef(meals);
  React.useEffect(()=>{
    const antes=prevMealsRef.current||{}; prevMealsRef.current=meals;
    const nuevas=tomas.filter(tm=>meals[tm]&&!antes[tm]);
    if(!nuevas.length||REDUCED_MOTION()) return;
    setPops(p=>{const n={...p}; nuevas.forEach(tm=>n[tm]=true); return n;});
    const id=setTimeout(()=>setPops(p=>{const n={...p}; nuevas.forEach(tm=>delete n[tm]); return n;}),750);
    return ()=>clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[meals,tomas]);
  // ── Oveja-guía 🐑: señala la toma de la franja horaria actual (hora local del
  // móvil). Se recoloca sola cada minuto por si la app queda abierta. Con tomas
  // ausentes (p. ej. sin merienda), apunta a la última toma cuya franja empezó.
  const [,setTick]=React.useState(0);
  React.useEffect(()=>{ const id=setInterval(()=>setTick(x=>x+1),60000); return ()=>clearInterval(id); },[]);
  const _ahora=new Date(); const _h=_ahora.getHours()+_ahora.getMinutes()/60;
  let idxOveja=0; tomas.forEach((tm,i)=>{ if(_h>=(PLAN_TOMA_HORA[tm]??0)) idxOveja=i; });
  const LBL = lang==="en"
    ? {Desayuno:"BRKFST",Almuerzo:"SNACK 1",Comida:"LUNCH",Merienda:"SNACK 2",Cena:"DINNER"}
    : {Desayuno:"DESAY.",Almuerzo:"ALMUER.",Comida:"COMIDA",Merienda:"MERIEN.",Cena:"CENA"};
  return(
    <div style={{background:done?`linear-gradient(135deg,${alpha(T.g3,0.5)},${alpha(T.g1,0.25)})`:T.bgWood,
      border:`3px solid ${done?T.g1:T.g3}`,borderRadius:20,padding:"13px 12px 11px",marginBottom:12,
      boxShadow:`0 6px 0 ${done?T.g3:"rgba(0,0,0,0.4)"}`,transition:"all 0.25s"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,marginBottom:10}}>
        <span style={{fontSize:20}}>{done?"✅":"🍽️"}</span>
        <span style={{fontWeight:900,fontSize:14,color:done?T.g2:T.t1,fontFamily:"'Nunito',sans-serif"}}>
          {done
            ? (lang==="en"?"Today's diet logged! +15 XP":"¡Dieta del día registrada! +15 XP")
            : (lang==="en"?`Log your meals · ${reg}/${tomas.length}`:`Registra tus comidas · ${reg}/${tomas.length}`)}
        </span>
      </div>
      {/* Fila espejo de la botonera: la oveja cae exactamente sobre su toma */}
      {!done&&(
        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:2}}>
          {tomas.map((tm,i)=>(
            <div key={tm} style={{flex:1,maxWidth:72,minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",lineHeight:1,minHeight:26}}>
              {i===idxOveja&&(<>
                <span style={{fontSize:15,display:"inline-block",animation:"tomaBob 1.6s ease-in-out infinite"}}>🐑</span>
                <span style={{fontSize:8,color:T.t3,marginTop:1}}>▼</span>
              </>)}
            </div>
          ))}
        </div>
      )}
      <div style={{display:"flex",gap:6,justifyContent:"center"}}>
        {tomas.map(tm=>{
          const est=meals[tm];
          const info=est?PLAN_CUMPL.find(x=>x.k===est):null;
          const c=info?.c||T.g1;
          return(
            <button key={tm} onClick={()=>onTap(tm)} title={tm} style={{
              flex:1,maxWidth:72,minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3,
              position:"relative",
              background:est?c+"2e":"rgba(255,255,255,0.06)",
              border:`2px solid ${est?c:"rgba(255,255,255,0.16)"}`,
              borderRadius:14,padding:"9px 2px 7px",cursor:"pointer",
              boxShadow:est?`0 3px 0 ${c}55`:"0 3px 0 rgba(0,0,0,0.35)",
              transition:"all 0.15s",fontFamily:"'Nunito',sans-serif",
              animation:pops[tm]?"bounceIn 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none"}}>
              {/* Partícula: el icono del estado sube y se desvanece (solo transform+opacity) */}
              {pops[tm]&&(
                <span style={{position:"absolute",top:-4,left:"50%",marginLeft:-8,fontSize:15,lineHeight:1,
                  animation:"floatUp 0.75s ease-out forwards",pointerEvents:"none",zIndex:2}}>
                  {info?.ic||"✅"}
                </span>
              )}
              <span style={{fontSize:19,lineHeight:1,filter:est?"none":"grayscale(0.55)"}}>{PLAN_TOMA_IC[tm]}</span>
              <span style={{fontSize:7.5,fontWeight:900,color:est?c:T.t3,letterSpacing:"0.02em",whiteSpace:"nowrap"}}>{LBL[tm]}</span>
              <span style={{fontSize:11,lineHeight:1}}>{est?(info?.ic||"✅"):<span style={{color:T.t3}}>○</span>}</span>
            </button>
          );
        })}
      </div>
      <div style={{textAlign:"center",marginTop:8,fontSize:9.5,color:T.t3,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4}}>
        {lang==="en"
          ? "Tap = followed ✅ · tap a logged meal to edit it in your daily plan"
          : "Toca = seguida ✅ · toca una comida registrada para editarla en tu plan del día"}
      </div>
    </div>
  );
}

// ─── Mission row ──────────────────────────────────────────────────────────────
function MRow({num,icon,label,done,onToggle,xpR=5,children}){
  // ⚠️ Hook SIEMPRE arriba e incondicional. Antes, React.useContext se llamaba
  // DENTRO del template `{done?`…${React.useContext(...)}`:""}`: al completar la
  // misión, el componente pasaba de 0 a 1 hooks y React lanzaba "Rendered more
  // hooks than during the previous render" — el ErrorBoundary se tragaba el
  // crash y la celebración nunca llegaba a pintarse en el móvil.
  const lang=React.useContext(LangCtx);
  return(
    <div style={{background:done?`linear-gradient(135deg,${alpha(T.g3,0.45)},${alpha(T.g1,0.2)})`:T.bgCard,border:`2px solid ${done?T.g1:T.bW}`,borderRadius:20,padding:"14px 16px",marginBottom:10,boxShadow:done?`0 5px 0 ${T.g3}`:"0 4px 0 rgba(0,0,0,0.4)",transition:"all 0.2s",transform:done?"scale(1.01)":"scale(1)"}}>
      <div style={{display:"flex",alignItems:"center",gap:14}}>
        <div style={{width:38,height:38,borderRadius:14,background:done?T.g1:T.bW,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:16,color:T.t1,boxShadow:done?`0 3px 0 ${T.g3}`:"0 3px 0 rgba(0,0,0,0.5)",border:`2px solid ${done?T.g3:"rgba(255,255,255,0.1)"}`}}>
          {done?"✓":num}
        </div>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:22}}>{icon}</span>
            <div>
              <div style={{fontSize:14,fontWeight:800,color:done?T.t1:"rgba(255,255,255,0.55)"}}>{label}</div>
              <div style={{fontSize:11,color:T.au1,fontWeight:700}}>+{xpR} XP{done?` · ${lang==="en"?"Completed!":"¡Completado!"}`:""}</div>
            </div>
          </div>
        </div>
        <button onClick={onToggle} style={{width:30,height:30,borderRadius:10,border:`2.5px solid ${done?T.g1:"rgba(255,255,255,0.15)"}`,background:done?T.g1:"transparent",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,transition:"all 0.2s"}}>
          {done&&<span style={{fontSize:14,color:T.t1,fontWeight:900}}>✓</span>}
        </button>
      </div>
      {children&&<div style={{marginTop:10}}>{children}</div>}
    </div>
  );
}

// ─── Steps progress bar ───────────────────────────────────────────────────────
function StepsWidget({done,stepCount,onToggle,onUpdateSteps,movil}){
  const t=useLang();
  const pct=Math.min((stepCount/10000)*100,100);
  // Pasos del móvil (30-sep-2026): cuando el móvil los cuenta, fuera los botones de sumar a mano.
  // Con el permiso negado o sin datos siguen, con la pista de qué hacer debajo.
  const delMovil=movil&&movil.estado==="vivo";
  return(
    <div style={{background:done?`linear-gradient(135deg,${alpha(T.g3,0.45)},${alpha(T.g1,0.2)})`:T.bgCard,border:`2px solid ${done?T.g1:T.bW}`,borderRadius:20,padding:"14px 16px",marginBottom:10,boxShadow:done?`0 5px 0 ${T.g3}`:"0 4px 0 rgba(0,0,0,0.4)"}}>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:12}}>
        <div style={{width:38,height:38,borderRadius:14,background:done?T.g1:T.bW,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:16,color:T.t1,boxShadow:done?`0 3px 0 ${T.g3}`:"0 3px 0 rgba(0,0,0,0.5)",border:`2px solid ${done?T.g3:"rgba(255,255,255,0.1)"}`}}>
          {done?"✓":"3"}
        </div>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:22}}>👟</span>
            <div>
              <div style={{fontSize:14,fontWeight:800,color:done?T.t1:"rgba(255,255,255,0.55)"}}>{t("stepsLabel")}</div>
              <div style={{fontSize:11,color:T.au1,fontWeight:700}}>{t("stepsXP",{n:stepCount.toLocaleString()})}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{background:"rgba(255,255,255,0.08)",borderRadius:10,height:12,overflow:"hidden",marginBottom:10,boxShadow:"inset 0 2px 4px rgba(0,0,0,0.3)"}}>
        <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${T.g1},${T.g2})`,borderRadius:10,transition:"width 0.5s ease",boxShadow:`0 0 8px ${T.g1}60`}}/>
      </div>
      <div style={{display:"flex",gap:8}}>
        {!done&&!delMovil&&[1000,2500,5000,10000].map(v=>(
          <button key={v} onClick={()=>onUpdateSteps(Math.min(stepCount+v,99999))} style={{flex:1,background:"rgba(255,255,255,0.08)",border:`1.5px solid rgba(255,255,255,0.12)`,borderRadius:12,padding:"10px 0",color:T.t1,fontWeight:800,fontSize:11,cursor:"pointer",boxShadow:"0 3px 0 rgba(0,0,0,0.4)",fontFamily:"'Nunito',sans-serif"}}>+{v>=1000?v/1000+"k":v}</button>
        ))}
      </div>
      {movil?<FilaPasosMovil {...movil} T={T}/>:null}
    </div>
  );
}

// ─── Chart tooltip ────────────────────────────────────────────────────────────
const CTip=({active,payload})=>{
  const t=useLang();
  if(!active||!payload?.length)return null;
  const d=payload[0]?.payload;
  return(<div style={{background:T.bgWood,border:`1px solid ${T.bA}`,borderRadius:12,padding:"8px 14px"}}><div style={{color:T.t2,fontSize:11}}>{fechaDM(d?.date)}</div>{d?.weight&&<div style={{color:T.au1,fontWeight:800,fontSize:15}}>{d.weight} kg</div>}{d?.ma&&<div style={{color:T.xp,fontSize:12,marginTop:2}}>{t("chartTooltipTrend")} {d.ma.toFixed(1)} kg</div>}</div>);
};

// ─── Streak overlay (Duolingo-style, negro) ───────────────────────────────────
// ─── StreakCelebrationOverlay — LA OVEJA DEL PACIENTE + llama que sube ────────

// ── Punto ÚNICO de sustitución de la mascota en celebraciones (Tarea F) ──────
// La celebración la protagoniza la MISMA oveja que el paciente tiene en Inicio:
// su color, sus accesorios equipados y su nombre (bo_color / bo_equipados /
// bo_nombre del perfil). Es SU oveja la que celebra con él — no una genérica.
// Cuando llegue el Bo riggeado de fase 2 (Rive), se cambia SOLO este
// componente: los overlays no se tocan.
function MascotaCelebracion({color, equipados, size=88, style={}}){
  return(
    <div style={{width:size,height:size,...style}}>
      <Sheep estado="feliz" color={color||"blanca"}
        equipados={Array.isArray(equipados)?equipados:[]} size={size}/>
    </div>
  );
}

function StreakOverlay({active, streak, boColor, boEquipados, boNombre}){
  // Sin hooks en este componente (el useLang que había vivía TRAS el early
  // return: 0→1 hooks al activarse, crash de React justo en la celebración,
  // capturado por el ErrorBoundary → en el móvil el overlay nunca aparecía).
  if(!active) return null;
  const lang = lsGet("gbh:lang","es");

  // Llama SVG animada
  const Flame = ({size=80, glow=false})=>(
    <svg width={size} height={size*1.3} viewBox="0 0 40 52" style={{
      filter:glow?`drop-shadow(0 0 12px ${T.llama2}) drop-shadow(0 0 24px ${T.llama4})`:`drop-shadow(0 0 6px ${T.llama2})`,
    }}>
      <path d="M20 50 C8 50 4 40 4 32 C4 20 12 16 12 8 C12 8 14 14 16 16 C16 8 20 2 20 2 C20 2 24 12 26 14 C28 10 28 6 28 6 C28 6 36 16 36 28 C36 40 32 50 20 50 Z"
        fill="url(#flameGrad)" style={{animation:"flameDance 0.4s ease-in-out infinite alternate"}}/>
      {/* núcleo brillante */}
      <path d="M20 46 C14 46 12 40 12 34 C12 28 16 24 18 20 C18 26 22 28 24 30 C26 26 25 22 25 22 C28 26 30 32 30 36 C30 42 26 46 20 46 Z"
        fill="url(#innerGrad)" opacity="0.9"/>
      <defs>
        <radialGradient id="flameGrad" cx="50%" cy="80%">
          <stop offset="0%"  stopColor={T.llama1}/>
          <stop offset="40%" stopColor={T.llama2}/>
          <stop offset="100%"stopColor={T.llama3}/>
        </radialGradient>
        <radialGradient id="innerGrad" cx="50%" cy="70%">
          <stop offset="0%"  stopColor={T.wh} stopOpacity="0.9"/>
          <stop offset="60%" stopColor={T.llama1} stopOpacity="0.7"/>
          <stop offset="100%"stopColor={T.llama2} stopOpacity="0"/>
        </radialGradient>
      </defs>
    </svg>
  );

  return(
    <div style={{
      position:"fixed",inset:0,zIndex:10000,
      background:"radial-gradient(ellipse at 50% 60%, #1A0A00 0%, #000 100%)",
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      animation:"fadeInOut 5s ease forwards",pointerEvents:"none",
      overflow:"hidden",
    }}>
      <style>{`
        @keyframes sheepEntrance{
          0%{transform:translateX(-140px);opacity:0}
          30%{transform:translateX(0px);opacity:1}
          60%{transform:translateX(0px)}
          80%{transform:translateX(-8px)}
          100%{transform:translateX(0px)}
        }
        @keyframes flameGrow{
          0%{transform:scale(0.6);opacity:0.6}
          40%{transform:scale(1.1);opacity:1}
          70%{transform:scale(1.3);opacity:1}
          100%{transform:scale(1.2);opacity:1}
        }
        @keyframes flameDance{
          0%{d:path("M20 50 C8 50 4 40 4 32 C4 20 12 16 12 8 C12 8 14 14 16 16 C16 8 20 2 20 2 C20 2 24 12 26 14 C28 10 28 6 28 6 C28 6 36 16 36 28 C36 40 32 50 20 50 Z")}
          100%{d:path("M20 50 C9 50 5 39 5 31 C5 21 13 15 11 7 C11 7 15 13 17 15 C15 9 21 1 21 1 C21 1 25 11 27 15 C29 9 27 7 27 7 C27 7 37 17 37 29 C37 41 31 50 20 50 Z")}
        }
        @keyframes streakNumPop{
          0%{transform:scale(0);opacity:0}
          60%{transform:scale(1.3);opacity:1}
          80%{transform:scale(0.95)}
          100%{transform:scale(1);opacity:1}
        }
        @keyframes sparklePop{
          0%{transform:scale(0) rotate(0deg);opacity:0}
          50%{transform:scale(1.2) rotate(180deg);opacity:1}
          100%{transform:scale(0.8) rotate(360deg);opacity:0.7}
        }
      `}</style>

      {/* Destellos de fondo */}
      {[...Array(12)].map((_,i)=>(
        <div key={i} style={{
          position:"absolute",
          left:`${10+i*7}%`,top:`${20+Math.sin(i)*30}%`,
          fontSize:[14,18,12,20,16][i%5],
          animation:`sparklePop ${0.6+i*0.15}s ${0.3+i*0.1}s ease both`,
          pointerEvents:"none",
        }}>
          {["✨","⭐","🌟","💫","✨"][i%5]}
        </div>
      ))}

      {/* Escena principal */}
      <div style={{display:"flex",alignItems:"flex-end",justifyContent:"center",gap:16,marginBottom:20}}>

        {/* La oveja DEL PACIENTE entra en escena. Tras la entrada, su propia
            animación de estado "feliz" (bounce infinito de Sheep) toma el relevo
            — el antiguo sheepBounce del wrapper sobraba y hacía doble rebote. */}
        <div style={{
          animation:"sheepEntrance 1.2s ease-out forwards",
          transformOrigin:"bottom center",
        }}>
          <MascotaCelebracion color={boColor} equipados={boEquipados} size={88}/>
        </div>

        {/* Llama que crece */}
        <div style={{
          animation:"flameGrow 1.4s 0.6s cubic-bezier(0.34,1.56,0.64,1) both",
          transformOrigin:"bottom center",
        }}>
          <Flame size={84} glow/>
        </div>

      </div>

      {/* Número de racha */}
      <div style={{
        display:"flex",alignItems:"center",gap:12,
        animation:"streakNumPop 0.6s 1.8s cubic-bezier(0.34,1.56,0.64,1) both",
      }}>
        <span style={{fontSize:90,lineHeight:1,filter:`drop-shadow(0 0 20px ${T.llamaGlow})`}}>🔥</span>
        <div style={{fontFamily:"'Nunito',sans-serif"}}>
          <div style={{fontSize:88,fontWeight:900,color:T.llamaGlow,lineHeight:1,
            textShadow:"0 0 30px rgba(255,100,0,0.8), 0 4px 0 rgba(0,0,0,0.6)"}}>
            {streak}
          </div>
        </div>
      </div>

      {/* Texto */}
      <div style={{
        marginTop:12,textAlign:"center",
        animation:"scaleIn 0.5s 2.2s both",
      }}>
        <div style={{fontSize:22,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",
          letterSpacing:"0.04em",marginBottom:4}}>
          {lang==="en"
            ? `${streak} day${streak!==1?"s":""} on fire!`
            : `¡${streak} día${streak!==1?"s":""} de racha!`}
        </div>
        <div style={{fontSize:14,color:"rgba(255,180,100,0.8)",fontFamily:"'DM Sans',sans-serif"}}>
          {lang==="en"
            ? `${boNombre||"Your sheep"} is proud of you 🐑`
            : `${boNombre||"Tu oveja"} está orgullosa de ti 🐑`}
        </div>
      </div>

    </div>
  );
}

// ─── All-missions overlay ─────────────────────────────────────────────────────
function MissionsOverlay({active}){
  if(!active)return null;
  return(
    <div style={{position:"fixed",inset:0,zIndex:10000,background:"#000",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",animation:"fadeInOut 2.8s ease forwards",pointerEvents:"none"}}>
      <div style={{fontSize:88,animation:"scaleIn 0.5s cubic-bezier(0.34,1.56,0.64,1)"}}>⭐</div>
      <div style={{fontSize:32,fontWeight:900,color:T.au1,fontFamily:"'Nunito',sans-serif",marginTop:14,animation:"scaleIn 0.5s 0.15s cubic-bezier(0.34,1.56,0.64,1) both",textAlign:"center"}}>{tx("¡Día Perfecto!")}</div>
      <div style={{fontSize:42,fontWeight:900,color:T.moneda,fontFamily:"'Nunito',sans-serif",marginTop:8,animation:"scaleIn 0.6s 0.35s cubic-bezier(0.34,1.56,0.64,1) both",display:"flex",alignItems:"center",gap:10}}>
        <span>+10 💎</span>
      </div>
      <div style={{marginTop:16,fontSize:15,color:"rgba(255,255,255,0.55)",fontFamily:"'DM Sans',sans-serif",animation:"scaleIn 0.5s 0.55s ease both"}}>{tx("Todas las misiones completadas")}</div>
    </div>
  );
}

// ─── Confetti ─────────────────────────────────────────────────────────────────
function Confetti({active}){
  if(!active)return null;
  const pieces=Array.from({length:22},(_,i)=>({l:`${Math.random()*100}%`,d:`${Math.random()*0.8}s`,c:[T.g1,T.au1,T.xp,T.pur,"#FF6B6B"][i%5],s:Math.random()*10+5}));
  return(<div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:9998,overflow:"hidden"}}>{pieces.map((p,i)=><div key={i} style={{position:"absolute",top:"-12px",left:p.l,width:p.s,height:p.s,background:p.c,borderRadius:"50%",animation:`confettiFall 1.8s ${p.d} ease-in forwards`}}/>)}</div>);
}

// ─── Wood card wrapper ────────────────────────────────────────────────────────
const Card=({children,style={}})=>(
  <div style={{background:T.bgWood,borderRadius:22,padding:"16px 18px",border:`2px solid ${T.bW}`,boxShadow:"0 6px 0 rgba(0,0,0,0.4)",marginBottom:14,...style}}>{children}</div>
);

// ═══ JUICE FASE 1 — Tareas C, D y E ══════════════════════════════════════════
// C: la racha con cuerpo temporal (fila L-D). D: meta de racha (compromiso
// declarado). E: pausa declarada gratis ("Me voy unos días").
// Todos los textos de cara al paciente viven en JUICE_TEXTOS para poder
// pasarles el MISMO test de términos prohibidos que a las frases del espejo
// (sin culpa, sin "solo", sin "deberías"): tests/juice_cde.test.mjs.

const JUICE_TEXTOS = {
  es: {
    metaPregunta: "¿Te comprometes a una meta de racha?",
    metaSub: "Declarar una meta ayuda a cumplirla. Y si un día se escapa, no pasa nada: la vuelves a elegir.",
    metaAhoraNo: "Ahora no",
    metaProgreso: "Meta de racha",
    metaElegir: "🎯 Ponerme una meta de racha",
    metaCambiar: "Cambiar meta",
    metaLograda: "¡Meta de {n} días cumplida!",
    metaLogradaSub: "Lo declaraste y lo has hecho. Esto es constancia de la de verdad.",
    metaSiguiente: "¿Siguiente meta?",
    metaSeguir: "Me quedo como estoy",
    diasUnidad: "días",
    pausaTitulo: "Me voy unos días",
    pausaIntro: "¿Vacaciones, un viaje, una semana complicada? Decláralo por adelantado y esos días no rompen tu racha. Gratis, sin gemas: el descanso no se paga.",
    pausaDesde: "Desde", pausaHasta: "Hasta",
    pausaBoton: "Declarar pausa",
    pausaActiva: "Pausa del {d} al {h}",
    pausaEspera: "Tu racha te espera. Nos vemos a la vuelta. 🧳",
    pausaCancelar: "Cancelar pausa",
    pausaConfirmar: "Toca de nuevo para confirmar ↺",
    pausaLimDias: "Las pausas duran hasta {n} días. Para ausencias más largas, escríbenos.",
    pausaLimTrim: "Ya has usado las {n} pausas de este trimestre. Si necesitas otra, escríbenos.",
    pausaFechas: "Revisa las fechas: el final tiene que ser igual o posterior al inicio, y el inicio no puede estar en el pasado.",
    pausaNota: "El escudo (💎) cubre el despiste de un día. La pausa cubre la vida.",
  },
  en: {
    metaPregunta: "Ready to commit to a streak goal?",
    metaSub: "Declaring a goal helps you reach it. And if a day slips by, nothing happens: you simply pick it again.",
    metaAhoraNo: "Not now",
    metaProgreso: "Streak goal",
    metaElegir: "🎯 Set a streak goal",
    metaCambiar: "Change goal",
    metaLograda: "{n}-day goal reached!",
    metaLogradaSub: "You declared it and you did it. That's real consistency.",
    metaSiguiente: "Next goal?",
    metaSeguir: "I'm good for now",
    diasUnidad: "days",
    pausaTitulo: "I'll be away a few days",
    pausaIntro: "Holidays, a trip, a tough week? Declare it in advance and those days won't break your streak. Free, no gems: rest is not something you pay for.",
    pausaDesde: "From", pausaHasta: "To",
    pausaBoton: "Declare pause",
    pausaActiva: "Pause from {d} to {h}",
    pausaEspera: "Your streak will be waiting. See you when you're back. 🧳",
    pausaCancelar: "Cancel pause",
    pausaConfirmar: "Tap again to confirm ↺",
    pausaLimDias: "Pauses last up to {n} days. For longer absences, get in touch.",
    pausaLimTrim: "You've used the {n} pauses for this quarter. If you need another one, get in touch.",
    pausaFechas: "Check the dates: the end must be on or after the start, and the start can't be in the past.",
    pausaNota: "The shield (💎) covers a one-day slip. The pause covers life.",
  },
};
const jt=(lang,k,vars={})=>{
  let s=(JUICE_TEXTOS[lang]||JUICE_TEXTOS.es)[k]||JUICE_TEXTOS.es[k]||k;
  for(const [kk,v] of Object.entries(vars)) s=s.split(`{${kk}}`).join(String(v));
  return s;
};

// ── Tarea E · helpers PUROS de pausa (testeables) ────────────────────────────
// LÍMITES (decididos y documentados, §7 del brief): máximo 2 pausas por
// TRIMESTRE NATURAL y 14 días por pausa. Suficiente para vacaciones de verano
// + un puente sin vaciar la mecánica de racha; ausencias mayores son
// conversación con el operador, no un botón.
const PAUSA_MAX_DIAS = 14;
const PAUSA_MAX_TRIMESTRE = 2;
const pausaRangos = (profile)=>{
  const r=[...(Array.isArray(profile?.pausas_hist)?profile.pausas_hist:[])];
  if(profile?.pausa_desde&&profile?.pausa_hasta&&!r.some(x=>x.d===profile.pausa_desde&&x.h===profile.pausa_hasta))
    r.push({d:profile.pausa_desde,h:profile.pausa_hasta});
  return r.filter(x=>x&&x.d&&x.h);
};
// ¿La fecha (clave ISO) cae dentro de alguna pausa declarada? Comparación de
// cadenas ISO: válida porque "YYYY-MM-DD" ordena igual que la fecha.
const pausaCubre = (profile,k)=> pausaRangos(profile).some(r=>r.d<=k&&k<=r.h);
const trimestreDe = (k)=> k.slice(0,4)+"T"+String(Math.floor((parseInt(k.slice(5,7),10)-1)/3)+1);
const pausasEnTrimestre = (hist,k)=> (Array.isArray(hist)?hist:[]).filter(p=>p&&p.d&&trimestreDe(p.d)===trimestreDe(k)).length;

// ── Tarea C · FilaSemanaRacha: la racha como semana, junto al contador ───────
// L M X J V S D con el estado real de cada día. Reglas innegociables del brief:
// el escudo SE VE (🛡️, no es un fallo), la pausa SE VE (🏖️, tampoco), y el día
// en curso sin registrar es un hueco NEUTRO — un día en curso no es un fallo, y
// un día pasado sin registrar tampoco se pinta de rojo ni con aspa: hueco vacío.
function FilaSemanaRacha({logs, profile, streak, lang, onElegirMeta}){
  const hoy=new Date(); hoy.setHours(12,0,0,0);
  const lunes=new Date(hoy); lunes.setDate(hoy.getDate()-((hoy.getDay()+6)%7));
  const hoyKey=toKey();
  const meta=profile?.meta_racha||0;
  const dias=Array.from({length:7},(_,i)=>{
    const d=new Date(lunes); d.setDate(lunes.getDate()+i);
    const k=toKey(d);
    const reg=!!(logs||[]).find(l=>l.date===k&&l.diet);
    const escudo=reg&&lsGet(`gbh:escudo:${profile?.id}:${k}`,false);
    const pausa=pausaCubre(profile,k);
    return {k,lbl:WLABELS[i],reg,escudo,pausa,esHoy:k===hoyKey,futuro:k>hoyKey};
  });
  return(
    <Card style={{padding:"12px 16px 11px",marginBottom:12}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:9}}>
        <span style={{fontSize:18,lineHeight:1}}>🔥</span>
        <span style={{fontWeight:900,fontSize:14,color:T.t1,fontFamily:"'Nunito',sans-serif",flex:1}}>
          {streak} {jt(lang,"diasUnidad")}
        </span>
        {meta>0&&(
          <button onClick={onElegirMeta} title={jt(lang,"metaCambiar")} style={{background:"none",border:"none",cursor:"pointer",padding:0,display:"flex",alignItems:"center",gap:5,fontFamily:"'Nunito',sans-serif"}}>
            <span style={{fontSize:11,fontWeight:900,color:Math.min(streak,meta)>=meta?T.au1:T.t2}}>🎯 {Math.min(streak,meta)}/{meta}</span>
          </button>
        )}
      </div>
      <div style={{display:"flex",gap:5}}>
        {dias.map(d=>{
          let icono="", bg="rgba(255,255,255,0.04)", borde="rgba(255,255,255,0.10)", op=1;
          if(d.pausa&&!d.reg){ icono="🏖️"; bg=alpha(T.au1,0.10); borde=alpha(T.au1,0.35); }
          else if(d.escudo){ icono="🛡️"; bg=alpha(T.platos,0.12); borde=alpha(T.platos,0.4); }
          else if(d.reg){ icono="🔥"; bg=alpha(T.g1,0.14); borde=alpha(T.g1,0.5); }
          else if(d.futuro){ op=0.35; }
          // hoy sin registrar: hueco neutro con borde vivo — "en curso", jamás fallo
          const bordeFinal=d.esHoy&&!d.reg?`2px dashed ${alpha(T.au1,0.55)}`:`1.5px solid ${borde}`;
          return(
            <div key={d.k} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3,opacity:op}}>
              <div style={{width:"100%",aspectRatio:"1",maxWidth:38,borderRadius:11,background:bg,border:bordeFinal,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,lineHeight:1}}>
                {icono}
              </div>
              <span style={{fontSize:8.5,fontWeight:900,color:d.esHoy?T.au1:T.t3,fontFamily:"'Nunito',sans-serif"}}>{d.lbl}</span>
            </div>
          );
        })}
      </div>
      {meta>0&&(
        <BarraProgreso pct={Math.min(100,Math.round(Math.min(streak,meta)/meta*100))}
          color={`linear-gradient(90deg,${T.g1},${T.g2})`} alto={7} radio={7}
          fondo="rgba(255,255,255,0.07)" style={{marginTop:9}}/>
      )}
      {!meta&&lsGet(`gbh:metaracha:ask:${profile?.id}`,false)&&(
        <button onClick={onElegirMeta} style={{marginTop:8,background:"none",border:"none",color:T.t2,fontWeight:800,fontSize:11.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:0}}>
          {jt(lang,"metaElegir")}
        </button>
      )}
    </Card>
  );
}

// ── Tarea D · Selector de meta de racha ──────────────────────────────────────
// Cialdini: el compromiso ACTIVO y VISIBLE es el que se cumple. Al fallar la
// meta no pasa NADA (ni mensaje, ni penalización): el compromiso motiva por
// haberlo declarado, no por el castigo.
const METAS_RACHA=[7,14,30,50];
function MetaRachaSelector({streak, metaActual, lang, onElegir, onCerrar}){
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={onCerrar}/>
      <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
        border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
        boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:REDUCED_MOTION()?"none":"popIn 0.25s ease"}}>
        <div style={{fontSize:46,marginBottom:8}}>🎯</div>
        <div style={{fontWeight:900,fontSize:18,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
          {jt(lang,"metaPregunta")}
        </div>
        <div style={{fontSize:13,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:16}}>
          {jt(lang,"metaSub")}
        </div>
        <div style={{display:"flex",gap:8,marginBottom:12}}>
          {METAS_RACHA.map(n=>{
            const on=metaActual===n;
            return(
              <button key={n} onClick={()=>onElegir(n)} style={{flex:1,padding:"14px 0",borderRadius:14,cursor:"pointer",
                background:on?alpha(T.g1,0.25):"rgba(255,255,255,0.07)",
                border:on?`2px solid ${T.g1}`:"1.5px solid rgba(255,255,255,0.15)",
                color:on?T.g2:T.t1,fontWeight:900,fontSize:16,fontFamily:"'Nunito',sans-serif"}}>
                {n}<div style={{fontSize:9,fontWeight:800,color:T.t3,marginTop:2}}>{jt(lang,"diasUnidad")}</div>
              </button>
            );
          })}
        </div>
        <button onClick={onCerrar} style={{background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
          {jt(lang,"metaAhoraNo")}
        </button>
      </div>
    </div>
  );
}

// Celebración PROPIA al alcanzar la meta — la protagoniza la oveja del paciente
// (mismo punto de sustitución que la racha). Ofrece la siguiente meta sin
// obligar: "me quedo como estoy" es una salida digna, no un fracaso.
function MetaLogradaOverlay({meta, boColor, boEquipados, lang, onElegir, onCerrar}){
  const siguientes=METAS_RACHA.filter(n=>n>meta);
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={onCerrar}/>
      <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
        border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"24px 22px 20px",textAlign:"center",
        boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:REDUCED_MOTION()?"none":"popIn 0.3s cubic-bezier(0.34,1.56,0.64,1)"}}>
        <MascotaCelebracion color={boColor} equipados={boEquipados} size={92} style={{margin:"0 auto 4px"}}/>
        <div style={{fontSize:34,lineHeight:1,marginBottom:6}}>🏆</div>
        <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:6}}>
          {jt(lang,"metaLograda",{n:meta})}
        </div>
        <div style={{fontSize:13,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:16}}>
          {jt(lang,"metaLogradaSub")}
        </div>
        {siguientes.length>0&&(<>
          <div style={{fontSize:12,fontWeight:900,color:T.t2,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>{jt(lang,"metaSiguiente")}</div>
          <div style={{display:"flex",gap:8,marginBottom:12}}>
            {siguientes.map(n=>(
              <button key={n} onClick={()=>onElegir(n)} style={{flex:1,padding:"13px 0",borderRadius:14,cursor:"pointer",
                background:"rgba(255,255,255,0.07)",border:"1.5px solid rgba(255,255,255,0.15)",
                color:T.t1,fontWeight:900,fontSize:15,fontFamily:"'Nunito',sans-serif"}}>
                {n}<div style={{fontSize:9,fontWeight:800,color:T.t3,marginTop:2}}>{jt(lang,"diasUnidad")}</div>
              </button>
            ))}
          </div>
        </>)}
        <button onClick={onCerrar} style={{background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
          {jt(lang,"metaSeguir")}
        </button>
      </div>
    </div>
  );
}

// ── Tarea E · Tarjeta "Me voy unos días" ─────────────────────────────────────
// EL punto del brief que no es de gráficos: la culpa anticipada es motivo de
// baja documentado. El permiso es GRATIS y por adelantado. El escudo de 200 💎
// se queda para el despiste de un día: son cosas distintas y van en tarjetas
// distintas a propósito.
function PausaCard({profile, lang, onDeclarar, onCancelar}){
  const hoyKey=toKey();
  const [desde,setDesde]=React.useState(hoyKey);
  const [hasta,setHasta]=React.useState(hoyKey);
  const [error,setError]=React.useState("");
  const [conf,setConf]=React.useState(false);
  const activa=profile?.pausa_desde&&profile?.pausa_hasta&&profile.pausa_hasta>=hoyKey;
  const inp={background:"rgba(0,0,0,0.25)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:12,
    padding:"10px 12px",color:T.t1,fontSize:13,fontFamily:"'DM Sans',sans-serif",width:"100%",boxSizing:"border-box",colorScheme:"dark"};
  const declarar=()=>{
    setError("");
    if(!desde||!hasta||hasta<desde||desde<hoyKey){ setError(jt(lang,"pausaFechas")); return; }
    const dias=Math.round((new Date(hasta)-new Date(desde))/86400000)+1;
    if(dias>PAUSA_MAX_DIAS){ setError(jt(lang,"pausaLimDias",{n:PAUSA_MAX_DIAS})); return; }
    if(pausasEnTrimestre(profile?.pausas_hist,desde)>=PAUSA_MAX_TRIMESTRE){ setError(jt(lang,"pausaLimTrim",{n:PAUSA_MAX_TRIMESTRE})); return; }
    onDeclarar(desde,hasta);
  };
  return(
    <Card style={{marginTop:4}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
        <span style={{fontSize:18}}>🧳</span>
        <div style={{fontSize:15,fontWeight:900,fontFamily:"'Nunito',sans-serif",color:T.t1}}>{jt(lang,"pausaTitulo")}</div>
      </div>
      {activa?(<>
        <div style={{fontSize:13,fontWeight:900,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:4}}>
          🏖️ {jt(lang,"pausaActiva",{d:profile.pausa_desde,h:profile.pausa_hasta})}
        </div>
        <div style={{fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:10}}>
          {jt(lang,"pausaEspera")}
        </div>
        <button onClick={()=>{ if(!conf){ setConf(true); setTimeout(()=>setConf(false),2500); return; } setConf(false); onCancelar(); }}
          style={{background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.15)",borderRadius:12,
          padding:"9px 14px",color:T.t2,fontWeight:800,fontSize:12,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
          {conf?jt(lang,"pausaConfirmar"):jt(lang,"pausaCancelar")}
        </button>
      </>):(<>
        <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:10}}>
          {jt(lang,"pausaIntro")}
        </div>
        <div style={{display:"flex",gap:8,marginBottom:10}}>
          <div style={{flex:1}}>
            <div style={{fontSize:10,color:T.t3,fontWeight:800,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>{jt(lang,"pausaDesde")}</div>
            <input type="date" value={desde} min={hoyKey} onChange={e=>setDesde(e.target.value)} style={inp}/>
          </div>
          <div style={{flex:1}}>
            <div style={{fontSize:10,color:T.t3,fontWeight:800,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>{jt(lang,"pausaHasta")}</div>
            <input type="date" value={hasta} min={desde||hoyKey} onChange={e=>setHasta(e.target.value)} style={inp}/>
          </div>
        </div>
        {error&&<div style={{fontSize:11.5,color:T.au1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:10}}>⚠️ {error}</div>}
        <button onClick={declarar} style={{width:"100%",padding:"13px",borderRadius:14,border:"none",cursor:"pointer",
          background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:14,
          fontFamily:"'Nunito',sans-serif",boxShadow:`0 4px 0 ${T.g3}`,marginBottom:8}}>
          {jt(lang,"pausaBoton")}
        </button>
        <div style={{fontSize:10.5,color:T.t3,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45}}>
          {jt(lang,"pausaNota")}
        </div>
      </>)}
    </Card>
  );
}


// ─── Floating reward chip (+XP / +💎) ────────────────────────────────────────
function FloatReward({items}){
  // items: [{id, label, color}]
  return(
    <div style={{position:"fixed",top:"38%",left:"50%",transform:"translateX(-50%)",zIndex:9997,display:"flex",flexDirection:"column",alignItems:"center",gap:8,pointerEvents:"none"}}>
      {items.map((it,i)=>(
        <div key={it.id} style={{
          background:"rgba(0,0,0,0.82)",
          border:`2px solid ${it.color}`,
          borderRadius:30,padding:"8px 22px",
          fontSize:20,fontWeight:900,color:it.color,
          fontFamily:"'Nunito',sans-serif",
          animation:`floatUp 1.4s ${i*0.18}s ease forwards`,
          whiteSpace:"nowrap",
          boxShadow:`0 4px 20px ${it.color}60`,
        }}>{it.label}</div>
      ))}
    </div>
  );
}

// ─── Level-up overlay ─────────────────────────────────────────────────────────
// ─── Helper: próxima recompensa desde un nivel dado ──────────────────────────
function getNextReward(currentLevel){
  for(let i=currentLevel+1; i<=500; i++){
    const r=LEVEL_REWARDS[i];
    if(r?.special) return {level:i, diff:i-currentLevel, reward:r};
  }
  return null;
}

// ─── LevelUpOverlay — pop-up animado al subir de nivel ───────────────────────
function LevelUpOverlay({active,level,reward,patientName,streak,lang,onClose}){
  // ⚠️ Hooks ANTES de cualquier return: con el useLang tras el `return null`,
  // el primer nivel subido pasaba el componente de 0 a 1 hooks y React
  // reventaba el render justo en el instante de la celebración.
  const t       = useLang();
  if(!active)return null;

  const isMilestone = level%50===0||level===500;
  const isFreeMeal  = reward?.freeMeal;
  const next    = getNextReward(level);

  // Colores de fondo según importancia
  const bg = level===500
    ?`linear-gradient(135deg,#7B2FBE,${T.moneda})`
    : isMilestone
      ?"linear-gradient(135deg,#0D2A0A,#1A5C10)"
      :"rgba(6,14,6,0.97)";

  // Icono principal
  const icon = level===500?"🏆":isMilestone?"👑":reward?.report?"📊":isFreeMeal?"🍽️":reward?.shield?"🛡️":"⭐";

  // Texto motivacional final
  const motivText = level===500
    ? (lang==="en"?"ABSOLUTE LEGEND! 🔥":"¡LEYENDA ABSOLUTA! 🔥")
    : isMilestone
      ? (lang==="en"?"Epic milestone reached!":"¡Hito épico alcanzado!")
      : (lang==="en"?"Keep going, unstoppable!":"¡Sigue imparable! 💪");

  return(
    <div
      onClick={reward?.report ? undefined : onClose}
      className="centro-col" style={{
        position:"fixed",inset:0,zIndex:10001,background:bg,
        display:"flex",flexDirection:"column",alignItems:"center",
        justifyContent:"center",
        animation:reward?.report?"popIn 0.4s ease":"fadeInOut 4.5s ease forwards",
        pointerEvents:reward?.report?"auto":"auto",
        padding:"24px 20px",overflowY:"auto",
      }}><Atras cerrar={onClose}/>

      {/* ── Confetti background for milestones ── */}
      {isMilestone&&(
        <div style={{position:"absolute",inset:0,overflow:"hidden",pointerEvents:"none",zIndex:0}}>
          {[...Array(20)].map((_,i)=>(
            <div key={i} style={{
              position:"absolute",
              left:`${Math.random()*100}%`,
              top:`${Math.random()*100}%`,
              width:8,height:8,
              borderRadius:"50%",
              background:[T.moneda,"#C8FF40",T.platos,"#FF8080","#A78BFA"][i%5],
              animation:`confettiFall ${1.5+Math.random()*2}s ${Math.random()*1}s ease-in forwards`,
              opacity:0.8,
            }}/>
          ))}
        </div>
      )}

      <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",alignItems:"center",width:"100%",maxWidth:340}}>

        {/* ── Icono principal ── */}
        <div style={{
          filter:isMilestone?"drop-shadow(0 0 24px rgba(255,215,0,0.6))":"none",
          marginBottom:14,
        }}>
          <Moneda3D size={isMilestone?148:124} quieta={REDUCED_MOTION()}>{icon}</Moneda3D>
        </div>

        {/* ── "NIVEL ALCANZADO" ── */}
        <div style={{
          fontSize:11,fontWeight:900,
          color:"rgba(255,255,255,0.5)",
          fontFamily:"'DM Sans',sans-serif",
          textTransform:"uppercase",letterSpacing:"0.2em",
          animation:"scaleIn 0.5s 0.15s both",
          marginBottom:4,
        }}>
          {lang==="en"?"LEVEL REACHED":"NIVEL ALCANZADO"}
        </div>

        {/* ── Número de nivel ── */}
        <div style={{
          fontSize:90,fontWeight:900,color:T.moneda,
          fontFamily:"'Nunito',sans-serif",lineHeight:1,
          animation:"scaleIn 0.7s 0.3s cubic-bezier(0.34,1.56,0.64,1) both",
          textShadow:"0 4px 30px rgba(255,215,0,0.5)",
          marginBottom:16,
        }}>
          {level}
        </div>

        {/* ── Racha ── */}
        {streak>0&&(
          <div style={{
            display:"flex",alignItems:"center",gap:8,
            background:"rgba(255,128,64,0.18)",
            border:"2px solid rgba(255,128,64,0.5)",
            borderRadius:20,padding:"8px 20px",
            marginBottom:14,
            animation:"scaleIn 0.5s 0.45s both",
          }}>
            <span style={{fontSize:22}}>🔥</span>
            <div style={{fontFamily:"'Nunito',sans-serif"}}>
              <div style={{fontSize:20,fontWeight:900,color:"#FF8040",lineHeight:1}}>
                {streak}
              </div>
              <div style={{fontSize:10,color:"rgba(255,180,140,0.8)",fontWeight:700,
                textTransform:"uppercase",letterSpacing:"0.1em"}}>
                {lang==="en"?"day streak":"días de racha"}
              </div>
            </div>
          </div>
        )}

        {/* ── Recompensa actual (si la hay) ── */}
        {reward&&(
          <div style={{
            display:"flex",flexDirection:"column",alignItems:"center",gap:8,
            width:"100%",marginBottom:14,
            animation:"scaleIn 0.5s 0.55s both",
          }}>
            {reward.frame>0&&FRAMES[reward.frame]&&(
              <div style={{
                background:"rgba(255,255,255,0.08)",
                border:`2px solid ${FRAMES[reward.frame].color}`,
                borderRadius:18,padding:"10px 24px",fontSize:15,
                fontWeight:900,color:FRAMES[reward.frame].color,textAlign:"center",
                width:"100%",
              }}>
                🖼️ {lang==="en"
                  ? FRAMES[reward.frame].label.replace("Marco","Frame")+" unlocked"
                  : FRAMES[reward.frame].label+" desbloqueado"}
                <div style={{fontSize:11,fontWeight:600,opacity:0.8,marginTop:3}}>
                  {lang==="en"?"Visible in your profile and ranking":"Visible en tu perfil y en el ranking"}
                </div>
              </div>
            )}
            {reward.report&&(()=>{
              const waMsg = encodeURIComponent(
                lang==="en"
                  ? `Hi, I'm ${patientName||"your patient"} and I just reached level ${level} on the GBH app. I've unlocked my free progress report. Can you send it to me? 📊`
                  : `Hola, soy ${patientName||"tu paciente"} y acabo de alcanzar el nivel ${level} en la app GBH. He desbloqueado mi informe de progreso gratuito. ¿Puedes enviármelo? 📊`
              );
              const mailSubject = encodeURIComponent(`${lang==="en"?"Progress report":"Informe de progreso"} — ${lang==="en"?"Level":"Nivel"} ${level} — ${patientName||""}`);
              const mailBody = encodeURIComponent(lang==="en"
                ? `Hi,\n\nI just reached Level ${level} on the GBH Nutrition app and unlocked my progress report.\n\nCould you send it to me?\n\nThanks!`
                : `Hola,\n\nAcabo de alcanzar el Nivel ${level} en la app de GBH Nutrición y he desbloqueado mi informe de progreso.\n\n¿Puedes enviármelo?\n\n¡Gracias!`
              );
              return(
                <div style={{background:"rgba(100,181,246,0.12)",border:`2px solid ${T.platos}`,
                  borderRadius:20,padding:"16px 20px",textAlign:"center",width:"100%"}}>
                  <div style={{fontSize:15,fontWeight:900,color:T.platos,marginBottom:4}}>
                    📊 {lang==="en"?"Progress report unlocked":"Informe desbloqueado"}
                  </div>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.65)",
                    fontFamily:"'DM Sans',sans-serif",marginBottom:14}}>
                    {lang==="en"?"Tap to request it now":"Toca para solicitarlo ahora"}
                  </div>
                  <div style={{display:"flex",gap:10,justifyContent:"center"}}>
                    <a href={`https://wa.me/${GBH_WHATSAPP}?text=${waMsg}`}
                      target="_blank" rel="noreferrer"
                      style={{display:"flex",alignItems:"center",gap:7,padding:"11px 18px",
                        borderRadius:16,background:"#25D366",color:T.t1,fontWeight:900,
                        fontSize:14,textDecoration:"none",fontFamily:"'Nunito',sans-serif",
                        boxShadow:"0 4px 0 #1aad4e"}}>
                      <span style={{fontSize:18}}>📱</span> WhatsApp
                    </a>
                    <a href={`mailto:${GBH_EMAIL}?subject=${mailSubject}&body=${mailBody}`}
                      style={{display:"flex",alignItems:"center",gap:7,padding:"11px 18px",
                        borderRadius:16,background:"rgba(255,255,255,0.12)",
                        border:"1.5px solid rgba(255,255,255,0.25)",color:T.t1,fontWeight:900,
                        fontSize:14,textDecoration:"none",fontFamily:"'Nunito',sans-serif",
                        boxShadow:"0 4px 0 rgba(0,0,0,0.3)"}}>
                      <span style={{fontSize:18}}>✉️</span> Email
                    </a>
                  </div>
                  <button onClick={onClose}
                    style={{marginTop:14,background:"none",border:"none",
                      color:"rgba(255,255,255,0.45)",fontSize:12,cursor:"pointer",
                      fontFamily:"'DM Sans',sans-serif"}}>
                    {lang==="en"?"Close":"Cerrar"}
                  </button>
                </div>
              );
            })()}
            {reward.freeMeal&&!reward.report&&(
              <div style={{background:alpha(T.au1,0.18),border:`2px solid ${T.moneda}`,
                borderRadius:18,padding:"10px 24px",fontSize:15,fontWeight:900,
                color:T.moneda,width:"100%",textAlign:"center"}}>
                🍽️ {lang==="en"?"Free meal unlocked!":"¡Comida libre desbloqueada!"}
              </div>
            )}
            {reward.shield&&!reward.frame&&(
              <div style={{background:"rgba(100,181,246,0.18)",border:`2px solid ${T.platos}`,
                borderRadius:18,padding:"8px 20px",fontSize:14,fontWeight:900,
                color:T.platos,textAlign:"center"}}>
                🛡️ {lang==="en"?"Shield earned!":"¡Escudo ganado!"}
              </div>
            )}
            <div style={{fontSize:16,fontWeight:900,color:"#C8FF40"}}>+{reward.gems} 💎</div>
          </div>
        )}

        {/* ── Próxima recompensa ── */}
        {next&&level<500&&(
          <div style={{
            background:"rgba(255,255,255,0.06)",
            border:"1.5px solid rgba(255,255,255,0.14)",
            borderRadius:16,padding:"10px 18px",
            textAlign:"center",width:"100%",
            animation:"scaleIn 0.5s 0.7s both",
            marginBottom:12,
          }}>
            <div style={{fontSize:11,color:"rgba(255,255,255,0.45)",fontFamily:"'DM Sans',sans-serif",
              textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:4}}>
              {lang==="en"?"Next reward":"Próxima recompensa"}
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              <div style={{
                background:alpha(T.g1,0.15),border:`1.5px solid ${alpha(T.g1,0.3)}`,
                borderRadius:20,padding:"4px 14px",
                fontSize:13,fontWeight:900,color:"#C8FF40",
                fontFamily:"'Nunito',sans-serif",
              }}>
                {lang==="en"
                  ? `${next.diff} level${next.diff!==1?"s":""} away · Lv ${next.level}`
                  : `${next.diff} nivel${next.diff!==1?"es":""} más · Nv ${next.level}`}
              </div>
              <span style={{fontSize:18}}>
                {next.reward.frame>0?"🖼️":next.reward.report?"📊":next.reward.freeMeal?"🍽️":next.reward.shield?"🛡️":"⭐"}
              </span>
            </div>
          </div>
        )}

        {/* ── Mensaje final ── */}
        <div style={{
          fontSize:15,fontWeight:800,color:"rgba(255,255,255,0.75)",
          fontFamily:"'Nunito',sans-serif",
          animation:"scaleIn 0.5s 0.85s both",
          textAlign:"center",marginBottom:16,
        }}>
          {motivText}
        </div>

        {/* ── Toca para continuar (si no hay report) ── */}
        {!reward?.report&&(
          <div style={{
            fontSize:11,color:"rgba(255,255,255,0.3)",
            fontFamily:"'DM Sans',sans-serif",
            animation:"scaleIn 0.4s 1s both",
          }}>
            {lang==="en"?"Tap anywhere to continue":"Toca en cualquier lugar para continuar"}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── "Vuelve mañana" card ─────────────────────────────────────────────────────
function TomorrowCard({name,streak}){
  const t=useLang();
  const n=name.split(" ")[0];
  return(
    <div style={{background:`linear-gradient(135deg,${alpha(T.g3,0.35)},${alpha(T.g1,0.15)})`,border:`2px solid ${T.g1}`,borderRadius:24,padding:"22px 20px",textAlign:"center",marginBottom:14,boxShadow:`0 6px 0 ${T.g3}`}}>
      <div style={{fontSize:40,marginBottom:8}}>🌙</div>
      <div style={{fontSize:20,fontWeight:900,color:T.g2,marginBottom:6}}>{t("tomorrowTitle",{n})}</div>
      <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:14}}>
        {t("tomorrowDesc")}<br/>{t("tomorrowStreak",{s:streak})}
      </div>
      <div style={{display:"flex",justifyContent:"center",gap:10}}>
        <div style={{background:"rgba(255,255,255,0.07)",borderRadius:16,padding:"10px 20px",fontSize:13,fontWeight:800,color:T.au1}}>{t("tomorrowBack")}</div>
      </div>
    </div>
  );
}

// ─── Hydration tracker (vasos de agua) ───────────────────────────────────────
function HydrationWidget({done,onToggle}){
  const t=useLang();
  const todayStr = toKey();
  const [glasses,setGlasses]=useState(()=>{
    try{
      // Solo recuperar vasos del día actual
      const saved = localStorage.getItem("gbh:glasses:"+(window.__gbhUID||"")+":"+todayStr);
      return saved ? Math.min(parseInt(saved)||0, 8) : 0;
    }catch{return 0;}
  });
  const target=8;

  const isMounted = useRef(false);

  // Solo llamar onToggle cuando glasses cambia (no en el mount inicial)
  useEffect(()=>{
    if(!isMounted.current){ isMounted.current=true; return; }
    if(glasses>=target && !done) onToggle();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[glasses]);

  // Si ya está done desde el servidor pero glasses<target, sincronizar vasos visualmente (sin llamar onToggle)
  useEffect(()=>{
    if(done && glasses<target){
      setGlasses(target);
      try{ localStorage.setItem("gbh:glasses:"+(window.__gbhUID||"")+":"+todayStr, target); }catch{}
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[done]);

  const addGlass=()=>{
    if(done || glasses>=target) return;
    const ng = glasses + 1;
    setGlasses(ng);
    SFX.water(); // sonido directo (no pasa sfx como prop)
    try{ localStorage.setItem("gbh:glasses:"+(window.__gbhUID||"")+":"+todayStr, ng); }catch{}
  };
  const pct=Math.min((glasses/target)*100,100);
  return(
    <div style={{background:done?`linear-gradient(135deg,${alpha(T.g3,0.45)},${alpha(T.g1,0.2)})`:T.bgCard,border:`2px solid ${done?T.g1:T.bW}`,borderRadius:20,padding:"14px 16px",marginBottom:10,boxShadow:done?`0 5px 0 ${T.g3}`:"0 4px 0 rgba(0,0,0,0.4)"}}>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:10}}>
        <div style={{width:38,height:38,borderRadius:14,background:done?T.g1:"rgba(41,182,246,0.2)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontWeight:900,fontSize:done?18:15,color:done?T.t1:"#29B6F6",boxShadow:done?`0 3px 0 ${T.g3}`:"0 3px 0 rgba(0,0,0,0.5)",border:`2px solid ${done?T.g3:"#0288D1"}`}}>
          {done?"✓":`${glasses}/${target}`}
        </div>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:22}}>💧</span>
            <div>
              <div style={{fontSize:14,fontWeight:800,color:done?T.t1:"rgba(255,255,255,0.55)"}}>{t("hydrationLabel")}</div>
              <div style={{fontSize:11,color:T.au1,fontWeight:700}}>{t("hydrationXP",{g:glasses,target})}{done?` · ${t("hydrationDone")}`:""}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{background:"rgba(255,255,255,0.08)",borderRadius:10,height:10,overflow:"hidden",marginBottom:10,boxShadow:"inset 0 2px 4px rgba(0,0,0,0.3)"}}>
        <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,#29B6F6,#0288D1)`,borderRadius:10,transition:"width 0.4s ease",boxShadow:"0 0 8px #29B6F660"}}/>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {Array.from({length:target},(_,i)=>(
          <button key={i} onClick={addGlass} disabled={done||i<glasses} style={{
            width:34,height:38,borderRadius:10,border:`2px solid ${i<glasses?"#0288D1":"rgba(255,255,255,0.12)"}`,
            background:i<glasses?"rgba(41,182,246,0.25)":"rgba(255,255,255,0.06)",
            cursor:done||i<glasses?"default":"pointer",
            fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",
            transition:"all 0.2s",boxShadow:i<glasses?"0 2px 0 #0277BD":"0 2px 0 rgba(0,0,0,0.4)",
          }}>
            {i<glasses?"🥤":"🫙"}
          </button>
        ))}
      </div>
      {!done&&glasses<target&&<div style={{fontSize:10,color:T.t2,marginTop:8,fontFamily:"'DM Sans',sans-serif"}}>{t("hydrationHint",{target})}</div>}
    </div>
  );
}

// ─── Objetivo de calorías: un solo cálculo para la calculadora y para el alta ──
/** Devuelve { res, perfil } o null si falta un dato. No escribe nada. */
export function calcularObjetivo({sex,height,age,ent,goal,currentW,plazo},lang){
  const actIdx=entrenosACategoria(ent);
  const edadIdx=(age===""||age==null)?null:parseInt(age,10);
  const k=calcularKcal({sexo:sex,altura:height,peso:currentW,edadIdx,actIdx,objetivo:goal,plazoDias:plazo});
  if(!k) return null;
  const dias=pidePlazo(currentW,k.goalW)?plazoValido(plazo):null;   // null = el plazo de siempre, 90 días
  const now=new Date().toISOString();
  const h=Math.round(parseFloat(String(height).replace(",",".")));
  return {
    res:{
      // `at` es la fecha en ISO: `date` es texto para el ojo ('04 jul 2026') y
      // no sirve para comparar cuál de dos resultados es el más reciente.
      bmr:k.bmr,tdee:k.tdee,adj:k.adj,target:k.target,
      loseGain:k.goalW&&k.goalW!==Number(currentW)?(currentW>k.goalW?"deficit":"surplus"):null,at:now,
      inputs:{sex,height:String(height),age:String(edadIdx),act:String(actIdx),ent:String(ent),goal:String(goal??""),plazo:dias??""},plazo:dias,
      goalW:k.goalW,currentW,date:new Date().toLocaleDateString(lang==="en"?"en-GB":"es-ES",{day:"2-digit",month:"short",year:"numeric"})
    },
    perfil:{sex,height_cm:h,age_range:AGE_LABELS[edadIdx],activity:ACT_LABELS[actIdx],
      target_kcal:k.target,calc_updated_at:now,goal_weight:k.goalW},
  };
}

/** Guarda el objetivo en el móvil y en Supabase. La promesa acaba con todo escrito: la programación
    que se prepare después sale ya con estas kcal. */
export function guardarObjetivo(profile,{res,perfil}){
  const id=profile.id;
  // 1 localStorage — acceso inmediato offline
  lsSet(`gbh:calc:saved:${id}`,res);
  lsSet(`gbh:p:${id}`,{...profile,...perfil});
  // 1b Supabase: el resultado completo viaja en weekly_state.calc para que
  //    sobreviva a borrados de caché (si no, había que recalcular el objetivo)
  patchWeeklyState(id, mergeWeeklyState(id, { calc: res }));
  // 2 Supabase: historial completo en calorie_targets
  const historial=sbReq("POST","calorie_targets",{
    profile_id:id,sex:perfil.sex,height_cm:perfil.height_cm,
    age_range:perfil.age_range,activity:perfil.activity,current_weight:res.currentW,
    goal_weight:res.goalW||null,plazo_dias:res.plazo||null,bmr:res.bmr,tdee:res.tdee,
    adjustment:res.adj,target_kcal:res.target,
    lose_gain:res.loseGain,calculated_at:res.at,
  });
  // 3 Supabase: patient_config SOLO con los campos de la calculadora.
  //   OJO: el upsert con merge-duplicates SOBREESCRIBE lo que envíes, así que
  //   aquí NO van tipo_dieta / patron_dias / dist_* — esos los elige el
  //   paciente en la pantalla "Configura tu plan" y recalcular el objetivo
  //   no debe machacárselos.
  const config=sbReq("POST","patient_config?on_conflict=profile_id",{
    profile_id:   id,
    kcal_objetivo: res.target,
    auto_generado: true,
    altura_cm:    perfil.height_cm,
    sexo:         perfil.sex,
    actividad:    perfil.activity,
  });
  // 4 Supabase: el perfil con los datos antropométricos
  return Promise.all([historial,config,sbReq("PATCH",`profiles?id=eq.${id}`,perfil)]);
}

/** Entrenos a la semana de su último cálculo; "" si es de antes de preguntarlos. */
export const entrenosSabidos=(id)=>lsGet(`gbh:calc:saved:${id}`,null)?.inputs?.ent??"";
/** Los consejos y avisos que ya ha cerrado, en este móvil o en otro: {id:"AAAA-MM-DD"}. */
export const leerVistos=(id)=>unirVistos((lsGet(WSTATE_KEY(id),{})||{}).consejos, lsGet(`gbh:consejos:${id}`,{}));
export const apuntarVisto=(id,clave)=>{
  const v={...leerVistos(id),[clave]:toKey()};
  lsSet(`gbh:consejos:${id}`,v);
  patchWeeklyState(id,mergeWeeklyState(id,{consejos:v}));
};

/** Tras aceptar un ajuste por su peso (AvisoPeso.jsx): la base ya tiene las kcal nuevas; aquí se ponen
    al día el perfil y el «calc» de este móvil, que solo vale si coincide con profiles.target_kcal.
    `base` son las kcal de su objetivo sin ajustar. Devuelve el perfil nuevo. */
export function guardarKcalAjustadas(profile,kcal,base){
  const id=profile.id, perfil={...profile,target_kcal:kcal};
  lsSet(`gbh:p:${id}`,perfil);
  const calc=lsGet(`gbh:calc:saved:${id}`,null);
  if(calc?.tdee){
    const nuevo={...calc,target:kcal,adj:calc.tdee-kcal,base:kcal===base?null:base};
    lsSet(`gbh:calc:saved:${id}`,nuevo);
    patchWeeklyState(id,mergeWeeklyState(id,{calc:nuevo}));
  }
  return perfil;
}

/** «¿Cuántas veces entrenas a la semana?» — de 0 a 8+, un toque. */
export function BotonesEntrenos({valor,onElegir,lang}){
  const EN=lang==="en";
  return(
    <div>
      <div role="radiogroup" aria-label={EN?"Workouts per week":"Entrenos a la semana"} style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
        {ENTRENOS.map(n=>{
          const on=String(valor)===String(n);
          return(
            <button key={n} type="button" role="radio" aria-checked={on} data-entrenos={n} onClick={()=>onElegir(String(n))}
              style={{minHeight:52,borderRadius:14,border:`2.5px solid ${on?T.g1:"rgba(255,255,255,0.12)"}`,background:on?alpha(T.g1,0.18):"rgba(255,255,255,0.05)",color:on?T.g1:T.cr,fontSize:19,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif",boxShadow:on?`0 4px 0 ${T.g3}`:"0 3px 0 rgba(0,0,0,0.4)"}}>
              {n===0?(EN?"None":"Ninguna"):n===8?(EN?"8 or more":"8 o más"):n}
            </button>
          );
        })}
      </div>
      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:10,lineHeight:1.5}}>
        {EN?"Count sessions, not days: gym, running, classes, matches… A stroll does not count."
           :"Cuenta sesiones, no días: gimnasio, correr, clases, partidos… Pasear no cuenta."}
      </div>
    </div>
  );
}

// ─── CalcTab — Calculadora calórica con resultado persistido ─────────────────
function CalcTab({weights,profile,setProfile,lang}){
  const t=useLang();
  const calcKey = `gbh:calc:saved:${profile?.id||"anon"}`;   // ← clave por usuario
  const currentW=weights.filter(w=>!w.isInitial).slice(-1)[0]?.weight??weights.find(w=>w.isInitial)?.weight??null;
  const goalW=profile?.goal_weight??null;

  // Pre-relleno: el perfil guarda etiquetas ('26-35', 'moderate') y aquí se
  // traducen de vuelta. Hace falta desde que el resultado guardado puede venir
  // vacío a propósito (ver la restauración de weekly_state en el arranque).
  // Lo que NO se sabe se queda SIN marcar y hay que contestarlo: antes salía
  // «18-25» y «sedentario» puestos de fábrica, y quien no los tocaba se llevaba
  // unas calorías que no eran las suyas.
  const _idxAge = AGE_LABELS.indexOf(profile?.age_range);

  // Cargar resultado guardado desde localStorage al montar
  const [saved,   setSaved]   = useState(()=>lsGet(calcKey, null));
  const [editing, setEditing] = useState(!lsGet(calcKey, null));

  // Pre-rellenar desde el perfil si no hay cálculo guardado
  const [cSex,    setCsex]   = useState(saved?.inputs?.sex    || profile?.sex    || "M");
  // Altura y meta: las del PERFIL. Si las cambió allí, las del último cálculo ya no valen.
  const altSabida=()=>profile?.height_cm?String(profile.height_cm):(saved?.inputs?.height||"");
  const metaSabida=()=>profile?.goal_weight?String(profile.goal_weight):(saved?.inputs?.goal||"");
  const [cHeight, setCheight]= useState(altSabida);
  const [cAge,    setCage]   = useState(saved?.inputs?.age    ?? (_idxAge>=0 ? String(_idxAge) : ""));
  // Entrenos a la semana (0-8). La categoría de actividad se deduce por dentro.
  const [cEnt,    setCent]   = useState(saved?.inputs?.ent    ?? "");
  const [cGoal,   setCgoal]  = useState(metaSabida);
  const [cPlazo,  setCplazo] = useState(saved?.inputs?.plazo  ?? "");   // días; "" = sin elegir

  const ageOpts =t("calcAgeRanges");
  const compute=async()=>{
    const r=calcularObjetivo({sex:cSex,height:cHeight,age:cAge,ent:cEnt,goal:cGoal,currentW,plazo:cPlazo},lang);
    if(!r) return;
    setSaved(r.res);
    setEditing(false);
    // Reflejar el objetivo en el perfil EN MEMORIA al instante. Sin esto, al ir a
    // la pestaña Plan en la misma sesión saltaba el gate "Define tu objetivo"
    // porque profile.target_kcal seguía obsoleto.
    if(setProfile) setProfile({...profile,...r.perfil});
    guardarObjetivo(profile,r);
  };
  // ¿Se ha quedado viejo? Aquí se ve siempre, aunque al aviso le dijera «ahora no».
  const [renovando,setRenovando]=useState(false);
  const caduco=saved?.target?objetivoCaduco({perfil:profile,pesajes:weights,calculo:{calculated_at:saved.at||profile?.calc_updated_at,
    target_kcal:saved.target,tdee:saved.tdee,current_weight:saved.currentW,goal_weight:saved.goalW,plazo_dias:saved.plazo}}):null;
  const conPlazo=pidePlazo(currentW,cGoal);
  const metaBaja=conPlazo&&metaNoVale(cGoal,{height_cm:cHeight},currentW)==="bajo";
  const canCompute=!!currentW&&parseFloat(cHeight)>=100&&parseFloat(cHeight)<=250&&cAge!==""&&cEnt!==""&&!metaBaja&&(!conPlazo||!!plazoValido(cPlazo));
  const startEdit=()=>{
    if(saved?.inputs){
      setCsex(saved.inputs.sex||"M");
      setCheight(altSabida());
      setCage(saved.inputs.age ?? "");
      setCent(saved.inputs.ent ?? "");
      setCgoal(metaSabida());
      setCplazo(saved.inputs.plazo ?? "");
    }
    setEditing(true);
  };

  // ── Vista resultado guardado ─────────────────────────────────────────────
  if(saved && !editing) return(
    <div style={{paddingBottom:8}}>
      <div style={{textAlign:"center",padding:"8px 0 14px"}}>
        <div style={{fontSize:22,fontWeight:900,color:T.wh}}>{t("calcTitle")}</div>
        <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>{t("calcSaved")} · {saved.date}</div>
      </div>

      {caduco&&(()=>{ const tx=textosCaduco(caduco,lang); return(
        <div data-objetivo-caduco={caduco.motivo} style={{background:alpha(T.au1,0.12),border:`2px solid ${T.au1}`,borderRadius:20,padding:"16px 16px 14px",marginBottom:12,textAlign:"center"}}>
          <div style={{fontSize:17,fontWeight:900,color:T.wh,fontFamily:"'Nunito',sans-serif",textWrap:"balance"}}><span aria-hidden="true">{tx.icono}</span> {tx.titulo}</div>
          <div style={{fontSize:14,color:T.t2,lineHeight:1.5,fontFamily:"'DM Sans',sans-serif",margin:"6px 0 12px",textWrap:"pretty"}}>{tx.cuerpo}</div>
          <button type="button" onClick={()=>setRenovando(true)} style={{width:"100%",minHeight:50,border:"none",borderRadius:14,background:T.au1,color:"#231A02",fontWeight:900,fontSize:16,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>{tx.boton}</button>
        </div>); })()}
      {renovando&&caduco&&<RenovarObjetivo datos={caduco} perfil={profile} entSabido={saved.inputs?.ent} lang={lang} directo
        onNo={()=>setRenovando(false)} onCalculadora={()=>{setRenovando(false);startEdit();}}
        onListo={(r)=>{ setRenovando(false); setSaved(r.res); if(setProfile) setProfile({...profile,...r.perfil}); guardarObjetivo(profile,r); }}/>}

      {/* Número grande */}
      <div style={{background:"linear-gradient(135deg,#1A3A10,#0F2408)",border:`2.5px solid ${T.g3}`,borderRadius:24,padding:"24px 20px",marginBottom:12,textAlign:"center",boxShadow:`0 8px 0 ${T.g3}`}}>
        <div style={{fontSize:11,color:T.g2,textTransform:"uppercase",letterSpacing:"0.12em",fontWeight:900,marginBottom:4}}>{t("calcResultTitle")}</div>
        {saved.goalW&&<div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:12}}>{(()=>{
          const EN=lang==="en", kg=textoKg(saved.goalW,lang), pl=textoPlazo(saved.plazo,lang);
          if(!saved.loseGain) return EN?`to stay at ${kg} kg`:`para mantenerte en ${kg} kg`;
          return llegaEnPlazo({peso:saved.currentW,meta:saved.goalW,tdee:saved.tdee,target:saved.base||saved.target,dias:saved.plazo})
            ? (EN?`to reach ${kg} kg in ${pl}`:`para llegar a ${kg} kg en ${pl}`) : (EN?`on your way to ${kg} kg`:`camino de ${kg} kg`); })()}</div>}
        <div style={{display:"flex",alignItems:"baseline",justifyContent:"center",gap:6}}>
          <span style={{fontSize:64,fontWeight:900,color:T.g2,lineHeight:1,textShadow:`0 0 30px ${T.g1}80`}}>{saved.target.toLocaleString()}</span>
          <span style={{fontSize:18,color:T.t2,fontWeight:700}}>{t("calcKcal")}</span>
        </div>
        {saved.goalW&&saved.loseGain&&(
          <div style={{marginTop:12,display:"inline-flex",alignItems:"center",gap:6,background:saved.loseGain==="deficit"?alpha(T.red,0.12):alpha(T.g1,0.12),border:`1.5px solid ${saved.loseGain==="deficit"?"${alpha(T.red,0.35)}":T.g3}`,borderRadius:10,padding:"6px 14px"}}>
            <span style={{fontSize:13,fontWeight:900,color:saved.loseGain==="deficit"?"#FF8080":T.g2}}>
              {saved.loseGain==="deficit"?"▼":"▲"} {Math.abs(saved.adj)} kcal {t(`calc${saved.loseGain.charAt(0).toUpperCase()+saved.loseGain.slice(1)}`)}
            </span>
          </div>
        )}
        {saved.goalW&&saved.loseGain&&(!saved.base||saved.base===saved.target)&&Math.abs(saved.tdee-saved.target)>=50&&(
          <div data-ritmo-semana="" style={{marginTop:10,fontSize:14,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
            {saved.target<saved.tdee?(lang==="en"?"Lose":"Bajar"):(lang==="en"?"Gain":"Subir")} {textoKg(Math.abs(saved.tdee-saved.target)*7/7700,lang)} {lang==="en"?"kg a week":"kg por semana"}
          </div>
        )}
        {saved.base&&saved.base!==saved.target&&(
          <div style={{marginTop:12,fontSize:13,color:T.t2,lineHeight:1.5,fontFamily:"'DM Sans',sans-serif"}}>
            {lang==="en"?`Adjusted for how your weight is going. Usually: ${saved.base.toLocaleString()} kcal`:`Ajustadas según va tu peso. Las de siempre: ${saved.base.toLocaleString()} kcal`}
          </div>
        )}
      </div>

      {/* Desglose */}
      <Card style={{marginBottom:12}}>
        {[{l:t("calcBMR"),v:saved.bmr,c:T.t2},{l:t("calcTDEE"),v:saved.tdee,c:T.xp},saved.goalW?{l:t("calcAdj"),v:`${saved.adj>0?"−":"+"}${Math.abs(saved.adj)}`,c:T.au1}:null].filter(Boolean).map(({l,v,c})=>(
          <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
            <span style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{l}</span>
            <span style={{fontSize:15,fontWeight:900,color:c}}>{typeof v==="number"?v.toLocaleString():v} kcal</span>
          </div>
        ))}
        {/* Resumen de datos de entrada */}
        <div style={{paddingTop:10,display:"flex",flexWrap:"wrap",gap:6}}>
          {[
            {icon:"📏", val:`${saved.inputs?.height} cm`},
            {icon:saved.inputs?.sex==="M"?"♂":"♀", val:saved.inputs?.sex==="M"?(lang==="en"?"Male":"Hombre"):(lang==="en"?"Female":"Mujer")},
            {icon:"🎂", val:ageOpts[parseInt(saved.inputs?.age||0,10)]},
            {icon:"🏃", val:textoEntrenos(saved.inputs||{},lang)},
          ].map(({icon,val})=>(
            <div key={icon} style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"4px 10px",fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
              {icon} {val}
            </div>
          ))}
        </div>
      </Card>

      {/* Nota */}
      <div style={{background:alpha(T.au1,0.07),border:`1.5px solid ${T.au3}`,borderRadius:14,padding:"12px 16px",fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:16}}>
        {t("calcNote")}
        <div><EnlaceFuentes tema="energia" lang={lang} T={T} style={{paddingLeft:0}}/></div>
      </div>

      {/* Botón editar */}
      <button onClick={startEdit} style={{width:"100%",padding:"16px 0",borderRadius:18,border:`2px solid ${T.au2}`,background:alpha(T.au1,0.08),color:T.au1,fontSize:15,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif",letterSpacing:"0.02em"}}>
        {t("calcEditBtn")}
      </button>
    </div>
  );

  // ── Vista formulario (edición / primera vez) ─────────────────────────────
  return(
    <div style={{paddingBottom:8}}>
      <div style={{textAlign:"center",padding:"8px 0 18px"}}>
        <div style={{fontSize:22,fontWeight:900,color:T.wh}}>{t("calcTitle")}</div>
        <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:4}}>{t("calcSubtitle")}</div>
      </div>
      {!currentW&&<div style={{background:alpha(T.au1,0.10),border:`1.5px solid ${T.au2}`,borderRadius:14,padding:"12px 16px",marginBottom:14,fontSize:13,color:T.au1,fontFamily:"'DM Sans',sans-serif"}}>{t("calcNoWeight")}</div>}
      {currentW&&!goalW&&<div style={{background:alpha(T.au1,0.10),border:`1.5px solid ${T.au2}`,borderRadius:14,padding:"12px 16px",marginBottom:14,fontSize:13,color:T.au1,fontFamily:"'DM Sans',sans-serif"}}>{t("calcNoGoal")}</div>}
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{t("calcSex")}</div>
        <div style={{display:"flex",gap:10}}>
          {[{v:"M",l:t("calcMan"),c:T.platos},{v:"F",l:t("calcWoman"),c:"#F48FB1"}].map(({v,l,c})=>(
            <button key={v} onClick={()=>setCsex(v)} style={{flex:1,padding:"16px 0",borderRadius:16,border:`2.5px solid ${cSex===v?c:"rgba(255,255,255,0.12)"}`,background:cSex===v?`${c}22`:"rgba(255,255,255,0.05)",color:cSex===v?c:T.t2,fontSize:15,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif",transition:"all 0.18s",boxShadow:cSex===v?`0 4px 0 ${c}55`:"0 3px 0 rgba(0,0,0,0.4)"}}>
              {l}
            </button>
          ))}
        </div>
      </Card>
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{t("calcHeight")}</div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <input type="number" value={cHeight} onChange={e=>setCheight(e.target.value)} placeholder={t("calcHeightPH")} min={100} max={250} style={{flex:1,background:"rgba(255,255,255,0.07)",border:`2px solid ${T.bW}`,borderRadius:14,padding:"15px 16px",color:T.cr,fontSize:24,fontWeight:900,fontFamily:"'DM Sans',sans-serif",textAlign:"center",outline:"none"}}/>
          <span style={{fontSize:17,color:T.t2,fontWeight:700,flexShrink:0}}>cm</span>
        </div>
      </Card>
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{t("calcAge")}</div>
        <select className="gbh-select" value={cAge} onChange={e=>setCage(e.target.value)}>
          {cAge===""&&<option value="" disabled>{lang==="en"?"Choose…":"Elige…"}</option>}
          {ageOpts.map((o,i)=><option key={i} value={String(i)}>{o}</option>)}
        </select>
      </Card>
      <Card style={{marginBottom:20}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{t("calcActivity")}</div>
        <BotonesEntrenos valor={cEnt} onElegir={setCent} lang={lang}/>
      </Card>
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{t("goalWeight")}</div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <input type="number" value={cGoal} onChange={e=>setCgoal(e.target.value)} placeholder="70.0" step="0.1" min={20} max={300} style={{flex:1,background:"rgba(255,255,255,0.07)",border:`2px solid ${T.bW}`,borderRadius:14,padding:"15px 16px",color:T.cr,fontSize:24,fontWeight:900,fontFamily:"'DM Sans',sans-serif",textAlign:"center",outline:"none"}}/>
          <span style={{fontSize:17,color:T.t2,fontWeight:700,flexShrink:0}}>kg</span>
        </div>
        <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:8,lineHeight:1.5}}>
          {lang==='en'
            ?'Sets the direction of your calorie adjustment (deficit or surplus). Leave empty for maintenance.'
            :'Marca la dirección del ajuste calórico (déficit o superávit). Déjalo vacío para mantenimiento.'}
        </div>
        {metaBaja&&<div role="alert" style={{fontSize:13.5,color:"#FFB4A8",fontFamily:"'DM Sans',sans-serif",marginTop:8,lineHeight:1.5}}>{lang==="en"?`For your height, a healthy weight starts at ${pesoMinimoSano(cHeight)} kg`:`Para tu altura, un peso sano empieza en ${String(pesoMinimoSano(cHeight)).replace(".",",")} kg`}</div>}
      </Card>
      {conPlazo&&!metaBaja&&<Card style={{marginBottom:12}}>
        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>{lang==="en"?"How long do you want to take?":"¿En cuánto tiempo?"}</div>
        <EligePlazo peso={currentW} meta={cGoal} dias={cPlazo} sexo={cSex} lang={lang} onElegir={setCplazo} onMeta={m=>setCgoal(String(m))}
          tdee={calcularObjetivo({sex:cSex,height:cHeight,age:cAge,ent:cEnt,goal:"",currentW},lang)?.res.tdee}/>
      </Card>}
      <button onClick={compute} disabled={!canCompute} style={{width:"100%",padding:"18px 0",borderRadius:20,border:`3px solid ${canCompute?T.g3:"rgba(255,255,255,0.08)"}`,background:canCompute?`linear-gradient(135deg,${T.g1},${T.g2})`:"rgba(255,255,255,0.08)",color:canCompute?T.t1:T.t3,fontSize:17,fontWeight:900,cursor:canCompute?"pointer":"not-allowed",fontFamily:"'Nunito',sans-serif",boxShadow:canCompute?`0 6px 0 ${T.g3}`:"none",transition:"all 0.18s",marginBottom:saved?12:0}}>
        {t("calcBtn")}
      </button>
      {saved&&(
        <button onClick={()=>setEditing(false)} style={{width:"100%",padding:"14px 0",borderRadius:16,border:`1px solid rgba(255,255,255,0.12)`,background:"rgba(255,255,255,0.05)",color:T.t2,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'Nunito',sans-serif",marginTop:10}}>
          ← {lang==="en"?"Back to saved result":"Volver al resultado guardado"}
        </button>
      )}
    </div>
  );
}

// ─── Weekly XP goal ───────────────────────────────────────────────────────────
function WeeklyXPGoal({logs,xp}){
  const t=useLang();
  const GOAL=150;
  // Fuente única: mismo bucket que el desafío xp_week en la diana
  const {w:wn,y:yn}=getISOWeek();
  const weekXP=lsGet(`gbh:weekXP:${yn}:${wn}`,0);
  const pct=Math.min((weekXP/GOAL)*100,100);
  const done=weekXP>=GOAL;
  return(
    <div style={{background:T.bgWood,borderRadius:20,padding:"12px 16px",border:`2px solid ${done?T.g1:T.bW}`,boxShadow:"0 4px 0 rgba(0,0,0,0.4)",marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
        <div style={{fontSize:11,fontWeight:900,color:done?T.g2:T.au1,textTransform:"uppercase",letterSpacing:"0.08em"}}>{t("weeklyXPGoal")}</div>
        <div style={{fontSize:13,fontWeight:900,color:done?T.g1:T.t1}}>{weekXP}<span style={{color:T.t2,fontWeight:700}}>/{GOAL} XP</span></div>
      </div>
      <div style={{background:"rgba(255,255,255,0.08)",borderRadius:10,height:14,overflow:"hidden",boxShadow:"inset 0 2px 4px rgba(0,0,0,0.3)"}}>
        <div style={{height:"100%",width:`${pct}%`,background:done?`linear-gradient(90deg,${T.g1},${T.g2})`:`linear-gradient(90deg,${T.xp},${T.g1})`,borderRadius:10,transition:"width 0.7s ease",boxShadow:done?`0 0 12px ${T.g1}80`:`0 0 8px ${T.xp}60`,position:"relative"}}>
          {pct>15&&<div style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",fontSize:9,fontWeight:900,color:T.t1}}>{Math.round(pct)}%</div>}
        </div>
      </div>
      {done&&<div style={{fontSize:11,color:T.g2,marginTop:6,fontWeight:800,textAlign:"center"}}>{t("weeklyXPDone")}</div>}
    </div>
  );
}




// ─── Banco de preguntas de nutrición (30 preguntas) ──────────────────────────
// Los bancos del quiz y QuizModal viven en src/QuizModal.jsx desde el 10-nov (MAESTRO-2026-1238).


// ─── Ruleta diaria ────────────────────────────────────────────────────────────
const RULETA_PREMIOS = [
  {icon:"🍏", label:"+10 XP",       xp:10,  gems:0,  color:"#C8FF40", weight:30},
  {icon:"🥗", label:"+3 💎",        xp:0,   gems:3,  color:T.moneda, weight:25},
  {icon:"🍌", label:"+25 XP",       xp:25,  gems:0,  color:"#C8FF40", weight:18},
  {icon:"🍝", label:"+8 💎",        xp:0,   gems:8,  color:T.moneda, weight:12},
  {icon:"🌮", label:"+15 XP +5💎",  xp:15,  gems:5,  color:"#FF8040", weight:8},
  {icon:"🍕", label:"+50 XP",       xp:50,  gems:0,  color:"#C8FF40", weight:5},
  {icon:"🍔", label:"+30 XP +15💎", xp:30,  gems:15, color:"#FF40FF", weight:2},
];

// Función para seleccionar premio con pesos
function pickPrize(seed){
  const total=RULETA_PREMIOS.reduce((s,p)=>s+p.weight,0);
  let r=(seed%1000)/1000*total;
  for(let i=0;i<RULETA_PREMIOS.length;i++){r-=RULETA_PREMIOS[i].weight;if(r<=0)return i;}
  return 0;
}

function RuletaModal({onClose, onCollect, onGoHome}){
  const [phase, setPhase]   = useState("ready");
  const [angle, setAngle]   = useState(0);
  const [prizeIdx, setPrizeIdx] = useState(null);

  const SEG = 360 / RULETA_PREMIOS.length;

  // Colores tapete y madera (consistentes con el resto de la app)
  const FELT   = "#0F3320";   // verde tapete oscuro
  const FELT2  = "#144228";   // tapete claro alternado
  const WOOD   = "#5C3210";   // madera borde
  const WOOD2  = "#7A4520";   // madera clara
  const WOODLT = "#9C6030";   // madera highlight
  const NAIL   = "#C8A050";   // clavo dorado del centro

  const spin = () => {
    if(phase!=="ready") return;
    setPhase("spinning");
    const seed = Date.now();
    const idx  = pickPrize(seed);
    setPrizeIdx(idx);
    const segCenter = idx * SEG + SEG/2;
    const target    = (360 - segCenter % 360 + 360) % 360;
    const fullSpins = (5 + Math.floor(Math.random()*3)) * 360;
    const finalAngle = angle + fullSpins + ((target - angle % 360) + 360) % 360;
    setAngle(finalAngle);
    setTimeout(() => setPhase("result"), 4200);
  };

  const prize = prizeIdx!==null ? RULETA_PREMIOS[prizeIdx] : null;

  return(
    <div className="centro-col" style={{position:"fixed",inset:0,zIndex:11000,
      background:"rgba(0,0,0,0.9)",
      display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",padding:20}}><Atras cerrar={()=>{ if(phase==="ready") onClose(); else if(phase==="result"&&prize){ onCollect(prize.xp,prize.gems); onClose(); } }}/>

      {/* ── Contenedor principal estilo mesa de casino ── */}
      <div style={{
        width:"100%",maxWidth:360,
        background:`linear-gradient(180deg,${WOOD} 0%,${WOOD2} 4%,${FELT} 4%,${FELT} 96%,${WOOD2} 96%,${WOOD} 100%)`,
        borderRadius:28,
        border:`6px solid ${WOOD}`,
        boxShadow:`0 0 0 3px ${WOODLT},0 12px 0 ${WOOD},0 18px 0 rgba(0,0,0,0.5),inset 0 2px 4px rgba(255,200,100,0.08)`,
        overflow:"hidden",
        animation:"popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)",
      }}>

        {/* ── Borde superior de madera — cabecera ── */}
        <div style={{
          background:`linear-gradient(90deg,${WOOD},${WOODLT},${WOOD2},${WOODLT},${WOOD})`,
          padding:"10px 20px 8px",
          display:"flex",alignItems:"center",justifyContent:"space-between",
          borderBottom:`3px solid ${WOOD}`,
        }}>
          <div style={{fontSize:11,fontWeight:900,color:"#C8A050",textTransform:"uppercase",
            letterSpacing:"0.18em",fontFamily:"'Nunito',sans-serif",
            textShadow:"0 1px 2px rgba(0,0,0,0.6)"}}>
            {tx("🎰 Ruleta diaria")}
          </div>
          <button onClick={onClose} style={{background:"rgba(0,0,0,0.3)",border:`1px solid ${WOODLT}`,
            borderRadius:"50%",width:26,height:26,color:"#C8A050",fontSize:13,
            cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
        </div>

        {/* ── Tapete + rueda ── */}
        <div style={{padding:"20px 20px 10px",display:"flex",flexDirection:"column",alignItems:"center"}}>

          {phase!=="result"&&(<>
            {/* Marcador tipo alfiler dorado */}
            <div style={{position:"relative",zIndex:10,marginBottom:-14}}>
              <div style={{width:0,height:0,
                borderLeft:"13px solid transparent",borderRight:"13px solid transparent",
                borderTop:`20px solid ${T.moneda}`,
                filter:"drop-shadow(0 2px 4px rgba(0,0,0,0.7))",
              }}/>
            </div>

            {/* Rueda con borde de madera */}
            <div style={{
              width:270,height:270,borderRadius:"50%",position:"relative",flexShrink:0,
              // Marco exterior madera
              boxShadow:`0 0 0 8px ${WOOD2},0 0 0 14px ${WOODLT},0 0 0 17px ${WOOD},0 8px 24px rgba(0,0,0,0.6)`,
              transform:`rotate(${angle}deg)`,
              transition:phase==="spinning"?"transform 4s cubic-bezier(0.17,0.67,0.12,1)":"none",
              overflow:"hidden",
            }}>
              {/* Segmentos tapete */}
              {RULETA_PREMIOS.map((p,i)=>{
                const startAngle = i*SEG;
                const endAngle   = startAngle+SEG;
                const mid = startAngle+SEG/2;
                const r=135;
                const tx = r+(r*0.62)*Math.sin((mid*Math.PI)/180);
                const ty = r-(r*0.62)*Math.cos((mid*Math.PI)/180);
                const x1=r+r*Math.sin(startAngle*Math.PI/180);
                const y1=r-r*Math.cos(startAngle*Math.PI/180);
                const x2=r+r*Math.sin(endAngle*Math.PI/180);
                const y2=r-r*Math.cos(endAngle*Math.PI/180);
                return(
                  <div key={i} style={{position:"absolute",inset:0}}>
                    <svg viewBox="0 0 270 270" style={{position:"absolute",inset:0,width:"100%",height:"100%"}}>
                      {/* Segmento tapete alternado */}
                      <path
                        d={`M${r},${r} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`}
                        fill={i%2===0?FELT:FELT2}
                        stroke={WOOD} strokeWidth="1.5"
                      />
                      {/* Línea dorada separadora */}
                      <line x1={r} y1={r} x2={x1} y2={y1}
                        stroke="rgba(180,130,40,0.4)" strokeWidth="1"/>
                    </svg>
                    {/* Icono + premio */}
                    <div style={{position:"absolute",left:tx-28,top:ty-18,width:56,
                      textAlign:"center",transform:`rotate(${mid}deg)`}}>
                      <div style={{fontSize:20,lineHeight:1,filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.8))"}}>{p.icon}</div>
                      <div style={{fontSize:8,fontWeight:900,color:T.moneda,
                        fontFamily:"'Nunito',sans-serif",whiteSpace:"nowrap",
                        textShadow:"0 1px 3px rgba(0,0,0,0.9)",marginTop:2}}>{p.label}</div>
                    </div>
                  </div>
                );
              })}
              {/* Centro — botón/clavo */}
              <div style={{position:"absolute",top:"50%",left:"50%",
                transform:"translate(-50%,-50%)",
                width:36,height:36,borderRadius:"50%",
                background:`radial-gradient(circle at 35% 35%,${WOODLT},${WOOD})`,
                border:`3px solid ${NAIL}`,
                boxShadow:`0 0 0 2px ${WOOD},0 3px 8px rgba(0,0,0,0.8),inset 0 1px 2px rgba(255,200,100,0.3)`,
                zIndex:5}}/>
            </div>

            {/* Botón girar — estilo app */}
            <button onClick={spin} disabled={phase!=="ready"} style={{
              marginTop:22,width:"100%",padding:"16px",borderRadius:18,
              border:`3px solid ${T.g3}`,cursor:phase==="ready"?"pointer":"default",
              fontSize:18,fontWeight:900,
              background:phase==="ready"
                ?`linear-gradient(135deg,${T.g1},${T.g2})`
                :"rgba(255,255,255,0.08)",
              color:phase==="ready"?T.t1:"rgba(255,255,255,0.3)",
              boxShadow:phase==="ready"?`0 6px 0 ${T.g3}`:"none",
              fontFamily:"'Nunito',sans-serif",
              animation:phase==="ready"?"pulse 1.5s ease-in-out infinite":"none",
              transition:"all 0.3s",
            }}>
              {tx(phase==="ready"?"🎰 ¡Girar ya!":"⏳ Girando…")}
            </button>
          </>)}

          {/* ── Resultado ── */}
          {phase==="result"&&prize&&(
            <div style={{textAlign:"center",animation:"scaleIn 0.6s cubic-bezier(0.34,1.56,0.64,1)",
              paddingTop:10,paddingBottom:10}}>
              <div style={{fontSize:72,marginBottom:6}}>{prize.icon}</div>
              <div style={{fontSize:12,color:"#C8A050",textTransform:"uppercase",
                letterSpacing:"0.15em",fontFamily:"'DM Sans',sans-serif",marginBottom:8}}>
                {tx("¡Has ganado!")}
              </div>
              <div style={{fontSize:36,fontWeight:900,color:prize.color,
                fontFamily:"'Nunito',sans-serif",lineHeight:1,marginBottom:4,
                textShadow:`0 0 20px ${prize.color}80`}}>
                {prize.label}
              </div>
              {prize.xp>0&&prize.gems>0&&(
                <div style={{display:"flex",justifyContent:"center",gap:20,margin:"14px 0"}}>
                  <div style={{textAlign:"center"}}>
                    <div style={{fontSize:30,fontWeight:900,color:T.xp}}>+{prize.xp}</div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.4)"}}>XP ⚡</div>
                  </div>
                  <div style={{width:1,background:"rgba(255,255,255,0.1)"}}/>
                  <div style={{textAlign:"center"}}>
                    <div style={{fontSize:30,fontWeight:900,color:T.au1}}>+{prize.gems}</div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.4)"}}>💎</div>
                  </div>
                </div>
              )}
              <button onClick={()=>{onCollect(prize.xp,prize.gems);onClose();}} style={{
                width:"100%",padding:"16px",borderRadius:18,
                border:`3px solid ${T.g3}`,cursor:"pointer",fontSize:18,fontWeight:900,
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,
                color:T.t1,boxShadow:`0 6px 0 ${T.g3}`,
                fontFamily:"'Nunito',sans-serif",marginTop:8}}>
                {tx("¡Recoger!")}
              </button>
              <button onClick={()=>{onCollect(prize.xp,prize.gems);onGoHome();}} style={{
                width:"100%",padding:"12px",borderRadius:14,
                border:"1.5px solid rgba(255,255,255,0.12)",cursor:"pointer",fontSize:13,fontWeight:700,
                background:"rgba(255,255,255,0.04)",color:"rgba(255,255,255,0.4)",
                fontFamily:"'Nunito',sans-serif",marginTop:8}}>
                {tx("← Inicio")}
              </button>
            </div>
          )}
        </div>

        {/* ── Borde inferior de madera ── */}
        <div style={{
          background:`linear-gradient(90deg,${WOOD},${WOODLT},${WOOD2},${WOODLT},${WOOD})`,
          padding:"8px 20px",
          borderTop:`3px solid ${WOOD}`,
          textAlign:"center",
        }}>
          <div style={{fontSize:10,color:"rgba(180,130,40,0.5)",fontFamily:"'DM Sans',sans-serif",
            letterSpacing:"0.1em"}}>{tx("GBH NUTRICIÓN · RULETA DIARIA")}</div>
        </div>
      </div>
    </div>
  );
}


// ─── StreakChest — cofre de racha ─────────────────────────────────────────────
function StreakChest({streak, onOpen, alreadyOpened}){
  const daysToNext = 7 - (streak % 7);
  const isReady    = streak > 0 && streak % 7 === 0 && !alreadyOpened;
  const progress   = streak % 7;
  const pct        = isReady ? 100 : (progress/7)*100;

  const chestType = streak >= 30 ? "gold" : streak >= 14 ? "silver" : "bronze";
  const chestEmoji = {gold:"🏆",silver:"🥈",bronze:"🪙"}[chestType];
  const chestLabel = tx({gold:"Cofre de Oro",silver:"Cofre de Plata",bronze:"Cofre de Bronce"}[chestType]);
  const chestColor = {gold:T.au1, silver:"#C0C0C0", bronze:"#CD7F32"}[chestType];

  return(
    <div style={{background:T.bgWood,borderRadius:22,padding:"14px 18px",border:`2px solid ${isReady?chestColor:T.bW}`,boxShadow:isReady?`0 6px 0 ${T.au3},0 0 20px ${chestColor}50`:"0 4px 0 rgba(0,0,0,0.4)",marginBottom:14,transition:"all 0.3s"}}>
      <div style={{display:"flex",alignItems:"center",gap:14}}>
        {/* Cofre animado */}
        <div
          onClick={isReady?onOpen:undefined}
          style={{
            width:58,height:58,borderRadius:18,
            background:isReady?`linear-gradient(135deg,${chestColor},${T.au2})`:"rgba(255,255,255,0.08)",
            border:`3px solid ${isReady?chestColor:T.bW}`,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:28,cursor:isReady?"pointer":"default",flexShrink:0,
            animation:isReady?"pulse 1.5s ease-in-out infinite":"none",
            boxShadow:isReady?`0 4px 0 ${T.au3}`:"0 3px 0 rgba(0,0,0,0.5)",
          }}>
          {isReady?"🎁":chestEmoji}
        </div>
        <div style={{flex:1}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
            <div style={{fontSize:13,fontWeight:900,color:isReady?chestColor:T.t1}}>
              {isReady?tx("¡{c} listo!",{c:chestLabel}):chestLabel}
            </div>
            <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
              {tx(isReady?"¡Ábrelo! 🎉":`${daysToNext} día${daysToNext!==1?"s":""} para abrirlo`)}
            </div>
          </div>
          {/* Barra progreso */}
          <div style={{background:"rgba(255,255,255,0.08)",borderRadius:10,height:10,overflow:"hidden",boxShadow:"inset 0 2px 4px rgba(0,0,0,0.3)"}}>
            <div style={{height:"100%",width:`${pct}%`,background:isReady?`linear-gradient(90deg,${chestColor},${T.au1})`:`linear-gradient(90deg,${T.g1},${T.g2})`,borderRadius:10,transition:"width 0.8s ease",boxShadow:isReady?`0 0 10px ${chestColor}80`:`0 0 6px ${T.g1}60`}}/>
          </div>
          <div style={{fontSize:10,color:T.t2,marginTop:5,fontFamily:"'DM Sans',sans-serif"}}>
            {tx(`Racha ${isReady?streak:progress}/${isReady?streak:streak - progress + 7} días`)}
          </div>
        </div>
      </div>
      {isReady&&(
        <button onClick={onOpen} style={{marginTop:12,width:"100%",padding:"13px",borderRadius:16,border:`2px solid ${chestColor}`,cursor:"pointer",fontSize:15,fontWeight:900,background:`linear-gradient(135deg,${chestColor},${T.au2})`,color:"#1A1000",boxShadow:'0 5px 0 '+T.au3,fontFamily:"'Nunito',sans-serif",animation:"pulse 1.5s ease-in-out infinite"}}>
          {tx("🎁 ¡Abrir {c}!",{c:chestLabel})}
        </button>
      )}
    </div>
  );
}

// ─── ChestOpenModal — animación de apertura del cofre ────────────────────────
function ChestOpenModal({streak, onClose, onCollect, onGoHome}){
  const [phase, setPhase] = useState("shake"); // shake | open | reward
  // Recompensa aleatoria basada en racha
  // Se sortea UNA vez: antes salía en cada pintado y lo enseñado podía no ser lo recogido.
  const [rewards] = useState(()=>{
    const base = streak>=30?{xp:60,gems:25}:streak>=14?{xp:40,gems:15}:{xp:25,gems:10};
    const bonus = Math.random();
    if(bonus>0.85) return {...base,xp:base.xp*2,special:tx("⚡ ¡Doble XP!"),gems:base.gems+5};
    if(bonus>0.7)  return {...base,gems:base.gems*2,special:tx("💎 ¡Doble gemas!")};
    return base;
  });

  useEffect(()=>{
    const t1=setTimeout(()=>setPhase("open"),1000);
    const t2=setTimeout(()=>setPhase("reward"),2000);
    return()=>{clearTimeout(t1);clearTimeout(t2);};
  },[]);

  const chestColor = streak>=30?"#F2B632":streak>=14?"#C0C0C0":"#CD7F32";

  return(
    <div className="centro-col" style={{position:"fixed",inset:0,zIndex:11000,background:"#000",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24}}><Atras cerrar={()=>{ if(phase==="reward"){ onCollect(rewards.xp,rewards.gems); onClose(); } }}/>
      {phase!=="reward"&&(
        <>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.15em",marginBottom:24,fontFamily:"'DM Sans',sans-serif"}}>{tx(streak>=30?"Cofre de Oro":streak>=14?"Cofre de Plata":"Cofre de Bronce")}</div>
          <div style={{animation:phase==="shake"?"chestShake 0.4s ease-in-out infinite":"none"}}><Cofre3D metal={chestColor} abierto={phase==="open"}/></div>
          <div style={{fontSize:14,color:"rgba(255,255,255,0.4)",marginTop:24,fontFamily:"'DM Sans',sans-serif"}}>{tx("Abriendo...")}</div>
        </>
      )}
      {phase==="reward"&&(
        <div style={{textAlign:"center",animation:"scaleIn 0.6s cubic-bezier(0.34,1.56,0.64,1)"}}>
          <div style={{fontSize:22,fontWeight:900,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:16,fontFamily:"'DM Sans',sans-serif"}}>{tx("Recompensa de racha")}</div>
          {rewards.special&&(
            <div style={{fontSize:18,fontWeight:900,color:T.au1,marginBottom:16,animation:"pulse 1s ease-in-out infinite"}}>{rewards.special}</div>
          )}
          <div style={{display:"flex",justifyContent:"center",gap:20,marginBottom:32}}>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:56,fontWeight:900,color:T.xp,lineHeight:1}}>+{rewards.xp}</div>
              <div style={{fontSize:14,color:"rgba(255,255,255,0.5)",fontFamily:"'DM Sans',sans-serif"}}>XP ⚡</div>
            </div>
            <div style={{width:2,background:"rgba(255,255,255,0.1)",borderRadius:2}}/>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:56,fontWeight:900,color:T.au1,lineHeight:1}}>+{rewards.gems}</div>
              <div style={{fontSize:14,color:"rgba(255,255,255,0.5)",fontFamily:"'DM Sans',sans-serif"}}>{tx("Gemas 💎")}</div>
            </div>
          </div>
          <button onClick={()=>{onCollect(rewards.xp,rewards.gems);onClose();}} style={{background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:`3px solid ${T.g3}`,borderRadius:20,padding:"18px 48px",color:T.t1,fontWeight:900,fontSize:18,cursor:"pointer",boxShadow:`0 6px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",display:"block",width:"100%",marginBottom:12}}>
            {tx("¡Recoger!")}
          </button>
          <button onClick={()=>{onCollect(rewards.xp,rewards.gems);onGoHome();}} style={{background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.12)",borderRadius:16,padding:"13px 48px",color:"rgba(255,255,255,0.4)",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif",width:"100%"}}>
            {tx("← Inicio")}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Weight chart component ───────────────────────────────────────────────────
// ─── Tarjeta de progreso compartible (estilo Strava) ─────────────────────────
// Dibuja en un canvas 1080×1350 (4:5, ideal Instagram) un calco de la pestaña
// de peso: nombre, gráfica, kg perdidos/ganados, barra de objetivo y marca GBH.
// Devuelve {dataUrl, blob} para previsualizar, descargar o compartir.
async function generarTarjetaProgreso({nombre, chartData, goalWeight, lang}){
  const W=1080, H=1350;
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const x=cv.getContext("2d");
  const es=lang!=="en";
  const rr=(px,py,pw,ph,r)=>{x.beginPath();x.moveTo(px+r,py);x.arcTo(px+pw,py,px+pw,py+ph,r);x.arcTo(px+pw,py+ph,px,py+ph,r);x.arcTo(px,py+ph,px,py,r);x.arcTo(px,py,px+pw,py,r);x.closePath();};
  const F=(w,s)=>`${w} ${s}px 'Nunito','Segoe UI Emoji',sans-serif`;
  const num=v=>String(Math.round(v*10)/10).replace(".",",");

  const ini=chartData.find(d=>d.isInitial)||chartData[0];
  const fin=chartData[chartData.length-1];
  const diff=fin.weight-ini.weight, lost=diff<0;
  const toGoal=goalWeight!=null?fin.weight-goalWeight:null;
  const totalNeeded=goalWeight!=null?ini.weight-goalWeight:null;
  const pct=goalWeight==null?null:(totalNeeded===0?100:Math.min(100,Math.max(0,Math.round((1-(toGoal/totalNeeded))*100))));
  const reached=goalWeight!=null&&Math.abs(toGoal)<=0.5;
  const dias=Math.max(1,Math.round((new Date(fin.date)-new Date(ini.date))/864e5));
  const semanas=Math.max(1,Math.round(dias/7));

  // ── Fondo: degradado verde GBH + halos suaves ──
  const bg=x.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,"#0d2b12"); bg.addColorStop(0.55,"#14301b"); bg.addColorStop(1,"#0a2313");
  x.fillStyle=bg; x.fillRect(0,0,W,H);
  x.globalAlpha=0.07;
  x.fillStyle=reached?T.au1:T.g1;
  x.beginPath();x.arc(W-80,140,260,0,7);x.fill();
  x.beginPath();x.arc(60,H-160,300,0,7);x.fill();
  x.globalAlpha=1;

  // ── Cabecera de marca ──
  x.textAlign="center";
  x.fillStyle="#c9a84c"; x.font=F(900,30);
  x.fillText("🌱 G B H   N U T R I C I Ó N", W/2, 92);
  x.fillStyle="#fafdf6"; x.font=F(900,66);
  x.fillText(es?"MI PROGRESO":"MY PROGRESS", W/2, 178);
  x.fillStyle="rgba(250,253,246,0.75)"; x.font=F(700,32);
  const quien=(nombre||"").trim();
  x.fillText(`${quien?quien+" · ":""}${semanas} ${es?(semanas===1?"semana":"semanas"):(semanas===1?"week":"weeks")}`, W/2, 232);

  // ── Gráfica de peso ──
  const gx=100, gy=300, gw=W-200, gh=330;
  x.fillStyle="rgba(255,255,255,0.045)"; rr(gx-30,gy-30,gw+60,gh+80,28); x.fill();
  const ws=chartData.map(d=>d.weight);
  let mn=Math.min(...ws), mx=Math.max(...ws);
  if(goalWeight!=null){ mn=Math.min(mn,goalWeight); mx=Math.max(mx,goalWeight); }
  const pad=(mx-mn)*0.15||1; mn-=pad; mx+=pad;
  const X=i=>chartData.length===1?gx+gw/2:gx+(i/(chartData.length-1))*gw;
  const Y=v=>gy+gh-((v-mn)/(mx-mn))*gh;
  // línea de objetivo (rosa discontinua)
  if(goalWeight!=null){
    x.strokeStyle="#FF6B9D"; x.lineWidth=4; x.setLineDash([16,12]);
    x.beginPath(); x.moveTo(gx,Y(goalWeight)); x.lineTo(gx+gw,Y(goalWeight)); x.stroke();
    x.setLineDash([]);
    x.fillStyle="#FF6B9D"; x.font=F(800,24); x.textAlign="left";
    x.fillText(`${es?"Objetivo":"Goal"} ${num(goalWeight)} kg`, gx, Y(goalWeight)-12);
  }
  // área bajo la curva
  x.beginPath(); x.moveTo(X(0),Y(ws[0]));
  ws.forEach((v,i)=>x.lineTo(X(i),Y(v)));
  x.lineTo(X(ws.length-1),gy+gh); x.lineTo(X(0),gy+gh); x.closePath();
  const ar=x.createLinearGradient(0,gy,0,gy+gh);
  ar.addColorStop(0,alpha(T.au1,0.22)); ar.addColorStop(1,alpha(T.au1,0));
  x.fillStyle=ar; x.fill();
  // línea real (dorada) con puntos
  x.strokeStyle=T.au1; x.lineWidth=7; x.lineJoin="round";
  x.beginPath(); ws.forEach((v,i)=>i?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v))); x.stroke();
  const step=Math.max(1,Math.ceil(ws.length/14));
  ws.forEach((v,i)=>{ if(i%step&&i!==ws.length-1) return;
    x.fillStyle=T.au1; x.beginPath(); x.arc(X(i),Y(v),9,0,7); x.fill();
    x.fillStyle="#0d2b12"; x.beginPath(); x.arc(X(i),Y(v),4,0,7); x.fill(); });
  // etiquetas primer/último peso y fechas
  x.font=F(900,30);
  x.textAlign="left";  x.fillStyle="rgba(250,253,246,0.9)"; x.fillText(`${num(ini.weight)} kg`, gx, Y(ini.weight)+(Y(ini.weight)<gy+60?52:-20));
  x.textAlign="right"; x.fillStyle=T.au1; x.fillText(`${num(fin.weight)} kg`, gx+gw, Y(fin.weight)+(Y(fin.weight)<gy+60?52:-20));
  x.font=F(700,22); x.fillStyle="rgba(250,253,246,0.5)";
  x.textAlign="left";  x.fillText(fechaDM(ini.date), gx, gy+gh+38);
  x.textAlign="right"; x.fillText(fechaDM(fin.date), gx+gw, gy+gh+38);

  // ── Bloque grande: kg perdidos/ganados ──
  const by=740;
  x.textAlign="center";
  x.font=F(900,64); x.fillText(lost?"🪶":"💪🏼", W/2, by);
  x.fillStyle="#fafdf6"; x.font=F(900,110);
  x.fillText(`${num(Math.abs(diff))} kg`, W/2, by+118);
  x.fillStyle="rgba(250,253,246,0.75)"; x.font=F(800,38);
  x.fillText(lost?(es?"perdidos":"lost"):diff>0?(es?"ganados":"gained"):(es?"mantenidos":"maintained"), W/2, by+172);
  x.fillStyle="rgba(250,253,246,0.5)"; x.font=F(700,30);
  x.fillText(`${num(ini.weight)} kg  →  ${num(fin.weight)} kg`, W/2, by+222);

  // ── Barra de objetivo ──
  if(goalWeight!=null){
    const py=1030, ph2=170, px2=90, pw2=W-180;
    x.fillStyle=reached?alpha(T.au1,0.10):"rgba(255,107,157,0.08)";
    rr(px2,py,pw2,ph2,26); x.fill();
    x.strokeStyle=reached?T.au1:"rgba(255,107,157,0.5)"; x.lineWidth=4; rr(px2,py,pw2,ph2,26); x.stroke();
    x.textAlign="left"; x.font=F(900,30);
    x.fillStyle=reached?T.au1:"#FF6B9D";
    x.fillText(reached?(es?"🎉 ¡OBJETIVO ALCANZADO!":"🎉 GOAL REACHED!"):(es?"🎯 Camino al objetivo":"🎯 On my way"), px2+34, py+52);
    x.textAlign="right"; x.fillStyle="#fafdf6"; x.font=F(900,42);
    x.fillText(`${pct}%`, px2+pw2-34, py+56);
    // barra
    const bx=px2+34, bw2=pw2-68, bh2=26, byy=py+80;
    x.fillStyle="rgba(255,255,255,0.10)"; rr(bx,byy,bw2,bh2,13); x.fill();
    const fillW=Math.max(bh2,bw2*pct/100);
    const bg2=x.createLinearGradient(bx,0,bx+fillW,0);
    if(reached){ bg2.addColorStop(0,T.au1); bg2.addColorStop(1,T.g1); }
    else { bg2.addColorStop(0,"#FF6B9D"); bg2.addColorStop(1,"#FF4081"); }
    x.fillStyle=bg2; rr(bx,byy,fillW,bh2,13); x.fill();
    x.textAlign="left"; x.fillStyle="rgba(250,253,246,0.65)"; x.font=F(700,26);
    x.fillText(reached
      ?(es?"Lo conseguí 💚":"I made it 💚")
      :(es?`Me quedan ${num(Math.abs(toGoal))} kg · objetivo ${num(goalWeight)} kg`:`${num(Math.abs(toGoal))} kg to go · goal ${num(goalWeight)} kg`),
      px2+34, py+ph2-26);
  }

  // ── Pie de marca ──
  x.textAlign="center"; x.fillStyle="rgba(201,168,76,0.85)"; x.font=F(800,28);
  x.fillText("app.gbhnutricion.es", W/2, H-56);

  const dataUrl=cv.toDataURL("image/png");
  const blob=await new Promise(res=>cv.toBlob(res,"image/png"));
  return {dataUrl, blob};
}

// ─── Tarjeta de HITO compartible (formato Story 9:16) ────────────────────────
// A diferencia de la tarjeta de progreso (4:5, feed), esta se dispara sola al
// alcanzar un hito (racha, kg, objetivo) y está pensada para Stories de
// Instagram: icono gigante, número enorme y marca GBH. El paciente la comparte
// con un toque → su audiencia ve la marca (mismo mecanismo que los posts
// etiquetados, pero automatizado).
async function generarTarjetaHito({icono, cifra, etiqueta, sub, nombre, dorada, lang}){
  const W=1080, H=1920;
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const x=cv.getContext("2d");
  const F=(w,s)=>`${w} ${s}px 'Nunito','Segoe UI Emoji',sans-serif`;

  // Fondo verde GBH + halos
  const bg=x.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,"#0d2b12"); bg.addColorStop(0.55,"#14301b"); bg.addColorStop(1,"#0a2313");
  x.fillStyle=bg; x.fillRect(0,0,W,H);
  x.globalAlpha=0.08; x.fillStyle=dorada?T.au1:T.g1;
  x.beginPath();x.arc(W-60,220,320,0,7);x.fill();
  x.beginPath();x.arc(40,H-260,380,0,7);x.fill();
  x.globalAlpha=1;

  // Marca
  x.textAlign="center";
  x.fillStyle="#c9a84c"; x.font=F(900,38);
  x.fillText("🌱 G B H   N U T R I C I Ó N", W/2, 170);
  if(nombre){
    x.fillStyle="rgba(250,253,246,0.75)"; x.font=F(800,40);
    x.fillText(nombre, W/2, 246);
  }

  // Anillo decorativo tras el bloque central
  x.strokeStyle=dorada?alpha(T.au1,0.25):alpha(T.g1,0.22);
  x.lineWidth=10; x.beginPath(); x.arc(W/2, 780, 330, 0, 7); x.stroke();
  x.strokeStyle=dorada?alpha(T.au1,0.10):alpha(T.g1,0.09);
  x.lineWidth=34; x.beginPath(); x.arc(W/2, 780, 385, 0, 7); x.stroke();

  // Icono + cifra + etiqueta
  x.font=F(900,190); x.fillText(icono, W/2, 660);
  x.fillStyle=dorada?T.au1:"#fafdf6"; x.font=F(900,210);
  x.fillText(cifra, W/2, 900);
  x.fillStyle="#fafdf6"; x.font=F(900,64);
  x.fillText(etiqueta, W/2, 1010);

  // Subtítulo
  if(sub){
    x.fillStyle="rgba(250,253,246,0.7)"; x.font=F(700,42);
    const palabras=sub.split(" "); let linea="", ly=1300;
    for(const p of palabras){
      const test=linea?linea+" "+p:p;
      if(x.measureText(test).width>W-220){ x.fillText(linea,W/2,ly); linea=p; ly+=60; }
      else linea=test;
    }
    if(linea) x.fillText(linea,W/2,ly);
  }

  // Pie de marca
  x.fillStyle="rgba(201,168,76,0.9)"; x.font=F(800,36);
  x.fillText(lang==='en'?"Track yours at":"Consigue el tuyo en", W/2, H-210);
  x.fillStyle="#fafdf6"; x.font=F(900,44);
  x.fillText("app.gbhnutricion.es", W/2, H-146);

  const dataUrl=cv.toDataURL("image/png");
  const blob=await new Promise(res=>cv.toBlob(res,"image/png"));
  return {dataUrl, blob};
}

// ─── Tarjeta "Tu metabolismo esta semana" (TDEE · solo premium) ──────────────
// Datos: plan_json.seguimiento, calculados por el nutricionista en su Excel de
// seguimiento (TDEE adaptativo real, no una fórmula genérica). Convierte ese
// trabajo semanal invisible en valor visible — nadie a este precio lo ofrece
// con un humano detrás.
function TarjetaMetabolismo({seg,lang}){
  if(!seg?.tdee) return null;
  const es=lang!=='en';
  const nf=v=>Math.round(v).toLocaleString(es?'es-ES':'en-US');
  const d=seg.deficit;
  const esDef=d!=null&&d<0;
  const ret=seg.retencion_kg;
  return(
    <div style={{background:'rgba(255,255,255,0.04)',border:`2px solid ${alpha(T.au1,0.35)}`,
      borderRadius:20,padding:'20px',marginTop:14,boxShadow:'0 4px 0 rgba(0,0,0,0.3)'}}>
      <div style={{fontSize:10,color:T.au1,textTransform:'uppercase',letterSpacing:'0.1em',
        fontWeight:900,marginBottom:12,fontFamily:"'DM Sans',sans-serif"}}>
        📊 {es?'Tu metabolismo':'Your metabolism'}{seg.semana?` · ${es?'semana':'week'} ${seg.semana}`:''}
      </div>
      <div style={{textAlign:'center',marginBottom:14}}>
        <div style={{fontSize:34,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",lineHeight:1}}>
          ≈ {nf(seg.tdee)} <span style={{fontSize:16,color:T.t2}}>kcal/{es?'día':'day'}</span>
        </div>
        <div style={{fontSize:11.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:4}}>
          {es?'tu gasto energético real estimado (TDEE)':'your estimated real energy expenditure (TDEE)'}
        </div>
      </div>
      <div style={{display:'flex',gap:10,marginBottom:ret!=null&&Math.abs(ret)>=0.3?12:4}}>
        <div style={{flex:1,background:'rgba(255,255,255,0.05)',borderRadius:12,padding:'10px 12px',textAlign:'center'}}>
          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:2}}>{es?'Tu pauta':'Your target'}</div>
          <div style={{fontSize:16,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{seg.kcal_pautadas?nf(seg.kcal_pautadas):'—'} kcal</div>
        </div>
        <div style={{flex:1,background:esDef?alpha(T.g1,0.10):'rgba(100,181,246,0.10)',borderRadius:12,padding:'10px 12px',textAlign:'center'}}>
          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:2}}>{d!=null?(esDef?(es?'Déficit diario':'Daily deficit'):(es?'Superávit diario':'Daily surplus')):(es?'Ajuste':'Adjustment')}</div>
          <div style={{fontSize:16,fontWeight:900,color:esDef?T.g2:T.platos,fontFamily:"'Nunito',sans-serif"}}>{d!=null?`${d>0?'+':'−'}${nf(Math.abs(d))} kcal`:'—'}</div>
        </div>
      </div>
      {ret!=null&&Math.abs(ret)>=0.3&&(
        <div style={{fontSize:11.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,
          background:'rgba(100,181,246,0.08)',border:'1px solid rgba(100,181,246,0.25)',
          borderRadius:12,padding:'10px 12px',marginBottom:4}}>
          💧 {es
            ?`≈ ${String(ret).replace('.',',')} kg de retención hídrica estimada esta semana — tu avance real puede ir por delante de lo que marca la báscula.`
            :`≈ ${ret} kg of estimated water retention this week — your real progress may be ahead of what the scale shows.`}
        </div>
      )}
      <div style={{fontSize:9.5,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginTop:8,textAlign:'center'}}>
        {es?'Calculado por tu nutricionista con tus mediciones de seguimiento':'Calculated by your nutritionist from your tracking measurements'}
      </div>
    </div>
  );
}

function WeightChart({chartData,setWeightMode,goalWeight,shareName,lang}){
  const t=useLang();
  // ── Tarjeta compartible: modal con la imagen generada {dataUrl, blob} ──
  const [shareCard,setShareCard]=React.useState(null);
  const [genBusy,setGenBusy]=React.useState(false);
  const abrirTarjeta=async()=>{
    if(genBusy) return;
    setGenBusy(true);
    try{ setShareCard(await generarTarjetaProgreso({nombre:shareName,chartData,goalWeight,lang})); }
    catch(e){ console.warn("[tarjeta]",e); }
    finally{ setGenBusy(false); }
  };
  const compartirTarjeta=async()=>{
    if(!shareCard) return;
    try{
      const file=new File([shareCard.blob],"gbh-progreso.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file]});
        return;
      }
    }catch(e){ /* cancelado o no soportado → descarga */ }
    descargarTarjeta();
  };
  const descargarTarjeta=()=>{
    if(!shareCard) return;
    const a=document.createElement("a");
    a.href=shareCard.dataUrl; a.download="gbh-progreso.png";
    document.body.appendChild(a); a.click(); a.remove();
  };
  // Estado "objetivo alcanzado" para dorar el botón (mismo criterio que la barra)
  const _fin=chartData[chartData.length-1];
  const _reached=goalWeight!=null&&_fin&&Math.abs(_fin.weight-goalWeight)<=0.5;
  if(!chartData.length)return null;
  const f=chartData[0].weight,l=chartData[chartData.length-1].weight,diff=l-f,down=diff<0;
  return(
    <Card>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
        <div style={{fontSize:11,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900}}>{t("chartTitle")}</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"flex-end"}}>
          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:3,background:T.au1,borderRadius:2}}/> {t("chartReal")}</div>
          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:2,background:T.xp,borderRadius:2}}/> {t("chartTrend")}</div>
          {goalWeight&&<div style={{fontSize:10,color:"#FF6B9D",fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:2,background:"#FF6B9D",borderRadius:2,borderTop:"2px dashed #FF6B9D"}}/> {t("chartGoalLabel")}</div>}
        </div>
      </div>
      <React.Suspense fallback={<div style={{height:200}}/>}>
        <GraficaPeso chartData={chartData} goalWeight={goalWeight} T={T} t={t} tooltip={<CTip/>}/>
      </React.Suspense>
      {chartData.length>=2&&(()=>{
        const initialEntry=chartData.find(d=>d.isInitial)||chartData[0];
        const lastEntry=chartData[chartData.length-1];
        const totalDiff=lastEntry.weight-initialEntry.weight;
        const lost=totalDiff<0,gained=totalDiff>0;
        return(
          <>
            <div style={{marginTop:12,padding:"11px 16px",background:"rgba(255,255,255,0.05)",borderRadius:14,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{t("chartTotalChange",{n:chartData.length})}</span>
              <span style={{fontWeight:900,fontSize:18,color:down?T.g1:T.red}}>{down?"↓":"↑"} {dec1(Math.abs(diff))} kg</span>
            </div>
            <div style={{marginTop:14,padding:"20px 18px",background:"rgba(255,255,255,0.05)",borderRadius:18,border:`2px solid rgba(255,255,255,0.1)`,textAlign:"center"}}>
              <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>
                {t("chartInitialWeight",{d:initialEntry.date.slice(5).replace("-","/")})}
              </div>
              <div style={{fontSize:42,fontWeight:900,lineHeight:1,color:T.t1}}>{lost?"🪶":"💪🏼"}</div>
              <div style={{fontSize:36,fontWeight:900,color:T.wh,marginTop:6,fontFamily:"'Nunito',sans-serif",lineHeight:1}}>
                {dec1(Math.abs(totalDiff))} kg
              </div>
              <div style={{fontSize:16,fontWeight:800,color:T.t2,marginTop:6,fontFamily:"'DM Sans',sans-serif"}}>
                {lost?t("chartLost"):gained?t("chartGained"):t("chartNoChange")}
              </div>
              <div style={{fontSize:11,color:T.t2,marginTop:10,fontFamily:"'DM Sans',sans-serif"}}>
                {initialEntry.weight} kg → {lastEntry.weight} kg
              </div>
            </div>
            {goalWeight&&(()=>{
              const toGoal=lastEntry.weight-goalWeight;
              const totalNeeded=initialEntry.weight-goalWeight;
              const pct=totalNeeded===0?100:Math.min(100,Math.max(0,Math.round((1-(toGoal/totalNeeded))*100)));
              const reached=Math.abs(toGoal)<=0.5;
              const losing=totalNeeded>0;
              return(
                <div style={{marginTop:12,padding:"16px 18px",background:reached?alpha(T.g1,0.12):"rgba(255,107,157,0.08)",borderRadius:18,border:`2px solid ${reached?T.g1:"rgba(255,107,157,0.3)"}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                    <div style={{fontSize:12,fontWeight:900,color:reached?T.g1:"#FF6B9D"}}>
                      {reached?t("chartGoalReached"):t("chartGoalSection")}
                    </div>
                    <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
                      {t("chartGoalTarget",{n:goalWeight})}
                    </div>
                  </div>
                  <div style={{background:"rgba(255,255,255,0.08)",borderRadius:10,height:10,overflow:"hidden",marginBottom:10}}>
                    <div style={{height:"100%",width:`${pct}%`,borderRadius:10,background:reached?`linear-gradient(90deg,${T.g1},${T.g2})`:"linear-gradient(90deg,#FF6B9D,#FF4081)",transition:"width 0.8s ease",boxShadow:reached?`0 0 8px ${T.g1}60`:"0 0 8px #FF6B9D60"}}/>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
                      {reached?t("chartGoalUpdate"):losing?t("chartGoalRemaining",{n:dec1(Math.abs(toGoal))}):t("chartGoalExcess",{n:dec1(Math.abs(toGoal))})}
                    </div>
                    <div style={{fontSize:14,fontWeight:900,color:reached?T.g1:"#FF6B9D"}}>{pct}%</div>
                  </div>
                  {!reached&&(()=>{
                    // Previsión de llegada (anexo 8 de MAESTRO-2026-1685): ritmo de las 8 últimas semanas, con techo;
                    // si no va hacia el objetivo no se dice nada (nunca un mensaje negativo).
                    const pv=prevision(chartData,goalWeight), en=lang==='en';
                    if(pv.estado==="pocos_datos"||pv.estado==="desfasado") return(
                      <div data-prev={pv.estado} style={{marginTop:10,fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>
                        📅 {pv.estado==="desfasado"
                          ?(en?"Weigh yourself this week to see when you'll get there":"Pésate esta semana para ver cuándo llegas")
                          :(en?"With 2 weeks of weigh-ins you'll see when you get there":"Con 2 semanas de pesajes verás cuándo llegas")}</div>);
                    if(pv.estado!=="ok") return null;
                    const kg=Math.abs(pv.ritmoSemana).toFixed(pv.limitado?0:1).replace(".",en?".":",");
                    return(
                      <div data-prev="ok" style={{marginTop:12,padding:"10px 12px",borderRadius:12,background:"rgba(255,107,157,0.10)",display:"flex",alignItems:"center",gap:10}}>
                        <span style={{fontSize:22}}>📅</span>
                        <div style={{fontFamily:"'DM Sans',sans-serif",lineHeight:1.35}}>
                          <div style={{fontSize:13,color:T.wh,fontWeight:700}}>
                            {en?<>You'll reach {goalWeight} kg around <b style={{color:"#FF6B9D"}}>{fechaLarga(pv.fecha,"en")}</b></>
                               :<>Llegarás a {String(goalWeight).replace(".",",")} kg hacia el <b style={{color:"#FF6B9D"}}>{fechaLarga(pv.fecha,"es")}</b></>}
                          </div>
                          <div style={{fontSize:10.5,color:T.t2}}>
                            {pv.limitado
                              ?(en?`if you keep ${kg} kg a week`:`si mantienes ${kg} kg por semana`)
                              :(en?`at your pace of the last weeks (${kg} kg a week)`:`a tu ritmo de las últimas semanas (${kg} kg por semana)`)}
                          </div>
                        </div>
                      </div>);
                  })()}
                </div>
              );
            })()}
            {/* ── Compartir progreso: botón único, discreto; dorado y brillante
                   cuando el objetivo está alcanzado (hito que merece compartirse) ── */}
            <button onClick={abrirTarjeta} style={{
              width:"100%",marginTop:12,padding:"14px 18px",borderRadius:18,cursor:"pointer",
              display:"flex",alignItems:"center",justifyContent:"center",gap:10,
              background:_reached?`linear-gradient(135deg,${T.au1},${T.au2})`:"rgba(255,255,255,0.05)",
              border:_reached?`2px solid ${T.au1}`:"2px solid rgba(255,255,255,0.14)",
              color:_reached?"#1A1000":T.t1,fontWeight:900,fontSize:14,
              fontFamily:"'Nunito',sans-serif",
              boxShadow:_reached?`0 5px 0 ${T.au3}`:"0 4px 0 rgba(0,0,0,0.3)",
              animation:_reached?"glow 2.5s ease-in-out infinite":"none"}}>
              <span style={{fontSize:20}}>🖼️</span>
              {genBusy
                ?(lang==='en'?'Creating card…':'Creando tarjeta…')
                :_reached
                  ?(lang==='en'?'Goal reached — share it!':'¡Objetivo alcanzado — compártelo!')
                  :(lang==='en'?'Share my progress':'Compartir mi progreso')}
            </button>
            {/* Modal de previsualización de la tarjeta */}
            {shareCard&&(
              <div className="centro-col" onClick={()=>setShareCard(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",zIndex:2000,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"20px 16px"}}><Atras cerrar={()=>setShareCard(null)}/>
                <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:380,display:"flex",flexDirection:"column",gap:12}}>
                  <img src={shareCard.dataUrl} alt="" style={{width:"100%",borderRadius:20,border:"2px solid rgba(255,255,255,0.2)",boxShadow:"0 12px 40px rgba(0,0,0,0.6)",animation:"popIn 0.2s ease"}}/>
                  <div style={{display:"flex",gap:10}}>
                    <button onClick={compartirTarjeta} style={{flex:1,padding:"14px",borderRadius:16,border:"none",cursor:"pointer",background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif",boxShadow:`0 4px 0 ${T.g3}`}}>
                      📤 {lang==='en'?'Share':'Compartir'}
                    </button>
                    <button onClick={descargarTarjeta} style={{flex:1,padding:"14px",borderRadius:16,cursor:"pointer",background:"rgba(255,255,255,0.10)",border:"2px solid rgba(255,255,255,0.2)",color:T.t1,fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif"}}>
                      📥 {lang==='en'?'Download':'Descargar'}
                    </button>
                  </div>
                  <button onClick={()=>setShareCard(null)} style={{padding:"10px",borderRadius:14,background:"none",border:"none",color:"rgba(255,255,255,0.6)",fontWeight:800,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>✕ {lang==='en'?'Close':'Cerrar'}</button>
                </div>
              </div>
            )}
          </>
        );
      })()}
    </Card>
  );
}


// ─── UserAvatar — icono genérico o foto personalizada ────────────────────────
function UserAvatar({size=52, photoB64, initials, borderColor, onClick, frame=null}){
  const r = size * 0.22;
  const fr = frame && FRAMES[frame];
  const wrapStyle = fr ? {
    border: fr.border,
    boxShadow: fr.boxShadow,
    // Legend gets an animated gradient border effect via outline
    outline: fr.css==="legend" ? `2px solid ${T.llamaGlow}` : "none",
    outlineOffset:"2px",
  } : {
    border:`2.5px solid ${borderColor||T.au1}`,
    boxShadow:`0 4px 0 ${T.au3}`,
  };

  if(photoB64) return(
    <div role="button" tabIndex={0} onClick={onClick} style={{
      width:size, height:size, borderRadius:size*0.33,
      ...wrapStyle,
      overflow:"hidden", cursor:"pointer", flexShrink:0,
      transition:"box-shadow 0.3s",
    }}>
      <img src={photoB64} alt="avatar"
        style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"center top"}}/>
    </div>
  );

  // Icono genérico SVG con iniciales
  const letter = (initials||"?")[0].toUpperCase();
  return(
    <div role="button" tabIndex={0} onClick={onClick} style={{
      width:size, height:size, borderRadius:size*0.33,
      ...wrapStyle,
      background:`linear-gradient(135deg,#2A5A2A,#1A3A10)`,
      cursor:"pointer", flexShrink:0, position:"relative", overflow:"hidden",
      transition:"box-shadow 0.3s",
    }}>
      <svg viewBox="0 0 52 52" width={size} height={size} style={{display:"block"}}>
        {/* Silueta cuerpo */}
        <circle cx="26" cy="20" r="10" fill="rgba(255,255,255,0.18)"/>
        <ellipse cx="26" cy="44" rx="16" ry="12" fill="rgba(255,255,255,0.12)"/>
        {/* Inicial */}
        <text x="26" y="25" textAnchor="middle" dominantBaseline="middle"
          fontSize={size*0.38} fontWeight="900" fill="rgba(255,255,255,0.9)"
          fontFamily="'Nunito',sans-serif">{letter}</text>
      </svg>
      {/* Cámara hint — pequeño icono en esquina */}
      <div style={{
        position:"absolute", bottom:2, right:2,
        width:size*0.3, height:size*0.3,
        borderRadius:"50%",
        background:alpha(T.g1,0.9),
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:size*0.15,
      }}>📷</div>
    </div>
  );
}

// ─── ProfileCardModal — tarjeta de perfil del paciente ──────────────────────
function ProfileCardModal({onClose, profile, userPhoto, onSavePhoto, onSaveProfile, weights, lv, xp, streak, badges, lang, setLang, onDeleteAccount, avisosOn, avisosPrefs, avisosPermiso, onAbrirAvisos}){
  const t=useLang();
  const [photo,       setPhoto]      = useState(userPhoto||null);
  const [editField,   setEditField]  = useState(null);
  const [editVal,     setEditVal]    = useState("");
  const [showDelConf, setShowDelConf]= useState(false);
  const [delInput,    setDelInput]   = useState("");
  const [editingHeight, setEditingHeight] = useState(false);
  const [heightEdit,    setHeightEdit]    = useState(profile?.height_cm||170);
  const [portalLoading, setPortalLoading] = useState(false);
  // Cambiar el PIN (30-sep-2026, MAESTRO-2026-715): gbh_set_pin con el PIN actual. El servidor
  // comparte el freno de la entrada (8 fallos en 15 min bloquean 15 min) y contesta 'pin' o 'bloqueado'.
  const [pinCambio,  setPinCambio]  = useState(false);
  const [pinA,       setPinA]       = useState("");
  const [pinN1,      setPinN1]      = useState("");
  const [pinN2,      setPinN2]      = useState("");
  const [pinErr,     setPinErr]     = useState("");
  const [pinOcupado, setPinOcupado] = useState(false);
  const [pinHecho,   setPinHecho]   = useState(false);
  const cambiarPin = async () => {
    setPinErr("");
    if(!/^\d{4,6}$/.test(pinA))  { setPinErr(t("pinWrong")); return; }
    if(!/^\d{4,6}$/.test(pinN1)) { setPinErr(t("pinFormat")); return; }
    if(pinN1!==pinN2)            { setPinErr(t("pinMismatch")); return; }
    setPinOcupado(true);
    const em = (profile?.email||"").trim().toLowerCase();
    const res = await sbPinRpc("gbh_set_pin",{ p_email:em, p_old_pin:pinA, p_new_pin:pinN1 });
    setPinOcupado(false);
    if(res==="ok"){ setPinCambio(false); setPinA(""); setPinN1(""); setPinN2(""); setPinHecho(true); return; }
    setPinErr(res==="bloqueado" ? t("pinBloqueado")
            : (res==="pin"||res==="exists") ? t("pinWrong")
            : res==="bad_format" ? t("pinFormat")
            : res==null ? t("pinNoNet") : t("pinSaveErr"));
  };
  const fileRef = useRef(null);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if(!file) return;
    if(file.size > 5*1024*1024){ alert(tx("Máximo 5MB")); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { setPhoto(ev.target.result); onSavePhoto(ev.target.result); };
    reader.readAsDataURL(file);
  };

  const startEdit = (field, current) => { setEditField(field); setEditVal(String(current||"")); };
  const saveEdit  = () => { if(editField) onSaveProfile(editField, editVal); setEditField(null); };

  const initW = weights.find(w=>w.isInitial)?.weight ?? profile?.initial_weight ?? "—";
  const lastW = weights.filter(w=>!w.isInitial).slice(-1)[0]?.weight ?? "—";

  const DataRow = ({label, value, field}) => {
    // El email no es editable si la cuenta ya está vinculada a Supabase Auth
    const isLocked = field==="email" && !!profile?.auth_id;
    return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif",marginBottom:3}}>{label}</div>
        {editField===field?(
          <input autoFocus value={editVal} onChange={e=>setEditVal(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter")saveEdit();if(e.key==="Escape")setEditField(null);}}
            type={field==="weight"||field==="goal"?"number":"text"}
            step={field==="weight"||field==="goal"?"0.1":undefined}
            style={{background:"rgba(255,255,255,0.1)",border:`1.5px solid ${T.g1}`,borderRadius:10,padding:"6px 10px",color:T.wh,fontSize:15,fontWeight:700,fontFamily:"'DM Sans',sans-serif",width:"90%",outline:"none"}}
          />
        ):(
          <div style={{fontSize:16,fontWeight:800,color:isLocked?T.t2:T.wh,fontFamily:"'DM Sans',sans-serif",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
            {value}{(field==="weight"||field==="goal")&&value!=="—"?" kg":""}
          </div>
        )}
      </div>
      <div style={{marginLeft:12,flexShrink:0}}>
        {isLocked?(
          <span style={{fontSize:16,opacity:0.35}} title={lang==="en"?"Email linked to your account":"Email vinculado a tu cuenta"}>🔒</span>
        ):editField===field?(
          <button onClick={saveEdit} style={{background:T.g1,border:"none",borderRadius:10,padding:"7px 14px",color:T.t1,fontWeight:900,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>✓</button>
        ):(
          <button onClick={()=>startEdit(field, value)} style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:10,padding:"7px 10px",color:T.t2,fontSize:16,cursor:"pointer",lineHeight:1}}>✏️</button>
        )}
      </div>
    </div>
    );
  };

  return(
    <div className="centro-fila" style={{position:"fixed",inset:0,zIndex:11000,background:"rgba(0,0,0,0.9)",display:"flex",alignItems:"center",justifyContent:"center",padding:"calc(20px + env(safe-area-inset-top, 0px)) 20px 20px",overflowY:"auto"}} onClick={onClose}><Atras cerrar={onClose}/>
      <div style={{background:`linear-gradient(180deg,#1E4A20,${T.bgWood} 55%)`,borderRadius:32,width:"100%",maxWidth:340,border:`2px solid ${T.bW}`,boxShadow:"0 24px 70px rgba(0,0,0,0.85)",animation:"popIn 0.35s cubic-bezier(0.34,1.56,0.64,1)",overflow:"hidden"}} onClick={e=>e.stopPropagation()}>

        {/* ── Cabecera ── */}
        <div style={{padding:"28px 24px 18px",textAlign:"center",position:"relative"}}>
          <button aria-label={enIngles()?"Close":"Cerrar"} onClick={onClose} style={{position:"absolute",top:14,right:14,width:32,height:32,borderRadius:"50%",background:"rgba(0,0,0,0.3)",border:"none",color:"rgba(255,255,255,0.6)",fontSize:16,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
          <button onClick={onClose} style={{position:"absolute",top:14,left:14,height:32,borderRadius:12,background:"rgba(0,0,0,0.25)",border:"1px solid rgba(255,255,255,0.12)",color:"rgba(255,255,255,0.5)",fontSize:12,fontWeight:700,cursor:"pointer",padding:"0 10px",fontFamily:"'Nunito',sans-serif"}}>← {lang==="en"?"Back":"Volver"}</button>

          {/* Foto + botón 📷 */}
          <div style={{position:"relative",display:"inline-block",marginBottom:14}}>
            <div role="button" tabIndex={0} className={MOVIMIENTO_REDUCIDO()?"":"foto-gira"} style={{width:100,height:100,borderRadius:28,overflow:"hidden",border:`3px solid ${T.au1}`,boxShadow:`0 6px 0 ${T.au3}`,cursor:"pointer"}} onClick={()=>fileRef.current?.click()}>
              {photo?(
                <img src={photo} alt="avatar" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"center top"}}/>
              ):(
                <div style={{width:"100%",height:"100%",background:"linear-gradient(135deg,#2A5A2A,#1A3A10)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <span style={{fontSize:42,fontWeight:900,color:"rgba(255,255,255,0.85)",fontFamily:"'Nunito',sans-serif"}}>{(profile?.name||"?")[0].toUpperCase()}</span>
                </div>
              )}
            </div>
            <button onClick={()=>fileRef.current?.click()} style={{position:"absolute",bottom:-4,right:-4,width:32,height:32,borderRadius:"50%",background:T.g1,border:`2px solid #081208`,cursor:"pointer",fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 3px 0 ${T.g3}`}}>📷</button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{display:"none"}}/>
          </div>

          <div style={{fontSize:22,fontWeight:900,color:T.wh,marginBottom:2}}>{profile?.name?.split(" ")[0]||"—"}</div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            <span style={{fontSize:12,color:T.au1,fontWeight:800}}>{translateLvName(lv.n,lang)}</span>
            <span style={{fontSize:12,color:T.t2}}>·</span>
            <span style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{lang==="en"?"Level":"Nivel"} {lv.l}</span>
          </div>
        </div>

        {/* ── Stats ── */}
        {(()=>{
          const wDiff = initW!=="—" && lastW!=="—" ? (parseFloat(lastW)-parseFloat(initW)) : null;
          const wLabel = wDiff===null ? "—" : `${wDiff>=0?"+":""}${dec1(wDiff)} kg`;
          return(
            <div style={{display:"flex",justifyContent:"space-around",padding:"12px 20px",borderTop:"1px solid rgba(255,255,255,0.08)",borderBottom:"1px solid rgba(255,255,255,0.08)"}}>
              {[{icon:"🔥",value:streak,label:t("streakLabel")},{icon:"⚡",value:xp,label:"XP"},{icon:"⚖️",value:wLabel,label:t("progressLabel")}].map(({icon,value,label})=>(
                <div key={label} style={{textAlign:"center"}}>
                  <div style={{fontSize:18}}>{icon}</div>
                  <div style={{fontSize:wLabel.length>4&&label===t("progressLabel")?14:20,fontWeight:900,color:T.wh,lineHeight:1.1}}>{value}</div>
                  <div style={{fontSize:9,color:T.t2,textTransform:"uppercase",letterSpacing:"0.07em",fontFamily:"'DM Sans',sans-serif"}}>{label}</div>
                </div>
              ))}
            </div>
          );
        })()}

        {/* ── Datos editables ── */}
        <div style={{padding:"0 22px 24px"}}>
          <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,padding:"14px 0 4px"}}>
            {lang==="en"?"My data":"Mis datos"}
          </div>
          <DataRow label={t("profileFullName")} value={profile?.name||"—"} field="name"/>
          <DataRow label={t("profileEmail")}    value={profile?.email||"—"} field="email"/>
          {/* ── Estatura / Height ── */}
          <div style={{borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"12px 0"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:editingHeight?8:0}}>
              <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif"}}>
                📏 {t("profileHeight")}
              </div>
              {!editingHeight&&(
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:18,fontWeight:900,color:T.wh,fontFamily:"'DM Sans',sans-serif"}}>
                    {profile?.height_cm?`${profile.height_cm} cm`:"— cm"}
                  </span>
                  <button onClick={()=>{setHeightEdit(profile?.height_cm||170);setEditingHeight(true);}} style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:10,padding:"7px 10px",color:T.t2,fontSize:16,cursor:"pointer",lineHeight:1}}>✏️</button>
                </div>
              )}
            </div>
            {editingHeight&&(
              <div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:2}}>
                  <span style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{lang==="en"?"Slide to adjust":"Desliza para ajustar"}</span>
                  <div style={{display:"flex",alignItems:"baseline",gap:3}}>
                    <span style={{fontSize:30,fontWeight:900,color:T.g2,lineHeight:1}}>{heightEdit}</span>
                    <span style={{fontSize:13,color:T.t2,fontWeight:700}}>cm</span>
                  </div>
                </div>
                <input
                  type="range"
                  className="gbh-slider-sm"
                  min={140} max={220} step={1}
                  value={heightEdit}
                  onChange={e=>setHeightEdit(Number(e.target.value))}
                />
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                  <span style={{fontSize:9,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>140cm</span>
                  <span style={{fontSize:9,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>220cm</span>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>{onSaveProfile("height",heightEdit);setEditingHeight(false);}} style={{flex:1,background:T.g1,border:"none",borderRadius:10,padding:"8px 0",color:T.t1,fontWeight:900,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>✓ {lang==="en"?"Save":"Guardar"}</button>
                  <button aria-label={enIngles()?"Close":"Cerrar"} onClick={()=>setEditingHeight(false)} style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:10,padding:"8px 14px",color:T.t2,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>✕</button>
                </div>
              </div>
            )}
          </div>
          <DataRow label={t("profileInitialWeight")} value={initW} field="weight"/>
          {profile?.plan!=="premium"&&<DataRow label={t("profileGoalWeight")} value={profile?.goal_weight??"—"} field="goal"/>}
          {/* Selector de idioma */}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
            <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif"}}>{t("langLabel")}</div>
            <div style={{display:"flex",gap:6}}>
              {[{code:"es",flag:"🇪🇸"},{code:"en",flag:"🇬🇧"}].map(({code,flag})=>(
                <button key={code} onClick={()=>setLang(code)}
                  style={{fontSize:22,background:lang===code?alpha(T.g1,0.2):"rgba(255,255,255,0.06)",
                    border:`2px solid ${lang===code?T.g1:"rgba(255,255,255,0.1)"}`,
                    borderRadius:10,padding:"4px 8px",cursor:"pointer",
                    boxShadow:lang===code?`0 2px 0 ${T.g3}`:"none",transition:"all 0.15s"}}>
                  {flag}
                </button>
              ))}
            </div>
          </div>
          {/* PIN de acceso (30-sep-2026, MAESTRO-2026-715): cambiarlo por uno que se recuerde.
              Solo con PIN ya puesto; crearlo es «Protege tu cuenta». */}
          {profile?.pin_set&&(
            <div style={{padding:"12px 0",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
                <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif"}}>🔐 {t("pinLabel")}</div>
                {!pinCambio&&(
                  <button onClick={()=>{ setPinCambio(true); setPinHecho(false); setPinErr(""); }}
                    style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:10,padding:"7px 12px",color:T.t2,fontSize:13,fontWeight:800,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
                    {t("pinChangeBtn")}
                  </button>
                )}
              </div>
              {pinHecho&&!pinCambio&&(
                <div style={{fontSize:12,color:T.g1,fontWeight:800,fontFamily:"'DM Sans',sans-serif",marginTop:8}}>✅ {t("pinChanged")}</div>
              )}
              {pinCambio&&(
                <div style={{marginTop:10}}>
                  <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:10}}>{t("pinChangeDesc")}</div>
                  {[[t("pinCurrent"),pinA,setPinA],[t("pinNew"),pinN1,setPinN1],[t("pinRepeat"),pinN2,setPinN2]].map(([lab,val,set],i)=>(
                    <div key={i} style={{marginBottom:8}}>
                      <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:4}}>{lab}</div>
                      <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={val}
                        autoComplete={i===0?"current-password":"new-password"}
                        onChange={e=>{ set(e.target.value.replace(/\D/g,"").slice(0,6)); setPinErr(""); }}
                        onKeyDown={e=>{ if(e.key==="Enter"&&i===2) cambiarPin(); }}
                        placeholder={t("pinPH")}
                        style={{width:"100%",boxSizing:"border-box",background:"rgba(255,255,255,0.1)",border:`1.5px solid ${T.g1}`,borderRadius:10,padding:"8px 10px",color:T.wh,fontSize:16,fontWeight:900,letterSpacing:"0.35em",textAlign:"center",fontFamily:"'DM Sans',sans-serif",outline:"none"}}/>
                    </div>
                  ))}
                  {pinErr&&(
                    <div style={{background:alpha(T.red,0.12),border:`1.5px solid ${alpha(T.red,0.4)}`,borderRadius:10,padding:"8px 11px",marginBottom:8,fontSize:12,color:"#FF8080",fontFamily:"'DM Sans',sans-serif",textAlign:"center"}}>⚠️ {pinErr}</div>
                  )}
                  <div style={{display:"flex",gap:8}}>
                    <button onClick={cambiarPin} disabled={pinOcupado||pinA.length<4||pinN1.length<4}
                      style={{flex:1,background:(pinOcupado||pinA.length<4||pinN1.length<4)?"rgba(255,255,255,0.12)":T.g1,border:"none",borderRadius:10,padding:"8px 0",color:(pinOcupado||pinA.length<4||pinN1.length<4)?T.t2:T.t1,fontWeight:900,fontSize:13,cursor:(pinOcupado||pinA.length<4||pinN1.length<4)?"not-allowed":"pointer",fontFamily:"'Nunito',sans-serif"}}>
                      {pinOcupado ? t("verifying") : "✓ "+t("pinChangeSave")}
                    </button>
                    <button onClick={()=>{ setPinCambio(false); setPinA(""); setPinN1(""); setPinN2(""); setPinErr(""); }}
                      style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",borderRadius:10,padding:"8px 14px",color:T.t2,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
                      {t("pinCancel")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* ── Gimnasio (código de socio, una sola vez) ── */}
          {profile?.id&&<CodigoGimnasio key={profile.id} id={profile.id} lang={lang} T={T} rpc={sbPinRpc}
            leer={(i)=>lsGet(`gbh:migym:${i}`,null)} guardar={(i,v)=>lsSet(`gbh:migym:${i}`,v)}/>}
          {/* ── Suscripción (Stripe) ── */}
          <div style={{padding:"12px 0",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
              <div style={{minWidth:0}}>
                <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif",marginBottom:3}}>
                  {lang==="en"?"Subscription":"Suscripción"}
                </div>
                <div style={{fontSize:14,fontWeight:800,color:T.wh,fontFamily:"'DM Sans',sans-serif"}}>
                  {profile?.plan==="premium" ? "💎 Premium"
                    : profile?.plan==="standard"
                      ? (profile?.trial_ends_at ? (lang==="en"?"🌱 Free trial":"🌱 Prueba gratis") : (lang==="en"?"⭐ Standard":"⭐ Estándar"))
                      : (lang==="en"?"🌱 Free":"🌱 Gratis")}
                </div>
                {profile?.plan==="premium"&&(
                  <div style={{fontSize:10,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
                    {lang==="en"?"Managed by your nutritionist":"Gestionado por tu nutricionista"}
                  </div>
                )}
              </div>
              {profile?.plan==="premium" ? null
                : (!profile?.plan_until && lsGet(`gbh:gym:${profile?.id}`,null)?.ok) ? (
                <div style={{fontSize:12,fontWeight:800,color:T.g2,fontFamily:"'Nunito',sans-serif",flexShrink:0}}>{lang==="en"?"Free gym account":"Gratis por tu gimnasio"}</div>
              )
                : (profile?.plan==="standard" && !profile?.trial_ends_at && profile?.plan_until) ? (ES_NATIVO ? (ES_ANDROID_NATIVO ? (
                <div style={{fontSize:10,color:T.t3,fontFamily:"'DM Sans',sans-serif",maxWidth:150,textAlign:"right",lineHeight:1.4}}>{txtWebAndroid(lang,"gestionar")}</div>
                ) : <ControlSuscripcionIOS lang={lang} T={T} pagado/>) : (
                <button disabled={portalLoading}
                  onClick={async()=>{
                    setPortalLoading(true);
                    const ok = await abrirPortalStripe(profile?.id);
                    setPortalLoading(false);
                    if(!ok) alert(lang==="en"?"We couldn't open your subscription here. If you pay through the App Store, manage it on your iPhone: Settings → your name → Subscriptions. If not, please try again."
                      :"No hemos podido abrir tu suscripción aquí. Si pagas por la App Store, se gestiona en tu iPhone: Ajustes → tu nombre → Suscripciones. Si no, inténtalo de nuevo.");
                  }}
                  style={{background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.18)",
                    borderRadius:10,padding:"8px 12px",color:T.t1,fontWeight:800,fontSize:12,
                    cursor:portalLoading?"wait":"pointer",fontFamily:"'Nunito',sans-serif",flexShrink:0,
                    opacity:portalLoading?0.6:1}}>
                  {portalLoading ? "⏳" : (lang==="en"?"Manage":"Gestionar")}
                </button>
              )) : ES_NATIVO ? (ES_ANDROID_NATIVO ? (
                <div style={{fontSize:10,color:T.t3,fontFamily:"'DM Sans',sans-serif",maxWidth:150,textAlign:"right",lineHeight:1.4}}>{txtWebAndroid(lang,"estandar")}</div>
              ) : <ControlSuscripcionIOS lang={lang} T={T} pagado={false}/>) : (
                <button onClick={()=>abrirCheckoutStripe(profile)}
                  style={{background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:"none",
                    borderRadius:10,padding:"8px 12px",color:T.t1,fontWeight:900,fontSize:12,
                    cursor:"pointer",boxShadow:`0 2px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",flexShrink:0}}>
                  {lang==="en"?`Subscribe · ${precioEstandar(profile).en}/mo`:`Suscribirme · ${precioEstandar(profile).es}/mes`}
                </button>
              )}
            </div>
          </div>
          {/* Fila «Fuentes científicas» (Apple 1.4.1, 7-nov-2026): de dónde sale cada recomendación,
              con enlace a la fuente. En todas las plataformas. */}
          <button onClick={()=>abrirFuentes()}
            style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,width:"100%",
              padding:"12px 0",background:"none",border:"none",borderBottom:"1px solid rgba(255,255,255,0.07)",
              cursor:"pointer",textAlign:"left"}}>
            <div style={{minWidth:0}}>
              <div style={{fontSize:14,fontWeight:800,color:T.wh,fontFamily:"'DM Sans',sans-serif"}}>
                📚 {lang==="en"?"Scientific sources":"Fuentes científicas"}
              </div>
              <div style={{fontSize:10.5,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
                {lang==="en"?"Where each recommendation in the app comes from":"De dónde sale cada recomendación de la app"}
              </div>
            </div>
            <span style={{color:T.t2,fontSize:18,flexShrink:0}}>›</span>
          </button>
          {/* Fila «Recordatorios»: se retiró con las push el 6-ago-2026 porque
              ofrecía algo que no funcionaba, y vuelve el 28-sep con los avisos
              locales. Solo en la app de tienda y con el interruptor del operador
              encendido: en la web volvería a ofrecer algo que no funciona. */}
          {avisosOn&&(
            <FilaRecordatorios lang={lang} T={T} prefs={avisosPrefs} permiso={avisosPermiso} onAbrir={onAbrirAvisos} esEstandar={profile?.plan==="standard"}/>
          )}

          {lastW!=="—"&&String(lastW)!==String(initW)&&(
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0"}}>
              <div>
                <div style={{fontSize:10,color:T.t2,textTransform:"uppercase",letterSpacing:"0.08em",fontFamily:"'DM Sans',sans-serif",marginBottom:3}}>
                  {lang==="en"?"Last recorded weight":"Ultimo peso registrado"}
                </div>
                <div style={{fontSize:16,fontWeight:800,color:T.wh,fontFamily:"'DM Sans',sans-serif"}}>{lastW} kg</div>
              </div>
            </div>
          )}

          {/* ── Eliminar cuenta ── */}
          <div style={{marginTop:20,paddingTop:16,borderTop:`1px solid ${alpha(T.red,0.2)}`}}>
            {!showDelConf?(
              <button
                onClick={()=>{setShowDelConf(true);setDelInput("");}}
                style={{
                  width:"100%",padding:"12px",borderRadius:14,
                  background:alpha(T.red,0.07),
                  border:`1.5px solid ${alpha(T.red,0.25)}`,
                  color:"rgba(255,120,120,0.85)",fontSize:13,fontWeight:800,
                  cursor:"pointer",fontFamily:"'Nunito',sans-serif",
                  transition:"all 0.2s",
                }}>
                🗑️ {lang==="en"?"Delete my account":"Eliminar mi cuenta"}
              </button>
            ):(
              <div style={{
                background:alpha(T.red,0.1),
                border:`1.5px solid ${alpha(T.red,0.35)}`,
                borderRadius:16,padding:"16px 14px",
              }}>
                <div style={{fontSize:13,fontWeight:900,color:"#FF8080",marginBottom:6,textAlign:"center"}}>
                  ⚠️ {lang==="en"?"Permanently delete account":"Eliminar cuenta permanentemente"}
                </div>
                <div style={{fontSize:11,color:"rgba(255,180,180,0.8)",fontFamily:"'DM Sans',sans-serif",
                  marginBottom:14,textAlign:"center",lineHeight:1.5}}>
                  {lang==="en"
                    ?<>All your data will be deleted: diet, weight, achievements and gems.<br/><b style={{color:"#FF8080"}}>This action cannot be undone.</b></>
                    :<>Se borrarán todos tus datos: dieta, peso, logros y gemas.<br/><b style={{color:"#FF8080"}}>Esta acción no se puede deshacer.</b></>}
                </div>
                {ES_IOS_NATIVO&&profile?.plan==="standard"&&(
                <div style={{fontSize:11,color:"rgba(255,220,160,0.9)",fontFamily:"'DM Sans',sans-serif",marginTop:-6,marginBottom:14,textAlign:"center",lineHeight:1.5}}>
                  {lang==="en"
                    ?"If you have Standard through Apple, deleting your account does not cancel it: cancel it in Settings ▸ your name ▸ Subscriptions."
                    :"Si tienes el Estándar con Apple, borrar la cuenta no lo cancela: cancélalo en Ajustes ▸ tu nombre ▸ Suscripciones."}
                </div>)}
                <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:8}}>
                  {lang==="en"?<>Type <b style={{color:"#FF8080",letterSpacing:"0.05em"}}>DELETE DATA</b> to confirm:</>:<>Escribe <b style={{color:"#FF8080",letterSpacing:"0.05em"}}>BORRAR DATOS</b> para confirmar:</>}
                </div>
                <input
                  autoFocus
                  value={delInput}
                  onChange={e=>setDelInput(e.target.value)}
                  placeholder={lang==="en"?"DELETE DATA":"BORRAR DATOS"}
                  style={{
                    width:"100%",background:"rgba(255,255,255,0.07)",
                    border:`1.5px solid ${(lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS")?"${alpha(T.red,0.7)}":"rgba(255,255,255,0.15)"}`,
                    borderRadius:10,padding:"10px 12px",color:"#FF8080",
                    fontSize:14,fontWeight:700,fontFamily:"'DM Sans',sans-serif",
                    marginBottom:12,outline:"none",letterSpacing:"0.05em",
                  }}
                />
                <div style={{display:"flex",gap:8}}>
                  <button
                    onClick={()=>{setShowDelConf(false);setDelInput("");}}
                    style={{flex:1,padding:"11px",borderRadius:12,
                      background:"rgba(255,255,255,0.08)",border:"1.5px solid rgba(255,255,255,0.14)",
                      color:T.t2,fontWeight:800,fontSize:13,cursor:"pointer",
                      fontFamily:"'Nunito',sans-serif"}}>
                    {lang==="en"?"Cancel":"Cancelar"}
                  </button>
                  <button
                    onClick={()=>{ const ok=lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS"; if(ok) onDeleteAccount(); }}
                    disabled={lang==="en"?delInput!=="DELETE DATA":delInput!=="BORRAR DATOS"}
                    style={{flex:1,padding:"11px",borderRadius:12,
                      background:(lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS")?alpha(T.red,0.9):alpha(T.red,0.15),
                      border:`1.5px solid ${(lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS")?"rgba(255,100,100,0.8)":"${alpha(T.red,0.2)}"}`,
                      color:(lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS")?T.t1:"rgba(255,120,120,0.4)",
                      fontWeight:900,fontSize:13,
                      cursor:(lang==="en"?delInput==="DELETE DATA":delInput==="BORRAR DATOS")?"pointer":"not-allowed",
                      fontFamily:"'Nunito',sans-serif",
                      transition:"all 0.2s",
                    }}>
                    🗑️ {lang==="en"?"Delete":"Borrar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════
// ─── SavedRecipeCard — tarjeta expandible del recetario personal ─────────────
// ─── Mini lista de la compra por receta (botón 🛒 Comprar) ────────────────────
// Popup con los ingredientes de UNA receta como checklist interactiva. Los
// marcados se guardan SOLO en el dispositivo (localStorage, clave por receta),
// deliberadamente sin Supabase: es un dato personal de compra y ahorra carga.
// Al reabrir la receta recuerda lo tachado; "Regenerar" limpia para recomprar.
export function MiniListaCompra({nombre, ingredientes, idReceta, t, onClose, etiquetaRacion, lang='es'}){
  const items=React.useMemo(()=>(ingredientes||"").split(/[,;](?![^(]*\))/).map(s=>s.trim()).filter(Boolean),[ingredientes]);
  const key=`gbh:minilista:${idReceta||nombre}`;
  const [checks,setChecks]=React.useState(()=>lsGet(key,{}));
  const [conf,setConf]=React.useState(false);
  // 💶 Coste estimado de ESTA compra + gasto real (feedback → receta_gasto).
  // Vive aquí, en la pestaña Comprar, porque es donde el paciente tiene el
  // ticket en la mano (orden de Alejandro, 24-ago).
  const costeMini=React.useMemo(()=>costeRecetaJS(ingredientes||""),[ingredientes]);
  const [gastoMini,setGastoMini]=React.useState("");
  const [gastoMiniOk,setGastoMiniOk]=React.useState(false);
  const guardarGastoMini=()=>{
    const v=parseFloat(String(gastoMini).replace(",","."));
    if(!(v>0)||!_perfilActualId) return;
    sbReq('POST','receta_gasto?on_conflict=profile_id,receta',
      {profile_id:_perfilActualId, receta:normNombreG(nombre), estimado_eur:costeMini.total||null,
       real_eur:v, actualizado_en:new Date().toISOString()});
    setGastoMiniOk(true);
  };
  const marc=items.filter((_,i)=>checks[i]).length;
  const toggle=(i)=>setChecks(c=>{const n={...c};if(n[i])delete n[i];else n[i]=true;lsSet(key,n);return n;});
  const regen=()=>{ if(!conf){setConf(true);return;} setChecks({});lsSet(key,{});setConf(false); };
  // Portal a document.body: el popup se abre desde tarjetas con animación
  // (.stagger-in retiene transform:scale(1) por el fill-mode 'both'), y un
  // transform convierte al ancestro en contenedor de los position:fixed — el
  // overlay se anclaba a la tarjeta y caía al fondo en recetarios largos.
  return createPortal(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.72)",zIndex:2000,display:"flex",alignItems:"flex-end",justifyContent:"center"}}><Atras cerrar={onClose}/>
      <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,maxHeight:"80vh",overflowY:"auto",
        background:"linear-gradient(180deg,#1d3a14,#142a0e)",border:"2px solid rgba(255,255,255,0.14)",borderBottom:"none",
        borderRadius:"22px 22px 0 0",padding:"18px 18px 26px",animation:"popIn 0.2s ease"}}>
        <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:4}}>
          <span style={{fontSize:24,flexShrink:0}}>🛒</span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:900,fontSize:15,color:T.wh,lineHeight:1.25,fontFamily:"'Nunito',sans-serif"}}>{nomEn(nombre)}</div>
            <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginTop:3}}>{t("buyListSub")}</div>
            {!!etiquetaRacion&&(
              <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:4,display:"flex",alignItems:"center",gap:5,lineHeight:1.35}}>
                <span style={{fontSize:12,lineHeight:1,flexShrink:0}}>⚖️</span><span>{etiquetaRacion}</span>
              </div>
            )}
          </div>
          <button aria-label={enIngles()?"Close":"Cerrar"} onClick={onClose} style={{background:"rgba(255,255,255,0.10)",border:"none",borderRadius:14,width:32,height:32,color:T.t2,fontSize:14,cursor:"pointer",fontWeight:900,flexShrink:0}}>✕</button>
        </div>
        <div style={{height:7,background:"rgba(255,255,255,0.08)",borderRadius:6,margin:"10px 0 14px",overflow:"hidden"}}>
          <div style={{height:"100%",width:`${items.length?Math.round(marc/items.length*100):0}%`,background:`linear-gradient(90deg,${T.g3},${T.g1})`,borderRadius:6,transition:"width 0.25s"}}/>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          {items.map((it,i)=>{
            const on=!!checks[i];
            return(
              <button key={i} onClick={()=>toggle(i)} style={{
                display:"flex",alignItems:"center",gap:11,textAlign:"left",cursor:"pointer",
                background:on?alpha(T.g1,0.08):"rgba(255,255,255,0.05)",
                border:`1.5px solid ${on?"${alpha(T.g1,0.35)}":"rgba(255,255,255,0.12)"}`,
                borderRadius:13,padding:"10px 13px",transition:"all 0.15s"}}>
                <span style={{width:21,height:21,flexShrink:0,borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center",
                  background:on?T.g1:"transparent",border:`2px solid ${on?T.g1:"rgba(255,255,255,0.3)"}`,
                  color:"#0d2b12",fontSize:13,fontWeight:900,transition:"all 0.15s"}}>{on?"✓":""}</span>
                <span style={{flex:1,fontSize:13,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4,
                  color:on?T.t3:T.t1,textDecoration:on?"line-through":"none",textDecorationThickness:"2px",
                  opacity:on?0.65:1,transition:"all 0.15s"}}>{ingEn(it)}</span>
              </button>
            );
          })}
        </div>
        {/* 💶 Coste estimado + gasto real de esta receta */}
        {costeMini.total>0&&(
          <div style={{marginTop:12,background:alpha(T.g1,0.08),border:`1.5px solid ${alpha(T.g1,0.3)}`,borderRadius:14,padding:"11px 13px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
              <div style={{fontSize:12.5,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>
                💶 {lang==='en'?'Estimated cost':'Coste estimado'}
              </div>
              <div style={{fontSize:15,fontWeight:900,color:T.g1,fontFamily:"'Nunito',sans-serif",flexShrink:0}}>~{eurES(costeMini.total)} €</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginTop:9}}>
              <div style={{flex:1,fontSize:11.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4}}>
                ✏️ {lang==='en'?'What did it really cost you?':'¿Cuánto te ha costado de verdad?'}
              </div>
              <input value={gastoMini} onChange={e=>{setGastoMini(e.target.value);setGastoMiniOk(false);}}
                inputMode="decimal" placeholder="0,00"
                style={{width:62,padding:"7px 9px",borderRadius:10,border:"1.5px solid rgba(255,255,255,0.2)",
                  background:"rgba(255,255,255,0.06)",color:T.t1,fontSize:13.5,fontWeight:900,textAlign:"right",
                  fontFamily:"'Nunito',sans-serif",outline:"none"}}/>
              <span style={{fontSize:12.5,color:T.t2}}>€</span>
              <button onClick={guardarGastoMini} disabled={gastoMiniOk} style={{padding:"7px 11px",borderRadius:10,cursor:"pointer",
                background:gastoMiniOk?alpha(T.g1,0.15):T.g1,border:"none",color:gastoMiniOk?T.g1:"#0d2b12",
                fontWeight:900,fontSize:12,fontFamily:"'Nunito',sans-serif"}}>
                {gastoMiniOk?"✓":(lang==='en'?'Save':'Guardar')}
              </button>
            </div>
            {gastoMiniOk&&(
              <div style={{fontSize:10.5,color:T.g1,fontFamily:"'DM Sans',sans-serif",marginTop:7}}>
                ✓ {lang==='en'?'Saved — helps us fine-tune this recipe\'s price':'Guardado — nos ayuda a afinar el precio de esta receta'}
              </div>
            )}
          </div>
        )}
        <button onClick={regen} style={{
          width:"100%",marginTop:14,padding:"12px 18px",borderRadius:14,cursor:"pointer",
          background:conf?"rgba(255,140,60,0.18)":"rgba(255,255,255,0.06)",
          border:`2px solid ${conf?"${T.compra}":"rgba(255,255,255,0.15)"}`,
          color:conf?T.compra:T.t2,fontWeight:900,fontSize:13,fontFamily:"'Nunito',sans-serif",transition:"all 0.15s"}}>
          {conf?t("listConfirm"):t("listReset")}
        </button>
      </div>
    </div>,
    document.body
  );
}

// Normalización de nombres de receta a nivel de módulo (la copia de PlanTab
// es local a ese componente). Para comparar guardadas/descartadas por nombre
// cuando el recipe_id no coincide (entradas 'plan_slug' creadas desde el plan).
const normNombreG = (s)=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

// Perfil activo, visible para componentes fuera del \u00e1rbol principal (p. ej.
// MiniListaCompra al guardar el gasto real). Lo asigna el componente ra\u00edz en
// cada render; null hasta que hay sesi\u00f3n \u2014 con null, el guardado no env\u00eda.
let _perfilActualId = null;
export const setPerfilActualId = (v) => { _perfilActualId = v; };   // PlanTab.jsx (MAESTRO-2026-1238)

function SavedRecipeCard({rec, t, T, removeFromBook, lang, gems, isSaved, isDiscarded, onSave, onDiscard, destacado}){
  const [expanded, setExpanded] = React.useState(false);
  const [showCompra, setShowCompra] = React.useState(false);  // popup 🛒 de esta receta
  // Las categorías del recetario completo llegan SIN instrucciones (anexo 5 de MAESTRO-2026-1685: la lista
  // pesa la mitad); se piden al abrir la tarjeta, una vez.
  const [instrPedidas, setInstrPedidas] = React.useState(null);
  const sinInstr = rec.instrucciones === undefined && !!rec.id_receta;
  React.useEffect(()=>{
    if(!expanded || !sinInstr || instrPedidas!==null) return;
    let vivo = true;
    leerInstrucciones(rec.id_receta).then(v=>{ if(vivo) setInstrPedidas(v ?? ""); });
    return ()=>{ vivo = false; };
  },[expanded, sinInstr, rec.id_receta, instrPedidas]);
  const instrucciones = sinInstr ? instrPedidas : (rec.instrucciones ?? "");   // null solo mientras se piden
  const tipoColor = {
    Carne:"#E57373",Pescado:T.platos,Vegetariana:"#81C784",
    Vegana:"#A5D6A7",Postre:"#F06292",Ensalada:"#AED581","Sopa/Crema":"#FFB74D",
    Meat:"#E57373",Fish:T.platos,Vegetarian:"#81C784",
    Vegan:"#A5D6A7",Dessert:"#F06292",Salad:"#AED581","Soup/Cream":"#FFB74D",
  };
  const tipoIcon = {
    Carne:"🥩",Pescado:"🐟",Vegetariana:"🥦",Vegana:"🌱",
    Postre:"🍰",Ensalada:"🥗","Sopa/Crema":"🍲",
    Meat:"🥩",Fish:"🐟",Vegetarian:"🥦",Vegan:"🌱",
    Dessert:"🍰",Salad:"🥗","Soup/Cream":"🍲",
  };
  const tc  = tipoColor[rec.tipo] || T.g1;
  const ti  = emojiPlato(rec.nombre, rec.tipo);
  const ing = rec.ingredientes?.split(/[,;](?![^(]*\))/).map(s=>s.trim()).filter(Boolean) || [];
  // 💶 Coste informativo por ración (misma base de precios que lista y PDF)
  const costeRec = costeRecetaJS(rec.ingredientes||"");
  const racRec = Math.max(1, parseInt(rec.raciones)||1);
  const eurRacion = costeRec.total>0 ? costeRec.total/racRec : 0;

  return(
    <Card style={{padding:"16px 16px"}}>
      {/* Cabecera compacta */}
      <div style={{display:"flex",alignItems:"center",gap:12,cursor:"pointer"}}
        onClick={()=>setExpanded(e=>!e)}>
        <div style={{fontSize:32,flexShrink:0}}>{ti}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:14,fontWeight:900,color:T.wh,lineHeight:1.2,marginBottom:4}}>{nomEn(rec.nombre)}</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
            <div style={{background:`${tc}22`,border:`1px solid ${tc}55`,borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:900,color:tc,textTransform:"uppercase",letterSpacing:"0.08em"}}>{tipoEn(rec.tipo)}</div>
            <div style={{fontSize:11,color:T.au1,fontWeight:700}}>{rec.calorias} kcal</div>
            {eurRacion>0&&<div style={{fontSize:11,color:T.g1,fontWeight:900}}>💶 ~{eurES(eurRacion)} €{racRec>1?(lang==='en'?'/serv':'/ración'):''}</div>}
            <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>P:{rec.proteinas_g}g · {lang==='en'?'C':'H'}:{rec.hidratos_g}g · {lang==='en'?'F':'G'}:{rec.grasas_g}g</div>
            {destacado&&<div data-cr="destacado" style={{fontSize:10.5,fontWeight:900,color:destacado.color,background:alpha(destacado.color,0.14),
              border:`1px solid ${alpha(destacado.color,0.45)}`,borderRadius:20,padding:"1px 8px"}}>{destacado.texto}</div>}
          </div>
          <div style={{marginTop:7,maxWidth:220}}><BarraMacros rec={rec} alto={4} resalta={destacado?.macro||null}/></div>
        </div>
        <div style={{fontSize:18,color:T.t2,flexShrink:0,transform:expanded?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</div>
      </div>

      {/* Detalle expandido */}
      {expanded&&(
        <div style={{marginTop:14,borderTop:"1px solid rgba(255,255,255,0.08)",paddingTop:14}}>
          <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:4}}>{t("ingredients")}</div>
          <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:9,display:"flex",alignItems:"center",gap:5,lineHeight:1.35}}>
            <span style={{fontSize:12,lineHeight:1,flexShrink:0}}>⚖️</span><span>{racionEtiqueta(t,{raciones:rec.raciones,base:true})}</span>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:5,marginBottom:14}}>
            {ing.map((item,i)=>(
              <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8}}>
                <div style={{width:5,height:5,borderRadius:"50%",background:tc,flexShrink:0,marginTop:6}}/>
                <div style={{fontSize:12,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4}}>{ingEn(item)}</div>
              </div>
            ))}
          </div>
          <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>{t("preparation")}</div>
          <div style={{fontSize:12,color:instrucciones===null?T.t3:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:14,whiteSpace:"pre-wrap"}}>{instrucciones===null?(lang==='en'?'Loading…':'Cargando…'):insEn(rec.nombre, instrucciones)}</div>
          {ing.length>0&&(<button onClick={()=>setShowCompra(true)} style={{
            width:"100%",padding:"10px",borderRadius:12,marginBottom:8,
            background:"rgba(255,140,60,0.10)",border:"1.5px solid rgba(255,140,60,0.35)",
            color:T.compra,fontSize:12.5,fontWeight:900,
            cursor:"pointer",fontFamily:"'Nunito',sans-serif",
          }}>{t("buyBtn")}</button>)}
          {/* ── Acciones del RECETARIO COMPLETO (solo si vienen los handlers): ──
              guardar en favoritas (20💎) y descartar (gratis, repositorio
              oculto). En "Mi recetario" estas props no se pasan: ahí la acción
              es eliminar de guardadas (removeFromBook), y una guardada no se
              puede descartar directamente (regla de conflicto). */}
          {(onSave||onDiscard)&&(
            <div style={{display:"flex",gap:8,marginBottom:8}}>
              {onSave&&(
                <button onClick={()=>{ if(!isSaved) onSave(rec); }} style={{
                  flex:1,padding:"10px 6px",borderRadius:12,
                  background:isSaved?alpha(T.g1,0.15):(gems<20?"rgba(255,255,255,0.05)":alpha(T.au1,0.12)),
                  border:isSaved?`1.5px solid ${alpha(T.g1,0.5)}`:(gems<20?"1.5px solid rgba(255,255,255,0.08)":`1.5px solid ${alpha(T.au1,0.35)}`),
                  color:isSaved?T.g1:(gems<20?T.t3:T.au1),fontSize:12,fontWeight:900,
                  cursor:isSaved?"default":(gems<20?"default":"pointer"),fontFamily:"'Nunito',sans-serif",
                }}>{isSaved?(lang==='en'?'✅ Saved':'✅ Guardada'):(lang==='en'?'📖 Save · 20 💎':'📖 Guardar · 20 💎')}</button>
              )}
              {onDiscard&&(
                <button onClick={()=>onDiscard(rec)} style={{
                  flex:1,padding:"10px 6px",borderRadius:12,
                  background:isDiscarded?"rgba(255,90,90,0.18)":"rgba(255,90,90,0.08)",
                  border:isDiscarded?"1.5px solid rgba(255,90,90,0.55)":"1.5px solid rgba(255,90,90,0.25)",
                  color:"#FF6B6B",fontSize:12,fontWeight:900,
                  cursor:"pointer",fontFamily:"'Nunito',sans-serif",
                }}>{isDiscarded?(lang==='en'?'🚫 Discarded · undo':'🚫 Descartada · deshacer'):(lang==='en'?'🗑️ Dislike':'🗑️ No me gusta')}</button>
              )}
            </div>
          )}
          {removeFromBook && (<button onClick={()=>removeFromBook(rec.recipe_id)} style={{
            width:"100%",padding:"9px",borderRadius:12,
            background:alpha(T.red,0.07),border:`1.5px solid ${alpha(T.red,0.2)}`,
            color:"rgba(255,120,120,0.8)",fontSize:12,fontWeight:800,
            cursor:"pointer",fontFamily:"'Nunito',sans-serif",
          }}>🗑️ {t("recipeDeleteFromBook")}</button>)}
        </div>
      )}
      {showCompra&&<MiniListaCompra nombre={rec.nombre} ingredientes={rec.ingredientes}
        idReceta={rec.id_receta||rec.recipe_id} t={t} lang={lang} onClose={()=>setShowCompra(false)}
        etiquetaRacion={racionEtiqueta(t,{raciones:rec.raciones,base:true})}/>}
    </Card>
  );
}

export function GBHApp(){
  // Inicialización síncrona: si hay sesión guardada → "loading" (nunca "auth" en frío)
  const [screen,  setScreen]  = useState(()=>{
    try{
      // ?alta=1 (botón «Crear mi cuenta» de /gimnasios): sin sesión, directo al alta con Bo
      const frio = !ES_NATIVO && new URLSearchParams(window.location.search).get("alta")==="1" ? "altaBo" : "landing";
      const em = getLastEmail();
      if(!em) return frio;
      const lid = lsGet(`gbh:em:${em}`,null);
      if(!lid) return frio;
      const lp = lsGet(`gbh:p:${lid}`,null);
      return lp?.id ? "loading" : frio;
    }catch{ return "landing"; }
  });
  const [tab,     setTab]     = useState("home");
  // 6-oct-2026 (PEND-2026-353): la barra tiene 5 pestañas. Peso, Objetivo y Ranking son vistas de «progreso»;
  // Consulta vive en «tu». irA() traduce los destinos de siempre (banner de pesaje, tutorial, botones).
  const [progVista,setProgVista]=useState("peso");
  const [suplAbierta,setSuplAbierta]=useState(false);   // 💊 Suplementación, encima de Plan
  const irA=(d)=>{
    if(d==="peso"||d==="weight"){ setProgVista("peso"); setTab("progreso"); }
    else if(d==="objetivo"){ setProgVista("objetivo"); setTab("progreso"); }
    else if(d==="ranking"){ setProgVista("ranking"); setTab("progreso"); }
    else if(d==="consulta"){ setTab("tu"); }
    else if(d==="supl"){ setTab("plan"); setSuplAbierta(true); }
    else setTab(d);
  };
  const [lang,    setLang]    = useState(()=>lsGet("gbh:lang","es"));
  const [, setInglesListo] = useState(0);
  useEffect(()=>{ document.documentElement.lang=lang==="en"?"en":"es"; },[lang]);   // lectores de pantalla y traductor del navegador
  idiomaRecetas(lang, sbPinRpc);   // antes de pintar nada: menú, recetas y compra en el idioma elegido (src/recetasEn.js)
  useEffect(()=>alLlegarIngles(()=>setInglesListo(x=>x+1)),[]);
  useEffect(()=>{ if(lang==="en"&&!TRANS.en) cargarIngles().then(ok=>{ if(ok) setInglesListo(x=>x+1); }); },[lang]);
  const [muted,   setMuted]   = useState(()=>lsGet("gbh:mute",false));
  const sfx = (name,...args) => { if(!muted){ SFX[name]?.(...args); if(HAPTIC_DE_SFX[name]) haptic(HAPTIC_DE_SFX[name]); } };
  // En iOS, la app ve el perfil por vistaTienda (el Estándar como gratis). setProfile sigue escribiendo
  // el estado de verdad; ningún camino escribe `plan` en la base salvo las degradaciones, que piden
  // plan === "standard" y por eso en iOS no corren (las hace la web o el panel del operador).
  const [profileReal, setProfile] = useState(null);
  const profile = useMemo(() => vistaTienda(profileReal), [profileReal]);
  const [tLog,    setTLog]    = useState({diet:false,steps:false,hydration:false,sleep:false});
  const [steps,   setSteps]   = useState(0);
  // ── Clave del día VIVA (24-ago-2026) ─────────────────────────────────
  // Todo lo que dependía de "hoy" se calculaba UNA sola vez, al montar la app,
  // y no se volvía a derivar nunca. Como la app solo se recarga cuando cambia
  // la versión del service worker, una PWA que pasa la noche en memoria (el
  // caso normal en iPhone) amanecía con el estado de AYER: `tLog`, `mealsHoy`,
  // los pasos y los flags de quiz/ruleta. El paciente veía sus comidas ya
  // marcadas sin haber tocado nada y —lo grave— el primer saveLog del día
  // nuevo (basta con que el móvil sume pasos) estampaba el `diet_followed` de
  // ayer sobre la fila de HOY: racha, XP y adherencia falseadas.
  // `hoyKey` cambia al cruzar la medianoche y es la dependencia de todo lo
  // diario. NO INVENTAR OTRA FUENTE DE "HOY" EN ESTADO: o se deriva en cada
  // render, o cuelga de esta clave.
  const [hoyKey,  setHoyKey]  = useState(()=>toKey());
  // Espejo de `hoyKey` legible desde callbacks memoizados (saveLog) sin tener
  // que recrearlos, y hueco donde el vigia deja su propia funcion de relevo
  // para que saveLog pueda forzarla. Mismo patron que espejoLogsRef mas abajo.
  const hoyKeyRef    = useRef(hoyKey); hoyKeyRef.current = hoyKey;
  const cambioDiaRef = useRef(null);
  const [weights, setWeights] = useState([]);
  const [badges,  setBadges]  = useState([]);
  const [logs,    setLogs]    = useState([]);
  const [allP,    setAllP]    = useState([]);
  const [logsAdmin, setLogsAdmin] = useState({});  // {profileId:{hoyMeals, nota, notaFecha}} para el panel
  // ── Desglose de la dieta por tomas: mapa {Toma:{dia:true}} del plan vigente ──
  // Se usa en Inicio para pintar los mini-botones por comida. null → sin plan
  // publicado (o cuenta free) → se mantiene el botón clásico de dieta.
  const [planTomas, setPlanTomas] = useState(null);
  const [wInput,  setWInput]  = useState("");
  const [weightMode, setWeightMode] = useState("default");
  // Pestaña Medidas: "peso" = la báscula de siempre · "cuerpo" = perímetros y pliegues
  const [medidasVista, setMedidasVista] = useState("peso");
  const [userPhoto,  setUserPhoto]  = useState(()=>lsGet("gbh:userPhoto",null));
  const [showPhotoPicker,  setShowPhotoPicker]  = useState(false);
  const [ranking, setRanking] = useState([]);
  const [rankLoading, setRankLoading] = useState(false);
  const [rankTab,      setRankTab]      = useState(0);
  const [rankAmbito,   setRankAmbito]   = useState("global");   // "global" | "gym"
  const [rankGymRaw,   setRankGym]      = useState(null);       // {id, r}: r=null → no se pudo cargar
  const [showQuiz,     setShowQuiz]     = useState(false);
  const [quizDone,     setQuizDone]     = useState(()=>{
    try{
      const em=getLastEmail(); if(!em) return false;
      const id=lsGet(`gbh:em:${em}`,null); if(!id) return false;
      return lsGet(`gbh:quiz:${id}:${toKey()}`,false);
    }catch{return false;}
  });
  const [quizBannerDismissed, setQuizBannerDismissed] = useState(()=>{
    try{
      const em=getLastEmail(); if(!em) return false;
      const id=lsGet(`gbh:em:${em}`,null); if(!id) return false;
      return lsGet(`gbh:quizBanner:${id}:${toKey()}`,false);
    }catch{return false;}
  });
  const [showChest,    setShowChest]    = useState(false);
  const [showWeekChest, setShowWeekChest] = useState(false);
  const [showRuleta,    setShowRuleta]    = useState(false);
  const [showChallenges,   setShowChallenges]   = useState(false);
  const [claimedChallenges, setClaimedChallenges] = useState(()=>{
    const {w,y}=getISOWeek(); return lsGet(`gbh:challenges:${y}:${w}`,[]);
  });
  const [ruletaDone,    setRuletaDone]    = useState(()=>{
    try{
      const em=getLastEmail(); if(!em) return false;
      const id=lsGet(`gbh:em:${em}`,null); if(!id) return false;
      return lsGet(`gbh:ruleta:${id}:${toKey()}`,false);
    }catch{return false;}
  });
  const [ruletaAutoShown,setRuletaAutoShown]=useState(()=>{
    try{
      const em=getLastEmail(); if(!em) return false;
      const id=lsGet(`gbh:em:${em}`,null); if(!id) return false;
      return lsGet(`gbh:ruletaSeen:${id}:${toKey()}`,false);
    }catch{return false;}
  });
  const [chestOpened,  setChestOpened]  = useState(()=>{
    // El cofre se abre una vez por cada múltiplo de 7 — guardamos el último streak abierto
    return lsGet("gbh:chestLastOpened",0);
  }); // 0=racha 1=xp 2=peso
  const [weightBannerDismissed, setWeightBannerDismissed] = useState(false);
  const [pwaPrompt,    setPwaPrompt]    = useState(null);
  const [pwaDismissed, setPwaDismissed] = useState(()=>{
    // Pausa de 14 días en vez de descarte permanente: quien cierra el banner en su
    // primera semana es justo quien instala en la tercera. (true legado = caducado)
    const v = lsGet("gbh:pwaDismissed", false);
    if(typeof v === "number") return (Date.now() - v) < 14*24*60*60*1000;
    return false;
  });
  const [pwaInstalled, setPwaInstalled] = useState(()=>{try{return ES_NATIVO || window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;}catch{return ES_NATIVO;}});  // en el contenedor nativo la app YA está instalada: fuera banner y modal
  // Flag: viene de Instagram via redirect → mostrar modal PWA prominente al cargar
  const [showInstallModal, setShowInstallModal] = useState(()=>{
    try{
      const params = new URLSearchParams(window.location.search);
      if(params.get("install")==="1"){
        // Limpiar el parámetro de la URL sin recargar
        const clean = window.location.pathname + window.location.hash;
        window.history.replaceState(window.history.state,"",clean);
        // Solo si no está ya instalada
        if(ES_NATIVO || window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true) return false;
        return true;
      }
    }catch{}
    return false;
  });
  const [showOfflineBanner,  setShowOfflineBanner]  = useState(false);
  const [showSyncBanner,     setShowSyncBanner]     = useState(false);
  const offlineTimerRef = useRef(null);
  const syncTimerRef    = useRef(null); // "default" | "input" | "chart"
  const [toast,   setToast]   = useState(null);
  const [confetti,setConfetti]= useState(false);
  const [loading, setLoading] = useState(false);
  const [taps,    setTaps]    = useState(0);
  // ── Acceso al panel de administración: 5 toques + PIN ─────────────────────
  const [pinGate, setPinGate] = useState(false);   // pantalla del PIN abierta
  const [pinVal,  setPinVal]  = useState("");      // dígitos introducidos
  const [pinErr,  setPinErr]  = useState(false);   // último intento fallido
  const [filtroAdmin, setFiltroAdmin] = useState('todos');   // todos|premium|normal
  const [planAdmin, setPlanAdmin] = useState({});  // {profile_id: plan} para las insignias 💎/⭐
  const [actAdmin,  setActAdmin]  = useState({});  // {profile_id: fila de patient_activity} — actividad real
  // ── Programaciones premium desde el móvil (cola admin_jobs en Supabase):
  //    la app crea el trabajo y muestra los avisos; el runner del ordenador
  //    (gbh_runner_programaciones.py, junto a los Excel de G:) lo ejecuta con
  //    gbh_automatizacion y aplica al Excel de pautas SOLO lo confirmado. ──
  const [vistaAdmin, setVistaAdmin] = useState('home');      // home|pacientes|programaciones
  const [progSel,    setProgSel]    = useState({});          // {profile_id:true}
  const [progFase,   setProgFase]   = useState('seleccion'); // seleccion|generando|avisos|aplicando|hecho|error
  const [progJobId,  setProgJobId]  = useState(null);
  const [progJob,    setProgJob]    = useState(null);        // fila viva del trabajo
  const [progDec,    setProgDec]    = useState({});          // {hoja: aplicar? }
  const [progT0,     setProgT0]     = useState(0);           // aviso de runner dormido
  const [aName,    setAName]    = useState("");
  const [aEmail,   setAEmail]   = useState("");
  const emailChkTimer = useRef(null);   // debounce de comprobación en vivo
  const emailChkSeq   = useRef(0);      // descarta respuestas obsoletas
  const emailChkLast  = useRef("");     // último email comprobado (no vaciar el PIN sin motivo)
  const [aPin,     setAPin]     = useState("");     // PIN tecleado en el login
  const [aPinNeed, setAPinNeed] = useState(false);  // la cuenta tiene PIN
  // Cierre del RLS (13-sep-2026): con la sesión obligatoria TODA cuenta existente entra
  // por PIN, porque sin gbh_login_pin no hay sesión y la base no devuelve el perfil.
  // Una cuenta sin PIN NO lo crea aquí (bastaría saber su correo para quedarse con
  // ella): lo pide con «¿Has olvidado tu PIN?», que lo manda al correo registrado.
  const aPinPide = SESION_OBLIGATORIA || aPinNeed;
  // 2-oct-2026 (MAESTRO-2026-754, orden de Alejandro: «es un fallo importante que pida PIN
  // sin haberlo metido»): una cuenta SIN PIN no ve una caja de PIN que no puede rellenar,
  // sino una tarjeta con un botón para pedirlo al correo (el mismo camino del reloj).
  // «Ya me ha llegado el PIN» enseña la caja.
  const [pinYaLlego, setPinYaLlego] = useState(false);
  const aSinPin = SESION_OBLIGATORIA && !aPinNeed && !pinYaLlego;
  const [pinPrompt,setPinPrompt]= useState(false);  // modal "crea tu PIN"
  const [pinV1,setPinV1]=useState(""); const [pinV2,setPinV2]=useState("");
  const [pinBusy,setPinBusy]=useState(false); const [pinSetErr,setPinSetErr]=useState("");
  const [pinNetFail,setPinNetFail]=useState(false); // Fase 2a: la RPC del PIN falló (red/servidor) → se deja seguir sin PIN por ahora
  const [altaEmailInicial,setAltaEmailInicial]=useState("");  // email precargado en el alta con Bo
  const [aWeight,  setAWeight]  = useState("");
  const [aGoal,    setAGoal]    = useState("");
  const [aRef,     setARef]     = useState("");   // código de invitación (opcional)
  const [aHeight,  setAHeight]  = useState(170);
  const [aSex,     setASex]     = useState("M");
  const [aPrivacy, setAPrivacy] = useState(false);
  const [authMode,setAuthMode]= useState("new"); // "new" | "returning" | "migrate" | "checking"
  const [authErr, setAuthErr] = useState("");
  const [authDbg, setAuthDbg] = useState([]); // debug visible en pantalla
  const [aPassword,   setAPassword]   = useState("");
  const [aPasswordC,  setAPasswordC]  = useState(""); // confirm (solo registro nuevo)
  const [showPass,    setShowPass]    = useState(false);
  const [forgotSent,  setForgotSent]  = useState(false);
  const [dailyRecipe,setDailyRecipe] = useState(null);
  const [savedRecipes,setSavedRecipes] = useState([]);
  // ── Recetas DESCARTADAS (repositorio oculto): estado ÚNICO a nivel de app ──
  // Fuente de verdad compartida entre el recetario completo (tarjetas con
  // 🗑️) y el plan semanal (PlanTab la recibe por props, como savedRecipes).
  // Así descartar en un sitio se refleja al instante en el otro.
  const [descartadas,setDescartadas] = useState([]);
  const [recipeView, setRecipeView]  = useState("menu"); // "menu" | "daily" | "book" | "completo"
  const [completoCat,     setCompletoCat]     = useState(null);   // categoría elegida en recetario completo
  const [completoRecipes, setCompletoRecipes] = useState([]);
  const [completoLoading, setCompletoLoading] = useState(false);
  const completoCacheRef = React.useRef({});
  const [recCounts, setRecCounts] = useState(null);   // {total, byId:{catId:n}} — nº de recetas por categoría
  const recCountsRef = React.useRef(false);
  // ── Buscador por ingrediente (recetario completo) ──
  const [busqTexto,   setBusqTexto]   = useState("");   // texto escrito en el buscador
  const [busqResults, setBusqResults] = useState(null); // null = sin búsqueda activa
  const [busqLoading, setBusqLoading] = useState(false);
  const todasRecetasRef = React.useRef(null);           // caché en memoria de todo el recetario
  const todasRecetasPromiseRef = React.useRef(null);    // descarga en curso: evita fetch duplicados en paralelo
  const busqSeqRef      = React.useRef(0);              // token de búsqueda: descarta resultados obsoletos
  const busqTimerRef    = React.useRef(null);           // debounce del tecleo
  const [recipeLoading,setRecipeLoading] = useState(false);
  const refreshingRef = useRef(false); // bloqueo síncrono para evitar doble tap
  const [recipeRefreshes,setRecipeRefreshes] = useState(()=>lsGet(`gbh:recipe:refreshes:${toKey()}`,0));
  const [streakAnim,  setStreakAnim]   = useState(false);
  const [pausaOpen,   setPausaOpen]    = useState(false);   // plegable «¿Necesitas un descanso?»
  const [streakAnimN, setStreakAnimN]  = useState(null);    // nº que muestra la celebración
  const chipTapsRef=useRef({n:0,t:null});                   // triple toque del chip 🔥
  const [missionsAnim,setMissionsAnim] = useState(false);
  const [floatItems,  setFloatItems]   = useState([]);
  const [levelUpAnim, setLevelUpAnim]  = useState(false);
  const [levelUpNum,  setLevelUpNum]   = useState(1);
  const [levelUpRew,  setLevelUpRew]   = useState(null);
  const [rewardsOpen, setRewardsOpen]  = useState(false);
  const prevLvRef = useRef(null);
  const tapRef=useRef(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingSync, setPendingSync] = useState(()=>lsGet(getQueueKey(),[]).length);

  // ── Notificaciones push: RETIRADAS (decisión del operador, 6-ago-2026) ──────
  // Se probaron con OneSignal, dieron problemas y se quitaron. Aquí vivía la
  // inicialización del SDK (web y nativo) y en sw.js el importScripts de su
  // worker: ambos eliminados para que ninguna auditoría futura los dé por vivos.
  // Lo que SÍ funciona son los avisos internos (avisoRegistro 20:00,
  // avisoNuevoPlan, avisoSupl, avisoTrial, avisoRacha, avisoVictoria), que solo
  // alcanzan a quien ya ha abierto la app. Para traer de vuelta a quien no
  // entra, el canal es el informe semanal por correo (lunes) y, en premium, el
  // WhatsApp directo. NO reintroducir push sin decisión expresa.

  // ── Semana de prueba: degradar a 'free' cuando caduca ──────────────────────
  // Solo afecta a cuentas con trial_ends_at (las de pago lo tienen a NULL).
  const trialDowngradeRef = useRef(false);
  useEffect(()=>{
    if(!profile?.id) return;
    // Si hay plan_until, es cliente de pago: el trial huérfano NO puede degradarla
    if(profile.plan!=="standard" || !profile.trial_ends_at || profile.plan_until) return;
    const fin = Date.parse(profile.trial_ends_at);
    if(isNaN(fin) || fin > Date.now()) return;
    if(trialDowngradeRef.current) return;
    trialDowngradeRef.current = true;
    // Verificación contra el servidor: NUNCA degradar por datos cacheados obsoletos
    (async()=>{ try{
      const rows = await sbReq("GET",`profiles?id=eq.${profile.id}&select=plan,trial_ends_at,plan_until&limit=1`);
      const srv = rows && rows[0];
      if(!srv) return;
      if(srv.plan!=="standard" || !srv.trial_ends_at || srv.plan_until){
        // El servidor manda (p.ej. ya es de pago): sincronizar campos frescos y no tocar nada
        setProfile(p=>{ if(!p) return p; const u={...p, plan:srv.plan, trial_ends_at:srv.trial_ends_at||null, plan_until:srv.plan_until||null}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
        return;
      }
      const finSrv = Date.parse(srv.trial_ends_at);
      if(isNaN(finSrv) || finSrv > Date.now()) return;
      const u = {...profile, plan:"free"};
      setProfile(u); lsSet(`gbh:p:${u.id}`, u);
      sbReq("PATCH", `profiles?id=eq.${profile.id}`, { plan:"free" });
      showT&&showT({icon:"🌱",
        title: lang==="en" ? "Your free trial has ended" : "Tu prueba gratis ha terminado",
        sub:   lang==="en" ? "Subscribe to keep your weekly plan 💚" : `Suscríbete${ES_NATIVO?"":` (${precioEstandar(profile).es}/mes)`} para seguir con tu programación 💚`});
    }catch{} })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, profile?.plan, profile?.trial_ends_at]);

  // ── Gimnasios: invitación del dueño, enlace de socios y panel ──────────────
  // Un solo sitio para los tres casos (alta nueva, cuenta que entra, sesión ya abierta).
  // El servidor decide si vale; aquí solo se copia lo que responde. Sin red, el código sigue guardado (48 h).
  const [panelGym,setPanelGym]=useState(null);   // null = no es dueño de un gimnasio (o aún no se sabe)
  // null = sin red o servidor caído: se reintenta a los 5 y a los 20 s antes de darlo por fallido.
  const rpcGym=async(fn,body,sigue)=>{
    for(const espera of [0,5000,20000]){
      if(espera) await new Promise(ok=>setTimeout(ok,espera));
      if(!sigue()) return null;
      const r=await sbPinRpc(fn,body);
      if(r) return r;
    }
    return null;
  };
  const cargarPanelGym=async(id)=>{
    const r=await sbPinRpc("gbh_gimnasio_panel",{p_profile:id});
    if(!r) return;                                // sin red: se queda lo guardado
    lsSet(`gbh:gym:${id}`,r.ok?r:null);
    setPanelGym(r.ok?{...r,id}:null);
  };
  useEffect(()=>{
    if(!profile?.id){ setPanelGym(null); return; }
    const id=profile.id;
    const previo=lsGet(`gbh:gym:${id}`,null);
    setPanelGym(previo?.ok?{...previo,id}:null);
    let vivo=true;
    const tm=setTimeout(async()=>{
      const socio=leerPendiente(lsGet("gbh:socio",null),Date.now(),"SOC");
      if(socio){
        const r=await rpcGym("gbh_gimnasio_socio_unir",{p_profile:id,p_codigo:socio.codigo},()=>vivo);
        if(canjeCerrado(r)) lsSet("gbh:socio",null);
        if(vivo&&r?.ok) showT&&showT({icon:"🏋\uFE0F", title:r.gimnasio||(lang==="en"?"Your gym":"Tu gimnasio"),
          sub: lang==="en"?"You\u2019re signed up through your gym.":"Te has dado de alta con tu gimnasio."});
      }
      const guardado=lsGet("gbh:gimnasio",null), g=ES_NATIVO?null:leerPendiente(guardado);
      if(g&&g.avisado!==id){
        const r=await rpcGym("gbh_gimnasio_canjear",{p_profile:id,p_codigo:g.codigo},()=>vivo);
        if(canjeCerrado(r)) lsSet("gbh:gimnasio",null);
        else if(r) lsSet("gbh:gimnasio",{...guardado,av:id});
        if(!vivo) return;
        if(r?.ok) setProfile(p=>{ if(!p||p.id!==id) return p; const u={...p,plan:r.plan,trial_ends_at:r.trial_ends_at,plan_until:r.plan_until}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
        if(vivo) showT&&showT(r?.ok
          ? {icon:"🏋\uFE0F", title: lang==="en"?`Welcome, ${r.gimnasio}`:`Te damos la bienvenida, ${r.gimnasio}`,
             sub: textoBienvenida(r,lang==="en")}
          : {icon:"🎟\uFE0F", title: lang==="en"?"Invitation not applied":"Invitación sin aplicar", sub:textoMotivo(r,lang==="en")});
      }
      if(vivo) cargarPanelGym(id);
    },2500);
    return ()=>{ vivo=false; clearTimeout(tm); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);
  // El panel también sale en las apps de tienda: solo informa. La invitación del dueño se canjea en la web.
  const esDuenoGym=!!(panelGym&&panelGym.id===profile?.id);
  useEffect(()=>{
    if(tab!=="afiliados") return;
    if(esDuenoGym) cargarPanelGym(profile.id); else setTab("home");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tab,esDuenoGym]);

  // ── Referidos: completar referral_code en perfiles cacheados ───────────────
  // Los perfiles guardados antes de la migración no traen la columna; se pide
  // una vez y se funde en el perfil local para que aparezca la tarjeta de
  // "Invita a un amigo" sin re-login.
  useEffect(()=>{
    if(!profile?.id || profile.referral_code) return;
    sbReq("GET",`profiles?id=eq.${profile.id}&select=referral_code&limit=1`)
      .then(rows=>{
        const c=rows?.[0]?.referral_code;
        if(c) setProfile(p=>{ const u={...p,referral_code:c}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
      })
      .catch(()=>{});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, profile?.referral_code]);

  // ── Countdown de trial + aviso proactivo (últimos 2 días) ──────────────────
  // El chip del PlanTab ya informa, pero el aviso de pérdida llegaba tarde
  // (toast al caducar). Esto añade: banner permanente en Inicio durante el
  // trial y un pop-up (1/día) cuando quedan ≤2 días, con lo que el paciente
  // pierde al pasar a free. CTA directo al checkout de Stripe.
  const trialFin = (profile?.plan==="standard" && profile?.trial_ends_at) ? Date.parse(profile.trial_ends_at) : null;
  const trialDiasRest = (trialFin && !isNaN(trialFin) && trialFin>Date.now())
    ? Math.max(1, Math.ceil((trialFin-Date.now())/86400000)) : null;
  const [avisoTrial,setAvisoTrial]=useState(null);   // {dias} | null
  useEffect(()=>{
    if(!profile?.id || !trialDiasRest || trialDiasRest>2) return;
    const k=`gbh:trialaviso:${profile.id}:${toKey()}`;
    if(lsGet(k,false)) return;
    const t=setTimeout(()=>{
      try{
        if(avisoNuevoPlan||avisoRegistro) return;     // reintenta en la próxima apertura
        lsSet(k,true);                                // máx. 1 aviso/día
        setAvisoTrial({dias:trialDiasRest});
      }catch{}
    },1500);
    return ()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, trialDiasRest]);

  // ── Red de reparación de la prueba (§2.1 del tutorial interactivo) ─────────
  // Si un alta salió sin trial (la cascada tuvo que degradar al núcleo de
  // emergencia), al entrar se le activa: perfil free/sin plan, sin
  // trial_ends_at NI plan_until (nunca pagó) y cuenta con menos de 30 días
  // (created_at del servidor o, en su defecto, la fecha de alta local).
  useEffect(()=>{ (async()=>{
    try{
      if(!profile?.id) return;
      if(ES_IOS_NATIVO) return;                // iOS no da semana de prueba (Apple 3.1.1, 7-nov-2026)
      if(profile.trial_ends_at || profile.plan_until) return;
      if(profile.plan && profile.plan!=='free') return;
      const kRep=`gbh:trialrep:${profile.id}`;
      if(lsGet(kRep,false)) return;
      let nacimiento=lsGet(`gbh:alta:fecha:${profile.id}`,null);
      if(!nacimiento){
        const r=await sbReq("GET",`profiles?id=eq.${profile.id}&select=created_at&limit=1`).catch(()=>null);
        const ca=(Array.isArray(r)&&r[0]?.created_at)?Date.parse(r[0].created_at):NaN;
        if(!isNaN(ca)) nacimiento=ca;
      }
      if(!nacimiento || (Date.now()-nacimiento)>30*86400000){ lsSet(kRep,true); return; }
      const fin=new Date(Date.now()+7*86400000).toISOString();
      const rr=await sbDirect("PATCH",`profiles?id=eq.${profile.id}`,{plan:'standard',trial_ends_at:fin});
      if(rr?.status===0) return;               // sin red: se reintenta al próximo arranque
      lsSet(kRep,true);                        // con respuesta (ok o 4xx): no insistir en bucle
      if(rr?.ok){
        setProfile(p=>{ if(!p) return p; const u={...p,plan:'standard',trial_ends_at:fin}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
        sbDirect("POST","rpc/log_referral_event",{p_profile:profile.id,p_tipo:'trial_reparado',
          p_detalle:'red de reparación del alta (tutorial §2.1)'}).catch(()=>{});
      }
    }catch{}
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, profile?.plan, profile?.trial_ends_at, profile?.plan_until]);

  // ── Red de seguridad plan_until: suscripción de pago caducada ──────────────
  // La baja real la hace el webhook (customer.subscription.deleted). Esto solo
  // cubre el caso de que un webhook se pierda: si el periodo pagado lleva >5
  // días vencido (margen para los reintentos de cobro de Stripe), degradar.
  const planUntilDowngradeRef = useRef(false);
  useEffect(()=>{
    if(!profile?.id) return;
    if(profile.plan!=="standard" || profile.trial_ends_at || !profile.plan_until) return;
    const fin = Date.parse(profile.plan_until);
    if(isNaN(fin) || fin + 5*24*60*60*1000 > Date.now()) return;
    if(planUntilDowngradeRef.current) return;
    planUntilDowngradeRef.current = true;
    // Verificación contra el servidor: el webhook puede haber renovado plan_until aunque
    // este dispositivo tenga cacheada una fecha vieja (era la causa del bucle de degradación)
    (async()=>{ try{
      const rows = await sbReq("GET",`profiles?id=eq.${profile.id}&select=plan,trial_ends_at,plan_until&limit=1`);
      const srv = rows && rows[0];
      if(!srv) return;
      const finSrv = srv.plan_until ? Date.parse(srv.plan_until) : NaN;
      const srvVencido = srv.plan==="standard" && !srv.trial_ends_at && srv.plan_until
        && !isNaN(finSrv) && (finSrv + 5*24*60*60*1000) <= Date.now();
      if(!srvVencido){
        // El servidor está al día: sincronizar los campos frescos y no tocar nada
        setProfile(p=>{ if(!p) return p; const u={...p, plan:srv.plan, trial_ends_at:srv.trial_ends_at||null, plan_until:srv.plan_until||null}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
        return;
      }
      if(lsGet(`gbh:gym:${profile.id}`,null)?.ok){
        // Dueño de un gimnasio: su suscripción acabó, pero la base lo deja en Estándar gratis. Se copia lo que quede.
        await sbReq("PATCH", `profiles?id=eq.${profile.id}`, { plan:"free" });
        const q = (await sbReq("GET",`profiles?id=eq.${profile.id}&select=plan,trial_ends_at,plan_until&limit=1`))?.[0];
        if(q) setProfile(p=>{ if(!p) return p; const u={...p,...q}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
        return;
      }
      const u = {...profile, plan:"free", plan_until:srv.plan_until};
      setProfile(u); lsSet(`gbh:p:${u.id}`, u);
      sbReq("PATCH", `profiles?id=eq.${profile.id}`, { plan:"free" });
      showT&&showT({icon:"💳",
        title: lang==="en" ? "Your subscription has expired" : "Tu suscripción ha caducado",
        sub:   lang==="en" ? `Renew${ES_NATIVO?"":` (${precioEstandar(profile).en}/mo)`} to keep your weekly plan 💚` : `Renueva${ES_NATIVO?"":` (${precioEstandar(profile).es}/mes)`} para seguir con tu programación 💚`});
    }catch{} })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, profile?.plan, profile?.plan_until]);

  // ── Mantener viva la sesión (el token caduca a la hora) ────────────────────
  useEffect(()=>{
    const comprobar = () => {
      const s = getStoredSession();
      if(s && !sesionValida(s)) refreshSession();
    };
    comprobar(); // al montar
    const onVis = () => { if(!document.hidden) comprobar(); };
    document.addEventListener("visibilitychange", onVis);
    const intervalo = setInterval(comprobar, 20*60*1000);
    return ()=>{ document.removeEventListener("visibilitychange", onVis); clearInterval(intervalo); };
  },[]);

  // ── Service Worker — caché offline + auto-actualización (sin bucles) ───────
  useEffect(()=>{
    if(!("serviceWorker" in navigator)) return;
    // Marca de versión ya cargada en ESTA pestaña (clave: persiste tras el reload)
    const VKEY="gbh:swActiveVersion";
    navigator.serviceWorker.register("/sw.js")
      .then(reg=>{
        // Comprobar actualización al recuperar foco (no al cargar, para no recargar nada más entrar)
        document.addEventListener("visibilitychange",()=>{
          if(!document.hidden) reg.update().catch(()=>{});
        });
        // Cuando hay un SW nuevo instalado y esperando, activarlo
        reg.addEventListener("updatefound",()=>{
          const nw=reg.installing;
          if(!nw) return;
          nw.addEventListener("statechange",()=>{
            if(nw.state==="installed" && navigator.serviceWorker.controller){
              nw.postMessage&&nw.postMessage({type:"SKIP_WAITING"});
            }
          });
        });
      })
      .catch(err=>console.warn("[SW] registro fallido:",err));

    // ÚNICA vía de recarga: cuando el SW anuncia su versión activa.
    // Solo recarga si la versión cambió respecto a la que ya teníamos cargada.
    navigator.serviceWorker.addEventListener("message",(e)=>{
      if(!e.data||e.data.type!=="SW_UPDATED") return;
      const nueva=e.data.version;
      const previa=sessionStorage.getItem(VKEY);
      if(!previa){
        // Primera vez en esta sesión: guardar versión sin recargar
        sessionStorage.setItem(VKEY,nueva);
        return;
      }
      if(previa!==nueva){
        // Versión realmente distinta → recargar UNA vez y guardar la nueva
        sessionStorage.setItem(VKEY,nueva);
        window.location.reload();
      }
    });
  },[]);

  // ── Aviso de nueva programación (premium) ──────────────────────────────────
  // Cuando el nutricionista publica/regenera el plan (upsert en weekly_plans con
  // fecha_gen nueva), el paciente ve un pop-up la primera vez que abre la app.
  // Identidad del plan: semana|fecha_gen. La primera vez que se conoce un plan
  // se guarda en silencio (evita avisar a toda la base en el despliegue inicial).
  const [avisoNuevoPlan,setAvisoNuevoPlan]=useState(null);   // {semana} | null
  // ── Avisos fuera de la app · fase 1, locales (28-sep-2026) ─────────────────
  // 07. App GBH/BRIEF_notificaciones.md. Solo en la app de tienda y con el
  // interruptor del operador encendido (profiles.avisos_activos, que la app solo
  // lee). Lo que elige el paciente vive en profiles.avisos: {prefs, horario,
  // permiso}. Cuando un aviso ya sale fuera, su pop-up de dentro no sale
  // (avisosCubreRegistro / avisosCubreTomas). Se declaran aquí, antes de los
  // efectos que los leen en sus dependencias (TDZ).
  const avisosOn = ES_NATIVO && profile?.avisos_activos===true;
  const [avisosPermiso,setAvisosPermiso]=useState('desconocido');
  const [avisosTick,setAvisosTick]=useState(0);          // sube al volver a primer plano: reprogramar
  const [showAvisos,setShowAvisos]=useState(false);
  const [avisosPospuestoTs,setAvisosPospuestoTs]=useState(()=>profile?.id?lsGet(`gbh:avisosPospuesto:${profile.id}`,0):0);
  const [planNombres,setPlanNombres]=useState(()=>profile?.id?lsGet(`gbh:plannombres:${profile.id}`,null):null);
  const [planFechaGen,setPlanFechaGen]=useState(null);     // fecha_gen del plan más reciente: el candado semanal del estándar
  const avisosCfg = profile?.avisos || null;
  const avisosPrefs = {...AVISOS_PREFS, ...(avisosCfg?.prefs||{})};
  const avisosListos = avisosOn && avisosPermiso==='granted';
  const avisosCubreRegistro = avisosListos && !!(avisosPrefs.registro || avisosPrefs.comidas);
  const avisosCubreTomas = avisosListos && !!avisosPrefs.tomas;
  useEffect(()=>{   // el perfil llega después del primer render: releer lo guardado en el móvil
    if(!profile?.id) return;
    setAvisosPospuestoTs(lsGet(`gbh:avisosPospuesto:${profile.id}`,0));
    setPlanNombres(prev=>prev||lsGet(`gbh:plannombres:${profile.id}`,null));
    setPlanFechaGen(prev=>prev||lsGet(`gbh:planfechagen:${profile.id}`,null));
  },[profile?.id]);
  // ── Medicación/suplementación del plan vigente (para el recordatorio) ──────
  const [suplPlan,setSuplPlan]=useState(()=>profile?.id?lsGet(`gbh:suplplan:${profile.id}`,null):null);
  // ── Seguimiento (TDEE) del plan vigente → tarjeta premium en Peso ──────────
  const [segPlan,setSegPlan]=useState(()=>profile?.id?lsGet(`gbh:segplan:${profile.id}`,null):null);
  const guardarSeguimiento=(pj)=>{
    try{
      if(!profile?.id) return;
      const s=pj?.seguimiento??null;
      const seg=(s&&typeof s==='object'&&s.tdee)?s:null;
      setSegPlan(seg);
      lsSet(`gbh:segplan:${profile.id}`,seg);
    }catch{}
  };
  const guardarSuplPlan=(pj)=>{
    try{
      if(!profile?.id) return;
      const sup=normSupl(pj);
      if(!sup && profile.plan==='standard'){
        // Standard: los recordatorios los define el propio paciente en su
        // configuración de plan (patient_config.suplementacion, máx. 3).
        // Se leen aquí para alimentar el pop-up de aviso por hora.
        sbReq('GET',`patient_config?profile_id=eq.${profile.id}&select=suplementacion&limit=1`)
          .then(rows=>{
            const row=Array.isArray(rows)?rows[0]:null;
            const arr=row&&Array.isArray(row.suplementacion)?row.suplementacion.slice(0,3):null;
            const own=normSupl({suplementacion:arr});
            setSuplPlan(own);
            lsSet(`gbh:suplplan:${profile.id}`,own);
          }).catch(()=>{});
        return;
      }
      setSuplPlan(sup);
      lsSet(`gbh:suplplan:${profile.id}`,sup);
    }catch{}
  };
  // Plato de cada toma y día, para que el aviso de la comida diga qué toca.
  const guardarNombresPlan=(pj,row)=>{
    try{
      if(!profile?.id) return;
      // row===false: la petición falló (no llegó una lista) → no se toca lo guardado;
      // undefined: el paciente no tiene plan todavía.
      if(row!==false){
        const fg=row?.fecha_gen||null;
        setPlanFechaGen(fg);
        lsSet(`gbh:planfechagen:${profile.id}`,fg);
      }
      if(!pj) return;
      const n=nombresDePlan(pj);
      setPlanNombres(n);
      lsSet(`gbh:plannombres:${profile.id}`,n);
    }catch{}
  };
  const chkNuevoPlan=(row)=>{
    try{
      if(!row || profile?.plan!=="premium") return;
      const idPlan=`${row.semana??"?"}|${row.fecha_gen??"?"}`;
      const k=`gbh:planvisto:${profile.id}`;
      const visto=lsGet(k,null);
      if(visto===null){ lsSet(k,idPlan); return; }
      if(visto!==idPlan){ lsSet(k,idPlan); setAvisoNuevoPlan({semana:row.semana}); }
    }catch{}
  };
  // ── Cargar las tomas del plan vigente (para el desglose de dieta en Inicio) ──
  // «Vigente» = la de fecha_gen MÁS RECIENTE, igual que en la pestaña Plan.
  // Antes se pedía order=semana.desc (el nº de semana más alto): un premium en
  // su segundo ciclo (vuelve a S1, S2…) conserva las S10-S12 del ciclo anterior
  // y aquí salían las tomas y el aviso de «programación nueva» de una semana de
  // junio, mientras Plan ya enseñaba la de septiembre (MAESTRO-2026-433).
  // Guarda solo un mapa reducido {Toma:{dia:true}} — ligero para localStorage y
  // suficiente para saber qué comidas tiene el paciente cada día de la semana.
  useEffect(()=>{
    if(!profile?.id) return;
    const esPago = profile.plan==="premium" || profile.plan==="standard";
    if(!esPago){ setPlanTomas(null); return; }
    const cacheKey=`gbh:plantomas:${profile.id}`;
    const cached=lsGet(cacheKey,null);
    if(cached) setPlanTomas(cached);
    const reducir=(pj)=>{
      const m={};
      for(const tm of PLAN_TOMAS){
        const celdas=pj?.[tm]; if(!celdas) continue;
        const dd={};
        for(let d=1;d<=7;d++){ if(celdas[String(d)]?.Nombre_Receta) dd[String(d)]=true; }
        if(Object.keys(dd).length) m[tm]=dd;
      }
      return Object.keys(m).length?m:null;
    };
    sbReq("GET",`weekly_plans?profile_id=eq.${profile.id}&select=plan_json,semana,fecha_gen&order=fecha_gen.desc.nullslast&limit=1`)
      .then(rows=>{
        const row=Array.isArray(rows)&&rows[0];
        chkNuevoPlan(row);
        const pj=row?.plan_json;
        guardarSuplPlan(pj);
        guardarSeguimiento(pj);
        guardarNombresPlan(pj,row);
        if(!pj) return;
        const red=reducir(pj);
        setPlanTomas(red);
        if(red) lsSet(cacheKey,red); else lsSet(cacheKey,null);
      })
      .catch(()=>{});
  },[profile?.id, profile?.plan]);
  // Al volver a Inicio, refrescar el mapa de tomas como mucho cada 10 min —
  // recoge planes recién generados desde la pestaña Plan sin recargar la app.
  const planTomasTsRef = useRef(0);
  useEffect(()=>{
    if(tab!=="home" || !profile?.id) return;
    if(profile.plan!=="premium" && profile.plan!=="standard") return;
    if(Date.now()-planTomasTsRef.current < 10*60*1000) return;
    planTomasTsRef.current = Date.now();
    sbReq("GET",`weekly_plans?profile_id=eq.${profile.id}&select=plan_json,semana,fecha_gen&order=fecha_gen.desc.nullslast&limit=1`)
      .then(rows=>{
        const row=Array.isArray(rows)&&rows[0];
        chkNuevoPlan(row);
        const pj=row?.plan_json;
        guardarSuplPlan(pj);
        guardarSeguimiento(pj);
        guardarNombresPlan(pj,row);
        if(!pj) return;
        const m={};
        for(const tm of PLAN_TOMAS){
          const celdas=pj?.[tm]; if(!celdas) continue;
          const dd={};
          for(let d=1;d<=7;d++){ if(celdas[String(d)]?.Nombre_Receta) dd[String(d)]=true; }
          if(Object.keys(dd).length) m[tm]=dd;
        }
        const red=Object.keys(m).length?m:null;
        setPlanTomas(red);
        lsSet(`gbh:plantomas:${profile.id}`,red);
      })
      .catch(()=>{});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tab, profile?.id]);

  // ── Refrescar plan/gems/xp al volver a primer plano ────────────────────────
  //    Si el nutricionista cambia el plan de un paciente mientras tiene la app
  //    abierta, al volver a la app (o cada pocos minutos) se actualiza solo.
  useEffect(()=>{
    if(!profile?.id) return;
    let cancelado=false;
    const refrescar=async()=>{
      if(!navigator.onLine||document.hidden) return;
      try{
        let fresh=await sbReq("GET",`profiles?id=eq.${profile.id}&select=plan,gems,xp,shields,target_kcal,trial_ends_at,plan_until,avisos,avisos_activos,pasos_movil_activo,bo_activo&limit=1`);
        if(fresh===null){ // columna trial_ends_at aún sin migrar → select clásica
          fresh=await sbReq("GET",`profiles?id=eq.${profile.id}&select=plan,gems,xp,shields,target_kcal&limit=1`);
        }
        if(cancelado||!fresh||!fresh.length) return;
        const f=fresh[0];
        setProfile(prev=>{
          if(!prev) return prev;
          // Las columnas de suscripción se aplican de forma AUTORITATIVA: un NULL
          // que llegue de Supabase (p. ej. al promocionar o al pagar) DEBE borrar
          // la fecha cacheada. Con `??` un null nunca sobreescribía la caché, así
          // que un trial_ends_at vencido quedaba pegado y volvía a degradar el
          // plan. La select de respaldo (sin migrar) no trae estas columnas: en
          // ese caso conservamos lo previo.
          const tieneSub = ('trial_ends_at' in f) || ('plan_until' in f);
          const trialNew = tieneSub ? (f.trial_ends_at ?? null) : prev.trial_ends_at;
          const untilNew = tieneSub ? (f.plan_until    ?? null) : prev.plan_until;
          // Avisos fuera de la app (28-sep-2026): el interruptor del operador y lo
          // que eligió el paciente, también en caliente. La select de respaldo no
          // los trae: entonces se conserva lo previo.
          const tieneAvisos = ('avisos_activos' in f);
          const avisosActNew = tieneAvisos ? (f.avisos_activos===true) : prev.avisos_activos;
          const avisosNew = tieneAvisos ? (f.avisos ?? null) : prev.avisos;
          // Pasos del móvil (30-sep-2026): solo el interruptor del operador. profiles.pasos_movil
          // lo escribe la app y no se relee (la copia del móvil es la más nueva).
          const pasosActNew = ('pasos_movil_activo' in f) ? (f.pasos_movil_activo===true) : prev.pasos_movil_activo;
          // «Pregúntale a Bo» (2-oct-2026): el interruptor del operador también en caliente.
          const boActNew = ('bo_activo' in f) ? (f.bo_activo===true) : prev.bo_activo;
          // Solo actualizar si algo cambió, para no re-renderizar de más
          // (incluidas las fechas, para que el NULL remoto se propague en caliente)
          if(prev.plan===f.plan && prev.gems===f.gems && prev.xp===f.xp
             && prev.trial_ends_at===trialNew && prev.plan_until===untilNew
             && prev.avisos_activos===avisosActNew
             && prev.pasos_movil_activo===pasosActNew
             && prev.bo_activo===boActNew
             && JSON.stringify(prev.avisos??null)===JSON.stringify(avisosNew??null)) return prev;
          const merged={...prev,
            plan:f.plan??prev.plan, gems:f.gems??prev.gems,
            xp:f.xp??prev.xp, shields:f.shields??prev.shields,
            target_kcal:f.target_kcal??prev.target_kcal,
            trial_ends_at:trialNew,
            plan_until:untilNew,
            avisos_activos:avisosActNew,
            avisos:avisosNew,
            pasos_movil_activo:pasosActNew,
            bo_activo:boActNew};
          lsSet(`gbh:p:${prev.id}`, merged);
          return merged;
        });
      }catch(e){ /* sin conexión */ }
    };
    const onVis=()=>{ if(!document.hidden) refrescar(); };
    document.addEventListener("visibilitychange",onVis);
    // También cada 3 minutos mientras está abierta
    const intervalo=setInterval(refrescar,180000);
    return ()=>{ cancelado=true; document.removeEventListener("visibilitychange",onVis); clearInterval(intervalo); };
  },[profile?.id]);

  // Restaurar datos desde Supabase cuando el perfil carga pero localStorage está vacío
  // (ocurre tras borrar caché o en nuevo dispositivo)
  useEffect(()=>{
    if(!profile?.id) return;
    const localLogs    = lsGet(`gbh:logs:${profile.id}`, []);
    const localWeights = lsGet(`gbh:weights:${profile.id}`, []);
    // Si no hay datos locales, restaurar desde Supabase inmediatamente
    if(localLogs.length === 0 || localWeights.length === 0){
      restoreFromServer(profile.id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);
  useEffect(()=>{
    const handler = (e) => { e.preventDefault(); setPwaPrompt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => { setPwaInstalled(true); setPwaPrompt(null); });
    return () => window.removeEventListener("beforeinstallprompt", handler);
  },[]);

  // ── Detectar conexión y vaciar cola offline ─────────────────────────────────
  useEffect(()=>{
    const onOnline = async () => {
      setIsOnline(true);
      // Ocultar banner offline
      setShowOfflineBanner(false);
      if(offlineTimerRef.current) clearTimeout(offlineTimerRef.current);
      const q = lsGet(getQueueKey(), []);
      if(q.length){
        const ok = await flushQueue();
        setPendingSync(lsGet(getQueueKey(),[]).length);
        setShowSyncBanner(true);
        if(syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => setShowSyncBanner(false), 6000);
        if(ok) showT({icon:"📶",title:"Datos sincronizados",sub:`${q.length} acci${q.length>1?"ones enviadas":"ón enviada"} a la nube ✅`});
      }
    };
    const onOffline = () => {
      setIsOnline(false);
      setShowOfflineBanner(true);
      if(offlineTimerRef.current) clearTimeout(offlineTimerRef.current);
      offlineTimerRef.current = setTimeout(() => setShowOfflineBanner(false), 7000);
    };
    window.addEventListener("online",  onOnline);
    window.addEventListener("offline", onOffline);
    // Flush inmediato al montar si hay cola pendiente
    if(navigator.onLine) flushQueue().then(()=>setPendingSync(lsGet(getQueueKey(),[]).length));
    return ()=>{ window.removeEventListener("online",onOnline); window.removeEventListener("offline",onOffline); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // Auto-login: si ya existe sesión guardada, cargar directamente.
  // BLINDADO: si cualquier paso falla (datos locales corruptos, etc.) se va a
  // la landing en lugar de dejar la app colgada en la pantalla de carga.
  useEffect(()=>{
    try{
    const lastEmail = getLastEmail();
    if(!lastEmail){ setScreen(s=>s==="loading"?"landing":s); return; }
    const lid = lsGet(`gbh:em:${lastEmail}`, null);
    if(!lid){ setScreen(s=>s==="loading"?"landing":s); return; }
    const lp = lsGet(`gbh:p:${lid}`, null);
    if(!lp?.id){ setScreen(s=>s==="loading"?"landing":s); return; }

    // Fase 2b: con el cierre activo (SESION_OBLIGATORIA) no se entra directo sin
    // token de sesión: a la landing con el correo puesto, a renovar con el PIN.
    if(SESION_OBLIGATORIA && !getSesion()?.token){
      setAEmail(lastEmail); setAuthErr(t("sesionRenovar"));
      setScreen(s=>s==="loading"?"landing":s); return;
    }

    // Sistema sin contraseñas: si hay perfil local, entrar directo.
    const today = toKey();
    const localLogs    = lsGet(`gbh:logs:${lp.id}`, []);
    const localWeights = lsGet(`gbh:weights:${lp.id}`, []);
    const localBadges  = lsGet(`gbh:badges:${lp.id}`, []);
    setProfile(lp);
    setLogs(localLogs);
    setWeights(localWeights.sort((a,b)=>a.date>b.date?1:-1));
    setBadges(localBadges);
    window.__gbhUID = lp.id;
    marcarVisto(lp.id);   // actividad real: el paciente ha abierto la app (1/día)
    const savedTLog = lsGet(`gbh:tlog:${lp.id}:${today}`, null);
    if(savedTLog){ setTLog(savedTLog); setSteps(localLogs.find(x=>x.date===today)?.sc||0); }
    else {
      const t = localLogs.find(x=>x.date===today);
      if(t){ setTLog({diet:!!t.diet,steps:!!t.steps,hydration:!!t.hydration,sleep:!!t.sleep}); setSteps(t.sc||0); }
    }
    setWeightBannerDismissed(false);
    // Restaurar estado quiz y ruleta del día
    setQuizDone(lsGet(`gbh:quiz:${lp.id}:${today}`, false));
    setQuizBannerDismissed(lsGet(`gbh:quizBanner:${lp.id}:${today}`, false));
    setRuletaDone(lsGet(`gbh:ruleta:${lp.id}:${today}`, false));
    setRuletaAutoShown(lsGet(`gbh:ruletaSeen:${lp.id}:${today}`, false));
    setScreen("main");
    // PIN de acceso: si la cuenta no lo tiene, proponer crearlo (la marca 1/día
    // solo se quema al responder). OJO: este efecto es el camino REAL del
    // auto-login; loadP (más abajo) es código muerto sin llamadas.
    // 4-sep-2026 (Fase 2a del RLS, orden de Alejandro): BLOQUEANTE — sin PIN
    // se pide en CADA apertura; la marca diaria gbh:pinAsk2 ya no lo silencia.
    if(!lp.pin_set){
      setTimeout(()=>setPinPrompt(true), 700);
    }
    // Sincronizar en segundo plano
    setTimeout(()=>{ restoreFromServer(lp.id).catch(()=>{}); }, 2000);
    }catch(err){
      console.warn("[boot] auto-login falló, volviendo a landing:", err);
      setScreen("landing");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // Cinturón de seguridad: si por lo que sea seguimos en "loading" tras 6 s
  // (caché vieja del SW, error silencioso…), salir a la landing para que el
  // usuario siempre pueda entrar.
  useEffect(()=>{
    if(screen!=="loading") return;
    const t = setTimeout(()=>{ setScreen(s=>s==="loading"?"landing":s); }, 6000);
    return ()=>clearTimeout(t);
  },[screen]);

  // t() lee directamente del estado lang (no del contexto, que está dentro del return)
  const t = (key, vars={}) => {
    let str = (TRANS[lang]?.[key] ?? TRANS.es[key] ?? key);
    if(Array.isArray(str)) return str;
    for(const [k,v] of Object.entries(vars)) str = str.split(`{${k}}`).join(String(v));
    return str;
  };
  const streak=useMemo(()=>{
    // Intento 1: desde hoy (misión ya completada)
    let s=0;const d=new Date();
    while(logs.find(l=>l.date===toKey(d)&&l.diet)){s++;d.setDate(d.getDate()-1);}
    if(s>0) return s;
    // Intento 2: si hoy no está hecho, empezar desde ayer
    // (la racha no se rompe hasta que pase la medianoche sin completar)
    const d2=new Date();d2.setDate(d2.getDate()-1);
    while(logs.find(l=>l.date===toKey(d2)&&l.diet)){s++;d2.setDate(d2.getDate()-1);}
    return s;
  },[logs,tLog]);
  const xp=profile?.xp??0,gems=profile?.gems??0;
  const lv=getLevel(xp),nextLv=getNextLevel(lv);
  const xpPct=Math.min(((xp-lv.min)/((nextLv?.min||lv.min+1)-lv.min))*100,100);

  // ── Hitos compartibles: detección automática + tarjeta Story ───────────────
  // Al alcanzar un hito de racha (7/14/30/50/100/200/365), de kilos (cada
  // 2,5 kg hacia el objetivo) o el objetivo de peso, se genera la tarjeta y
  // salta el pop-up de celebración con botón de compartir. Cada hito se
  // celebra UNA sola vez (clave por hito). Prioridad: objetivo > kilos > racha.
  const [hitoCard,setHitoCard]=useState(null);   // {dataUrl,blob,titulo} | null
  useEffect(()=>{
    if(!profile?.id) return;
    try{
      if(avisoNuevoPlan||avisoRegistro||avisoSupl||avisoTrial||hitoCard) return;
      const goalW=profile?.goal_weight??null;
      const iniW=weights.find(w=>w.isInitial)?.weight??null;
      const curW=weights.filter(w=>!w.isInitial).slice(-1)[0]?.weight??null;
      // ── Siembra inicial: los hitos ya conseguidos ANTES de esta versión se
      // marcan como vistos SIN pop-up (nada de celebraciones en retrospectiva).
      // Solo se siembra cuando hay datos cargados, para no sembrar en vacío en
      // un dispositivo recién instalado y disparar retro-avisos al llegar los
      // datos remotos. Hasta sembrar, no se detecta nada.
      const initK=`gbh:hitoinit:${profile.id}`;
      if(!lsGet(initK,false)){
        if(!(logs.length>0||weights.length>0)) return;   // espera datos
        [7,14,30,50,100,200,365].forEach(n=>{ if(streak>=n) lsSet(`gbh:hitovisto:${profile.id}:racha:${n}`,true); });
        if(iniW!=null&&curW!=null){
          const perdiendo0=goalW!=null?goalW<iniW:curW<iniW;
          const avance0=perdiendo0?iniW-curW:curW-iniW;
          for(let b=2.5;b<=Math.floor(avance0/2.5)*2.5;b+=2.5)
            lsSet(`gbh:hitovisto:${profile.id}:peso:${b}`,true);
        }
        if(goalW!=null&&curW!=null&&iniW!=null&&Math.abs(curW-goalW)<=0.5&&Math.abs(iniW-goalW)>0.5)
          lsSet(`gbh:hitovisto:${profile.id}:objetivo`,true);
        lsSet(initK,true);
        return;
      }
      const nombre=(profile?.name||"").trim().split(" ")[0]||"";
      const es=lang!=='en';
      const num=v=>String(Math.round(v*10)/10).replace(".",es?",":".");
      let hito=null;
      // 1) Objetivo alcanzado
      if(goalW!=null && curW!=null && iniW!=null && Math.abs(curW-goalW)<=0.5 && Math.abs(iniW-goalW)>0.5){
        const k=`gbh:hitovisto:${profile.id}:objetivo`;
        if(!lsGet(k,false)) hito={k,icono:"🎉",cifra:"100%",dorada:true,
          etiqueta:es?"¡Objetivo alcanzado!":"Goal reached!",
          sub:es?`De ${num(iniW)} kg a ${num(curW)} kg. Lo conseguí 💚`:`From ${num(iniW)} kg to ${num(curW)} kg. I made it 💚`,
          titulo:es?"¡Has alcanzado tu objetivo!":"You reached your goal!"};
      }
      // 2) Kilos hacia el objetivo (bloques de 2,5 kg)
      if(!hito && iniW!=null && curW!=null){
        const perdiendo=goalW!=null?goalW<iniW:curW<iniW;
        const avance=perdiendo?iniW-curW:curW-iniW;
        const bloque=Math.floor(avance/2.5)*2.5;
        if(bloque>=2.5){
          const k=`gbh:hitovisto:${profile.id}:peso:${bloque}`;
          if(!lsGet(k,false)) hito={k,icono:perdiendo?"🪶":"💪🏼",cifra:`−${num(bloque)} kg`.replace("−",perdiendo?"−":"+"),dorada:false,
            etiqueta:es?(perdiendo?"perdidos":"ganados"):(perdiendo?"lost":"gained"),
            sub:es?"Paso a paso, semana a semana, con mi plan de GBH Nutrición":"Step by step, week by week, with my GBH Nutrition plan",
            titulo:es?`¡${num(bloque)} kg ${perdiendo?"menos":"más"}!`:`${num(bloque)} kg ${perdiendo?"down":"up"}!`};
        }
      }
      // 3) Racha — cada hito trae su cofre de gemas (se entrega al celebrar)
      if(!hito && streak>0){
        const HITOS=[365,200,100,50,30,14,7];
        const COFRE={7:10,14:15,30:25,50:40,100:75,200:120,365:250};
        const h=HITOS.find(n=>streak>=n);
        if(h){
          const k=`gbh:hitovisto:${profile.id}:racha:${h}`;
          if(!lsGet(k,false)) hito={k,icono:"🔥",cifra:String(h),dorada:h>=100,gemas:COFRE[h],
            etiqueta:es?"días de racha":"day streak",
            sub:es?"Ni un solo día sin registrar mi plan. Constancia con GBH Nutrición":"Not a single day unlogged. Consistency with GBH Nutrition",
            titulo:es?`¡Racha de ${h} días!`:`${h}-day streak!`};
        }
      }
      if(!hito) return;
      lsSet(hito.k,true);
      generarTarjetaHito({icono:hito.icono,cifra:hito.cifra,etiqueta:hito.etiqueta,
        sub:hito.sub,nombre,dorada:hito.dorada,lang})
        .then(card=>{
          sfx("streakCelebration");
          if(hito.gemas) addXG(0,hito.gemas);          // cofre del hito de racha
          setHitoCard({...card,titulo:hito.titulo,gemas:hito.gemas||null});
        })
        .catch(e=>console.warn("[hito]",e));
    }catch(e){ console.warn("[hito]",e); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, streak, weights]);

  const compartirHito=async()=>{
    if(!hitoCard) return;
    try{
      const file=new File([hitoCard.blob],"gbh-hito.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file]}); return;
      }
    }catch(e){ if(e?.name==="AbortError") return; }
    const a=document.createElement("a");
    a.href=hitoCard.dataUrl; a.download="gbh-hito.png"; a.click();
  };
  const allDone=tLog.diet&&tLog.steps&&tLog.hydration&&tLog.sleep;

  // ── Paywall en momento de victoria: primer "día perfecto" del trial ────────
  // La conversión funciona mejor tras una victoria que tras una fricción: la
  // primera vez que un paciente EN TRIAL completa las 4 misiones del día, tras
  // dejar que suene su celebración, se le invita a quedarse. UNA sola vez.
  const [avisoVictoria,setAvisoVictoria]=useState(false);
  useEffect(()=>{
    if(!profile?.id || !allDone || !trialDiasRest) return;
    const k=`gbh:victoria:${profile.id}`;
    if(lsGet(k,false)) return;
    const t=setTimeout(()=>{
      try{
        if(avisoNuevoPlan||avisoRegistro||avisoSupl||avisoTrial||hitoCard) return;
        lsSet(k,true);
        setAvisoVictoria(true);
      }catch{}
    },2600);
    return ()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, allDone, trialDiasRest]);

  // ── Escudos con consumo REAL + reparación de racha ─────────────────────────
  // El escudo existía (compra 200 💎, cofres) pero nunca se consumía: la racha
  // solo miraba l.diet y la "protección" era decorativa. Ahora, si AYER quedó
  // sin registrar y había racha activa:
  //   1) con escudos → se consume UNO automáticamente, el día queda cubierto
  //      (diet_followed=true) y la racha sigue viva;
  //   2) sin escudos y racha en peligro ≥3 días → pop-up para repararla por
  //      25 💎. Ventana de 48h real: solo se ofrece si el hueco es exactamente
  //      ayer (dos días sin registrar = racha perdida de verdad).
  const RACHA_COSTE_REPARAR=25;
  const [avisoRacha,setAvisoRacha]=useState(null);   // {perdida,fecha} | null
  const repararDia=useCallback((fecha)=>{
    if(!profile?.id) return;
    const key=`gbh:logs:${profile.id}`;
    const arr=lsGet(key,[]);
    const i=arr.findIndex(l=>l.date===fecha);
    const cur=i>=0?arr[i]:{profile_id:profile.id,date:fecha,diet:false,steps:false,hydration:false,sleep:false,sc:0,meals:{},note:""};
    const entry={...cur,diet:true};
    if(i>=0)arr[i]=entry;else arr.push(entry);
    try{lsSet(key,arr);}catch{}
    setLogs(ls=>{const n=[...ls];const j=n.findIndex(l=>l.date===fecha);
      if(j>=0)n[j]={...n[j],diet:true};else n.push(entry);return n;});
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:fecha,diet_followed:true});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);
  useEffect(()=>{
    if(!profile?.id||!logs.length) return;
    try{
      const d1=new Date();d1.setDate(d1.getDate()-1);
      const d2=new Date();d2.setDate(d2.getDate()-2);
      const ayer=toKey(d1),anteayer=toKey(d2);
      if(pausaCubre(profile,ayer)) return;                    // Tarea E: día en pausa → lo cubre la pausa, GRATIS
      if(logs.find(l=>l.date===ayer&&l.diet)) return;         // ayer cubierto
      if(!logs.find(l=>l.date===anteayer&&l.diet)) return;    // no había racha
      const k=`gbh:rachafix:${profile.id}:${ayer}`;
      if(lsGet(k,false)) return;
      // Longitud de la racha que peligra (hacia atrás desde anteayer)
      let per=0;const dd=new Date(d2);
      while(logs.find(l=>l.date===toKey(dd)&&l.diet)){per++;dd.setDate(dd.getDate()-1);}
      if((profile.shields||0)>0){
        lsSet(k,true);
        const u={...profile,shields:profile.shields-1};
        setProfile(u);lsSet(`gbh:p:${u.id}`,u);
        sbReq("PATCH",`profiles?id=eq.${profile.id}`,{shields:u.shields});
        repararDia(ayer);
        lsSet(`gbh:escudo:${profile.id}:${ayer}`,true);   // Tarea C: el 🛡️ se ve en la fila semanal
        sfx("shield");
        showT({icon:"🛡️",title:lang==='en'?'Shield used!':'¡Escudo usado!',
          sub:lang==='en'?`Your ${per}-day streak is safe`:`Tu racha de ${per} días sigue viva`});
        return;
      }
      if(per<3){ lsSet(k,true); return; }   // rachas cortas: no merece rescate
      if(avisoNuevoPlan||avisoRegistro||avisoSupl||avisoTrial||hitoCard||avisoVictoria) return; // reintenta
      lsSet(k,true);
      setAvisoRacha({perdida:per,fecha:ayer});
    }catch{}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // ⚠️ NO añadir aquí avisoRegistro/avisoSupl: se declaran más abajo y en el
  // array de deps se evalúan DURANTE el render (TDZ → crash al abrir la app).
  // El guard dentro del callback basta; si un pop-up bloquea, se reintenta al
  // siguiente cambio de logs o en la próxima apertura.
  },[profile?.id, logs]);
  const repararRacha=async()=>{
    if(!avisoRacha) return;
    if((profile?.gems||0)<RACHA_COSTE_REPARAR){
      sfx("error");
      showT({icon:"💎",title:lang==='en'?'Not enough gems':'Gemas insuficientes',
        sub:lang==='en'?`You need ${RACHA_COSTE_REPARAR} 💎`:`Necesitas ${RACHA_COSTE_REPARAR} 💎`});
      return;
    }
    const u={...profile,gems:profile.gems-RACHA_COSTE_REPARAR};
    setProfile(u);lsSet(`gbh:p:${u.id}`,u);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{gems:u.gems});
    repararDia(avisoRacha.fecha);
    lsSet(`gbh:escudo:${profile.id}:${avisoRacha.fecha}`,true);   // reparación 25💎 = protección: también se ve 🛡️
    sfx("streakCelebration");
    showT({icon:"💚",title:lang==='en'?'Streak repaired!':'¡Racha reparada!',
      sub:lang==='en'?`Your ${avisoRacha.perdida}-day streak lives on`:`Tu racha de ${avisoRacha.perdida} días sigue viva`});
    setAvisoRacha(null);
  };
  const expr=getExpr(streak,tLog.diet,allDone,tLog.sleep);
  // Bo de Inicio: getBoEstadoInicio ya aplica la regla «Bo nunca culpabiliza»
  // (jamás "triste") y activa "hambrienta", que antes no llegaba a pintarse.
  const boEstado = getBoEstadoInicio(streak, tLog.diet, allDone, tLog.sleep);
  // ─── 🐑 Bo: estado persistido en profiles + Zona de juego ───
  const [boNombre,setBoNombre]=useState("Bo");
  const [boColor,setBoColor]=useState("blanca");
  const [boEquipados,setBoEquipados]=useState([]);
  const [boPersonalidad,setBoPersonalidad]=useState("normal");
  const [zonaJuego,setZonaJuego]=useState(false);
  const [cafeinaAbierta,setCafeinaAbierta]=useState(false);   // calculadora de cafeína a pantalla completa
  const [creatinaAbierta,setCreatinaAbierta]=useState(false);   // calculadora de creatina a pantalla completa (fase 1, 5-oct-2026)
  const [creatinaDatos,setCreatinaDatos]=useState({tipoDieta:null,sumaPliegues:null});
  // Al abrirla se leen los dos datos que la pantalla no puede pedir (no tiene sbReq): la última toma COMPLETA de los 7
  // pliegues y, en estándar, la dieta. Si fallan, la pantalla estima el % graso con el IMC y pregunta la dieta.
  const abrirCreatina=()=>{
    setCreatinaAbierta(true);
    if(!profile?.id) return;
    const PLI=["pectoral","midaxilar","triceps","subescapular","abdominal","suprailiaco","muslo_pl"];
    sbReq("GET",`body_measurements?profile_id=eq.${profile.id}&select=fecha,${PLI.join(",")}&order=fecha.desc,created_at.desc&limit=20`)
      .then(rows=>{ const r=(Array.isArray(rows)?rows:[]).find(x=>PLI.every(k=>x[k]!=null));
                    setCreatinaDatos(d=>({...d,sumaPliegues:r?PLI.reduce((s,k)=>s+Number(r[k]),0):null})); })
      .catch(()=>{});
    if(profile.plan==="standard")
      sbReq("GET",`patient_config?profile_id=eq.${profile.id}&select=tipo_dieta&limit=1`)
        .then(rows=>{ const row=Array.isArray(rows)?rows[0]:null; setCreatinaDatos(d=>({...d,tipoDieta:row?.tipo_dieta??null})); })
        .catch(()=>{});
  };
  const [panelBo,setPanelBo]=useState(false);
  const [partidasRestantes,setPartidasRestantes]=useState(3);
  const partidaEnCursoRef=useRef(false);  // hay partida pagada sin registrar (anti-exploit de la X)
  const scoreVivoRef=useRef(null);        // marcador de la partida en curso (null si no hay)
  const registrandoRef=useRef(false);     // candado: una partida se registra UNA vez
  const [ptsHoy,setPtsHoy]=useState(0);
  const [ptsSemana,setPtsSemana]=useState(0);
  const arrancarJuegoRef=useRef(null);
  // ── La regla de 30 s del servidor, hecha visible ───────────────────────────
  // registrar_partida_juego rechaza (`demasiado_rapido`) toda partida registrada
  // a menos de 30 s de la anterior, y lo comprueba AL MORIR, con el diamante ya
  // gastado. El cliente lleva la cuenta desde el último registro confirmado (o el
  // leído de la tabla) y no cobra hasta que el servidor vaya a aceptar: la cuenta
  // atrás dura 5 s y una partida ≥1 s, así que arrancar a los 30 s garantiza
  // registrar pasados los 30.
  const ESPERA_PARTIDAS_MS=30500;
  const ultimoRegistroRef=useRef(0);
  const [esperaJugar,setEsperaJugar]=useState(0);          // segundos que faltan (0 = libre)
  const [partidasListas,setPartidasListas]=useState(true);  // false mientras se leen los contadores del día
  const segundosDeEspera=()=>Math.min(30,Math.max(0,Math.ceil((ESPERA_PARTIDAS_MS-(Date.now()-ultimoRegistroRef.current))/1000)));
  useEffect(()=>{ if(esperaJugar<=0) return;
    // Baja SIEMPRE al menos 1 (no puede atascarse) y salta al valor del reloj si
    // este dice menos: iOS congela los timers en segundo plano.
    const t=setTimeout(()=>setEsperaJugar(s=>Math.max(0,Math.min(s-1,segundosDeEspera()))),1000);
    return ()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[esperaJugar]);
  // BienvenidaBo eliminado del arranque (criterio 10 del tutorial): la adopción
  // de Bo vive ahora en el paso 7 del alta conversacional. Los usuarios ya
  // existentes conservan su bo_nombre del perfil y pueden cambiarlo con el 🎨.
  const boNivel=(getLevel(xp||0)||{}).l||1;
  useEffect(()=>{ if(!profile) return;
    if(profile.bo_nombre) setBoNombre(profile.bo_nombre);
    if(profile.bo_color) setBoColor(profile.bo_color);
    if(profile.bo_equipados) setBoEquipados(Array.isArray(profile.bo_equipados)?profile.bo_equipados:[]);
    if(profile.bo_personalidad) setBoPersonalidad(profile.bo_personalidad);
  },[profile?.bo_nombre,profile?.bo_color,profile?.bo_equipados,profile?.bo_personalidad]);
  const guardarBo=()=>{ if(!profile?.id) return;
    setProfile(p=>p?{...p,bo_nombre:boNombre,bo_color:boColor,bo_equipados:boEquipados,bo_personalidad:boPersonalidad}:p);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{bo_nombre:boNombre,bo_color:boColor,bo_equipados:boEquipados,bo_personalidad:boPersonalidad});
  };
  // ── TOUR GUIADO (Fase B del tutorial interactivo) ───────────────────────────
  // Solo altas NUEVAS: la clave gbh:tuto:{id} nace al completar el alta con Bo.
  // Los usuarios existentes no tienen la clave y no ven nada de esto.
  const [tutoPaso,setTutoPaso]=useState(null);
  const [tutoReoffer,setTutoReoffer]=useState(null);   // paso al que reanudar | null
  // Fuentes científicas (Apple 1.4.1, 7-nov-2026): cualquier pantalla lanza abrirFuentes("tema") y aquí se
  // pinta la lista encima. undefined = cerrada; null = abierta arriba; "tema" = abierta en ese tema.
  const [fuentesTema,setFuentesTema]=useState(undefined);
  // Compra de Apple del Estándar (iOS, 11-nov-2026): cualquier pantalla llama a abrirCompraApple() y aquí se pinta.
  // Al entrar, lo que StoreKit tenga sin cerrar y los derechos vigentes van al servidor (src/comprasApple.js).
  const [compraApple,setCompraApple]=useState(false);
  const refrescarPlanRef=useRef(null);
  refrescarPlanRef.current=async()=>{
    const id=profileReal?.id; if(!id) return;
    try{
      const rows=await sbReq("GET",`profiles?id=eq.${id}&select=plan,trial_ends_at,plan_until&limit=1`);
      const srv=rows&&rows[0]; if(!srv) return;
      setProfile(p=>{ if(!p) return p; const u={...p, plan:srv.plan, trial_ends_at:srv.trial_ends_at||null, plan_until:srv.plan_until||null}; try{lsSet(`gbh:p:${u.id}`,u);}catch{} return u; });
    }catch{}
  };
  useEffect(()=>{
    const h=()=>setCompraApple(true);
    window.addEventListener("gbh:compra-apple",h);
    return ()=>window.removeEventListener("gbh:compra-apple",h);
  },[]);
  useEffect(()=>{
    if(!ES_IOS_NATIVO||!profileReal?.id) return;
    escucharComprasApple({ getToken:()=>getSesion()?.token, onCambio:()=>refrescarPlanRef.current?.() });
    sincronizarComprasApple(getSesion()?.token).then(r=>{ if(r&&r.enviadas) refrescarPlanRef.current?.(); }).catch(()=>{});
  },[profileReal?.id]);
  useEffect(()=>{
    const h=(e)=>setFuentesTema(e?.detail?.tema ?? null);
    window.addEventListener("gbh:fuentes",h);
    return ()=>window.removeEventListener("gbh:fuentes",h);
  },[]);
  const tutoTapRef=useRef(false);
  const tutoIr=(p)=>{ try{ if(profile?.id) lsSet(`gbh:tuto:${profile.id}`,p); }catch{} setTutoPaso(p); };
  const tutoTerminar=()=>{ try{ if(profile?.id) lsSet(`gbh:tuto:${profile.id}`,'done'); }catch{} setTutoPaso(null); };
  // En iOS, quien no es Premium no tiene programación (vistaTienda): el tour se salta los pasos del
  // plan (B3 y B4) en vez de llevarle a una pantalla que no puede usar (7-nov-2026).
  // Desde el 11-nov el Estándar de Apple también la tiene.
  const tutoSinPlan = ES_IOS_NATIVO && profile?.plan!=='premium' && profile?.plan!=='standard';
  const tutoSeSalta=(p)=> p==='B1_agua' ? !tutoSinPlan
    : p==='B2_objetivo' ? Number(profile?.target_kcal)>0
    : /^B[34]_/.test(p) ? tutoSinPlan
    : p==='B6_recetas' ? !tutoSinPlan
    : p==='BA_socios' ? !esDuenoGym : false;
  // Paso con el que se abre o se reanuda: el guardado, o el primero que le toque a esta cuenta.
  const tutoPasoValido=(p)=>{
    if(tutoSinPlan && /^B[34]_/.test(p)) return 'B6_recetas';
    let j=TUTO_ORDEN.indexOf(p); if(j<0) return 'B9_cierre';
    if(p==='B6_recetas') return p;
    while(TUTO_ORDEN[j+1] && tutoSeSalta(TUTO_ORDEN[j])) j++;
    return TUTO_ORDEN[j];
  };
  // Lo que ha hecho de verdad en el tour: es lo que enseña el cierre.
  const tutoHecho=(k)=>{ try{ if(profile?.id){ const c=`gbh:tuto:hecho:${profile.id}`; lsSet(c,{...(lsGet(c,null)||{}),[k]:true}); } }catch{} };
  const tutoAvanzar=()=>{
    const i=TUTO_ORDEN.indexOf(tutoPaso);
    if(i<0) return;
    let j=i+1;
    while(TUTO_ORDEN[j] && tutoSeSalta(TUTO_ORDEN[j])) j++;
    const sig=TUTO_ORDEN[j];
    if(!sig){ tutoTerminar(); return; }
    tutoIr(sig);
  };
  // Saltable siempre: quien salta no queda peor (nada se bloquea). Se reofrece
  // UNA sola vez al día siguiente.
  const tutoSaltar=()=>{
    try{ if(profile?.id){ lsSet(`gbh:tuto:${profile.id}`,'skip:'+tutoPaso); lsSet(`gbh:tuto:skipday:${profile.id}`,toKey()); } }catch{}
    setTutoPaso(null);
  };
  // Acción real completada en un hijo (PlanTab) → el paso correspondiente avanza
  const tutoEvento=(ev)=>{
    if(!tutoPaso) return;
    if(ev==='plan_generado') tutoHecho('semana');
    if(ev==='comida_marcada') tutoHecho('comida');
    if(ev==='plan_generado' && tutoPaso==='B3_generar') tutoAvanzar();
    // §4: si la acción real no puede ejecutarse (servidor caído, sin conexión),
    // el paso se salta SIN romper el flujo: B4_* depende del plan, así que un
    // fallo de generación salta directo al recetario.
    else if(ev==='plan_fallo' && tutoPaso==='B3_generar') tutoIr('B6_recetas');
    else if(ev==='receta_abierta' && tutoPaso==='B4_receta') tutoAvanzar();
    else if(ev==='lista_vista' && tutoPaso==='B4_lista') tutoAvanzar();
    // Un respiro para que se vea la marca y su celebración; luego Plan vuelve solo al menú.
    // Vale también si la marca antes de abrir la receta: ya sabe hacerlo, no se le pide otra vez.
    else if(ev==='comida_marcada' && (tutoPaso==='B4_comida'||tutoPaso==='B4_receta') && !tutoTapRef.current){
      tutoTapRef.current=true;
      setTimeout(()=>{ tutoTapRef.current=false; setPlanVista('menu'); tutoIr('B4_lista'); },1300);
    }
    // Semana que aún no ha empezado: no hay comida que marcar todavía.
    else if(ev==='dia_sin_registro' && tutoPaso==='B4_comida'){ setPlanVista('menu'); tutoAvanzar(); }
  };
  // Toque real sobre agua/pasos en Inicio → avanza (con un respiro para que
  // suene su pequeña celebración)
  const tutoTapAvanza=(p)=>{
    if(tutoPaso!==p || tutoTapRef.current) return;
    tutoTapRef.current=true;
    setTimeout(()=>{ tutoTapRef.current=false; tutoAvanzar(); },650);
  };
  // Carga/reanudación (y reoferta única al día siguiente de saltar)
  useEffect(()=>{
    if(!profile?.id || screen!=="main") return;
    try{
      const v=lsGet(`gbh:tuto:${profile.id}`,null);
      if(!v || v==='done') return;
      const k=tutoClave(v); if(k){ setTutoPaso(tutoPasoValido(k)); return; }
      if(typeof v==='string' && v.startsWith('skip:')){
        const dia=lsGet(`gbh:tuto:skipday:${profile.id}`,null);
        const ofrecido=lsGet(`gbh:tuto:reofrecido:${profile.id}`,false);
        if(!ofrecido && dia && dia<toKey()){
          lsSet(`gbh:tuto:reofrecido:${profile.id}`,true);
          setTutoReoffer(tutoPasoValido(tutoClave(v.slice(5))||'B1_agua'));
        }
      }
    }catch{}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, screen]);
  // El tour lleva de la mano: cada paso fuerza su pestaña real
  useEffect(()=>{
    if(!tutoPaso) return;
    const destino={B1:'home',B2:'objetivo',B3:'plan',B4:'plan',B6:'receta',BA:'afiliados',B9:'home'}[tutoPaso.slice(0,2)];
    if(destino) irA(destino);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tutoPaso]);
  // Pasos que se completan con la acción real observada en el estado
  useEffect(()=>{ if(tutoPaso==='B2_objetivo' && Number(profile?.target_kcal)>0) tutoAvanzar();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tutoPaso, profile?.target_kcal]);

  // ── Fase 5 · La tarjeta de invitar salta en Inicio, una sola vez y
  //    descartable, cuando ocurre una VICTORIA real: semana de 6-7 días
  //    registrados, meta de racha (7/14/30/50) o bajada de peso respecto al
  //    pesaje anterior. Y NUNCA si el paciente está en pausa declarada, si
  //    viene de una semana en silencio o si la descartó hace menos de 30 días.
  //    Pedir un referido a alguien que lo está pasando mal quema el foso. ──
  const [refCard,setRefCard]=useState(false);
  useEffect(()=>{
    if(ES_IOS_NATIVO) return;   // iOS sin referidos (Apple 3.1.1, 7-nov-2026)
    if(!profile?.id || !profile?.referral_code || refCard) return;
    try{
      const last=lsGet(`gbh:refcard:${profile.id}`,0);
      if(last && (Date.now()-last) < 30*86400e3) return;      // 30 días de silencio
      if(profile?.pausa_desde&&profile?.pausa_hasta&&profile.pausa_hasta>=toKey()) return; // pausa declarada
      const hoy=new Date();
      let silencio=true;
      for(let i=1;i<=7;i++){
        const d=new Date(hoy); d.setDate(d.getDate()-i);
        if(logs.find(l=>l.date===toKey(d)&&l.diet)){ silencio=false; break; }
      }
      if(silencio) return;
      const lunes=new Date(hoy); lunes.setDate(lunes.getDate()-((lunes.getDay()+6)%7));
      let diasSem=0;
      for(let i=0;i<7;i++){
        const d=new Date(lunes); d.setDate(d.getDate()+i);
        if(logs.find(l=>l.date===toKey(d)&&l.diet)) diasSem++;
      }
      const vSemana=diasSem>=6;
      const vRacha=METAS_RACHA.includes(streak);
      const ws=weights.filter(w=>!w.isInitial);
      const vPeso=ws.length>=2 && ws[ws.length-1].weight < ws[ws.length-2].weight;
      if(!(vSemana||vRacha||vPeso)) return;
      setRefCard(true);
    }catch{}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, profile?.pausa_hasta, logs, weights, streak]);
  const cerrarRefCard=()=>{
    try{ lsSet(`gbh:refcard:${profile.id}`,Date.now()); }catch{}
    setRefCard(false);
  };

  // Polling del trabajo de programaciones mientras el runner trabaja
  useEffect(()=>{
    if(!progJobId || !['generando','aplicando'].includes(progFase)) return;
    const id=setInterval(async()=>{
      try{
        const r=await sbReq("GET",`admin_jobs?id=eq.${progJobId}&select=*`);
        const j=Array.isArray(r)?r[0]:null;
        if(!j) return;
        setProgJob(j);
        if(j.estado==='avisos'&&progFase==='generando'){
          const dec={};
          (j.resultado?.ajustes||[]).forEach(a=>{ dec[a.hoja||a.nombre]=true; });   // por defecto: aplicar
          setProgDec(dec); setProgFase('avisos'); sfx("pop");
        }else if(j.estado==='hecho'){ setProgFase('hecho'); sfx("pop"); }
        else if(j.estado==='error'){ setProgFase('error'); }
      }catch{}
    },4000);
    return ()=>clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[progJobId, progFase]);
  const lanzarProgramaciones=async(pacientes)=>{
    setProgFase('generando'); setProgT0(Date.now()); setProgJob(null);
    const r=await sbDirect("POST","admin_jobs",{tipo:'programaciones_premium',estado:'pendiente',
      payload:{pacientes}});
    const j=(r?.ok&&Array.isArray(r.data)&&r.data[0])||null;
    if(j?.id){ setProgJobId(j.id); return; }
    setProgJob({resultado:{error:r?.status===404
      ?'La tabla admin_jobs no existe todavía — ejecuta GBH_Tabla_Admin_Jobs.sql en Supabase'
      :`No se pudo crear el trabajo (HTTP ${r?.status??'?'})`}});
    setProgFase('error');
  };
  const confirmarCalorias=async()=>{
    const dec=(progJob?.resultado?.ajustes||[]).map(a=>({hoja:a.hoja,nombre:a.nombre,
      kcal_antes:a.kcal_antes,kcal_despues:a.kcal_despues,aplicar:!!progDec[a.hoja||a.nombre]}));
    setProgFase('aplicando');
    await sbReq("PATCH",`admin_jobs?id=eq.${progJobId}`,{estado:'decidido',decisiones:dec});
  };
  const progReset=()=>{ setProgFase('seleccion'); setProgJobId(null); setProgJob(null); setProgDec({}); };

  const hoyMadrid=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Madrid"});
  const cargarPartidasHoy=async()=>{ if(!profile?.id) return;
    setPartidasListas(false);
    try{
      await saldarPartidaHuerfana();
      const rows=await sbReq("GET",`juego_partidas?profile_id=eq.${profile.id}&fecha=eq.${hoyMadrid()}&origen=eq.partida&select=puntos,created_at`);  // los duelos también viven aquí (origen=duelo): no cuentan como partida diaria
      // sbReq devuelve null si no hubo respuesta. Antes eso se convertía en «3
      // partidas y 0 puntos» y el servidor rechazaba la cuarta con el diamante ya
      // gastado; ahora, sin respuesta, los contadores se quedan como estaban.
      if(Array.isArray(rows)){
        // Una partida jugada que el servidor aún no tiene también gasta su hueco:
        // si no, la app ofrecía otra y la nueva ocupaba el sitio de la pendiente
        const pendiente=esPendienteDeHoy(lsGet(kPartida(),null),hoyMadrid(),partidaEnCursoRef.current);
        setPartidasRestantes(Math.max(0,3-rows.length-(pendiente?1:0)));
        const hoyPts=rows.reduce((s,r)=>s+(r.puntos||0),0);
        setPtsHoy(hoyPts);
        // La regla de 30 s cuenta desde el último registro, también si fue en otro
        // dispositivo o antes de recargar la app: se lee de la tabla
        const ult=rows.reduce((m,r)=>Math.max(m,Date.parse(r.created_at)||0),0);
        if(ult>ultimoRegistroRef.current) ultimoRegistroRef.current=ult;
        const sem=await sbReq("GET",`v_ranking_juego_semanal?profile_id=eq.${profile.id}&select=puntos_semana`);
        if(Array.isArray(sem)) setPtsSemana(sem[0]?(sem[0].puntos_semana||0):hoyPts);
      }
    }catch{}
    setEsperaJugar(segundosDeEspera());
    setPartidasListas(true);
  };
  // Testigo persistente de partida en curso. El ref solo vive en memoria: si el
  // paciente mata la app (o se le apaga el móvil) el ref desaparece y la partida
  // nunca llegaba a registrarse → al volver tenía sus 3 partidas intactas.
  // Con el testigo en localStorage, el diamante se gasta AL ENTRAR y la partida
  // se salda sola en el siguiente arranque, con los puntos que hubiera hecho.
  // Y desde el 26-sep-2026 (MAESTRO-2026-655) el testigo vive hasta que el
  // SERVIDOR contesta, no hasta que se llama a la red: una partida terminada que
  // no llega (corte de red al acabar) se queda aquí, cuenta como jugada y se
  // reenvía sola. Antes pasaba a la cola offline genérica y la siguiente partida
  // le quitaba el hueco (ver partidaPendiente.js).
  const kPartida=()=>`gbh:partida_en_curso:${profile?.id}`;
  const abrirPartida=(modo)=>{ if(profile?.id) lsSet(kPartida(),{fecha:hoyMadrid(),pts:0,modo:modo||null,pagada:Date.now()}); };
  const cerrarPartida=()=>{ try{ if(profile?.id) localStorage.removeItem(kPartida()); }catch{} };
  const anotarPuntos=(pts)=>{ if(!profile?.id) return;
    const t=lsGet(kPartida(),null); if(t) lsSet(kPartida(),{...t,pts:pts||0}); };
  // Una llamada a la RPC SIN cola offline, con plazo de 20 s: una petición que
  // nunca contestaba dejaba `registrandoRef` en true para siempre
  const enviarPartida=async(t)=>clasificarRespuesta(await Promise.race([
    sbDirect("POST","rpc/registrar_partida_juego",{p_profile_id:profile.id,p_puntos:Math.max(0,t.pts||0),p_modo:t.modo||null}),
    new Promise(r=>setTimeout(()=>r(undefined),20000))]));
  // Antes de REENVIAR una partida terminada: ¿llegó y solo se perdió la respuesta?
  // null = no se sabe (sin red): entonces tampoco se reenvía
  const yaGuardada=async(t)=>{
    const filas=await sbReq("GET",`juego_partidas?profile_id=eq.${profile.id}&fecha=eq.${t.fecha}&origen=eq.partida&select=puntos,created_at`);
    return Array.isArray(filas)?yaEstaEnElServidor(filas,t):null;
  };
  // Lo que se hace con la respuesta del servidor. true = la partida está saldada
  // (grabada o rechazada); false = sigue pendiente y el testigo se queda.
  const aplicarRespuesta=({estado,res})=>{
    if(estado==="ok"){
      cerrarPartida();
      ultimoRegistroRef.current=Date.now(); setEsperaJugar(segundosDeEspera());
      setPtsHoy(res.puntos_hoy||0);
      setPtsSemana(res.puntos_semana||0);
      setPartidasRestantes(res.partidas_restantes!=null?res.partidas_restantes:0);
      return true;
    }
    if(estado==="rechazo"){
      // Rechazo definitivo del servidor: no hay partida que reintentar
      cerrarPartida();
      console.warn("registrar_partida_juego rechazó la partida:",res);
      devolverDiamante();
      showT(MOTIVO_RECHAZO[res.error]||{icon:"🤔",title:"El servidor no ha aceptado la partida",sub:tx("Motivo: {m}. Te devolvemos el diamante.",{m:res.error||"?"})});
      if(res.error==="limite_diario_alcanzado") setPartidasRestantes(0);
      return true;
    }
    return false;
  };
  // Se ejecuta antes de leer el contador diario, al volver a primer plano y al
  // volver la red: si quedó una partida sin saldar, se envía ya. Si era de un día
  // anterior, el cupo de aquel día ya caducó y solo se limpia el testigo — no se
  // le roba una partida de hoy.
  const saldarPartidaHuerfana=async()=>{
    // Una partida VIVA no es huérfana. Si esto se disparaba a mitad de juego (al
    // volver a abrir la zona, por ejemplo) registraba la partida con los puntos
    // de ese instante y luego el fin de partida registraba OTRA: dos partidas
    // gastadas por una sola jugada.
    if(partidaEnCursoRef.current||registrandoRef.current) return;
    const t=lsGet(kPartida(),null); if(!t) return;
    if(t.fecha!==hoyMadrid()){ cerrarPartida(); return; }
    registrandoRef.current=true;
    try{
      if(t.terminada){
        const ya=await yaGuardada(t);
        if(ya===null) return;                          // sin red: sigue pendiente
        if(ya){ cerrarPartida(); return; }             // llegó; solo se perdió la respuesta
      }
      const r=await enviarPartida(t);
      if(aplicarRespuesta(r)&&r.estado==="ok"&&t.terminada)
        showT({icon:"✅",title:"Partida guardada",sub:`Tus ${t.pts||0} pts ya están en el marcador.`});
    }catch{}
    finally{ registrandoRef.current=false; }
  };
  const saldarRef=useRef(null); saldarRef.current=saldarPartidaHuerfana;
  useEffect(()=>{
    if(!profile?.id) return;
    const reintentar=()=>{ if(!document.hidden&&lsGet(kPartida(),null)) saldarRef.current&&saldarRef.current(); };
    document.addEventListener("visibilitychange",reintentar);
    window.addEventListener("online",reintentar);
    window.addEventListener("pageshow",reintentar);   // iOS: al restaurar desde bfcache
    return ()=>{ document.removeEventListener("visibilitychange",reintentar);
      window.removeEventListener("online",reintentar); window.removeEventListener("pageshow",reintentar); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);

  const pagarYJugar=(modo)=>{
    if(partidasRestantes<=0||!partidasListas) return;
    // Nada se cobra hasta saber que el servidor va a aceptar la partida
    if(registrandoRef.current){ sfx("error"); showT({icon:"⏳",title:"Guardando la partida anterior",sub:"Un momento y podrás jugar la siguiente."}); return; }
    // Ni hasta que la anterior esté en el servidor: si no, la nueva le quitaría el hueco
    const pend=lsGet(kPartida(),null);
    if(esPendienteDeHoy(pend,hoyMadrid(),partidaEnCursoRef.current)){
      sfx("error"); saldarPartidaHuerfana();
      showT({icon:"📡",title:"Guardando tu partida anterior",sub:`Tus ${pend.pts||0} pts aún no han llegado al servidor. Se envían solos en cuanto haya conexión; después podrás jugar.`});
      return;
    }
    const falta=segundosDeEspera();
    if(falta>0){ setEsperaJugar(falta); sfx("error"); showT({icon:"⏳",title:`Siguiente partida en ${falta} s`,sub:"El servidor pide 30 segundos entre partidas; así no se pierde ningún diamante."}); return; }
    const g=profile?.gems||0;
    // Antes, sin diamantes, el botón no hacía NADA: parecía una avería
    if(g<1){ sfx("error"); showT({icon:"💎",title:"Sin diamantes",sub:"Cada partida cuesta 1 💎. Los consigues con las misiones diarias, el quiz y la ruleta."}); return; }
    setProfile(p=>p?{...p,gems:(p.gems||0)-1}:p);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{gems:g-1});
    setPartidasRestantes(r=>Math.max(0,r-1));
    partidaEnCursoRef.current=true;
    abrirPartida(modo);      // el diamante ya está gastado: no hay vuelta atrás
    arrancarJuegoRef.current&&arrancarJuegoRef.current();
  };
  // Mensajes para cada rechazo DEFINITIVO del servidor (la RPC contesta ok:false).
  // Un rechazo no es un corte de red: la partida no existe, no se reintenta y el
  // diamante se devuelve. Antes todo caía en «No hemos podido confirmar…», que se
  // leía como una avería y se quedaba con el diamante.
  const MOTIVO_RECHAZO={
    limite_diario_alcanzado:{icon:"🌙",title:"Ya has jugado las 3 partidas de hoy",sub:"Te devolvemos el diamante. Mañana hay más."},
    demasiado_rapido:{icon:"⏳",title:"Partida demasiado seguida",sub:"El servidor pide 30 s entre partidas. Te devolvemos el diamante."},
    puntos_fuera_de_rango:{icon:"🤔",title:"Marcador no válido",sub:`El servidor no acepta más de ${TOPE_PUNTOS} puntos por partida. Te devolvemos el diamante.`},
    perfil_no_encontrado:{icon:"👤",title:"Cuenta no encontrada",sub:"Vuelve a entrar en la app. Te devolvemos el diamante."},
  };
  const devolverDiamante=()=>{ if(!profile?.id) return;
    const g=(profile?.gems||0)+1;
    setProfile(p=>p?{...p,gems:(p.gems||0)+1}:p);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{gems:g});
  };
  const finPartida=async(pts)=>{ if(!profile?.id) return;
    if(registrandoRef.current) return;      // el fin de partida y la ✕ pueden dispararse a la vez
    registrandoRef.current=true;
    partidaEnCursoRef.current=false;
    const puntos=Math.max(0,Math.round(Number(pts)||0));
    // El testigo queda TERMINADO con sus puntos ANTES de tocar la red, y no se
    // cierra hasta que el servidor conteste (aplicarRespuesta)
    const t={...(lsGet(kPartida(),null)||{fecha:hoyMadrid(),modo:null}),pts:puntos,terminada:true};
    lsSet(kPartida(),t);
    try{
      const r=await enviarPartida(t);
      if(aplicarRespuesta(r)){ if(r.estado==="rechazo") await cargarPartidasHoy(); }
      else{
        // Sin respuesta (corte de red, 5xx o plazo agotado). Antes la partida
        // pasaba a la cola genérica y al releer el contador la app ofrecía otra
        // que le quitaba el hueco. Ahora se queda en el testigo, cuenta como
        // jugada y se reenvía sola al volver a primer plano o la conexión.
        console.warn("registrar_partida_juego no confirmó:",r);
        showT({icon:"📡",title:"Partida pendiente de guardar",
          sub:`Tus ${puntos} pts no se pierden: se envían solos en cuanto haya conexión.`});
        setTimeout(()=>saldarRef.current&&saldarRef.current(),15000);   // un corte breve no cambia `online`
      }
    }catch(e){
      console.warn("registrar_partida_juego falló:",e);
      showT({icon:"📡",title:"Partida pendiente de guardar",
        sub:`Tus ${puntos} pts no se pierden: se envían solos en cuanto haya conexión.`});
    }finally{
      registrandoRef.current=false;
    }
  };
  const fn=profile?.name?.split(" ")[0]||"";

  const chartData=useMemo(()=>{
    if(weights.length<2)return weights.map(w=>({...w,ma:w.weight}));
    return weights.map((w,i)=>{const win=weights.slice(Math.max(0,i-3),i+1);return{...w,ma:parseFloat((win.reduce((a,b)=>a+b.weight,0)/win.length).toFixed(2))};});
  },[weights]);


  // ─── Receta diaria — selección determinista por fecha ───────────────────────
  // Lo que ESTE paciente puede comer (28-sep-2026): la del día era la misma para
  // todos y su cambio con gemas daba cada día las MISMAS tres a todo el mundo,
  // sin mirar alergias ni dieta. Mismas fuentes que el cambio de receta del plan
  // (src/cambioReceta.js): la lista del servidor (plan_json.cambio_receta), los
  // rechazados de patient_config.notas y las descartadas 🗑️.
  const restriccionesReceta = async () => {
    // De temporada y de las categorías generales (13-oct-2026, MAESTRO-2026-909).
    const temporada = { estacion: estacionDe(new Date()), categorias: new Set(CATEGORIAS_GENERALES) };
    if(!profile?.id) return { permitidas:null, rechazada:()=>false, descartadas:new Set(), ...temporada };
    const [pl, cf] = await Promise.all([
      sbReq("GET", `weekly_plans?profile_id=eq.${profile.id}&select=fecha_gen,cambio_receta:plan_json->cambio_receta&order=fecha_gen.desc.nullslast&limit=12`),
      sbReq("GET", `patient_config?profile_id=eq.${profile.id}&select=notas&limit=1`),
    ]);
    const planesR = (Array.isArray(pl)?pl:[]).map(p=>({ fecha_gen:p.fecha_gen, plan_json:{ cambio_receta:p.cambio_receta } }));
    const pref = interpretarRechazados(Array.isArray(cf)&&cf[0] ? cf[0].notas : '');
    return {
      permitidas: permitidasTodas(planesR),
      rechazada:  (r)=>recetaRechazadaJS(r, pref),
      descartadas:new Set((descartadas||[]).map(x=>normNombreCambio(x.nombre||''))),
      ...temporada,
    };
  };
  // Carga inicial del día — gratis
  const fetchDailyRecipe = async () => {
    const todayKey = toKey();
    // Prioridad 1: receta cambiada hoy (refresh)
    const current = lsGet(`gbh:recipe:current:${todayKey}`, null);
    if(current && !current._translated){ setDailyRecipe(normalizeRecipe(current)); return; }
    // Prioridad 2: receta del día en caché
    const cached = lsGet(`gbh:recipe:${todayKey}`, null);
    // Se guarda siempre en español y se traduce al pintar; las que quedaron en inglés de antes (_translated) se vuelven a pedir.
    if(cached && !cached._translated){ setDailyRecipe(normalizeRecipe(cached)); return; }
    setRecipeLoading(true);
    try {
      const d = new Date();
      const dayOfYear = Math.floor((d - new Date(d.getFullYear(),0,0)) / 86400000);
      // Rota entre TODAS las de las dos categorías generales (12-oct-2026, PEND-2026-376): era «% 472»,
      // el tamaño del recetario en mayo, y las añadidas después nunca salían. Las categorías propias
      // (Intra-entreno, Post-entreno) quedan fuera a propósito: solo las recibe quien las tiene en su
      // pauta (MAESTRO-2026-716 y -908). El total lo da Content-Range; sin él, el 472 de antes.
      // Y solo las de TEMPORADA (13-oct-2026, MAESTRO-2026-909): `temporadas` nula (todo el año) o con
      // la estación de hoy. Si esa cuenta falla (sin la columna, o sin red), la de antes, sin estación.
      const GENERALES = "categoria=in." + encodeURIComponent('("Comida/Cena","Desayuno/Almuerzo/Merienda")');
      const TEMPORADA = "&or=" + encodeURIComponent(`(temporadas.is.null,temporadas.cs.{${estacionDe(d)}})`);
      let filtro = GENERALES + TEMPORADA;
      let cuenta = await sbPagina(`recipes?${filtro}&select=id_receta&limit=1`);
      if(!cuenta){ filtro = GENERALES; cuenta = await sbPagina(`recipes?${filtro}&select=id_receta&limit=1`); }
      const offset = (dayOfYear * 7 + d.getFullYear()) % (cuenta?.total > 0 ? cuenta.total : 472);
      const r = await sbReq("GET", `recipes?${filtro}&select=*&order=id_receta.asc&limit=1&offset=${offset}`);
      let base = r?.length ? normalizeRecipe(r[0]) : null;
      // La del día, salvo que este paciente no pueda comerla: entonces otra, fija
      // para todo el día, entre las que sí puede. Sin restricciones legibles
      // (sin red), la de siempre.
      try{
        const restr = await restriccionesReceta();
        if(base && !puedeComer(base, restr)){
          base = recetaDelDiaFija({ recetas: await cargarTodasRecetas(), clave: todayKey, ...restr });
        }
      }catch(e){ console.warn("fetchDailyRecipe (restricciones):", e); }
      if(base){
        const recipe = base;
        lsSet(`gbh:recipe:${todayKey}`, recipe);
        setDailyRecipe(recipe);
      }
    } catch(e){ console.warn("fetchDailyRecipe:", e); }
    setRecipeLoading(false);
  };

  // Normaliza los campos de la receta (Supabase puede devolver nombre_receta o nombre)
  const normalizeRecipe = (r) => ({
    ...r,
    nombre:      r.nombre       || r.nombre_receta  || r.Nombre_Receta  || "",
    tipo:        r.tipo         || r.Tipo            || "",
    ingredientes:r.ingredientes || r.Ingredientes    || "",
    instrucciones:r.instrucciones||r.Instrucciones   || "",
    calorias:    r.calorias     || r.Calorias_Totales|| r.calorias_totales || 0,
    proteinas_g: r.proteinas_g  || r.Proteinas_g     || 0,
    hidratos_g:  r.hidratos_g   || r.Hidratos_g      || 0,
    grasas_g:    r.grasas_g     || r.Grasas_g        || 0,
    raciones:    parseInt(r.raciones || r.Raciones || 1) || 1,
    id_receta:   r.id_receta    || r.ID_Receta        || r.id || "",
  });

  // ── Recetario completo: categorías (7 tipos de plato + desayunos) ──
  const CATS_COMPLETO = [
    {id:"desayuno",   es:"Desayunos",     en:"Breakfasts",  icon:"🥣", color:"#FFD54F", filtro:"categoria=eq."+encodeURIComponent("Desayuno/Almuerzo/Merienda"), match:r=>r.categoria==="Desayuno/Almuerzo/Merienda"},
    {id:"carne",      es:"Carnes",        en:"Meat",        icon:"🥩", color:"#E57373", filtro:"tipo=eq.Carne", match:r=>r.tipo==="Carne"},
    {id:"pescado",    es:"Pescados",      en:"Fish",        icon:"🐟", color:T.platos, filtro:"tipo=eq.Pescado", match:r=>r.tipo==="Pescado"},
    {id:"vegetariana",es:"Vegetariano",   en:"Vegetarian",  icon:"🥦", color:"#81C784", filtro:"tipo=eq.Vegetariana", match:r=>r.tipo==="Vegetariana"},
    {id:"vegana",     es:"Vegano",        en:"Vegan",       icon:"🌱", color:"#A5D6A7", filtro:"tipo=eq.Vegana", match:r=>r.tipo==="Vegana"},
    {id:"postre",     es:"Postres",       en:"Desserts",    icon:"🍰", color:"#F06292", filtro:"tipo=eq.Postre", match:r=>r.tipo==="Postre"},
    {id:"sopa",       es:"Sopas y cremas",en:"Soups",       icon:"🍲", color:"#FFB74D", filtro:"tipo=eq."+encodeURIComponent("Sopa/Crema"), match:r=>r.tipo==="Sopa/Crema"},
    {id:"ensalada",   es:"Ensaladas",     en:"Salads",      icon:"🥗", color:"#AED581", filtro:"tipo=eq.Ensalada", match:r=>r.tipo==="Ensalada"},
  ];
  const abrirCategoriaCompleta = async (cat) => {
    setCompletoCat(cat);
    if(completoCacheRef.current[cat.id]){ setCompletoRecipes(completoCacheRef.current[cat.id]); return; }
    // Si el recetario entero ya está en memoria, la categoría sale de ahí al instante (anexo 5 de MAESTRO-2026-1685)
    const mem = recetarioEnMemoria();
    if(mem){
      const norm = ordenPorKcal(mem.filter(cat.match)).map(normalizeRecipe);
      completoCacheRef.current[cat.id] = norm; setCompletoRecipes(norm); return;
    }
    setCompletoLoading(true); setCompletoRecipes([]);
    try{
      // entera (con limit=300, Desayunos escondía 59) y LIGERA: sin instrucciones, que se piden al abrir la tarjeta
      const data = await sbLeerTodo(`recipes?${cat.filtro}&select=${CAMPOS_LISTA_RECETAS}&order=calorias.asc,id_receta.asc`);
      const norm = (data||[]).map(r=>{ const n = normalizeRecipe(r); delete n.instrucciones; return n; });
      if(Array.isArray(data)) completoCacheRef.current[cat.id] = norm;   // si falla, se reintenta al volver a abrirla
      setCompletoRecipes(norm);
    }catch(e){ setCompletoRecipes([]); }
    finally{ setCompletoLoading(false); }
  };

  // ── Buscador por ingrediente ─────────────────────────────────────────────
  // Normaliza tildes y mayúsculas: "platano" encuentra "plátano", "Pollo"→"pollo".
  const normTxt = (s)=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  // Carga TODO el recetario una sola vez y lo cachea en memoria; las búsquedas
  // posteriores filtran en local (instantáneo, sin más peticiones a Supabase).
  const cargarTodasRecetas = async ()=>{
    if(todasRecetasRef.current) return todasRecetasRef.current;
    // Si ya hay una descarga en curso, reutilizarla: sin esto, cada tecla
    // durante la primera búsqueda lanzaba un fetch paralelo y el que resolvía
    // el último machacaba los resultados de la consulta más reciente
    // (bug "440 recetas con Canela": eran los resultados de "Ca").
    if(todasRecetasPromiseRef.current) return todasRecetasPromiseRef.current;
    todasRecetasPromiseRef.current = (async ()=>{
      try{
        const data = await leerRecetarioCompleto();
        const norm = ordenPorKcal(data).map(normalizeRecipe);
        if(Array.isArray(data)) todasRecetasRef.current = norm;   // si falla, el siguiente intento vuelve a pedirlo
        return norm;
      } finally {
        todasRecetasPromiseRef.current = null;
      }
    })();
    return todasRecetasPromiseRef.current;
  };
  // Filtra por ingrediente (y nombre del plato). Maneja plurales españoles:
  // "lentejas" también encuentra "lenteja", "pollos"→"pollo".
  // En inglés, además: el ingrediente por su nombre inglés y los platos cuyo nombre inglés lo contiene (`nombresEn`).
  const filtrarPorIngrediente = (recetas, texto, nombresEn)=>{
    const q = normTxt(texto.trim());
    if(q.length<2) return null;
    const terminos=[q];
    if(q.endsWith("es")&&q.length>4) terminos.push(q.slice(0,-2));
    if(q.endsWith("s") &&q.length>3) terminos.push(q.slice(0,-1));
    terminos.push(...terminosEs(texto));
    return recetas.filter(r=>{
      if(nombresEn?.size && nombresEn.has(claveNombre(r.nombre))) return true;
      const campo = normTxt((r.ingredientes||"")+" "+(r.nombre||""));
      return terminos.some(t=>campo.includes(t));
    });
  };
  const buscarIngrediente = (texto)=>{
    setBusqTexto(texto);
    if(busqTimerRef.current) clearTimeout(busqTimerRef.current);
    if(normTxt(texto.trim()).length<2){ busqSeqRef.current++; setBusqResults(null); setBusqLoading(false); return; }
    // Token de esta búsqueda: si mientras esperábamos la descarga el usuario
    // siguió tecleando, este cierre queda obsoleto y NO pinta sus resultados.
    const seq = ++busqSeqRef.current;
    // La primera búsqueda descarga el recetario (con indicador); las demás son locales.
    busqTimerRef.current = setTimeout(async ()=>{
      try{
        if(!todasRecetasRef.current) setBusqLoading(true);
        const qEn = lang==="en" ? texto.trim().replace(/[^\p{L}\d -]/gu,"") : "";
        // Cada palabra por separado: «lentil soup» encuentra «Soup of Lentils».
        const palabras = qEn.split(/\s+/).map(w=>w.length>3?w.replace(/(ies|s)$/,""):w).filter(w=>w.length>1).slice(0,5).map(w=>`nombre.ilike.*${w}*`).join(",");
        const [todas, enIngles] = await Promise.all([cargarTodasRecetas(),
          !palabras ? null : sbReq("GET",`recipes_i18n?lang=eq.en&and=${encodeURIComponent(`(${palabras})`)}&select=clave&limit=1000`).catch(()=>null)]);
        if(seq !== busqSeqRef.current) return; // llegó tarde: descartar
        setBusqResults(filtrarPorIngrediente(todas, texto, new Set((enIngles||[]).map(x=>x.clave))));
      }catch(e){ if(seq === busqSeqRef.current) setBusqResults([]); }
      finally{ if(seq === busqSeqRef.current) setBusqLoading(false); }
    }, todasRecetasRef.current?150:0);
  };

  // Refresca la receta — cuesta 10💎, máximo 3 veces al día
  const refreshRecipe = async () => {
    // Bloqueo síncrono inmediato — evita doble tap
    if(refreshingRef.current) return;
    refreshingRef.current = true;

    const todayKey = toKey();
    const used = lsGet(`gbh:recipe:refreshes:${todayKey}`, 0);
    if(used >= 3){
      showT({icon:"🚫",
        title:lang==="en"?"No more changes":"Sin refrescos",
        sub:lang==="en"?"Max 3 changes/day. Come back tomorrow!":"Máximo 3 cambios por día. ¡Vuelve mañana!"});
      refreshingRef.current = false; return;
    }
    // Durante la semana de prueba el cambio es GRATIS (tutorial §B3: invita la casa)
    const enTrialR = profile?.plan==='standard' && profile?.trial_ends_at && Date.parse(profile.trial_ends_at)>Date.now();
    if(!enTrialR && gems < 10){
      showT({icon:"💎",title:t("insufficientGems"),sub:t("needGemsRecipe")});
      refreshingRef.current = false; return;
    }
    setRecipeLoading(true);

    // ── Qué receta sale (28-sep-2026): al AZAR entre las que este paciente puede
    //    comer, sin repetir las enseñadas hoy. Antes salía de la fecha y del
    //    número de cambio: las mismas tres para todo el mundo, sin mirar
    //    alergias. Se elige ANTES de cobrar: si no hay ninguna, no se cobra.
    const vistasKey = `gbh:recipe:vistas:${todayKey}`;
    const vistas = new Set((lsGet(vistasKey, [])||[]).map(String));
    if(dailyRecipe?.id_receta) vistas.add(String(dailyRecipe.id_receta));
    let elegida = null;
    try{
      const [todas, restr] = await Promise.all([cargarTodasRecetas(), restriccionesReceta()]);
      elegida = recetaDelDiaAlAzar({ recetas: todas, ...restr, excluir: vistas });
    }catch(e){ console.warn("refreshRecipe:", e); }
    if(!elegida){
      setRecipeLoading(false);
      showT({icon:"🚫",title:lang==="en"?"No alternative":"Sin alternativa",
        sub:lang==="en"?"No other recipe available right now":"Ahora no hay otra receta disponible"});
      refreshingRef.current = false; return;
    }

    // Descontar gemas (0 en trial) y mostrar loading inmediatamente
    const newGems = enTrialR ? gems : gems - 10;
    const updP = {...profile, gems: newGems};
    setProfile(updP); lsSet(`gbh:p:${profile.id}`, updP);
    setDailyRecipe(null);

    // Guardar conteo y persistir gemas en background
    const newUsed = used + 1;
    lsSet(`gbh:recipe:refreshes:${todayKey}`, newUsed);
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:todayKey,recipe_refreshes:newUsed});
    setRecipeRefreshes(newUsed);
    if(!enTrialR) sbReq("PATCH", `profiles?id=eq.${profile.id}`, {gems: newGems}); // fire & forget

    try {
      sfx("recipe");
      const recipe = normalizeRecipe(elegida);
      lsSet(`gbh:recipe:current:${todayKey}`, recipe);
      lsSet(vistasKey, [...vistas, String(elegida.id_receta)]);
      setDailyRecipe(recipe);
      const left = 3 - newUsed;
      showT({icon:"🍰",
        title:lang==="en"?"New recipe!":"¡Nueva receta!",
        sub:lang==="en"
          ?`-10 💎 · ${left>0?left+" change"+(left>1?"s":"")+" left today":"No more changes today"}`
          :`-10 💎 · ${left>0?left+" cambio"+(left>1?"s":"")+" más hoy":"Sin más cambios hoy"}`
      });
    } catch(e){ console.warn("refreshRecipe:",e); }
    setRecipeLoading(false);
    refreshingRef.current = false;
  };

    // ─── Restaurar datos desde Supabase cuando localStorage está vacío ─────────
  // Se llama cuando el perfil existe en Supabase pero los datos locales faltan.
  // Esto protege contra: borrar caché, cambio de dispositivo, navegador nuevo.
  const restoreFromServer = async (profileId) => {
    try {
      // 1. Restaurar logs diarios
      const remoteLogs = await sbReq("GET", `daily_logs?profile_id=eq.${profileId}&select=*&order=log_date.asc&limit=365`);
      if (remoteLogs?.length) {
        const mapped = remoteLogs.map(r => ({
          profile_id: r.profile_id,
          date: r.log_date || r.date,
          diet: r.diet_followed ?? r.diet ?? false,
          steps: r.steps_done ?? r.steps ?? false,
          hydration: r.hydration_done ?? r.hydration ?? false,
          sleep: r.sleep_done ?? r.sleep ?? false,
          sc: r.sc || 0,
          quiz_done: r.quiz_done ?? false,
          ruleta_done: r.ruleta_done ?? false,
          recipe_refreshes: r.recipe_refreshes ?? null,
          meals: r.meals_log ?? {},
          note: r.day_note ?? "",
        }));
        lsSet(`gbh:logs:${profileId}`, mapped);
        setLogs([...mapped]); // spread para forzar nueva referencia
        // Restaurar tlog del día
        const hoy = toKey();
        const logHoy = mapped.find(l => l.date === hoy);
        if(logHoy){
          setTLog({diet:!!logHoy.diet, steps:!!logHoy.steps, hydration:!!logHoy.hydration, sleep:!!logHoy.sleep});
          setSteps(logHoy.sc||0);
          // Quiz y ruleta del día
          if(logHoy.quiz_done){
            lsSet(`gbh:quiz:${profileId}:${hoy}`, true);
            setQuizDone(true);
          }
          if(logHoy.ruleta_done){
            lsSet(`gbh:ruleta:${profileId}:${hoy}`, true);
            setRuletaDone(true);
          }
          if(logHoy.recipe_refreshes!=null){
            lsSet(`gbh:recipe:refreshes:${hoy}`, logHoy.recipe_refreshes);
            setRecipeRefreshes(logHoy.recipe_refreshes);
          }
        }
      }
      // 2. Restaurar historial de peso
      const remoteWeights = await sbReq("GET", `weight_logs?profile_id=eq.${profileId}&select=*&order=log_date.asc`);
      if (remoteWeights?.length) {
        const mappedW = remoteWeights.map((r,i) => ({
          date: r.log_date || r.date,
          weight: r.weight_kg ?? r.weight,
          isInitial: i === 0,
        }));
        lsSet(`gbh:weights:${profileId}`, mappedW);
        setWeights([...mappedW]);
      }
      // 3. Restaurar logros
      const remoteAch = await sbReq("GET", `achievements?profile_id=eq.${profileId}&select=badge_id`);
      if (remoteAch?.length) {
        const badgeIds = remoteAch.map(r => r.badge_id);
        lsSet(`gbh:badges:${profileId}`, badgeIds);
        setBadges([...badgeIds]);
      }
      // 4. Restaurar perfil completo (foto, xp, gems, plan, streak...)
      const remoteProfile = await sbReq("GET", `profiles?id=eq.${profileId}&select=*&limit=1`);
      // ── RECONCILIACIÓN: el perfil existe en el móvil pero NO en Supabase ──
      // (usuarios que se registraron mientras faltaban columnas por migrar y
      //  cuya alta encolada se descartó). Se re-crea desde la copia local y se
      //  re-suben el peso y el día de hoy para no perder al paciente.
      if(Array.isArray(remoteProfile) && remoteProfile.length===0){
        const localP = lsGet(`gbh:p:${profileId}`, null);
        // GUARDA anti-duplicados: si ya existe una fila con este email (p. ej.
        // "split-brain" tras un login en dispositivo nuevo), NO re-crear un
        // perfil vacío. Solo re-crear si el email de verdad no existe.
        const _dupChk = (localP?.id && localP?.email)
          ? await sbReq("GET", `profiles?email=eq.${encodeURIComponent(localP.email)}&select=id&limit=1`).catch(()=>null)
          : null;
        const _emailLibre = !(Array.isArray(_dupChk) && _dupChk.length);
        if(localP?.id && localP?.email && _emailLibre){
          console.warn("[reconciliación] perfil ausente en Supabase — re-creando:", localP.email);
          const {plan:_pl, trial_ends_at:_tr, plan_until:_pu, ...sinTrial} = localP;
          const nucleo = {id:localP.id, name:localP.name, email:localP.email,
                          auth_id:localP.auth_id||null, xp:localP.xp||0,
                          gems:localP.gems||0, shields:localP.shields||0};
          for(const intento of [localP, sinTrial, nucleo]){
            const r = await sbDirect("POST", "profiles", intento);
            if(r.ok){
              // re-subir lo esencial que tenga el dispositivo
              const pesos = lsGet(`gbh:weights:${profileId}`, []);
              const ultimo = pesos[pesos.length-1];
              if(ultimo?.weight_kg && ultimo?.log_date){
                sbDirect("POST","weight_logs?on_conflict=profile_id,log_date",
                  {profile_id:profileId, weight_kg:ultimo.weight_kg, log_date:ultimo.log_date});
              }
              const logsLoc = lsGet(`gbh:logs:${profileId}`, []);
              const hoyR = toKey();
              const logHoyR = logsLoc.find(l=>l.date===hoyR);
              if(logHoyR){
                sbDirect("POST","daily_logs?on_conflict=profile_id,log_date",
                  {profile_id:profileId, log_date:hoyR,
                   diet_followed:!!logHoyR.diet, steps_done:!!logHoyR.steps,
                   hydration_done:!!logHoyR.hydration, sleep_done:!!logHoyR.sleep,
                   sc:logHoyR.sc||0});
              }
              const ws = lsGet(WSTATE_KEY(profileId), null);
              if(ws) sbDirect("PATCH", `profiles?id=eq.${profileId}`, {weekly_state:ws});
              break;
            }
            if(r.status===0) break; // sin red: lo reintentará el próximo arranque
          }
        }
      }
      if(remoteProfile?.length){
        const rp = remoteProfile[0];
        const localP = lsGet(`gbh:p:${profileId}`, {});
        // Recalcular racha desde los logs restaurados si Supabase tiene streak=0 o null
        let streakVal = rp.streak || 0;
        if(streakVal === 0 && remoteLogs?.length){
          const mappedForStreak = remoteLogs.map(r=>({date:r.log_date||r.date, diet:r.diet_followed??r.diet??false}));
          const d=new Date(); let s=0;
          while(true){
            const key=toKey(d);
            if(mappedForStreak.find(x=>x.date===key&&x.diet)){s++;d.setDate(d.getDate()-1);}
            else break;
          }
          streakVal = s;
          // Actualizar en Supabase si calculamos uno mayor
          if(s>0) sbReq("PATCH",`profiles?id=eq.${profileId}`,{streak:s});
        }
        const merged = { ...localP, ...rp, streak: streakVal };
        lsSet(`gbh:p:${profileId}`, merged);
        setProfile({...merged});
        _activeProfileId = profileId;  // cola de sincronización scoped a este usuario
        migrateQueue(profileId);       // migrar la cola global antigua (una vez)
        // ── Restaurar estado semanal (desafíos, cofres, XP semanal, calculadora) ──
        // Es lo que evita el farmeo de gemas tras borrar caché.
        try{
          const ws = rp.weekly_state || {};
          lsSet(WSTATE_KEY(profileId), ws);
          const {w:wNow, y:yNow} = getISOWeek();
          const wk = `${yNow}:${wNow}`;
          if(Array.isArray(ws.challenges?.[wk])){
            lsSet(`gbh:challenges:${yNow}:${wNow}`, ws.challenges[wk]);
            setClaimedChallenges([...ws.challenges[wk]]);
          }
          if(ws.weekChest?.[wk]) lsSet(`gbh:weekChest:${yNow}:${wNow}`, true);
          if(ws.weekXP?.[wk]!=null){
            const localXP = lsGet(`gbh:weekXP:${yNow}:${wNow}`, 0);
            lsSet(`gbh:weekXP:${yNow}:${wNow}`, Math.max(localXP, ws.weekXP[wk]));
          }
          if(ws.chestStreakLast!=null){
            const localChest = lsGet("gbh:chestLastOpened", 0);
            lsSet("gbh:chestLastOpened", Math.max(localChest||0, ws.chestStreakLast));
            setChestOpened(Math.max(localChest||0, ws.chestStreakLast));
          }
          // ── El objetivo calórico: `calc` es una CACHÉ, no la verdad ──────
          // Quien MANDA es profiles.target_kcal — es el valor que la
          // calculadora escribe en su propio PATCH y el mismo que va a
          // patient_config.kcal_objetivo, que es de donde el generador saca
          // las kcal de la programación. weekly_state, en cambio, se reescribe
          // ENTERO desde la caché local de cada dispositivo (mergeWeeklyState +
          // patchWeeklyState, last-write-wins): basta con que un móvil que no
          // ha entrado desde el último cálculo sume XP para que resucite el
          // `calc` viejo. Pasó de verdad (7-sep-2026, MAESTRO-2026-457): la
          // pantalla Objetivo enseñaba 3.152 kcal del 4-jul mientras el
          // generador servía programaciones de 1.806 kcal del 18-ago, y el
          // paciente creía que el fallo estaba en el generador.
          // Regla: solo se restaura el `calc` cuyo target sigue coincidiendo
          // con el del perfil. Si no coincide ninguno, se vacía y la pantalla
          // pide recalcular (con el formulario ya pre-rellenado desde el
          // perfil) en vez de enseñar un número que contradice al plan.
          // El historial completo y fiable vive en `calorie_targets`.
          const objPerfil = Number(rp?.target_kcal);
          if(Number.isFinite(objPerfil) && objPerfil > 0){
            const vigente = (c) => !!c && Number(c.target) === objPerfil;
            if(vigente(ws.calc)) lsSet(`gbh:calc:saved:${profileId}`, ws.calc);
            else if(!vigente(lsGet(`gbh:calc:saved:${profileId}`, null)))
              lsSet(`gbh:calc:saved:${profileId}`, null);
          } else if(ws.calc) lsSet(`gbh:calc:saved:${profileId}`, ws.calc);
        }catch(e){ console.warn("weekly_state restore:", e); }
        // ── Recetario personal: restaurarlo TAMBIÉN en el auto-login ──
        // (antes solo se sincronizaba en el login manual, así que tras borrar
        //  caché el recetario aparecía vacío aunque las recetas estuvieran
        //  guardadas en Supabase)
        sbReq("GET",`saved_recipes?profile_id=eq.${profileId}&select=*&order=saved_at.desc`).then(remote=>{
          if(remote?.length){
            lsSet(`gbh:saved_recipes:${profileId}`, remote);
            setSavedRecipes(remote);
          }
        });
        // Descartadas: un [] remoto SÍ es fiable (el paciente pudo restaurar
        // en otro dispositivo), así que se acepta siempre que sea array.
        sbReq("GET",`discarded_recipes?profile_id=eq.${profileId}&select=recipe_id,nombre`).then(remote=>{
          if(Array.isArray(remote)){
            lsSet(`gbh:discarded:${profileId}`, remote);
            setDescartadas(remote);
          }
        });
        if(rp.avatar_b64){
          setUserPhoto(rp.avatar_b64);
          lsSet("gbh:userPhoto", rp.avatar_b64);
        }
      }
    } catch(e) {
      console.warn("restoreFromServer error:", e);
    }
  };

  const loadP=useCallback(async(p)=>{
    setProfile(p);
    // ── Refrescar SIEMPRE desde Supabase los campos que controla el nutricionista
    if(navigator.onLine){
      try{
        const fresh=await sbReq("GET",`profiles?id=eq.${p.id}&select=plan,gems,xp,shields,streak,name,target_kcal,avatar_b64,bo_nombre,bo_color,bo_equipados,bo_personalidad,trial_ends_at,plan_until,meta_racha,pausa_desde,pausa_hasta,pausas_hist&limit=1`);
        if(fresh&&fresh.length){
          const f=fresh[0];
          const merged={
            ...p,
            plan:       f.plan ?? p.plan,
            gems:       (f.gems ?? p.gems),
            xp:         (f.xp ?? p.xp),
            shields:    (f.shields ?? p.shields),
            streak:     (f.streak ?? p.streak),
            name:       f.name || p.name,
            target_kcal:f.target_kcal ?? p.target_kcal,
          };
          setProfile(merged);
          lsSet(`gbh:p:${p.id}`, merged);
          p=merged;
        }
      }catch(e){ /* sin conexión: seguimos con el perfil local */ }
    }
    // Restaurar foto de perfil desde Supabase si existe y no hay una local
    if(p.avatar_b64 && !lsGet("gbh:userPhoto",null)){
      setUserPhoto(p.avatar_b64);
      lsSet("gbh:userPhoto", p.avatar_b64);
    }
    const localLogs = lsGet(`gbh:logs:${p.id}`,[]);
    const localWeights = lsGet(`gbh:weights:${p.id}`,[]);
    // Restaurar desde Supabase solo si NO hay logs locales (primera instalación real)
    if(navigator.onLine && localLogs.length===0){
      await restoreFromServer(p.id);
    }
    const l=lsGet(`gbh:logs:${p.id}`,[]);setLogs(l);
    // tLog: prioridad a la clave del día en localStorage (nunca se pierde)
    const today=toKey();
    const savedTLog=lsGet(`gbh:tlog:${p.id}:${today}`,null);
    if(savedTLog){
      setTLog(savedTLog);
      // Restaurar también el conteo de pasos del log del día
      const t=l.find(x=>x.date===today);
      setSteps(t?.sc||0);
    } else {
      // Fallback: leer del array de logs (compatibilidad hacia atrás)
      const t=l.find(x=>x.date===today);
      if(t){
        const tl={diet:!!t.diet,steps:!!t.steps,hydration:!!t.hydration,sleep:!!t.sleep};
        setTLog(tl);
        lsSet(`gbh:tlog:${p.id}:${today}`,tl); // migrar al nuevo sistema
        setSteps(t.sc||0);
      }
    }
    setWeights(lsGet(`gbh:weights:${p.id}`,[]).sort((a,b)=>a.date>b.date?1:-1));
    setBadges(lsGet(`gbh:badges:${p.id}`,[]) );
    // Exponer UID globalmente para widgets sin acceso a profile (HydrationWidget)
    window.__gbhUID = p.id;
    marcarVisto(p.id);    // actividad real: sesión de paciente establecida (1/día)
    // Sobreescribir estados de día con claves scoped al usuario
    const todayKey2 = toKey();
    setQuizDone(lsGet("gbh:quiz:"+p.id+":"+todayKey2, false));
    setQuizBannerDismissed(lsGet("gbh:quizBanner:"+p.id+":"+todayKey2, false));
    setRuletaDone(lsGet("gbh:ruleta:"+p.id+":"+todayKey2, false));
    setRuletaAutoShown(lsGet("gbh:ruletaSeen:"+p.id+":"+todayKey2, false));
    // Cargar recetas guardadas desde localStorage (con sync Supabase al fondo)
    const localSaved = lsGet(`gbh:saved_recipes:${p.id}`,[]);
    setSavedRecipes(localSaved);
    sbReq("GET",`saved_recipes?profile_id=eq.${p.id}&select=*&order=saved_at.desc`).then(remote=>{
      if(remote?.length){
        lsSet(`gbh:saved_recipes:${p.id}`,remote);
        setSavedRecipes(remote);
      }
    });
    // Descartadas: caché local primero, sync Supabase al fondo (mismo patrón)
    setDescartadas(lsGet(`gbh:discarded:${p.id}`,[]));
    sbReq("GET",`discarded_recipes?profile_id=eq.${p.id}&select=recipe_id,nombre`).then(remote=>{
      if(Array.isArray(remote)){
        lsSet(`gbh:discarded:${p.id}`,remote);
        setDescartadas(remote);
      }
    });
    setWeightBannerDismissed(false);
    setScreen("main");
    fetchDailyRecipe(); // cargar receta del día
    // (El banner de push que se mostraba al 2º día se retiró con las push.
    //  Las claves gbh:notifAsked / gbh:firstOpen quedan huérfanas en el
    //  localStorage de los pacientes antiguos: son inertes, no hay que migrar.)
    // Auto-popup ruleta: mostrar si no se ha visto hoy (scoped a usuario)
    const todayKey = toKey();
    // PIN de acceso: si la cuenta no lo tiene, proponer crearlo (1 vez/día).
    // Ese día la ruleta automática cede el paso para no apilar dos modales.
    // La marca 1/día se graba SOLO cuando el usuario responde (guardar o
    // "Ahora no"), no al mostrar: si la app se cierra sin verlo, reaparece.
    // 4-sep-2026 (Fase 2a del RLS): el modal del PIN es BLOQUEANTE — se pide
    // en cada entrada hasta que exista; la marca diaria ya no lo silencia.
    const pedirPin = !p.pin_set;
    if(pedirPin){ setTimeout(()=>setPinPrompt(true), 700); }
    const alreadySeen  = lsGet("gbh:ruletaSeen:"+p.id+":"+todayKey, false);
    const alreadyDone  = lsGet("gbh:ruleta:"+p.id+":"+todayKey, false);
    if(!pedirPin && !alreadySeen && !alreadyDone){
      setTimeout(()=>setShowRuleta(true), 600);
    }
    // Vaciar cola pendiente al cargar el perfil
    if(navigator.onLine) flushQueue().then(()=>setPendingSync(lsGet(getQueueKey(),[]).length));
  },[]);

  // Detecta si el email ya existe al salir del campo
  // Primero busca en localStorage (sin RLS), luego en Supabase
  const checkEmail = async (email) => {
    if(!email.includes("@")) return;
    const em = email.trim().toLowerCase();
    const seq = ++emailChkSeq.current;
    setAuthErr("");
    // Sistema SIN contraseñas: solo miramos si el email ya tiene cuenta para
    // recuperarla (modo "returning" = entra directo) o es nuevo (pide datos).
    if(emailChkLast.current !== em){ setAPin(""); setPinYaLlego(false); emailChkLast.current = em; }
    const localId = lsGet(`gbh:em:${em}`, null);
    const localP  = localId ? lsGet(`gbh:p:${localId}`, null) : null;
    // Solo confiamos en la copia local si YA sabe si hay PIN (cachés antiguas
    // no traen pin_set → hay que preguntar al servidor igualmente).
    if(localP?.id && typeof localP.pin_set === "boolean"){
      setAName(localP.name || "");
      setAPinNeed(localP.pin_set);
      setAuthMode("returning");
      // 2-oct-2026 (MAESTRO-2026-754): con la sesión obligatoria, un «false» local se
      // vuelve a mirar en el servidor (el PIN puede habérsele creado después), pero SIN
      // pasar por "checking": quitar la tarjeta en el blur se comía el toque de sus botones.
      if(localP.pin_set || !SESION_OBLIGATORIA) return;
      const rs = await sbPinRpc("gbh_buscar_cuenta", { p_email: em });
      if(seq !== emailChkSeq.current) return;
      if(rs && typeof rs==="object" && rs.id && rs.pin_set===true){
        setAPinNeed(true);
        lsSet(`gbh:p:${localP.id}`, {...localP, pin_set:true});
      }
      return;
    }
    setAuthMode("checking");
    // Fase 2b: gbh_buscar_cuenta (id, name, pin_set) en vez de leer profiles con
    // la clave pública; si la RPC no existiera (null) se usa el camino antiguo.
    let r = await sbPinRpc("gbh_buscar_cuenta", { p_email: em });
    r = (r && typeof r==="object" && r.id) ? [r] : (r===null ? await sbReq("GET", `profiles?email=eq.${encodeURIComponent(em)}&select=id,name,pin_set`) : []);
    if(seq !== emailChkSeq.current) return;  // el email cambió mientras tanto
    if(r?.length){
      setAName(r[0].name || "");
      setAPinNeed(!!r[0].pin_set);
      lsSet(`gbh:em:${em}`, r[0].id);
      const prev = lsGet(`gbh:p:${r[0].id}`, null);
      lsSet(`gbh:p:${r[0].id}`, prev ? {...prev, ...r[0]} : r[0]);
      setAuthMode("returning");
    } else if(localP?.id){
      // Sin red pero con copia local antigua: dejamos entrar (comportamiento
      // previo) — el PIN protege el acceso desde dispositivos nuevos con red.
      setAName(localP.name || "");
      setAPinNeed(false);
      setAuthMode("returning");
    } else {
      setAuthMode("new");
    }
  };

  // Guarda el PIN elegido en el modal "Protege tu cuenta" (RPC gbh_set_pin)
  const guardarPin = async () => {
    setPinSetErr("");
    if(!/^\d{4,6}$/.test(pinV1)) { setPinSetErr(t("pinFormat")); return; }
    if(pinV1!==pinV2)             { setPinSetErr(t("pinMismatch")); return; }
    setPinBusy(true);
    const em = (profile?.email||"").trim().toLowerCase();
    const res = await sbPinRpc("gbh_set_pin",{ p_email:em, p_old_pin:null, p_new_pin:pinV1 });
    setPinBusy(false);
    // 'exists' = ya había PIN creado desde otro dispositivo → cuenta protegida
    if(res!=="ok" && res!=="exists"){ setPinSetErr(t("pinSaveErr")); setPinNetFail(true); return; }
    setPinNetFail(false);
    // Fase 2b: con el PIN recién creado, abrir sesión (token) en el mismo acto.
    // Si res==='exists' el PIN tecleado no es el real y la RPC devolverá ok:false:
    // se ignora, la sesión llegará en el siguiente login por PIN.
    if(res==="ok"){
      try{
        const lg = await sbPinRpc("gbh_login_pin",{ p_email:em, p_pin:pinV1, p_origen: ES_NATIVO?"nativo":"web" });
        if(lg?.ok===true) setSesion({ token:lg.token, pid:lg.profile_id, admin:!!lg.es_admin });
      }catch{}
    }
    const np = {...profile, pin_set:true};
    setProfile(np); lsSet(`gbh:p:${np.id}`, np);
    try{ lsSet("gbh:pinAsk2:"+np.id+":"+toKey(), true); }catch{}
    setPinPrompt(false); setPinV1(""); setPinV2("");
    try{ showT&&showT({icon:"🔐",title:t("pinSaved"),sub:t("pinSavedSub")}); }catch{}
  };

  // Helper compartido: entrar en la app con un perfil dado. Lo usan el login
  // por email (doAuth) y el alta conversacional con Bo (crearCuentaNueva).
  const enterApp = async (ep) => {
      const email=(ep.email||aEmail||"").trim().toLowerCase();
      lsSet(`gbh:p:${ep.id}`, ep);
      lsSet(`gbh:em:${email}`, ep.id);
      saveLastEmail(email);
      const localLogs = lsGet(`gbh:logs:${ep.id}`, []);
      const localWeights = lsGet(`gbh:weights:${ep.id}`, []);
      const localBadges = lsGet(`gbh:badges:${ep.id}`, []);
      setProfile(ep);
      setLogs(localLogs);
      setWeights(localWeights.sort((a,b)=>a.date>b.date?1:-1));
      setBadges(localBadges);
      window.__gbhUID = ep.id;
      marcarVisto(ep.id); // actividad real: login manual (1/día)
      const today = toKey();
      const savedTLog = lsGet(`gbh:tlog:${ep.id}:${today}`, null);
      if(savedTLog){ setTLog(savedTLog); setSteps(localLogs.find(x=>x.date===today)?.sc||0); }
      else {
        const t2 = localLogs.find(x=>x.date===today);
        if(t2){ setTLog({diet:!!t2.diet,steps:!!t2.steps,hydration:!!t2.hydration,sleep:!!t2.sleep}); setSteps(t2.sc||0); }
      }
      setWeightBannerDismissed(false);
      setQuizDone(lsGet(`gbh:quiz:${ep.id}:${today}`, false));
      setQuizBannerDismissed(lsGet(`gbh:quizBanner:${ep.id}:${today}`, false));
      setRuletaDone(lsGet(`gbh:ruleta:${ep.id}:${today}`, false));
      setRuletaAutoShown(lsGet(`gbh:ruletaSeen:${ep.id}:${today}`, false));
      setScreen("main");
      // PIN de acceso: cuentas sin PIN (antiguas o recién creadas con Bo) →
      // proponer crearlo nada más entrar, máximo una vez al día.
      try{
        if(!ep.pin_set){   // Fase 2a (4-sep-2026): bloqueante, en cada entrada
          setTimeout(()=>setPinPrompt(true), 700);
        }
      }catch{}
      setTimeout(()=>{ restoreFromServer(ep.id).catch(()=>{}); }, 1500);
  };

  // ── ALTA TÉCNICA (la usa el alta conversacional con Bo) ─────────────────────
  // AQUÍ se arregla el bug de la prueba (§2.1): plan:'standard' y trial_ends_at
  // NO se sacrifican nunca en el segundo intento — lo que se degrada son los
  // campos opcionales (goal_weight, sex, height_cm, bo_nombre). Solo el intento
  // núcleo de emergencia puede prescindir de la prueba, y si ocurre queda
  // registrado (referral_events + copia local) y marcado como reparable: la red
  // de reparación lo corrige al entrar. Métrica: % de altas con trial ≈ 100 %.
  const crearCuentaNueva = async (d) => {
    try{
      const email=(d.email||"").trim().toLowerCase();
      if(!email.includes("@")) return lang==='en'?'That email doesn\u2019t look right':'Ese correo no parece válido';
      if(!(d.nombre||"").trim()) return lang==='en'?'I need your name':'Necesito tu nombre';
      const w0=parseFloat(d.peso);
      if(isNaN(w0)||w0<20||w0>300) return lang==='en'?'I need your current weight to start':'Necesito tu peso actual para comenzar';
      if(!d.privacidad) return lang==='en'?'You need to accept the privacy policy':'Tienes que aceptar la política de privacidad';
      const np={
        id:crypto.randomUUID(), name:d.nombre.trim(), email,
        xp:0, gems:0, shields:0,
        height_cm: Math.round(Number(d.altura))||null,
        sex: d.sexo||null,
        initial_weight: w0,
        goal_weight: (d.objetivo && !isNaN(parseFloat(d.objetivo)) && parseFloat(d.objetivo)>20) ? parseFloat(d.objetivo) : null,
        bo_nombre: ((d.bo||'Bo').trim()||'Bo').slice(0,12),
        // Semana de prueba estándar: 7 días, luego degrada a 'free'. En iOS no hay prueba:
        // la cuenta nace gratuita (Apple 3.1.1, 7-nov-2026).
        plan: ES_IOS_NATIVO ? 'free' : 'standard',
        trial_ends_at: ES_IOS_NATIVO ? null : new Date(Date.now()+7*24*60*60*1000).toISOString(),
      };
      // Cascada NUEVA: completo → sin OPCIONALES (la prueba SE QUEDA) → núcleo
      const {height_cm:_h, sex:_s, goal_weight:_g, bo_nombre:_b, ...npSinOpcionales}=np;
      const npNucleo={id:np.id, name:np.name, email:np.email, xp:0, gems:0, shields:0};
      let fp=null, usado=null, ultErr=null;
      // Fase 2b: el alta pasa por la RPC gbh_alta_cuenta (lista blanca de columnas,
      // devuelve el perfil y abre sesión al dispositivo que lo crea). Si la RPC no
      // existe o falla por red, cascada antigua de POST directos.
      try{
        const ra = await sbPinRpc("gbh_alta_cuenta", { p: np });
        if(ra && typeof ra==="object"){
          if(ra.ok && ra.profile?.id){
            fp = ra.profile; usado = 'rpc';
            if(ra.token) setSesion({ token:ra.token, pid:fp.id, admin:false });
          } else if(ra.motivo==='existe'){
            return lang==='en' ? 'That email already has an account. Log in instead.' : 'Ese correo ya tiene cuenta. Entra con ella.';
          }
        }
      }catch{}
      if(!fp) for(const [tag,intento] of [['completo',np],['sin_opcionales',npSinOpcionales],['nucleo',npNucleo]]){
        const r=await sbDirect("POST","profiles",intento);
        if(r.ok){ fp=(Array.isArray(r.data)&&r.data[0])||intento; usado=tag; break; }
        if(r.status===0){ await sbReq("POST","profiles",np); fp=np; usado='cola_offline'; break; }
        ultErr={status:r.status, body:String(typeof r.data==='string'?r.data:JSON.stringify(r.data||'')).slice(0,500)};
        console.warn("[alta] payload rechazado (",r.status,") — reintento reducido");
      }
      if(!fp){ fp=np; usado='memoria'; }
      // Marca de nacimiento local: la usa la red de reparación (<30 días)
      try{ lsSet(`gbh:alta:fecha:${np.id}`, Date.now()); }catch{}
      // Si la prueba se perdió (núcleo/memoria), queda traza consultable
      if(usado==='nucleo'||usado==='memoria'){
        try{ lsSet(`gbh:alta:degradada:${np.id}`,{usado,err:ultErr,ts:Date.now()}); }catch{}
        sbDirect("POST","rpc/log_referral_event",{p_profile:np.id,p_tipo:'alta_sin_trial',
          p_detalle:(`intento=${usado} status=${ultErr?.status??'?'} ${ultErr?.body??''}`).slice(0,900)}).catch(()=>{});
      }
      // Si el intento fue sin_opcionales, reintentar los opcionales best-effort
      if(usado==='sin_opcionales'){
        sbReq("PATCH",`profiles?id=eq.${np.id}`,{height_cm:np.height_cm,sex:np.sex,goal_weight:np.goal_weight,bo_nombre:np.bo_nombre});
      }
      // Referidos: canje por la RPC que ya existe. Nunca bloquea el alta.
      if(d.codigo&&d.codigo.trim()){
        try{
          const rr=await sbReq("POST","rpc/apply_referral",{p_profile:fp.id,p_code:d.codigo.trim()});
          if(rr?.ok){
            fp={...fp,referred_by:rr.referred_by||fp.referred_by||true};
            setTimeout(()=>{ try{ showT&&showT({icon:"🎟️",
              title: lang==='en'?"Invitation code applied":"Código de invitación aplicado",
              sub:   lang==='en'?"Your 1st month of Premium at half price (€17.50)":"Tu primer mes de Premium a mitad de precio (17,50 €)"}); }catch{} },1500);
          }
        }catch(e){ console.warn("[referido] canje falló:",e); }
      }
      // Peso inicial → weight_logs (igual que el alta antigua)
      const initDate=toKey();
      lsSet(`gbh:weights:${fp.id}`,[{date:initDate,weight:w0,isInitial:true}]);
      await sbReq("POST","weight_logs?on_conflict=profile_id,log_date",{profile_id:fp.id,log_date:initDate,weight_kg:w0});
      // La adopción de Bo vive AQUÍ (paso 7 del alta): el modal antiguo no vuelve
      try{ localStorage.setItem("gbh_bo_bienvenida","1"); }catch{}
      if(!fp.bo_nombre) fp={...fp,bo_nombre:np.bo_nombre};
      // Sus calorías quedan puestas con lo que acaba de contestar (24-dic-2026). Si algo falla, la
      // cuenta se crea igual y el tour le lleva a la calculadora (B2_objetivo).
      const calc=calcularObjetivo({sex:d.sexo,height:String(d.altura),age:d.edad,ent:d.ent,goal:d.objetivo,currentW:w0,plazo:d.plazo},lang);
      if(calc){
        try{ await guardarObjetivo(fp,calc); }catch(e){ console.warn("[alta] objetivo sin guardar:",e); }
        fp={...fp,...calc.perfil};
      }
      // El tour guiado arranca en su primer paso — SOLO para esta alta nueva
      try{ lsSet(`gbh:tuto:${fp.id}`,ES_IOS_NATIVO?'B1_agua':calc?'B3_generar':'B2_objetivo'); }catch{}
      await enterApp(fp);
      return null;
    }catch(err){
      console.warn("[crearCuentaNueva] error inesperado:", err);
      return lang==='en'?'Something went wrong. Try again.':'Algo salió mal. Inténtalo de nuevo.';
    }
  };

  const doAuth=async()=>{
    if(!aEmail.trim()) return;
    const email = aEmail.trim().toLowerCase();
    setLoading(true); setAuthErr("");
    try{

    // ── USUARIO EXISTENTE → verifica PIN (si lo tiene) y entra ──
    if(authMode==="returning"){
      if(aPinPide){
        if(!/^\d{4,6}$/.test(aPin)){ setAuthErr(t("pinFormat")); setLoading(false); return; }
        // Fase 2b (4-sep-2026): entrar por gbh_login_pin, que verifica el PIN
        // igual que gbh_check_pin Y abre una sesión (token para X-GBH-Sesion).
        // Si la RPC no existiera (null por 404) o no hay red, camino antiguo.
        const lg = await sbPinRpc("gbh_login_pin",{ p_email:email, p_pin:aPin, p_origen: ES_NATIVO?"nativo":"web" });
        if(lg && typeof lg==="object"){
          if(lg.ok!==true){
            setAuthErr(lg.motivo==="bloqueado" ? t("pinBloqueado") : t("pinWrong"));
            setLoading(false); return;
          }
          setSesion({ token:lg.token, pid:lg.profile_id, admin:!!lg.es_admin });
        } else {
          // 13-sep-2026: sin la vuelta a gbh_check_pin. Si gbh_login_pin no contesta
          // (red o fallo del servidor) NO se entra: entrar sin sesión con el cierre puesto
          // deja la app sin datos, y gbh_check_pin se borra con la Parte 2.
          setAuthErr(t("pinNoNet")); setLoading(false); return;
        }
      }
      const localId = lsGet(`gbh:em:${email}`, null);
      let perfil = localId ? lsGet(`gbh:p:${localId}`, null) : null;
      // Copia local COMPLETA = perfil real (tiene las claves xp y gems). Un stub
      // id+name (de checkEmail) o nada = móvil nuevo / caché borrada: hay que
      // traer SIEMPRE el perfil real del servidor ANTES de entrar. Sabemos que
      // la cuenta existe (authMode==="returning"); si la red falla NO fabricamos
      // un perfil vacío (eso borraba el progreso al cambiar de móvil):
      // reintentamos y, si el servidor no devuelve fila, abortamos con aviso.
      const localCompleto = perfil?.id && ("xp" in perfil) && ("gems" in perfil);
      if(!localCompleto){
        const conTimeout = (p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),ms))]);
        let byEmail = null;
        for(let intento=0; intento<3 && !byEmail?.[0]?.id; intento++){
          if(intento) await new Promise(r=>setTimeout(r,1200));
          // 28-oct-2026 (Apple 2.1(a)): el correo va CODIFICADO; un «+» sin codificar es un espacio en la URL
          // y la cuenta demo de App Review (gbh.nutricion+demo@…) no cargaba su perfil tras el PIN.
          byEmail = await conTimeout(sbReq("GET", `profiles?email=eq.${encodeURIComponent(email)}&select=*`), 9000).catch(()=>null);
        }
        if(byEmail?.[0]?.id){
          perfil = byEmail[0];   // fila real del servidor: válida aunque xp sea 0/null
        } else {
          setAuthErr(lang==="en"
            ? "We couldn't load your profile. Check your connection and try again."
            : "No hemos podido cargar tu perfil. Revisa tu conexión e inténtalo de nuevo.");
          setLoading(false);
          return;
        }
      }
      // 2-oct-2026 (MAESTRO-2026-754): quien ha entrado con PIN TIENE PIN, aunque la copia
      // local diga pin_set:false (cuentas a las que se les creó en el servidor). Sin esto,
      // enterApp abre «Protege tu cuenta», gbh_set_pin contesta 'exists' y el PIN tecleado
      // ahí se da por guardado sin estarlo.
      if(aPinPide && perfil?.id && perfil.pin_set!==true){ perfil = {...perfil, pin_set:true}; lsSet(`gbh:p:${perfil.id}`, perfil); }
      await enterApp(perfil);
      return;
    }

    // ── USUARIO NUEVO → el alta ahora es conversacional con Bo (§1-2) ──
    // El formulario antiguo desapareció para altas nuevas: quien llega aquí
    // con un email sin cuenta pasa directo al alta con Bo (el login existente
    // sigue intacto arriba).
    setAltaEmailInicial(email);
    setScreen("altaBo");
    }catch(err){
      console.warn("[doAuth] error inesperado:", err);
      setAuthErr(lang==="en"?"Something went wrong. Try again.":"Algo salió mal. Inténtalo de nuevo.");
    }finally{
      setLoading(false); // el botón SIEMPRE se libera
    }
  };

  // Recuperación de contraseña por email
  const doForgotPassword = async () => {
    if(!aEmail.includes("@")) return;
    setLoading(true);
    const ok = await sbAuth.resetPassword(aEmail.trim().toLowerCase());
    setLoading(false);
    if(ok){ setForgotSent(true); setAuthErr(""); }
    else { setAuthErr(t("forgotPasswordErr")); }
  };

  // ── Relevo de día BAJO DEMANDA (25-ago-2026, tarde) ───────────────────────
  // Devuelve el estado diario FRESCO de HOY cuando el estado en memoria es de
  // otro día. Tres valores, y los tres significan algo distinto:
  //   false  → no hay cambio de día; el llamante sigue con su estado de siempre.
  //   objeto → hubo cambio de día: {hoy, tl, sc} reconstruido DESDE CERO leyendo
  //            `gbh:tlog:<id>:<hoy>` y `gbh:logs:<id>`, claves que por
  //            construcción sólo pueden contener datos de HOY. Ni una bandera
  //            del estado en memoria (que es de ayer) entra aquí.
  //   null   → la fecha ha vuelto a cambiar DURANTE el relevo (medianoche a
  //            mitad del gesto): se aborta, como hacía la guardia sola.
  // No reintenta ni se llama a sí misma: un solo pase.
  const relevoDia=useCallback(()=>{
    const hoy=toKey();
    if(!hoyKeyRef.current || hoyKeyRef.current===hoy) return false;
    try{ cambioDiaRef.current && cambioDiaRef.current(); }catch{}
    if(toKey()!==hoy) return null;
    const id=profile?.id;
    const g=id?lsGet(`gbh:tlog:${id}:${hoy}`,null):null;
    const tl=(g&&typeof g==='object')
      ? {diet:!!g.diet,steps:!!g.steps,hydration:!!g.hydration,sleep:!!g.sleep}
      : {diet:false,steps:false,hydration:false,sleep:false};
    const arr=id?lsGet(`gbh:logs:${id}`,[]):[];
    const sc=(Array.isArray(arr)?arr:[]).find(x=>x&&x.date===hoy)?.sc||0;
    return {hoy,tl,sc};
  },[profile?.id]);

  const saveLog=useCallback(async(nl,sc,delta)=>{
    if(!profile)return;
    const today=toKey();
    let payload=nl, punt=sc;
    // ── Guardia de cambio de día (25-ago-2026) ─────────────────────────
    // `today` se calcula FRESCO, pero `nl` viene del estado en memoria. Si el
    // vigía de la fecha (más abajo) no ha corrido todavía, esas dos cosas son
    // de días DISTINTOS y este upsert estampa las cuatro banderas de AYER
    // sobre la fila de HOY: el paciente amanece con el objetivo cumplido.
    // El arreglo del 24-ago hizo el relevo *eventual* (interval de 30 s +
    // visibilitychange + focus), no inmediato: en un PWA de iPhone reanudado
    // desde suspensión los timers están congelados y `visibilitychange` no es
    // fiable, así que el primer toque de la mañana gana la carrera. El camino
    // real es `updSteps`, que en su rama sin cambio de meta llama a
    // saveLog(tLog, sc) con el tLog de ayer entero.
    // Reproducido con reloj falso antes de tocar nada (MAESTRO-2026-197).
    //
    // ── 25-ago-2026, tarde: la guardia ya no TIRA el toque ────────────────
    // Descartarlo tenía un coste que no hace falta pagar: el paciente que deja
    // la app abierta toda la noche tocaba por la mañana y no pasaba nada, y
    // para quien ya se ha quejado dos veces «toco y no responde» se lee como
    // que la app sigue rota. Ahora: relevo → estado limpio de HOY → se aplica
    // encima SÓLO la diferencia que traía ese toque (`delta`) → se escribe.
    // La prioridad NO cambia: lo único que puede viajar al día nuevo son las
    // claves que el llamante declara en `delta`; el resto se reconstruye desde
    // el almacén del día nuevo, jamás desde `nl` (que es el tLog de ayer).
    // Sin `delta` no se sabe cuál fue la diferencia ⇒ se aborta como antes.
    // Un solo pase: relevoDia() no reintenta y saveLog no se rellama.
    if(hoyKeyRef.current && hoyKeyRef.current!==today){
      const fresco=relevoDia();
      if(!fresco) return;                              // relevo incoherente → abortar
      if(!delta || typeof delta!=='object') return;    // sin diferencia declarada → abortar
      const parche={}; let tocado=false;
      for(const k of ['diet','steps','hydration','sleep']){
        if(Object.prototype.hasOwnProperty.call(delta,k)){ parche[k]=!!delta[k]; tocado=true; }
      }
      punt = Object.prototype.hasOwnProperty.call(delta,'sc')
        ? Math.max(0,Math.min(99999,Number(delta.sc)||0))
        : fresco.sc;                                   // NUNCA el `sc` de ayer
      if(!tocado && punt===fresco.sc) return;          // nada nuevo que aplicar
      payload={...fresco.tl,...parche};
      setTLog(payload); setSteps(punt);                // que la pantalla enseñe el día nuevo YA con el toque
    }
    // Persistir tLog del día en su propia clave — nunca se pierde
    lsSet(`gbh:tlog:${profile.id}:${today}`, payload);
    // La foto más fresca del día está en localStorage: marcarTomaHome y
    // persistDia (plan diario) escriben ahí de forma SÍNCRONA justo antes de
    // llegar aquí, mientras que `logs` sigue siendo el array del render
    // anterior. Usando `logs` a secas, saveLog reescribía el día SIN la última
    // toma registrada: la tarjeta volvía de 5/5 a 4/5 y el espejo del día no
    // llegaba a considerarse completo.
    const _base=lsGet(`gbh:logs:${profile.id}`,null);
    const l=(Array.isArray(_base)&&_base.length>=logs.length)?[..._base]:[...logs];
    const idx=l.findIndex(x=>x.date===today);
    // Preservar campos que no gestiona saveLog (meals del registro por tomas, note…)
    const prev = idx>=0 ? l[idx] : {};
    const e={...prev,profile_id:profile.id,date:today,...payload,sc:punt};
    if(idx>=0)l[idx]=e;else l.push(e);
    setLogs(l);lsSet(`gbh:logs:${profile.id}`,l);
    await sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:today,diet_followed:payload.diet,steps_done:payload.steps,hydration_done:payload.hydration,sleep_done:payload.sleep,sc:punt||0});
    // ── Racha: la fuente de verdad es Supabase (trigger sobre daily_logs, que
    //    respeta las restauraciones manuales del nutricionista). El cliente NO
    //    la escribe: muestra un valor optimista al instante y, si hay red, lo
    //    sustituye por el que acaba de recalcular el servidor. Así una acción
    //    manual en Supabase nunca puede ser deshecha por la app. ──
    let _s=0;const _d=new Date();
    while(true){if(l.find(x=>x.date===toKey(_d)&&x.diet)){_s++;_d.setDate(_d.getDate()-1);}else break;}
    setProfile(pp=>{ if(!pp) return pp; const up={...pp,streak:Math.max(_s, pp.streak||0)}; lsSet(`gbh:p:${up.id}`,up); return up; });
    if(navigator.onLine){
      sbReq("GET",`profiles?id=eq.${profile.id}&select=streak&limit=1`).then(r=>{
        const sv=Array.isArray(r)&&r[0]?r[0].streak:null;
        if(sv!=null) setProfile(pp=>{ if(!pp) return pp; const up={...pp,streak:sv}; lsSet(`gbh:p:${up.id}`,up); return up; });
      }).catch(()=>{});
    }
    setPendingSync(lsGet(getQueueKey(),[]).length);
  },[profile,logs,relevoDia]);

  const addXG=useCallback(async(ax,ag)=>{
    if(!profile)return;
    const prevXP=profile.xp||0;
    const u={...profile,xp:prevXP+ax,gems:(profile.gems||0)+ag};
    setProfile(u);lsSet(`gbh:p:${u.id}`,u);
    // Acumular XP semanal para el desafío "xp_week" (local + Supabase en un solo PATCH)
    const {w:wXP,y:yXP}=getISOWeek();
    const wkKey=`gbh:weekXP:${yXP}:${wXP}`;
    const nuevoWeekXP=(lsGet(wkKey,0))+ax;
    lsSet(wkKey,nuevoWeekXP);
    // xp/gems en su PROPIO PATCH (crítico, con cola offline). weekly_state va
    // aparte y best-effort: si su columna aún no está migrada, no rompe nada.
    await sbReq("PATCH",`profiles?id=eq.${profile.id}`,{xp:u.xp,gems:u.gems});
    patchWeeklyState(profile.id, mergeWeeklyState(profile.id,{weekXP:{[`${yXP}:${wXP}`]:nuevoWeekXP}}));
    setPendingSync(lsGet(getQueueKey(),[]).length);
    // Float reward chips
    const chips=[];
    if(ax>0)chips.push({id:Date.now()+"xp",label:`+${ax} XP ⚡`,color:"#C8FF40"});
    if(ag>0)chips.push({id:Date.now()+"g", label:`+${ag} 💎`,color:T.moneda});
    if(chips.length){setFloatItems(chips);setTimeout(()=>setFloatItems([]),1600);sfx("coin");}
    // Level-up check + distribute rewards
    const oldLv=getLevel(prevXP),newLv=getLevel(u.xp);
    if(newLv.l>oldLv.l){
      sfx("levelUp");
      const rew=LEVEL_REWARDS[newLv.l];
      // ── Alerta de nivel: SOLO al cruzar una decena ─────────────────────────
      // Con el ritmo real de XP se sube de nivel casi en cada gesto, así que el
      // overlay a pantalla completa saltaba constantemente y dejaba de premiar
      // para pasar a estorbar. Ahora la celebración se reserva para el cruce de
      // decena (10, 20, 30…). Se compara por DECENA y no con `%10===0` a
      // propósito: si un golpe de XP hace saltar del 8 al 12, la decena se ha
      // cruzado igual y el hito debe celebrarse.
      // Los niveles intermedios NO se silencian: mantienen su sonido, su
      // recompensa íntegra y un toast discreto que no interrumpe.
      const cruzaDecena = Math.floor(newLv.l/10) > Math.floor(oldLv.l/10);
      if(cruzaDecena){
        setLevelUpNum(newLv.l); setLevelUpRew(rew); setLevelUpAnim(true);
        setTimeout(()=>setLevelUpAnim(false),3600);
      } else {
        showT({icon:"⚡",
               title:lang==="en"?`Level ${newLv.l}`:`Nivel ${newLv.l}`,
               sub:translateLvName(newLv.n,lang)});
      }
      // Entregar gemas de la recompensa
      if(rew?.gems){
        const rewP={...u,gems:(u.gems||0)+rew.gems};
        setProfile(rewP);lsSet(`gbh:p:${rewP.id}`,rewP);
        await sbReq("PATCH",`profiles?id=eq.${rewP.id}`,{gems:rewP.gems});
      }
      // Entregar escudo
      if(rew?.shield){
        const shP={...u,shields:(u.shields||0)+1};
        setProfile(shP);lsSet(`gbh:p:${shP.id}`,shP);
        await sbReq("PATCH",`profiles?id=eq.${shP.id}`,{shields:shP.shields});
      }

    }
  },[profile]);

  const showT=(t)=>{setToast(t&&{...t,title:tx(t.title),sub:tx(t.sub)});setTimeout(()=>setToast(null),4200);};
  // La cola descartó una escritura tras 10 fallos: que el paciente lo sepa (MAESTRO-2026-1234)
  useEffect(()=>{
    const on=()=>showT(lang==="en"?"⚠️ A change could not be saved. Please check it and do it again.":"⚠️ Un cambio no se ha podido guardar. Revísalo y vuelve a hacerlo.");
    window.addEventListener("gbh:cola-descarte",on);
    return ()=>window.removeEventListener("gbh:cola-descarte",on);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[lang]);

  const chkBadges=useCallback(async(s,ws,b)=>{
    const wC=ws.length,tD=logs.filter(l=>l.diet).length;
    const pf=(()=>{let c=0;const d=new Date();for(let i=0;i<7;i++){if(logs.find(l=>l.date===toKey(d)&&l.diet))c++;d.setDate(d.getDate()-1);}return c>=7;})();
    let current=[...b];let firstNew=null;
    for(const badge of BADGES){
      const cond={d1:tD>=1,s7:s>=7,s30:s>=30,s100:s>=100,s365:s>=365,w1:wC>=1,w8:wC>=8,w12:wC>=12,pW:pf}[badge.id];
      if(!current.includes(badge.id)&&cond){
        current=[...current,badge.id];
        await sbReq("POST","achievements",{profile_id:profile?.id,badge_id:badge.id});
        await addXG(badge.xp,badge.g);
        if(!firstNew) firstNew=badge;
      }
    }
    if(current.length>b.length){
      setBadges(current);lsSet(`gbh:badges:${profile?.id}`,current);
      if(firstNew){
        sfx("badge");
        const extras=current.length-b.length-1;
        const sub=extras>0?(lang==="en"?`${firstNew.t_en||firstNew.t} (+${extras} more)`:`${firstNew.t} (+${extras} más)`):(lang==="en"?(firstNew.t_en||firstNew.t):firstNew.t);
        showT({icon:firstNew.icon,title:lang==="en"?"Achievement unlocked!":"¡Logro desbloqueado!",sub,reward:lang==="en"?(firstNew.r_en||firstNew.r):firstNew.r});
      }
    }
    return current;
  },[profile,logs,addXG]);
  const _retroCheckedFor=React.useRef(null);
  React.useEffect(()=>{
    if(!profile||logs.length===0) return;
    const retroKey=`gbh:retroCheck:${profile.id}`;
    if(lsGet(retroKey,false)) return;
    if(_retroCheckedFor.current===profile.id) return;
    _retroCheckedFor.current=profile.id;
    lsSet(retroKey,true);
    setTimeout(()=>{
      const storedBadges=lsGet(`gbh:badges:${profile.id}`,[]);
      let effStreak=0;let dd=new Date();
      while(logs.find(l=>l.date===toKey(dd)&&l.diet)){effStreak++;dd.setDate(dd.getDate()-1);}
      if(effStreak===0){dd=new Date();dd.setDate(dd.getDate()-1);while(logs.find(l=>l.date===toKey(dd)&&l.diet)){effStreak++;dd.setDate(dd.getDate()-1);}}
      chkBadges(effStreak,weights,storedBadges);
    },1200);
  },[profile?.id,logs.length]); // eslint-disable-line react-hooks/exhaustive-deps



  const toggleM=useCallback(async(key)=>{
    // ⚠️ El relevo va ANTES del `was`, y no es un detalle. Con el estado de
    // ayer en memoria y el día ya cerrado 4/4, `was` valía true y la función
    // salía por la primera línea: el toque de la mañana no llegaba siquiera a
    // la guardia de saveLog, así que ni se escribía NI se forzaba el relevo.
    // Sonaba un "tap" y no pasaba nada. Resolviendo la fecha aquí, la base es
    // la de HOY (a cero) y el toque cuenta a la primera.
    const fresco=relevoDia();
    if(fresco===null) return;                       // medianoche a mitad del gesto → abortar
    const base   = fresco ? fresco.tl : tLog;
    const scBase = fresco ? fresco.sc : steps;      // jamás el contador de ayer
    const was=base[key];
    // Ya marcada HOY: la celebración es una transición de una vez al día, pero
    // el toque no puede quedar mudo (parecía que "las animaciones no cargan").
    if(was){ sfx("tap"); haptic("toma"); return; }
    const nl={...base,[key]:true};setTLog(nl);
    if(key==="diet") sfx("complete"); else sfx("missionDone");
    // Háptica proporcional al hito (Tarea A): la dieta dispara la celebración
    // de racha → patrón largo; el resto de misiones, doble pulso. Estamos
    // dentro del gesto del usuario (tap en la misión o en la última toma), y
    // `was` garantiza que la celebración vibra UNA sola vez al día.
    haptic(key==="diet"?"celebracion":"doble");
    // ⚠️ LA CELEBRACIÓN VA ANTES DE CUALQUIER await — no lo reordenes.
    // Estaba al final, detrás de saveLog() y addXG(): DOS viajes de red. Si
    // cualquiera de esas promesas se rompía (p. ej. una respuesta 200 sin
    // cuerpo JSON válido, cuyo rechazo escapaba al try/catch de sbReq), la
    // función abortaba con el día YA marcado y el overlay no se encendía
    // jamás. Por eso sí salía con el triple toque en el 🔥 (ese camino no
    // toca la red) y no al cerrar el registro de tomas. Ahora el overlay se
    // enciende dentro del gesto y la persistencia ocurre después, sin poder
    // cancelarlo.
    if(key==="diet"){sfx("streakCelebration");setStreakAnimN(streak+1);setStreakAnim(true);setTimeout(()=>setStreakAnim(false),5000);}
    const wasAllDone=base.diet&&base.steps&&base.hydration&&base.sleep;
    const todoHecho=nl.diet&&nl.steps&&nl.hydration&&nl.sleep&&!wasAllDone;
    if(todoHecho){
      sfx("confetti");
      setTimeout(()=>{setMissionsAnim(true);setTimeout(()=>setMissionsAnim(false),2800);},key==="diet"?2700:0);
    }
    // Persistencia y recompensas: van detrás y en try/catch, para que un fallo
    // de red no pueda volver a tumbar la parte visible. El día ya está en
    // localStorage y las escrituras fallidas quedan en la cola offline.
    try{
      // El tercer argumento es LA DIFERENCIA que trae este toque, y sólo ella:
      // una bandera puesta a true. Si al llegar a saveLog hay cambio de día,
      // es lo ÚNICO que se reaplica sobre el día nuevo.
      await saveLog(nl,scBase,{[key]:true});
      await addXG(key==="diet"?15:5,key==="diet"?5:2);
      if(todoHecho) await addXG(20,10);
      await chkBadges(streak,weights,badges);
    }catch{}
  },[tLog,steps,streak,weights,badges,saveLog,addXG,chkBadges,relevoDia]);

  // ── Cambio de día en caliente (24-ago-2026) ───────────────────────
  // Vigía de la fecha: cada 30 s y al volver la app a primer plano. Al cruzar
  // la medianoche RESIEMBRA el estado diario desde el almacenamiento del día
  // nuevo — no lo pone a cero a ciegas: si ya hay registro de hoy (otro
  // dispositivo, o el propio móvil antes de quedarse en segundo plano), manda
  // ese. Mismo mecanismo que los recordatorios de las 20:00 y de suplementos,
  // que ya comprobaban la hora así.
  useEffect(()=>{
    const chk=()=>{
      const k=toKey();
      if(k===hoyKey) return;
      setHoyKey(k);
      const id=profile?.id;
      if(!id) return;
      const tl=lsGet(`gbh:tlog:${id}:${k}`,null);
      setTLog(tl&&typeof tl==='object'
        ? {diet:!!tl.diet,steps:!!tl.steps,hydration:!!tl.hydration,sleep:!!tl.sleep}
        : {diet:false,steps:false,hydration:false,sleep:false});
      const arr=lsGet(`gbh:logs:${id}`,[]);
      setSteps((Array.isArray(arr)?arr:[]).find(x=>x&&x.date===k)?.sc||0);
      setQuizDone(lsGet(`gbh:quiz:${id}:${k}`,false));
      setQuizBannerDismissed(lsGet(`gbh:quizBanner:${id}:${k}`,false));
      setRuletaDone(lsGet(`gbh:ruleta:${id}:${k}`,false));
      setRuletaAutoShown(lsGet(`gbh:ruletaSeen:${id}:${k}`,false));
      setRecipeRefreshes(lsGet(`gbh:recipe:refreshes:${k}`,0));
    };
    cambioDiaRef.current=chk;   // saveLog puede forzar el relevo antes de escribir
    chk();                      // y se comprueba también al montar/resembrar
    const iv=setInterval(chk,30000);
    const onVis=()=>{ if(!document.hidden) chk(); };
    document.addEventListener("visibilitychange",onVis);
    window.addEventListener("focus",onVis);
    // `pageshow` es el evento que iOS SÍ dispara al restaurar la página desde
    // bfcache (ahí `load` no se dispara, y en un PWA de pantalla de inicio
    // `visibilitychange` tampoco es fiable). Sin él el relevo dependía del
    // interval de 30 s, que iOS congela mientras la app duerme.
    window.addEventListener("pageshow",onVis);
    return ()=>{ clearInterval(iv);
      document.removeEventListener("visibilitychange",onVis);
      window.removeEventListener("focus",onVis);
      window.removeEventListener("pageshow",onVis); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[hoyKey, profile?.id]);

  // ── Desglose de dieta por tomas ──────────────────────────────────────────────
  // Tomas que el paciente tiene HOY según su pauta (una toma al 0% no genera
  // recetas en el plan y por tanto no aparece). null → botón clásico de dieta.
  // 📸 Foto del plato en Inicio (26-nov, Alejandro: «que salga en la pantalla principal»). Sale solo si el
  // servidor dice que este paciente la tiene (hoy, administración); lleva al plan de hoy con la cámara abierta.
  const [fotoInicio,setFotoInicio]=useState(false);
  const [fotoHoja,setFotoHoja]=useState(null);
  // 📸 «Mis platos de fotos» en Recetas: APARTE de las guardadas (saved_recipes, que usa el plan). 28-nov.
  const [platosFoto,setPlatosFoto]=useState([]);
  const cargarPlatosFoto=()=>{ if(profile?.id) leerMisPlatos(GBH_SERVER_URL, getSesion()).then(xs=>setPlatosFoto(xs)); };
  const marcarPlatoFoto=(mp, accion)=>{
    sfx("tap");
    setPlatosFoto(xs=> accion==='quitar' ? xs.filter(x=>x.id!==mp.id) : xs.map(x=>x.id===mp.id?{...x, pedida:accion==='pedir'}:x));
    marcarPlato(GBH_SERVER_URL, getSesion(), mp.id, accion).then(ok=>{ if(!ok) cargarPlatosFoto(); });
  };   // {estado, toma} con la foto abierta en Inicio
  // Se vuelve a preguntar cada vez que se entra en Inicio sin el botón (28-nov: si al abrir la app la
  // sesión aún no estaba escrita, la primera respuesta era «sin sesión» y el botón no salía ya nunca).
  // Una respuesta buena queda recordada por estadoFoto: no cuesta otra petición.
  useEffect(()=>{ let vivo=true;
    if(profile?.id && tab==="home" && !fotoInicio && fotoDisponible(typeof window!=='undefined'?window:null))
      // Un «sí» se guarda aunque ya se haya salido de Inicio (el tour, al retomarse, salta de pestaña
      // antes de que llegue la respuesta y sus textos de 📸 se perdían); un «no» solo si se sigue aquí.
      estadoFoto(GBH_SERVER_URL, getSesion()).then(d=>{ if(d&&d.ia) setFotoInicio(d); else if(vivo) setFotoInicio(false); });
    return ()=>{ vivo=false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, tab]);
  const tomasHoy = React.useMemo(()=>{
    if(!planTomas) return null;
    const dowJS=new Date(hoyKey+"T12:00:00").getDay(); const d=String(dowJS===0?7:dowJS);
    const ts=PLAN_TOMAS.filter(tm=>planTomas?.[tm]?.[d]);
    return ts.length?ts:null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[planTomas, hoyKey]);  // antes dependía de 'tab': un apaño que solo recomputaba
                           // al volver a Inicio. Ahora el día es explícito.

  // Registro de comidas de hoy (fuente: logs, sincronizado con daily_logs.meals_log)
  // ⚠️ Las deps incluyen `hoyKey`: con solo [logs], `toKey()` quedaba capturado
  // en el último cálculo y pasada la medianoche este memo seguía devolviendo
  // las comidas de AYER (los ✅ fantasma que reportó un paciente el 24-ago).
  const mealsHoy = React.useMemo(()=>logs.find(l=>l.date===hoyKey)?.meals||{},[logs,hoyKey]);
  const abrirFotoInicio=()=>{
    const ahora=new Date(); const dowJS=ahora.getDay(); const dia=dowJS===0?7:dowJS;
    const ts=tomasHoy||PLAN_TOMAS; const h=ahora.getHours()+ahora.getMinutes()/60;
    let toma=ts[0]; ts.forEach(tm=>{ if(h>=(PLAN_TOMA_HORA[tm]??0)) toma=tm; });
    sfx("tap");
    // 28-nov: la foto se hace aquí, en Inicio; tras ella sale la ficha (kcal, macros, nombre) y se elige
    // qué toma de hoy sustituye. Entonces va al plan de hoy, ya guardada en esa toma.
    estadoFoto(GBH_SERVER_URL, getSesion()).then(d=>{ if(d&&d.ia) setFotoHoja({estado:d, toma, dia}); else setFotoInicio(false); });
  };
  const ponerFotoEnToma=(toma, items, ref)=>{
    const dia=fotoHoja?.dia; setFotoHoja(null); sfx("step");
    setTab("plan"); setPlanVista({vista:'daily', dia, toma, foto:{items, ref}});
  };

  // ── Recordatorio diario 20:00 — registro pendiente ─────────────────────────
  // Mismo mecanismo que el aviso de nueva programación: a partir de las 20:00,
  // si el paciente aún tiene tomas de HOY sin registrar, salta un pop-up (una
  // sola vez al día) que le lleva directo al plan diario. Se comprueba cada
  // minuto y al volver la app a primer plano, por si estaba abierta antes de
  // las 20:00. No se muestra si el pop-up de nueva programación está activo
  // (en ese caso reintenta al minuto siguiente sin consumir el aviso del día).
  const [avisoRegistro,setAvisoRegistro]=useState(null);   // {pendientes:[...]} | null
  useEffect(()=>{
    if(!profile?.id || tLog.diet || !tomasHoy) return;
    if(avisosCubreRegistro) return;   // ya avisa el móvil fuera de la app (28-sep-2026)
    const chk=()=>{
      try{
        if(new Date().getHours()<20) return;
        if(tLog.diet || !tomasHoy || avisoNuevoPlan) return;
        const k=`gbh:recordatorio20:${profile.id}:${toKey()}`;
        if(lsGet(k,false)) return;
        const pendientes=tomasHoy.filter(tm=>!mealsHoy?.[tm]);
        if(!pendientes.length) return;
        lsSet(k,true);                 // marcado al mostrarse → máx. 1 vez/día
        setAvisoRegistro({pendientes});
      }catch{}
    };
    chk();
    const id=setInterval(chk,60*1000);
    const onVis=()=>{ if(!document.hidden) chk(); };
    document.addEventListener("visibilitychange",onVis);
    return ()=>{ clearInterval(id); document.removeEventListener("visibilitychange",onVis); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, tLog.diet, tomasHoy, mealsHoy, avisoNuevoPlan, avisosCubreRegistro]);

  // ── Recordatorio de medicación/suplementación ───────────────────────────────
  // Mismo mecanismo que los otros pop-ups: cada minuto (y al volver a primer
  // plano) se comprueba si hay algún ítem cuya hora ya pasó y sigue sin
  // completar hoy. Se avisa UNA vez al día por ítem. No cuenta para la racha.
  const [avisoSupl,setAvisoSupl]=useState(null);   // item | null
  useEffect(()=>{
    if(!profile?.id || !suplPlan?.length) return;
    if(avisosCubreTomas) return;      // ya avisa el móvil fuera de la app (28-sep-2026)
    const chk=()=>{
      try{
        if(avisoNuevoPlan || avisoRegistro || avisoSupl) return;
        const ahora=new Date();
        const hhmm=`${String(ahora.getHours()).padStart(2,'0')}:${String(ahora.getMinutes()).padStart(2,'0')}`;
        const hoy=toKey();
        const hechos=lsGet(suplHechosKey(profile.id,hoy),{});
        for(const it of suplPlan){
          if(it.hora>hhmm || hechos[it.nombre]) continue;
          const k=`gbh:suplaviso:${profile.id}:${hoy}:${it.nombre}`;
          if(lsGet(k,false)) continue;
          lsSet(k,true);                 // máx. 1 aviso/día por ítem
          setAvisoSupl(it);
          return;
        }
      }catch{}
    };
    chk();
    const id=setInterval(chk,60*1000);
    const onVis=()=>{ if(!document.hidden) chk(); };
    document.addEventListener("visibilitychange",onVis);
    return ()=>{ clearInterval(id); document.removeEventListener("visibilitychange",onVis); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, suplPlan, avisoNuevoPlan, avisoRegistro, avisoSupl, avisosCubreTomas]);

  // ── Avisos fuera de la app: permiso, programación y toque (28-sep-2026) ────
  // El móvil deja programados los avisos de los 3 días siguientes cada vez que
  // cambia algo que los afecta (una toma marcada, el plan, el horario…) y al
  // volver a primer plano. sincronizarAvisos() cancela lo pendiente y programa
  // la lista nueva, así que repetir no duplica. Todo esto solo corre en la app
  // de tienda: en la web las funciones de avisosNativos vuelven sin hacer nada.
  useEffect(()=>{
    if(!avisosOn) return;
    let vivo=true;
    const mirar=()=>{ estadoPermiso().then(e=>{ if(vivo) setAvisosPermiso(e); }); };
    mirar();
    const onVis=()=>{ if(!document.hidden){ mirar(); setAvisosTick(n=>n+1); } };
    document.addEventListener("visibilitychange",onVis);
    return ()=>{ vivo=false; document.removeEventListener("visibilitychange",onVis); };
  },[avisosOn]);
  // El aviso de la comida dice el plato en el idioma de la app (los nombres guardados están en español).
  const planNombresVis=lang==='en'&&planNombres
    ?Object.fromEntries(Object.entries(planNombres).map(([tm,dd])=>[tm,Object.fromEntries(Object.entries(dd||{}).map(([d,n])=>[d,nomEn(n)]))])):planNombres;
  useEffect(()=>{
    if(!ES_NATIVO || !profile?.id) return;
    const kProg=`gbh:avisosProg:${profile.id}`;
    if(!avisosOn || avisosPermiso==='denied'){
      // Interruptor del operador apagado (o permiso retirado): lo que este móvil
      // hubiera dejado programado se cancela en la primera apertura. Vuelta atrás sin build.
      if(lsGet(kProg,false)) cancelarAvisos().then(r=>{ if(r?.ok) lsSet(kProg,false); });
      return;
    }
    if(avisosPermiso!=='granted') return;
    const tmr=setTimeout(()=>{
      try{
        const lista=planificarAvisos({
          ahora:new Date(), lang, prefs:avisosPrefs, horario:avisosCfg?.horario,
          planTomas, planNombres:planNombresVis, marcadasHoy:mealsHoy, dietaHoy:!!tLog.diet, racha:streak,
          supl:suplPlan||[], suplHechosHoy:lsGet(suplHechosKey(profile.id,toKey()),{}),
          pesadoVentanaActual:!!pesajeEnVentana(weights),
          semana:{activa:profile?.plan==="standard" && !trialDiasRest, fechaGen:planFechaGen},
        });
        sincronizarAvisos(lista).then(r=>{ if(r?.ok) lsSet(kProg, r.programados>0); });
      }catch{}
    },1500);
    return ()=>clearTimeout(tmr);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[avisosOn, avisosPermiso, JSON.stringify(avisosCfg||null), planTomas, JSON.stringify(planNombresVis||null), mealsHoy, tLog.diet, streak, suplPlan, weights, hoyKey, lang, avisosTick, profile?.id,
     profile?.plan, trialDiasRest, planFechaGen]);
  // Tocar un aviso: abre su pestaña y deja constancia del toque (profiles.avisos.ultimoToque).
  // Es la prueba de que a ese paciente le llegan los avisos: el criterio para abrirlos a todos
  // (MAESTRO-2026-698). En frío el perfil aún no ha cargado: el toque espera en el móvil.
  const guardarAvisosRef=useRef(null);
  useEffect(()=>{
    if(!ES_NATIVO) return;
    return alTocarAviso((extra)=>{
      const d=extra?.destino;
      irA(d==='plan'?'plan':d==='medidas'?'peso':'home');
      const toque={ultimoToque:new Date().toISOString(), ultimoToqueTipo:extra?.tipo||null};
      lsSet('gbh:avisosToque',toque);
      if(guardarAvisosRef.current) guardarAvisosRef.current(toque);
    });
  },[]);
  // Guardar lo que elige el paciente (profiles.avisos) y reprogramar.
  const guardarAvisos=(parcial)=>{
    if(!profile?.id) return;
    const nuevo={...(profile.avisos||{}), ...parcial, plataforma:plataformaNativa(), actualizado:new Date().toISOString()};
    const u={...profile, avisos:nuevo};
    setProfile(u); lsSet(`gbh:p:${u.id}`,u);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{avisos:nuevo});
  };
  guardarAvisosRef.current=guardarAvisos;
  useEffect(()=>{   // un toque que llegó antes que el perfil (arranque en frío) se guarda al cargarlo
    if(!ES_NATIVO || !profile?.id) return;
    const t=lsGet('gbh:avisosToque',null);
    if(t?.ultimoToque && t.ultimoToque>(profile?.avisos?.ultimoToque||'')) guardarAvisos(t);   // ISO: ordena como la fecha
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);
  const activarAvisos=async()=>{
    const e=await pedirPermiso();
    setAvisosPermiso(e);
    guardarAvisos({prefs:{...avisosPrefs}, permiso:e});
    if(e==='granted'){
      sfx("coin");
      showT({icon:"🔔",title:lang==='en'?'Reminders on':'Avisos activados',
             sub:lang==='en'?'Change them in your profile › Reminders':'Los cambias en tu perfil › Recordatorios'});
    }
  };
  const posponerAvisos=()=>{ const ts=Date.now(); lsSet(`gbh:avisosPospuesto:${profile?.id}`,ts); setAvisosPospuestoTs(ts); };
  const avisosTarjeta = avisosOn && (avisosPermiso==='prompt' || avisosPermiso==='prompt-with-rationale')
    && (Date.now()-(avisosPospuestoTs||0)) > 14*24*60*60*1000;
  // Plataforma de cada paciente, una vez al día por dispositivo: sin esto no se
  // sabe a cuántos llega un aviso nativo (BRIEF §0 y §3.10).
  useEffect(()=>{
    if(!profile?.id) return;
    const k=`gbh:plataforma:${profile.id}:${toKey()}`;
    if(lsGet(k,false)) return;
    lsSet(k,true);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{plataforma:ES_NATIVO?plataformaNativa():'web', plataforma_at:new Date().toISOString()});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);
  // Origen del alta, una vez por cuenta y dispositivo: solo en cuentas de menos de
  // 7 días y solo si la base no tiene ya uno (a una cuenta vieja no se le inventa).
  // Sin respuesta de la base no se marca nada: se reintenta en la próxima apertura.
  useEffect(()=>{
    if(!profile?.id) return;
    const k=`gbh:origenHecho:${profile.id}`;
    if(lsGet(k,false)) return;
    sbReq("GET",`profiles?id=eq.${profile.id}&select=origen,created_at&limit=1`).then(rows=>{
      const r=Array.isArray(rows)?rows[0]:null;
      if(!r) return;
      lsSet(k,true);
      if(r.origen) return;
      const alta=new Date(r.created_at||0).getTime();
      if(!(Date.now()-alta < 7*24*60*60*1000)) return;
      const g=lsGet("gbh:origen",null);
      const o=(g&&g.o) || (ES_NATIVO ? "app_"+plataformaNativa() : "directo");
      sbReq("PATCH",`profiles?id=eq.${profile.id}`,{origen:o, origen_at:new Date().toISOString()});
    }).catch(()=>{});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id]);

  // Completar un suplemento/medicación desde el pop-up: marca el día, suma
  // +5 gemas y lo registra en daily_logs (clave 'supl|Nombre', solo seguimiento
  // — NUNCA afecta a la racha ni a las misiones diarias).
  const marcarSuplHome = useCallback((item)=>{
    if(!profile?.id || !item) return;
    const hoy=toKey();
    const hk=suplHechosKey(profile.id,hoy);
    const hechos=lsGet(hk,{});
    if(hechos[item.nombre]) return;
    lsSet(hk,{...hechos,[item.nombre]:true});
    const key=`gbh:logs:${profile.id}`;
    const arr=lsGet(key,[]);
    const i=arr.findIndex(l=>l.date===hoy);
    const cur=i>=0?arr[i]:{profile_id:profile.id,date:hoy,diet:false,steps:false,hydration:false,sleep:false,sc:0,meals:{},note:""};
    const meals={...(cur.meals||{}),[`supl|${item.nombre}`]:"hecho"};
    const entry={...cur,meals};
    if(i>=0)arr[i]=entry;else arr.push(entry);
    try{ lsSet(key,arr); }catch{}
    setLogs(ls=>{ const n=[...ls]; const j=n.findIndex(l=>l.date===hoy);
      if(j>=0)n[j]={...n[j],meals}; else n.push(entry); return n; });
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:hoy,meals_log:meals});
    addXG(0,5);
    sfx("missionDone");
    haptic("doble");
    showT({icon:SUPL_IC[item.tipo]||'💊',title:lang==='en'?'Done! +5 💎':'¡Completado! +5 💎',
           sub:item.nombre});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, addXG]);

  // La racha/misión de dieta se completa cuando TODAS las tomas de la pauta están
  // registradas — sea cual sea el estado (seguida, menos, cambiada, fuera, saltada).
  // Registrar con honestidad cuenta: lo que rompe la racha es NO registrar.
  const chkTomasCompletas = useCallback((meals)=>{
    // Con el estado en memoria de otro día, `tomasHoy` es la pauta de AYER
    // (depende de hoyKey) y compararla contra las tomas de HOY podría cerrar
    // la dieta antes de tiempo. Aquí NO se pierde nada: la comida ya quedó
    // guardada por marcarTomaHome/persistDia bajo la fecha de hoy. Se fuerza
    // el relevo y la pauta buena decide en el siguiente registro.
    if(hoyKeyRef.current && hoyKeyRef.current!==toKey()){
      try{ cambioDiaRef.current && cambioDiaRef.current(); }catch{}
      return;
    }
    if(!tomasHoy || tLog.diet) return;
    if(tomasHoy.every(tm=>meals && meals[tm])) toggleM("diet");
  },[tomasHoy, tLog.diet, toggleM]);

  // ── El espejo del día (Tarea B del brief): tras completar el registro ──────
  // Misma condición que la racha: TODAS las tomas de la pauta registradas, sea
  // cual sea el estado. La tarjeta aparece TRAS la celebración existente
  // (racha 5000 ms + overlay de misiones 2800 ms si aplica → 5600 ms), una vez
  // al día. Si en ese instante hay otro pop-up (en particular el paywall de
  // victoria, que salta a los 2600 ms), el espejo CEDE EL PASO: no marca el día
  // como mostrado y lo enseña la próxima vez.
  const [espejoDia,setEspejoDia]=useState(null);          // [{id,texto,tono}] | null
  const [planVista,setPlanVista]=useState(null);          // vista inicial que PlanTab debe abrir
  const [boInicio,setBoInicio]=useState(false);           // «Pregúntale a Bo» abierto desde el bocadillo de Inicio
  // Ref y no deps: los pop-ups no deben reiniciar el temporizador del espejo,
  // solo consultarse en el instante de mostrarlo (mismo criterio que avisoRacha).
  const espejoPopupsRef=useRef(false);
  espejoPopupsRef.current=!!(avisoNuevoPlan||avisoRegistro||avisoSupl||avisoTrial||hitoCard||avisoVictoria||avisoRacha);
  const espejoLogsRef=useRef(logs); espejoLogsRef.current=logs;
  const espejoDiaCompleto = !!(tomasHoy && tomasHoy.length && tomasHoy.every(tm=>mealsHoy[tm]));
  useEffect(()=>{
    if(!profile?.id || !espejoDiaCompleto) return;
    const hoyK=toKey();
    if(lsGet(`gbh:espejo:dia:${profile.id}`,'')===hoyK) return;
    const tm=setTimeout(()=>{
      try{
        if(espejoPopupsRef.current) return;               // otro pop-up manda; sin marcar → próxima vez
        const logsMap={}; (espejoLogsRef.current||[]).forEach(l=>{ if(l?.date) logsMap[l.date]=l.meals||{}; });
        const hd=new Date(), y=hd.getFullYear(), m=hd.getMonth();
        const dias=new Date(y,m+1,0).getDate();
        const off=(new Date(y,m,1).getDay()+6)%7;
        const fechas=[]; for(let d=1;d<=dias;d++) fechas.push(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
        const stats=espejoAgregar(k=>logsMap[k], fechas, (k,i)=>Math.floor((off+i)/7));
        const frases=espejoFrases({stats, logs:logsMap, hoyKey:hoyK, lang});
        if(!frases.length) return;
        lsSet(`gbh:espejo:dia:${profile.id}`,hoyK);
        setEspejoDia(frases.slice(0,2));
      }catch{}
    },5600);
    return ()=>clearTimeout(tm);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, espejoDiaCompleto]);
  const espejoAbrirSeguimiento=useCallback(()=>{
    setEspejoDia(null); setPlanVista('seguimiento'); setTab('plan');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // ── Tarea D · Meta de racha ────────────────────────────────────────────────
  const [metaAsk,setMetaAsk]=useState(false);
  const [metaLograda,setMetaLograda]=useState(null);   // nº de la meta cumplida | null
  // Primera oferta: TRAS el overlay de racha (5 s), la primera vez que se
  // alcanza racha ≥2. streakAnim solo se enciende dentro del gesto del usuario,
  // así que la pregunta nunca aparece "de la nada" al abrir la app.
  const metaAskTimerRef=useRef(null);
  useEffect(()=>{
    if(!streakAnim||!profile?.id) return;
    if((profile?.meta_racha||0)>0||streak+1<2) return;
    const k=`gbh:metaracha:ask:${profile.id}`;
    if(lsGet(k,false)) return;
    // ⚠️ SIN cleanup por dependencia a propósito: streakAnim se apaga a los
    // 5 s y este temporizador dispara a los 5,3 s — un cleanup normal lo
    // mataría justo antes de sonar y la pregunta no aparecería jamás.
    if(metaAskTimerRef.current) clearTimeout(metaAskTimerRef.current);
    metaAskTimerRef.current=setTimeout(()=>{
      try{
        if(espejoPopupsRef.current) return;   // otro pop-up manda; se reintenta en la siguiente racha
        lsSet(k,true);
        setMetaAsk(true);
      }catch{}
    },5300);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[streakAnim, profile?.id]);
  useEffect(()=>()=>{ if(metaAskTimerRef.current) clearTimeout(metaAskTimerRef.current); },[]);
  const elegirMeta=useCallback((n)=>{
    if(!profile?.id) return;
    const u={...profile,meta_racha:n};
    setProfile(u); lsSet(`gbh:p:${u.id}`,u);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{meta_racha:n});
    // El fin de la meta anterior no invalida la nueva celebración
    sfx("tap"); haptic("doble");
    setMetaAsk(false); setMetaLograda(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile]);
  // Meta cumplida → celebración propia, UNA vez por meta. Si la racha se cae
  // después, NO pasa nada: ni mensaje, ni penalización (el progreso de Inicio
  // simplemente vuelve a contar, y la meta se puede recolocar con un toque).
  useEffect(()=>{
    const meta=profile?.meta_racha||0;
    if(!profile?.id||!meta||streak<meta) return;
    const k=`gbh:metaracha:done:${profile.id}:${meta}`;
    if(lsGet(k,false)) return;
    const espera=streakAnim?5300:800;   // si hay celebración de racha en curso, después de ella
    const tm=setTimeout(()=>{
      try{
        if(espejoPopupsRef.current) return;
        lsSet(k,true);
        sfx("badge");            // sin háptica: puede dispararse fuera de un gesto directo
        setMetaLograda(meta);
      }catch{}
    },espera);
    return ()=>clearTimeout(tm);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[streak, profile?.meta_racha, profile?.id]);

  // La ref de pop-ups del espejo debe conocer también estos dos (segunda
  // asignación A PROPÓSITO: en la primera, metaAsk/metaLograda aún no existen
  // y meterlos allí sería la trampa TDZ que ya avisa el comentario de avisoRacha)
  espejoPopupsRef.current = espejoPopupsRef.current || !!(metaAsk||metaLograda);

  // ── Tarea E · Pausa declarada ("Me voy unos días") ─────────────────────────
  const declararPausa=useCallback((d,h)=>{
    if(!profile?.id) return;
    const hist=[...(Array.isArray(profile.pausas_hist)?profile.pausas_hist:[]),{d,h}];
    const u={...profile,pausa_desde:d,pausa_hasta:h,pausas_hist:hist};
    setProfile(u); lsSet(`gbh:p:${u.id}`,u);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{pausa_desde:d,pausa_hasta:h,pausas_hist:hist});
    sfx("complete"); haptic("doble");
    showT({icon:"🧳",title:jt(lang,"pausaActiva",{d,h}),sub:jt(lang,"pausaEspera")});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile, lang]);
  const cancelarPausa=useCallback(()=>{
    if(!profile?.id||!profile?.pausa_desde) return;
    const hoyK=toKey();
    // Si aún no había empezado, no cuenta contra el cupo del trimestre; si está
    // a medias, sí cuenta (los días ya cubiertos se quedan cubiertos).
    const hist=(Array.isArray(profile.pausas_hist)?profile.pausas_hist:[])
      .filter(p=>!(p.d===profile.pausa_desde&&p.h===profile.pausa_hasta&&p.d>hoyK))          // sin empezar → no cuenta contra el cupo
      .map(p=>(p.d===profile.pausa_desde&&p.h===profile.pausa_hasta&&p.d<=hoyK&&p.h>hoyK)
        ?{...p,h:hoyK}:p);                                                                    // a medias → se trunca a hoy: los días futuros dejan de ser pausa
    const u={...profile,pausa_desde:null,pausa_hasta:null,pausas_hist:hist};
    setProfile(u); lsSet(`gbh:p:${u.id}`,u);
    sbReq("PATCH",`profiles?id=eq.${profile.id}`,{pausa_desde:null,pausa_hasta:null,pausas_hist:hist});
    sfx("tap");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile]);
  // Cobertura de los días en pausa: mismo mecanismo que el escudo (repararDia,
  // que mantiene viva la racha calculada sobre l.diet) pero GRATIS y por
  // adelantado. Cubre cada día del rango que ya ha pasado y quedó sin registro;
  // si el paciente registró igualmente, su registro manda y no se toca nada.
  useEffect(()=>{
    if(!profile?.id||!profile?.pausa_desde||!profile?.pausa_hasta) return;
    try{
      const hoyK=toKey();
      const d=new Date(profile.pausa_desde+"T12:00:00");
      const fin=profile.pausa_hasta<hoyK?profile.pausa_hasta:hoyK;
      while(toKey(d)<=fin){
        const k=toKey(d);
        const cub=`gbh:pausafix:${profile.id}:${k}`;
        if(!lsGet(cub,false)&&!logs.find(l=>l.date===k&&l.diet)){
          lsSet(cub,true);
          repararDia(k);
        }
        d.setDate(d.getDate()+1);
      }
    }catch{}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.pausa_desde, profile?.pausa_hasta, profile?.id, logs.length]);

  // Tap en un mini-botón de toma desde Inicio:
  //  · toma sin registrar → se marca "seguida" (verde) al instante
  //  · toma ya registrada → abre el plan diario para ver/editar el registro
  const marcarTomaHome = useCallback((toma)=>{
    if(!profile?.id) return;
    const today=toKey();
    const key=`gbh:logs:${profile.id}`;
    const arr=lsGet(key,[]);
    const i=arr.findIndex(l=>l.date===today);
    const cur=i>=0?arr[i]:{profile_id:profile.id,date:today,diet:false,steps:false,hydration:false,sleep:false,sc:0,meals:{},note:""};
    if(cur.meals?.[toma]){ sfx("tap"); setTab("plan"); return; }
    const meals={...(cur.meals||{}),[toma]:"seguida"};
    const entry={...cur,meals};
    if(i>=0)arr[i]=entry;else arr.push(entry);
    try{ lsSet(key,arr); }catch{}
    setLogs(ls=>{ const n=[...ls]; const j=n.findIndex(l=>l.date===today);
      if(j>=0)n[j]={...n[j],meals}; else n.push(entry); return n; });
    sfx("missionDone");
    haptic("toma");   // pulso corto: es el gesto más repetido, no un fanfarrión
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:today,meals_log:meals});
    chkTomasCompletas(meals);
  },[profile?.id, chkTomasCompletas]);

  // Callback para PlanTab: cuando el paciente registra una comida de HOY desde el
  // plan diario, Inicio se actualiza al momento y se comprueba si cierra la racha.
  const onMealRegistered = useCallback((dateKey, meals)=>{
    if(dateKey!==toKey()) return;
    setLogs(ls=>{ const n=[...ls]; const j=n.findIndex(l=>l.date===dateKey);
      if(j>=0)n[j]={...n[j],meals};
      else n.push({profile_id:profile?.id,date:dateKey,diet:false,steps:false,hydration:false,sleep:false,sc:0,meals,note:""});
      return n; });
    chkTomasCompletas(meals);
  },[chkTomasCompletas, profile?.id]);

  // opts.auto (30-sep-2026): lo guarda el móvil solo (usePasosMovil). Mismo camino que a mano
  // —meta, XP y racha idénticas— pero sin el «tic» de cada suma; la celebración de la meta, sí.
  const updSteps=useCallback(async(val,opts)=>{
    const sc=Math.max(0,Math.min(99999,val));
    // Éste es el camino por el que se coló la racha fantasma de Juan Gil: su
    // rama de abajo llamaba a saveLog con el tLog de AYER ENTERO. Ahora la base
    // se resuelve antes (día nuevo a cero si toca) y lo que viaja como
    // diferencia es sólo el contador —y la bandera de pasos si cambia—.
    const fresco=relevoDia();
    if(fresco===null) return;                      // medianoche a mitad del gesto → abortar
    const base = fresco ? fresco.tl : tLog;
    setSteps(sc);
    const done=sc>=10000;
    if(done!==base.steps){const nl={...base,steps:done};setTLog(nl);await saveLog(nl,sc,{steps:done,sc});if(done){sfx("missionDone");haptic("doble");await addXG(5,2);showT({icon:"👟",title:"¡10.000 pasos!",sub:"Meta de pasos alcanzada ✅"});}}
    else{ if(!opts?.auto) sfx("step"); await saveLog(base,sc,{sc}); }
  },[tLog,saveLog,addXG,relevoDia]);

  // ── Pasos del móvil, solos y en vivo (30-sep-2026, 07. App GBH/BRIEF_pasos.md) ─────────
  // Solo en la app de tienda y con el interruptor del operador (profiles.pasos_movil_activo, que
  // la app solo lee). El permiso lo pide la app sola con Inicio a la vista y sin nada encima; los
  // pasos se guardan por updSteps (auto). Rastro para medir en profiles.pasos_movil.
  const pasosRastroRef=useRef(null); pasosRastroRef.current=profile?.pasos_movil||null;
  const guardarRastroPasos=useCallback((parcial)=>{
    const id=profile?.id; if(!id) return;
    const nuevo={...(pasosRastroRef.current||{}), ...parcial, actualizado:new Date().toISOString()};
    pasosRastroRef.current=nuevo;
    setProfile(prev=>{ if(!prev) return prev; const u={...prev, pasos_movil:nuevo}; lsSet(`gbh:p:${u.id}`,u); return u; });
    sbReq("PATCH",`profiles?id=eq.${id}`,{pasos_movil:nuevo});
  },[profile?.id]);
  // ── Los consejos de la oveja (24-dic-2026, orden de Alejandro) ─────────────
  // Uno al día como mucho y cada uno UNA vez en la vida. Qué toca lo decide consejosBo.js; aquí solo se
  // junta lo que sabe la pantalla y se espera a que Inicio lleve unos segundos en calma. Cede ante
  // cualquier otro pop-up: si hoy ya ha salido uno de la app, la oveja se calla hasta mañana.
  const [consejo,setConsejo]=useState(null);
  const consejoBloqueoRef=useRef(false);
  consejoBloqueoRef.current=!!(tutoPaso||tutoReoffer||pinPrompt||compraApple||fuentesTema!==undefined||suplAbierta||cafeinaAbierta||creatinaAbierta
    ||zonaJuego||panelBo||showChallenges||showQuiz||showRuleta||showChest||showWeekChest||rewardsOpen||streakAnim||missionsAnim||levelUpAnim
    ||avisoNuevoPlan||avisoRegistro||avisoSupl||avisoTrial||hitoCard||avisoVictoria||avisoRacha||metaAsk||metaLograda||espejoDia||refCard
    ||showAvisos||showPhotoPicker||boInicio||fotoHoja);
  const otroPopupHoy=!!(avisoNuevoPlan||avisoRegistro||avisoTrial||hitoCard||avisoRacha||avisoVictoria||metaAsk||metaLograda||refCard||espejoDia);
  useEffect(()=>{ if(profile?.id&&otroPopupHoy) lsSet(`gbh:consejodia:${profile.id}`,toKey()); },[profile?.id,otroPopupHoy]);
  // Lo que solo sabe la base: si ya vinculó a su pareja, si ya se mide y si ya ha jugado. Mientras no conteste (o si
  // falla) cuenta como que sí: la app no pregunta lo que ya sabe.
  const usoRealRef=useRef({});
  useEffect(()=>{
    const id=profile?.id; if(!id||screen!=="main") return;
    usoRealRef.current={id};
    const hay=(k,q)=>sbReq("GET",q+"&limit=1").then(f=>{ if(Array.isArray(f)&&usoRealRef.current.id===id) usoRealRef.current[k]=f.length>0; }).catch(()=>{});
    hay("pareja",`couple_links?select=id&estado=in.(pendiente,aceptado)&or=(de_id.eq.${id},a_id.eq.${id})`);
    hay("medidas",`body_measurements?select=fecha&profile_id=eq.${id}`);
    hay("juego",`juego_partidas?select=fecha&profile_id=eq.${id}`);
  },[profile?.id,screen]);
  const consejoCtx=()=>{
    const id=profile.id, hoy=toKey(), ahora=new Date(), usoReal=usoRealRef.current.id===id?usoRealRef.current:{};
    const ay=new Date(); ay.setDate(ay.getDate()-1);
    const la=logs.find(l=>l.date===toKey(ay));
    const nac=lsGet(`gbh:alta:fecha:${id}`,null)||Date.parse(profile.created_at||"");
    const gen=planFechaGen?Date.parse(planFechaGen):NaN;
    const claves=[]; try{ for(let i=0;i<localStorage.length;i++) claves.push(localStorage.key(i)); }catch{}
    const hay=(p)=>claves.some(k=>k.startsWith(p));
    return { ...hechos({hoy,logs,weights,profile}),
      plan:profile.plan==="premium"||profile.plan==="standard"?profile.plan:"free",
      tienePlan:!!planFechaGen, planDeEstaSemana:!isNaN(gen)&&(Date.now()-gen)<8*864e5,
      ayerVacio:!(la&&(la.diet||Object.keys(la.meals||{}).length)), diaSemana:ahora.getDay()||7,
      targetKcal:Number(profile.target_kcal)||0, hoySePesa:esDiaDeMedicion(ahora), proximoPeso:proximoDiaMedicion(ahora,lang),
      sexo:profile.sex, gemas:gems, racha:streak, escudos:profile.shields||0, nombreBo:boNombre, nativo:ES_NATIVO, ios:ES_IOS_NATIVO,
      foto:!!fotoInicio, escaner:escanerDisponible(), supl:true, dueno:esDuenoGym, codigoAmigo:!!profile.referral_code, esPrueba:trialDiasRest!=null&&trialDiasRest>0,
      quizHoy:!!quizDone, ruletaHoy:!!ruletaDone,
      diasDesdeAlta:nac&&!isNaN(nac)?Math.floor((Date.now()-nac)/864e5):99,
      usa:{ avisos:!!(avisosOn||profile.avisos_activos), lista:hay(`gbh:listacompra3:${id}:`), pasos:profile.pasos_movil_activo===true,
        medidas:usoReal.medidas!==false, guardadas:!!(savedRecipes&&savedRecipes.length), foto:platosFoto.length>0,
        cafeina:hay(`gbh:cafeina:${id}`), creatina:hay(`gbh:creatina:${id}`), ciclo:!!profile.ciclo_retencion,
        quiz:logs.some(l=>l.quiz_done), ruleta:logs.some(l=>l.ruleta_done),
        desafios:claves.some(k=>k.startsWith("gbh:challenges:")&&(lsGet(k,[])||[]).length>0),
        juego:usoReal.juego!==false, bo:boNombre!=="Bo"||(boEquipados||[]).length>0||!["blanca","blanco",null,undefined].includes(boColor),
        gym:!!lsGet(`gbh:migym:${id}`,null)?.gimnasio, pareja:usoReal.pareja!==false },
      puedeGym:lsGet(`gbh:migym:${id}`,null)?.puede===true };
  };
  const consejoCtxRef=useRef(null); consejoCtxRef.current=consejoCtx;
  // Para no preguntarle «¿vienes de un gimnasio?» a quien ya es socio de uno: se mira una vez por móvil.
  useEffect(()=>{
    const id=profile?.id; if(!id||screen!=="main"||lsGet(`gbh:migym:${id}`,null)) return;
    sbPinRpc("gbh_gimnasio_socio_mio",{p_profile:id}).then(r=>{ if(r&&r.ok) lsSet(`gbh:migym:${id}`,{gimnasio:r.gimnasio||null,puede:!!r.puede}); }).catch(()=>{});
  },[profile?.id,screen]);
  // ── ¿Objetivo desfasado? (24-dic-2026) Va delante del consejo y gasta el mismo turno del día.
  const [caducoInicio,setCaducoInicio]=useState(null);   // {datos, perfil}
  const caducoMirado=useRef({clave:"",r:null});
  const mirarCaduco=async(metaNueva)=>{
    const id=profile.id;
    const clave=[id,toKey(),profile.target_kcal,profile.goal_weight,weights.length].join("|");
    if(metaNueva==null&&caducoMirado.current.clave===clave) return caducoMirado.current.r;
    const {caduco,perfil}=await leerObjetivo(id,metaNueva);
    const r=caduco?{datos:caduco,perfil}:null;
    if(metaNueva==null&&perfil) caducoMirado.current={clave,r};
    return r;
  };
  const cerrarCaduco=()=>{ const d=caducoInicio?.datos; setCaducoInicio(null); sfx("tap"); if(d&&profile?.id) apuntarVisto(profile.id,claveVisto(d,leerVistos(profile.id))); };
  const renovarCaduco=(r)=>{
    setCaducoInicio(null);
    const nuevo={...profile,...r.perfil};
    setProfile(nuevo);
    guardarObjetivo(profile,r);
    showT({icon:"🎯",title:lang==="en"?"Goal up to date!":"¡Objetivo al día!",
      sub:nuevo.plan==="standard"?(lang==="en"?"Your next plan will use these calories.":"Tu próxima programación saldrá con estas calorías."):(r.res.loseGain?((x)=>lang==="en"?`We'll go over it in ${x}.`:`En ${x} lo repasamos.`)(textoPlazo(Math.min(r.res.plazo||PLAZO_ANTIGUO,PLAZO_ANTIGUO),lang)):(lang==="en"?"We'll go over it when it's time.":"Cuando toque, lo repasamos."))});
  };
  useEffect(()=>{
    if(!profile?.id||screen!=="main"||tab!=="home"||consejo||caducoInicio) return;
    const id=profile.id;
    if(lsGet(`gbh:consejodia:${id}`,"")===toKey()) return;
    let tm=null, vueltas=0, vivo=true;
    const mirar=async()=>{
      try{
        const tuto=lsGet(`gbh:tuto:${id}`,null);
        if(typeof tuto==="string"&&tuto!=="done"&&!tuto.startsWith("skip")) return;     // tutorial a medias
        if(lsGet(`gbh:consejodia:${id}`,"")===toKey()) return;
        // Algo abierto (o la pantalla en segundo plano): se vuelve a mirar, sin gastar el día.
        if(consejoBloqueoRef.current||document.hidden){ if(++vueltas<20) tm=setTimeout(mirar,4000); return; }
        const ctx=consejoCtxRef.current(), vistos=leerVistos(id);
        if(ctx.plan!=="premium"&&ctx.targetKcal&&!ctx.enPausa&&!Object.values(vistos).includes(toKey())){
          const o=await mirarCaduco();
          if(!vivo||lsGet(`gbh:consejodia:${id}`,"")===toKey()) return;
          if(consejoBloqueoRef.current){ if(++vueltas<20) tm=setTimeout(mirar,4000); return; }   // se abrió algo mientras leía
          if(o&&sePuedePreguntar(o.datos,vistos,toKey())){ lsSet(`gbh:consejodia:${id}`,toKey()); setCaducoInicio(o); return; }
        }
        const c=elegirConsejo(ctx,{vistos,ultimoDia:"",hoy:toKey(),lang});
        if(!c) return;
        lsSet(`gbh:consejodia:${id}`,toKey());
        setConsejo(c);
      }catch(e){ console.warn("consejo:",e); }
    };
    tm=setTimeout(mirar,4000);
    return ()=>{ vivo=false; clearTimeout(tm); };
  // logs y weights a propósito: cada llegada del servidor reinicia la espera y se decide con datos frescos
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id,screen,tab,logs,weights,planFechaGen,lang,consejo,caducoInicio]);
  const cerrarConsejo=(c)=>{
    setConsejo(null); sfx("tap");
    if(profile?.id) apuntarVisto(profile.id,c.id);
  };
  // Lleva hasta un trozo de pantalla que quizá aún se está cargando.
  const desplazarA=(sel)=>{ let n=0; const ir=()=>{ const e=document.querySelector(sel);
    if(e) e.scrollIntoView({behavior:REDUCED_MOTION?"auto":"smooth",block:"center"}); else if(++n<20) setTimeout(ir,150); }; setTimeout(ir,120); };
  // Y si es una tarjeta plegada, la abre.
  const abrirAncla=(sel)=>{ let n=0; const ir=()=>{ const b=document.querySelector(`${sel} button[aria-expanded]`);
    if(b){ if(b.getAttribute("aria-expanded")==="false") b.click(); desplazarA(sel); } else if(++n<20) setTimeout(ir,150); }; setTimeout(ir,300); };
  const irDesdeConsejo=(c)=>{
    cerrarConsejo(c);
    const d=c.dest||"";
    if(d==="plan") setTab("plan");
    else if(d==="plan:ayer"){ const a=new Date(); a.setDate(a.getDate()-1); setTab("plan"); setPlanVista({dia:a.getDay()||7}); }
    else if(d.startsWith("plan:")){ setTab("plan"); setPlanVista(d.slice(5)); }
    else if(d==="peso"||d==="objetivo"){ setMedidasVista("peso"); irA(d); }
    else if(d==="medidas"){ irA("peso"); setMedidasVista("cuerpo"); }
    else if(d==="ciclo"){ setMedidasVista("peso"); irA("peso"); desplazarA('[data-consejo="ciclo"]'); }
    else if(d==="ranking"||d==="ranking:gym"){ setRankAmbito(d==="ranking"?"global":"gym"); irA("ranking"); }
    else if(d==="pausa"){ setPausaOpen(true); desplazarA('[data-consejo="pausa"]'); }
    else if(d==="home:pasos") desplazarA('[data-tuto="pasos"]');
    else if(d==="avisos") setShowAvisos(true);
    else if(d==="foto") abrirFotoInicio();
    else if(d==="cafeina") setCafeinaAbierta(true);
    else if(d==="creatina") abrirCreatina();
    else if(d==="quiz") setShowQuiz(true);
    else if(d==="ruleta") setShowRuleta(true);
    else if(d==="desafios") setShowChallenges(true);
    else if(d==="juego"){ cargarPartidasHoy(); setZonaJuego(true); }
    else if(d==="bo") setPanelBo(true);
    else if(d==="perfil"){ setShowPhotoPicker(true); desplazarA('[data-consejo="gimnasio"]'); }
    else if(d==="pareja"||d==="invitar"){ setTab("tu"); abrirAncla(`[data-consejo="${d}"]`); }
    else if(d==="fuentes") setFuentesTema(null);
    else if(["receta","tu","afiliados"].includes(d)) setTab(d);
  };
  const pasosMovil=usePasosMovil({
    nativo:ES_NATIVO, activo:profile?.pasos_movil_activo===true, perfilId:profile?.id||null, hoyKey,
    puedePedir: tab==="home" && !tutoPaso && !pinPrompt && !avisosTarjeta && !showAvisos,
    pasosGuardados:steps, guardarPasos:(v)=>updSteps(v,{auto:true}), guardarRastro:guardarRastroPasos,
    leerLocal:lsGet, escribirLocal:lsSet,
  });
  // Lo que enseña la misión: nunca menos de lo guardado (lo apuntado a mano no se pierde).
  const pasosVista = pasosMovil.estado==="vivo" ? Math.max(steps, pasosMovil.total||0) : steps;

  // El pesaje con un valor dado. Lo usan la pestaña Peso (saveW) y «Pregúntale a Bo» (3-oct-2026,
  // BRIEF §18): la misma regla para los dos, y {ok} para que Bo sepa qué decir.
  const guardarPeso=async(val,isEdit=false)=>{
    if(!puedePesarseHoy()||isNaN(val)||val<20||val>300)return {ok:false,motivo:"ventana"};
    // El pesaje es por VENTANA: si ya hay uno en la ventana en curso (p.ej. el sábado y hoy
    // es domingo), editamos esa misma fila —no creamos otra— y conservamos su fecha real.
    // El pesaje del miércoles es otra ventana y otra fila.
    const existing=pesajeEnVentana(weights);
    const targetDate=existing?existing.date:toKey();
    const alreadyLogged=!!existing;
    const nw=weights.filter(w=>w.date!==targetDate);
    nw.push({date:targetDate,weight:val});nw.sort((a,b)=>a.date>b.date?1:-1);
    setWeights(nw);lsSet(`gbh:weights:${profile.id}`,nw);
    // on_conflict → editar sobrescribe la fila (profile_id+log_date) en vez de duplicarla.
    await sbReq("POST","weight_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:targetDate,weight_kg:val});
    // Solo dar XP/gemas la primera vez, no en ediciones
    if(!alreadyLogged&&!isEdit){
      sfx("coin");
      await addXG(10,5);
      if(nw.length>=4){const l4=nw.slice(-4).map(w=>w.weight);const ma=l4.reduce((a,b)=>a+b,0)/4;if(val<ma){setConfetti(true);setTimeout(()=>setConfetti(false),2400);showT({icon:"📉",title:"¡Tendencia bajando!",sub:"La línea va en la dirección correcta 💚"});}}
      await chkBadges(streak,nw,badges);
    }
    return {ok:true};
  };
  const saveW=async(isEdit=false)=>{
    const val=parseFloat(wInput);if(!puedePesarseHoy()||isNaN(val)||val<20||val>300)return;
    setWInput("");
    await guardarPeso(val,isEdit);
    // Tras guardar: ir directamente a la gráfica (modo vista)
    setWeightMode("chart");
  };

  const saveUserPhoto = (b64) => {
    // Comprimir a máx 256×256 antes de guardar (evita exceder cuota localStorage)
    const img = new Image();
    img.onload = () => {
      const MAX = 256;
      const scale = Math.min(MAX/img.width, MAX/img.height, 1);
      const w = Math.round(img.width  * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL("image/jpeg", 0.72);
      setUserPhoto(compressed);
      lsSet("gbh:userPhoto", compressed);
      // Guardar también en Supabase para que sobreviva a borrados de caché
      if(profile?.id) sbReq("PATCH",`profiles?id=eq.${profile.id}`,{avatar_b64:compressed});
    };
    img.src = b64;
  };

  const saveProfileField = async (field, val) => {
    if(!profile) return;
    let updated = {...profile};
    if(field==="name")  updated.name  = val.trim();
    if(field==="email") updated.email = val.trim().toLowerCase();
    if(field==="goal"){
      const g = Math.round(parseFloat(String(val).replace(",","."))*10)/10;
      if(isNaN(g)) return;
      const no = metaNoVale(g,profile,weights.filter(x=>!x.isInitial).slice(-1)[0]?.weight ?? profile.initial_weight);
      if(no){ showT({icon:"⚖️",title:lang==="en"?"Goal not changed":"Meta sin cambiar",sub:no==="bajo"
        ?(lang==="en"?`For your height, a healthy weight starts at ${pesoMinimoSano(profile.height_cm)} kg.`:`Para tu altura, un peso sano empieza en ${String(pesoMinimoSano(profile.height_cm)).replace(".",",")} kg.`)
        :(lang==="en"?"Write it in kilos, for example 70.":"Escríbela en kilos, por ejemplo 70.")}); return; }
      updated.goal_weight=g;
    }
    if(field==="height"){
      const h = parseInt(val,10);
      if(!isNaN(h)&&h>=100&&h<=250) updated.height_cm=h;
    }
    if(field==="weight"){
      const w = parseFloat(val);
      if(!isNaN(w)&&w>20&&w<300){
        updated.initial_weight = w;
        const nw = weights.filter(x=>!x.isInitial);
        // Mantener la fecha original del punto inicial si ya existe
        const existingInitDate = weights.find(x=>x.isInitial)?.date || toKey();
        nw.unshift({date:existingInitDate,weight:w,isInitial:true});
        setWeights(nw);
        lsSet(`gbh:weights:${profile.id}`, nw);
        await sbReq("POST","weight_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:existingInitDate,weight_kg:w});
      }
    }
    setProfile(updated);
    lsSet(`gbh:p:${updated.id}`, updated);
    await sbReq("PATCH",`profiles?id=eq.${profile.id}`,{name:updated.name,email:updated.email,initial_weight:updated.initial_weight,goal_weight:updated.goal_weight||null,height_cm:updated.height_cm||null});
    // Meta nueva con las calorías de la antigua: se ofrece ponerlas al día en el momento.
    if(field==="goal"&&updated.goal_weight!==profile.goal_weight&&profile.plan!=="premium"&&profile.target_kcal){
      const o=await mirarCaduco(updated.goal_weight);
      if(o?.datos.motivo==="meta_cambiada"){ setShowPhotoPicker(false); lsSet(`gbh:consejodia:${profile.id}`,toKey()); setCaducoInicio(o); }
    }
  };

  // Ranking de mi gimnasio. Nunca cae al global ni a lo guardado en el móvil: sin red se dice.
  const loadRankingGym = async () => {
    const id=profile?.id; if(!id) return;
    setRankGym(null);
    const r = await sbPinRpc("gbh_ranking_gimnasio", { p_profile: id });
    setRankGym({ id, r: r?.ok ? { ...r, filas: filasRankingGimnasio(r) } : null });
  };
  const loadRanking = async () => {
    setRankLoading(true);
    // Ranking usa anon key directamente — política profiles_select_for_ranking USING(true)
    const rankFetch = async (path) => {
      try {
        const r = await fetch(`${SB}/rest/v1/${path}`, {
          method: "GET",
          headers: gbhHeaders()
        });
        if(!r.ok) return null;
        return r.json();
      } catch { return null; }
    };
    // Fase 2b: el ranking viene de la RPC gbh_ranking (nombre + progreso, lo que
    // la política de privacidad declara). Si no existiera, lecturas antiguas.
    let data = null, wLogsPre = null;
    const viaRpc = await sbPinRpc("gbh_ranking", { p_limit: 50 });
    if(Array.isArray(viaRpc) && viaRpc.length){
      data = viaRpc;
      wLogsPre = viaRpc.filter(p=>p.last_weight!=null).map(p=>({ profile_id:p.id, weight_kg:p.last_weight, log_date:FECHA_RELLENO }));
    }
    if(data===null) data = await rankFetch("profiles?select=id,name,xp,gems,streak,initial_weight,bo_nombre,bo_color,bo_equipados&order=xp.desc&limit=50");
    // Fallbacks: sin columnas de Bo (SQL aún no ejecutado) → sin streak
    if(data===null){
      data = await rankFetch("profiles?select=id,name,xp,gems,streak,initial_weight&order=xp.desc&limit=50");
    }
    if(data===null){
      data = await rankFetch("profiles?select=id,name,xp,gems,initial_weight&order=xp.desc&limit=50");
    }
    if(data!==null && !data.length){
      console.warn("[ranking] profiles devolvió 0 filas — revisa la política RLS de SELECT (profiles_select_for_ranking USING(true))");
    }
    if(data?.length){
      // Pesos desde Supabase: weight_logs de todos los perfiles del ranking
      const ids=data.map(p=>p.id).join(",");
      const wLogs = wLogsPre || (await rankFetch(`weight_logs?profile_id=in.(${ids})&select=profile_id,weight_kg,log_date&order=log_date.asc`)||[]);
      // ¿Sabe esta carga CUÁNDO se pesó cada uno? Leyendo weight_logs, siempre;
      // por la RPC, solo desde que devuelve last_weight_date (8-sep-2026). Es la
      // pregunta por la FUENTE, y no se puede deducir de que un paciente tenga
      // la fecha vacía: eso significa que no se ha pesado nunca, que sí filtra.
      const fechasConocidas = (wLogsPre===null) || data.some(p=>"last_weight_date" in p);
      const enriched = data.map(p=>{
        // Racha: viene del campo streak de Supabase
        const streak = p.streak || 0;
        // Peso: initial_weight del perfil + último registro en weight_logs
        const pW=wLogs.filter(w=>w.profile_id===p.id);
        const initW=p.initial_weight??null;
        // Colapsar por fecha (1 valor por día) y tomar el peso del día MÁS RECIENTE.
        // Robusto si quedaran filas duplicadas del mismo día por ediciones antiguas.
        const byDate={}; pW.forEach(w=>{ byDate[w.log_date]=w.weight_kg; });
        const dKeys=Object.keys(byDate).sort();
        const lastW=dKeys.length?byDate[dKeys[dKeys.length-1]]:null;
        const weightDiff=(initW!==null&&lastW!==null)?parseFloat((lastW-initW).toFixed(1)):null;
        const weightAbs=weightDiff!==null?Math.abs(weightDiff):0;
        // Fecha de ESE pesaje, para el filtro de regularidad. La sirve la RPC
        // (last_weight_date); si se leyó weight_logs directamente, es la clave
        // más reciente — descartando el centinela, que no es una fecha real.
        const lastWeightDate = p.last_weight_date
          || (dKeys.length && dKeys[dKeys.length-1]!==FECHA_RELLENO ? dKeys[dKeys.length-1] : null);
        return {...p, streak, weightDiff, weightAbs, lastWeightDate, fechaConocida:fechasConocidas};
      });
      // 🎮 Puntos de juego de la semana en curso
      const jr = await rankFetch("v_ranking_juego_semanal?select=profile_id,puntos_semana")||[];
      const jMap = {}; (Array.isArray(jr)?jr:[]).forEach(r=>{ jMap[r.profile_id]=r.puntos_semana||0; });
      enriched.forEach(p=>{ p.juegoPts = jMap[p.id]||0; });
      enriched.sort((a,b)=>b.weightAbs-a.weightAbs||(b.xp||0)-(a.xp||0));
      setRanking(enriched);
    } else {
      // Fallback: solo perfiles en localStorage
      const local = Object.keys(localStorage)
        .filter(k=>k.startsWith("gbh:p:"))
        .map(k=>lsGet(k,{}))
        .filter(p=>p.id&&p.name);
      const enriched = local.map(p=>{
        const logs = lsGet(`gbh:logs:${p.id}`,[]);
        let streak=0;const d=new Date();
        while(true){if(logs.find(l=>l.date===toKey(d)&&l.diet)){streak++;d.setDate(d.getDate()-1);}else break;}
        const wLogs2 = lsGet(`gbh:weights:${p.id}`,[]);
        const initE = wLogs2.find(w=>w.isInitial);
        const lastE = wLogs2.filter(w=>!w.isInitial).slice(-1)[0];
        const iW = initE?.weight ?? p.initial_weight ?? null;
        const lW2 = lastE?.weight ?? null;
        const wDiff2 = (iW!==null&&lW2!==null) ? parseFloat((lW2-iW).toFixed(1)) : null;
        return {...p, streak, weightDiff:wDiff2, weightAbs:wDiff2!==null?Math.abs(wDiff2):0,
                lastWeightDate: lastE?.date ?? null, fechaConocida:true};
      }).sort((a,b)=>(b.xp||0)-(a.xp||0));
      enriched.sort((a,b)=>b.weightAbs-a.weightAbs||(b.xp||0)-(a.xp||0));
      setRanking(enriched);
    }
    setRankLoading(false);
  };

  const onQuizComplete = async (xpG, gemG) => {
    const today = toKey();
    lsSet("gbh:quiz:"+profile.id+":"+today, true);
    setQuizDone(true);
    // Persistir en Supabase para que sobreviva a borrados de caché
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:today,quiz_done:true});
    await addXG(xpG, gemG);
  };

  const onChestCollect = async (xpG, gemG) => {
    lsSet("gbh:chestLastOpened", streak);
    setChestOpened(streak);
    patchWeeklyState(profile.id, mergeWeeklyState(profile.id, { chestStreakLast: streak }));
    await addXG(xpG, gemG);
  };

  // subscribeNotifications / dismissNotifBanner eliminados con las push
  // (6-ago-2026). No pedimos un permiso que no vamos a usar.

  const claimChallenge = async (ch) => {
    const {w,y}=getISOWeek();
    const key=`gbh:challenges:${y}:${w}`;
    if(claimedChallenges.includes(ch.id)) return; // anti doble-tap
    const claimed=[...claimedChallenges,ch.id];
    setClaimedChallenges(claimed);
    lsSet(key,claimed);
    // Persistir en Supabase: sobrevive a borrados de caché (anti-farmeo)
    patchWeeklyState(profile.id, mergeWeeklyState(profile.id, { challenges: { [`${y}:${w}`]: claimed } }));
    await addXG(ch.xp, ch.gems);
  };

  const onRuletaCollect = async (xpG, gemG) => {
    sfx("ruletteWin");
    const today = toKey();
    lsSet("gbh:ruleta:"+profile.id+":"+today, true);
    setRuletaDone(true);
    // Persistir en Supabase para que sobreviva a borrados de caché
    sbReq("POST","daily_logs?on_conflict=profile_id,log_date",{profile_id:profile.id,log_date:today,ruleta_done:true});
    await addXG(xpG, gemG);
  };

  const onWeekChestCollect = async (xpG, gemG) => {
    const {w,y} = getISOWeek();
    lsSet(`gbh:weekChest:${y}:${w}`, true);
    patchWeeklyState(profile.id, mergeWeeklyState(profile.id, { weekChest: { [`${y}:${w}`]: true } }));
    await addXG(xpG, gemG);
  };

  const tapSheep=()=>{const n=taps+1;setTaps(n);if(tapRef.current)clearTimeout(tapRef.current);tapRef.current=setTimeout(()=>setTaps(0),2500);if(n>=5){setTaps(0);if(getSesion()?.admin===true){setVistaAdmin('home');setScreen("admin");loadAdmin();}else{setPinVal("");setPinErr(false);setPinGate(true);}}};
  // Reacción al toque de Bo: se apila sobre tapSheep, que sigue siendo la puerta
  // del PIN. La respuesta es SIEMPRE positiva, aunque el estado fuera hambrienta.
  const [boToque, setBoToque] = useState(false);
  const tocarBo = () => {
    tapSheep();                          // la puerta del PIN sigue funcionando igual
    if (boToque) return;                 // los toques rápidos no se encadenan
    setBoToque(true);
    haptic("toma"); sfx("tap");
    setTimeout(() => setBoToque(false), 620);
  };
  // MAESTRO-2026-1234: el PIN de 4 cifras vivía aquí, en claro dentro del bundle público, y la
  // puerta era solo del cliente. Ahora el panel se abre con la sesión de la cuenta de administración
  // (gbh_login_pin → gbh_sesiones.es_admin), la misma que comprueba gbh_es_admin() en la base.
  const loadAdmin=async()=>{
    const d=await sbReq("GET","admin_overview?select=*")||[];
    // Plan de servicio por paciente para el filtro del panel. Se calcula el
    // plan EFECTIVO: la degradación trial→free y plan_until→free vive en la
    // sesión del paciente, así que quien caduca y no vuelve a abrir la app se
    // queda en 'standard' en la BD para siempre. Aquí se detecta con los datos
    // frescos del servidor y (a) se muestra ya como free, (b) se CURA la BD
    // con un PATCH condicionado en servidor: los filtros del path repiten las
    // condiciones, de modo que si algo cambió entre el GET y el PATCH (p.ej.
    // el webhook de Stripe acaba de poner plan_until), el PATCH es un no-op.
    // Espeja exactamente las reglas de la sesión del paciente, incluido el
    // margen de 5 días de plan_until (reintentos de cobro de Stripe).
    try{
      const pl=await sbReq("GET","profiles?select=id,plan,trial_ends_at,plan_until");
      if(Array.isArray(pl)){
        const now=Date.now();
        const ef={}, curar=[];
        pl.forEach(x=>{
          let e=x.plan||'standard';
          if(x.plan==='standard'){
            if(x.trial_ends_at && !x.plan_until){
              const f=Date.parse(x.trial_ends_at);
              if(!isNaN(f)&&f<=now){ e='free'; curar.push({id:x.id,tipo:'trial'}); }
            } else if(!x.trial_ends_at && x.plan_until){
              const f=Date.parse(x.plan_until);
              if(!isNaN(f)&&f+5*86400000<=now){ e='free'; curar.push({id:x.id,tipo:'planuntil'}); }
            }
          }
          ef[x.id]=e;
        });
        setPlanAdmin(ef);
        curar.forEach(c=>{
          const filtro = c.tipo==='trial'
            ? `profiles?id=eq.${c.id}&plan=eq.standard&plan_until=is.null&trial_ends_at=lte.${encodeURIComponent(new Date().toISOString())}`
            : `profiles?id=eq.${c.id}&plan=eq.standard&trial_ends_at=is.null&plan_until=lte.${encodeURIComponent(new Date(now-5*86400000).toISOString())}`;
          try{ sbReq("PATCH", filtro, {plan:"free"}); }catch{}
        });
      }
    }catch(e){/* sin plan: todos salen como Normal */}
    // Actividad real (vista patient_activity). Si la vista aún no existe en
    // Supabase, el panel sigue funcionando exactamente igual que antes.
    try{
      const act=await sbReq("GET","patient_activity?select=*");
      if(Array.isArray(act)&&act.length) setActAdmin(Object.fromEntries(act.map(x=>[x.id,x])));
    }catch(e){/* sin vista: sin marcas de actividad, nada se rompe */}
    if(d.length){ setAllP(d); }
    else { setAllP(Object.keys(localStorage).filter(k=>k.startsWith("gbh:p:")).map(k=>lsGet(k,{})).filter(p=>p.id)); }
    // Cumplimiento por comida de hoy + última nota (de los últimos 8 días) por paciente
    try{
      const desde=(()=>{const x=new Date();x.setDate(x.getDate()-8);return toKey(x);})();
      const rows=await sbReq("GET",`daily_logs?log_date=gte.${desde}&select=profile_id,log_date,meals_log,day_note&order=log_date.desc`);
      if(Array.isArray(rows)){
        const hoy=toKey(); const m={};
        rows.forEach(r=>{ const id=r.profile_id; if(!id) return; if(!m[id]) m[id]={hoyMeals:null,nota:null,notaFecha:null};
          if(r.log_date===hoy && r.meals_log && m[id].hoyMeals===null) m[id].hoyMeals=r.meals_log;
          if(r.day_note && String(r.day_note).trim() && !m[id].nota){ m[id].nota=String(r.day_note).trim(); m[id].notaFecha=r.log_date; }
        });
        setLogsAdmin(m);
      }
    }catch{}
  };
  const buyShield=async()=>{if(gems<200){sfx("error");showT({icon:"💎",title:t("insufficientGems"),sub:t("needGemsShield")});return;}const u={...profile,gems:gems-200,shields:(profile.shields||0)+1};setProfile(u);lsSet(`gbh:p:${u.id}`,u);await sbReq("PATCH",`profiles?id=eq.${profile.id}`,{gems:u.gems,shields:u.shields});sfx("shield");showT({icon:"🛡️",title:t("shieldActivated"),sub:t("shieldProtected")});};

  const saveRecipeToBook = async () => {
    if(!dailyRecipe||!profile) return;
    if(gems < 20){ sfx("error"); showT({icon:"💎",title:t("insufficientGems"),sub:lang==="en"?"You need 20 💎 to save a recipe":"Necesitas 20 💎 para guardar una receta"}); return; }
    const alreadySaved = savedRecipes.some(r => r.recipe_id === dailyRecipe.id_receta);
    if(alreadySaved) return;
    // Descontar gemas
    const newGems = gems - 20;
    const updP = {...profile, gems: newGems};
    setProfile(updP); lsSet(`gbh:p:${profile.id}`, updP);
    sbReq("PATCH", `profiles?id=eq.${profile.id}`, {gems: newGems});
    // Guardar receta
    const entry = {
      profile_id: profile.id,
      recipe_id: dailyRecipe.id_receta,
      nombre: dailyRecipe.nombre,
      tipo: dailyRecipe.tipo,
      calorias: dailyRecipe.calorias,
      proteinas_g: dailyRecipe.proteinas_g,
      hidratos_g: dailyRecipe.hidratos_g,
      grasas_g: dailyRecipe.grasas_g,
      ingredientes: dailyRecipe.ingredientes,
      instrucciones: dailyRecipe.instrucciones,
      raciones: dailyRecipe.raciones||1,
      saved_at: new Date().toISOString(),
    };
    const newSaved = [entry, ...savedRecipes];
    setSavedRecipes(newSaved);
    lsSet(`gbh:saved_recipes:${profile.id}`, newSaved);
    await sbReq("POST", "saved_recipes", entry);
    sfx("recipe");
    showT({icon:"📖", title:t("recipeSavedToast"), sub:nomEn(dailyRecipe.nombre)});
  };

  const removeFromBook = async (recipeId) => {
    const newSaved = savedRecipes.filter(r => r.recipe_id !== recipeId);
    setSavedRecipes(newSaved);
    lsSet(`gbh:saved_recipes:${profile.id}`, newSaved);
    await sbReq("DELETE", `saved_recipes?profile_id=eq.${profile.id}&recipe_id=eq.${recipeId}`);
  };

  // ── RECETARIO COMPLETO: guardar (20💎) y descartar (gratis) desde el catálogo ──
  // El paciente que busca a mano ("carne de 500 kcal") puede cerrar el circuito
  // sin esperar a que la receta caiga en su plan. Comparación por recipe_id Y
  // por nombre normalizado: las entradas creadas desde el plan pueden llevar
  // id 'plan_slug' en vez del 'REC###' del catálogo.
  const _estaGuardada   = (rec)=>savedRecipes.some(s=>s.recipe_id===rec.id_receta
                            || normNombreG(s.nombre)===normNombreG(rec.nombre));
  const _estaDescartada = (rec)=>(descartadas||[]).some(d=>d.recipe_id===rec.id_receta
                            || normNombreG(d.nombre)===normNombreG(rec.nombre));
  const saveRecipeFromCatalog = async (rec) => {
    if(!rec||!profile||_estaGuardada(rec)) return;
    if(gems < 20){ sfx("error"); showT({icon:"💎",title:t("insufficientGems"),sub:lang==="en"?"You need 20 💎 to save a recipe":"Necesitas 20 💎 para guardar una receta"}); return; }
    if(_estaDescartada(rec)){
      // Guardar una descartada la RESTAURA primero (la señal nueva manda):
      // nadie paga 20 💎 por una receta para que el generador siga excluyéndola.
      await discardRecipeFromCatalog(rec, {silencioso:true});
    }
    // La lista de una categoría llega sin instrucciones: se piden ANTES de cobrar, para no guardar una receta sin pasos
    let instrucciones = rec.instrucciones;
    if(instrucciones === undefined && rec.id_receta){
      instrucciones = await leerInstrucciones(rec.id_receta);
      if(instrucciones === null){ sfx("error"); showT({icon:"📶",title:lang==="en"?"No connection":"Sin conexión",sub:lang==="en"?"Try again in a moment":"Prueba de nuevo en un momento"}); return; }
    }
    const newGems = gems - 20;
    const updP = {...profile, gems: newGems};
    setProfile(updP); lsSet(`gbh:p:${profile.id}`, updP);
    sbReq("PATCH", `profiles?id=eq.${profile.id}`, {gems: newGems});
    const entry = {
      profile_id: profile.id,
      recipe_id: rec.id_receta,
      nombre: rec.nombre, tipo: rec.tipo,
      calorias: rec.calorias, proteinas_g: rec.proteinas_g,
      hidratos_g: rec.hidratos_g, grasas_g: rec.grasas_g,
      ingredientes: rec.ingredientes, instrucciones,
      raciones: rec.raciones||1,
      saved_at: new Date().toISOString(),
    };
    const newSaved = [entry, ...savedRecipes];
    setSavedRecipes(newSaved);
    lsSet(`gbh:saved_recipes:${profile.id}`, newSaved);
    await sbReq("POST", "saved_recipes", entry);
    sfx("recipe");
    showT({icon:"📖", title:t("recipeSavedToast"), sub:nomEn(rec.nombre)});
  };
  const discardRecipeFromCatalog = async (rec, opts) => {
    if(!rec||!profile) return;
    if(_estaDescartada(rec)){
      // Toggle: restaurar (quitar del repositorio oculto)
      const fuera = (descartadas||[]).filter(d=>d.recipe_id===rec.id_receta
                      || normNombreG(d.nombre)===normNombreG(rec.nombre));
      const resto = (descartadas||[]).filter(d=>!fuera.includes(d));
      setDescartadas(resto); lsSet(`gbh:discarded:${profile.id}`,resto);
      fuera.forEach(q=>sbReq("DELETE",`discarded_recipes?profile_id=eq.${profile.id}&recipe_id=eq.${encodeURIComponent(q.recipe_id)}`));
      if(!opts?.silencioso){
        sfx("step");
        showT({icon:"↩️",title:lang==='en'?'Restored':'Restaurada',sub:lang==='en'?'It can appear in your plans again':'Podrá volver a aparecer en tus planes'});
      }
      return;
    }
    if(_estaGuardada(rec)){
      sfx("error");
      showT({icon:"📖",title:lang==='en'?'Saved recipe':'Está en tus guardadas',sub:lang==='en'?'Remove it from your recipe book first':'Quítala antes de tu recetario guardado'});
      return;
    }
    const entry = {
      profile_id: profile.id,
      recipe_id:  rec.id_receta || ('plan_'+normNombreG(rec.nombre).replace(/\s+/g,'_')),
      nombre:     rec.nombre,
      discarded_at: new Date().toISOString(),
    };
    const nuevos = [entry, ...(descartadas||[])];
    setDescartadas(nuevos); lsSet(`gbh:discarded:${profile.id}`,nuevos);
    sbReq("POST","discarded_recipes",entry);
    sfx("step");
    showT({icon:"🗑️",title:lang==='en'?'Noted!':'¡Anotada!',sub:lang==='en'?'It won\'t appear in your future plans':'No volverá a aparecer en tus próximos planes'});
  };

  const deleteAccount = async () => {
    if(!profile) return;
    const id = profile.id;
    const email = profile.email;
    // 1. Borrar en Supabase (orden: logs → logros → pesos → perfil)
    await sbReq("DELETE", `daily_logs?profile_id=eq.${id}`);
    await sbReq("DELETE", `achievements?profile_id=eq.${id}`);
    await sbReq("DELETE", `weight_logs?profile_id=eq.${id}`);
    await sbReq("DELETE", `profiles?id=eq.${id}`);
    // Fase 2b: cerrar la sesión por PIN (la fila de gbh_sesiones cae en cascada
    // con el perfil; esto limpia el token local aunque el DELETE fallara)
    try{ await sbPinRpc("gbh_logout",{}); }catch{}
    setSesion(null);
    // 2. Borrar todas las claves del usuario en localStorage
    const keysToDelete = Object.keys(localStorage).filter(k =>
      k.startsWith(`gbh:logs:${id}`) ||
      k.startsWith(`gbh:weights:${id}`) ||
      k.startsWith(`gbh:badges:${id}`) ||
      k.startsWith(`gbh:p:${id}`) ||
      k === `gbh:em:${email}` ||
      k === SESION_KEY ||
      k === "gbh:lastEmail" ||
      k === "gbh:userPhoto" ||
      k === "gbh:mute" ||
      k === "gbh:lang" ||
      k.startsWith("gbh:tlog:") ||
      k.startsWith("gbh:recipe:") ||
      k.startsWith("gbh:quiz:") ||
      k.startsWith("gbh:ruleta") ||
      k.startsWith("gbh:weekXP:") ||
      k.startsWith("gbh:weekChest:") ||
      k.startsWith("gbh:challenges:") ||
      k === getQueueKey() || k === QUEUE_KEY_BASE
    );
    keysToDelete.forEach(k => { try { localStorage.removeItem(k); } catch {} });
    // 3. Resetear estado y volver al registro
    setProfile(null);
    setLogs([]);
    setWeights([]);
    setBadges([]);
    setTLog({diet:false,steps:false,hydration:false,sleep:false});
    window.__gbhUID="";
    setShowPhotoPicker(false);
    _activeProfileId = null; // desactivar la cola del usuario que sale
    setScreen("landing");
  };

  const CSS=`
    *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}body{background:${T.bg};font-family:'Nunito',sans-serif;overflow-x:hidden;}
    /* Nada de recuadro azul ni de selección de texto al tocar lo que es pulsable:
       el gesto de los 5 toques en Bo llegaba a seleccionar el contenido. El texto
       normal (recetas, listas, chat) sigue siendo seleccionable y copiable. */
    button,a,[role="button"],.sin-sel{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    @keyframes aura{0%,100%{opacity:0.5;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}
    @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
    @keyframes bounce{0%,100%{transform:translateY(0) rotate(-3deg)}40%{transform:translateY(-16px) rotate(3deg)}65%{transform:translateY(-6px) rotate(-1deg)}} @keyframes headTilt{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
    @keyframes popIn{0%{transform:scale(0.65);opacity:0}100%{transform:scale(1);opacity:1}}
    @keyframes tomaBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
    @keyframes slideUp{from{transform:translateY(80px);opacity:0}to{transform:translateY(0);opacity:1}}
    @keyframes boToque{0%{transform:scale(1,1)}25%{transform:scale(1.12,0.88)}55%{transform:scale(0.94,1.08)}80%{transform:scale(1.03,0.97)}100%{transform:scale(1,1)}}
    .bo-toque{animation:boToque 0.62s cubic-bezier(0.34,1.56,0.64,1);transform-origin:50% 100%}
    @keyframes bounceIn{0%{transform:scale(0.5);opacity:0}60%{transform:scale(1.15)}80%{transform:scale(0.95)}100%{transform:scale(1);opacity:1}}
    @keyframes slideInLeft{from{transform:translateX(-24px);opacity:0}to{transform:translateX(0);opacity:1}}
    @keyframes confettiFall{0%{transform:translateY(-20px) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}
    @keyframes pulse{0%,100%{box-shadow:0 0 0 0 ${alpha(T.au1,0.55)}}50%{box-shadow:0 0 0 10px ${alpha(T.au1,0)}}}
    @keyframes confettiFall{to{transform:translateY(110vh) rotate(800deg);opacity:0}}
    @keyframes glow{0%,100%{box-shadow:0 6px 0 ${T.g3},0 0 18px ${alpha(T.g1,0.35)}}50%{box-shadow:0 6px 0 ${T.g3},0 0 38px ${alpha(T.g1,0.8)}}}
    @keyframes wobble{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
    @keyframes fadeInOut{0%{opacity:0}10%{opacity:1}75%{opacity:1}100%{opacity:0}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes scaleIn{0%{transform:scale(0.5);opacity:0}100%{transform:scale(1);opacity:1}}
    @keyframes zFloat{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-24px);opacity:0}}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}} @keyframes breatheSlow{0%,100%{transform:scale(1) rotate(-1deg)}50%{transform:scale(0.98) rotate(1deg)}} @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
    @keyframes slideDown{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}} @keyframes slideUp{from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}} @keyframes slideUp{from{transform:translateY(0);opacity:1}to{transform:translateY(-100%);opacity:0}}
    @keyframes rouletteSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes monedaGira{0%{transform:scale(0.3) rotateY(-540deg)}100%{transform:scale(1) rotateY(0deg)}}
    .moneda-gira{animation:monedaGira 1.1s cubic-bezier(0.16,1,0.3,1)}
    @keyframes fotoGira{0%{transform:perspective(500px) rotateY(-180deg)}100%{transform:perspective(500px) rotateY(0deg)}}
    .foto-gira{animation:fotoGira 0.9s 0.15s cubic-bezier(0.16,1,0.3,1) backwards}
    @keyframes cofreLuz{0%{opacity:0;transform:scale(0.3)}100%{opacity:1;transform:scale(1)}}
    .cofre-luz{animation:cofreLuz 0.6s 0.12s ease-out forwards}
    @keyframes chestShake{0%,100%{transform:rotate(-8deg) scale(1.05)}50%{transform:rotate(8deg) scale(1.1)}}
    @keyframes floatUp{0%{transform:translateY(0);opacity:1}80%{opacity:1}100%{transform:translateY(-90px);opacity:0}}
    @keyframes sparkle0{0%,100%{opacity:1;transform:scale(1) rotate(0deg)}50%{opacity:0.5;transform:scale(1.3) rotate(20deg)}}
    @keyframes sparkle1{0%,100%{opacity:0.7;transform:scale(0.9)}50%{opacity:1;transform:scale(1.2)}}
    @keyframes sparkle2{0%,100%{opacity:1;transform:scale(1.1) rotate(-15deg)}50%{opacity:0.6;transform:scale(0.8) rotate(15deg)}}
    input::placeholder{color:rgba(255,255,255,0.22)}input:focus{outline:none!important;border-color:${alpha(T.g1,0.75)}!important}
    ::-webkit-scrollbar{width:0}
    /* ── Capa de movimiento (brief 7-ago-2026) ─────────────────────────────────
       Todo lo de aquí son ENTRADAS y RESPUESTAS AL TOQUE: nada se mueve solo
       mientras el paciente lee. Curva de rebote suave (1.12); la de 1.56 se
       reserva para celebraciones. Ninguna pasa de 400 ms. */
    button:active{transform:translateY(2px) scale(0.985)!important;transition:transform 0.08s ease-out!important}
    /* Centradas que, si no caben, se desplazan enteras: con center a secas la parte de arriba queda fuera */
    .centro-col{justify-content:flex-start!important;overflow-y:auto!important}
    .centro-col::before,.centro-col::after{content:"";margin:auto}
    .centro-fila{align-items:flex-start!important;overflow-y:auto!important}
    .centro-fila>*{margin:auto!important}
    @keyframes tabIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
    .tab-in{animation:tabIn 0.2s cubic-bezier(0.34,1.12,0.64,1) backwards}
    .stagger-in{animation:popIn 0.26s backwards cubic-bezier(0.34,1.12,0.64,1)}
    .bar-grow{transition:width 0.6s cubic-bezier(0.22,1,0.36,1)}
    /* prefers-reduced-motion del SISTEMA: apaga SOLO esta capa nueva. Las
       celebraciones y los pops de registro siguen intactos a propósito —
       MIUI y el ahorro de batería activan esta preferencia por su cuenta y
       ya se documentó que eso mataba lo que sostiene la retención. Para
       apagarlo TODO está la clave de la app gbh:reducemotion. */
    @media (prefers-reduced-motion: reduce){
      .tab-in,.stagger-in{animation:none!important}
      .bar-grow{transition:none!important}
      button:active{transform:none!important}
    }
    .nav-scroll::-webkit-scrollbar{display:none}.nav-scroll{scrollbar-width:none;-ms-overflow-style:none;}
    .gbh-select{width:100%;background:rgba(255,255,255,0.07);border:2px solid ${T.bW};border-radius:14px;padding:14px 16px;color:${T.cr};font-size:15px;font-weight:700;font-family:'DM Sans',sans-serif;-webkit-appearance:none;appearance:none;cursor:pointer;outline:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23FFC800' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 16px center;}
    .gbh-select:focus{border-color:${alpha(T.g1,0.75)};}
    .gbh-select option{background:${T.bgCard};color:${T.cr};}
    input[type=range].gbh-slider{-webkit-appearance:none;appearance:none;width:100%;height:8px;border-radius:8px;background:rgba(255,255,255,0.15);outline:none;cursor:pointer;margin:14px 0;}
    input[type=range].gbh-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,${T.g1},${T.g2});box-shadow:0 3px 8px rgba(0,0,0,0.5),0 0 0 3px ${T.g3};cursor:pointer;}
    input[type=range].gbh-slider::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,${T.g1},${T.g2});box-shadow:0 3px 8px rgba(0,0,0,0.5),0 0 0 3px ${T.g3};cursor:pointer;border:none;}
    input[type=range].gbh-slider::-webkit-slider-runnable-track{height:8px;border-radius:8px;background:rgba(255,255,255,0.15);}
    input[type=range].gbh-slider::-moz-range-track{height:8px;border-radius:8px;background:rgba(255,255,255,0.15);}
    input[type=range].gbh-slider-sm{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:6px;background:rgba(255,255,255,0.15);outline:none;cursor:pointer;margin:10px 0;}
    input[type=range].gbh-slider-sm::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:50%;background:linear-gradient(135deg,${T.g1},${T.g2});box-shadow:0 2px 6px rgba(0,0,0,0.5),0 0 0 2px ${T.g3};cursor:pointer;}
    input[type=range].gbh-slider-sm::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:linear-gradient(135deg,${T.g1},${T.g2});box-shadow:0 2px 6px rgba(0,0,0,0.5),0 0 0 2px ${T.g3};cursor:pointer;border:none;}
  `;

  // Cada pantalla se abre por arriba y al volver a la anterior se queda donde estaba.
  usarSitio(screen==="admin"?(vistaAdmin==="home"?"admin":`admin/${vistaAdmin}`)
    :screen!=="main"?screen
    :tab!=="receta"||recipeView==="menu"?`main/${tab}`:`main/receta/${recipeView}${completoCat?`/${completoCat.id||completoCat}`:""}`);
  // Cargar ranking cuando se activa la pestaña
  useEffect(()=>{ if(tab==="progreso"&&progVista==="ranking") (rankAmbito==="gym"?loadRankingGym:loadRanking)(); },[tab,progVista,rankAmbito,profile?.id]);
  useEffect(()=>{ if(tab==="receta"&&!dailyRecipe&&!recipeLoading) fetchDailyRecipe(); },[tab]);
  useEffect(()=>{ if(tab==="receta") cargarPlatosFoto(); },[tab]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{ if(tab==="receta"){ setRecipeView("menu"); setCompletoCat(null); setBusqTexto(""); setBusqResults(null); setBusqLoading(false); } },[tab]);
  // Cuenta de recetas por categoría (consulta ligera: solo tipo+categoria, una vez).
  // Se muestra en los botones del recetario y como total, y se actualiza sola al
  // crecer el recetario porque cuenta lo que hay en Supabase.
  useEffect(()=>{
    if(tab!=="receta" || recCountsRef.current) return;
    recCountsRef.current = true;
    (async()=>{
      try{
        const data = await sbLeerTodo("recipes?select=tipo,categoria&order=id_receta.asc");
        const rows = Array.isArray(data)?data:[];
        const byId = {};
        for(const cat of CATS_COMPLETO) byId[cat.id] = rows.filter(cat.match).length;
        setRecCounts({total:rows.length, byId});
      }catch(e){ recCountsRef.current=false; }  // reintentará al reentrar
    })();
  },[tab]);  // eslint-disable-line react-hooks/exhaustive-deps
  const [langSwitching, setLangSwitching] = useState(false);
  const [iabCopiado, setIabCopiado] = useState(false);
  const [iabSeguir, setIabSeguir] = useState(false);

  // Cambia idioma con pantalla de carga intermedia
  const switchLang = async (newLang) => {
    if(newLang === lang) return;
    setLangSwitching(true);
    // Guardar nuevo idioma
    lsSet("gbh:lang", newLang);
    setLang(newLang);
    // Limpiar caché de receta para forzar re-fetch en nuevo idioma
    const todayKey = toKey();
    lsSet(`gbh:recipe:${todayKey}`, null);
    lsSet(`gbh:recipe:current:${todayKey}`, null);
    // Limpiar receta en estado para que se recargue
    setDailyRecipe(null);
    // Pequeña pausa para que la pantalla de carga sea visible
    await new Promise(r => setTimeout(r, 800));
    setLangSwitching(false);
    // Si estamos en la pestaña de receta, recargar
    if(tab === "receta") fetchDailyRecipe();
  };

  const inp={width:"100%",background:"rgba(255,255,255,0.07)",border:`2px solid ${T.bW}`,borderRadius:16,padding:"15px 18px",color:T.cr,fontSize:16,fontWeight:700,fontFamily:"'DM Sans',sans-serif"};

  // ── INSTAGRAM IN-APP BROWSER DETECTION ───────────────────────────────────────
  // Instagram y Facebook abren los enlaces en su propio webview, con el
  // localStorage aislado del navegador real: la sesión aparecería vacía y los
  // datos "desaparecidos". Por eso se intercepta y se invita a salir.
  //
  // CLAVE (15-ago-2026): no hay forma FIABLE de salir de un webview por código.
  // El intent:// de Android falla sin Chrome y el x-safari-https:// de iOS no es
  // oficial. Por eso el botón es solo el primer intento y la vía manual está
  // SIEMPRE visible: es la única que funciona seguro.
  const isInstagramIAB = useMemo(() => {
    const ua = navigator.userAgent || "";
    return /Instagram|FBAN|FBAV|FB_IAB|FB4A|FBIOS/.test(ua);
  }, []);

  if (isInstagramIAB && !iabSeguir) {
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

    // ?iab=1 marca a quien llega tras dar el salto: es la única forma de saber
    // cuántos se pierden aquí, que hoy es un agujero ciego del único canal.
    const urlSalida = (() => {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("install", "1");
        u.searchParams.set("iab", "1");
        return u.toString();
      } catch {
        return "https://app.gbhnutricion.es/?install=1&iab=1";
      }
    })();
    const urlCorta = urlSalida.replace(/^https?:\/\//, "").split("?")[0];

    const abrirFuera = () => {
      if (isIOS) {
        window.location.href = urlSalida.replace(/^https?:\/\//, "x-safari-https://");
      } else {
        window.location.href =
          "intent://" + urlSalida.replace(/^https?:\/\//, "") +
          "#Intent;scheme=https;action=android.intent.action.VIEW;end";
      }
    };

    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(urlSalida);
        setIabCopiado(true);
        setTimeout(() => setIabCopiado(false), 2500);
      } catch {
        // Si el webview no da permiso, se selecciona para copiar a mano.
        const el = document.getElementById("gbh-url-salida");
        if (el) {
          const r = document.createRange();
          r.selectNodeContents(el);
          const s = window.getSelection();
          s.removeAllRanges();
          s.addRange(r);
        }
      }
    };

    return (
      <LangCtx.Provider value={lang}>
        <div style={{
          fontFamily: "'Nunito',sans-serif",
          background: `radial-gradient(ellipse at top, #1A3A10, ${T.bg})`,
          minHeight: "100vh", maxWidth: 420, margin: "0 auto",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          padding: "28px 22px", color: T.t1, textAlign: "center",
        }}>
          <style>{CSS}</style>

          <Sheep estado="feliz" equipados={[]} color="blanca" size={120} />

          {/* Texto FIJO. Antes rotaba con getSeconds() y salían frases que no
              decían qué hacer, además de cambiar en cada recarga. */}
          <div style={{ marginTop: 20, marginBottom: 8, fontSize: 25, fontWeight: 900, color: T.wh, lineHeight: 1.25 }}>
            {lang === "en" ? "You're almost in 🌱" : "Ya casi estás dentro 🌱"}
          </div>
          <div style={{
            fontSize: 14, color: T.t2, fontFamily: "'DM Sans',sans-serif",
            lineHeight: 1.55, marginBottom: 26, maxWidth: 300,
          }}>
            {lang === "en"
              ? "Instagram opens links in its own viewer, and your progress can't be saved there. Open it in your browser and you'll have your plan, your recipes and your sheep."
              : "Instagram abre los enlaces en su propio visor, y ahí tu progreso no se puede guardar. Ábrelo en tu navegador y tendrás tu plan, tus recetas y tu oveja."}
          </div>

          <button
            onClick={abrirFuera}
            style={{
              width: "100%", maxWidth: 320, padding: "17px 22px", borderRadius: 20,
              border: `3px solid ${T.g3}`,
              background: `linear-gradient(135deg,${T.g1},${T.g2})`,
              color: T.t1, fontSize: 17, fontWeight: 900, cursor: "pointer",
              boxShadow: `0 8px 0 ${T.g3}`, fontFamily: "'Nunito',sans-serif",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
              animation: "glow 2.5s ease-in-out infinite",
            }}>
            <span style={{ fontSize: 21 }}>{isIOS ? "🧭" : "🌐"}</span>
            {lang === "en" ? "Open in browser" : "Abrir en el navegador"}
          </button>

          {/* ── LA VÍA MANUAL, SIEMPRE VISIBLE ──────────────────────────────
              Es el cambio importante del brief: el botón de arriba puede no
              hacer nada y sin esto el usuario se queda sin salida. */}
          <div style={{
            width: "100%", maxWidth: 320, marginTop: 22, padding: "15px 16px",
            background: "rgba(255,255,255,0.06)",
            border: `1px solid ${T.bW}`, borderRadius: 16,
            fontFamily: "'DM Sans',sans-serif",
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.wh, marginBottom: 8 }}>
              {lang === "en" ? "Didn't open?" : "¿No se ha abierto?"}
            </div>
            <div style={{ fontSize: 13, color: T.t2, lineHeight: 1.55 }}>
              {lang === "en"
                ? <>Tap <b style={{ color: T.wh }}>{isIOS ? "⋯ (bottom right)" : "⋮ (top right)"}</b> and choose <b style={{ color: T.wh }}>“Open in browser”</b>.</>
                : <>Toca <b style={{ color: T.wh }}>{isIOS ? "⋯ (abajo a la derecha)" : "⋮ (arriba a la derecha)"}</b> y elige <b style={{ color: T.wh }}>«Abrir en el navegador»</b>.</>}
            </div>

            <div style={{ fontSize: 12, color: T.t2, marginTop: 12, marginBottom: 6 }}>
              {lang === "en" ? "Or copy this address:" : "O copia esta dirección:"}
            </div>
            {/* Seleccionable a propósito: si `clipboard` falla, se copia a mano. */}
            <div id="gbh-url-salida" style={{
              fontSize: 14, fontWeight: 700, color: T.au1,
              userSelect: "all", WebkitUserSelect: "all",
              wordBreak: "break-all", marginBottom: 10,
            }}>{urlCorta}</div>

            <button onClick={copiar} style={{
              width: "100%", padding: "11px 14px", borderRadius: 12,
              border: `2px solid ${T.bW}`, background: "rgba(255,255,255,0.08)",
              color: iabCopiado ? T.au1 : T.t1, fontSize: 14, fontWeight: 800,
              cursor: "pointer", fontFamily: "'Nunito',sans-serif",
            }}>
              {iabCopiado
                ? (lang === "en" ? "✓ Copied" : "✓ Copiado")
                : (lang === "en" ? "Copy address" : "Copiar dirección")}
            </button>
          </div>

          {/* Salida de emergencia: mejor una experiencia limitada que un muro. */}
          <button
            onClick={() => setIabSeguir(true)}
            style={{
              marginTop: 18, background: "none", border: "none",
              color: T.t2, fontSize: 12, textDecoration: "underline",
              cursor: "pointer", fontFamily: "'DM Sans',sans-serif",
            }}>
            {lang === "en"
              ? "Continue here anyway (progress may not be saved)"
              : "Continuar aquí de todos modos (el progreso puede no guardarse)"}
          </button>
        </div>
      </LangCtx.Provider>
    );
  }

  // ── LANG SWITCHING overlay ────────────────────────────────────────────────────
  if(langSwitching)return(
    <LangCtx.Provider value={lang}>
    <div style={{fontFamily:"'Nunito',sans-serif",background:T.bg,minHeight:"100vh",maxWidth:420,
      margin:"0 auto",display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",gap:20,color:T.t1}}>
      <style>{CSS}</style>
      <div style={{fontSize:40,animation:"spin 0.8s linear infinite",display:"inline-block"}}>
        {lang==="en"?"🇬🇧":"🇪🇸"}
      </div>
      <div style={{fontSize:16,fontWeight:900,color:T.g1}}>
        {lang==="en"?"Switching to English…":"Cambiando a Español…"}
      </div>
      <div style={{width:48,height:48,border:`4px solid ${alpha(T.g1,0.2)}`,
        borderTopColor:T.g1,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
    </div>
    </LangCtx.Provider>
  );

  // ── LOADING (sesión guardada, cargando perfil) ────────────────────────────────
  if(screen==="loading")return(
    <LangCtx.Provider value={lang}>
    <div style={{fontFamily:"'Nunito',sans-serif",background:T.bg,minHeight:"100vh",maxWidth:420,
      margin:"0 auto",display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",gap:20,color:T.t1}}>
      <style>{CSS}</style>
      <Mascot expr="happy" size={120}/>
      <div style={{fontSize:16,fontWeight:900,color:T.g1,letterSpacing:"0.05em"}}>{t("loading")}</div>
      <div style={{width:48,height:48,border:`4px solid ${alpha(T.g1,0.2)}`,
        borderTopColor:T.g1,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
    </div>
    </LangCtx.Provider>
  );

  // ── LANDING ───────────────────────────────────────────────────────────────────
  if(screen==="landing")return(
    <LangCtx.Provider value={lang}>
    <div style={{
      fontFamily:"'Nunito',sans-serif",
      background:`radial-gradient(ellipse at top, #1A3A10, ${T.bg})`,
      minHeight:"100vh",maxWidth:420,margin:"0 auto",
      display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",
      padding:"32px 24px 40px",color:T.t1,
      overflowX:"hidden",
    }}>
      <style>{CSS}</style>

      {/* Selector de idioma — arriba derecha */}
      <div style={{position:"fixed",top:16,right:16,display:"flex",gap:6,zIndex:100}}>
        {[{code:"es",flag:"🇪🇸"},{code:"en",flag:"🇬🇧"}].map(({code,flag})=>(
          <button key={code} onClick={()=>{ lsSet("gbh:lang",code); setLang(code); }}
            style={{fontSize:20,background:lang===code?alpha(T.g1,0.2):"rgba(255,255,255,0.08)",
              border:`2px solid ${lang===code?T.g1:"rgba(255,255,255,0.15)"}`,
              borderRadius:10,padding:"4px 8px",cursor:"pointer",
              boxShadow:lang===code?`0 2px 0 ${T.g3}`:"none",transition:"all 0.15s"}}>
            {flag}
          </button>
        ))}
      </div>

      {/* Mascota */}
      <div onClick={tapSheep} style={{cursor:"pointer",marginBottom:8,animation:"bounceIn 0.6s cubic-bezier(0.34,1.56,0.64,1)"}}>
        <Mascot expr="happy" size={160}/>
      </div>

      {/* Headline */}
      <h1 style={{
        fontSize:30,fontWeight:900,color:T.wh,
        textAlign:"center",margin:"0 0 10px",
        textShadow:"0 2px 16px rgba(0,0,0,0.5)",
        lineHeight:1.2,
      }}>
        {t("landingHeadline")}
      </h1>
      <p style={{
        fontSize:14,color:T.t2,textAlign:"center",
        marginBottom:28,fontFamily:"'DM Sans',sans-serif",
        lineHeight:1.5,maxWidth:300,
      }}>
        {t("landingTagline")}
      </p>

      {/* ── Puerta de entrada (§1 del tutorial): dos botones y, en la web, un enlace discreto a la explicación del servicio ── */}
      <button
        onClick={()=>{setAltaEmailInicial("");setScreen("altaBo");}}
        style={{
          width:"100%",maxWidth:360,
          padding:"18px 24px",
          borderRadius:20,
          border:`3px solid ${T.au3}`,
          background:`linear-gradient(135deg,${T.cta1},${T.au2})`,
          color:T.bgCard,fontSize:18,fontWeight:900,
          cursor:"pointer",
          boxShadow:`0 8px 0 ${T.au3}, 0 12px 30px rgba(201,162,39,0.28)`,
          fontFamily:"'Nunito',sans-serif",
          transition:"all 0.15s",
          marginBottom:14,
        }}
        onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"}
        onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
        onTouchStart={e=>e.currentTarget.style.transform="scale(0.97)"}
        onTouchEnd={e=>e.currentTarget.style.transform="scale(1)"}
      >
        🐑 {lang==="en"?"Start":"Empezar"}
      </button>
      <button
        onClick={()=>setScreen("auth")}
        style={{
          width:"100%",maxWidth:360,
          padding:"15px 24px",
          borderRadius:18,
          border:`2px solid ${T.g1}`,
          background:"#1a6b3c",
          color:"#fff",fontSize:15,fontWeight:800,
          cursor:"pointer",
          fontFamily:"'Nunito',sans-serif",
        }}>
        {lang==="en"?"I already have an account":"Ya tengo cuenta"}
      </button>
      {/* Solo en el navegador: esa web enseña precios y pago por Stripe, y Apple y Google
          no admiten que la app instalada lleve a un pago fuera de su tienda. */}
      {!ES_NATIVO&&(
        <a
          href={`https://gbhnutricion.es/?lang=${lang==="en"?"en":"es"}`}
          target="_blank" rel="noopener"
          style={{
            width:"100%",maxWidth:360,boxSizing:"border-box",
            marginTop:14,padding:"15px 8px",textAlign:"center",
            borderRadius:18,
            border:"2px solid #4fa3d1",
            background:"#1f6f9b",
            color:"#fff",fontSize:"min(15px,4.3vw)",fontWeight:800,
            textDecoration:"none",
            fontFamily:"'Nunito',sans-serif",
          }}>
          {lang==="en"?"What is GBH and what does it cost?":"¿Qué es GBH y cuánto cuesta?"}
        </a>
      )}
    </div>
    </LangCtx.Provider>
  );

  // ── ALTA CONVERSACIONAL CON BO (Fase A del tutorial interactivo) ─────────────
  if(screen==="altaBo")return(
    <LangCtx.Provider value={lang}>
      <AltaBo lang={lang} setLang={setLang} emailInicial={altaEmailInicial} css={CSS}
        onVolver={()=>setScreen("landing")}
        onLogin={(em)=>{ if(em){ setAEmail(em); checkEmail(em); } setScreen("auth"); }}
        onCrear={crearCuentaNueva}/>
    </LangCtx.Provider>
  );

  // ── AUTH ─────────────────────────────────────────────────────────────────────
  if(screen==="auth")return(
    <LangCtx.Provider value={lang}>
    <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:28,color:T.t1}}>
      <style>{CSS}</style>
      <Atras nivel={NIVEL_VISTA} cerrar={()=>setScreen("landing")}/>
      <button onClick={()=>setScreen("landing")}
        style={{position:"fixed",top:"calc(16px + env(safe-area-inset-top, 0px))",left:16,zIndex:100,height:40,padding:"0 14px",borderRadius:12,cursor:"pointer",
          background:"rgba(255,255,255,0.08)",border:"2px solid rgba(255,255,255,0.15)",color:T.cr,fontSize:14,fontWeight:800,fontFamily:"'Nunito',sans-serif"}}>
        ← {lang==="en"?"Back":"Volver"}
      </button>
      {/* Selector de idioma — esquina superior derecha */}
      <div style={{position:"fixed",top:"calc(16px + env(safe-area-inset-top, 0px))",right:16,display:"flex",gap:6,zIndex:100}}>
        {[{code:"es",flag:"🇪🇸"},{code:"en",flag:"🇬🇧"}].map(({code,flag})=>(
          <button key={code} onClick={()=>{ lsSet("gbh:lang",code); setLang(code); }}
            style={{fontSize:20,background:lang===code?alpha(T.g1,0.2):"rgba(255,255,255,0.08)",
              border:`2px solid ${lang===code?T.g1:"rgba(255,255,255,0.15)"}`,
              borderRadius:10,padding:"4px 8px",cursor:"pointer",
              boxShadow:lang===code?`0 2px 0 ${T.g3}`:"none",transition:"all 0.15s"}}>
            {flag}
          </button>
        ))}
      </div>
      <div onClick={tapSheep} style={{cursor:"pointer",marginBottom:4}}>
        <Mascot expr="happy" size={185}/>
      </div>
      <h1 style={{fontSize:32,fontWeight:900,color:T.wh,marginBottom:4,textAlign:"center",marginTop:8,textShadow:"0 2px 12px rgba(0,0,0,0.5)"}}>{marca(lang==="en")}</h1>
      {lang==="en"&&<div style={{fontSize:15,fontWeight:800,color:T.au1,marginBottom:6,textAlign:"center",letterSpacing:"0.04em"}}>{LEMA_EN}</div>}
      <p style={{fontSize:14,color:T.t2,marginBottom:32,textAlign:"center",fontFamily:"'DM Sans',sans-serif"}}>{t("tagline")}</p>
      <Card style={{width:"100%",maxWidth:360,marginBottom:0}}>

        <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:8}}>{t("email")}</div>
        <input type="email" value={aEmail}
          onChange={e=>{
            const v=e.target.value;
            setAEmail(v); setAuthErr("");
            emailChkSeq.current++;                      // invalida respuestas en vuelo
            if(emailChkTimer.current) clearTimeout(emailChkTimer.current);
            if(v.includes("@")&&v.trim().length>=5){
              setAuthMode("checking");                  // feedback inmediato
              emailChkTimer.current=setTimeout(()=>checkEmail(v),600);
            } else {
              setAuthMode("new");                       // aún no parece un email
            }
          }}
          onKeyDown={e=>{ if(e.key==="Enter"){ if(emailChkTimer.current) clearTimeout(emailChkTimer.current); checkEmail(e.target.value); } }}
          onBlur={e=>{ if(emailChkTimer.current) clearTimeout(emailChkTimer.current); checkEmail(e.target.value); }}
          placeholder={t("emailPH")} style={{...inp,marginBottom:authMode==="returning"?0:16}}/>

        {/* ── Usuario existente: bienvenida, entra directo (sin contraseña) ── */}
        {authMode==="returning"&&(
          <div style={{background:alpha(T.g1,0.12),border:`1.5px solid ${T.g3}`,borderRadius:14,
            padding:"12px 16px",margin:"12px 0",display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:22}}>👋</span>
            <div>
              <div style={{fontSize:13,fontWeight:900,color:T.g2}}>{t("welcomeBack",{n:aName.split(" ")[0]})}</div>
              <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
                {aPinPide ? t(aSinPin ? "pinSinPinHint" : "pinEnterHint") : (lang==="en"?"Tap below to enter":"Pulsa abajo para entrar")}
              </div>
            </div>
          </div>
        )}

        {/* ── Cuenta SIN PIN: botón para pedirlo al correo, sin caja (MAESTRO-2026-754) ── */}
        {authMode==="returning"&&aSinPin&&(
          <div style={{marginBottom:6,textAlign:"center"}}>
            <div style={{fontSize:13,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:14}}>
              {t("pinSinPinExpl",{e:aEmail.trim().toLowerCase()})}
            </div>
            <a href={`mailto:${GBH_EMAIL}?subject=${encodeURIComponent("He olvidado mi PIN — GBH Nutrición")}&body=${encodeURIComponent("Hola Alejandro, mi cuenta de la app aún no tiene PIN y necesito uno para entrar. Mi correo es: "+aEmail.trim().toLowerCase())}`}
              style={{display:"block",boxSizing:"border-box",width:"100%",padding:"17px 20px",borderRadius:18,border:`3px solid ${T.g3}`,
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontSize:17,fontWeight:900,
                boxShadow:`0 6px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",textDecoration:"none",marginBottom:14}}>
              {t("pinSinPinBtn")}
            </a>
            <button onClick={()=>{ setPinYaLlego(true); setAuthErr(""); }}
              style={{background:"none",border:"none",padding:4,cursor:"pointer",fontSize:12,color:T.t2,
                fontFamily:"'DM Sans',sans-serif",textDecoration:"underline"}}>
              {t("pinYaLlego")}
            </button>
          </div>
        )}

        {/* ── PIN de acceso: la cuenta lo tiene → pedirlo antes de entrar ── */}
        {authMode==="returning"&&aPinPide&&!aSinPin&&(
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:8}}>{t("pinLabel")}</div>
            <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={aPin}
              onChange={e=>{ setAPin(e.target.value.replace(/\D/g,"").slice(0,6)); setAuthErr(""); }}
              onKeyDown={e=>e.key==="Enter"&&doAuth()}
              placeholder={t("pinPH")}
              style={{...inp,marginBottom:8,textAlign:"center",letterSpacing:"0.35em",fontWeight:900}}/>
            <div style={{textAlign:"center"}}>
              <a href={`mailto:${GBH_EMAIL}?subject=${encodeURIComponent("He olvidado mi PIN — GBH Nutrición")}&body=${encodeURIComponent("Hola Alejandro, he olvidado mi PIN de acceso a la app. Mi correo es: "+aEmail.trim().toLowerCase())}`}
                style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",textDecoration:"underline"}}>
                {t("pinForgot")}
              </a>
            </div>
          </div>
        )}

        {authMode==="checking"&&(
          <div style={{textAlign:"center",padding:"10px 0",fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
            {t("checkingAccount")}
          </div>
        )}

        {/* ── Email nuevo: el alta vive ahora en la conversación con Bo ── */}
        {authMode==="new"&&aEmail.includes("@")&&(
          <div style={{textAlign:"center",padding:"6px 0 2px"}}>
            <div style={{fontSize:34,marginBottom:6}}>🐑</div>
            <div style={{fontSize:14,fontWeight:900,color:T.t1,marginBottom:4}}>
              {lang==="en"?"First time at GBH?":"¿Primera vez en GBH?"}
            </div>
            <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:14}}>
              {lang==="en"?"Bo signs you up in a two-minute chat — no forms.":"Bo te da de alta charlando en dos minutos — sin formularios."}
            </div>
            <button onClick={()=>{setAltaEmailInicial(aEmail.trim().toLowerCase());setScreen("altaBo");}}
              style={{width:"100%",padding:"15px 20px",borderRadius:16,border:`3px solid ${T.g3}`,
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:"white",fontSize:15,fontWeight:900,
                cursor:"pointer",boxShadow:`0 5px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",marginBottom:6}}>
              🐑 {lang==="en"?"Start with Bo":"Empezar con Bo"}
            </button>
          </div>
        )}


        {authErr&&(
          <div style={{background:alpha(T.red,0.12),border:`1.5px solid ${alpha(T.red,0.4)}`,
            borderRadius:12,padding:"10px 14px",marginBottom:14,fontSize:12,color:"#FF8080",
            fontFamily:"'DM Sans',sans-serif",textAlign:"center"}}>
            ⚠️ {authErr}
          </div>
        )}

        {/* La política de privacidad se acepta en el alta con Bo (mismo campo) */}
        {/* ── DEBUG PANEL eliminado ── */}

        {(()=>{
          const isReturning = authMode==="returning";
          // El alta nueva vive en la conversación con Bo: aquí solo se entra
          if(!isReturning && authMode!=="migrate") return null;
          if(isReturning && aSinPin) return null;   // sin PIN: el botón es el del correo
          const dis = loading || authMode==="checking" || !aEmail.trim() || (isReturning && aPinPide && aPin.length<4);
          const label = loading ? t("verifying") : t("recoverAccount");
          return(
            <button onClick={doAuth} disabled={dis}
              style={{width:"100%",padding:"17px 20px",borderRadius:18,border:`3px solid ${T.g3}`,
                cursor:dis?"not-allowed":"pointer",fontSize:17,fontWeight:900,
                background:dis?"rgba(255,255,255,0.12)":`linear-gradient(135deg,${T.g1},${T.g2})`,
                color:dis?T.t2:T.t1,boxShadow:dis?"none":`0 6px 0 ${T.g3}`,
                transition:"all 0.15s",fontFamily:"'Nunito',sans-serif"}}>
              {label}
            </button>
          );
        })()}
      </Card>
    </div>
    </LangCtx.Provider>
  );

  // ── ADMIN ────────────────────────────────────────────────────────────────────
  if(pinGate){
    return(
      <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.t1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"0 24px"}}>
        <style>{CSS}</style>
        <div style={{fontSize:38,marginBottom:8}}>🔐</div>
        <div style={{fontSize:17,fontWeight:900,marginBottom:4}}>Acceso de administrador</div>
        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:22,maxWidth:300,textAlign:"center",lineHeight:1.5}}>
          El panel solo se abre con la sesión de la cuenta de administración. Entra con esa cuenta y vuelve a tocar a Bo cinco veces.
        </div>
        <button onClick={()=>{setPinGate(false);setPinVal("");}}
          style={{height:52,padding:"0 32px",borderRadius:18,fontSize:16,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif",
            color:T.t1,background:"rgba(255,255,255,0.06)",border:"2px solid rgba(255,255,255,0.12)",boxShadow:"0 4px 0 rgba(0,0,0,0.4)"}}>
          Cerrar
        </button>
        <style>{`@keyframes gbhShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`}</style>
      </div>
    );
  }
  if(screen==="admin"){
    const adh=(id)=>{const l=lsGet(`gbh:logs:${id}`,[]);const d7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return toKey(d);});return Math.round((d7.filter(k=>l.find(x=>x.date===k&&x.diet)).length/7)*100);};
    const pSt=(id)=>{const l=lsGet(`gbh:logs:${id}`,[]);let s=0;const d=new Date();while(true){if(l.find(x=>x.date===toKey(d)&&x.diet)){s++;d.setDate(d.getDate()-1);}else break;}return s;};
    const lW=(id)=>{const w=lsGet(`gbh:weights:${id}`,[]);return w.length?w[w.length-1].weight:null;};
    const st=(a)=>a>=80?{t:"✅ En Objetivo",c:T.g1}:a>=50?{t:"⚠️ Riesgo",c:T.au1}:{t:"🔴 Inactivo",c:T.red};
    // ── Tier por paciente (profiles.plan): 💎 premium / ⭐ normal ──
    // ── Tier: 💎 premium / ⭐ normal (estándar de pago o trial) / 🆓 gratis ──
    // El trial (plan='standard' + trial_ends_at) cuenta como Normal a propósito:
    // un trial que cae en riesgo es una captación perdida y SÍ hay que verlo.
    const tierDe=(p)=>{const pl=(planAdmin[p.id]||p.plan);return pl==='premium'?'premium':pl==='free'?'free':'standard';};
    const esGratis=(p)=>tierDe(p)==='free';
    // ── Actividad real (vista patient_activity) ─────────────────────────────
    // NIVEL ≠ CAÍDA: quien nunca usó las misiones puede estar satisfecho (lee
    // el plan y ya). La señal que importa es la CAÍDA: registraba y ha parado.
    // Se ordena y destaca por caída, NO por días inactivos absolutos.
    const actReady=Object.keys(actAdmin).length>0;
    const actDe=(p)=>actAdmin[p.id]||null;
    const fechaAct=(p)=>{const a=actDe(p);if(!a?.ultima_actividad_real)return null;const d=new Date(a.ultima_actividad_real);return d.getFullYear()<2000?null:d;};// GREATEST con 'epoch' → 1970 ≡ sin actividad
    const diasVisto=(p)=>{const d=fechaAct(p);return d?Math.max(0,Math.floor((Date.now()-d.getTime())/86400000)):null;};
    const enCaida=(p)=>{const a=actDe(p);return !!a&&(a.dias_30_60??0)>=5&&(a.dias_ult_30??0)<=1;};// patrón exacto de la baja del 2-ago
    const sinActivar=(p)=>{const a=actDe(p);if(!a)return false;const d=fechaAct(p);if(!d)return true;return a.created_at?d<new Date(a.created_at):false;};// paga y no ha recibido nada
    const enRiesgo=(p)=>!esGratis(p)&&(enCaida(p)||sinActivar(p)); // los gratis no pagan: su riesgo no requiere control
    const copiarWsp=async(p)=>{
      const nombre=(p.name||"").split(" ")[0]||"";
      const msg=t(sinActivar(p)?"admWspMsgSinActivar":"admWspMsgCaida",{n:nombre});
      try{
        if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(msg);
        else{const ta=document.createElement("textarea");ta.value=msg;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.focus();ta.select();document.execCommand("copy");document.body.removeChild(ta);}
        sfx("pop");showT({icon:"💬",title:t("admWspCopiado"),sub:t("admWspCopiadoSub",{n:nombre})});
      }catch{showT({icon:"⚠️",title:t("admWspError"),sub:""});}
    };
    const listaP=allP
      .filter(p=>filtroAdmin==='todos'?true
        :filtroAdmin==='premium'?tierDe(p)==='premium'
        :filtroAdmin==='normal'?tierDe(p)==='standard'
        :filtroAdmin==='gratis'?esGratis(p)
        :enRiesgo(p))
      .sort((a,b)=>{const r=(p)=>esGratis(p)?2:enCaida(p)?0:sinActivar(p)?1:2;return r(a)-r(b);}); // estable; los gratis nunca suben por riesgo
    const nPremT=allP.filter(p=>tierDe(p)==='premium').length;
    const nGratisT=allP.filter(esGratis).length;
    const nNormT=allP.length-nPremT-nGratisT;
    const nCaidaT=actReady?allP.filter(p=>!esGratis(p)&&enCaida(p)).length:null;
    const nSinActT=actReady?allP.filter(p=>!esGratis(p)&&sinActivar(p)).length:null;
    const nRiesgoT=actReady?allP.filter(enRiesgo).length:null;

    // ── PORTADA del panel ──────────────────────────────────────────────────
    // Programaciones desde el móvil: DESCARTADO por ahora (requiere el worker
    // de nube o el runner de PC a la escucha). Todo el circuito queda intacto
    // y dormido — para reactivarlo: PROG_MOVIL_ACTIVO = true y desplegar el
    // worker según el LEEME (SQL admin_jobs + Railway/Drive).
    const PROG_MOVIL_ACTIVO = false;
    const btnGrande=(icono,titulo,sub,onClick)=>(
      <button onClick={onClick} style={{width:"100%",boxSizing:"border-box",display:"flex",alignItems:"center",gap:16,
        background:T.bgCard,border:`2px solid ${T.bW}`,borderRadius:22,padding:"22px 20px",cursor:"pointer",
        boxShadow:"0 5px 0 rgba(0,0,0,0.45)",textAlign:"left",marginBottom:14}}>
        <span style={{fontSize:34}}>{icono}</span>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:16,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{titulo}</span>
          <span style={{display:"block",fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2,lineHeight:1.45}}>{sub}</span>
        </span>
        <span style={{color:T.t3,fontSize:20}}>›</span>
      </button>
    );
    const atrasAdmin=<Atras key={vistaAdmin==='home'?'a':'b'} nivel={vistaAdmin==='home'?NIVEL_VISTA:NIVEL_DETALLE}
      cerrar={()=>{ if(vistaAdmin==='home') setScreen("main"); else { if(vistaAdmin==='programaciones') progReset(); setVistaAdmin('home'); } }}/>;
    if(vistaAdmin==='home') return(
      <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.t1,paddingBottom:20}}>
        <style>{CSS}</style>{atrasAdmin}
        <div style={{display:"flex",alignItems:"center",gap:10,padding:"18px 16px 14px"}}>
          <button onClick={()=>setScreen("main")} style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:14,padding:"10px 18px",color:T.t1,fontWeight:900,cursor:"pointer",fontSize:13,boxShadow:"0 4px 0 rgba(0,0,0,0.5)",fontFamily:"'Nunito',sans-serif"}}>← Salir</button>
          <div style={{fontWeight:900,fontSize:17}}>Panel GBH 🐑</div>
        </div>
        <div style={{padding:"6px 16px"}}>
          {btnGrande("👥","Pacientes",
            `Desglose y control: ${nPremT} premium · ${nNormT} estándar · ${nGratisT} gratis${nRiesgoT!=null?` · ${nRiesgoT} en riesgo`:''}`,
            ()=>setVistaAdmin('pacientes'))}
          {PROG_MOVIL_ACTIVO&&btnGrande("📆","Programaciones",
            "Genera la semana de los premium desde el móvil, con los avisos de calorías para confirmar",
            ()=>{progReset();setProgSel({});setVistaAdmin('programaciones');})}
        </div>
      </div>
    );

    // ── PROGRAMACIONES PREMIUM ──────────────────────────────────────────────
    if(vistaAdmin==='programaciones'){
      const premiums=allP.filter(p=>tierDe(p)==='premium').sort((a,b)=>(a.name||'').localeCompare(b.name||''));
      const nSel=premiums.filter(p=>progSel[p.id]).length;
      const res=progJob?.resultado||{};
      const ajustes=res.ajustes||[];
      const revision=res.revision_manual||[];
      const runnerDormido=progFase==='generando'&&(!progJob||progJob.estado==='pendiente')&&(Date.now()-progT0>45000);
      return(
        <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.t1,paddingBottom:120}}>
          <style>{CSS}</style>{atrasAdmin}
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"18px 16px 10px"}}>
            <button onClick={()=>{progReset();setVistaAdmin('home');}} style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:14,padding:"10px 16px",color:T.t1,fontWeight:900,cursor:"pointer",fontSize:13,boxShadow:"0 4px 0 rgba(0,0,0,0.5)",fontFamily:"'Nunito',sans-serif"}}>←</button>
            <div style={{fontWeight:900,fontSize:17}}>📆 Programaciones</div>
          </div>

          {progFase==='seleccion'&&(<>
            <div style={{padding:"0 16px 8px",fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
              Marca a los pacientes premium a los que preparar la semana. El servicio de GBH en la nube hace el trabajo — no hace falta el ordenador.
            </div>
            <div style={{display:"flex",gap:8,padding:"0 16px 10px"}}>
              <button onClick={()=>{sfx("tap");const t={};premiums.forEach(p=>t[p.id]=true);setProgSel(t);}}
                style={{flex:1,padding:"10px",borderRadius:12,border:`2px solid ${T.g1}`,background:"rgba(45,155,90,0.12)",color:T.g2,fontWeight:900,fontSize:12.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>✓ Marcar todos ({premiums.length})</button>
              <button onClick={()=>{sfx("tap");setProgSel({});}}
                style={{padding:"10px 14px",borderRadius:12,border:"1.5px solid rgba(255,255,255,0.18)",background:"none",color:T.t2,fontWeight:800,fontSize:12.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>Ninguno</button>
            </div>
            <div style={{padding:"0 16px",display:"flex",flexDirection:"column",gap:8}}>
              {premiums.length===0&&(
                <div style={{textAlign:"center",color:T.t3,fontSize:13,padding:"30px 0",fontFamily:"'DM Sans',sans-serif"}}>Sin pacientes premium todavía</div>
              )}
              {premiums.map(p=>{const on=!!progSel[p.id];return(
                <button key={p.id} onClick={()=>{sfx("tap");setProgSel(o=>({...o,[p.id]:!o[p.id]}));}}
                  style={{display:"flex",alignItems:"center",gap:12,background:on?"rgba(45,155,90,0.12)":T.bgCard,
                    border:`2px solid ${on?T.g1:T.bW}`,borderRadius:16,padding:"14px 14px",cursor:"pointer",textAlign:"left"}}>
                  <span style={{width:26,height:26,borderRadius:9,border:`2px solid ${on?T.g1:'rgba(255,255,255,0.25)'}`,
                    background:on?T.g1:'transparent',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',
                    fontSize:15,fontWeight:900,flexShrink:0}}>{on?'✓':''}</span>
                  <span style={{flex:1,minWidth:0,fontSize:14,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",
                    overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>💎 {p.name||p.email}</span>
                </button>
              );})}
            </div>
            <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:420,
              background:"rgba(8,18,8,0.97)",borderTop:`2px solid ${T.bW}`,
              padding:"14px 16px calc(14px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
              <button disabled={nSel===0}
                onClick={()=>lanzarProgramaciones(premiums.filter(p=>progSel[p.id]).map(p=>({id:p.id,nombre:p.name,email:p.email})))}
                style={{width:"100%",padding:"16px",borderRadius:16,border:`3px solid ${T.g3}`,
                  background:nSel?`linear-gradient(135deg,${T.g1},${T.g2})`:"rgba(255,255,255,0.06)",
                  color:nSel?"#fff":T.t3,fontWeight:900,fontSize:15.5,cursor:nSel?"pointer":"default",
                  boxShadow:nSel?`0 5px 0 ${T.g3}`:"none",fontFamily:"'Nunito',sans-serif"}}>
                ✨ Generar programación{nSel>0?` (${nSel})`:''}
              </button>
            </div>
          </>)}

          {(progFase==='generando'||progFase==='aplicando')&&(
            <div style={{padding:"40px 24px",textAlign:"center"}}>
              <div style={{fontSize:46,animation:"pulse 1.4s infinite"}}>{progFase==='generando'?'🖥️':'📗'}</div>
              <div style={{fontWeight:900,fontSize:16,margin:"12px 0 6px"}}>
                {progFase==='generando'?'Generando programaciones…':'Escribiendo en el Excel de pautas…'}
              </div>
              <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
                {progFase==='generando'
                  ?(progJob?.estado==='generando'?'El servicio de GBH está trabajando. Puedes dejar el móvil — esto tarda unos minutos.':'Esperando a que el servicio de GBH recoja el trabajo…')
                  :'Aplicando solo los cambios que has confirmado (con copia de seguridad previa).'}
              </div>
              {runnerDormido&&(
                <div style={{marginTop:16,background:"rgba(201,162,39,0.10)",border:`1.5px solid ${T.au1}`,borderRadius:14,
                  padding:"12px 14px",fontSize:12,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,textAlign:"left"}}>
                  ⚠️ El servicio no responde. Revisa el worker en Railway (o arranca <b>lanzar_runner.bat</b> en el ordenador como plan B). El trabajo queda en cola y se ejecutará en cuanto haya uno a la escucha.
                </div>
              )}
              <button onClick={async()=>{try{await sbReq("PATCH",`admin_jobs?id=eq.${progJobId}`,{estado:'cancelado'});}catch{} progReset();}}
                style={{marginTop:20,background:"none",border:"1.5px solid rgba(255,255,255,0.18)",borderRadius:14,
                  color:T.t2,fontWeight:800,fontSize:13,cursor:"pointer",padding:"11px 20px",fontFamily:"'Nunito',sans-serif"}}>Cancelar</button>
            </div>
          )}

          {progFase==='avisos'&&(<>
            <div style={{padding:"0 16px 10px"}}>
              <div style={{background:"rgba(45,155,90,0.10)",border:`1.5px solid ${T.bG}`,borderRadius:14,padding:"12px 14px",
                fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
                ✅ {res.generadas??0} programaciones generadas{(res.errores&&res.errores.length)?` · ❌ ${res.errores.length} con error (${res.errores.join(', ')})`:''}
              </div>
            </div>
            {ajustes.length>0&&(<>
              <div style={{padding:"4px 16px 8px",fontWeight:900,fontSize:14}}>⚖️ Correcciones de calorías — confirma antes de tocar el Excel</div>
              <div style={{padding:"0 16px",display:"flex",flexDirection:"column",gap:10}}>
                {ajustes.map(a=>{const k=a.hoja||a.nombre;const si=!!progDec[k];return(
                  <div key={k} style={{background:T.bgCard,border:`2px solid ${si?T.g1:'rgba(255,255,255,0.14)'}`,borderRadius:16,padding:"13px 14px"}}>
                    <div style={{fontWeight:900,fontSize:13.5,marginBottom:3}}>{a.nombre}</div>
                    <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:9}}>
                      {a.kcal_antes} → <b style={{color:si?T.g2:T.t1}}>{a.kcal_despues} kcal</b>
                      {typeof a.desviacion==='number'?` · desviación ${a.desviacion>0?'+':''}${a.desviacion} kg`:''}
                      {a.nota?` · ${a.nota}`:''}
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      <button onClick={()=>{sfx("tap");setProgDec(o=>({...o,[k]:true}));}}
                        style={{flex:1,padding:"10px",borderRadius:12,border:`2px solid ${si?T.g1:'rgba(255,255,255,0.15)'}`,
                          background:si?"rgba(45,155,90,0.15)":"none",color:si?T.g2:T.t2,fontWeight:900,fontSize:12.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>Sí, cambiar</button>
                      <button onClick={()=>{sfx("tap");setProgDec(o=>({...o,[k]:false}));}}
                        style={{flex:1,padding:"10px",borderRadius:12,border:`2px solid ${!si?T.red:'rgba(255,255,255,0.15)'}`,
                          background:!si?"rgba(255,75,75,0.12)":"none",color:!si?"#FF8080":T.t2,fontWeight:900,fontSize:12.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>No, dejar {a.kcal_antes}</button>
                    </div>
                  </div>
                );})}
              </div>
            </>)}
            {revision.length>0&&(<>
              <div style={{padding:"14px 16px 8px",fontWeight:900,fontSize:14}}>⚖️ Revisión manual — pierden más rápido de lo esperado</div>
              <div style={{padding:"0 16px",display:"flex",flexDirection:"column",gap:8}}>
                {revision.map(a=>(
                  <div key={a.nombre} style={{background:"rgba(201,162,39,0.08)",border:`1.5px solid ${alpha(T.au1,0.5)}`,borderRadius:14,padding:"11px 13px",
                    fontSize:12,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
                    <b>{a.nombre}</b> · {a.peso_real} kg vs {a.peso_esperado} esperados ({a.desviacion>0?'+':''}{a.desviacion} kg) · {a.kcal_actuales} kcal.
                    Sin ajuste automático: valora su rendimiento antes de subir kcal a mano.
                  </div>
                ))}
              </div>
            </>)}
            {ajustes.length===0&&revision.length===0&&(
              <div style={{padding:"6px 16px",fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>Sin correcciones de calorías esta semana.</div>
            )}
            <div style={{padding:"18px 16px"}}>
              <button onClick={confirmarCalorias}
                style={{width:"100%",padding:"16px",borderRadius:16,border:`3px solid ${T.g3}`,
                  background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:"#fff",fontWeight:900,fontSize:15,
                  cursor:"pointer",boxShadow:`0 5px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"}}>
                {ajustes.length?`Confirmar (${Object.values(progDec).filter(Boolean).length} cambios al Excel de pautas)`:'Finalizar'}
              </button>
            </div>
          </>)}

          {progFase==='hecho'&&(
            <div style={{padding:"40px 24px",textAlign:"center"}}>
              <div style={{fontSize:52}}>✅</div>
              <div style={{fontWeight:900,fontSize:17,margin:"12px 0 6px"}}>Semana lista</div>
              <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.7}}>
                {progJob?.resultado?.generadas??0} programaciones generadas · {progJob?.resultado?.aplicadas??0} pautas actualizadas en el Excel
                {progJob?.resultado?.backup?<><br/>Copia de seguridad: {progJob.resultado.backup}</>:null}
              </div>
              <button onClick={()=>{progReset();setVistaAdmin('home');}}
                style={{marginTop:22,width:"100%",padding:"15px",borderRadius:16,border:`3px solid ${T.g3}`,
                  background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:"#fff",fontWeight:900,fontSize:15,cursor:"pointer",
                  boxShadow:`0 5px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif"}}>Volver al panel</button>
            </div>
          )}

          {progFase==='error'&&(
            <div style={{padding:"40px 24px",textAlign:"center"}}>
              <div style={{fontSize:48}}>⚠️</div>
              <div style={{fontWeight:900,fontSize:16,margin:"12px 0 6px"}}>No se pudo completar</div>
              <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
                {progJob?.resultado?.error||'Error desconocido — mira el registro del worker en Railway.'}
              </div>
              <button onClick={progReset}
                style={{marginTop:20,background:"none",border:"1.5px solid rgba(255,255,255,0.18)",borderRadius:14,
                  color:T.t2,fontWeight:800,fontSize:13,cursor:"pointer",padding:"11px 20px",fontFamily:"'Nunito',sans-serif"}}>Volver a intentarlo</button>
            </div>
          )}
        </div>
      );
    }

    return(
      <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.t1,paddingBottom:20}}>
        <style>{CSS}</style>{atrasAdmin}
        <div style={{padding:"20px 18px 12px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:2}}>Panel Administrador</div><div style={{fontSize:22,fontWeight:900}}>Cuarto de Guerra 🎯</div></div>
            <button onClick={()=>setVistaAdmin('home')} style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:14,padding:"10px 18px",color:T.t1,fontWeight:900,cursor:"pointer",fontSize:13,boxShadow:"0 4px 0 rgba(0,0,0,0.5)",fontFamily:"'Nunito',sans-serif"}}>← Panel</button>
          </div>
        </div>
        <div style={{padding:"0 18px"}}>
          <div style={{display:"flex",gap:10,marginBottom:14}}>
            {[{l:"Total",v:allP.length,i:"👥"},{l:"Activos hoy",v:allP.filter(p=>{const l=lsGet(`gbh:logs:${p.id}`,[]);return l.find(x=>x.date===toKey()&&x.diet);}).length,i:"✅"},{l:"En riesgo",v:allP.filter(p=>adh(p.id)<50).length,i:"⚠️"}].map(({l,v,i})=>(
              <Card key={l} style={{flex:1,margin:0,padding:"14px 10px",textAlign:"center",marginBottom:0}}>
                <div style={{fontSize:22}}>{i}</div><div style={{fontSize:24,fontWeight:900,color:T.au1}}>{v}</div>
                <div style={{fontSize:9,color:T.t2,textTransform:"uppercase",letterSpacing:"0.05em",marginTop:2}}>{l}</div>
              </Card>
            ))}
          </div>
          {/* ── Actividad real: la señal que decide la acción es la CAÍDA ── */}
          <div style={{display:"flex",gap:10,marginBottom:14}}>
            {[{l:t("admCaida"),v:actReady?nCaidaT:"—",i:"📉",c:T.red},{l:t("admSinActivar"),v:actReady?nSinActT:"—",i:"🚫",c:T.au1}].map(({l,v,i,c})=>(
              <Card key={l} style={{flex:1,margin:0,padding:"14px 10px",textAlign:"center",marginBottom:0}}>
                <div style={{fontSize:22}}>{i}</div><div style={{fontSize:24,fontWeight:900,color:v===0?T.g1:c}}>{v}</div>
                <div style={{fontSize:9,color:T.t2,textTransform:"uppercase",letterSpacing:"0.05em",marginTop:2}}>{l}</div>
              </Card>
            ))}
          </div>
          <Card>
            <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:12}}>Listado de pacientes</div>
            {/* ── Filtro por servicio: Todos | Premium | Normal ── */}
            <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
              {[{id:'todos',l:`Todos · ${allP.length}`},{id:'premium',l:`💎 Premium · ${nPremT}`},{id:'normal',l:`⭐ Normal · ${nNormT}`},{id:'gratis',l:`🆓 ${t("admGratis")} · ${nGratisT}`},{id:'riesgo',l:`📉 ${t("admRiesgo")} · ${actReady?nRiesgoT:"—"}`}].map(f=>(
                <button key={f.id} onClick={()=>setFiltroAdmin(f.id)}
                  style={{flex:"1 1 30%",padding:"9px 2px",borderRadius:12,cursor:"pointer",whiteSpace:"nowrap",
                    fontWeight:900,fontSize:10.5,fontFamily:"'Nunito',sans-serif",
                    background:filtroAdmin===f.id?alpha(T.g1,0.18):"rgba(255,255,255,0.05)",
                    border:filtroAdmin===f.id?`2px solid ${T.g1}`:"2px solid rgba(255,255,255,0.10)",
                    color:filtroAdmin===f.id?T.g1:T.t2,
                    boxShadow:filtroAdmin===f.id?"0 3px 0 rgba(0,0,0,0.35)":"none"}}>
                  {f.l}
                </button>
              ))}
            </div>
            {allP.length===0?<div style={{color:T.t2,textAlign:"center",padding:"20px 0",fontSize:13,fontFamily:"'DM Sans',sans-serif"}}>Sin datos aún.</div>
            :listaP.map(p=>{const a=p.adherence_7d??adh(p.id),s=p.total_streak_days??pSt(p.id),w=p.last_weight??lW(p.id);const{t:si,c:sc}=st(a);const li=logsAdmin[p.id];return(
              <div key={p.id} style={{borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"12px 0"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6,gap:8}}>
                  <div style={{fontWeight:900,fontSize:14,flex:1,minWidth:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                    <span title={tierDe(p)==='premium'?"Premium":esGratis(p)?"Gratis":"Normal"} style={{marginRight:5}}>{tierDe(p)==='premium'?"💎":esGratis(p)?"🆓":"⭐"}</span>{p.name}
                    {!esGratis(p)&&enCaida(p)&&<span title={t("admCaida")} style={{marginLeft:5}}>📉</span>}
                    {!esGratis(p)&&!enCaida(p)&&sinActivar(p)&&<span title={t("admSinActivar")} style={{marginLeft:5}}>🚫</span>}
                  </div>
                  <div style={{fontSize:12,fontWeight:800,color:sc,flexShrink:0}}>{si}</div>
                  {!esGratis(p)&&(enRiesgo(p)||(diasVisto(p)!=null&&diasVisto(p)>7))&&(
                    <button onClick={()=>copiarWsp(p)} title="Copiar mensaje para WhatsApp" style={{background:"rgba(37,211,102,0.14)",border:"1px solid rgba(37,211,102,0.35)",borderRadius:8,padding:"3px 9px",fontSize:11,fontWeight:800,color:"#25D366",cursor:"pointer",flexShrink:0,fontFamily:"'Nunito',sans-serif"}}>💬</button>
                  )}
                  <button onClick={()=>exportarSeguimientoCSV(p.id,p.name)} title="Descargar seguimiento (CSV)" style={{background:alpha(T.pur,0.14),border:`1px solid ${alpha(T.pur,0.35)}`,borderRadius:8,padding:"3px 9px",fontSize:11,fontWeight:800,color:T.pur,cursor:"pointer",flexShrink:0,fontFamily:"'Nunito',sans-serif"}}>⬇ CSV</button>
                </div>
                <div style={{display:"flex",gap:14,marginBottom:6,flexWrap:"wrap"}}><span style={{fontSize:12,color:T.t2}}>🔥 <b style={{color:T.t1}}>{s}d</b></span><span style={{fontSize:12,color:T.t2}}>⚖️ <b style={{color:T.t1}}>{w?`${w}kg`:"—"}</b></span><span style={{fontSize:12,color:T.t2}}>7d: <b style={{color:a>=80?T.g1:a>=50?T.au1:T.red}}>{a}%</b></span><span style={{fontSize:12,color:T.t2}}>XP: <b style={{color:T.xp}}>{p.xp||0}</b></span>{actReady&&(()=>{const dv=diasVisto(p);const col=dv==null?T.red:dv<=7?T.g1:dv<=20?T.au1:T.red;const txt=dv==null?t("admSinActivar"):dv===0?t("admVistoHoy"):t("admVistoDias",{d:dv});return <span style={{fontSize:12,color:T.t2}}>👁 <b style={{color:col}}>{txt}</b></span>;})()}</div>
                <div style={{background:"rgba(255,255,255,0.06)",borderRadius:6,height:6}}><div style={{height:"100%",width:`${a}%`,background:a>=80?T.g1:a>=50?T.au1:T.red,borderRadius:6,transition:"width 0.8s"}}/></div>
                {li&&(li.hoyMeals||li.nota)&&(
                  <div style={{marginTop:8}}>
                    {li.hoyMeals&&(
                      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:li.nota?6:0}}>
                        {PLAN_TOMAS.map(tm=>{const e=li.hoyMeals[tm];if(!e)return null;const c=PLAN_CUMPL.find(x=>x.k===e);return(
                          <span key={tm} title={tm} style={{display:"inline-flex",alignItems:"center",gap:3,background:(c?.c||"#888")+"22",border:"1px solid "+(c?.c||"#888")+"55",borderRadius:8,padding:"2px 7px",fontSize:10.5,fontWeight:800,color:c?.c||"#aaa"}}>{c?.ic} {tm.slice(0,3)}</span>
                        );})}
                      </div>
                    )}
                    {li.nota&&(
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45,background:alpha(T.au1,0.06),border:`1px solid ${alpha(T.au1,0.18)}`,borderRadius:10,padding:"7px 10px"}}><span style={{color:T.au1}}>💬</span> "{li.nota}"{li.notaFecha?` · ${li.notaFecha.slice(8,10)}/${li.notaFecha.slice(5,7)}`:""}</div>
                    )}
                  </div>
                )}
              </div>
            );})}
          </Card>
        </div>
      </div>
    );
  }

  const volverEnRecetas=()=>{ if(recipeView==="completo"&&(busqResults!==null||busqTexto)){ buscarIngrediente(""); } else if(recipeView==="completo"&&completoCat){ setCompletoCat(null); } else { setRecipeView("menu"); setCompletoCat(null); } };
  const cerrarZonaJuego=()=>{
    // Anti-exploit: si hay una partida pagada sin terminar, salir la
    // registra con 0 puntos (consume la partida diaria en Supabase).
    // Antes la X dejaba el contador intacto y en el Duelo permitía
    // farmear +100 por victoria sin gastar partidas.
    if(partidaEnCursoRef.current){
      const pts=Math.max(0,scoreVivoRef.current||0);
      const seguir=window.confirm(lang==="en"
        ?`Leave now? The diamond is already spent — the game will be saved with ${pts} points.`
        :`¿Salir ahora? El diamante ya está gastado — la partida se guardará con ${pts} puntos.`);
      if(!seguir) return;
      partidaEnCursoRef.current=false;
      finPartida(pts);
    }
    setZonaJuego(false);
  };
  // ── MAIN ─────────────────────────────────────────────────────────────────────
  return(
    <LangCtx.Provider value={lang}>
    <div style={{fontFamily:"'Nunito',sans-serif",background:`radial-gradient(ellipse at top,#1A3A10,${T.bg})`,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.t1,paddingBottom:90,overflowX:"hidden"}}>
      <style>{CSS}</style>
      <Confetti active={confetti}/>
      {/* El «atrás» del móvil: apartado → pestaña → Inicio (src/atras.js). Durante el tour manda el tour. */}
      {tab!=="home"&&<Atras nivel={NIVEL_PESTANA} cerrar={()=>setTab("home")}/>}
      {tab==="receta"&&recipeView!=="menu"&&<Atras nivel={NIVEL_VISTA} cerrar={volverEnRecetas}/>}
      {tab==="receta"&&recipeView==="completo"&&(completoCat||busqResults!==null)&&<Atras nivel={NIVEL_DETALLE} cerrar={volverEnRecetas}/>}
      {tutoPaso&&<Atras cerrar={()=>{}}/>}
      <StreakOverlay active={streakAnim} streak={streakAnimN??(streak+1)} boColor={boColor} boEquipados={boEquipados} boNombre={boNombre}/>
      <MissionsOverlay active={missionsAnim}/>
      {floatItems.length>0&&<FloatReward items={floatItems}/>}
      <LevelUpOverlay active={levelUpAnim} level={levelUpNum} reward={levelUpRew} patientName={profile?.name||""} streak={streak} lang={lang} onClose={()=>setLevelUpAnim(false)}/>
      {rewardsOpen&&<RewardsModal onClose={()=>setRewardsOpen(false)} currentLevel={lv.l}/>}
      {/* ── Burbuja flotante desafíos ────────────────────────────────────── */}
      {/* ── Modal Desafíos Semanales ─────────────────────────────────────── */}
      {showChallenges&&(()=>{
        const weekChs = getWeekChallenges();
        return(
          <div style={{position:"fixed",inset:0,zIndex:11000,
            background:"rgba(0,0,0,0.82)",backdropFilter:"blur(6px)",
            display:"flex",alignItems:"flex-end",justifyContent:"center",
            padding:"0 0 80px"}}
            onClick={()=>setShowChallenges(false)}><Atras cerrar={()=>setShowChallenges(false)}/>
            <div style={{
              width:"100%",maxWidth:420,
              background:`linear-gradient(180deg,#1E4A20,${T.bgWood} 60%)`,
              borderRadius:"28px 28px 0 0",
              border:`2px solid ${T.bW}`,borderBottom:"none",
              boxShadow:"0 -8px 40px rgba(0,0,0,0.6)",
              animation:"slideUp 0.35s cubic-bezier(0.34,1.12,0.64,1)",
              maxHeight:"80vh",overflow:"auto",
            }} onClick={e=>e.stopPropagation()}>

              {/* Drag handle */}
              <div style={{display:"flex",justifyContent:"center",paddingTop:12,paddingBottom:4}}>
                <div style={{width:36,height:4,borderRadius:2,background:"rgba(255,255,255,0.2)"}}/>
              </div>

              {/* Cabecera */}
              <div style={{padding:"8px 20px 14px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div>
                  <div style={{fontSize:18,fontWeight:900,color:T.wh}}>
                    🎯 {lang==="en"?"Weekly challenges":"Desafíos semanales"}
                  </div>
                  <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
                    {lang==="en"
                      ? `${claimedChallenges.length}/${weekChs.length} completed · Resets every Monday`
                      : `${claimedChallenges.length}/${weekChs.length} completados · Se renuevan el lunes`}
                  </div>
                </div>
                <button onClick={()=>setShowChallenges(false)} style={{
                  background:"rgba(255,255,255,0.08)",border:`1.5px solid ${T.bW}`,
                  borderRadius:"50%",width:32,height:32,color:T.t2,
                  fontSize:16,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
              </div>
              {/* Botón volver a inicio */}
              <div style={{padding:"0 16px 4px",textAlign:"right"}}>
                <button onClick={()=>{setShowChallenges(false);setTab("home");}} style={{background:"none",border:"none",color:T.t3,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"4px 8px"}}>
                  ← {lang==="en"?"Home":"Inicio"}
                </button>
              </div>

              {/* Lista desafíos */}
              <div style={{padding:"0 16px 20px",display:"flex",flexDirection:"column",gap:10}}>
                {weekChs.map(ch=>{
                  const prog    = getChallengeProgress(ch,logs,weights,xp,streak);
                  const pct     = Math.min(100,Math.round((prog/ch.goal)*100));
                  const done    = pct>=100;
                  const claimed = claimedChallenges.includes(ch.id);
                  const chTitle = lang==="en" ? (ch.title_en||ch.title) : ch.title;
                  const chDesc  = lang==="en" ? (ch.desc_en||ch.desc)   : ch.desc;
                  return(
                    <div key={ch.id} className="stagger-in" style={{
                      animationDelay:escalon(weekChs.indexOf(ch)),
                      background:claimed?alpha(T.g1,0.1):done?alpha(T.g1,0.06):"rgba(255,255,255,0.04)",
                      border:`1.5px solid ${claimed?T.g1:done?"${alpha(T.g1,0.4)}":T.bW}`,
                      borderRadius:18,padding:"12px 14px",transition:"all 0.3s",
                    }}>
                      <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <div style={{fontSize:26,flexShrink:0}}>{claimed?"✅":ch.icon}</div>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:14,fontWeight:900,color:claimed?T.g2:T.wh}}>{chTitle}</div>
                          <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>{chDesc}</div>
                        </div>
                        <div style={{flexShrink:0,textAlign:"right"}}>
                          {claimed?(
                            <div style={{fontSize:12,color:T.g1,fontWeight:800}}>
                              {lang==="en"?"Done! 🎉":"¡Listo! 🎉"}
                            </div>
                          ):done?(
                            <button onClick={()=>claimChallenge(ch)} style={{
                              background:`linear-gradient(135deg,${T.g1},${T.g2})`,
                              border:`2px solid ${T.g3}`,borderRadius:12,
                              padding:"7px 12px",color:T.t1,fontWeight:900,
                              fontSize:12,cursor:"pointer",boxShadow:`0 3px 0 ${T.g3}`,
                              fontFamily:"'Nunito',sans-serif",
                              animation:"pulse 1.5s ease-in-out infinite",
                            }}>+{ch.xp}⚡+{ch.gems}💎</button>
                          ):(
                            <div style={{fontSize:13,fontWeight:800,color:T.t2}}>{prog}/{ch.goal}</div>
                          )}
                        </div>
                      </div>
                      {!claimed&&(
                        <BarraProgreso pct={pct} alto={7} radio={8}
                          color={done?`linear-gradient(90deg,${T.g1},${T.g2})`:`linear-gradient(90deg,${T.au1},${T.au2})`}
                          fondo="rgba(255,255,255,0.08)" style={{marginTop:10}}/>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {showQuiz&&<React.Suspense fallback={null}><QuizModal onClose={()=>setShowQuiz(false)} onComplete={onQuizComplete} todayKey={toKey()} lang={lang} onGoHome={()=>{setShowQuiz(false);setTab("home");}}/></React.Suspense>}
      {showChest&&<ChestOpenModal streak={streak} onClose={()=>setShowChest(false)} onCollect={onChestCollect} onGoHome={()=>{setShowChest(false);setTab("home");}}/>}
      {/* ── 🐑 Zona de juego + Personalización de Bo ── */}
      {/* ── Tour guiado con Bo (Fase B): spotlight sobre acciones reales ── */}
      {tutoPaso&&tutoPaso!=='B9_cierre'&&(()=>{
        const EN=lang==='en';
        const kcalObj=Number(profile?.target_kcal)||null;
        const bn=boNombre||'Bo';
        const D={
          B1_agua:{sel:'agua',tx:EN?'Let’s start easy: have you drunk water today? Tap it.':'Empecemos por lo fácil: ¿has bebido agua hoy? Tócalo.'},
          B2_objetivo:{sel:'objetivo',tx:EN?'First, your calories: fill this in and press calculate.':'Primero, tus calorías: rellena esto y pulsa calcular.'},
          B3_generar:{sel:'plan-zona',tx:EN?`${kcalObj?`${kcalObj} kcal a day: that’s yours. `:''}Pick how you eat, add what you don’t want or are allergic to, and press SAVE & GENERATE.`
                                         :`${kcalObj?`${kcalObj} kcal al día: eso es lo tuyo. `:''}Elige cómo comes, añade lo que no quieras o te dé alergia y pulsa GUARDAR Y GENERAR.`},
          B4_receta:{sel:'toma-hoy|plan-platos|plan-zona',tx:{
            'plan-platos':EN?'Done, your whole week! Tap here to see today’s meals.':'¡Hecha, toda tu semana! Toca aquí y verás lo de hoy.',
            'toma-hoy':EN?'Your first meal. Tap it: recipe and exact amounts.':'Tu primer plato. Tócalo: receta y cantidades exactas.',
            _:EN?'Open one of today’s recipes.':'Abre una receta de hoy.'}},
          B4_comida:{sel:'toma-hoy|plan-platos|plan-zona',tx:{
            'toma-hoy':EN?'When you eat it, log it here: ✅ and done. Try it. If you ate something else, it counts too.':'Cuando la comas, la apuntas aquí: ✅ y listo. Pruébalo. Si comiste otra cosa, también cuenta.',
            'plan-platos':EN?'Back to today’s meals to log one.':'Vuelve a tus platos de hoy y apunta uno.',
            _:EN?'These amounts are YOUR portion, already worked out.':'Estas cantidades son TU ración, ya calculada.'},
            accion:{en:'plan-zona',tx:EN?'Got it, how do I log it?':'Vista, ¿cómo la apunto?',fn:()=>setPlanVista('dia')}},
          B4_lista:{sel:'plan-lista|plan-zona',tx:EN?'Logged! Last one: your shopping, already added up.':'¡Apuntada! Lo último: tu compra, ya sumada.'},
          B4_compra:{sel:'plan-zona',next:true,tx:EN?'Everything for your week, by section. Tick it off at the store.':'Todo lo de tu semana, por secciones. En el súper vas marcando.'},
          B6_recetas:{sel:null,next:true,tx:tutoSinPlan?(EN?'Here is the recipe of the day, with ingredients and steps. The ones you save stay in My recipe book.':'Aquí tienes la receta del día, con ingredientes y pasos. Las que guardes se quedan en Mi recetario.')
            :(EN?'Your week couldn’t be created right now; you can try again from Plan. Meanwhile, here is the whole recipe book.':'Tu semana no se ha podido crear ahora mismo; lo reintentas desde Plan. Mientras, aquí tienes todo el recetario.')},
          BA_socios:{sel:null,next:true,tx:EN?'And this is your gym’s tab: share your code and here you’ll see who joins and what you earn.':'Y esta es la pestaña de tu gimnasio: comparte tu código y aquí verás quién se apunta y lo que ganas.'},
        };
        const TD=D[tutoPaso]; if(!TD) return null;
        return(
          <TutorialOverlay targetSel={TD.sel} texto={TD.tx} lang={lang} boNombre={bn}
            avatar={<Sheep estado="feliz" equipados={boEquipados} color={boColor} size={48}/>}
            onSkip={tutoSaltar} onNext={TD.next?tutoAvanzar:null} accion={TD.accion}/>
        );
      })()}
      {fuentesTema!==undefined&&(
        <FuentesCientificas tema={fuentesTema} lang={lang} T={T} onClose={()=>setFuentesTema(undefined)}/>
      )}
      {compraApple&&ES_IOS_NATIVO&&profileReal?.plan!=="premium"&&(
        <HojaCompraApple lang={lang} T={T} profile={profileReal} getToken={()=>getSesion()?.token}
          onHecho={()=>refrescarPlanRef.current?.()} onClose={()=>setCompraApple(false)}/>
      )}
      {tutoPaso==='B9_cierre'&&(
        <TutoCierre nombre={profile?.name} boNombre={boNombre} boColor={boColor} boEquipados={boEquipados} 
          kcal={Number(profile?.target_kcal)||null} hecho={lsGet(`gbh:tuto:hecho:${profile?.id}`,null)||{}} dueno={esDuenoGym} sinPrueba={tutoSinPlan}
          meta={profile?.meta_racha||null}
          lang={lang} onFin={(n)=>{ if(n) elegirMeta(n); sfx("streakCelebration"); tutoTerminar(); }}/>
      )}
      {/* Reoferta ÚNICA al día siguiente de saltar el tour */}
      {tutoReoffer&&(
        <div className="centro-fila" style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.72)",zIndex:TUTO_Z+4,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}><Atras cerrar={()=>setTutoReoffer(null)}/>
          <div style={{background:"linear-gradient(180deg,#1d3a14,#142a0e)",border:`2px solid ${T.g1}`,borderRadius:22,padding:"20px 18px",maxWidth:330,width:"100%",textAlign:"center",animation:"scaleIn 0.3s"}}>
            <Sheep estado="feliz" equipados={boEquipados} color={boColor} size={92}/>
            <div style={{fontSize:16,fontWeight:900,color:T.t1,margin:"8px 0 6px"}}>
              {lang==='en'?'Shall we pick the tour back up where you left it?':'¿Retomamos el tour donde lo dejaste?'}
            </div>
            <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:14}}>
              {tutoSinPlan
                ? (lang==='en'?'One minute and you’ll know your way around the app.':'Un minuto y te enseño la app.')
                : (lang==='en'?'Two minutes and your week is set up.':'Dos minutos y tu semana queda montada.')}
            </div>
            <button onClick={()=>{ const pr=tutoReoffer; setTutoReoffer(null); tutoIr(pr); }}
              style={{width:"100%",padding:"13px 0",borderRadius:15,border:`2.5px solid ${T.g3}`,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:"#fff",fontSize:15,fontWeight:900,cursor:"pointer",boxShadow:`0 4px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
              {lang==='en'?'Yes, let’s continue':'Sí, seguimos'} 🐑
            </button>
            <button onClick={()=>{ setTutoReoffer(null); try{ if(profile?.id) lsSet(`gbh:tuto:${profile.id}`,'done'); }catch{} }}
              style={{width:"100%",background:"none",border:"1.5px solid rgba(255,255,255,0.15)",borderRadius:14,color:T.t3,fontSize:13,fontWeight:800,cursor:"pointer",padding:"11px 0",fontFamily:"'Nunito',sans-serif"}}>
              {lang==='en'?'No, thanks':'No, gracias'}
            </button>
          </div>
        </div>
      )}
      {/* Calculadora de cafeína a pantalla completa: la abre el botón ☕ de la pestaña 💊 Suplementación y
          la ✕ vuelve a ella. Vive aquí fuera, y no dentro de la pestaña, porque .tab-in anima con transform
          y un position:fixed dentro de un transform deja de ser pantalla completa.
          Sin sbReq a propósito: 0 llamadas a Supabase. */}
      {suplAbierta&&(
        <div data-supl-pantalla style={{position:"fixed",inset:0,zIndex:9000,background:T.bg,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"calc(14px + env(safe-area-inset-top, 0px)) 18px 40px",boxSizing:"border-box"}}><Atras cerrar={()=>setSuplAbierta(false)}/>
          <button onClick={()=>{ sfx("tap"); setSuplAbierta(false); }} style={{background:"none",border:"none",color:T.au1,fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif",cursor:"pointer",padding:"6px 0",marginBottom:4}}>‹ Plan</button>
          <Suplementacion t={t} T={T} sfx={sfx} onAbrir={id=>{ if(id==="cafeina") setCafeinaAbierta(true); if(id==="creatina") abrirCreatina(); }}/>
        </div>
      )}
      {cafeinaAbierta&&<React.Suspense fallback={null}><Cafeina profile={profile} weights={weights} medicacion={suplPlan} lang={lang} t={t} T={T} sfx={sfx} onClose={()=>setCafeinaAbierta(false)}/></React.Suspense>}
      {creatinaAbierta&&<React.Suspense fallback={null}><Creatina profile={profile} weights={weights} medicacion={suplPlan} tipoDieta={creatinaDatos.tipoDieta} sumaPliegues={creatinaDatos.sumaPliegues} lang={lang} t={t} T={T} sfx={sfx} onClose={()=>setCreatinaAbierta(false)}/></React.Suspense>}
      {zonaJuego&&(
        <div style={{position:"fixed",inset:0,zIndex:9000,background:T.bg,display:"flex",flexDirection:"column"}}><Atras cerrar={cerrarZonaJuego}/>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"calc(14px + env(safe-area-inset-top, 0px)) 16px 8px"}}>
            <div style={{fontWeight:900,fontSize:16,color:T.g2}}>{tx("🐑 Zona de juego")}</div>
            <button onClick={cerrarZonaJuego} style={{width:38,height:38,borderRadius:12,background:"rgba(255,255,255,0.07)",border:"1.5px solid rgba(255,255,255,0.12)",color:T.cr,fontSize:16,cursor:"pointer"}}>✕</button>
          </div>
          <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0}}>
            <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0,width:"100%"}}>
              <React.Suspense fallback={<div style={{flex:1}}/>}>
              <JuegoOveja color={boColor} equipados={boEquipados} nombre={boNombre} perfilId={profile?.id}
                partidasProp={partidasRestantes} puntosHoy={ptsHoy} puntosSemana={ptsSemana}
                onFinPartida={finPartida} onPagarYJugar={pagarYJugar}
                esperaSeg={esperaJugar} cargandoPartidas={!partidasListas}
                scoreRef={scoreVivoRef} onScoreVivo={(p)=>{ if(p!==null) anotarPuntos(p); }}
                onSalir={()=>setZonaJuego(false)} arrancarRef={arrancarJuegoRef}/>
              </React.Suspense>
            </div>
          </div>
        </div>
      )}
      {panelBo&&(
        <PersonalizacionBo nombre={boNombre} setNombre={setBoNombre}
          color={boColor} setColor={setBoColor}
          equipados={boEquipados} setEquipados={setBoEquipados}
          personalidad={boPersonalidad} setPersonalidad={setBoPersonalidad}
          nivel={boNivel}
          onCerrar={()=>{ setPanelBo(false); guardarBo(); }}/>
      )}
      {/* 12-sep-2026 (orden de Alejandro): el modal del PIN ESPERA a que termine
          el tutorial. Antes se pintaba encima del alta nueva a los 700 ms, con
          zIndex 420, DEBAJO del TutorialOverlay (TUTO_Z 9400): el bocadillo de Bo
          quedaba sobre el formulario del PIN y los dos se mezclaban. pinPrompt se
          queda a true; en cuanto tutoPaso vuelve a null (termina o «Saltar tutorial»)
          el modal aparece solo. Sigue siendo BLOQUEANTE (Fase 2a del RLS): solo se
          pospone lo que dura el tutorial de una cuenta recien creada. */}
      {pinPrompt&&profile&&tutoPaso==null&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:420,
          display:"flex",justifyContent:"center",alignItems:"flex-start",overflowY:"auto",
          padding:"max(10vh, 48px) 20px 40px"}}><Atras cerrar={()=>{}}/>
          <Card style={{width:"100%",maxWidth:340}}>
            <div style={{fontSize:36,textAlign:"center",marginBottom:6}}>🔐</div>
            <div style={{fontSize:17,fontWeight:900,textAlign:"center",marginBottom:6}}>{t("pinCreateTitle")}</div>
            <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,textAlign:"center",marginBottom:6}}>
              {t("pinCreateDesc")}
            </div>
            <div style={{fontSize:12,color:T.au1,fontWeight:800,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,textAlign:"center",marginBottom:16}}>
              {t("pinCreateReq")}
            </div>
            <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:6}}>{t("pinNew")}</div>
            <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={pinV1}
              onChange={e=>{ setPinV1(e.target.value.replace(/\D/g,"").slice(0,6)); setPinSetErr(""); }}
              placeholder={t("pinPH")}
              style={{...inp,marginBottom:12,textAlign:"center",letterSpacing:"0.35em",fontWeight:900}}/>
            <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:6}}>{t("pinRepeat")}</div>
            <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={pinV2}
              onChange={e=>{ setPinV2(e.target.value.replace(/\D/g,"").slice(0,6)); setPinSetErr(""); }}
              onKeyDown={e=>e.key==="Enter"&&guardarPin()}
              placeholder={t("pinPH")}
              style={{...inp,marginBottom:12,textAlign:"center",letterSpacing:"0.35em",fontWeight:900}}/>
            {pinSetErr&&(
              <div style={{background:alpha(T.red,0.12),border:`1.5px solid ${alpha(T.red,0.4)}`,
                borderRadius:12,padding:"9px 13px",marginBottom:12,fontSize:12,color:"#FF8080",
                fontFamily:"'DM Sans',sans-serif",textAlign:"center"}}>⚠️ {pinSetErr}</div>
            )}
            <button onClick={guardarPin} disabled={pinBusy||pinV1.length<4}
              style={{width:"100%",padding:"15px 20px",borderRadius:16,border:`3px solid ${T.g3}`,
                cursor:(pinBusy||pinV1.length<4)?"not-allowed":"pointer",fontSize:15,fontWeight:900,
                background:(pinBusy||pinV1.length<4)?"rgba(255,255,255,0.12)":`linear-gradient(135deg,${T.g1},${T.g2})`,
                color:(pinBusy||pinV1.length<4)?T.t2:"white",
                boxShadow:(pinBusy||pinV1.length<4)?"none":`0 5px 0 ${T.g3}`,
                fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
              {pinBusy ? t("verifying") : t("pinSaveBtn")}
            </button>
            {/* Fase 2a (4-sep-2026): el modal es BLOQUEANTE — ya no hay "Ahora no".
                La única salida sin PIN es cuando NO se puede guardar (sin conexión
                o la RPC falló): entonces se deja usar la app y se vuelve a pedir
                en la siguiente apertura. */}
            {(pinNetFail || (typeof navigator!=="undefined" && navigator.onLine===false))&&(
              <button onClick={()=>{ setPinPrompt(false); setPinV1(""); setPinV2(""); setPinSetErr(""); setPinNetFail(false); }}
                style={{width:"100%",padding:"11px 20px",borderRadius:14,border:"2px solid rgba(255,255,255,0.18)",
                  background:"transparent",color:T.t2,fontSize:13,fontWeight:800,cursor:"pointer",
                  fontFamily:"'Nunito',sans-serif"}}>
                {t("pinLaterOffline")}
              </button>
            )}
          </Card>
        </div>
      )}
      {showWeekChest&&<ChestOpenModal streak={7} onClose={()=>setShowWeekChest(false)} onCollect={onWeekChestCollect} onGoHome={()=>{setShowWeekChest(false);setTab("home");}}/>}
      {showRuleta&&<RuletaModal
        onClose={()=>{
          const todayKey=toKey();
          lsSet("gbh:ruletaSeen:"+(profile?.id||"")+":"+todayKey,true);
          setRuletaAutoShown(true);
          setShowRuleta(false);
        }}
        onCollect={onRuletaCollect}
        onGoHome={()=>{const todayKey=toKey();lsSet("gbh:ruletaSeen:"+(profile?.id||"")+":"+todayKey,true);setRuletaAutoShown(true);setShowRuleta(false);setTab("home");}}
      />}
      {showPhotoPicker&&(
        <ProfileCardModal
          onClose={()=>setShowPhotoPicker(false)}
          profile={profile}
          userPhoto={userPhoto}
          onSavePhoto={saveUserPhoto}
          onSaveProfile={saveProfileField}
          weights={weights}
          lv={lv}
          xp={xp}
          streak={streak}
          badges={badges.length}
          lang={lang}
          setLang={switchLang}
          onDeleteAccount={deleteAccount}
          avisosOn={avisosOn}
          avisosPrefs={avisosPrefs}
          avisosPermiso={avisosPermiso}
          onAbrirAvisos={()=>{setShowPhotoPicker(false);setShowAvisos(true);}}
        />
      )}
      {showAvisos&&avisosOn&&(
        <PanelRecordatorios lang={lang} T={T} sfx={sfx} esEstandar={profile?.plan==="standard"}
          prefs={avisosPrefs} horario={avisosCfg?.horario} permiso={avisosPermiso}
          tomasPlan={AVISOS_TOMAS.filter(tm=>planTomas?.[tm])}
          onCambiar={guardarAvisos} onPedirPermiso={activarAvisos}
          onCerrar={()=>setShowAvisos(false)}/>
      )}

      {/* Toast */}
      {toast&&(
        <div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",zIndex:9999,animation:"slideUp 0.35s cubic-bezier(0.34,1.56,0.64,1)",width:"92%",maxWidth:350}}>
          <div style={{background:`linear-gradient(135deg,${T.g1},${T.g3})`,borderRadius:22,padding:"16px 22px",boxShadow:`0 8px 0 ${T.g3},0 14px 30px rgba(0,0,0,0.6)`,textAlign:"center",border:`2.5px solid ${T.g2}`}}>
            <div style={{fontSize:34}}>{toast.icon}</div>
            <div style={{fontWeight:900,fontSize:17,marginTop:4}}>{toast.title}</div>
            <div style={{fontSize:13,opacity:0.88,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{toast.sub}</div>
            {toast.reward&&<div style={{fontSize:12,marginTop:7,background:"rgba(0,0,0,0.22)",borderRadius:12,padding:"5px 14px",display:"inline-block",fontFamily:"'DM Sans',sans-serif"}}>{toast.reward}</div>}
          </div>
        </div>
      )}

      {/* ── MODAL INSTALACIÓN PWA — aparece al llegar desde Instagram ──────────── */}
      {showInstallModal&&!pwaInstalled&&(()=>{
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
        const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
        // En iOS solo funciona desde Safari; si no es Safari, no mostramos el modal
        if(isIOS && !isSafari) { setTimeout(()=>setShowInstallModal(false), 0); return null; }
        return(
          <div style={{
            position:"fixed",inset:0,zIndex:12000,
            background:"rgba(0,0,0,0.9)",
            display:"flex",alignItems:"flex-end",justifyContent:"center",
            animation:"fadeIn 0.3s ease",
          }} onClick={()=>setShowInstallModal(false)}><Atras cerrar={()=>setShowInstallModal(false)}/>
            <div style={{
              width:"100%",maxWidth:420,
              background:`linear-gradient(180deg,#1E4A20,${T.bgWood} 55%)`,
              borderRadius:"28px 28px 0 0",
              border:`2px solid ${T.g1}`,borderBottom:"none",
              boxShadow:`0 -8px 40px ${alpha(T.g1,0.25)}`,
              padding:"28px 24px 44px",
              animation:"slideUp 0.4s cubic-bezier(0.34,1.12,0.64,1)",
            }} onClick={e=>e.stopPropagation()}>

              {/* Drag handle */}
              <div style={{display:"flex",justifyContent:"center",marginBottom:20}}>
                <div style={{width:36,height:4,borderRadius:2,background:"rgba(255,255,255,0.2)"}}/>
              </div>

              {/* Cabecera con mascota */}
              <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20}}>
                <Mascot expr="excited" size={72}/>
                <div>
                  <div style={{fontSize:20,fontWeight:900,color:T.wh,lineHeight:1.2,marginBottom:4}}>
                    {lang==="en" ? "Install GBH on your phone! 🚀" : "¡Instala GBH en tu móvil! 🚀"}
                  </div>
                  <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4}}>
                    {lang==="en"
                      ? "Add it to your home screen and open it like a real app — no browser needed."
                      : "Añádela a tu pantalla de inicio y ábrela como una app de verdad, sin navegador."}
                  </div>
                </div>
              </div>

              {/* Ventajas */}
              <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:24}}>
                {(lang==="en"
                  ? ["⚡ Opens instantly, like a native app","🔔 Reminders so you never miss a day","📵 Works offline too","🏠 Always on your home screen"]
                  : ["⚡ Se abre al instante, como una app nativa","🔔 Recordatorios para no perderte un día","📵 Funciona sin conexión también","🏠 Siempre en tu pantalla de inicio"]
                ).map((item,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:10,
                    background:alpha(T.g1,0.08),border:`1px solid ${alpha(T.g1,0.2)}`,
                    borderRadius:12,padding:"9px 14px"}}>
                    <span style={{fontSize:16,flexShrink:0}}>{item.split(" ")[0]}</span>
                    <span style={{fontSize:13,color:T.wh,fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>
                      {item.split(" ").slice(1).join(" ")}
                    </span>
                  </div>
                ))}
              </div>

              {/* Botón instalar (Android con pwaPrompt) o instrucción iOS */}
              {!isIOS && pwaPrompt ? (
                <button onClick={async()=>{
                  pwaPrompt.prompt();
                  const {outcome}=await pwaPrompt.userChoice;
                  if(outcome==="accepted") setPwaInstalled(true);
                  setPwaPrompt(null);
                  setShowInstallModal(false);
                }} style={{
                  width:"100%",padding:"18px 0",borderRadius:20,
                  border:`3px solid ${T.g3}`,
                  background:`linear-gradient(135deg,${T.g1},${T.g2})`,
                  color:T.t1,fontSize:18,fontWeight:900,
                  cursor:"pointer",
                  boxShadow:`0 8px 0 ${T.g3}`,
                  fontFamily:"'Nunito',sans-serif",
                  marginBottom:12,
                  animation:"glow 2s ease-in-out infinite",
                }}>
                  📲 {lang==="en" ? "Install GBH" : "Instalar GBH"}
                </button>
              ) : (
                <div style={{
                  background:alpha(T.au1,0.10),
                  border:`1.5px solid ${T.au2}`,
                  borderRadius:16,padding:"14px 18px",marginBottom:12,
                }}>
                  <div style={{fontSize:12,fontWeight:900,color:T.au1,marginBottom:8}}>
                    {isIOS
                      ? (lang==="en" ? "📲 How to install on iPhone:" : "📲 Cómo instalar en iPhone:")
                      : (lang==="en" ? "📲 How to install:" : "📲 Cómo instalar:")}
                  </div>
                  <div style={{fontSize:13,color:T.wh,fontFamily:"'DM Sans',sans-serif",lineHeight:1.8}}>
                    {isIOS ? (
                      lang==="en"
                        ? <><b>1.</b> Tap the <b>Share</b> button <b>□↑</b> at the bottom<br/><b>2.</b> Select <b>"Add to Home Screen"</b><br/><b>3.</b> Tap <b>"Add"</b> — done! 🎉</>
                        : <><b>1.</b> Pulsa el botón <b>Compartir</b> <b>□↑</b> abajo<br/><b>2.</b> Selecciona <b>"Añadir a inicio"</b><br/><b>3.</b> Pulsa <b>"Añadir"</b> — ¡listo! 🎉</>
                    ) : (
                      lang==="en"
                        ? <><b>1.</b> Tap menu <b>⋮</b> (top right)<br/><b>2.</b> Select <b>"Add to Home Screen"</b><br/><b>3.</b> Tap <b>"Add"</b> — done! 🎉</>
                        : <><b>1.</b> Pulsa el menú <b>⋮</b> (arriba a la derecha)<br/><b>2.</b> Selecciona <b>"Añadir a pantalla de inicio"</b><br/><b>3.</b> Pulsa <b>"Añadir"</b> — ¡listo! 🎉</>
                    )}
                  </div>
                </div>
              )}

              <button onClick={()=>setShowInstallModal(false)} style={{
                width:"100%",padding:"13px 0",borderRadius:16,
                background:"rgba(255,255,255,0.06)",
                border:"1.5px solid rgba(255,255,255,0.12)",
                color:"rgba(255,255,255,0.45)",fontSize:14,fontWeight:700,
                cursor:"pointer",fontFamily:"'Nunito',sans-serif",
              }}>
                {lang==="en" ? "Maybe later" : "Ahora no"}
              </button>
            </div>
          </div>
        );
      })()}

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      {/* Banner de notificaciones push eliminado (6-ago-2026): pedía un
          permiso que ya no se usa. Los avisos internos (20:00, plan nuevo,
          racha, trial…) no necesitan banner ni permiso. */}
      {/* Banner quiz diario — si no se ha hecho hoy. Ni este ni el de instalar salen
          durante el tutorial: allí solo se pide una cosa cada vez (24-dic-2026). */}
      {!tutoPaso&&!quizDone&&!quizBannerDismissed&&(
        <div style={{background:"linear-gradient(135deg,rgba(123,47,190,0.97),rgba(74,14,143,0.97))",padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,animation:"slideDown 0.35s ease"}}>
          <div role="button" tabIndex={0} onClick={()=>{setShowQuiz(true);setQuizBannerDismissed(true);}} style={{display:"flex",alignItems:"center",gap:10,flex:1,cursor:"pointer"}}>
            <div style={{width:38,height:38,borderRadius:11,background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>🧠</div>
            <div>
              <div style={{fontSize:12,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",lineHeight:1.2}}>{lang==='en'?'Nutrition quiz ready!':'¡Quiz de nutrición disponible!'}</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.75)",fontFamily:"'DM Sans',sans-serif",marginTop:1}}>{lang==='en'?'Answer and earn up to +20 XP +8 💎 →':'Responde y gana hasta +20 XP +8 💎 →'}</div>
            </div>
          </div>
          <button aria-label={enIngles()?"Close":"Cerrar"} onClick={()=>setQuizBannerDismissed(true)} style={{background:"rgba(255,255,255,0.12)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:"50%",width:28,height:28,color:"rgba(255,255,255,0.6)",fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>✕</button>
        </div>
      )}
      {/* Banner offline */}
      {showOfflineBanner&&(
        <div style={{background:"rgba(200,45,45,0.92)",padding:"6px 18px",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontSize:12,fontWeight:800,color:T.t1,fontFamily:"'Nunito',sans-serif",animation:"slideDown 0.4s ease"}}>
          {t("offlineBanner")}
        </div>
      )}
      {/* Banner sincronizando */}
      {showSyncBanner&&pendingSync>0&&(
        <div style={{background:"rgba(180,110,0,0.92)",padding:"6px 18px",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontSize:12,fontWeight:800,color:T.t1,fontFamily:"'Nunito',sans-serif",animation:"slideDown 0.4s ease"}}>
          <span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>🔄</span> {lang==="en"?`Syncing ${pendingSync} action${pendingSync>1?"s":""}…`:`Sincronizando ${pendingSync} acción${pendingSync>1?"es":""}…`}
        </div>
      )}
      {/* Banner instalación PWA — siempre visible hasta instalar o descartar */}
      {!tutoPaso&&!pwaInstalled&&!pwaDismissed&&(()=>{
        const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
        const isAndroid = /android/i.test(navigator.userAgent);
        const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
        // En iOS solo funciona desde Safari
        if(isIOS&&!isSafari) return null;
        return(
          <div style={{background:"linear-gradient(135deg,#0D2E0D,#1A4A1A)",padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,borderBottom:`2px solid ${T.g3}`,animation:"slideDown 0.35s ease"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,flex:1}}>
              <div style={{width:38,height:38,borderRadius:11,background:`linear-gradient(135deg,${T.g1},${T.g2})`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20,boxShadow:`0 3px 0 ${T.g3}`}}>🐑</div>
              <div>
                <div style={{fontSize:12,fontWeight:900,color:T.wh,fontFamily:"'Nunito',sans-serif",lineHeight:1.3}}>
                  {lang==='en'?'Install GBH on your phone':'Instalar GBH en tu móvil'}
                </div>
                <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:1,lineHeight:1.4}}>
                  {isIOS
                    ? (lang==='en'?"Tap Share □↑ → 'Add to Home Screen'":"Toca Share □↑ → 'Añadir a inicio'")
                    : pwaPrompt
                      ? (lang==='en'?"Tap Install to use it without the browser":"Pulsa Instalar para añadirlo sin navegador")
                      : (lang==='en'?"Menu ⋮ → 'Add to Home screen'":"Menú ⋮ → 'Añadir a pantalla de inicio'")}
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,flexShrink:0,alignItems:"center"}}>
              {pwaPrompt&&(
                <button onClick={async()=>{
                  pwaPrompt.prompt();
                  const {outcome}=await pwaPrompt.userChoice;
                  if(outcome==="accepted")setPwaInstalled(true);
                  setPwaPrompt(null);
                }} style={{background:T.g1,border:`2px solid ${T.g3}`,borderRadius:12,padding:"7px 14px",color:T.t1,fontWeight:900,fontSize:12,cursor:"pointer",fontFamily:"'Nunito',sans-serif",boxShadow:`0 3px 0 ${T.g3}`,whiteSpace:"nowrap"}}>
                  {lang==='en'?'Install':'Instalar'}
                </button>
              )}
              <button aria-label={enIngles()?"Close":"Cerrar"} onClick={()=>{setPwaDismissed(true);lsSet("gbh:pwaDismissed",Date.now());}} style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.15)",borderRadius:"50%",width:28,height:28,color:"rgba(255,255,255,0.5)",fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>✕</button>
            </div>
          </div>
        );
      })()}

      {/* Avisos fuera de la app (28-sep-2026): la tarjeta propia antes del diálogo
          del sistema. Solo en la app de tienda, con el interruptor del operador
          encendido y el permiso aún sin pedir; «Ahora no» la aplaza 14 días. */}
      {avisosTarjeta&&(
        <TarjetaPermisoAvisos lang={lang} T={T} onSi={activarAvisos} onAhoraNo={posponerAvisos}/>
      )}

      {/* Banner de pesaje (miércoles y fin de semana) — con X para cerrar */}
      {puedePesarseHoy()&&!pesajeEnVentana(weights)&&!weightBannerDismissed&&(
        <div style={{
          background:"linear-gradient(135deg,rgba(255,150,0,0.97),rgba(220,100,0,0.97))",
          padding:"11px 14px 11px 18px",
          display:"flex", alignItems:"center", justifyContent:"space-between",
          animation:"slideDown 0.35s ease",
          position:"relative",
        }}>
          {/* Zona clickable */}
          <div role="button" tabIndex={0} onClick={()=>{irA("peso");setWeightMode("input");}}
            style={{display:"flex",alignItems:"center",gap:10,flex:1,cursor:"pointer"}}>
            <span style={{fontSize:24}}>⚖️</span>
            <div>
              <div style={{fontSize:13,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",lineHeight:1.2}}>
                {t("weightBannerTitle")}
              </div>
              <div style={{fontSize:11,color:"rgba(255,255,255,0.82)",fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
                {t("weightBannerCta")}
              </div>
            </div>
          </div>
          {/* X para cerrar */}
          <button
            onClick={e=>{e.stopPropagation();setWeightBannerDismissed(true);}}
            style={{
              width:28,height:28,borderRadius:"50%",
              background:"rgba(0,0,0,0.22)",border:"none",
              color:T.t1,fontSize:14,fontWeight:900,
              cursor:"pointer",display:"flex",alignItems:"center",
              justifyContent:"center",flexShrink:0,marginLeft:8,
              lineHeight:1,
            }}>✕</button>
        </div>
      )}
      <div style={{padding:"14px 18px 10px",background:"linear-gradient(180deg,rgba(26,58,16,0.9),transparent)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
          {/* Avatar + level */}
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <UserAvatar
              size={52}
              photoB64={userPhoto}
              initials={profile?.name||"?"}
              borderColor={allDone?T.g1:T.au1}
              frame={Math.floor(Math.min(lv.l,500)/100)||0}
              onClick={()=>setShowPhotoPicker(true)}
            />
            <div>
              <div style={{fontSize:13,fontWeight:900,color:T.wh,lineHeight:1.1}}>{fn} · {translateLvName(lv.n,lang)}</div>
              <BarraProgreso pct={xpPct} color={`linear-gradient(90deg,${T.xp},${T.g1})`} alto={7} radio={8}
                fondo="rgba(255,255,255,0.12)"
                style={{width:94,marginTop:6,boxShadow:"inset 0 2px 4px rgba(0,0,0,0.4)"}}/>
              <div role="button" tabIndex={0} onClick={()=>setRewardsOpen(true)} style={{fontSize:9,color:T.t2,marginTop:3,fontFamily:"'DM Sans',sans-serif",cursor:"pointer",display:"inline-flex",alignItems:"center",gap:4}}><Contador value={xp}/> XP · Lv {lv.l} <span style={{color:T.au1}}>🎁</span></div>
            </div>
          </div>
          {/* Counters */}
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <div role="button" tabIndex={0} onClick={()=>{
                const r=chipTapsRef.current; r.n++;
                if(r.t) clearTimeout(r.t);
                r.t=setTimeout(()=>{
                  const n=r.n; r.n=0; r.t=null;
                  if(n>=3){ // triple toque: presume de racha (y sirve para VER la celebración)
                    sfx("streakCelebration"); haptic("celebracion");
                    setStreakAnimN(Math.max(1,streak)); setStreakAnim(true);
                    setTimeout(()=>setStreakAnim(false),5000);
                  } else { sfx("tap"); setMetaAsk(true); }
                },350);
              }} style={{cursor:"pointer"}}
              title={lang==='en'?'Set your streak goal':'Elegir tu meta de racha'}>
              <StreakBadge value={streak} label={t("streakLabel")} icon="🔥" color="#FF8040" bg="rgba(255,128,64,0.12)"/>
            </div>
            <StreakBadge value={gems}  label={t("gemsLabel")}  icon="💎" color={T.au1}   bg={alpha(T.au1,0.1)}/>
          </div>
        </div>
      </div>

      {/* key={tab}: al cambiar de pestaña el contenedor se remonta y la clase
          .tab-in reproduce la entrada (200 ms). Sin animación de SALIDA a
          propósito: esperar a que se vaya la anterior es latencia percibida.
          No bloquea el toque — es solo pintura, la nav sigue viva. */}
      <div key={tab} className="tab-in" style={{padding:"4px 18px 0"}}>
      <LimiteSeccion lang={lang} donde={tab}>

        {/* ── HOME ──────────────────────────────────────────────────────────── */}
        {tab==="home"&&<>
          {/* ── Tarea C: la racha con cuerpo temporal (registro/🛡️/🏖️/pendiente).
              El día en curso sin registrar es un hueco neutro con borde vivo,
              JAMÁS un fallo. Incluye el progreso hacia la meta (Tarea D). ── */}
          {/* FilaSemanaRacha retirada de Inicio: duplicaba el formato del
              «Progreso semanal» de abajo. El componente sigue definido por si
              se quiere en otra vista; el acceso manual a la meta vive ahora en
              el chip 🔥 de la cabecera (toque → MetaRachaSelector). */}
          {/* ── Fase 5 · Tarjeta de invitar tras una victoria real ── */}
          {refCard&&(
            <div style={{position:"relative",marginBottom:14}}>
              <button onClick={cerrarRefCard} aria-label={lang==='en'?'Dismiss':'Cerrar'}
                style={{position:"absolute",top:10,right:10,zIndex:2,width:28,height:28,
                  borderRadius:"50%",border:"1.5px solid rgba(255,255,255,0.2)",
                  background:"rgba(0,0,0,0.35)",color:T.t2,fontSize:13,fontWeight:900,
                  cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
                  fontFamily:"'Nunito',sans-serif"}}>✕</button>
              <div style={{fontSize:12.5,color:T.t1,fontWeight:800,fontFamily:"'DM Sans',sans-serif",
                lineHeight:1.5,marginBottom:8,paddingRight:36}}>
                {lang==='en'?'What a week you\u2019re having 💚 Know someone who\u2019d want this too?'
                            :'Menuda semana llevas 💚 ¿Conoces a alguien a quien le vendría bien esto?'}
              </div>
              <TarjetaInvitarAmigo profile={profile} lang={lang} sfx={sfx}/>
            </div>
          )}
          {/* ── Countdown de semana de prueba (tap → checkout) ── */}
          {trialDiasRest&&!ES_NATIVO&&(
            <button onClick={()=>{sfx("tap");abrirCheckoutStripe(profile);}} style={{
              width:"100%",boxSizing:"border-box",display:"flex",alignItems:"center",gap:10,
              background:trialDiasRest<=2?"rgba(229,115,115,0.12)":alpha(T.au1,0.10),
              border:`1.5px solid ${trialDiasRest<=2?"rgba(229,115,115,0.5)":"${alpha(T.au1,0.45)}"}`,
              borderRadius:14,padding:"10px 14px",marginBottom:14,cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:20,lineHeight:1}}>{trialDiasRest<=2?"⏳":"🎁"}</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:12.5,fontWeight:900,color:trialDiasRest<=2?"#e57373":T.au1,fontFamily:"'Nunito',sans-serif"}}>
                  {lang==='en'
                    ? (trialDiasRest===1?'Last day of your free trial!':`Free trial · ${trialDiasRest} days left`)
                    : (trialDiasRest===1?'¡Último día de tu prueba gratis!':`Prueba gratis · quedan ${trialDiasRest} días`)}
                </div>
                <div style={{fontSize:10.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
                  {lang==='en'?`Keep your plan from ${precioEstandar(profile).en}/month →`:`Conserva tu programación por ${precioEstandar(profile).es}/mes →`}
                </div>
              </div>
            </button>
          )}
          {/* Android (PEND-2026-316): la misma cuenta atrás, sin botón de pago y diciendo sin enlace dónde se contrata */}
          {trialDiasRest&&ES_ANDROID_NATIVO&&(
            <div style={{width:"100%",boxSizing:"border-box",display:"flex",alignItems:"center",gap:10,
              background:trialDiasRest<=2?"rgba(229,115,115,0.12)":alpha(T.au1,0.10),
              border:`1.5px solid ${trialDiasRest<=2?"rgba(229,115,115,0.5)":alpha(T.au1,0.45)}`,
              borderRadius:14,padding:"10px 14px",marginBottom:14,textAlign:"left"}}>
              <span style={{fontSize:20,lineHeight:1}}>{trialDiasRest<=2?"⏳":"🎁"}</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:12.5,fontWeight:900,color:trialDiasRest<=2?"#e57373":T.au1,fontFamily:"'Nunito',sans-serif"}}>
                  {lang==='en'
                    ? (trialDiasRest===1?'Last day of your free trial!':`Free trial · ${trialDiasRest} days left`)
                    : (trialDiasRest===1?'¡Último día de tu prueba gratis!':`Prueba gratis · quedan ${trialDiasRest} días`)}
                </div>
                <div style={{fontSize:10.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{txtWebAndroid(lang,"estandar")}</div>
              </div>
            </div>
          )}
          {/* Mascot + bubble con diana y mute a los lados */}
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:14,paddingTop:4,paddingBottom:18}}>

            {/* Fila: el bocadillo de Bo (6-oct-2026: la diana y el sonido ya no van a los lados) */}
            <div style={{display:"flex",alignItems:"center",width:"100%",gap:8,paddingLeft:4,paddingRight:4}}>

              {/* Bocadillo centrado */}
              <div style={{flex:1,display:"flex",justifyContent:"center"}}>
                <Bubble msg={(()=>{
                  const base = getBubbleMsg(profile?.name||"",streak,expr,lang);
                  const pj = PERSONALIDADES.find(q=>q.id===boPersonalidad);
                  const cs = (pj && pj.coletillas) || [];
                  // Coletilla del carácter de Bo, estable durante el día (sin parpadeos)
                  return cs.length ? base + (/[\p{L}\d]$/u.test(base) ? "." : "") + "  " + tx(cs[new Date().getDate() % cs.length]) : base;
                })()}
                  onClick={boActivo(profile)?()=>{SFX.tap&&SFX.tap();setBoInicio(true);}:undefined}
                  pista={boActivo(profile)?(enPrimeraSemana(profile)
                    ?(lang==='en'?'💬 Shall I help you find something? Tap me':'💬 ¿Te ayudo a encontrar algo? Tócame')
                    :(lang==='en'?'💬 Ask me':'💬 Pregúntame')):null}/>
              </div>

              
            </div>

            {/* 🐑 Bo — la mascota personalizable sustituye al avatar genérico */}
            <style>{`
        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
        @keyframes idle { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
        @keyframes wiggle { 0%,100%{transform:rotate(-2deg)} 50%{transform:rotate(2deg)} }
        @keyframes droop { 0%,100%{transform:translateY(2px) rotate(-1.5deg)} 50%{transform:translateY(3px) rotate(-1.5deg)} }
        @keyframes breathe { 0%,100%{transform:scale(1)} 50%{transform:scale(1.03)} }
        @keyframes floaty { 0%{transform:translateY(0);opacity:.9} 100%{transform:translateY(-14px);opacity:0} }
        @keyframes popIn { from{transform:scale(.92);opacity:0} to{transform:scale(1);opacity:1} }
        .float-fx { position:absolute; font-size:20px; animation:floaty 1.8s ease-out infinite; }
        /* La regla @media de prefers-reduced-motion del sistema se retira:
           MIUI/ahorro de batería la activan solos y mataba la llama SVG de la
           celebración de racha y los flotantes de XP (.float-fx) — las
           animaciones que sostienen la retención. La reducción de movimiento
           es decisión de la app (clave gbh:reducemotion), no del sistema. */
      `}</style>
            <div style={{position:"relative",width:"100%"}}>
                            <div role="button" tabIndex={0} onClick={tocarBo} className={`sin-sel${boToque && !MOVIMIENTO_REDUCIDO() ? " bo-toque" : ""}`}
                   style={{cursor:"pointer",display:"flex",justifyContent:"center"}}>
                <GiraBo size={200} sinRopa={()=>boSinRopa(boColor)} saluda quieto={MOVIMIENTO_REDUCIDO()}><Sheep estado={boToque ? "feliz" : boEstado} equipados={boEquipados} color={boColor} size={200}/></GiraBo>
              </div>
              {/* Nombre de Bo en un chip y, al lado, 🎯 Retos y 🎮 Juegos (6-oct-2026, PEND-2026-353).
                  Sustituye a los cuatro botones sueltos que rodeaban a Bo; el 🔊 vive ahora en «Tú». */}
              {(()=>{
                const weekChs=getWeekChallenges();
                const allClaimed=claimedChallenges.length>=weekChs.length;
                const claimCount=weekChs.filter(ch=>getChallengeProgress(ch,logs,weights,xp,streak)>=ch.goal&&!claimedChallenges.includes(ch.id)).length;
                const anyDone=claimCount>0;
                const chip=(key,onClick,icono,texto,vivo,aviso)=>(
                  <button key={key} onClick={onClick} style={{position:"relative",display:"flex",alignItems:"center",gap:6,padding:"8px 13px",borderRadius:999,
                    background:vivo?`linear-gradient(135deg,${T.au1},${T.au2})`:"linear-gradient(180deg, rgba(255,208,60,0.38), rgba(150,105,0,0.34))",
                    border:vivo?`2px solid ${T.au3}`:`1.5px solid ${alpha(T.au1,0.55)}`,boxShadow:vivo?`0 3px 0 ${T.au3},0 0 12px ${T.au1}60`:"0 3px 0 rgba(110,78,0,0.9)",
                    color:vivo?T.bgWood:T.t1,fontWeight:900,fontSize:12,fontFamily:"'Nunito',sans-serif",cursor:"pointer",
                    animation:vivo?"pulse 1.5s ease-in-out infinite":"none",transition:"all 0.3s"}}>
                    <span style={{fontSize:16,lineHeight:1}}>{icono}</span>{texto}
                    {aviso>0&&<span style={{position:"absolute",top:-6,right:-6,width:18,height:18,borderRadius:"50%",background:"#FF3B30",border:`2px solid ${T.bg}`,fontSize:10,fontWeight:900,color:T.t1,display:"flex",alignItems:"center",justifyContent:"center"}}>{aviso}</span>}
                  </button>
                );
                return(
                  <div style={{display:"flex",justifyContent:"center",gap:8,flexWrap:"wrap",marginTop:6}}>
                    {chip("retos",()=>setShowChallenges(true),allClaimed?"✓":"🎯",lang==='en'?'Challenges':'Retos',anyDone,claimCount)}
                    {chip("juegos",()=>{ cargarPartidasHoy(); setZonaJuego(true); },"🎮",lang==='en'?'Games':'Juegos',false,0)}
                    {chip("bo",()=>setPanelBo(true),"🎨",boNombre,false,0)}
                  </div>
                );
              })()}
                          </div>
          </div>

          <WeeklyXPGoal logs={logs} xp={xp}/>
          <WeekPath logs={logs} onOpenChest={()=>{ sfx("chest"); setShowWeekChest(true); }}/>
          {/* Tarjeta del lunes (espejo semanal): resumen lunes-domingo anterior.
              Se auto-oculta si no toca, si se descartó esta semana o si la
              semana pasada quedó en silencio. */}
          <EspejoSemanaCard profile={profile} logs={logs} lang={lang} onVerSeguimiento={espejoAbrirSeguimiento}/>
          {allDone&&<TomorrowCard name={profile?.name||""} streak={streak}/>}

          {/* Section label */}
          <div style={{textAlign:"center",marginBottom:12}}>
            <span style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:16,padding:"7px 20px",fontSize:11,fontWeight:900,color:T.au1,textTransform:"uppercase",letterSpacing:"0.08em",boxShadow:"0 4px 0 rgba(0,0,0,0.4)"}}>{t("dailyMissions")}</span>
            <div style={{marginTop:2}}><EnlaceFuentes tema="habitos" lang={lang} T={T}/></div>
          </div>

          {/* Entrada escalonada de las 4 misiones (60 ms por bloque): es lo
              primero que se ve al abrir la app. El spotlight del tutorial
              remide cada 350 ms, así que la entrada no lo descoloca. */}
          <div className="stagger-in" style={{animationDelay:escalon(0)}}>
            {tomasHoy
              ? <MealBtns tomas={tomasHoy} meals={mealsHoy} done={tLog.diet} lang={lang} onTap={marcarTomaHome}/>
              : <BigBtn icon="🍽️" label={t("dietBtn")} done={tLog.diet} onClick={()=>toggleM("diet")}/>}
          </div>
          {fotoHoja&&(
            <React.Suspense fallback={null}>
              <FotoPlatoInicio T={T} lang={lang} servidor={GBH_SERVER_URL} sesion={getSesion()} estado={fotoHoja.estado} nutri={_NUTRI_ING}
                tomas={tomasHoy||PLAN_TOMAS} tomaSugerida={fotoHoja.toma} onPoner={ponerFotoEnToma}
                onAnadir={()=>setFotoHoja(null)} onCerrar={()=>setFotoHoja(null)}/>
            </React.Suspense>
          )}
          {fotoInicio&&(
            <button data-tuto="foto" onClick={abrirFotoInicio} className="stagger-in" style={{animationDelay:escalon(0),width:"100%",boxSizing:"border-box",
              display:"flex",alignItems:"center",gap:14,padding:"14px 16px",marginBottom:12,borderRadius:20,cursor:"pointer",textAlign:"left",
              background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:`3px solid ${T.g3}`,boxShadow:`0 6px 0 ${T.g3}`,color:T.wh}}>
              <span style={{fontSize:34,lineHeight:1}}>📸</span>
              <span style={{flex:1,minWidth:0}}>
                <span style={{display:"block",fontSize:15.5,fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>{lang==='en'?'Snap your plate':'Hazle una foto a tu plato'}</span>
                <span style={{display:"block",fontSize:11.5,fontWeight:700,opacity:0.9,fontFamily:"'DM Sans',sans-serif"}}>{lang==='en'?'We estimate what it has and log it':'Calculamos lo que lleva y lo apuntamos'}</span>
              </span>
              <span style={{fontSize:22,fontWeight:900}}>›</span>
            </button>
          )}

          <div data-tuto="sueno" className="stagger-in" style={{animationDelay:escalon(1)}}><MRow num="2" icon="🌙" label={t("sleepLabel")} done={tLog.sleep} onToggle={()=>toggleM("sleep")} xpR={5}/></div>
          <div data-tuto="pasos" className="stagger-in" style={{animationDelay:escalon(2)}}><StepsWidget done={tLog.steps} stepCount={pasosVista} onToggle={()=>toggleM("steps")} onUpdateSteps={updSteps}
            movil={pasosMovil.estado==="oculto"?null:{estado:pasosMovil.estado, plataforma:pasosMovil.plataforma, lang, ocupado:pasosMovil.ocupado,
              sensor:pasosMovil.sensor, onAbrirAjustes:pasosMovil.abrirAjustes, onInstalar:pasosMovil.instalar, onReintentar:pasosMovil.reintentar}}/></div>
          <div data-tuto="agua" className="stagger-in" style={{animationDelay:escalon(3)}} onClickCapture={()=>tutoTapAvanza('B1_agua')}><HydrationWidget key={hoyKey} done={tLog.hydration} onToggle={()=>toggleM("hydration")}/></div>

          {/* ── Quiz + Ruleta ── */}
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <div role="button" tabIndex={0} onClick={quizDone?undefined:()=>setShowQuiz(true)} style={{flex:1,background:quizDone?alpha(T.g1,0.14):T.bgWood,border:`2px solid ${quizDone?T.g1:T.bW}`,borderRadius:18,padding:"12px 10px",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5,cursor:quizDone?"default":"pointer",boxShadow:quizDone?`0 4px 0 ${T.g3}`:"0 4px 0 rgba(0,0,0,0.4)",minHeight:76,textAlign:"center"}}>
              <div style={{fontSize:26,lineHeight:1}}>{quizDone?"✅":"❓"}</div>
              <div style={{fontSize:13,fontWeight:900,color:quizDone?T.g2:T.t1}}>{quizDone?t("quizDone"):t("quiz")}</div>
              <div style={{fontSize:10,color:T.au1,fontWeight:700}}>{quizDone?"+20 XP +8 💎":t("earnXP")}</div>
            </div>
            <div role="button" tabIndex={0} onClick={ruletaDone?undefined:()=>setShowRuleta(true)} style={{flex:1,background:ruletaDone?alpha(T.g1,0.14):T.bgWood,border:`2px solid ${ruletaDone?T.g1:T.bW}`,borderRadius:18,padding:"12px 10px",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5,cursor:ruletaDone?"default":"pointer",boxShadow:ruletaDone?`0 4px 0 ${T.g3}`:"0 4px 0 rgba(0,0,0,0.4)",minHeight:76,textAlign:"center"}}>
              <div style={{fontSize:26,lineHeight:1,animation:ruletaDone?"none":"pulse 2s ease-in-out infinite"}}>{ruletaDone?"✅":"🎰"}</div>
              <div style={{fontSize:13,fontWeight:900,color:ruletaDone?T.g2:T.t1}}>{ruletaDone?t("rouletteDone"):t("roulette")}</div>
              <div style={{fontSize:10,color:T.au1,fontWeight:700}}>{ruletaDone?t("untilTomorrow"):t("spinFree")}</div>
            </div>
          </div>

          {/* Shield shop */}
          <Card style={{marginTop:4}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontSize:15,fontWeight:900}}>{t("streakShield")}</div>
                <div style={{fontSize:12,color:T.t2,marginTop:2,fontFamily:"'DM Sans',sans-serif"}}>{t("shieldDesc",{n:profile?.shields||0})}</div>
              </div>
              <button onClick={buyShield} style={{background:gems>=200?'linear-gradient(135deg,'+T.au1+','+T.au2+')':"rgba(255,255,255,0.08)",border:"none",borderRadius:16,padding:"12px 20px",color:gems>=200?"#1A1000":T.t2,fontWeight:900,cursor:"pointer",fontSize:14,boxShadow:gems>=200?'0 5px 0 '+T.au3:"none",fontFamily:"'Nunito',sans-serif"}}>
                💎 200
              </button>
            </div>
          </Card>

          {/* ── Tarea E: la pausa declarada, SEPARADA del escudo a propósito —
              el escudo cubre el despiste, la pausa cubre la vida ── */}
          {/* «Me voy unos días» plegada tras un botón: menos contenido abierto
              en Inicio. Con una pausa ACTIVA la tarjeta se muestra SIEMPRE —
              el estado vigente no puede quedar escondido tras un desplegable. */}
          {(()=>{
            const pausaActiva=profile?.pausa_desde&&profile?.pausa_hasta&&profile.pausa_hasta>=toKey();
            const abierta=pausaOpen||pausaActiva;
            return(<>
              {!pausaActiva&&(
                <button data-consejo="pausa" onClick={()=>{sfx("tap");setPausaOpen(o=>!o);}} style={{width:"100%",boxSizing:"border-box",
                  display:"flex",alignItems:"center",gap:10,background:T.bgWood,border:`2px solid ${T.bW}`,
                  borderRadius:18,padding:"13px 16px",cursor:"pointer",boxShadow:"0 4px 0 rgba(0,0,0,0.4)",
                  marginTop:4,textAlign:"left"}}>
                  <span style={{fontSize:18}}>😴</span>
                  <span style={{flex:1,fontSize:14,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>
                    {lang==='en'?'Need a break?':'¿Necesitas un descanso?'}
                  </span>
                  <span style={{color:T.t3,fontSize:12,transform:abierta?'rotate(180deg)':'none',transition:'transform 0.2s'}}>▼</span>
                </button>
              )}
              {abierta&&<PausaCard profile={profile} lang={lang} onDeclarar={declararPausa} onCancelar={cancelarPausa}/>}
            </>);
          })()}
        </>}

        {/* ── WEIGHT ────────────────────────────────────────────────────────── */}
        {tab==="progreso"&&<SelectorProgreso vista={progVista} setVista={v=>{sfx("tap");setProgVista(v);}} lang={lang} T={T}/>}
        {tab==="progreso"&&progVista==="peso"&&(
          <>
            <SelectorMedidas vista={medidasVista} setVista={v=>{sfx("tap");setMedidasVista(v);}} lang={lang} T={T}/>
            {medidasVista==="cuerpo"
              ? <MedidasCorporales profile={profile} weights={weights} lang={lang} sfx={sfx} sbReq={sbReq} T={T} Card={Card}/>
              : (()=>{
          const todayW=pesajeEnVentana(weights);
          const isWE=puedePesarseHoy();

          // ── No es día de pesaje (ni miércoles ni fin de semana) ──────────
          if(!isWE) return(
            <>
              <Card style={{textAlign:"center",padding:"28px 24px"}}>
                <div style={{display:"flex",justifyContent:"center",marginBottom:16}}>
                  <Mascot expr="sleeping" size={150}/>
                </div>
                <div style={{fontSize:19,fontWeight:900,color:T.au1,marginBottom:10}}>{t("scaleResting")}</div>
                <div style={{fontSize:14,color:T.t2,lineHeight:1.75,fontFamily:"'DM Sans',sans-serif"}}>
                  {t("scaleRestingDesc")}<br/>
                  <span style={{color:T.au1,fontWeight:700}}>{t("scaleRestingBack",{d:proximoDiaMedicion(new Date(),lang)})}</span> {t("scaleRestingDesc2")}
                </div>
                <div style={{display:"flex",justifyContent:"center",gap:8,marginTop:18}}>
                  {WLABELS.map((d,i)=>(
                    <div key={d} style={{width:34,height:34,borderRadius:11,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:900,background:(i===2||i>=5)?`${T.g1}40`:"rgba(255,255,255,0.06)",color:(i===2||i>=5)?T.g2:T.t2,border:i===Math.max(0,new Date().getDay()-1)?`2.5px solid ${T.au1}`:"2px solid transparent",boxShadow:(i===2||i>=5)?`0 3px 0 ${T.g3}`:"none"}}>{d}</div>
                  ))}
                </div>
              </Card>
              {chartData.length>0&&<WeightChart chartData={chartData} setWeightMode={setWeightMode} goalWeight={profile?.goal_weight||null} shareName={profile?.name} lang={lang}/>}
              {profile?.sex==="F"&&chartData.length>0&&<div data-consejo="ciclo"><React.Suspense fallback={null}><CicloPeso profile={profile} weights={weights} lang={lang} sbReq={sbReq} T={T} Card={Card} sfx={sfx}/></React.Suspense></div>}
              {profile?.plan==='premium'&&<TarjetaMetabolismo seg={segPlan} lang={lang}/>}
            </>
          );

          // ── Modo INPUT (pantalla completa de registro) ───────────────────
          const showInput = weightMode==="input" || (!todayW && weightMode!=="chart");
          if(showInput) return(
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"12px 0 24px",minHeight:"60vh",justifyContent:"center"}}>
              {/* Mascota */}
              <div style={{marginBottom:16}}>
                <Mascot expr="happy" size={140}/>
              </div>
              {/* Título */}
              <div style={{fontSize:22,fontWeight:900,color:T.wh,marginBottom:4,textAlign:"center"}}>
                {todayW?t("editWeightTitle"):t("howMuchToday")}
              </div>
              <div style={{fontSize:13,color:T.t2,marginBottom:28,textAlign:"center",fontFamily:"'DM Sans',sans-serif"}}>
                {t("fastingHint")}
              </div>
              {/* Input grande centrado */}
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,width:"100%",maxWidth:280,overflow:"hidden"}}>
                <input
                  type="number" value={wInput}
                  onChange={e=>setWInput(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&saveW(!!todayW)}
                  placeholder={todayW?String(todayW.weight):"75.5"}
                  step="0.1" autoFocus
                  style={{flex:1,background:"rgba(255,255,255,0.09)",border:`3px solid ${T.g1}`,borderRadius:20,padding:"16px 12px",color:T.cr,fontSize:28,fontWeight:900,fontFamily:"'DM Sans',sans-serif",textAlign:"center",boxShadow:`0 0 0 4px ${T.g1}22`,minWidth:0,maxWidth:"100%"}}
                />
                <span style={{fontSize:20,fontWeight:800,color:T.t2}}>kg</span>
              </div>
              {todayW&&<div style={{fontSize:11,color:T.t2,marginBottom:20,fontFamily:"'DM Sans',sans-serif"}}>{t("editNote")}</div>}
              {/* Botón guardar */}
              <button
                onClick={()=>saveW(!!todayW)}
                disabled={!wInput||isNaN(parseFloat(wInput))}
                style={{width:"100%",maxWidth:280,padding:"18px 0",borderRadius:20,border:`3px solid ${T.g3}`,cursor:"pointer",fontSize:18,fontWeight:900,background:!wInput||isNaN(parseFloat(wInput))?"rgba(255,255,255,0.1)":`linear-gradient(135deg,${T.g1},${T.g2})`,color:!wInput||isNaN(parseFloat(wInput))?T.t2:T.t1,boxShadow:!wInput||isNaN(parseFloat(wInput))?"none":`0 6px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",marginBottom:14}}
              >
                {todayW?t("saveChanges"):t("saveWeight")}
              </button>
              {(todayW||chartData.length>0)&&(
                <button onClick={()=>setWeightMode("chart")} style={{background:"none",border:"none",color:T.t2,fontSize:13,fontWeight:700,cursor:"pointer",padding:"8px 20px",fontFamily:"'Nunito',sans-serif"}}>
                  {t("seeChart")}
                </button>
              )}
              {/* Volver a inicio */}
              <button onClick={()=>setTab("home")} style={{marginTop:6,background:"none",border:`1.5px solid rgba(255,255,255,0.12)`,borderRadius:14,color:T.t3,fontSize:13,fontWeight:700,cursor:"pointer",padding:"10px 28px",fontFamily:"'Nunito',sans-serif",letterSpacing:"0.01em"}}>
                {t("backToHome")}
              </button>
            </div>
          );

          // ── Modo CHART (vista de gráfica) ────────────────────────────────
          return(
            <>
              {/* Card resumen del pesaje de hoy */}
              {todayW&&(
                <div style={{background:`linear-gradient(135deg,${alpha(T.g3,0.4)},${alpha(T.g1,0.18)})`,border:`2px solid ${T.g1}`,borderRadius:22,padding:"16px 20px",marginBottom:14,boxShadow:`0 6px 0 ${T.g3}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <div>
                    <div style={{fontSize:11,color:T.g2,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:4}}>{t(new Date().getDay()===3?"midweekWeighLabel":"weekendWeighLabel")}</div>
                    <div style={{fontSize:38,fontWeight:900,color:T.wh,lineHeight:1}}>{todayW.weight} <span style={{fontSize:18,color:T.t2}}>kg</span></div>
                    <div style={{fontSize:11,color:T.t2,marginTop:4,fontFamily:"'DM Sans',sans-serif"}}>{todayW.date}</div>
                  </div>
                  {/* Botón editar (lápiz) */}
                  <button onClick={()=>{setWInput(String(todayW.weight));setWeightMode("input");}} style={{width:48,height:48,borderRadius:16,background:"rgba(255,255,255,0.1)",border:`2px solid rgba(255,255,255,0.18)`,cursor:"pointer",fontSize:22,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 3px 0 rgba(0,0,0,0.4)"}}>
                    ✏️
                  </button>
                </div>
              )}
              {/* Sin pesaje hoy */}
              {!todayW&&(
                <button onClick={()=>{setWInput("");setWeightMode("input");}} style={{width:"100%",padding:"17px 20px",borderRadius:20,border:`3px solid ${T.g3}`,cursor:"pointer",fontSize:17,fontWeight:900,background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,boxShadow:`0 6px 0 ${T.g3}`,animation:"glow 2.5s ease-in-out infinite",marginBottom:14,fontFamily:"'Nunito',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:12}}>
                  <span style={{fontSize:26}}>⚖️</span> {t("registerWeightBtn").replace("⚖️ ","")}
                </button>
              )}
              {/* Gráfica */}
              {chartData.length>0&&<WeightChart chartData={chartData} setWeightMode={setWeightMode} goalWeight={profile?.goal_weight||null} shareName={profile?.name} lang={lang}/>}
              {profile?.sex==="F"&&chartData.length>0&&<div data-consejo="ciclo"><React.Suspense fallback={null}><CicloPeso profile={profile} weights={weights} lang={lang} sbReq={sbReq} T={T} Card={Card} sfx={sfx}/></React.Suspense></div>}
              {profile?.plan==='premium'&&<TarjetaMetabolismo seg={segPlan} lang={lang}/>}
              {/* Empty state */}
              {chartData.length===0&&(
                <Card style={{textAlign:"center",padding:"28px"}}>
                  <div style={{display:"flex",justifyContent:"center",marginBottom:12}}><Mascot expr="idle" size={110}/></div>
                  <div style={{fontSize:16,fontWeight:900,color:T.t1,marginBottom:6}}>Tu gráfica aparecerá aquí</div>
                  <div style={{color:T.t2,fontSize:13,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>{t("firstWeighLine1")}<br/>{t("firstWeighLine2")}</div>
                </Card>
              )}
            </>
          );
        })()}
          </>
        )}

        {/* ── ACHIEVEMENTS ──────────────────────────────────────────────────── */}
        {/* ── RANKING ──────────────────────────────────────────────────────── */}
        {tab==="progreso"&&progVista==="ranking"&&(()=>{
          // Las tablas son las mismas en las dos pestañas; solo cambia de quién son las filas.
          const enGym      = rankAmbito==="gym";
          const gymListo   = rankGymRaw && rankGymRaw.id===profile?.id;
          const rGym       = gymListo ? rankGymRaw.r : null;
          const sinPeso    = enGym && !!rGym?.dueno;      // el dueño no ve el peso de sus socios
          const cargando   = enGym ? !gymListo : rankLoading;
          const filas      = enGym ? (rGym?.filas||[]) : ranking;
          const tabla      = sinPeso&&rankTab===1 ? 0 : rankTab;
          const recargar   = enGym ? loadRankingGym : loadRanking;
          const medal=["👑","🥈","🥉"];
          const medalColor=[T.moneda,"#C0C0C0","#CD7F32"];

          // ── Construir los 3 rankings ordenados ───────────────────────────
          const byStreak = [...filas].sort((a,b)=>(b.streak||0)-(a.streak||0));
          // ── Filtro de regularidad, SOLO en la tabla de peso ────────────────
          // Racha y Juego ya caducan solos (la racha se rompe, el juego se
          // reinicia cada lunes); el peso no caducaba de ninguna manera.
          // Si la carga NO sabe las fechas (RPC vieja, sin last_weight_date), no
          // se filtra: enseñar la tabla de siempre es mejor que enseñarla vacía.
          // Distinto de tener la fecha vacía: eso es no haberse pesado nunca, y
          // ese sí sale de la tabla.
          const limiteReg  = limiteRegularidad();
          const hayFechas  = filas.some(p=>p.fechaConocida);
          const esRegular  = (p)=>!!p.lastWeightDate && p.lastWeightDate>=limiteReg;
          const soyIrregular = hayFechas && !!profile?.id
            && filas.some(p=>p.id===profile.id) && !filas.some(p=>p.id===profile.id&&esRegular(p));
          const byWeight = (hayFechas?filas.filter(esRegular):filas)
            .slice().sort((a,b)=>(b.weightAbs||0)-(a.weightAbs||0));
          // 🎮 Juego sustituye a ⚡ XP en el ranking (la XP sigue viva para los niveles)
          const byJuego  = [...filas].sort((a,b)=>(b.juegoPts||0)-(a.juegoPts||0));

          const tables=[
            {key:"streak", icon:"🔥", title:t("rankStreak"), subtitle:t("rankStreakSub"),  list:byStreak,  statFn:p=>`${p.streak||0}🔥`,  statLabel:t("rankDays")},
            {key:"weight", icon:"⚖️", title:t("rankWeight"), subtitle:t("rankWeightSub"),   list:byWeight,  statFn:p=>p.weightDiff!==null?`${p.weightDiff>=0?"+":""}${p.weightDiff}kg`:"—", statLabel:"kg"},
            {key:"juego",  icon:"🎮", title:tx("Juego"), subtitle:tx("Puntos de juego · se reinicia cada lunes"), list:byJuego, statFn:p=>`${p.juegoPts||0} pts`, statLabel:"pts"},
          ];

          const curTable = tables[tabla];
          const list10   = curTable.list.slice(0,10);
          const myGlobalPos = curTable.list.findIndex(p=>p.id===profile?.id);
          const myInTop10   = myGlobalPos>=0 && myGlobalPos<10;
          const myEntry     = curTable.list[myGlobalPos];

          return(
            <div>
              {/* ── Cabecera ── */}
              <div style={{textAlign:"center",paddingTop:4,paddingBottom:14}}>
                <div style={{fontSize:28,marginBottom:2}}>👑</div>
                <div style={{fontSize:20,fontWeight:900,color:T.wh}}>{t("rankingTitle")}</div>
              </div>

              {/* ── Global | Mi gimnasio ── */}
              <AmbitoRanking ambito={rankAmbito} elegir={setRankAmbito} lang={lang} T={T}/>
              {enGym&&gymListo&&!rGym&&<SinRedGimnasio lang={lang} T={T} reintentar={recargar}/>}
              {enGym&&rGym&&!rGym.gimnasio&&<SinGimnasio id={profile.id} lang={lang} T={T} rpc={sbPinRpc} alUnirse={recargar}
                leer={(i)=>lsGet(`gbh:migym:${i}`,null)} guardar={(i,v)=>lsSet(`gbh:migym:${i}`,v)}/>}
              {(!enGym||!gymListo||rGym?.gimnasio)&&(<>
              {enGym&&rGym&&<div style={{textAlign:"center",fontSize:16,fontWeight:900,color:T.t1,marginBottom:12,overflowWrap:"anywhere"}}>{rGym.gimnasio}</div>}

              {/* ── Selector de tabla (3 tabs deslizables) ── */}
              <div style={{display:"flex",gap:0,marginBottom:16,background:"rgba(255,255,255,0.06)",borderRadius:18,padding:4,border:`1.5px solid ${T.bW}`}}>
                {tables.map((t,i)=>sinPeso&&t.key==="weight"?null:(
                  <button key={t.key} onClick={()=>setRankTab(i)} style={{
                    flex:1,padding:"10px 6px",borderRadius:14,border:"none",cursor:"pointer",
                    background:tabla===i?`linear-gradient(135deg,${T.g1},${T.g2})`:"transparent",
                    color:tabla===i?T.t1:T.t2,
                    fontWeight:tabla===i?900:700,
                    fontSize:13,fontFamily:"'Nunito',sans-serif",
                    boxShadow:tabla===i?`0 3px 0 ${T.g3}`:"none",
                    transition:"all 0.2s",
                  }}>
                    {t.icon} {t.title}
                  </button>
                ))}
              </div>

              {/* ── Subtítulo ── */}
              <div style={{fontSize:11,color:T.t2,textAlign:"center",fontFamily:"'DM Sans',sans-serif",marginBottom:14,letterSpacing:"0.05em",textTransform:"uppercase"}}>
                {curTable.subtitle}
              </div>

              {/* ── Fuera de la tabla de peso por no haberse pesado ──────────
                  Sin este aviso, desaparecer del ranking se lee como un fallo
                  de la app. Dice la regla, el plazo y el botón para volver. */}
              {curTable.key==="weight"&&!cargando&&filas.length>0&&(soyIrregular||byWeight.length===0)&&(
                <div style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:18,padding:"14px 16px",marginBottom:12,textAlign:"center"}}>
                  <div style={{fontSize:13,fontWeight:900,color:T.t1,marginBottom:4}}>
                    {byWeight.length===0?t("rankNadieTit"):t("rankFueraTit")}
                  </div>
                  <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45}}>
                    {byWeight.length===0&&!soyIrregular
                      ? t("rankNadieDesc",{d:DIAS_REGULARIDAD})
                      : t("rankFueraDesc",{d:DIAS_REGULARIDAD})}
                  </div>
                  {soyIrregular&&(
                    <button onClick={()=>irA("peso")} style={{marginTop:10,background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:"none",borderRadius:14,padding:"9px 20px",color:T.t1,fontWeight:900,fontSize:12,cursor:"pointer",fontFamily:"'Nunito',sans-serif",boxShadow:`0 3px 0 ${T.g3}`}}>
                      {t("rankFueraCta")}
                    </button>
                  )}
                </div>
              )}

              {/* ── Lista ── */}
              {cargando?(
                <div style={{textAlign:"center",padding:"40px 0",color:T.t2,fontSize:14}}>
                  <div style={{fontSize:32,marginBottom:12,animation:"spin 1s linear infinite",display:"inline-block"}}>🔄</div>
                  <div style={{fontFamily:"'DM Sans',sans-serif"}}>{t("rankLoading")}</div>
                </div>
              ):filas.length===0?(
                <div style={{textAlign:"center",padding:"32px 24px",background:T.bgWood,borderRadius:22,border:`2px solid ${T.bW}`}}>
                  <div style={{display:"flex",justifyContent:"center",marginBottom:12}}><AvatarDisplay expr="idle" size={90}/></div>
                  <div style={{fontSize:15,fontWeight:900,color:T.t1,marginBottom:6}}>{t("rankEmpty")}</div>
                  <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{t("rankEmptyDesc")}</div>
                </div>
              ):(
                <div style={{display:"flex",flexDirection:"column",gap:7}}>
                  {list10.map((p,i)=>{
                    const isMe = p.id===profile?.id;
                    const lv2  = getLevel(p.xp||0);
                    return(
                      <div key={p.id} className="stagger-in" style={{
                        animationDelay: escalon(i),
                        background: isMe
                          ? `linear-gradient(135deg,${alpha(T.au1,0.22)},${alpha(T.g1,0.1)})`
                          : i===0 ? `linear-gradient(135deg,${alpha(T.au1,0.1)},rgba(255,160,0,0.05))`
                          : T.bgWood,
                        border:`2px solid ${isMe?T.au1:i===0?"${alpha(T.au1,0.35)}":T.bW}`,
                        borderRadius:18,padding:"11px 14px",
                        display:"flex",alignItems:"center",gap:10,
                        boxShadow:isMe?`0 4px 0 ${T.au3}`:i===0?"0 4px 0 rgba(180,130,0,0.4)":"0 3px 0 rgba(0,0,0,0.35)",
                      }}>
                        {/* Posición / medalla */}
                        <div style={{width:34,textAlign:"center",flexShrink:0}}>
                          {i<3?(
                            <span style={{fontSize:24}}>{medal[i]}</span>
                          ):(
                            <span style={{fontSize:15,fontWeight:900,color:T.t2}}>{i+1}</span>
                          )}
                        </div>
                        {/* Avatar: la oveja personalizada del paciente, en las TRES tablas.
                            Para mi propia fila mando el estado local (boColor/boEquipados),
                            que va por delante de lo que trajo la última carga del ranking. */}
                        <AvatarRankBo
                          color={isMe ? (boColor||p.bo_color) : p.bo_color}
                          equipados={isMe ? boEquipados : p.bo_equipados}
                          nivel={lv2.l} isMe={isMe}/>
                        {/* Nombre */}
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:14,fontWeight:900,color:isMe?T.au1:T.wh,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                            {p.name?.split(" ")[0]||"—"}{isMe?" 👈":""}
                          </div>
                          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{translateLvName(lv2.n,lang)} · Lv {lv2.l}</div>
                        </div>
                        {/* Stat principal */}
                        <div style={{textAlign:"right",flexShrink:0}}>
                          <div style={{fontSize:16,fontWeight:900,color:tabla===0?"#FF8040":tabla===2?T.au1:T.t1}}>{curTable.statFn(p)}</div>
                          <div style={{fontSize:9,color:T.t2,textTransform:"uppercase",letterSpacing:"0.06em"}}>{curTable.statLabel}</div>
                        </div>
                      </div>
                    );
                  })}

                  {/* ── Posición del usuario si está fuera del top 10 ── */}
                  {!myInTop10&&myGlobalPos>=0&&myEntry&&(
                    <>
                      {/* Separador con puntos */}
                      <div style={{textAlign:"center",padding:"6px 0",color:T.t2,fontSize:18,letterSpacing:6}}>···</div>
                      {/* Fila del usuario */}
                      <div style={{
                        background:`linear-gradient(135deg,${alpha(T.au1,0.22)},${alpha(T.g1,0.1)})`,
                        border:`2px solid ${T.au1}`,borderRadius:18,padding:"11px 14px",
                        display:"flex",alignItems:"center",gap:10,
                        boxShadow:`0 4px 0 ${T.au3}`,
                      }}>
                        <div style={{width:34,textAlign:"center",flexShrink:0}}>
                          <span style={{fontSize:15,fontWeight:900,color:T.au1}}>#{myGlobalPos+1}</span>
                        </div>
                        <AvatarRankBo color={boColor||myEntry.bo_color}
                          equipados={boEquipados} nivel={getLevel(myEntry.xp||0).l} isMe/>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:14,fontWeight:900,color:T.au1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                            {myEntry.name?.split(" ")[0]||"—"} 👈
                          </div>
                          <div style={{fontSize:10,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{translateLvName(getLevel(myEntry.xp||0).n,lang)} · Lv {getLevel(myEntry.xp||0).l}</div>
                        </div>
                        <div style={{textAlign:"right",flexShrink:0}}>
                          <div style={{fontSize:16,fontWeight:900,color:tabla===0?"#FF8040":tabla===1?T.xp:T.t1}}>{curTable.statFn(myEntry)}</div>
                          <div style={{fontSize:9,color:T.t2,textTransform:"uppercase",letterSpacing:"0.06em"}}>{curTable.statLabel}</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {enGym&&rGym&&filas.length<2&&<PocosEnGimnasio lang={lang} T={T} dueno={!!rGym.dueno}/>}

              {/* Refresh */}
              {curTable.key!=="deporte"&&(
              <div style={{textAlign:"center",marginTop:16,marginBottom:4}}>
                <button onClick={recargar} style={{background:"rgba(255,255,255,0.07)",border:`1.5px solid ${T.bW}`,borderRadius:14,padding:"10px 24px",color:T.t2,fontWeight:800,fontSize:12,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
                  {t("rankUpdateBtn")}
                </button>
              </div>
              )}
              </>)}
            </div>
          );
        })()}

        {tab==="receta"&&(()=>{
          const r = dailyRecipe;
          const tipoColor = {
            Carne:"#E57373",Pescado:T.platos,Vegetariana:"#81C784",
            Vegana:"#A5D6A7",Postre:"#F06292",Ensalada:"#AED581","Sopa/Crema":"#FFB74D",
            Meat:"#E57373",Fish:T.platos,Vegetarian:"#81C784",
            Vegan:"#A5D6A7",Dessert:"#F06292",Salad:"#AED581","Soup/Cream":"#FFB74D"
          };
          const tipoIcon = {
            Carne:"🥩",Pescado:"🐟",Vegetariana:"🥦",
            Vegana:"🌱",Postre:"🍰",Ensalada:"🥗","Sopa/Crema":"🍲",
            Meat:"🥩",Fish:"🐟",Vegetarian:"🥦",
            Vegan:"🌱",Dessert:"🍰",Salad:"🥗","Soup/Cream":"🍲"
          };
          const tc = r ? (tipoColor[r.tipo]||T.g1) : T.g1;
          const ti = r ? emojiPlato(r.nombre, r.tipo) : "🍽️";
          const ingList = r?.ingredientes?.split(/[,;](?![^(]*\))/).map(s=>s.trim()).filter(Boolean) || [];
          const alreadySaved = r && savedRecipes.some(s => s.recipe_id === r.id_receta);
          const tieneAccesoCompleto = profile?.plan==='premium' || profile?.plan==='standard';

          return(
            <div style={{padding:"0 16px 24px"}}>

              {/* ══════════════ MENÚ: 3 botones (estilo plan) ══════════════ */}
              {recipeView==="menu"&&(
                <div style={{display:"flex",flexDirection:"column",gap:12,paddingTop:8}}>
                  {/* Receta del día */}
                  <button onClick={()=>setRecipeView("daily")} style={{background:alpha(T.g1,0.12),border:`2px solid ${alpha(T.g1,0.3)}`,borderRadius:20,padding:'20px',textAlign:'left',cursor:'pointer',display:'flex',alignItems:'center',gap:16,boxShadow:'0 4px 0 rgba(0,0,0,0.3)'}}>
                    <div style={{fontSize:40,flexShrink:0}}>🍰</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>{t("recipeTabDaily")}</div>
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{lang==='en'?"Today's pick with full recipe":'La receta de hoy con ingredientes y preparación'}</div>
                    </div>
                    <div style={{color:T.g1,fontSize:20,flexShrink:0}}>›</div>
                  </button>
                  {/* Mi recetario */}
                  <button onClick={()=>setRecipeView("book")} style={{background:'rgba(100,181,246,0.12)',border:'2px solid rgba(100,181,246,0.3)',borderRadius:20,padding:'20px',textAlign:'left',cursor:'pointer',display:'flex',alignItems:'center',gap:16,boxShadow:'0 4px 0 rgba(0,0,0,0.3)'}}>
                    <div style={{fontSize:40,flexShrink:0}}>📖</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>{t("recipeTabBook")}{savedRecipes.length>0?` (${savedRecipes.length})`:""}</div>
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{lang==='en'?'The recipes you saved':'Las recetas que has guardado'}</div>
                    </div>
                    <div style={{color:T.platos,fontSize:20,flexShrink:0}}>›</div>
                  </button>
                  {/* 📸 Platos de fotos: aparte de «Mi recetario» (las guardadas, que usa el plan). 28-nov. */}
                  {(platosFoto.length>0||fotoInicio)&&(
                  <button onClick={()=>{sfx("tap");setRecipeView("fotos");}} style={{background:'rgba(45,155,90,0.10)',border:'2px solid rgba(45,155,90,0.35)',borderRadius:20,padding:'20px',textAlign:'left',cursor:'pointer',display:'flex',alignItems:'center',gap:16,boxShadow:'0 4px 0 rgba(0,0,0,0.3)'}}>
                    <div style={{fontSize:40,flexShrink:0}}>📸</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>{lang==='en'?'My photo dishes':'Mis platos de fotos'}{platosFoto.length>0?` (${platosFoto.length})`:""}</div>
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{lang==='en'?'What you saved from a photo. They are not your saved recipes.':'Lo que has guardado desde una foto. No son tus recetas guardadas.'}</div>
                    </div>
                    <div style={{color:T.g1,fontSize:20,flexShrink:0}}>›</div>
                  </button>
                  )}
                  {/* Recetario completo (bloqueado para free). En iOS se ocultó a quien no lo tenía del 7 al
                      11-nov-2026; desde la compra de Apple del Estándar se enseña también allí. */}
                  {(
                  <button onClick={()=>setRecipeView("completo")} style={{background:alpha(T.au1,0.10),border:`2px solid ${alpha(T.au1,0.3)}`,borderRadius:20,padding:'20px',textAlign:'left',cursor:'pointer',display:'flex',alignItems:'center',gap:16,boxShadow:'0 4px 0 rgba(0,0,0,0.3)',opacity:tieneAccesoCompleto?1:0.9}}>
                    <div style={{fontSize:40,flexShrink:0}}>{tieneAccesoCompleto?"📚":"🔒"}</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>{lang==='en'?'Full recipe book':'Recetario completo'}</div>
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{tieneAccesoCompleto?(lang==='en'?'All recipes by category: filter by calories and sort by macros':'Todas las recetas por categoría: filtra por calorías y ordena por macros'):(lang==='en'?'For subscribers (Standard or Premium)':'Para suscriptores (Estándar o Premium)')}</div>
                    </div>
                    <div style={{color:T.au1,fontSize:20,flexShrink:0}}>{tieneAccesoCompleto?"›":"🔒"}</div>
                  </button>
                  )}
                </div>
              )}

              {/* ── Barra de volver (sub-vistas) ── */}
              {recipeView!=="menu"&&(
                <button onClick={volverEnRecetas}
                  style={{background:"none",border:"none",cursor:"pointer",color:T.t2,fontSize:14,fontWeight:800,fontFamily:"'Nunito',sans-serif",padding:"4px 0 12px",display:"flex",alignItems:"center",gap:4}}>
                  ‹ {recipeView==="completo"&&completoCat ? (lang==='en'?'Categories':'Categorías') : (lang==='en'?'Recipes':'Recetas')}
                </button>
              )}

              {/* ══════════════ VISTA: RECETA DEL DÍA ══════════════ */}
              {recipeView==="daily"&&(<>
                {/* Header */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,paddingTop:4}}>
                  <div>
                    <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:2}}>{t("recipeOfDay")}</div>
                    <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
                      {new Date().toLocaleDateString(lang==="en"?"en-GB":"es-ES",{weekday:"long",day:"numeric",month:"long"})}
                    </div>
                  </div>
                  {(()=>{
                    const refreshesLeft = 3 - recipeRefreshes;
                    const blocked = recipeRefreshes >= 3;
                    const enTrialR = profile?.plan==='standard' && profile?.trial_ends_at && Date.parse(profile.trial_ends_at)>Date.now();
                    const noGems  = !enTrialR && gems < 10;
                    const dis = blocked || noGems || recipeLoading;
                    return(
                      <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                        <button onClick={refreshRecipe} disabled={dis} style={{
                          background:dis?"rgba(255,255,255,0.05)":alpha(T.au1,0.12),
                          border:`1.5px solid ${dis?"rgba(255,255,255,0.1)":T.au2}`,
                          borderRadius:12,padding:"8px 14px",
                          color:dis?T.t3:T.au1,fontSize:12,fontWeight:700,
                          cursor:dis?"not-allowed":"pointer",
                          fontFamily:"'DM Sans',sans-serif",transition:"all 0.2s"}}>
                          {blocked?t("recipeLocked"):noGems?t("recipeNoGems"):t("recipeChange")}
                        </button>
                        <div style={{fontSize:10,color:T.t3,fontFamily:"'DM Sans',sans-serif",textAlign:"right"}}>
                          {blocked ? t("availableTomorrow") : t("changesLeft",{n:refreshesLeft,s:refreshesLeft!==1?"s":""})}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {recipeLoading&&(
                  <div style={{textAlign:"center",padding:40,color:T.t2,fontSize:14}}>{t("loadingRecipe")}</div>
                )}

                {!recipeLoading&&r&&(<>
                  {/* Nombre y tipo */}
                  <Card style={{marginBottom:12,padding:"20px 18px"}}>
                    <div style={{display:"flex",alignItems:"flex-start",gap:14,marginBottom:16}}>
                      <div style={{fontSize:52,lineHeight:1,flexShrink:0}}>{ti}</div>
                      <div style={{flex:1}}>
                        <div style={{display:"inline-block",background:`${tc}22`,border:`1.5px solid ${tc}55`,
                          borderRadius:20,padding:"3px 12px",fontSize:10,fontWeight:900,
                          color:tc,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>
                          {tipoEn(r.tipo)}
                        </div>
                        <div style={{fontSize:20,fontWeight:900,color:T.wh,lineHeight:1.25}}>{nomEn(r.nombre)}</div>
                      </div>
                    </div>
                    {/* Macros */}
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,marginBottom:16}}>
                      {[
                        {l:t("calories"),v:`${r.calorias}`,u:"kcal",c:T.au1},
                        {l:t("protein"),v:`${r.proteinas_g}`,u:"g",c:T.platos},
                        {l:t("carbs"),v:`${r.hidratos_g}`,u:"g",c:T.g1},
                        {l:t("fat"),v:`${r.grasas_g}`,u:"g",c:"#FFB74D"},
                      ].map(({l,v,u,c})=>(
                        <div key={l} style={{background:"rgba(255,255,255,0.05)",borderRadius:12,
                          padding:"10px 6px",textAlign:"center",border:`1px solid rgba(255,255,255,0.08)`}}>
                          <div style={{fontSize:16,fontWeight:900,color:c}}>{v}</div>
                          <div style={{fontSize:9,color:c,fontWeight:700,opacity:0.8}}>{u}</div>
                          <div style={{fontSize:9,color:T.t3,marginTop:2,fontFamily:"'DM Sans',sans-serif"}}>{l}</div>
                        </div>
                      ))}
                    </div>
                    {/* 💶 Coste estimado (misma base de precios que lista y PDF) */}
                    {(()=>{
                      const _c=costeRecetaJS(r.ingredientes||'');
                      const _rr=Math.max(1,parseInt(r.raciones)||1);
                      const _e=_c.total>0?_c.total/_rr:0;
                      return _e>0?(
                        <div style={{textAlign:'center',marginTop:-6,marginBottom:14,fontSize:12.5,fontWeight:900,
                          color:T.g1,fontFamily:"'Nunito',sans-serif"}}>
                          💶 {lang==='en'?'Estimated cost':'Coste estimado'}: ~{eurES(_e)} €{_rr>1?(lang==='en'?'/serv':'/ración'):''}
                        </div>):null;
                    })()}
                    {/* Botón guardar en recetario */}
                    <button
                      onClick={alreadySaved ? undefined : saveRecipeToBook}
                      disabled={alreadySaved || gems < 20}
                      style={{
                        width:"100%",padding:"12px",borderRadius:14,
                        background:alreadySaved
                          ?alpha(T.g1,0.1)
                          :gems<20
                            ?"rgba(255,255,255,0.05)"
                            :`linear-gradient(135deg,${alpha(T.g1,0.15)},${alpha(T.g1,0.08)})`,
                        border:`1.5px solid ${alreadySaved?T.g1:gems<20?"rgba(255,255,255,0.1)":"${alpha(T.g1,0.35)}"}`,
                        color:alreadySaved?T.g2:gems<20?T.t3:T.g1,
                        fontSize:13,fontWeight:800,
                        cursor:alreadySaved||gems<20?"default":"pointer",
                        fontFamily:"'Nunito',sans-serif",
                        transition:"all 0.2s",
                      }}>
                      {alreadySaved ? t("recipeAlreadySaved") : gems<20 ? `💎 ${lang==="en"?"Need 20 gems":"Necesitas 20 💎"}` : t("saveRecipe")}
                    </button>
                  </Card>

                  {/* Ingredientes */}
                  <Card style={{marginBottom:12,padding:"18px 18px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginBottom:12}}>
                      <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em"}}>{t("ingredients")}</div>
                      {r.raciones>1&&(<div style={{fontSize:11,color:tc,fontWeight:800,background:tc+"22",borderRadius:20,padding:"3px 11px",whiteSpace:"nowrap"}}>🍽️ {lang==="en"?`Makes ${r.raciones} servings`:`Rinde ${r.raciones} raciones`}</div>)}
                    </div>
                    <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:-4,marginBottom:10,display:"flex",alignItems:"center",gap:5,lineHeight:1.35}}>
                      <span style={{fontSize:12,lineHeight:1,flexShrink:0}}>⚖️</span><span>{racionEtiqueta(t,{raciones:r.raciones,base:true})}</span>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:7}}>
                      {ingList.map((ing,i)=>(
                        <div key={i} className="stagger-in" style={{animationDelay:escalon(i),display:"flex",alignItems:"flex-start",gap:10}}>
                          <div style={{width:6,height:6,borderRadius:"50%",background:tc,flexShrink:0,marginTop:6}}/>
                          <div style={{fontSize:13,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.4}}>{ingEn(ing)}</div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* Preparación */}
                  <Card style={{padding:"18px 18px"}}>
                    <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:12}}>{t("preparation")}</div>
                    <div style={{fontSize:13,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.7,whiteSpace:"pre-wrap"}}>{insEn(r.nombre, r.instrucciones)}</div>
                  </Card>
                  <BotonCompartirReceta rec={r} lang={lang} sfx={sfx}/>
                </>)}

                {!recipeLoading&&!r&&(
                  <div style={{textAlign:"center",padding:40}}>
                    <div style={{fontSize:48,marginBottom:12}}>🍽️</div>
                    <div style={{fontSize:15,color:T.t2,fontFamily:"'DM Sans',sans-serif",whiteSpace:"pre-line"}}>{t("recipeLoadError")}</div>
                    <button onClick={fetchDailyRecipe} style={{marginTop:16,padding:"12px 24px",background:T.g1,border:"none",borderRadius:14,color:T.t1,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>{t("retry")}</button>
                  </div>
                )}
              </>)}

              {/* ══════════════ VISTA: MI RECETARIO ══════════════ */}
              {recipeView==="fotos"&&(
                <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:4}}>
                  <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,padding:'0 2px'}}>
                    {lang==='en'
                      ? 'Dishes you saved from a photo. They stay here, apart from your saved recipes, so they do not get into your plan. Tap ⭐ if you want it as a recipe: when your nutritionist approves it, it will appear in My recipe book.'
                      : 'Los platos que has guardado desde una foto. Se quedan aquí, aparte de tus recetas guardadas, y no entran en tu plan. Toca ⭐ si la quieres como receta: cuando tu nutricionista la apruebe, aparecerá en Mi recetario.'}
                  </div>
                  {platosFoto.length===0&&(
                    <div style={{textAlign:"center",padding:"30px 16px",fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>
                      <div style={{fontSize:48,marginBottom:10}}>📸</div>
                      {lang==='en'?'Nothing yet. Snap your plate from Home and save it.':'Aún no hay ninguno. Hazle una foto a tu plato desde Inicio y guárdalo.'}
                    </div>)}
                  {platosFoto.map(mp=>{ const s2=sumaItems(mp.items); return (
                    <div key={mp.id} style={{background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:16,padding:'12px 14px',display:'flex',flexDirection:'column',gap:6}}>
                      <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:8}}>
                        <div style={{fontWeight:900,fontSize:14.5,color:T.t1,fontFamily:"'Nunito',sans-serif",minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{mp.plato}</div>
                        <div style={{fontWeight:900,fontSize:14,color:T.g2,fontFamily:"'Nunito',sans-serif",whiteSpace:'nowrap'}}>≈ {Math.round(s2.kcal)} kcal</div>
                      </div>
                      <div style={{fontSize:11.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>P {Math.round(s2.p)} g · {lang==='en'?'C':'H'} {Math.round(s2.h)} g · {lang==='en'?'F':'G'} {Math.round(s2.g)} g{mp.veces>1?(lang==='en'?` · ${mp.veces} times`:` · ${mp.veces} veces`):''}</div>
                      <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45}}>{mp.items.map(x=>x.n).join(' · ')}</div>
                      <div style={{display:'flex',gap:6,marginTop:2}}>
                        {mp.en_recetario
                          ? <div style={{flex:1,fontSize:12,fontWeight:800,color:T.g2,fontFamily:"'Nunito',sans-serif",padding:'8px 4px'}}>{lang==='en'?'✓ Already a recipe in the book':'✓ Ya es una receta del recetario'}</div>
                          : <button onClick={()=>marcarPlatoFoto(mp, mp.pedida?'no_pedir':'pedir')} style={{flex:1,fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12.5,padding:'9px 8px',borderRadius:11,cursor:'pointer',
                              border:`2px solid ${mp.pedida?T.au1:'rgba(255,255,255,0.14)'}`,background:mp.pedida?alpha(T.au1,0.14):'transparent',color:mp.pedida?T.au1:T.t2}}>
                              {mp.pedida?(lang==='en'?'⭐ Requested as a recipe':'⭐ Pedida como receta'):(lang==='en'?'⭐ I want it as a recipe':'⭐ La quiero como receta')}
                            </button>}
                        <button onClick={()=>marcarPlatoFoto(mp,'quitar')} style={{flex:'0 0 auto',fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12.5,padding:'9px 12px',borderRadius:11,cursor:'pointer',border:'2px solid rgba(255,255,255,0.14)',background:'transparent',color:T.t3}}>{lang==='en'?'Remove':'Quitar'}</button>
                      </div>
                    </div>); })}
                </div>
              )}
              {recipeView==="book"&&(<>
                {savedRecipes.length===0?(
                  <div style={{textAlign:"center",padding:"40px 20px"}}>
                    <div style={{fontSize:64,marginBottom:16}}>📖</div>
                    <div style={{fontSize:16,fontWeight:900,color:T.wh,marginBottom:8}}>{t("recipeBookEmpty")}</div>
                    <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{t("recipeBookEmptyDesc")}</div>
                    <button onClick={()=>setRecipeView("daily")} style={{
                      marginTop:20,padding:"12px 24px",
                      background:`linear-gradient(135deg,${T.g1},${T.g2})`,
                      border:`2px solid ${T.g3}`,borderRadius:14,
                      color:T.t1,fontWeight:900,fontSize:14,cursor:"pointer",
                      fontFamily:"'Nunito',sans-serif",boxShadow:`0 4px 0 ${T.g3}`,
                    }}>
                      {lang==="en"?"← Go to today's recipe":"← Ver receta de hoy"}
                    </button>
                  </div>
                ):(
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    {savedRecipes.map((rec,idx)=>(
                      <SavedRecipeCard
                        key={rec.recipe_id||idx}
                        rec={rec}
                        t={t}
                        T={T}
                        removeFromBook={removeFromBook}
                      />
                    ))}
                  </div>
                )}
              </>)}

              {/* ══════════════ VISTA: RECETARIO COMPLETO ══════════════ */}
              {recipeView==="completo"&&(<>
                {!tieneAccesoCompleto ? (
                  /* ── Bloqueo free: invitación a suscribirse ── */
                  <div style={{padding:'24px 8px 8px',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',gap:16}}>
                    <div style={{fontSize:52}}>🔒</div>
                    <div style={{fontSize:18,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{lang==='en'?'Full recipe book':'Recetario completo'}</div>
                    <div style={{fontSize:14,color:T.t2,lineHeight:1.7,maxWidth:300,fontFamily:"'DM Sans',sans-serif"}}>
                      {lang==='en'?'Over 8,500 recipes by category, to filter by calories and sort by macros, are available to Standard and Premium subscribers.':'Más de 8.500 recetas por categoría, para filtrar por calorías y ordenar por macros, están disponibles para suscriptores Estándar y Premium.'}
                    </div>
                    {!ES_NATIVO&&<>
                    <button onClick={()=>{sfx&&sfx("tap");abrirCheckoutStripe(profile);}}
                      style={{marginTop:4,width:'100%',maxWidth:300,background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:'none',color:T.t1,fontWeight:900,fontSize:15,borderRadius:18,padding:'16px 20px',cursor:'pointer',boxShadow:`0 4px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
                      <span style={{fontSize:20}}>⭐</span>{lang==='en'?`Subscribe · ${precioEstandar(profile).en}/month`:`Suscribirme · ${precioEstandar(profile).es}/mes`}
                    </button>
              <EnlaceAnual perfil={profile} lang={lang}/>
                    <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>
                      {lang==='en'?'Instant access · cancel anytime':'Acceso al momento · cancela cuando quieras'}
                    </div>
                    </>}
                    {ES_ANDROID_NATIVO&&(<div style={{fontSize:12.5,color:T.t2,lineHeight:1.6,maxWidth:300,fontFamily:"'DM Sans',sans-serif"}}>{txtWebAndroid(lang,"estandar")}</div>)}
                    {ES_IOS_NATIVO&&(
                    <button onClick={()=>{sfx&&sfx("tap");abrirCompraApple();}}
                      style={{marginTop:4,width:'100%',maxWidth:300,background:`linear-gradient(135deg,${T.g1},${T.g2})`,border:'none',color:T.t1,fontWeight:900,fontSize:15,borderRadius:18,padding:'16px 20px',cursor:'pointer',boxShadow:`0 4px 0 ${T.g3}`,fontFamily:"'Nunito',sans-serif",display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
                      <span style={{fontSize:20}}>⭐</span>{lang==='en'?'See the Standard plan':'Ver el plan Estándar'}
                    </button>)}
                    {!ES_NATIVO&&(
                    <a href={`https://wa.me/${GBH_WHATSAPP}?text=${encodeURIComponent(lang==='en'?`Hi! I'm ${profile?.name||''} and I have a question about the GBH subscription 📚`:`¡Hola! Soy ${profile?.name||''} y tengo una duda sobre la suscripción de GBH 📚`)}`}
                      target="_blank" rel="noopener noreferrer" onClick={()=>sfx&&sfx("tap")}
                      style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",textDecoration:'underline'}}>
                      {lang==='en'?'Questions? Message me 💬':'¿Dudas? Escríbeme 💬'}
                    </a>
                    )}
                  </div>
                ) : (<>
                  {/* ── Buscador por ingrediente: siempre visible arriba ── */}
                  <div style={{display:"flex",alignItems:"center",gap:8,background:"rgba(255,255,255,0.06)",
                    border:`1.5px solid ${T.bW}`,borderRadius:18,padding:"4px 6px 4px 14px",marginBottom:14,
                    boxShadow:"0 3px 0 rgba(0,0,0,0.25)"}}>
                    <span style={{fontSize:16,opacity:0.85}}>🔍</span>
                    <input type="text" value={busqTexto} onChange={e=>buscarIngrediente(e.target.value)}
                      placeholder={lang==='en'?'Type an ingredient… e.g. chicken':'Escribe un ingrediente… p. ej. pollo'}
                      style={{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",
                        color:T.t1,fontSize:14,fontFamily:"'DM Sans',sans-serif",padding:"11px 0"}}/>
                    {busqTexto!==""&&(
                      <button onClick={()=>{sfx&&sfx("tap");buscarIngrediente("");}}
                        style={{background:"rgba(255,255,255,0.10)",border:"none",borderRadius:14,
                          width:34,height:34,color:T.t2,fontSize:15,cursor:"pointer",fontWeight:900,flexShrink:0}}>✕</button>
                    )}
                  </div>

                  {(busqLoading||busqResults!==null) ? (
                    /* ── Resultados de la búsqueda por ingrediente ── */
                    busqLoading ? (
                      <div style={{textAlign:"center",padding:40}}>
                        <div style={{fontSize:32,marginBottom:10}}>⏳</div>
                        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{lang==='en'?'Searching the recipe book…':'Buscando en el recetario…'}</div>
                      </div>
                    ) : busqResults.length===0 ? (
                      <div style={{textAlign:"center",padding:40}}>
                        <div style={{fontSize:40,marginBottom:10}}>🥕</div>
                        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
                          {lang==='en'?`No recipes with "${busqTexto.trim()}"`:`No hay recetas con "${busqTexto.trim()}"`}
                        </div>
                      </div>
                    ) : (<>
                      <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:12}}>
                        🔍 <b style={{color:T.wh}}>{busqResults.length}</b> {lang==='en'?`recipes with "${busqTexto.trim()}" · filter and sort below`:`recetas con "${busqTexto.trim()}" · filtra y ordena aquí abajo`}
                      </div>
                      {/* Anexo 6 de MAESTRO-2026-1685: el mismo cribado que las categorías, con el paso «¿Para qué comida?».
                          Sin key por texto: los filtros se mantienen mientras se afina la búsqueda. */}
                      <CribadoRecetas recetas={busqResults} cat={{id:"busqueda",color:T.au1}} lang={lang} T={T} conToma
                        titulo={lang==='en'?'Refine your search':'Afina la búsqueda'}
                        renderCard={(rec, destacado)=>(<SavedRecipeCard key={rec.id_receta} rec={rec} t={t} T={T} lang={lang} gems={gems}
                          isSaved={_estaGuardada(rec)} isDiscarded={_estaDescartada(rec)} destacado={destacado}
                          onSave={saveRecipeFromCatalog} onDiscard={discardRecipeFromCatalog}/>)}/>
                    </>)
                  ) : !completoCat ? (
                  /* ── Pantalla 1: categorías (nada cargado todavía) ── */
                  <>
                    <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:4}}>{lang==='en'?'Choose a category':'Elige una categoría'}</div>
                    <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginBottom:14}}>{recCounts?(<>📖 <b style={{color:T.wh}}>{recCounts.total}</b> {lang==='en'?'recipes in total · load when you open a category':'recetas en total · se cargan al abrir cada categoría'}</>):(lang==='en'?'Recipes load when you open a category':'Las recetas se cargan al abrir cada categoría')}</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                      {CATS_COMPLETO.map(cat=>(
                        <button key={cat.id} onClick={()=>abrirCategoriaCompleta(cat)} style={{
                          background:`${cat.color}1a`,border:`1.5px solid ${cat.color}55`,borderRadius:16,
                          padding:"18px 10px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:8,
                          boxShadow:`0 3px 0 ${cat.color}33`,fontFamily:"'Nunito',sans-serif"}}>
                          <div style={{fontSize:34}}>{cat.icon}</div>
                          <div style={{fontSize:13,fontWeight:900,color:T.wh,textAlign:"center",lineHeight:1.2}}>{lang==='en'?cat.en:cat.es}</div>
                          {recCounts&&<div style={{fontSize:10.5,fontWeight:700,color:cat.color,fontFamily:"'DM Sans',sans-serif"}}>{recCounts.byId[cat.id]??0} {lang==='en'?'recipes':'recetas'}</div>}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  /* ── Pantalla 2: recetas de la categoría, con el cribado 🎯 (CribadoRecetas) ── */
                  <>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                      <div style={{fontSize:30}}>{completoCat.icon}</div>
                      <div>
                        <div style={{fontSize:17,fontWeight:900,color:T.wh,fontFamily:"'Nunito',sans-serif"}}>{lang==='en'?completoCat.en:completoCat.es}</div>
                        {!completoLoading&&<div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>{completoRecipes.length} {lang==='en'?'recipes · filter and sort below':'recetas · filtra y ordena aquí abajo'}</div>}
                      </div>
                    </div>
                    {completoLoading ? (
                      <div style={{textAlign:"center",padding:40}}>
                        <div style={{fontSize:32,marginBottom:10}}>⏳</div>
                        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{lang==='en'?'Loading recipes…':'Cargando recetas…'}</div>
                      </div>
                    ) : completoRecipes.length===0 ? (
                      <div style={{textAlign:"center",padding:40}}>
                        <div style={{fontSize:40,marginBottom:10}}>🍽️</div>
                        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{lang==='en'?'No recipes in this category':'No hay recetas en esta categoría'}</div>
                      </div>
                    ) : (
                      <CribadoRecetas key={completoCat.id} recetas={completoRecipes} cat={completoCat} lang={lang} T={T}
                        renderCard={(rec, destacado)=>(<SavedRecipeCard key={rec.id_receta} rec={rec} t={t} T={T} lang={lang} gems={gems}
                          isSaved={_estaGuardada(rec)} isDiscarded={_estaDescartada(rec)} destacado={destacado}
                          onSave={saveRecipeFromCatalog} onDiscard={discardRecipeFromCatalog}/>)}/>
                    )}
                  </>
                )}
                </>)}
              </>)}

            </div>
          );
        })()}


        {tab==="progreso"&&progVista==="objetivo"&&<div data-tuto="objetivo"><CalcTab weights={weights} profile={profile} setProfile={setProfile} lang={lang}/></div>}
        {avisoNuevoPlan&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoNuevoPlan(null)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>📬</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'?'New plan available!':'¡Nueva programación!'}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:18}}>
                {lang==='en'
                  ?`Your nutritionist has published your plan${avisoNuevoPlan.semana!=null?` for week ${avisoNuevoPlan.semana}`:''}. Take a look!`
                  :`Tu nutricionista ha publicado tu plan${avisoNuevoPlan.semana!=null?` de la semana ${avisoNuevoPlan.semana}`:''}. ¡Échale un vistazo!`}
              </div>
              <button onClick={()=>{sfx("missionDone");setAvisoNuevoPlan(null);setTab("plan");}} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                🍽️ {lang==='en'?'See my plan':'Ver mi programación'}
              </button>
              <button onClick={()=>{sfx("tap");setAvisoNuevoPlan(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Later':'Más tarde'}
              </button>
            </div>
          </div>
        )}
        {avisoRegistro&&!avisoNuevoPlan&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoRegistro(null)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>🔥</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'?"Don't lose your streak!":'¡No pierdas tu racha!'}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:6}}>
                {lang==='en'
                  ?'You still haven\u2019t logged your daily record. You have these meals pending:'
                  :'Todavía no has registrado tu racha diaria. Tienes pendientes estas comidas:'}
              </div>
              <div style={{fontSize:13.5,fontWeight:800,color:T.au1,fontFamily:"'Nunito',sans-serif",lineHeight:1.7,marginBottom:18}}>
                {avisoRegistro.pendientes.map(tm=>{
                  const en={Desayuno:'Breakfast',Almuerzo:'Mid-morning',Comida:'Lunch',Merienda:'Snack',Cena:'Dinner'};
                  return lang==='en'?(en[tm]||tm):tm;
                }).join(' · ')}
              </div>
              <button onClick={()=>{sfx("missionDone");setAvisoRegistro(null);setTab("plan");}} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                📆 {lang==='en'?'Go to daily plan':'Ir al plan diario'}
              </button>
              <button onClick={()=>{sfx("tap");setAvisoRegistro(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Later':'Más tarde'}
              </button>
            </div>
          </div>
        )}
        {avisoSupl&&!avisoNuevoPlan&&!avisoRegistro&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoSupl(null)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>{SUPL_IC[avisoSupl.tipo]||'💊'}</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'
                  ?(avisoSupl.tipo==='Medicación'?'Medication reminder':'Supplement reminder')
                  :(avisoSupl.tipo==='Medicación'?'Recordatorio de medicación':'Recordatorio de suplementación')}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:6}}>
                {lang==='en'
                  ?`It's past ${avisoSupl.hora} and you haven't logged:`
                  :`Ya son más de las ${avisoSupl.hora} y todavía no has completado:`}
              </div>
              <div style={{fontSize:15,fontWeight:900,color:T.au1,fontFamily:"'Nunito',sans-serif",lineHeight:1.5,marginBottom:18}}>
                {avisoSupl.nombre}{avisoSupl.dosis?` · ${avisoSupl.dosis}`:''}
              </div>
              <button onClick={()=>{marcarSuplHome(avisoSupl);setAvisoSupl(null);}} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                ✅ {lang==='en'?'Done! (+5 💎)':'¡Ya lo he tomado! (+5 💎)'}
              </button>
              <button onClick={()=>{sfx("tap");setAvisoSupl(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Dismiss':'Descartar'}
              </button>
            </div>
          </div>
        )}
        {avisoTrial&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoTrial(null)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>⏳</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'
                  ? (avisoTrial.dias===1?'Last day of your free trial!':`Your free trial ends in ${avisoTrial.dias} days`)
                  : (avisoTrial.dias===1?'¡Último día de tu prueba gratis!':`Tu prueba gratis termina en ${avisoTrial.dias} días`)}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:10}}>
                {lang==='en'
                  ?'Afterwards you\u2019ll move to the free plan and lose access to your weekly meal plan, recipes and shopping list.'
                  :'Después pasarás al plan gratuito y perderás el acceso a tu programación semanal, las recetas y la lista de la compra.'}
              </div>
              {(streak>0||((profile?.gems||0)>0))&&(
                <div style={{fontSize:13,fontWeight:800,color:T.au1,fontFamily:"'Nunito',sans-serif",lineHeight:1.6,marginBottom:18}}>
                  {lang==='en'
                    ?<>Your {streak>0?`${streak}-day streak 🔥`:''}{streak>0&&(profile?.gems||0)>0?' and ':''}{(profile?.gems||0)>0?`${profile.gems} gems 💎`:''} will be waiting for you.</>
                    :<>{streak>0?`Tu racha de ${streak} días 🔥`:''}{streak>0&&(profile?.gems||0)>0?' y ':''}{(profile?.gems||0)>0?`tus ${profile.gems} gemas 💎`:''} te esperan al otro lado.</>}
                </div>
              )}
              {!ES_NATIVO&&(<>
              <button onClick={()=>{sfx("tap");setAvisoTrial(null);abrirCheckoutStripe(profile);}} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                ⭐ {lang==='en'?`Subscribe · ${precioEstandar(profile).en}/month`:`Suscribirme · ${precioEstandar(profile).es}/mes`}
              </button>
              <EnlaceAnual perfil={profile} lang={lang}/>
              </>)}
              {ES_ANDROID_NATIVO&&(<div style={{fontSize:13,color:T.t2,lineHeight:1.5,fontFamily:"'DM Sans',sans-serif",textAlign:"center",marginBottom:10}}>{txtWebAndroid(lang,"estandar")}</div>)}
              <button onClick={()=>{sfx("tap");setAvisoTrial(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Later':'Más tarde'}
              </button>
            </div>
          </div>
        )}
        {hitoCard&&(
          <div className="centro-col" style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",zIndex:2500,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 20px"}}><Atras cerrar={()=>setHitoCard(null)}/>
            <div style={{width:"100%",maxWidth:340,textAlign:"center",animation:"popIn 0.25s ease"}}>
              <div style={{fontWeight:900,fontSize:21,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:hitoCard.gemas?4:12}}>
                🏆 {hitoCard.titulo}
              </div>
              {hitoCard.gemas&&(
                <div style={{fontWeight:900,fontSize:14,color:T.t1,fontFamily:"'Nunito',sans-serif",marginBottom:12}}>
                  🎁 {lang==='en'?'Chest':'Cofre'}: +{hitoCard.gemas} 💎
                </div>
              )}
              <img src={hitoCard.dataUrl} alt="" style={{width:"62%",borderRadius:18,
                border:`2px solid ${T.au1}`,boxShadow:"0 12px 40px rgba(0,0,0,0.6)",marginBottom:16}}/>
              <button onClick={compartirHito} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                📤 {lang==='en'?'Share my milestone':'Compartir mi hito'}
              </button>
              {(profile?.plan==='free'||trialDiasRest)&&!ES_NATIVO&&(
                <button onClick={()=>{sfx("tap");setHitoCard(null);abrirCheckoutStripe(profile);}} style={{
                  width:"100%",padding:"13px",borderRadius:16,cursor:"pointer",
                  background:alpha(T.au1,0.10),border:`1.5px solid ${T.au1}`,color:T.au1,
                  fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif",marginBottom:10}}>
                  ⭐ {lang==='en'
                    ?(trialDiasRest?'Keep my plan':'Get my plan back')+` · ${precioEstandar(profile).en}/month`
                    :(trialDiasRest?'Conservar mi plan':'Volver a mi plan')+` · ${precioEstandar(profile).es}/mes`}
                </button>
              )}
              {(profile?.plan==='free'||trialDiasRest)&&ES_ANDROID_NATIVO&&(<div style={{fontSize:13,color:T.t2,lineHeight:1.5,fontFamily:"'DM Sans',sans-serif",textAlign:"center",marginBottom:10}}>{txtWebAndroid(lang,"estandar")}</div>)}
              <button onClick={()=>{sfx("tap");setHitoCard(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Not now':'Ahora no'}
              </button>
            </div>
          </div>
        )}
        {avisoVictoria&&!hitoCard&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&!avisoTrial&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoVictoria(false)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>🌟</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'?'A perfect day!':'¡Día perfecto!'}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:18}}>
                {lang==='en'
                  ?'All 4 missions completed. This is what following a plan made just for you feels like — don\u2019t let it end with your trial.'
                  :'Las 4 misiones del día completadas. Así se siente seguir un plan hecho solo para ti — que no se acabe con la prueba.'}
              </div>
              {!ES_NATIVO&&(<>
              <button onClick={()=>{sfx("tap");setAvisoVictoria(false);abrirCheckoutStripe(profile);}} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
                fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`,marginBottom:10}}>
                ⭐ {lang==='en'?`Keep my plan · ${precioEstandar(profile).en}/month`:`Conservar mi plan · ${precioEstandar(profile).es}/mes`}
              </button>
              <EnlaceAnual perfil={profile} lang={lang}/>
              </>)}
              {ES_ANDROID_NATIVO&&(<div style={{fontSize:13,color:T.t2,lineHeight:1.5,fontFamily:"'DM Sans',sans-serif",textAlign:"center",marginBottom:10}}>{txtWebAndroid(lang,"estandar")}</div>)}
              <button onClick={()=>{sfx("tap");setAvisoVictoria(false);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Continue my day':'Seguir con mi día'}
              </button>
            </div>
          </div>
        )}
        {avisoRacha&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&!avisoTrial&&!hitoCard&&!avisoVictoria&&(
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",zIndex:2500,display:"flex",alignItems:"flex-start",justifyContent:"center",overflowY:"auto",padding:"calc(14px + env(safe-area-inset-top, 0px)) 24px 24px"}}><Atras cerrar={()=>setAvisoRacha(null)}/>
            <div style={{width:"100%",maxWidth:360,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
              border:`2.5px solid ${T.au1}`,borderRadius:24,padding:"26px 22px 20px",textAlign:"center",
              boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"popIn 0.25s ease"}}>
              <div style={{fontSize:52,marginBottom:10,animation:"tomaBob 1.8s ease-in-out infinite",display:"inline-block"}}>💔</div>
              <div style={{fontWeight:900,fontSize:19,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8}}>
                {lang==='en'?`Your ${avisoRacha.perdida}-day streak is in danger!`:`¡Tu racha de ${avisoRacha.perdida} días peligra!`}
              </div>
              <div style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:18}}>
                {lang==='en'
                  ?'Yesterday went unlogged. You can repair it now and keep your streak alive — this offer only lasts today.'
                  :'Ayer se quedó sin registrar. Puedes repararla ahora y mantener tu racha viva — esta oferta solo dura hoy.'}
              </div>
              <button onClick={repararRacha} style={{
                width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
                background:(profile?.gems||0)>=RACHA_COSTE_REPARAR?`linear-gradient(135deg,${T.g1},${T.g2})`:"rgba(255,255,255,0.10)",
                color:T.t1,fontWeight:900,fontSize:15,opacity:(profile?.gems||0)>=RACHA_COSTE_REPARAR?1:0.6,
                fontFamily:"'Nunito',sans-serif",boxShadow:(profile?.gems||0)>=RACHA_COSTE_REPARAR?`0 5px 0 ${T.g3}`:"none",marginBottom:10}}>
                🔧 {lang==='en'?`Repair my streak · ${RACHA_COSTE_REPARAR} 💎`:`Reparar mi racha · ${RACHA_COSTE_REPARAR} 💎`}
              </button>
              <button onClick={()=>{sfx("tap");setAvisoRacha(null);}} style={{
                background:"none",border:"none",color:T.t3,fontWeight:800,fontSize:13,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",padding:"6px"}}>
                {lang==='en'?'Let it go':'Dejarla ir'}
              </button>
            </div>
          </div>
        )}
        {metaAsk&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&!avisoTrial&&!hitoCard&&!avisoVictoria&&!avisoRacha&&(
          <MetaRachaSelector streak={streak} metaActual={profile?.meta_racha||0} lang={lang}
            onElegir={elegirMeta} onCerrar={()=>{sfx("tap");setMetaAsk(false);}}/>
        )}
        {metaLograda&&!metaAsk&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&!avisoTrial&&!hitoCard&&!avisoVictoria&&!avisoRacha&&(
          <MetaLogradaOverlay meta={metaLograda} boColor={boColor} boEquipados={boEquipados} lang={lang}
            onElegir={elegirMeta} onCerrar={()=>{sfx("tap");setMetaLograda(null);}}/>
        )}
        {espejoDia&&!metaAsk&&!metaLograda&&!avisoNuevoPlan&&!avisoRegistro&&!avisoSupl&&!avisoTrial&&!hitoCard&&!avisoVictoria&&!avisoRacha&&(
          <EspejoDiaCard frases={espejoDia} lang={lang}
            onVerSeguimiento={espejoAbrirSeguimiento}
            onClose={()=>{sfx("tap");setEspejoDia(null);}}/>
        )}
        {caducoInicio&&!consejo&&<RenovarObjetivo datos={caducoInicio.datos} perfil={caducoInicio.perfil} entSabido={entrenosSabidos(profile.id)} lang={lang} bo={{equipados:boEquipados,color:boColor}}
          onListo={renovarCaduco} onNo={cerrarCaduco} onCalculadora={()=>{ cerrarCaduco(); setMedidasVista("peso"); irA("objetivo"); }}/>}
        {consejo&&<ConsejoBo consejo={consejo} lang={lang} bo={{equipados:boEquipados,color:boColor}} onIr={irDesdeConsejo} onCerrar={cerrarConsejo}/>}
        {tab==="plan"&&<div data-tuto="plan-zona" style={{scrollMarginTop:56,paddingBottom:tutoPaso&&/^B[34]_/.test(tutoPaso)?200:0}}><React.Suspense fallback={<div style={{minHeight:240}}/>}><PlanTab onSupl={()=>setSuplAbierta(true)} profile={profile} lang={lang} hoyKey={hoyKey} setProfile={setProfile} savedRecipes={savedRecipes} setSavedRecipes={setSavedRecipes} descartadas={descartadas} setDescartadas={setDescartadas} showT={showT} sfx={sfx} t={t} setTab={irA} onMealRegistered={onMealRegistered} vistaInicial={planVista} onVistaConsumida={()=>setPlanVista(null)} onTutoEvent={tutoEvento}/></React.Suspense></div>}
        {/* «Pregúntale a Bo» desde el bocadillo de Inicio (src/PreguntaBo.jsx). Las acciones
            solo abren pestañas que ya existen; la escritura va a bo_registro sin cola (sbDirect). */}
        {boInicio&&boActivo(profile)&&<PreguntaBo T={T} Sheep={Sheep} lang={lang} pid={profile?.id}
          bo={{nombre:boNombre,color:boColor,equipados:boEquipados}}
          ctx={{contexto:'inicio',plan:planBo(profile),puedePesar:puedePesarseHoy(),pesoVentana:(pesajeEnVentana(weights)||{}).weight??null}}
          intro={enPrimeraSemana(profile)?(lang==='en'?'Shall I help you find something?':'¿Te ayudo a encontrar algo?'):null}
          onAccion={async(a,extra)=>{                         // 3-oct-2026 (BRIEF §18): apuntar el peso y pedir consulta
            if(a==='peso') return await guardarPeso(Number(extra&&extra.valor));
            if(a==='consulta') return await boPedirConsulta(profile?.id,(extra&&extra.preferencia)||'cualquiera');
            if(a==='config'&&planBo(profile)==='standard') return await boGuardarConfig(profile?.id,extra||{});   // BRIEF §19
            return {ok:false}; }}
          onAbrir={(d)=>{ if(d==='consulta'){ irA('consulta'); return; }
            if(d==='peso'){ irA('peso'); return; }
            if(d==='objetivo'){ irA('objetivo'); return; }
            if(d==='calendly'){ window.open(GBH_CALENDLY,'_blank','noopener'); return; }
            setTab('plan'); setPlanVista((d==='daily'||d==='lista'||d==='config')?d:null); }}
          ia={{...boIA, consentir:()=>boIAConsentir(profile?.id)}}
          onIr={(d)=>{ setTab('plan'); setPlanVista({vista:'daily', dia:d.dia, toma:d.toma, bo:d.bo}); }}
          onRegistrar={boRegistrar}
          onCerrar={()=>setBoInicio(false)}/>}
        {tab==="tu"&&<TuTab profile={profile} lang={lang} sfx={sfx} T={T} lv={lv} xp={xp} streak={streak} badges={badges.length} userPhoto={userPhoto}
          onPerfil={()=>setShowPhotoPicker(true)} avisosOn={avisosOn} onAvisos={()=>setShowAvisos(true)}
          muted={muted} onMute={()=>{ const nm=!muted; setMuted(nm); lsSet("gbh:mute",nm); if(!nm) SFX.tap(); }} switchLang={switchLang}/>}
        {tab==="afiliados"&&esDuenoGym&&<React.Suspense fallback={<div style={{minHeight:240}}/>}><Afiliados panel={panelGym} lang={lang} T={T} sfx={sfx}/></React.Suspense>}
      </LimiteSeccion>
      </div>

      {/* ── BOTTOM NAV ────────────────────────────────────────────────────── */}
      {/* src/BarraPestanas.jsx (26-sep-2026): las 8 pestañas iguales, etiquetas en minúscula a 10 px,
          difuminado en el borde por el que quedan pestañas y la activa siempre entera a la vista. */}
      <BarraPestanas tab={tab} setTab={irA} t={t} lang={lang} T={T} sfx={sfx} gimnasio={esDuenoGym}/>
    </div>
    </LangCtx.Provider>
  );
}

// ─── Tarjeta "Invita a un amigo" (referidos) ─────────────────────────────────
// Reutilizable: se muestra en Consultas para estándar/free (junto a "pasar a
// Premium") y para premium (junto a WhatsApp y Programar consulta). Incluye el
// código personalizado, botón de compartir nativo e instrucciones. El feedback
// de copiado es local (la pestaña no recibe showT).

// ── Plegable de tarjeta (Consulta): botón «título ▼» que despliega el
//    contenido. abiertoForzado=true lo abre solo (invitación pendiente). ──────
function TarjetaDesplegable({icono,titulo,sub,aviso,abiertoForzado,children,sfx,ancla}){
  const [abierto,setAbierto]=React.useState(false);
  React.useEffect(()=>{ if(abiertoForzado) setAbierto(true); },[abiertoForzado]);
  return(
    <div data-consejo={ancla} style={{marginTop:10}}>
      <button aria-expanded={abierto} onClick={()=>{sfx&&sfx("tap");setAbierto(o=>!o);}} style={{width:"100%",boxSizing:"border-box",
        display:"flex",alignItems:"center",gap:10,background:T.bgWood,border:`2px solid ${T.bW}`,
        borderRadius:18,padding:"13px 16px",cursor:"pointer",boxShadow:"0 4px 0 rgba(0,0,0,0.4)",textAlign:"left"}}>
        <span style={{fontSize:18}}>{icono}</span>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:14,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{titulo}</span>
          {sub&&<span style={{display:"block",fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:1}}>{sub}</span>}
        </span>
        {aviso&&<span style={{background:T.red,color:"#fff",fontSize:10.5,fontWeight:900,borderRadius:10,
          padding:"3px 8px",fontFamily:"'Nunito',sans-serif",animation:"pulse 1.6s infinite"}}>{aviso}</span>}
        <span style={{color:T.t3,fontSize:12,transform:abierto?'rotate(180deg)':'none',transition:'transform 0.2s'}}>▼</span>
      </button>
      <div style={{display:abierto?'block':'none'}}>{children}</div>
    </div>
  );
}

// ── Tarjeta "Cocinar para los dos": vínculo de pareja (Fase 1) ───────────────
// Regla no negociable: hacen falta las DOS aceptaciones, porque al vincularse
// cada uno ve el plan del otro. Y cualquiera de los dos puede deshacerlo.
// El código que se comparte es el referral_code, que ya es único por cuenta.
function TarjetaPareja({profile,sfx,showT,onEstado}){
  // t() por hook: esta tarjeta se pinta dentro de ConsultaTab, que no recibe
  // `t` por props. Pasárselo desde ahí habría dado un ReferenceError en render.
  const t=useLang();
  const [estado,setEstado]=React.useState("cargando"); // cargando|solo|enviada|recibida|vinculada
  const [otro,setOtro]=React.useState(null);           // {id,nombre}
  const [fila,setFila]=React.useState(null);           // fila de couple_links
  const [codigo,setCodigo]=React.useState("");
  const [error,setError]=React.useState("");
  const [conf,setConf]=React.useState(false);
  const [ocupado,setOcupado]=React.useState(false);
  React.useEffect(()=>{ onEstado&&onEstado(estado);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[estado]);

  const cargar=React.useCallback(async()=>{
    if(!profile?.id){ setEstado("solo"); return; }
    const filas=await sbReq('GET',`couple_links?select=id,de_id,a_id,estado`
      +`&estado=in.(pendiente,aceptado)&or=(de_id.eq.${profile.id},a_id.eq.${profile.id})`
      +`&order=creado_en.desc&limit=1`);
    const l=Array.isArray(filas)?filas[0]:null;
    if(!l){ setFila(null); setOtro(null); setEstado("solo"); return; }
    const otroId=l.de_id===profile.id?l.a_id:l.de_id;
    const perf=await sbReq('GET',`perfiles_publicos?id=eq.${otroId}&select=id,name&limit=1`);  // Fase 2b: perfil ajeno → vista pública
    setFila(l); setOtro({id:otroId,nombre:(Array.isArray(perf)&&perf[0]?.name)||""});
    setEstado(l.estado==="aceptado" ? "vinculada" : (l.de_id===profile.id ? "enviada" : "recibida"));
  },[profile?.id]);
  React.useEffect(()=>{ cargar(); },[cargar]);

  const invitar=async()=>{
    const c=codigo.trim().toUpperCase();
    setError(""); if(!c) return;
    if(c===String(profile?.referral_code||"").toUpperCase()){ setError(t("parejaEsTuyo")); return; }
    setOcupado(true);
    try{
      const perf=await sbReq('GET',`perfiles_publicos?referral_code=eq.${encodeURIComponent(c)}&select=id,name&limit=1`);  // Fase 2b: vista pública
      const dest=Array.isArray(perf)?perf[0]:null;
      if(!dest){ setError(t("parejaNoEncontrado")); return; }
      // Ninguna de las dos cuentas puede tener ya un vínculo aceptado
      const yaHay=await sbReq('GET',`couple_links?select=id&estado=eq.aceptado`
        +`&or=(de_id.in.(${profile.id},${dest.id}),a_id.in.(${profile.id},${dest.id}))&limit=1`);
      if(Array.isArray(yaHay)&&yaHay.length){ setError(t("parejaYaTiene")); return; }
      await sbReq('POST','couple_links',{de_id:profile.id,a_id:dest.id,codigo:c,estado:'pendiente'});
      sfx&&sfx('ok'); setCodigo(""); await cargar();
    } finally { setOcupado(false); }
  };
  const responder=async(acepta)=>{
    if(!fila) return; setOcupado(true);
    try{
      await sbReq('PATCH',`couple_links?id=eq.${fila.id}`,
        acepta?{estado:'aceptado',aceptado_en:new Date().toISOString()}:{estado:'rechazado'});
      sfx&&sfx(acepta?'ok':'tap');
      showT&&acepta&&showT({icon:"🍽️",title:t("parejaVinculada",{n:otro?.nombre||""})});
      await cargar();
    } finally { setOcupado(false); }
  };
  const deshacer=async()=>{
    if(!conf){ setConf(true); return; }
    if(!fila) return; setOcupado(true);
    try{ await sbReq('DELETE',`couple_links?id=eq.${fila.id}`); setConf(false); await cargar(); }
    finally { setOcupado(false); }
  };

  if(estado==="cargando") return null;
  // Con el estándar, quien prepara la semana la prepara para los dos: se dice antes de aceptar.
  const deEstandar = profile?.plan==='standard' && (
    <div data-pareja-estandar style={{display:'flex',gap:9,fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,marginBottom:12,
      background:alpha(T.g1,0.10),border:`1px solid ${alpha(T.g1,0.3)}`,borderRadius:12,padding:'10px 12px'}}>
      <span style={{fontSize:18,lineHeight:1.2}}>💑</span><span>{t("parejaEstandar")}</span>
    </div>);
  const marco={width:'100%',boxSizing:'border-box',background:alpha(T.g1,0.06),
    border:`2px solid ${alpha(T.g1,0.35)}`,borderRadius:20,padding:'20px',
    boxShadow:'0 4px 0 rgba(0,0,0,0.3)',textAlign:'left'};
  const btn=(bg,bd,col)=>({flex:1,padding:'11px',borderRadius:12,cursor:ocupado?'default':'pointer',
    background:bg,border:`1.5px solid ${bd}`,color:col,fontWeight:900,fontSize:13,
    fontFamily:"'Nunito',sans-serif",opacity:ocupado?0.6:1});
  return(
    <div style={marco}>
      <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:12}}>
        <div style={{fontSize:34,flexShrink:0}}>🍽️</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:900,fontSize:16,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{t("parejaTitulo")}</div>
          {estado==="vinculada"&&(
            <div style={{fontSize:12,color:T.g2,fontWeight:800,fontFamily:"'DM Sans',sans-serif"}}>
              {t("parejaVinculada",{n:otro?.nombre||""})}
            </div>
          )}
        </div>
      </div>

      {estado==="solo"&&(<>
        <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:12}}>
          {t("parejaIntro")}
        </div>
        {deEstandar}
        {!profile?.referral_code&&(
          <div style={{fontSize:11.5,color:'#FFB74D',fontFamily:"'DM Sans',sans-serif",
            lineHeight:1.5,marginBottom:10}}>
            ⚠️ {t("parejaSinCodigo")}
          </div>
        )}
        {!!profile?.referral_code&&(
          <div style={{marginBottom:10}}>
            <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginBottom:4}}>{t("parejaTuCodigo")}</div>
            <div style={{background:alpha(T.au1,0.10),border:`1.5px dashed ${T.au1}`,borderRadius:12,
              padding:'9px 12px',textAlign:'center',fontWeight:900,fontSize:16,color:T.au1,letterSpacing:'0.14em'}}>
              {profile.referral_code}
            </div>
          </div>
        )}
        <input value={codigo} onChange={e=>{setCodigo(e.target.value);setError("");}}
          placeholder={t("parejaPedirCodigo")} autoCapitalize="characters"
          style={{width:'100%',boxSizing:'border-box',padding:'11px 13px',borderRadius:12,marginBottom:8,
            background:'rgba(255,255,255,0.06)',border:'1.5px solid rgba(255,255,255,0.16)',
            color:T.t1,fontSize:14,fontWeight:800,letterSpacing:'0.1em',textTransform:'uppercase',
            fontFamily:"'Nunito',sans-serif"}}/>
        {!!error&&<div style={{fontSize:11.5,color:'#FF6B6B',marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>{error}</div>}
        <button onClick={invitar} disabled={ocupado||!codigo.trim()} style={{width:'100%',padding:'12px',borderRadius:13,border:'none',
          cursor:(ocupado||!codigo.trim())?'default':'pointer',background:codigo.trim()?`linear-gradient(135deg,${T.g1},${T.g2})`:'rgba(255,255,255,0.08)',
          color:codigo.trim()?T.t1:T.t3,fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif",marginBottom:10}}>
          {t("parejaInvitar")}
        </button>
      </>)}

      {estado==="enviada"&&(<>
        <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:12}}>
          {t("parejaEnviada",{n:otro?.nombre||""})}
        </div>
        <button onClick={deshacer} style={btn('rgba(255,140,60,0.10)','rgba(255,140,60,0.4)',T.compra)}>
          {conf?t("parejaConfirmar"):t("parejaCancelar")}
        </button>
      </>)}

      {estado==="recibida"&&(<>
        <div style={{fontSize:13.5,fontWeight:900,color:T.t1,marginBottom:6,fontFamily:"'Nunito',sans-serif"}}>
          {t("parejaRecibida",{n:otro?.nombre||""})}
        </div>
        <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:12}}>
          {t("parejaConsent")}
        </div>
        {deEstandar}
        <div style={{display:'flex',gap:8}}>
          <button onClick={()=>responder(false)} style={btn('rgba(255,255,255,0.06)','rgba(255,255,255,0.15)',T.t2)}>{t("parejaRechazar")}</button>
          <button onClick={()=>responder(true)}  style={btn(alpha(T.g1,0.15),alpha(T.g1,0.5),T.g2)}>{t("parejaAceptar")}</button>
        </div>
      </>)}

      {estado==="vinculada"&&(<>
        {deEstandar}
        <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:12}}>
          {t("parejaConsent")}
        </div>
        <button onClick={deshacer} style={btn('rgba(255,90,90,0.10)','rgba(255,90,90,0.35)','#FF6B6B')}>
          {conf?t("parejaConfirmar"):t("parejaDesvincular")}
        </button>
      </>)}
    </div>
  );
}

function TarjetaInvitarAmigo({profile,lang,sfx}){
  if(ES_IOS_NATIVO) return null;   // iOS sin referidos (Apple 3.1.1, 7-nov-2026)
  const [copiado,setCopiado]=React.useState(false);
  // Fase 5 (recompensa REAL, nada de gemas): el mensaje es EDITABLE — cada uno
  // invita con sus palabras; el texto de abajo es solo el punto de partida.
  const [msgEd,setMsgEd]=React.useState(null);
  if(!profile?.referral_code) return null;
  const msgBase = lang==='en'
    ? `I'm following my nutrition plan with GBH Nutrition (Growth Builds Habits) 🌱 Sign up with my code ${profile.referral_code} and your first month of Premium is half price (€17.50): https://app.gbhnutricion.es/?from=ref`
    : `Estoy siguiendo mi plan de nutrición con GBH Nutrición 🌱 Regístrate con mi código ${profile.referral_code} y tu primer mes de Premium te sale a mitad de precio (17,50 €): https://app.gbhnutricion.es/?from=ref`;
  const compartir=async()=>{
    sfx&&sfx("tap");
    const msg = (msgEd??msgBase).trim()||msgBase;
    // Medición sin origen: un compartido es un compartido (best-effort).
    // Va por RPC y NO por la tabla: `referral_events` tiene una CHECK que solo
    // admite los tipos del esquema —el evento se llama `share_tap`, no
    // `ref_compartido`— y `anon` no puede leer de vuelta lo que inserta. La RPC
    // valida el tipo y el perfil, y escribe con permisos del dueño.
    sbDirect("POST","rpc/log_referral_event",{p_profile:profile.id,p_tipo:'share_tap',
      p_detalle:msg===msgBase?'mensaje base':'mensaje editado'}).catch(()=>{});
    try{ if(navigator.share){ await navigator.share({text:msg}); return; } }
    catch(e){ if(e?.name==="AbortError") return; }
    try{
      await navigator.clipboard.writeText((msgEd??msgBase).trim()||msgBase);
      setCopiado(true); setTimeout(()=>setCopiado(false),2200);
    }catch{}
  };
  return(
    <div style={{width:'100%',boxSizing:'border-box',background:alpha(T.au1,0.07),
      border:`2px solid ${alpha(T.au1,0.4)}`,borderRadius:20,padding:'20px',
      boxShadow:'0 4px 0 rgba(0,0,0,0.3)',textAlign:'left'}}>
      <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:14}}>
        <div style={{fontSize:36,flexShrink:0}}>🎁</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:2,fontFamily:"'Nunito',sans-serif"}}>
            {lang==='en'?'Invite a friend':'Invita a un amigo'}
          </div>
          <div style={{fontSize:12,color:T.au1,fontWeight:800,fontFamily:"'DM Sans',sans-serif"}}>
            {lang==='en'?'A FREE month for every friend who stays':'Un mes GRATIS por cada amigo que se queda'}
          </div>
        </div>
      </div>
      <div style={{background:alpha(T.au1,0.10),border:`1.5px dashed ${T.au1}`,
        borderRadius:12,padding:'11px 14px',textAlign:'center',fontWeight:900,fontSize:17,
        color:T.au1,letterSpacing:'0.14em',fontFamily:"'Nunito',sans-serif",marginBottom:10}}>
        {profile.referral_code}
      </div>
      {/* Mensaje editable (Fase 5): se comparte tal cual lo dejes */}
      <textarea value={msgEd??msgBase} onChange={e=>setMsgEd(e.target.value)} rows={4}
        style={{width:'100%',boxSizing:'border-box',background:'rgba(0,0,0,0.25)',
          border:'1.5px solid rgba(255,255,255,0.14)',borderRadius:12,padding:'10px 12px',
          color:T.t1,fontSize:12,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5,resize:'vertical',
          marginBottom:10,outline:'none'}}/>
      <button onClick={compartir} style={{width:'100%',padding:'13px',borderRadius:14,border:'none',
        cursor:'pointer',background:copiado?'rgba(255,255,255,0.12)':`linear-gradient(135deg,${T.g1},${T.g2})`,
        color:T.t1,fontWeight:900,fontSize:14,fontFamily:"'Nunito',sans-serif",
        boxShadow:copiado?'none':`0 3px 0 ${T.g3}`,marginBottom:12}}>
        {copiado?(lang==='en'?'✅ Copied!':'✅ ¡Copiado!'):`📤 ${lang==='en'?'Share my code':'Compartir mi código'}`}
      </button>
      <div style={{fontSize:11,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
        {lang==='en'
          ?'How it works: your friend signs up with your code and their first month of Premium is half price (€17.50). If they stay and make their second payment, you get a whole month FREE.'
          :'Cómo funciona: tu amigo se registra con tu código y su primer mes de Premium le sale a mitad de precio (17,50 €). Si se queda y hace su segundo pago, tú te llevas un mes entero GRATIS.'}
      </div>
    </div>
  );
}

// ─── ConsultaTab — contacto con el nutricionista (exclusivo premium) ────────
// ═══════════════════════════════════════════════════════════════════════════
// ═══ PROGRESO y TÚ (6-oct-2026, PEND-2026-353 / MAESTRO-2026-857) ═══
// La barra pasa de 8 pestañas deslizables (Consulta y Ranking quedaban tapadas a 375 px) a 5 fijas:
// Inicio · Plan · Recetas · Progreso · Tú. Las pantallas son las mismas; cambian las puertas:
// - Progreso agrupa Peso (la antigua pestaña Medidas), Objetivo (la calculadora) y Ranking con un selector.
// - Tú lleva la tarjeta de perfil (abre la ficha de siempre), lo que vivía en Consulta (Premium, pareja,
//   invitar) y los ajustes (avisos, sonidos, idioma, PIN y cuenta). El 🔊 que estaba junto a Bo vive aquí.
// - Suplementación es una tarjeta de Plan que abre su pantalla encima (ver suplAbierta en App).
function SelectorProgreso({vista,setVista,lang,T}){
  const ops=[["peso","⚖️",lang==='en'?'Weight':'Peso'],["objetivo","🎯",lang==='en'?'Goal':'Objetivo'],["ranking","👑","Ranking"]];
  return(
    <div data-progreso={vista} style={{display:"flex",background:"rgba(255,255,255,0.07)",borderRadius:14,padding:3,margin:"6px 0 12px"}}>
      {ops.map(([id,ic,tx])=>{ const a=vista===id; return(
        <button key={id} data-vista={id} aria-current={a?"page":undefined} onClick={()=>{ if(!a) setVista(id); }}
          style={{flex:1,padding:"9px 0",borderRadius:11,border:"none",cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12.5,
            background:a?T.g3:"transparent",color:a?T.t1:T.t2,boxShadow:a?"0 2px 6px rgba(0,0,0,0.4)":"none",transition:"all 0.18s"}}>
          <span style={{marginRight:5}}>{ic}</span>{tx}
        </button>); })}
    </div>
  );
}
function TuTab({profile,lang,sfx,T,lv,xp,streak,badges,userPhoto,onPerfil,avisosOn,onAvisos,muted,onMute,switchLang}){
  const EN=lang==='en';
  const fila=(icono,titulo,sub,onClick,derecha)=>(
    <button onClick={()=>{ sfx&&sfx("tap"); onClick&&onClick(); }} style={{width:"100%",boxSizing:"border-box",display:"flex",alignItems:"center",gap:12,background:T.bgWood,border:`2px solid ${T.bW}`,borderRadius:16,padding:"12px 14px",marginBottom:8,textAlign:"left",cursor:"pointer",boxShadow:"0 3px 0 rgba(0,0,0,0.35)",fontFamily:"inherit"}}>
      <span style={{fontSize:22,lineHeight:1,flexShrink:0}}>{icono}</span>
      <span style={{flex:1,minWidth:0}}>
        <span style={{display:"block",fontSize:14,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>{titulo}</span>
        {sub&&<span style={{display:"block",fontSize:11.5,color:T.t2,marginTop:2,fontFamily:"'DM Sans',sans-serif"}}>{sub}</span>}
      </span>
      <span style={{color:T.au1,fontSize:18,fontWeight:900,flexShrink:0,fontFamily:"'Nunito',sans-serif"}}>{derecha||"›"}</span>
    </button>
  );
  const seccion=(tx)=><div style={{fontSize:11,fontWeight:900,letterSpacing:"0.08em",textTransform:"uppercase",color:T.t2,margin:"14px 0 8px",fontFamily:"'Nunito',sans-serif"}}>{tx}</div>;
  return(
    <div data-tu style={{paddingBottom:24}}>
      {/* Tarjeta de perfil: abre la ficha completa (foto, datos, idioma, PIN, cuenta), la misma que abre el avatar */}
      <button onClick={()=>{ sfx&&sfx("tap"); onPerfil(); }} style={{width:"100%",boxSizing:"border-box",display:"flex",alignItems:"center",gap:14,background:T.bgCard,border:`2px solid ${T.bA}`,borderRadius:22,padding:"14px 16px",margin:"6px 0 4px",textAlign:"left",cursor:"pointer",fontFamily:"inherit"}}>
        <UserAvatar size={60} photoB64={userPhoto} initials={profile?.name||"?"} borderColor={T.au1} frame={Math.floor(Math.min(lv.l,500)/100)||0}/>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:17,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{profile?.name||""}</span>
          <span style={{display:"block",fontSize:12,color:T.t2,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{translateLvName(lv.n,lang)} · Lv {lv.l} · {xp} XP · 🔥 {streak} · 🏅 {badges}</span>
          <span style={{display:"block",fontSize:11,color:T.au1,marginTop:3,fontWeight:800,fontFamily:"'DM Sans',sans-serif"}}>{EN?'Profile, photo, language, PIN and account':'Perfil, foto, idioma, PIN y cuenta'}</span>
        </span>
        <span style={{color:T.au1,fontSize:20,fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>›</span>
      </button>
      {/* Premium / consulta, pareja e invitar: lo que vivía en la pestaña Consulta, tal cual */}
      <ConsultaTab profile={profile} lang={lang} sfx={sfx} enTu/>
      {seccion(EN?'Settings':'Ajustes')}
      {avisosOn&&fila("🔔",EN?'Notifications':'Avisos',EN?'Meals, water and weigh-in':'Comidas, agua y pesaje',onAvisos)}
      {fila(muted?"🔇":"🔊",EN?'Sounds':'Sonidos',muted?(EN?'Off · tap to turn on':'Apagados · toca para encender'):(EN?'On · tap to mute':'Encendidos · toca para silenciar'),onMute,muted?"○":"●")}
      {fila("🌐",EN?'Language':'Idioma',EN?'English · tap for Spanish':'Español · toca para inglés',()=>switchLang(EN?'es':'en'),EN?"EN":"ES")}
      {fila("🔐",EN?'PIN and account':'PIN y cuenta',EN?'Change PIN, edit your data, delete account':'Cambiar el PIN, editar tus datos, borrar la cuenta',onPerfil)}
    </div>
  );
}
function ConsultaTab({profile,lang,sfx,enTu=false}){
  // Estado de la tarjeta de pareja, para abrir su plegable si hay invitación
  const [parejaEstado,setParejaEstado]=React.useState(null);
  const isPremium=profile?.plan==='premium';
  // Mensaje pre-rellenado para que un usuario free/estándar SOLICITE pasar a
  // Premium directamente por WhatsApp (mismo patrón que el CTA del plan).
  const waMsgPremium = encodeURIComponent(lang==='en'
    ? `Hi! I'm ${profile?.name||''} and I'd like to go Premium (weekly follow-up and direct WhatsApp). Do you have a spot? 👑${profile?.referred_by?' I was invited — first month at €17.50 🎟️':''}`
    : `¡Hola! Soy ${profile?.name||''} y quiero pasar a Premium (seguimiento semanal y WhatsApp directo). ¿Tienes plaza? 👑${profile?.referred_by?' Vengo invitado — primer mes a 17,50 € 🎟️':''}`);
  // Línea base de medición (6-oct-2026, PEND-2026-353): dos GET que solo hace esta pantalla y que el gateway de
  // Supabase cuenta (`select=plan&id=eq` al mostrar la oferta Premium, una vez por montaje; `select=plan,referred_by`
  // al tocar «Solicitar pasar a Premium»). Sin tabla nueva ni RPC: la misma lectura del perfil que la app ya hace.
  React.useEffect(()=>{ try{ if(!isPremium&&profile?.id) sbDirect("GET",`profiles?select=plan&id=eq.${profile.id}&limit=1`).catch(()=>{}); }catch{}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const pingPremium=()=>{ try{ if(profile?.id) sbDirect("GET",`profiles?select=plan,referred_by&id=eq.${profile.id}&limit=1`).catch(()=>{}); }catch{} };

  if(!isPremium) return(
    <div style={{padding:enTu?'10px 0 8px':'48px 24px',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',gap:18}}>
      {!enTu&&<div style={{fontSize:56}}>📩</div>}
      {/* iOS (7-nov-2026, Apple 3.1.1): ni «solo para Premium», ni tarjeta, ni precio, ni descuento de
          invitado, ni botón. Solo qué es la consulta: un servicio 1:1 que se acuerda fuera de la app. */}
      {ES_IOS_NATIVO?(<>
      <div style={{fontSize:18,fontWeight:900,color:T.t1,lineHeight:1.3,fontFamily:"'Nunito',sans-serif"}}>
        {lang==='en'?'Your nutritionist':'Tu nutricionista'}
      </div>
      <div style={{fontSize:13.5,color:T.t2,lineHeight:1.7,maxWidth:300,fontFamily:"'DM Sans',sans-serif"}}>
        {lang==='en'
          ? 'Direct consultation is part of GBH Nutrition’s one-to-one nutrition service, arranged directly with your nutritionist outside the app.'
          : 'La consulta directa forma parte del servicio de nutrición 1:1 de GBH Nutrición, que se acuerda directamente con tu nutricionista, fuera de la app.'}
      </div>
      </>):(<>
      <div style={{fontSize:18,fontWeight:900,color:T.t1,lineHeight:1.3,fontFamily:"'Nunito',sans-serif"}}>
        {lang==='en'?'Premium service':'Servicio premium'}
      </div>
      <div style={{fontSize:14,color:T.t2,lineHeight:1.7,maxWidth:300,fontFamily:"'DM Sans',sans-serif"}}>
        {lang==='en'
          ? 'Direct consultation with your nutritionist is Premium-only.'
          : 'La consulta directa con tu nutricionista es solo para Premium.'}
      </div>
      </>)}
      {/* Android (PEND-2026-316): sin la tarjeta del Premium, su precio ni el botón de WhatsApp;
          dice sin enlace dónde se contrata. En la web, como estaba; en iOS, el texto de arriba. */}
      {ES_ANDROID_NATIVO&&(
        <div style={{fontSize:12.5,color:T.t2,lineHeight:1.6,maxWidth:300,fontFamily:"'DM Sans',sans-serif"}}>
          {lang==='en'?'Premium is arranged directly with your nutritionist, outside the app (Instagram: @gbhnutricion).'
                      :'El Premium se contrata directamente con tu nutricionista, fuera de la app (Instagram: @gbhnutricion).'}
        </div>
      )}
      {!ES_NATIVO&&<>
      <div style={{marginTop:8,width:'100%',maxWidth:300,boxSizing:'border-box',textAlign:'left',
        background:`linear-gradient(135deg,${alpha(T.au1,0.12)},rgba(255,160,0,0.08))`,
        border:'1.5px solid '+T.au1,borderRadius:18,padding:'18px 20px'}}>
        <div style={{textAlign:'center',marginBottom:12}}>
          <div style={{fontSize:30,marginBottom:4}}>👑</div>
          <div style={{fontSize:15,fontWeight:900,color:T.au1,fontFamily:"'Nunito',sans-serif"}}>
            {lang==='en'?'Go Premium':'Hazte Premium'}
          </div>
          <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2}}>
            {lang==='en'?'I handle your nutrition, with you every week.':'Yo llevo tu nutrición, contigo cada semana.'}
          </div>
        </div>
        {(lang==='en'
          ? ['Your week of meals, sorted and tailored to you',
             'Weekly check-in and adjustment — not just the scale',
             'Direct WhatsApp with me whenever a doubt comes up',
             'Adapts to real life: shifts, eating out, a bad weekend',
             'When you slip, we adjust it — no guilt']
          : ['Tu semana de comidas, resuelta y ajustada a ti',
             'Medición y ajuste cada semana — no dependes de la báscula',
             'WhatsApp directo conmigo cuando surja la duda',
             'Se adapta a tu vida real: turnos, cenas fuera, un finde malo',
             'Cuando te saltes el plan, lo ajustamos sin culpa']
        ).map((linea,i)=>(
          <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',marginBottom:7}}>
            <span style={{fontSize:13,flexShrink:0}}>✅</span>
            <span style={{fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45}}>{linea}</span>
          </div>
        ))}
        <div style={{marginTop:10,paddingTop:10,borderTop:`1px solid ${alpha(T.au1,0.25)}`,
          fontSize:11.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
          {lang==='en'
            ? 'A one-off consultation runs €40-50. Premium: €35/month with follow-up all week. Just over €1 a day.'
            : 'Una consulta suelta ronda los 40-50 €. Premium: 35 €/mes con seguimiento toda la semana. Poco más de 1 € al día.'}
        </div>
        <div style={{marginTop:6,fontSize:11.5,fontWeight:800,color:T.au1,fontFamily:"'DM Sans',sans-serif"}}>
          {lang==='en'?'Limited spots — first come, first served.':'Plazas limitadas — voy por orden.'}
        </div>
      </div>
      {/* Fase 5 · precio reducido visible: quien vino invitado lo ve aquí */}
      {profile?.referred_by&&(
        <div style={{width:'100%',maxWidth:300,boxSizing:'border-box',display:'flex',alignItems:'center',gap:10,
          background:alpha(T.au1,0.10),border:`1.5px dashed ${T.au1}`,borderRadius:14,padding:'11px 14px',textAlign:'left'}}>
          <span style={{fontSize:19}}>🎟️</span>
          <span style={{fontSize:12,color:T.t1,fontWeight:800,fontFamily:"'DM Sans',sans-serif",lineHeight:1.45}}>
            {lang==='en'?'You were invited: your first month of Premium is half price (€17.50).'
                        :'Viniste invitado: tu primer mes de Premium a mitad de precio (17,50 €).'}
          </span>
        </div>
      )}
      {/* CTA: solicitar pasar a Premium por WhatsApp (mismo estilo que el del plan) */}
      <a href={`https://wa.me/${GBH_WHATSAPP}?text=${waMsgPremium}`} target="_blank" rel="noopener noreferrer"
        onClick={()=>{ sfx&&sfx("tap"); pingPremium(); }}
        style={{marginTop:2,width:'100%',maxWidth:300,background:'linear-gradient(135deg,#25D366,#1DA851)',
          color:T.t1,fontWeight:900,fontSize:15,borderRadius:18,padding:'16px 20px',
          textDecoration:'none',boxShadow:'0 4px 0 #128C4B',fontFamily:"'Nunito',sans-serif",
          display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
        <span style={{fontSize:20}}>💬</span>
        {lang==='en'?'Request Premium upgrade':'Solicitar pasar a Premium'}
      </a>
      <div style={{fontSize:10.5,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>
        {lang==='en'?'We reply the same day · @gbhnutricion':'Te respondemos en el día · @gbhnutricion'}
      </div>
      </>}
      <div style={{width:'100%',maxWidth:300,marginTop:6}}>
        <TarjetaDesplegable sfx={sfx} icono="🍽️" ancla="pareja"
          titulo={lang==='en'?'Cook for two':'Cocinar para los dos'}
          sub={parejaEstado==='vinculada'?(lang==='en'?'Linked ✓':'Vinculada ✓')
              :(lang==='en'?'Link your account with your partner\u2019s':'Vincula tu cuenta con la de tu pareja')}
          aviso={parejaEstado==='recibida'?(lang==='en'?'1 invitation':'1 invitación'):null}
          abiertoForzado={parejaEstado==='recibida'}>
          <TarjetaPareja profile={profile} sfx={sfx} onEstado={setParejaEstado}/>
        </TarjetaDesplegable>
        {/* En iOS no hay referidos: prometen un mes gratis y medio mes de Premium, y Apple no deja
            descuentos fuera de su compra (3.1.1, revisión del 4-nov-2026). */}
        {!ES_IOS_NATIVO&&(
        <TarjetaDesplegable sfx={sfx} icono="🎁" ancla="invitar"
          titulo={lang==='en'?'Invite a friend':'Invita a un amigo'}
          sub={lang==='en'?'A free month for every friend who stays':'Un mes gratis por cada amigo que se queda'}>
          <TarjetaInvitarAmigo profile={profile} lang={lang} sfx={sfx}/>
        </TarjetaDesplegable>
        )}
      </div>
    </div>
  );

  const abrirWhatsApp=()=>{
    sfx&&sfx("tap");
    const msg=encodeURIComponent(lang==='en'?'Hi! I have a question about my plan:':'¡Hola! Tengo una consulta sobre mi plan:');
    window.open(`https://wa.me/${GBH_WHATSAPP}?text=${msg}`,'_blank','noopener');
  };
  const abrirCalendly=()=>{
    sfx&&sfx("tap");
    window.open(GBH_CALENDLY,'_blank','noopener');
  };

  return(
    <div style={{paddingBottom:24}}>
      <div style={{padding:'22px 16px 10px',textAlign:'center'}}>
        <div style={{fontSize:40,marginBottom:8}}>📩</div>
        <div style={{fontSize:19,fontWeight:900,color:T.t1,fontFamily:"'Nunito',sans-serif"}}>
          {lang==='en'?'Consultation':'Consulta'}
        </div>
        <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:4,lineHeight:1.5,maxWidth:300,margin:'4px auto 0'}}>
          {lang==='en'?'Get in touch with your nutritionist whenever you need':'Ponte en contacto con tu nutricionista cuando lo necesites'}
        </div>
      </div>

      <div style={{padding:'12px 16px',display:'flex',flexDirection:'column',gap:14}}>
        {/* WhatsApp */}
        <button onClick={abrirWhatsApp}
          style={{background:'rgba(37,211,102,0.12)',border:'2px solid rgba(37,211,102,0.4)',borderRadius:20,
                  padding:'22px 20px',cursor:'pointer',display:'flex',alignItems:'center',gap:16,
                  boxShadow:'0 4px 0 rgba(0,0,0,0.3)',textAlign:'left'}}>
          <div style={{fontSize:40,flexShrink:0}}>💬</div>
          <div style={{flex:1}}>
            <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>
              {lang==='en'?'Direct message':'Mensaje directo'}
            </div>
            <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
              {lang==='en'?'Chat with me on WhatsApp':'Escríbeme directamente por WhatsApp'}
            </div>
          </div>
          <div style={{color:'#25D366',fontSize:22,flexShrink:0}}>›</div>
        </button>

        {/* Calendly */}
        <button onClick={abrirCalendly}
          style={{background:'rgba(100,181,246,0.12)',border:'2px solid rgba(100,181,246,0.4)',borderRadius:20,
                  padding:'22px 20px',cursor:'pointer',display:'flex',alignItems:'center',gap:16,
                  boxShadow:'0 4px 0 rgba(0,0,0,0.3)',textAlign:'left'}}>
          <div style={{fontSize:40,flexShrink:0}}>📅</div>
          <div style={{flex:1}}>
            <div style={{fontWeight:900,fontSize:16,color:T.t1,marginBottom:4,fontFamily:"'Nunito',sans-serif"}}>
              {lang==='en'?'Book a consultation':'Programar consulta'}
            </div>
            <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>
              {lang==='en'?'Schedule a weekend appointment':'Agenda una cita para el fin de semana'}
            </div>
          </div>
          <div style={{color:T.platos,fontSize:22,flexShrink:0}}>›</div>
        </button>

        {/* Invita a un amigo (referidos) */}
        <TarjetaDesplegable sfx={sfx} icono="🍽️" ancla="pareja"
          titulo={lang==='en'?'Cook for two':'Cocinar para los dos'}
          sub={parejaEstado==='vinculada'?(lang==='en'?'Linked ✓':'Vinculada ✓')
              :(lang==='en'?'Link your account with your partner\u2019s':'Vincula tu cuenta con la de tu pareja')}
          aviso={parejaEstado==='recibida'?(lang==='en'?'1 invitation':'1 invitación'):null}
          abiertoForzado={parejaEstado==='recibida'}>
          <TarjetaPareja profile={profile} sfx={sfx} onEstado={setParejaEstado}/>
        </TarjetaDesplegable>
        {/* En iOS no hay referidos: prometen un mes gratis y medio mes de Premium, y Apple no deja
            descuentos fuera de su compra (3.1.1, revisión del 4-nov-2026). */}
        {!ES_IOS_NATIVO&&(
        <TarjetaDesplegable sfx={sfx} icono="🎁" ancla="invitar"
          titulo={lang==='en'?'Invite a friend':'Invita a un amigo'}
          sub={lang==='en'?'A free month for every friend who stays':'Un mes gratis por cada amigo que se queda'}>
          <TarjetaInvitarAmigo profile={profile} lang={lang} sfx={sfx}/>
        </TarjetaDesplegable>
        )}
      </div>
    </div>
  );
}

// ─── PlanTab — programación semanal del paciente ────────────────────────────
export const PLAN_DIAS    = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
export const PLAN_DIAS_F  = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
export const PLAN_TOMAS   = ['Desayuno','Almuerzo','Comida','Merienda','Cena'];
export const PLAN_TOMA_IC = {Desayuno:'☀️',Almuerzo:'🍎',Comida:'🍽️',Merienda:'🥤',Cena:'🌙'};

// ── Medicación y suplementación (plan_json.suplementacion) ──────────────────
// El bloque viene del Excel de pautas vía la automatización. El parser es
// tolerante con la clave y la capitalización de los campos para no depender
// de la versión exacta del generador. hora en formato 'HH:MM'.
const SUPL_HORAS_TOMA = {Desayuno:'08:00',Almuerzo:'11:00',Comida:'14:00',Merienda:'17:30',Cena:'21:00'};
export const SUPL_IC = {'Medicación':'💊','Medicacion':'💊','Suplemento':'💪'};
export const normSupl = (pj)=>{
  const raw = pj?.suplementacion ?? pj?.Suplementacion ?? pj?.medicacion ?? pj?.suplementos ?? null;
  if(!Array.isArray(raw)) return null;
  const out = raw.map(it=>({
    nombre:(it.nombre??it.Nombre??it.name??'').toString().trim(),
    tipo:  (it.tipo??it.Tipo??'Suplemento').toString().trim(),
    hora:  (it.hora??it.Hora??'').toString().trim().slice(0,5),
    dosis: (it.dosis??it.Dosis??it['dosis_pauta']??'').toString().trim(),
    notas: (it.notas??it.Notas??'').toString().trim(),
  })).filter(it=>it.nombre && /^\d{2}:\d{2}$/.test(it.hora));
  return out.length?out:null;
};
// Toma tras la que se coloca el botón según la hora ('' = antes del desayuno)
export const suplTrasToma = (hora)=>{
  let tras='';
  for(const tm of PLAN_TOMAS){ if((SUPL_HORAS_TOMA[tm]||'99:99') <= hora) tras=tm; }
  return tras;
};
export const suplHechosKey = (id,date)=>`gbh:suplhecho:${id}:${date}`;   // {nombre:true}
// Hora local del móvil a la que "empieza" la franja de cada toma. Guía a la
// oveja 🐑 de los mini-botones de Inicio: señala hasta qué comida debería haber
// registrado ya el paciente. Editable si cambian los horarios habituales.
const PLAN_TOMA_HORA = {Desayuno:0, Almuerzo:10.5, Comida:13, Merienda:16.5, Cena:20};
// ── Agregación de la lista de la compra semanal ──────────────────────────────
// Endurecida para el recetario vegano importado: fracciones unicode/ASCII
// ("52 ½", "1/4"), unidades escritas ("gramos de"), descriptores tras coma que
// NO son ingrediente nuevo ("coliflor, cruda (132,5 gr.)"), cantidad entre
// paréntesis prioritaria ("½ taza (45 g) avena") y DESPENSA: las medidas de uso
// (cucharadas de aceite, pizca de sal…) se convierten en la compra realista
// ("1 botella de aceite"), porque nadie compra cucharadas soperas.
const _FR={"½":0.5,"¼":0.25,"¾":0.75,"⅓":1/3,"⅔":2/3,"⅛":0.125};
function _normFrac(t){
  t=t.replace(/(\d+)\s*([½¼¾⅓⅔⅛])/g,(m,a,f)=>String(parseFloat(a)+_FR[f]));
  for(const f in _FR) t=t.split(f).join(String(_FR[f]));
  t=t.replace(/(\d+)\s+(\d+)\/(\d+)/g,(m,a,b,c)=>String(+a + (+b)/(+c)));
  t=t.replace(/(^|[^\d/.,])(\d+)\/(\d+)(?!\d)/g,(m,p,a,b)=>p+String((+a)/(+b)));
  return t;
}
// Fragmentos que continúan el ingrediente anterior (mismo criterio que el script)
const _DESC_SEG=/^(crud[oa]s?|cocid[oa]s?|en\s+polvo|virgen(\s+extra)?|extra\b|negr[oa]s?|blanc[oa]s?|fresc[oa]s?|natural(es)?|light|(semi)?desnatad[oa]s?|enter[oa]s?|integral(es)?|picad[oa]s?|rallad[oa]s?|tostad[oa]s?|molid[oa]s?|pelad[oa]s?|trocead[oa]s?|sin\s+sal|sin\s+az[uú]car(es)?|sin\s+gluten|sin\s+lactosa|sin\s+c[aá]scara|sec[oa]s?|madur[oa]s?|grandes?|peque[nñ][oa]s?|al\s+gusto|heura|en\s+conserva|enlatad[oa]s?|en\s+lata|al\s+natural|escurrid[oa]s?|hervid[oa]s?|cocinad[oa]s?|asad[oa]s?|frit[oa]s?|congelad[oa]s?|descongelad[oa]s?|remojad[oa]s?|desalad[oa]s?|deshuesad[oa]s?|rellen[oa]s?\b|bulbo\b|zumo(\s+fresc[oa])?\b|laminad[oa]s?|desmenuzad[oa]s?|triturad[oa]s?|machacad[oa]s?|batid[oa]s?|exprimid[oa]s?|ahumad[oa]s?|salad[oa]s?|cortad[oa]s?(\s+en\s+\w+)?|en\s+dados|en\s+rodajas|en\s+tiras|en\s+juliana|en\s+copos?|en\s+alm[ií]bar|en\s+su\s+jugo|en\s+aceite|en\s+trozos|sin\s+piel|sin\s+hueso|sin\s+espinas?|para\s+(el\s+desayuno|decorar|servir|acompa[nñ]ar|untar|el\s+caf[eé]))\b/i;
// Despensa: [detector, nombre canónico, compra realista]
const _DESPENSA=[
  [/aceite/i,               "Aceite de oliva",        "1 botella"],
  [/vinagre/i,              "Vinagre",                "1 botella"],
  [/salsa de soja/i,        "Salsa de soja",          "1 botella"],
  [/^sal\b|\bsal (marina|de mar|fina|gruesa)\b/i, "Sal", "1 paquete"],
  [/pimienta|especias?|or[eé]gano|piment[oó]n|canela|comino|cayena|curry|c[uú]rcuma|hierbas|laurel|tomillo|romero|nuez moscada|jengibre en polvo|ajo en polvo|cebolla en polvo|vainilla/i, "Especias", "1 bote"],
  [/edulcorante|estevia|stevia/i, "Edulcorante",      "1 paquete"],
  [/levadura|bicarbonato/i, "Levadura / bicarbonato", "1 sobre"],
  [/\bmiel\b/i,             "Miel",                   "1 bote"],
  [/pesto/i,                "Pesto",                  "1 bote"],
  [/mostaza/i,              "Mostaza",                "1 bote"],
];
const _UNIDADES=[
  [/^(kg|kilos?)\b\.?/i,"kg","peso"],[/^(gramos?|gr|g)\b\.?/i,"g","peso"],
  [/^(mililitros?|ml)\b\.?/i,"ml","peso"],[/^(cl)\b\.?/i,"cl","peso"],[/^(litros?|l)\b\.?/i,"l","peso"],
  [/^cucharadas?(\s+soperas?|\s+(de\s+)?postre|\s+(de\s+)?caf[eé])?(\s+rasas?|\s+colmadas?)?\b/i,"cda","med"],[/^(cucharaditas?|cdtas?)(\s+rasas?|\s+colmadas?)?\b\.?/i,"cdta","med"],[/^cdas?\b\.?/i,"cda","med"],
  [/^tarrinas?\b/i,"tarrina","cont"],[/^botes?\b/i,"bote","cont"],[/^latas?\b/i,"lata","cont"],
  [/^paquetes?\b/i,"paquete","cont"],[/^sobres?\b/i,"sobre","cont"],[/^botellas?\b/i,"botella","cont"],
  [/^bolsas?\b/i,"bolsa","cont"],[/^vasos?\b/i,"vaso","cont"],[/^tazas?\b/i,"taza","cont"],[/^briks?\b/i,"brik","cont"],
  [/^tabletas?(\s+individual(es)?)?\b/i,"tableta","cont"],
  [/^racion(?:es)?(\s+individual(es)?)?\b/i,"","ud"],[/^raci[oó]n(?:es)?(\s+individual(es)?)?\b/i,"","ud"],
  [/^porci[oó]n(?:es)?(\s+individual(es)?)?\b/i,"","ud"],
  [/^(unidad(?:es)?|uds?)\b\.?/i,"","ud"],
  [/^(lonchas?|rodajas?|dientes?|hojas?|manojos?|piezas?|filetes?|rebanadas?|pu[nñ]ados?|onzas?|ramas?|gajos?|manos?\s+cerradas?(\s+sin\s+c[aá]scara)?)\b/i,"","sub"],
];

// ─── Diccionario canónico + formatos de compra (GENERADO desde gbh_automatizacion.py) ───
// NO editar a mano: regenerar con `py exportar_canon_app.py --escribir` (Drive, 07. App GBH) si cambian
// CANONICO_INGREDIENTES o FORMATO_COMPRA; `--comprobar` dice si esta línea sigue al día. Sus nombres
// indexan _PRECIOS_ING: un alimento nuevo pide también `py gbh_precios.py --js` (PEND-2026-303).
const _CANON=[[["leche"],"Leche","🥛","Huevos y lácteos","liquido_l",null,null],[["yogur","yogures","yogurt","yogurth"],"Yogur","🥛","Huevos y lácteos","pack_yogur",null,null],[["yogur griego","yogures griegos","yogurt griego","yogurth griego"],"Yogur griego","🥛","Huevos y lácteos","pack_yogur",null,null],[["queso fresco batido","queso batido"],"Queso fresco batido","🥛","Huevos y lácteos","tarrina_g",null,null],[["claras de huevo","claras","clara"],"Claras de huevo","🥚","Huevos y lácteos","botella_g",null,null],[["huevo","huevos","yema","yemas"],"Huevos","🥚","Huevos y lácteos","docena",null,null],[["queso","mozzarella","burata","parmesano","feta","requeson"],"Queso","🧀","Huevos y lácteos","peso_queso",null,null],[["queso crema","queso de untar","queso para untar","crema de queso","philadelphia"],"Queso crema","🧀","Huevos y lácteos","tarrina",null,null],[["mantequilla"],"Mantequilla","🧈","Huevos y lácteos","tarrina",null,null],[["nata","crema de leche"],"Nata","🥛","Huevos y lácteos","brick_nata",null,null],[["pollo","pechuga"],"Pollo","🍗","Carnicería","peso_carne",null,null],[["pavo"],"Pavo","🦃","Carnicería","peso_carne",null,null],[["pechuga de pavo","pechugas de pavo"],"Pechuga de pavo","🦃","Carnicería","peso_carne",null,null],[["ternera","vacuno"],"Ternera","🥩","Carnicería","peso_carne",null,null],[["cerdo","lomo de cerdo","cinta de lomo"],"Cerdo","🥩","Carnicería","peso_carne",null,null],[["cordero"],"Cordero","🥩","Carnicería","peso_carne",null,null],[["jamon"],"Jamón","🥓","Carnicería","lonchas",null,null],[["bacon","panceta","guanciale"],"Bacon","🥓","Carnicería","lonchas",null,null],[["salchicha"],"Salchichas","🌭","Carnicería","paquete_ud",null,6],[["morcilla"],"Morcilla","🥩","Carnicería","pieza_emb",null,null],[["chorizo"],"Chorizo","🥩","Carnicería","pieza_emb",null,null],[["carne picada","carne molida"],"Carne picada","🥩","Carnicería","peso_carne",null,null],[["salmon"],"Salmón","🐟","Pescadería","peso_pescado",null,null],[["merluza"],"Merluza","🐟","Pescadería","peso_pescado",null,null],[["bacalao"],"Bacalao","🐟","Pescadería","peso_pescado",null,null],[["atun"],"Atún","🐟","Pescadería","peso_pescado",null,null],[["sardina"],"Sardinas","🐟","Pescadería","peso_pescado",null,null],[["caballa","verdel"],"Caballa","🐟","Pescadería",null,null,null],[["melva"],"Melva","🐟","Pescadería",null,null,null],[["tinta de calamar","tinta de sepia"],"Tinta de calamar","🦑","Pescadería",null,null,null],[["anchoa","boqueron"],"Anchoas","🐟","Pescadería","lata",null,null],[["lubina"],"Lubina","🐟","Pescadería","peso_pescado",null,null],[["dorada"],"Dorada","🐟","Pescadería","peso_pescado",null,null],[["mero"],"Mero","🐟","Pescadería","peso_pescado",null,null],[["trucha"],"Trucha","🐟","Pescadería","peso_pescado",null,null],[["gamba","langostino"],"Gambas","🦐","Pescadería","peso_pescado",null,null],[["almeja"],"Almejas","🦪","Pescadería","peso_pescado",null,null],[["mejillon"],"Mejillones","🦪","Pescadería","malla_marisco",null,null],[["calamar","sepia","chipiron"],"Calamar","🦑","Pescadería","peso_pescado",null,null],[["pulpo"],"Pulpo","🐙","Pescadería","peso_pescado",null,null],[["tomate","cherry","jitomate"],"Tomate","🍅","Frutas y verduras","verdura_ud",120,null],[["puerro"],"Puerro","🥬","Frutas y verduras",null,null,null],[["yuca","mandioca"],"Yuca","🥔","Frutas y verduras",null,null,null],[["haba"],"Habas","🫛","Frutas y verduras",null,null,null],[["aceituna","olivas"],"Aceitunas","🫒","Despensa",null,null,null],[["crema de cacahuete","crema cacahuete","mantequilla de cacahuete","mantequilla cacahuete","mantequilla de mani","crema de mani"],"Crema de cacahuete","🥜","Despensa","bote_basico",null,null],[["cacahuete","mani"],"Cacahuetes","🥜","Despensa","bolsa_secos",null,null],[["maicena","almidon de maiz","fecula"],"Maicena","🌽","Despensa",null,null,null],[["curcuma","comino","pimenton","oregano","albahaca","curry","canela","nuez moscada","eneldo","tomillo","romero"],"Especias","🧂","Despensa","especia",null,null],[["albaricoque seco","orejon","ciruela seca","higo seco","datil"],"Fruta desecada","🍑","Despensa",null,null,null],[["vainilla","esencia de vainilla","extracto de vainilla"],"Vainilla","🍶","Despensa",null,null,null],[["melocoton","durazno","nectarina","paraguayo"],"Melocotón","🍑","Frutas y verduras",null,null,null],[["barrita","barritas de cereales"],"Barritas de cereales","🍫","Despensa",null,null,null],[["cebolla","cebolleta","cebollino"],"Cebolla","🧅","Frutas y verduras","verdura_ud",150,null],[["ajo"],"Ajo","🧄","Frutas y verduras","cabeza_ajo",null,null],[["pimiento"],"Pimiento","🫑","Frutas y verduras","verdura_ud",150,null],[["lechuga","escarola","canonigo","rucula"],"Lechuga/hojas verdes","🥬","Frutas y verduras","bolsa_ensalada",null,null],[["espinaca"],"Espinacas","🥬","Frutas y verduras","bolsa_verdura",null,null],[["calabacin"],"Calabacín","🥒","Frutas y verduras","verdura_ud",250,null],[["berenjena"],"Berenjena","🍆","Frutas y verduras","verdura_ud",250,null],[["zanahoria"],"Zanahoria","🥕","Frutas y verduras","malla_kg",null,null],[["patata"],"Patata","🥔","Frutas y verduras","malla_kg",null,null],[["boniato","camote","batata"],"Boniato","🍠","Frutas y verduras","verdura_ud",250,null],[["aguacate","palta"],"Aguacate","🥑","Frutas y verduras","verdura_ud",200,null],[["champinon","seta","hongo"],"Champiñones/setas","🍄","Frutas y verduras","bandeja_verdura",null,null],[["brocoli"],"Brócoli","🥦","Frutas y verduras","verdura_ud",300,null],[["coliflor"],"Coliflor","🥦","Frutas y verduras","verdura_ud",500,null],[["calabaza"],"Calabaza","🎃","Frutas y verduras","peso_verdura",null,null],[["pepino"],"Pepino","🥒","Frutas y verduras","verdura_ud",200,null],[["limon"],"Limón","🍋","Frutas y verduras","malla_citrico",null,null],[["lima"],"Lima","🍋","Frutas y verduras","verdura_ud",70,null],[["naranja","mandarina"],"Naranja/mandarina","🍊","Frutas y verduras","malla_citrico",null,null],[["manzana"],"Manzana","🍎","Frutas y verduras","fruta_ud",180,null],[["platano","banana"],"Plátano","🍌","Frutas y verduras","fruta_ud",120,null],[["mango"],"Mango","🥭","Frutas y verduras","fruta_ud",300,null],[["fresa","freson"],"Fresas","🍓","Frutas y verduras","tarrina_fruta",null,null],[["frambuesa","arandano","mora","frutos rojos","grosella"],"Frutos rojos","🫐","Frutas y verduras","tarrina_fruta",null,null],[["kiwi"],"Kiwi","🥝","Frutas y verduras","fruta_ud",100,null],[["pera"],"Pera","🍐","Frutas y verduras","fruta_ud",180,null],[["melon"],"Melón","🍈","Frutas y verduras","pieza_grande",null,null],[["pina"],"Piña","🍍","Frutas y verduras","pieza_grande",null,null],[["jengibre"],"Jengibre","🫚","Frutas y verduras","trozo_raiz",null,null],[["guisante"],"Guisantes","🟢","Frutas y verduras","bolsa_legumbre",null,null],[["judia verde","judias verdes"],"Judías verdes","🫛","Frutas y verduras","manojo_verdura",null,null],[["esparrago"],"Espárragos","🌱","Frutas y verduras","manojo_verdura",null,null],[["perejil","cilantro","albahaca","romero","tomillo","laurel","oregano","eneldo","menta","hierbabuena"],"Hierbas aromáticas","🌿","Frutas y verduras","manojo_hierba",null,null],[["lenteja"],"Lentejas","🫘","Legumbres y cereales","bote_legumbre",null,null],[["garbanzo"],"Garbanzos","🫘","Legumbres y cereales","bote_legumbre",null,null],[["alubia","judia blanca","frijol","judion"],"Alubias","🫘","Legumbres y cereales","bote_legumbre",null,null],[["arroz"],"Arroz","🍚","Legumbres y cereales","paquete_seco",null,null],[["quinoa"],"Quinoa","🌾","Legumbres y cereales","paquete_seco",null,null],[["avena"],"Avena","🌾","Legumbres y cereales","paquete_seco",null,null],[["cereales de desayuno","copos de maiz","corn flakes","cereales","cereal"],"Cereales de desayuno","🥣","Legumbres y cereales","paquete_basico",null,null],[["tahini","tahin","pasta de sesamo","pasta de ajonjoli","crema de sesamo"],"Pasta de sésamo (tahini)","🥜","Despensa",null,null,null],[["pasta","espagueti","macarron","fideo","tallarin","penne","fusilli","lasana","canelone","noqui","gnocchi"],"Pasta","🍝","Legumbres y cereales","paquete_seco",null,null],[["fideos de arroz","fideo de arroz","tallarines de arroz"],"Fideos de arroz","🍜","Legumbres y cereales","paquete_seco",null,null],[["fideos konjac","fideo konjac","arroz konjac","konjac","shirataki"],"Konjac","🍜","Legumbres y cereales",null,null,null],[["pan","tostada","hojaldre"],"Pan/tostadas","🍞","Legumbres y cereales","barra_pan",null,null],[["harina"],"Harina","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de almendra","harina de frutos secos","harina frutos secos"],"Harina de almendra","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de garbanzo"],"Harina de garbanzo","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de maiz","harina maiz"],"Harina de maíz","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de avena","harina avena"],"Harina de avena","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de arroz"],"Harina de arroz","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de coco"],"Harina de coco","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de cacahuete"],"Harina de cacahuete","🌾","Legumbres y cereales","paquete_seco",null,null],[["harina de sorgo"],"Harina de sorgo","🌾","Legumbres y cereales","paquete_seco",null,null],[["cuscus"],"Cuscús","🌾","Legumbres y cereales","paquete_seco",null,null],[["tofu"],"Tofu","🌱","Legumbres y cereales","bloque",null,null],[["heura","chorizo vegano"],"Heura","🌱","Legumbres y cereales",null,null,null],[["seitan"],"Seitán","🌱","Legumbres y cereales",null,null,null],[["surimi","palitos de surimi","gula"],"Surimi","🐟","Pescadería",null,null,null],[["soja","soya"],"Soja","🌱","Legumbres y cereales","botella",null,null],[["soja texturizada","soja seca","proteina de soja texturizada"],"Soja texturizada","🌱","Legumbres y cereales","paquete_seco",null,null],[["hummus"],"Hummus","🫘","Legumbres y cereales","tarrina",null,null],[["falafel"],"Falafel","🧆","Legumbres y cereales","paquete_basico",null,null],[["aceite","aove"],"Aceite de oliva","🫒","Despensa","botella",null,null],[["maiz","choclo","elote"],"Maíz","🌽","Despensa",null,null,null],[["papaya"],"Papaya","🥭","Frutas y verduras",null,null,null],[["sal"],"Sal","🧂","Despensa","paquete_basico",null,null],[["pimienta"],"Pimienta","🧂","Despensa","especia",null,null],[["vinagre"],"Vinagre","🍶","Despensa","botella",null,null],[["azucar"],"Azúcar","🍬","Despensa","paquete_basico",null,null],[["edulcorante","estevia","sacarina"],"Edulcorante","🍬","Despensa","paquete_basico",null,null],[["miel"],"Miel","🍯","Despensa","bote_basico",null,null],[["sirope de agave","jarabe de agave","agave"],"Sirope de agave","🍯","Despensa","bote_basico",null,null],[["cacao puro en polvo","cacao puro","cacao en polvo","cacao desgrasado","cacao"],"Cacao en polvo","🍫","Despensa","bote_basico",null,null],[["cacao soluble"],"Cacao soluble","🍫","Despensa","bote_basico",null,null],[["chocolate","cocoa","nocilla","nibs de cacao"],"Chocolate/cacao","🍫","Despensa","tableta",null,null],[["ketchup zero","ketchup","catsup"],"Ketchup","🍅","Despensa","bote_basico",null,null],[["nuez","nueces","almendra","pistacho","anacardo","avellana","frutos secos","pasa","uva pasa","ciruela pasa","semillas","pinon","pinones"],"Frutos secos","🥜","Despensa","bolsa_secos",null,null],[["semilla de lino","linaza"],"Lino","🌰","Despensa","paquete_basico",null,null],[["semilla de anis"],"Anís","🌰","Despensa","especia",null,null],[["semilla de cilantro"],"Semilla de cilantro","🌰","Despensa","especia",null,null],[["chia","semillas de chia","semilla de chia"],"Chía","🌰","Despensa","paquete_basico",null,null],[["sesamo","semillas de sesamo","semilla de sesamo"],"Sésamo","🌰","Despensa","paquete_basico",null,null],[["semilla"],"Semillas","🌰","Despensa","paquete_basico",null,null],[["caldo"],"Caldo","🥣","Despensa","brick_caldo",null,null],[["vino"],"Vino","🍷","Despensa","botella",null,null],[["mermelada"],"Mermelada","🍓","Despensa","bote_basico",null,null],[["mostaza"],"Mostaza","🟡","Despensa","bote_basico",null,null],[["curry","pimenton","comino","azafran","canela","cayena","especias","clavo"],"Especias","🌶️","Despensa","especia",null,null],[["coco"],"Coco","🥥","Despensa","paquete_basico",null,null],[["gelatina"],"Gelatina","🍮","Despensa","paquete_basico",null,null],[["levadura","bicarbonato","polvo de hornear","polvo hornear","polvo para hornear"],"Levadura/bicarbonato","🧁","Despensa","paquete_basico",null,null],[["levadura nutricional","levadura de cerveza"],"Levadura nutricional","🧂","Despensa","paquete_basico",null,null],[["rape"],"Rape","🐟","Pescadería",null,null,null],[["lenguado"],"Lenguado","🐟","Pescadería",null,null,null],[["marisco"],"Marisco variado","🦐","Pescadería",null,null,null],[["pescado"],"Pescado","🐟","Pescadería",null,null,null],[["conejo"],"Conejo","🍖","Carnicería",null,null,null],[["mortadela"],"Mortadela","🥓","Carnicería",null,null,null],[["apio"],"Apio","🥬","Frutas y verduras",null,null,null],[["acelga"],"Acelgas","🥬","Frutas y verduras",null,null,null],[["alcachofa"],"Alcachofas","🌿","Frutas y verduras",null,null,null],[["berro"],"Berros","🥬","Frutas y verduras",null,null,null],[["endibia","endivia"],"Endibias","🥬","Frutas y verduras",null,null,null],[["hinojo"],"Hinojo","🌿","Frutas y verduras",null,null,null],[["germinado","soja germinada","brotes de soja"],"Germinados","🌱","Frutas y verduras",null,null,null],[["guindilla"],"Guindilla","🌶️","Frutas y verduras",null,null,null],[["jalapeno","chile"],"Chile/jalapeño","🌶️","Frutas y verduras",null,null,null],[["col rizada","repollo","berza","lombarda","kale","col"],"Col/repollo","🥬","Frutas y verduras",null,null,null],[["granada"],"Granada","🔴","Frutas y verduras",null,null,null],[["higo"],"Higos","🟣","Frutas y verduras",null,null,null],[["sandia"],"Sandía","🍉","Frutas y verduras",null,null,null],[["menestra"],"Menestra de verduras","🥗","Frutas y verduras",null,null,null],[["chalota"],"Chalotas","🧅","Frutas y verduras",null,null,null],[["ajete"],"Ajetes","🧄","Frutas y verduras",null,null,null],[["ricotta","ricota","mascarpone","cottage"],"Queso fresco (ricotta/cottage)","🧀","Huevos y lácteos",null,null,null],[["cuajada"],"Cuajada","🥛","Huevos y lácteos",null,null,null],[["natillas","natilla"],"Natillas","🍮","Huevos y lácteos",null,null,null],[["bebida vegetal","bebida de avena","leche vegetal","bebida a base de almendra","bebida de almendra","bebida de soja","bebida soja","leche de soja","leche de almendra","leche de avena","preparado de soja","bebida de coco","bebida de arroz"],"Bebida vegetal","🥛","Huevos y lácteos","liquido_l",null,null],[["leche de coco"],"Leche de coco","🥥","Despensa","liquido_l",null,null],[["galleta"],"Galletas","🍪","Despensa",null,null,null],[["tortilla de trigo","tortillas de trigo","tortilla de maiz","tostada de maiz","tostadas de maiz"],"Tortillas/wraps","🌯","Legumbres y cereales",null,null,null],[["oblea"],"Obleas","🥟","Legumbres y cereales",null,null,null],[["focaccia"],"Focaccia","🍞","Legumbres y cereales",null,null,null],[["judias pintas","judia pinta","alubia pinta","frijol pinto"],"Alubias pintas","🫘","Legumbres y cereales",null,null,null],[["proteina en polvo","proteina de suero","proteina aislada","whey","caseina"],"Proteína en polvo","🥤","Despensa",null,null,null],[["bechamel"],"Bechamel","🥫","Despensa",null,null,null],[["mayonesa"],"Mayonesa","🥫","Despensa",null,null,null],[["pesto"],"Pesto","🥫","Despensa",null,null,null],[["vinagreta"],"Vinagreta","🥫","Despensa",null,null,null],[["alcaparra"],"Alcaparras","🫒","Despensa",null,null,null],[["palmito"],"Palmitos","🥫","Despensa",null,null,null],[["miso"],"Miso","🍜","Despensa",null,null,null],[["pipas de girasol","pipa de girasol","semilla de girasol"],"Pipas de girasol","🌻","Despensa",null,null,null],[["pipas de calabaza","pipa de calabaza","semilla de calabaza"],"Pipas de calabaza","🎃","Despensa",null,null,null],[["margarina"],"Margarina","🧈","Despensa",null,null,null],[["pepinillo"],"Pepinillos","🥒","Despensa",null,null,null],[["helado"],"Helado","🍨","Despensa",null,null,null],[["licor"],"Licor","🍸","Despensa",null,null,null],[["pate de higado","pate"],"Paté","🥫","Despensa",null,null,null]];

// Matching idéntico al script: gana la coincidencia más a la IZQUIERDA del texto
// y, a igual posición, la clave más LARGA. Tolera plurales (almendra→almendras).
const _canonMatch=(txt)=>{
  const t=txt.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  let mejor=null,mPos=1e9,mLen=-1;
  for(const e of _CANON){
    for(const c of e[0]){
      const m=t.match(new RegExp("\\b"+c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?:es|s)?\\b"));
      if(!m) continue;
      const pos=m.index, ln=m[0].length;
      if(pos<mPos||(pos===mPos&&ln>mLen)){ mejor=e; mPos=pos; mLen=ln; }
    }
  }
  return mejor;
};
// Porte fiel de formato_compra_realista (badges cortos: el nombre ya va a la izquierda)
export function _fmtCompra(e, c){
  const tipo=e[4], pud=e[5], paq=e[6]||6;
  const g=(c.g||0)+((pud&&c.ud)?c.ud*pud:0), ml=c.ml||0, ud=c.ud||0, cda=c.cda||0, cdta=c.cdta||0;
  const rk=(gr,paso)=>{const kg=Math.max(paso,Math.ceil(gr/paso)*paso);return kg>=1000?`${Math.round(kg/100)/10} kg`.replace(".",","):`${kg} g`;};
  if(["peso_carne","peso_pescado","peso_verdura","peso_queso"].includes(tipo)){
    const gr=g>0?g:(ud?ud*150:250);
    const env={peso_carne:"bandeja ",peso_pescado:"",peso_verdura:"",peso_queso:"cuña "}[tipo];
    return `${env}~${rk(gr,tipo.includes("carne")||tipo.includes("pescado")?500:250)}`;
  }
  if(tipo==="lonchas") return "1 paquete";
  if(tipo==="pieza_emb") return "1 pieza";
  if(tipo==="paquete_ud"){ const n=Math.max(1,Math.ceil(ud||1)); return n<=paq?"1 paquete":`${Math.ceil(n/paq)} paquetes`; }
  if(tipo==="lata"){ const n=Math.max(1,Math.ceil(ud||1)); return n>1?`${n} latas`:"1 lata"; }
  if(tipo==="malla_marisco") return "1 malla";
  if(tipo==="verdura_ud"||tipo==="fruta_ud"){
    const n=Math.max(1, Math.ceil((ud||0)+((c.g||0)/(pud||150))));
    return `${n} ud`;
  }
  if(tipo==="cabeza_ajo") return "1 cabeza";
  if(tipo==="bolsa_ensalada"||tipo==="bolsa_verdura"||tipo==="bolsa_legumbre"||tipo==="bolsa_secos") return "1 bolsa";
  if(tipo==="bandeja_verdura") return "1 bandeja";
  if(tipo==="malla_kg") return `1 malla (~${rk(g>0?g:500,500)})`;
  if(tipo==="malla_citrico"){ const n=ud?Math.ceil(ud):Math.max(2,Math.round(g/180)); return `1 malla (~${Math.max(n,4)} ud)`; }
  if(tipo==="tarrina_fruta"||tipo==="tarrina") return "1 tarrina";
  if(tipo==="pieza_grande") return "1 ud";
  if(tipo==="trozo_raiz") return "1 trozo";
  if(tipo==="manojo_verdura") return "1 manojo";
  if(tipo==="manojo_hierba") return "1 manojo o bote seco";
  if(tipo==="docena"){
    const n=ud?Math.ceil(ud):Math.max(2,Math.round(g/55));
    if(n<=6) return "½ docena"; if(n<=12) return "1 docena"; return `${Math.ceil(n/12)} docenas`;
  }
  if(tipo==="liquido_l"){
    let tot=ml+(g||0)+cda*15+cdta*5; if(tot<=0)tot=500;   // muchas recetas dan leche en g≈ml
    const L=Math.max(1,Math.ceil(tot/1000));
    return L>1?`${L} L`:"1 brick (1 L)";
  }
  if(tipo==="pack_yogur"){ const n=ud?Math.ceil(ud):4; return `1 pack (${Math.max(n,4)} ud)`; }
  if(tipo==="brick_nata"||tipo==="brick_bebida"||tipo==="brick_caldo") return "1 brick";
  if(tipo==="botella") return "1 botella";
  if(tipo==="bote_legumbre"){ const n=ud?Math.max(1,Math.ceil(ud)):(g?Math.max(1,Math.ceil(g/400)):1); return n>1?`${n} botes`:"1 bote"; }
  if(tipo==="paquete_basico"||tipo==="paquete_seco") return "1 paquete";
  if(tipo==="bote_basico"||tipo==="especia") return "1 bote";
  if(tipo==="tableta") return "1 tableta";
  if(tipo==="bloque") return "1 bloque";
  if(tipo==="barra_pan") return "1 barra";
  // Sin formato configurado: aproximación redondeada
  if(g>0) return `~${rk(g,100)}`;
  if(ud>0) return `×${Math.ceil(ud)}`;
  if(cda||cdta) return `${cda||cdta} ${cda?"cda":"cdta"}`;
  return "al gusto";
}
// ─── Alimentos rechazados (GENERADO desde _RECHAZO_EXPANSION del script) ─────
// El cambio de receta con gemas debe respetar los rechazos/alergias igual que
// la generación: sin esto, un paciente que rechaza pescado podía traerse un
// salmón con un cambio (fuga detectada jul-2026, casos Joselyn/Virginia).
// NO editar a mano: regenerar con `py exportar_canon_app.py --rech --escribir` (Drive, 07. App GBH)
// si cambia _RECHAZO_EXPANSION; `--rech --comprobar` dice si esta línea sigue al día (PEND-2026-306).
const _RECH_EXP={"pescado":["abadejo","anchoa","anguila","atun","bacalao","besugo","bonito","boqueron","caballa","dorada","emperador","gulas","huevas","jurel","lenguado","lubina","merluza","mero","mojama","palitos de cangrejo","palitos de mar","palometa","panga","perca","pescadilla","pescado","pez espada","rape","rodaballo","salmon","salmonete","sardina","surimi","tilapia","trucha","ventresca"],"pescados":["abadejo","anchoa","anguila","atun","bacalao","besugo","bonito","boqueron","caballa","dorada","emperador","gulas","huevas","jurel","lenguado","lubina","merluza","mero","mojama","palitos de cangrejo","palitos de mar","palometa","panga","perca","pescadilla","pescado","pez espada","rape","rodaballo","salmon","salmonete","sardina","surimi","tilapia","trucha","ventresca"],"marisco":["almeja","berberecho","bogavante","calamar","cangrejo","carabinero","centollo","chipiron","chirla","cigala","coquina","gamba","langosta","langostino","marisco","mejillon","navaja","necora","ostra","percebe","pulpo","quisquilla","sepia","vieira","zamburina"],"mariscos":["almeja","berberecho","bogavante","calamar","cangrejo","carabinero","centollo","chipiron","chirla","cigala","coquina","gamba","langosta","langostino","marisco","mejillon","navaja","necora","ostra","percebe","pulpo","quisquilla","sepia","vieira","zamburina"],"carne":["albondiga","bacon","beicon","buey","butifarra","carne","carrillada","cerdo","chorizo","chuleta","codillo","conejo","contramuslo","cordero","costilla","embutido","entrecot","fiambre","hamburguesa","jamon","lomo","longaniza","morcilla","mortadela","muslo","panceta","pato","pavo","pechuga","pollo","presa","rabo","salami","salchicha","salchichon","solomillo","ternera","tocino","vaca","vacuno"],"carnes":["albondiga","bacon","beicon","buey","butifarra","carne","carrillada","cerdo","chorizo","chuleta","codillo","conejo","contramuslo","cordero","costilla","embutido","entrecot","fiambre","hamburguesa","jamon","lomo","longaniza","morcilla","mortadela","muslo","panceta","pato","pavo","pechuga","pollo","presa","rabo","salami","salchicha","salchichon","solomillo","ternera","tocino","vaca","vacuno"],"huevo":["clara","flan","frittata","huevo","mayonesa","merengue","quiche","revuelto","tortilla espanola","tortilla francesa","yema"],"huevos":["clara","flan","frittata","huevo","mayonesa","merengue","quiche","revuelto","tortilla espanola","tortilla francesa","yema"],"lacteo":["bechamel","burgos","cheddar","cottage","cuajada","emmental","feta","gouda","helado","kefir","lacteo","leche","mantequilla","mascarpone","mozzarella","nata","natillas","parmesano","queso","queso crema","queso fresco","requeson","ricotta","yogur","yogurt"],"lacteos":["bechamel","burgos","cheddar","cottage","cuajada","emmental","feta","gouda","helado","kefir","lacteo","leche","mantequilla","mascarpone","mozzarella","nata","natillas","parmesano","queso","queso crema","queso fresco","requeson","ricotta","yogur","yogurt"],"lactosa":["bechamel","burgos","cheddar","cottage","cuajada","emmental","feta","gouda","helado","kefir","lacteo","leche","mantequilla","mascarpone","mozzarella","nata","natillas","parmesano","queso","queso crema","queso fresco","requeson","ricotta","yogur","yogurt"],"gluten":["baguette","biscote","bizcocho","bocadillo","canelon","cebada","centeno","colines","cous cous","crepe","croqueta","cuscus","empanada","empanadilla","espagueti","fideo","focaccia","galleta","gluten","gnocchi","gofre","harina","hojaldre","lasana","macarron","magdalena","masa","noodles","noquis","pan","pan rallado","pasta","picos","pizza","raviolis","rebozado","seitan","tallarin","tostada","trigo","wrap"],"trigo":["baguette","biscote","bizcocho","bocadillo","canelon","cebada","centeno","colines","cous cous","crepe","croqueta","cuscus","empanada","empanadilla","espagueti","fideo","focaccia","galleta","gluten","gnocchi","gofre","harina","hojaldre","lasana","macarron","magdalena","masa","noodles","noquis","pan","pan rallado","pasta","picos","pizza","raviolis","rebozado","seitan","tallarin","tostada","trigo","wrap"],"fruto seco":["almendra","anacardo","avellana","cacahuete","castana","fruto seco","frutos secos","macadamia","mani","nueces","nuez","pecana","pinon","pistacho"],"frutos secos":["almendra","anacardo","avellana","cacahuete","castana","fruto seco","frutos secos","macadamia","mani","nueces","nuez","pecana","pinon","pistacho"],"frutoseco":["almendra","anacardo","avellana","cacahuete","castana","fruto seco","frutos secos","macadamia","mani","nueces","nuez","pecana","pinon","pistacho"],"soja":["edamame","miso","soja","soja texturizada","tempeh","tofu"],"legumbre":["alubia","frijol","garbanzo","haba","hummus","humus","judia blanca","judion","legumbre","lenteja"],"legumbres":["alubia","frijol","garbanzo","haba","hummus","humus","judia blanca","judion","legumbre","lenteja"],"garbanzo":["garbanzo","hummus","humus"],"garbanzos":["garbanzo","hummus","humus"],"fruta":["albaricoque","arandano","cereza","ciruela","frambuesa","fresa","fruta","granada","higo","kiwi","macedonia","mandarina","mango","manzana","melocoton","melon","naranja","papaya","pera","pina","platano","sandia","uva"],"frutas":["albaricoque","arandano","cereza","ciruela","frambuesa","fresa","fruta","granada","higo","kiwi","macedonia","mandarina","mango","manzana","melocoton","melon","naranja","papaya","pera","pina","platano","sandia","uva"],"casqueria":["callos","casqueria","higado","molleja","rinon","sesos"],"conserva":["conserva","lata"],"conservas":["conserva","lata"],"baina":["judia verde","vaina"],"bainas":["judia verde","vaina"],"vinagrillo":["encurtido","pepinillo","vinagre"],"vinagrillos":["encurtido","pepinillo","vinagre"],"col":["berza","col","coliflor","kale","lombarda","repollo"],"coles":["berza","col","coliflor","kale","lombarda","repollo"]};
const _RECH_STOP=new Set(["los","las","que","con","por","del","una","uno","este","esta","como","muy","para","the","and","alimentos","alimento","comida","comidas","ningun","ninguna","nada","tipo","tipos"]);
const _RECH_TOMA_SIN=/\b(desayuno|almuerzo|comida|merienda|cena)s?\s+sin\s+([a-zñ ]+?)\s*(?=[,.;\n]|$)/g;
export function interpretarRechazados(notas){
  const pref={terms:new Set(), tipos:new Set()};
  const t=String(notas||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(!t) return pref;
  const pats=[/rechazad[oa]s?\s*:?\s*([^\n.]*)/g,/alergi[ao]s?\s*:?\s*([^\n.]*)/g,
              /no me gustan?\s*:?\s*([^\n.]*)/g,/no le gustan?\s*:?\s*([^\n.]*)/g,
              /no tolero\s*:?\s*([^\n.]*)/g,/no come\s*:?\s*([^\n.]*)/g];
  for(const pat of pats){
    let m;
    while((m=pat.exec(t))!==null){
      // «desayuno sin huevo» dentro de los rechazados es un veto de ESA toma, no del huevo en todo el plan
      // ni de la palabra «desayuno» (PEND-2026-417, anexo 13 de MAESTRO-2026-1685). La toma la vigila el
      // servidor (rechazados_toma en interpretar_notas, misma expresión); aquí se quita antes de partir.
      const seg=(m[1]||"").replace(pat===pats[0]?_RECH_TOMA_SIN:/$^/g," ");
      if(/\bpescados?\b/.test(seg)) pref.tipos.add("Pescado");
      if(/\bcarnes?\b/.test(seg))   pref.tipos.add("Carne");
      for(const k in _RECH_EXP){
        if(new RegExp("\\b"+k+"\\b").test(seg)) for(const v of _RECH_EXP[k]) pref.terms.add(v);
      }
      for(const tr of seg.split(/[,;]|\sy\s|\se\s/)){
        const pals=tr.trim().split(/\s+/).filter(p=>p&&p.length>=3&&!_RECH_STOP.has(p));
        if(!pals.length) continue;
        const cand=pals[0].replace(/[.:]+$/,"");
        if(cand.length>=3&&!_RECH_STOP.has(cand)){
          if(_RECH_EXP[cand]) for(const v of _RECH_EXP[cand]) pref.terms.add(v);
          else pref.terms.add(cand);
        }
      }
    }
  }
  return pref;
}
export function recetaRechazadaJS(rec, pref){
  if(!pref||(!pref.terms.size&&!pref.tipos.size)) return false;
  if(pref.tipos.has(String(rec.tipo||rec.Tipo||""))) return true;
  const txt=String((rec.nombre||rec.nombre_receta||"")+" "+(rec.ingredientes||""))
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  for(const r of pref.terms){
    let raiz=r, sufijo="(s|es)?";
    // «guisantes» → raíz «guisant»: el singular «guisante» también veta (MAESTRO-2026-1119)
    if(raiz.endsWith("es")&&raiz.length>4){ raiz=raiz.slice(0,-2); sufijo="(e|es|s)?"; }
    else if(raiz.endsWith("s")&&raiz.length>3) raiz=raiz.slice(0,-1);
    if(new RegExp("\\b"+raiz.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+sufijo+"\\b").test(txt)) return true;
  }
  return false;
}
const _RX_AGUA=/^\s*[\d.,\u00bd\u00bc\u00be\u2153\u2154\u215b ]*\s*(vasos?|tazas?|ml|l|litros?)?\s*(de\s+)?(agua|hielo|cubitos\s+de\s+hielo)(\s+(fr[i\u00ed]a|caliente|tibia|mineral|con\s+gas|hirviendo|filtrada))?\s*(\([^)]*\))?\s*$/i;
const _KEY_STRIP=/\b(crud[oa]s?|fresc[oa]s?|tostad[oa]s?|pelad[oa]s?|picad[oa]s?|trocead[oa]s?|laminad[oa]s?|cortad[oa]s?(\s+en\s+\w+)?|en\s+dados|en\s+rodajas|en\s+tiras|en\s+juliana|en\s+trozos|sin\s+sal|sin\s+piel|sin\s+hueso|sin\s+espinas?|deshuesad[oa]s?|escurrid[oa]s?)\b/gi;
// ── Parser de ingredientes · ÚNICO en la app ────────────────────────────────
// Lo usan la lista de la compra y el modo "cocinar para los dos". Si algún día
// hay dos parsers, la receta y la lista empezarán a decir cosas distintas y
// nadie lo detectará hasta que lo sufra un paciente.
const _nrmIng = s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
// Clave canónica ligera: sin tildes, sin descriptores de ESTADO que no cambian
// el producto (tostado, crudo, pelado, cortes…) y en singular. Así "25 g
// almendras" y "30 g almendra tostada" son UNA fila. Los descriptores que SÍ
// cambian el producto (frito, ahumado, en conserva, en polvo…) se conservan.
function claveIngredienteJS(nombre){
  let k=_nrmIng(nombre).replace(_KEY_STRIP," ").replace(/\b(y|o|e|u)\b/g," ")
                       .replace(/\s+/g," ").trim();
  return k.split(" ").map(w=>w.length>3&&w.endsWith("s")?w.slice(0,-1):w).join(" ");
}
// Trocea un texto de ingredientes respetando paréntesis y pegando al anterior
// los fragmentos que solo lo describen ("…, crudo").
function segmentarIngredientesJS(texto){
  const segs=[];
  for(const raw of String(texto||"").split(/[,;](?![^(]*\))/)){
    const s=raw.trim(); if(!s) continue;
    if(segs.length&&_DESC_SEG.test(s)) segs[segs.length-1]+=" "+s; else segs.push(s);
  }
  return segs;
}
// Cantidades escritas como rango → punto medio, el mismo criterio que el coste del
// PDF (`_RX_RANGO` en gbh_precios.py): "100-150 g de lentejas" → "125 g de lentejas",
// "1 o 2 huevos" → "1.5 huevos". Sin esto se leía «100» sin unidad → 100 unidades, y
// el tabulé salía a 30,42 € (25-dic-2026). Solo se usa para CALCULAR: el texto que ve
// el paciente no se toca. El peso del paréntesis cuenta si delante no hay otro peso
// ("60-80 g de arroz (200-300 g cocido)" son 70 g) y no es "cada una".
const _RANGO="(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*|\\s+[aoó]\\s+)(\\d+(?:[.,]\\d+)?)(?![\\d.,]*\\s*%)";
const _RX_RANGO_INI=new RegExp("^\\s*"+_RANGO,"i");
const _RX_RANGO_PAR=new RegExp("\\("+_RANGO+"(?=\\s*(?:g|gr|gramos|ml|cl|kg|l)\\b(?![^)]*\\bcada\\b))","i");
const _RX_PESO_INI=/^\s*\d+(?:[.,]\d+)?\s*(?:g|gr|gramos|ml|cl|kg|l)\b/i;
function _medioRango(s){
  const medio=(m,a,b)=>{ const x=parseFloat(a.replace(",",".")), y=parseFloat(b.replace(",","."));
    return y>x ? String(Math.round((x+y)*500)/1000) : null; };
  const t=s.replace(_RX_RANGO_INI,(m,a,b)=>medio(m,a,b)??m);
  return _RX_PESO_INI.test(t) ? t : t.replace(_RX_RANGO_PAR,(m,a,b)=>{ const v=medio(m,a,b); return v==null?m:"("+v; });
}
// Parsea UN segmento. Devuelve dos vistas del mismo dato:
//  · compra  (cant/uni/tipo): la del carrito — el peso del paréntesis MANDA
//    sobre la medida casera ("0.5 taza (45 g) avena" → 45 g).
//  · cocina  (cantLibre/uniLibre + pesoParen): conserva las dos cifras por
//    separado para poder reescribir el segmento sin deformarlo.
function parsearIngredienteJS(seg){
  const s=_medioRango(_normFrac(seg));
  const mp=s.match(/\((\d+(?:[.,]\d+)?)\s*(g|gr|gramos|ml|cl|kg|l)\b[^)]*\)/i);
  let resto=s.replace(/\([^)]*\)/g," ").replace(/\s+/g," ").trim();
  let cant=null, uni="", tipo="";
  const mnum=resto.match(/^(\d+(?:[.,]\d+)?)\s*/);
  if(mnum){ cant=parseFloat(mnum[1].replace(",",".")); resto=resto.slice(mnum[0].length); }
  for(const [rx,u,tp] of _UNIDADES){
    const mu=resto.match(rx);
    if(mu){ uni=u; tipo=tp; resto=resto.slice(mu[0].length).trim(); break; }
  }
  resto=resto.replace(/^de\s+/i,"").replace(/^del\s+/i,"").trim()
             .replace(/\s*,\s*/g," ").replace(/[.,;\s]+$/,"");
  // vista "cocina": la cantidad de delante y la del paréntesis, sin mezclarlas
  const cantLibre=cant, uniLibre=uni, tipoLibre=tipo;
  let pesoParen=null, uniParen="";
  if(mp){
    pesoParen=parseFloat(mp[1].replace(",",".")); uniParen=mp[2].toLowerCase();
    if(uniParen==="gr"||uniParen==="gramos") uniParen="g";
    cant=pesoParen; uni=uniParen; tipo="peso";
  }
  if(tipo==="peso"){
    if(uni==="kg"){cant*=1000;uni="g";} if(uni==="l"){cant*=1000;uni="ml";} if(uni==="cl"){cant*=10;uni="ml";}
  }
  const nombre=(resto||seg.trim()).replace(/[()]/g," ").replace(/\s+/g," ").trim();
  return {seg, s, nombre, cant, uni, tipo, mp,
          cantLibre, uniLibre, tipoLibre, pesoParen, uniParen,
          esAgua:_RX_AGUA.test(s)};
}
// Acepta UNO o DOS planes semanales. Con dos, la fusión por claveIngredienteJS
// + `partes` ya hace el trabajo: no hay lógica nueva, solo se le dan dos planes
// en vez de uno. Es literalmente el mismo carrito con el doble de recetas.
export function agregarListaCompra(planJ, planB){
  const planes=[planJ,planB].filter(Boolean);
  if(!planes.length) return [];
  const nrm=_nrmIng;
  // items: clave = SOLO el nombre normalizado → el mismo ingrediente expresado en
  // unidades distintas entre recetas ("120 g requesón" + "¼ tarrina requesón") se
  // FUSIONA en una fila; dentro, sus cantidades se sub-agregan en `partes` por
  // unidad y el badge las muestra combinadas: "120 g + 1 tarrina".
  const mapa=new Map();
  const claveNombre=claveIngredienteJS;
  const meter=(nombre, parte)=>{
    const key = parte.tipo==="desp" ? "desp|"+nombre : (claveNombre(nombre)||nrm(nombre));
    let item=mapa.get(key);
    if(!item){ item={key,nombre,tipo:parte.tipo,partes:[]}; mapa.set(key,item); }
    else if(nombre.length<item.nombre.length){ item.nombre=nombre; }  // nombre más corto = más genérico
    const pk = parte.tipo+"|"+(parte.uni||"");
    const prev=item.partes.find(p=>p._pk===pk);
    if(prev){ prev.cant=(prev.cant||0)+(parte.cant||0); prev.veces=(prev.veces||0)+(parte.veces||0); }
    else item.partes.push({_pk:pk,...parte});
  };
  for(const P of planes)
  for(const tm of PLAN_TOMAS){
    const celdas=P[tm]; if(!celdas) continue;
    for(let d=1; d<=7; d++){
      const ing=celdas[String(d)]?.Ingredientes; if(!ing) continue;
      for(const seg of segmentarIngredientesJS(ing)){
        const P=parsearIngredienteJS(seg);
        if(P.esAgua) continue;   // el agua no se compra ("0.2 vaso de agua (40 g)")
        const {nombre, cant, uni, tipo, mp}=P;
        if(!nombre) continue;
        // ── Camino canónico: mismo diccionario y formatos comerciales que el PDF ──
        // "Vale más comprar una unidad comercial, aunque sobre, que ajustar por
        // gramos" — se acumulan g/ml/ud/cda y el badge sale de _fmtCompra.
        const can=_canonMatch(seg);
        if(can){
          const key="can|"+can[1];
          let item=mapa.get(key);
          if(!item){ item={key,nombre:can[2]+" "+can[1],sortName:can[1],cat:can[3],entry:can,c:{}}; mapa.set(key,item); }
          const c=item.c;
          if(mp||tipo==="peso"){ const ku=(uni==="ml")?"ml":"g"; c[ku]=(c[ku]||0)+(cant||0); }
          else if(tipo==="med"){ c[uni]=(c[uni]||0)+(cant||0); }
          else if(tipo==="cont"||tipo==="ud"||(cant!=null&&!tipo)){ c.ud=(c.ud||0)+(cant||0); }  // "2 tomate" sin unidad = contable
          else if(tipo==="sub"){ c.sub=(c.sub||0)+(cant||0); }   // rodajas/lonchas: no son unidades enteras
          continue;
        }
        const desp=_DESPENSA.find(([rx])=>rx.test(nombre));
        if(desp){ meter(desp[1],{tipo:"desp",compra:desp[2],veces:1}); continue; }
        if(cant==null){ meter(nombre,{tipo:"veces",veces:1}); continue; }
        if(tipo==="peso"||tipo==="med"){ meter(nombre,{tipo,uni,cant}); continue; }
        if(tipo==="cont"){ meter(nombre,{tipo,uni,cant}); continue; }
        if(tipo==="sub"){ meter(nombre,{tipo:"ud",cant:1}); continue; }   // sin canónico: 1 ud cubre
        meter(nombre,{tipo:"ud",cant});   // contable ("1 cebolla")
      }
    }
  }
  // Orden de partes dentro de cada fila: peso primero, luego envases, medidas, ud
  const rango={peso:0,cont:1,med:2,ud:3,veces:4,desp:5};
  const items=[...mapa.values()];
  for(const it of items) if(it.partes) it.partes.sort((a,b)=>(rango[a.tipo]??9)-(rango[b.tipo]??9));
  const esDesp=(x)=>x.tipo==="desp"||x.cat==="Despensa";
  const alfa=(a,b)=>(a.sortName||a.nombre).localeCompare(b.sortName||b.nombre,"es");
  return items.filter(x=>!esDesp(x)).sort(alfa).concat(items.filter(esDesp).sort(alfa));
}

// ─── Precios de ingredientes (GENERADO desde GBH_Precios_Ingredientes.xlsx) ───
// NO editar a mano: regenerar con `py gbh_precios.py --js` si cambia el Excel.
// Formato: nombre canónico → [€/kg, g por unidad, g si «al gusto»].
const _PRECIOS_ING={"Aceite de oliva":[6,10,10],"Aceitunas":[5,10,12],"Acelgas":[2.2,150,0],"Aguacate":[5.5,150,65],"Ajetes":[8,15,0],"Ajo":[4.5,5,5],"Alcachofas":[3.5,120,0],"Alcaparras":[12,5,0],"Almejas":[9,10,0],"Alubias":[2.5,120,0],"Alubias pintas":[2.5,120,0],"Anchoas":[25,10,0],"Anís":[25,10,3],"Apio":[2,50,50],"Arroz":[1.6,80,70],"Atún":[12,60,0],"Avena":[2.2,40,0],"Azúcar":[1.1,10,0],"Bacalao":[15,150,0],"Bacon":[8.5,15,0],"Barritas de cereales":[8,25,0],"Bebida vegetal":[1.3,1000,100],"Bechamel":[3,50,0],"Berenjena":[1.3,250,0],"Berros":[12,20,0],"Boniato":[2,250,0],"Brócoli":[2.5,400,150],"Caballa":[12,60,0],"Cacahuetes":[7,15,10],"Cacao en polvo":[12,10,16],"Cacao soluble":[12,10,16],"Calabacín":[2,300,150],"Calabaza":[1.5,400,100],"Calamar":[13,150,100],"Caldo":[1.2,250,100],"Carne picada":[8,125,0],"Cebolla":[1.5,150,40],"Cerdo":[7.5,150,0],"Chalotas":[4,30,0],"Champiñones/setas":[3.5,20,120],"Chile/jalapeño":[6,15,2],"Chocolate/cacao":[12,10,16],"Chorizo":[10,30,50],"Chía":[8,10,3],"Cinta de lomo":[6.5,150,0],"Coco":[7,10,23],"Col/repollo":[1.5,800,100],"Coliflor":[2.2,800,0],"Conejo":[8.5,1200,0],"Cordero":[17,150,0],"Crema de cacahuete":[7,15,10],"Crema ácida":[5,10,0],"Cuajada":[3.5,125,0],"Cuscús":[2.5,60,0],"Dorada":[11,180,0],"Edulcorante":[15,2,1],"Endibias":[4,80,0],"Especias":[25,3,1],"Espinacas":[4.5,150,50],"Espárragos":[5,20,100],"Falafel":[6.5,60,0],"Fideos de arroz":[1.6,80,72],"Focaccia":[6,120,120],"Fresas":[4,15,90],"Fruta desecada":[8,10,0],"Frutos rojos":[9,10,40],"Frutos secos":[13,15,20],"Galletas":[4.5,15,0],"Gambas":[15,15,0],"Garbanzos":[2.5,120,80],"Gelatina":[15,10,0],"Germinados":[15,10,5],"Granada":[3,250,0],"Guindilla":[6,3,1],"Guisantes":[2.5,100,60],"Habas":[3,100,0],"Harina":[0.9,15,50],"Harina de almendra":[0.9,15,50],"Harina de arroz":[0.9,15,50],"Harina de avena":[0.9,15,50],"Harina de cacahuete":[0.9,15,50],"Harina de coco":[0.9,15,50],"Harina de garbanzo":[0.9,15,50],"Harina de maíz":[0.9,15,50],"Harina de sorgo":[0.9,15,50],"Helado":[5,60,0],"Heura":[12,90,0],"Hierbas aromáticas":[25,5,2],"Higos":[6,40,0],"Hinojo":[3,250,0],"Huevos":[5,60,55],"Hummus":[6.5,60,0],"Jamón":[12,15,40],"Jengibre":[6,10,2],"Judías verdes":[4.85,100,90],"Kiwi":[3.5,75,0],"Konjac":[9,200,0],"Leche":[1.05,1000,113],"Leche de coco":[1.05,1000,113],"Lechuga/hojas verdes":[4,300,60],"Lenguado":[13,150,0],"Lentejas":[2.5,120,0],"Levadura nutricional":[8,8,16],"Levadura/bicarbonato":[8,8,16],"Licor":[15,15,0],"Lima":[3,70,0],"Limón":[2,100,10],"Lino":[8,10,3],"Lubina":[12,180,0],"Mahonesa":[4,15,0],"Maicena":[2.5,10,10],"Mango":[3.5,300,0],"Mantequilla":[10,10,18],"Manzana":[2.2,180,0],"Margarina":[4,10,0],"Marisco variado":[14,75,0],"Mayonesa":[4,15,16],"Maíz":[3.5,70,0],"Mejillones":[4,15,0],"Melocotón":[2.5,150,0],"Melva":[14,60,0],"Melón":[1.5,2000,0],"Menestra de verduras":[2.5,100,0],"Merluza":[12,150,0],"Mermelada":[4.5,20,0],"Mero":[18,150,0],"Miel":[8,15,9],"Miso":[20,15,0],"Morcilla":[7,60,0],"Mortadela":[6,20,0],"Mostaza":[4,10,20],"Naranja/mandarina":[1.8,180,150],"Nata":[3,200,50],"Natillas":[2.5,125,0],"Obleas":[8,15,0],"Palmitos":[8,30,0],"Pan/tostadas":[3.8,30,60],"Papaya":[4.5,800,0],"Pasta":[1.6,80,72],"Pasta de sésamo (tahini)":[10,15,0],"Patata":[1.4,180,165],"Paté":[10,20,0],"Pavo":[8.5,150,50],"Pechuga de pavo":[8.5,150,50],"Pepinillos":[4,15,0],"Pepino":[1.1,300,0],"Pera":[2.2,160,0],"Pescado":[12,150,0],"Pesto":[8,15,0],"Pimienta":[30,2,0.5],"Pimiento":[2.3,150,75],"Pipas de calabaza":[12,20,0],"Pipas de girasol":[5,20,0],"Piña":[2,1500,50],"Plátano":[2.5,120,0],"Pollo":[7.3,150,170],"Proteína en polvo":[25,30,0],"Puerro":[2.2,150,0],"Pulpo":[24,150,0],"Queso":[11,20,30],"Queso crema":[11,20,30],"Queso fresco (ricotta/cottage)":[7,250,0],"Quinoa":[5,60,0],"Rape":[18,150,0],"Sal":[0.6,2,1],"Salchichas":[5.5,50,0],"Salmón":[22,180,0],"Salsa de soja":[4,15,5],"Sandía":[1.2,2500,0],"Sardinas":[7,60,0],"Seitán":[9,125,0],"Semilla de cilantro":[25,10,3],"Semillas":[8,10,3],"Sirope de agave":[8,7,0],"Soja":[4,15,5],"Soja texturizada":[4,15,5],"Surimi":[6,17,0],"Sésamo":[8,10,3],"Ternera":[13.5,150,175],"Tinta de calamar":[60,4,0],"Tofu":[7,125,0],"Tomate":[2.2,150,75],"Tortillas/wraps":[6,45,75],"Trucha":[9,200,0],"Vainilla":[40,4,1],"Vinagre":[1.5,10,5],"Vinagreta":[5,15,10],"Vino":[3,150,50],"Yogur":[2.5,125,0],"Yogur griego":[2.5,125,0],"Yuca":[2.5,300,0],"Zanahoria":[1.2,100,70]};

// Coste estimado de la lista: la MISMA base de precios que el PDF (el Excel
// GBH_Precios_Ingredientes.xlsx es la única fuente; esto es su export --js).
// Se calcula sobre los items YA agregados de la instantánea. Lo que no tiene
// precio se cuenta aparte y no se inventa.
export function costeListaItems(items){
  let total=0, sinPrecio=0;
  for(const it of (items||[])){
    const nombre=(it.entry?it.entry[1]:it.nombre)||"";
    const p=_PRECIOS_ING[nombre]||_PRECIOS_ING[nombre.replace(" / ","/")];
    if(!p){ sinPrecio++; continue; }
    const gu=(it.entry&&it.entry[5])||p[1]||100;   // peso/ud: el del canon manda
    let g=0;
    if(it.entry){
      const c=it.c||{};
      g=(c.g||0)+(c.ml||0)+((c.ud||0)+(c.sub||0))*gu+(c.cda||0)*15+(c.cdta||0)*5;
      if(!g) g=p[2]||0;                            // solo menciones "al gusto"
    } else if(it.partes){
      for(const pt of it.partes){
        if(pt.tipo==="desp"||pt.tipo==="veces"){ g+=(p[2]||0)*(pt.veces||1); continue; }
        if(pt.tipo==="peso"){ g+=pt.cant||0; continue; }              // ya en g/ml
        if(pt.tipo==="med"){ g+=(pt.uni==="cda"?15:5)*(pt.cant||0); continue; }
        g+=(pt.cant||1)*gu;                                            // ud / cont
      }
    }
    total+=g/1000*p[0];
  }
  // Margen a-priori por formatos de compra (se compra el paquete/malla entera,
  // no los gramos) — mismo FACTOR_COMPRA que gbh_precios.py aplica al PDF.
  // Solo listas semanales; el coste por ración (costeRecetaJS) no lo lleva.
  //
  // ⚠️ ESTE NÚMERO ESTÁ DUPLICADO y NO se genera desde el Excel: `--js` solo
  // exporta el diccionario de precios. Si cambia aquí y no en
  // `gbh_precios.py:FACTOR_COMPRA`, la App y el PDF estiman distinto sin dar
  // ningún error. Se cambian los dos o ninguno. Por eso vive en una constante
  // con nombre: para que se vea al buscar, en vez de escondido en la fórmula.
  //
  // 7-sep-2026: 1,15 → 1,07 por orden de Alejandro (MAESTRO-2026-460, anexo).
  // El +15 % estaba tapando la fuga de los ingredientes sin gramos, que costaban
  // 0 € en 174 de 866 recetas; cerrada la fuga, inflaba dos veces.
  const FACTOR_COMPRA = 1.07;
  return {total:Math.round(total*FACTOR_COMPRA*100)/100, sinPrecio};
}
export const eurES=(v)=>decimal((Math.round(v*100)/100).toFixed(2));

// Coste estimado de UNA receta (el texto de ingredientes tal y como lo ve el
// paciente: su ración ya escalada). Mismo diccionario que la lista y el PDF.
export function costeRecetaJS(texto){
  let total=0, sin=0;
  for(const seg of segmentarIngredientesJS(texto||"")){
    const P=parsearIngredienteJS(seg);
    if(P.esAgua) continue;
    const can=_canonMatch(seg);
    const nombre=can?can[1]:P.nombre;
    const p=_PRECIOS_ING[nombre]||_PRECIOS_ING[(nombre||"").replace(" / ","/")];
    if(!p){ sin++; continue; }
    const gu=(can&&can[5])||p[1]||100;
    let g=0;
    if(P.tipo==="peso") g=P.cant||0;                          // ya en g/ml
    else if(P.tipo==="med") g=(P.uni==="cda"?15:5)*(P.cant||0);
    else if(P.cant!=null) g=P.cant*gu;                        // ud/cont/sub
    else g=p[2]||0;                                            // «al gusto»
    total+=g/1000*p[0];
  }
  return {total:Math.round(total*100)/100, sin};
}

// ── Cocinar para los dos: suma de DOS raciones ya escaladas ──────────────────
// NO es un multiplicador. Las raciones de una pareja casi nunca coinciden
// (~2.480 kcal él / ~1.850 kcal ella de media en la base), así que un "x2"
// daría el doble de la ración de uno, no la suma de las dos.
//
// Cómo suma: empareja los ingredientes por nombre canónico (el mismo
// claveIngredienteJS de la lista de la compra) y luego suma sus cantidades
// POSICIONALMENTE con racionMapCantidades — la misma definición de "esto es una
// cantidad" que usa el escalado. Así "50 g arándanos (o 100 g kiwi)" suma las
// dos cifras, no solo la primera, y los "70%" siguen sin tocarse.
const _RACION_NO_SUMAR=/pizca|al gusto|opcional|para decorar/i;
// Clave de emparejamiento: la canónica SIN números, porque hay ingredientes
// compuestos ("2 huevos y 2 claras") cuyo nombre lleva la cantidad dentro y
// entonces la de él y la de ella no casarían nunca.
const _claveEmparejar = (nombre) =>
  (claveIngredienteJS(nombre)||_nrmIng(nombre))
    .replace(/[\d.,½¼¾⅓⅔⅛]+/g," ").replace(/\s+/g," ").trim();

// Devuelve {ok:true, texto} | {ok:false, motivo}. Distingue dos "no" muy
// distintos: "no hay nada que sumar" (un ingrediente sin cantidad: se deja tal
// cual) y "no cuadran" (cifras o unidades distintas: se muestran los dos).
function _sumarSegmentos(segA, segB){
  const a=racionNormalizarNumeros(segA), b=racionNormalizarNumeros(segB);
  const lee=(t)=>{ const v=[]; racionMapCantidades(t,x=>{v.push(x);return x.original;}); return v; };
  const A=lee(a), B=lee(b);
  if(!A.length && !B.length)  return {ok:false, motivo:"sin_cantidad"};
  if(A.length!==B.length)     return {ok:false, motivo:"no_cuadra"};
  // Las unidades tienen que coincidir posición a posición: "120 g requesón" y
  // "¼ tarrina requesón" no se suman, se enseñan los dos.
  for(let i=0;i<A.length;i++) if(A[i].un!==B[i].un) return {ok:false, motivo:"no_cuadra"};
  let i=0;
  return {ok:true, texto: racionMapCantidades(a, ({valor,sep,un}) =>
    racionEscribirCantidad(valor + B[i++].valor, sep, un))};
}

// Devuelve {texto, avisos}. `avisos` lista los ingredientes que NO se han
// podido sumar: se muestran los dos y se dice por qué, en vez de inventar.
export function fusionarIngredientesJS(textoA, textoB){
  if(!textoA) return {texto:textoB||"", avisos:[]};
  if(!textoB) return {texto:textoA, avisos:[]};
  const B=segmentarIngredientesJS(textoB).map(seg=>({seg, nombre:parsearIngredienteJS(seg).nombre}));
  const usados=new Set(), avisos=[];
  const out=segmentarIngredientesJS(textoA).map(segA=>{
    if(_RACION_NO_SUMAR.test(segA)) return segA;          // "una pizca", "al gusto"
    const ka=_claveEmparejar(parsearIngredienteJS(segA).nombre);
    const j=B.findIndex((b,i)=>!usados.has(i) && _claveEmparejar(b.nombre)===ka);
    if(j<0) return segA;                                  // solo lo lleva un plato
    usados.add(j);
    const r=_sumarSegmentos(segA, B[j].seg);
    if(r.ok) return r.texto;
    if(r.motivo==="sin_cantidad") return segA;            // nada que sumar
    avisos.push(parsearIngredienteJS(segA).nombre);
    return segA+" + "+B[j].seg;                           // no cuadran: los dos
  });
  B.forEach((b,i)=>{ if(!usados.has(i) && !_RACION_NO_SUMAR.test(b.seg)) out.push(b.seg); });
  return {texto:out.join(", "), avisos};
}

// ── Estados de cumplimiento por comida (registro del paciente) ──────────────
// El registro por toma alimenta los mini-botones de Inicio y CIERRA la misión de
// dieta (racha) cuando TODAS las tomas de la pauta del día quedan registradas,
// sea cual sea el estado: registrar con honestidad cuenta; no registrar, no.
// No toca la lógica de calorías. Las palabras mapean lo que pide el paciente:
// "como menos", "añado cosas", "la cambio por otra", "me salto la comida".
// 14-sep-2026 (orden de Alejandro): ➕ «Añadí» = la receta Y ADEMÁS otros platos o ingredientes
// (suma sobre lo previsto); 🔄 «La cambié» = otra cosa en vez de la receta (fuera o en casa).
// 'cambiada' queda como clave HISTÓRICA (hasta el 14-sep valía «la cambié»): no se ofrece como
// botón (oculto) y se agrega junto a 'fuera'. 'fuera' conserva su clave por los scripts que la leen.
export const PLAN_CUMPL = [
  {k:'seguida',  es:'Seguida',     en:'Followed', ic:'✅', c:T.g1},
  {k:'menos',    es:'Menos',       en:'Less',     ic:'➖', c:T.au1},
  {k:'anadida',  es:'Añadí',       en:'Added',    ic:'➕', c:T.blue},   // la receta y, además, otros platos o ingredientes
  {k:'fuera',    es:'La cambié',   en:'Swapped',  ic:'🔄', c:T.pur},    // otra cosa en vez de la receta (fuera o en casa)
  {k:'saltada',  es:'Me la salté', en:'Skipped',  ic:'⏭️', c:T.red},
  {k:'cambiada', es:'La cambié',   en:'Swapped',  ic:'🔄', c:T.pur, oculto:true},   // clave histórica: se lee, no se ofrece
];
const PLAN_TIPO_IC = {Carne:'🥩',Pescado:'🐟',Vegetariana:'🥗',Vegana:'🌱',Ensalada:'🥬','Sopa/Crema':'🍲',Postre:'🍰',Directo:'🍃',
  Meat:'🥩',Fish:'🐟',Vegetarian:'🥗',Vegan:'🌱',Dessert:'🍰',Salad:'🥬','Soup/Cream':'🍲'};
// ── Emoji por FORMATO del plato (espejo de emoji_plato del script Python) ──
// El formato MANDA sobre el tipo: pasta con atún → 🍝 (no 🐟); postre → 🍰 siempre.
const REGLAS_EMOJI_PLATO = [
  [/pasta|espagueti|spaghetti|macarron|tallarin|noodle|lasan|fideu|fideo|carbonara|bolones|raviol|noqui|gnocchi|canelon/, '🍝'],
  [/pizza/, '🍕'],
  [/arroz|paella|risotto|quinoa|cuscus|couscous/, '🍚'],
  [/sopa|crema de|pure|gazpacho|salmorejo|caldo/, '🍲'],
  [/ensalada|tabule/, '🥗'],
  [/lenteja|garbanzo|alubia|frijol|potaje|cocido|guiso/, '🥘'],
  [/hamburguesa/, '🍔'],
  [/bocadillo|sandwich|wrap|burrito|quesadilla|taco|fajita/, '🥪'],
  [/tortilla|revuelto|huevo/, '🍳'],
  [/tortita|pancake|crep|gofre|waffle/, '🥞'],
  [/gachas|porridge|avena|bol de|smoothie bowl/, '🥣'],
  [/batido|smoothie|zumo/, '🥤'],
  [/pollo|pavo|pechuga/, '🍗'],
  [/salmon|atun|merluza|bacalao|dorada|lubina|pescado|sepia|calamar|gamba|marisco|pulpo|boqueron|sardina|rape|emperador|trucha|mejillon|almeja/, '🐟'],
  [/ternera|cerdo|lomo|solomillo|filete|albondiga|estofado|carrillera|costilla|entrecot|chuleta|carne/, '🥩'],
  [/tofu|tempeh|seitan|soja|heura/, '🌱'],
  [/yogur|requeson|queso fresco|kefir/, '🥛'],
  [/tostada|pan /, '🍞'],
  [/fruta|manzana|pera|platano|fresa|macedonia|melon|sandia|naranja|mandarina|kiwi|uva|melocoton|cereza|arandano|mango|pina/, '🍎'],
  [/frutos secos|almendra|nuez|nueces|anacardo|pistacho|avellana|cacahuete/, '🥜'],
  [/queso/, '🧀'],
  [/leche|cacao|cafe/, '🥛'],
  [/aguacate/, '🥑'],
];
// ── MENÚ DESGLOSADO: etiqueta de cada plato en ambos idiomas ──────────────
// El backend manda etiquetas en español ('1º','2º','Plato','Postre'); aquí se
// traducen para EN y se expanden para ES ('1er plato'). Fallback: tal cual.
const MENU_ETQ = {
  es: {'1º':'1er plato','2º':'2º plato','Plato':'Plato','Postre':'Postre'},
  en: {'1º':'1st course','2º':'2nd course','Plato':'Main','Postre':'Dessert'},
};
export const menuEtiqueta = (et, lang) => (MENU_ETQ[lang==='en'?'en':'es'][et]) || et || '';
// La corta, para el botón «Cambiar 1º» del plato que se ve (12-oct-2026).
const MENU_ETQ_CORTA = {
  es: {'1º':'1º','2º':'2º','Plato':'plato','Postre':'postre'},
  en: {'1º':'1st','2º':'2nd','Plato':'main','Postre':'dessert'},
};
export const menuEtiquetaCorta = (et, lang) => (MENU_ETQ_CORTA[lang==='en'?'en':'es'][et]) || et || '';

export const emojiPlato = (nombre, tipo) => {
  if(tipo==='Postre'||tipo==='Dessert') return '🍰';
  const n = String(nombre||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  for(const [re,em] of REGLAS_EMOJI_PLATO) if(re.test(n)) return em;
  return PLAN_TIPO_IC[tipo] || '🍴';
};
export const PLAN_TIPO_BG = {Carne:'rgba(192,57,43,0.22)',Pescado:'rgba(41,128,185,0.22)',Vegetariana:'rgba(39,174,96,0.18)',Vegana:'rgba(22,160,133,0.18)',Ensalada:'rgba(139,195,74,0.18)','Sopa/Crema':'rgba(230,126,34,0.22)',Postre:'rgba(214,70,158,0.22)',Directo:'rgba(212,175,55,0.22)'};
export const PLAN_TIPO_COLOR={Carne:'#E57373',Pescado:T.platos,Vegetariana:'#81C784',Vegana:'#A5D6A7',Postre:'#F06292',Ensalada:'#AED581','Sopa/Crema':'#FFB74D'};

// ── Exportación CSV del seguimiento de un paciente (para el nutricionista) ────
async function exportarSeguimientoCSV(profileId, nombre){
  try{
    const rows = await sbReq('GET',`daily_logs?profile_id=eq.${profileId}&select=log_date,meals_log,day_note,meals_real&order=log_date.asc`);
    const cell = (v)=>{ const s=String(v==null?'':v).replace(/"/g,'""'); return /[",\n;]/.test(s)?`"${s}"`:s; };
    // Kcal reales (fase 3): cada toma lleva su estado y, si el paciente lo dijo, lo que comió (kcal de los
    // ítems, fracción de «menos», extras). La última columna suma lo cuantificado del día (ítems + extras);
    // lo previsto (seguida / saltada / menos) sale del plan y no viaja aquí.
    const tomaTxt = (estado, d)=>{ if(!estado) return ''; let s=estado; if(!d) return s;
      if(estado==='menos'&&d.frac) s+=` · ×${d.frac}`;
      if(estado==='anadida'&&Array.isArray(d.items)&&d.items.length) s+=` · +${Math.round(sumaItems(d.items).kcal)} kcal añadidos (${d.items.map(x=>x.n).join(' + ')})`;
      if(estado==='cambiada'||estado==='fuera') s+= (d.conocido&&Array.isArray(d.items)&&d.items.length) ? ` · ${Math.round(sumaItems(d.items).kcal)} kcal (${d.items.map(x=>x.n).join(' + ')})` : ' · ?';
      if(Array.isArray(d.extras)&&d.extras.length) s+=` · +${Math.round(sumaItems(d.extras).kcal)} kcal extras (${d.extras.map(x=>x.n).join(' + ')})`;
      return s; };
    const kcalCuant = (mr)=>{ let k=0; Object.values(mr||{}).forEach(d=>{ if(!d) return; if(d.conocido&&Array.isArray(d.items)) k+=sumaItems(d.items).kcal; if(Array.isArray(d.extras)) k+=sumaItems(d.extras).kcal; }); return k?Math.round(k):''; };
    const lines = [['Fecha','Desayuno','Almuerzo','Comida','Merienda','Cena','Nota','kcal_cuantificadas (ítems + extras)'].join(',')];
    (rows||[]).forEach(r=>{ const m=r.meals_log||{}; const mr=r.meals_real||{};
      lines.push([r.log_date, ...['Desayuno','Almuerzo','Comida','Merienda','Cena'].map(tm=>tomaTxt(m[tm], mr[tm])), r.day_note||'', kcalCuant(mr)].map(cell).join(',')); });
    const csv = '\ufeff'+lines.join('\n');   // BOM para que Excel respete los acentos
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download=`seguimiento_${String(nombre||'paciente').replace(/\s+/g,'_')}_${toKey()}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){ console.warn('[export-csv] error', e); }
}

// ═══ EL ESPEJO: devolver los datos al paciente en frases ═════════════════════
// El bucle de datos iba en una sola dirección: el paciente alimenta el dato y
// recibe fichas de juego. SeguimientoView existe y está bien hecha, pero es
// PULL (hay que ir a buscarla) y habla en gráficas. El espejo habla en FRASES
// CON NÚMEROS PROPIOS y aparece solo, en el momento en que registrar tiene su
// recompensa natural: al completar el día y al empezar la semana.
// Regla ética heredada de la racha: celebra REGISTRAR, constata cumplir, no
// reprocha nada. La culpa es motor de baja documentado.
// Tests: tests/espejo.test.mjs (leen las funciones de ESTE fichero).

// Agregación de cumplimiento — UN solo cálculo, dos consumidores (SeguimientoView
// y el espejo). `mealsDe(key)` devuelve el meals_log de esa fecha; `fechas` es la
// ventana (mes natural o lunes-domingo); `semanaDe(key,i)` agrupa en semanas
// (opcional: sin él, todo cae en el grupo 0).
function espejoAgregar(mealsDe, fechas, semanaDe){
  const porEstado={seguida:0,menos:0,anadida:0,fuera:0,saltada:0};
  const porToma={}; PLAN_TOMAS.forEach(t=>porToma[t]={seguida:0,total:0});
  const semanas={}; let totalReg=0;
  fechas.forEach((k,i)=>{
    const meals = mealsDe(k)||{};
    const w = semanaDe? semanaDe(k,i) : 0;
    PLAN_TOMAS.forEach(t=>{ let e=meals[t]; if(!e) return; if(e==='cambiada') e='fuera';   // clave histórica (hasta 14-sep-2026) = «la cambié»
      totalReg++;
      if(porEstado[e]!==undefined) porEstado[e]++;
      porToma[t].total++; if(e==='seguida') porToma[t].seguida++;
      if(!semanas[w]) semanas[w]={seguida:0,total:0};
      semanas[w].total++; if(e==='seguida') semanas[w].seguida++;
    });
  });
  const cumpl = totalReg? Math.round(porEstado.seguida/totalReg*100):0;
  return {porEstado,porToma,semanas,totalReg,cumpl};
}

// Redacción: números literales, nunca culpa. Estos términos NO pueden aparecer
// en ninguna frase generada (hay test que lo comprueba).
const ESPEJO_PROHIBIDO = ["solo","deberías","deberias","te has saltado","otra vez"];
const ESPEJO_PLURAL = {
  es:{Desayuno:'desayunos',Almuerzo:'almuerzos de media mañana',Comida:'comidas del mediodía',Merienda:'meriendas',Cena:'cenas'},
  en:{Desayuno:'breakfasts',Almuerzo:'morning snacks',Comida:'lunches',Merienda:'afternoon snacks',Cena:'dinners'}};
const ESPEJO_SING = {
  es:{Desayuno:'el desayuno',Almuerzo:'el almuerzo de media mañana',Comida:'la comida del mediodía',Merienda:'la merienda',Cena:'la cena'},
  en:{Desayuno:'breakfast',Almuerzo:'the morning snack',Comida:'lunch',Merienda:'the afternoon snack',Cena:'dinner'}};

// Motor de frases del espejo. Función PURA: recibe los agregados que ya calcula
// SeguimientoView (vía espejoAgregar) y un mapa fecha→meals, devuelve frases
// ordenadas por prioridad. El consumidor pinta como MÁXIMO 2 (un espejo, no un
// informe). Umbral de silencio: con <5 registros no se afirma nada.
//   espejoFrases({stats, logs, hoyKey, lang}) → [{id, texto, tono}]
function espejoFrases({stats, logs, hoyKey, lang}){
  const EN = lang==='en';
  if(!stats || stats.totalReg<5){
    return [{id:'arranque', tono:'neutro',
      texto: EN?'Log a few days and your patterns will start showing here.'
              :'Registra unos días y aquí empezarás a ver tus patrones.'}];
  }
  const out=[];
  // 1) Constancia de registro: lo que la regla ética premia. Un día cuenta como
  //    registrado si tiene AL MENOS una toma anotada, sea cual sea el estado.
  if(hoyKey && logs){
    let n=0; const d=new Date(hoyKey+'T12:00:00');
    while(!isNaN(d)){
      const k=toKey(d); const m=logs[k];
      if(!m || !PLAN_TOMAS.some(t=>m[t])) break;
      n++; d.setDate(d.getDate()-1);
      if(n>=999) break;
    }
    if(n>=2) out.push({id:'constancia', tono:'celebra',
      texto: EN?`Including today, that's ${n} days in a row of logging.`
              :`Con hoy, llevas ${n} días seguidos registrando.`});
    else if(n===1) out.push({id:'constancia', tono:'celebra',
      texto: EN?`Today's log is complete — this is your week as it really is.`
              :`Hoy has registrado el día completo — así se ve tu semana de verdad.`});
  }
  // Tomas con base suficiente, con su % de "seguida"
  const tomas = PLAN_TOMAS
    .map(t=>({t, total:stats.porToma[t]?.total||0, p:stats.porToma[t]?.total? Math.round(stats.porToma[t].seguida/stats.porToma[t].total*100):0}))
    .filter(x=>x.total>0);
  // 2) La mejor toma con su % (refuerzo con dato; base mínima 5 registros)
  const conBase5 = tomas.filter(x=>x.total>=5);
  if(conBase5.length){
    const mejor = conBase5.reduce((a,b)=>b.p>a.p?b:a);
    out.push({id:'mejor', tono:'dato',
      texto: EN?`Your ${ESPEJO_PLURAL.en[mejor.t]} are at ${mejor.p} % — your strongest meal.`
              :`Tus ${ESPEJO_PLURAL.es[mejor.t]} van al ${mejor.p} % — tu toma más fuerte.`});
    // 3) La toma más floja, neutra y con salida. Solo con ≥10 registros de ESA
    //    toma: sin base, no se afirma. Y nunca la misma que la mejor.
    const conBase10 = tomas.filter(x=>x.total>=10 && x.t!==mejor.t);
    if(conBase10.length){
      const floja = conBase10.reduce((a,b)=>b.p<a.p?b:a);
      if(floja.p<mejor.p){
        const S = EN?ESPEJO_SING.en[floja.t]:ESPEJO_SING.es[floja.t];
        out.push({id:'floja', tono:'neutro',
          texto: EN?`${S.charAt(0).toUpperCase()+S.slice(1)} is your trickiest meal (${floja.p} %). If it doesn't fit one day, swapping it counts too.`
                  :`${S.charAt(0).toUpperCase()+S.slice(1)} es tu toma más difícil (${floja.p} %). Si un día no encaja, cambiarla también cuenta.`});
      }
    }
  }
  // 4) Tendencia entre semanas: SIEMPRE la semana de hoy frente a la
  //    inmediatamente anterior (índices adyacentes del mismo calendario), cada
  //    una con ≥10 registros y ≥5 puntos de diferencia. Antes se comparaban
  //    "las dos últimas semanas con ≥10", y un lunes o martes —cuando la semana
  //    en curso aún no tiene base— la frase llamaba "esta semana" a la pasada.
  //    Ahora, si la semana de hoy no tiene base, la tendencia no se muestra.
  if(hoyKey && stats.semanas){
    const dH=new Date(hoyKey+'T12:00:00');
    if(!isNaN(dH)){
      // Mismo índice semanal que usa espejoAgregar sobre el mes natural:
      // floor((offset + día-1) / 7), con offset = día de la semana del día 1.
      const offH=(new Date(dH.getFullYear(),dH.getMonth(),1).getDay()+6)%7;
      const wHoy=Math.floor((offH+dH.getDate()-1)/7);
      const sA=stats.semanas[wHoy], sB=stats.semanas[wHoy-1];
      if(sA&&sB&&sA.total>=10&&sB.total>=10){
        const a=Math.round(sA.seguida/sA.total*100);
        const b=Math.round(sB.seguida/sB.total*100);
        if(Math.abs(a-b)>=5) out.push({id:'tendencia', tono:'dato',
          texto: EN?`This week you're at ${a} % versus ${b} % last week.`
                  :`Esta semana vas al ${a} % frente al ${b} % de la pasada.`});
      }
    }
  }
  // Rotación de la SEGUNDA frase: la tarjeta pinta máx. 2, y con el orden fijo
  // de prioridad el paciente veía siempre el mismo par (constancia + mejor).
  // La constancia se queda SIEMPRE primera (es lo que la regla ética premia);
  // la acompañante rota por día del mes entre las candidatas disponibles
  // (mejor / floja / tendencia), y el resto conserva su orden de prioridad.
  const iConst = out.findIndex(f=>f.id==='constancia');
  const cabeza = iConst>=0 ? [out[iConst]] : [];
  const resto  = out.filter((_,i)=>i!==iConst);
  if(resto.length>1 && hoyKey){
    const diaMes = parseInt(String(hoyKey).slice(8,10),10)||0;
    const rot = diaMes % resto.length;
    resto.unshift(resto.splice(rot,1)[0]);
  }
  return [...cabeza, ...resto];
}

// ── Tarjeta del espejo tras completar el día (Tarea B) ───────────────────────
// Aparece TRAS la celebración existente (no la sustituye), una vez al día, y
// cede el paso al paywall de victoria. Cierre con un toque: fricción 45+, nada
// de pasos extra.
function EspejoDiaCard({frases, lang, onVerSeguimiento, onClose}){
  if(!frases?.length) return null;
  return(
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.72)",zIndex:2400,display:"flex",alignItems:"flex-end",justifyContent:"center",padding:"0 14px 26px"}}><Atras cerrar={onClose}/>
      <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:380,background:"linear-gradient(180deg,#1d3a14,#142a0e)",
        border:`2px solid ${T.g1}`,borderRadius:22,maxHeight:"88vh",overflowY:"auto",padding:"18px 18px 14px",boxShadow:"0 12px 44px rgba(0,0,0,0.6)",animation:"scaleIn 0.35s cubic-bezier(0.34,1.56,0.64,1)"}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
          <span style={{fontSize:22}}>🪞</span>
          <div style={{fontWeight:900,fontSize:15,color:T.g2,fontFamily:"'Nunito',sans-serif",flex:1}}>
            {lang==='en'?'Your mirror today':'Tu espejo de hoy'}
          </div>
          <button aria-label={enIngles()?"Close":"Cerrar"} onClick={onClose} style={{background:"none",border:"none",color:T.t3,fontSize:16,cursor:"pointer",padding:"2px 6px",lineHeight:1}}>✕</button>
        </div>
        {frases.slice(0,2).map(f=>(
          <div key={f.id} style={{fontSize:13.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.55,marginBottom:8}}>
            {f.tono==='celebra'?'🔥 ':f.tono==='dato'?'📊 ':'🧭 '}{f.texto}
          </div>
        ))}
        <button onClick={onVerSeguimiento} style={{background:"none",border:"none",color:T.g2,fontWeight:900,fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"6px 0 2px",textAlign:"left"}}>
          {lang==='en'?'See my tracking →':'Ver mi seguimiento →'}
        </button>
      </div>
    </div>
  );
}

// ── Tarjeta del lunes: resumen de la semana anterior (Tarea C) ───────────────
// Sale de los MISMOS agregados (espejoAgregar), sobre la ventana lunes-domingo
// anterior. Descartable; descartada no vuelve hasta la semana siguiente. Con 0
// registros previos NO aparece: no hay espejo vacío ni reproche por el
// silencio — la reactivación es del operador por WhatsApp, no de la app.
function EspejoSemanaCard({profile, logs, lang, onVerSeguimiento}){
  const EN = lang==='en';
  const [descartada,setDescartada]=React.useState(false);
  const datos = React.useMemo(()=>{
    if(!profile?.id) return null;
    const hoy=new Date(); hoy.setHours(12,0,0,0);
    const lunes=new Date(hoy); lunes.setDate(hoy.getDate()-((hoy.getDay()+6)%7));  // lunes de ESTA semana
    const lunesKey=toKey(lunes);
    const lsKey=`gbh:espejo:sem:${profile.id}:${lunesKey}`;
    if(lsGet(lsKey,false)) return null;
    const fechas=[]; for(let i=7;i>=1;i--){ const d=new Date(lunes); d.setDate(lunes.getDate()-i); fechas.push(toKey(d)); }
    const logsMap={}; (logs||[]).forEach(l=>{ if(l?.date) logsMap[l.date]=l.meals||{}; });
    const stats=espejoAgregar(k=>logsMap[k], fechas);
    if(!stats.totalReg) return null;                    // semana en silencio → sin tarjeta
    const tomas=PLAN_TOMAS
      .map(t=>({t, total:stats.porToma[t]?.total||0, p:stats.porToma[t]?.total? Math.round(stats.porToma[t].seguida/stats.porToma[t].total*100):0}))
      .filter(x=>x.total>=3);                           // en una semana, 3 registros de una toma ya son base
    let mejor=null, vigilar=null;
    if(tomas.length){ mejor=tomas.reduce((a,b)=>b.p>a.p?b:a); }
    if(tomas.length>1){ const v=tomas.filter(x=>x.t!==mejor.t).reduce((a,b)=>b.p<a.p?b:a); if(v.p<mejor.p) vigilar=v; }
    return {lsKey, cumpl:stats.cumpl, mejor, vigilar};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[profile?.id, logs, descartada]);
  if(!datos||descartada) return null;
  const cerrar=()=>{ lsSet(datos.lsKey,true); setDescartada(true); };
  return(
    <Card style={{border:`2px solid ${alpha(T.g1,0.35)}`}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:8}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:900,fontSize:14.5,color:T.g2,fontFamily:"'Nunito',sans-serif",marginBottom:6}}>
            📊 {EN?'Your last week':'Tu semana pasada'}
          </div>
          <div style={{fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
            {EN?`${datos.cumpl} % of meals followed`:`${datos.cumpl} % de comidas seguidas`}
            {datos.mejor&&<> · {EN?`Your best meal: ${ESPEJO_SING.en[datos.mejor.t]} (${datos.mejor.p} %)`:`Tu mejor toma: ${ESPEJO_SING.es[datos.mejor.t]} (${datos.mejor.p} %)`}</>}
          </div>
          {datos.vigilar&&(
            <div style={{fontSize:12.5,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
              {EN?`One to watch: ${ESPEJO_SING.en[datos.vigilar.t]} (${datos.vigilar.p} %)`:`A vigilar: ${ESPEJO_SING.es[datos.vigilar.t]} (${datos.vigilar.p} %)`}
            </div>
          )}
          <button onClick={onVerSeguimiento} style={{background:"none",border:"none",color:T.g2,fontWeight:900,fontSize:12.5,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"6px 0 0",textAlign:"left"}}>
            {EN?'See tracking →':'Ver seguimiento →'}
          </button>
        </div>
        <button aria-label={enIngles()?"Close":"Cerrar"} onClick={cerrar} style={{background:"none",border:"none",color:T.t3,fontSize:15,cursor:"pointer",padding:"0 2px",lineHeight:1,flexShrink:0}}>✕</button>
      </div>
    </Card>
  );
}

// ── Vista de SEGUIMIENTO: calendario de cumplimiento por comida + gráficas ────
// Se alimenta de los registros que el paciente marca en la Programación diaria
// (daily_logs.meals_log). El paciente ve su cumplimiento; el nutricionista lo
// ve en su panel y puede exportarlo a CSV.
export function SeguimientoView({profile, lang}){
  const EN = lang==='en';
  const MESES = EN
    ? ['January','February','March','April','May','June','July','August','September','October','November','December']
    : ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const DOW = EN ? ['M','T','W','T','F','S','S'] : ['L','M','X','J','V','S','D'];
  const TOMA_LBL = EN
    ? {Desayuno:'Breakfast',Almuerzo:'Morning snack',Comida:'Lunch',Merienda:'Afternoon snack',Cena:'Dinner'}
    : {Desayuno:'Desayuno',Almuerzo:'Almuerzo',Comida:'Comida',Merienda:'Merienda',Cena:'Cena'};

  const hoy = new Date();
  const [anio,setAnio] = React.useState(hoy.getFullYear());
  const [mes,setMes]   = React.useState(hoy.getMonth());
  const [tomaSel,setTomaSel] = React.useState(PLAN_TOMAS[0]);
  const [logs,setLogs] = React.useState({});
  const [card,setCard] = React.useState(0);
  const scRef = React.useRef(null);

  React.useEffect(()=>{
    if(!profile?.id) return;
    try{
      const cache = lsGet(`gbh:logs:${profile.id}`, []);
      const seed={};
      (Array.isArray(cache)?cache:[]).forEach(l=>{ if(l?.date && (l.meals||l.note)) seed[l.date]={meals:l.meals||{}, note:l.note||''}; });
      setLogs(seed);
    }catch{}
    sbReq('GET',`daily_logs?profile_id=eq.${profile.id}&select=log_date,meals_log,day_note&order=log_date.desc&limit=370`)
      .then(rows=>{ if(!Array.isArray(rows)) return;
        const m={}; rows.forEach(r=>{ const k=r.log_date; if(k) m[k]={meals:r.meals_log||{}, note:r.day_note||''}; });
        setLogs(prev=>({...prev,...m})); });
  },[profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const estadoDe = (k)=>PLAN_CUMPL.find(x=>x.k===k);
  const keyDe = (d)=>`${anio}-${String(mes+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const primerDia = new Date(anio,mes,1);
  const offset = (primerDia.getDay()+6)%7;                 // 0 = lunes
  const diasEnMes = new Date(anio,mes+1,0).getDate();
  const celdas = []; for(let i=0;i<offset;i++) celdas.push(null); for(let d=1;d<=diasEnMes;d++) celdas.push(d);
  const enMesActual = anio===hoy.getFullYear() && mes===hoy.getMonth();
  const esFutura = (d)=>{ const dt=new Date(anio,mes,d); dt.setHours(0,0,0,0); const h=new Date(); h.setHours(0,0,0,0); return dt>h; };
  const esHoy = (d)=> enMesActual && d===hoy.getDate();

  // Agregación delegada en espejoAgregar: ES el mismo cálculo que alimenta las
  // frases del espejo. Si un día cambia la definición de "seguida" o el corte
  // semanal, cambia en un único sitio para los dos consumidores.
  const stats = React.useMemo(()=>{
    const fechas=[]; for(let d=1; d<=diasEnMes; d++) fechas.push(keyDe(d));
    return espejoAgregar(k=>logs[k]?.meals, fechas, (k,i)=>Math.floor((offset+i)/7));
  },[logs,anio,mes,offset,diasEnMes]); // eslint-disable-line react-hooks/exhaustive-deps

  const mesAnt = ()=>{ if(mes===0){setMes(11);setAnio(a=>a-1);} else setMes(m=>m-1); };
  const mesSig = ()=>{ if(enMesActual) return; if(mes===11){setMes(0);setAnio(a=>a+1);} else setMes(m=>m+1); };
  const onScroll = ()=>{ const el=scRef.current; if(!el) return; const i=Math.round(el.scrollLeft/el.clientWidth); if(i!==card) setCard(i); };

  const TT = {fontFamily:"'Nunito',sans-serif"};
  const cardSty = {flex:'0 0 100%',scrollSnapAlign:'center',boxSizing:'border-box',background:'rgba(255,255,255,0.04)',border:'1.5px solid rgba(255,255,255,0.10)',borderRadius:18,padding:'16px 16px'};
  const semanasArr = Object.keys(stats.semanas).map(Number).sort((a,b)=>a-b);
  const hayDatos = stats.totalReg>0;
  const donutR=46, donutC=2*Math.PI*donutR;

  return(
    <div style={{paddingBottom:8}}>
      <div style={{padding:'4px 16px 0'}}>
        <div style={{fontWeight:900,fontSize:20,color:T.t1,...TT}}>{EN?'Tracking':'Seguimiento'}</div>
        <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",marginTop:2,lineHeight:1.45}}>{EN?'Your meal compliance, day by day':'Tu cumplimiento comida a comida, día a día'}</div>
      </div>

      {/* Navegación de mes */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px 8px'}}>
        <button onClick={mesAnt} style={{background:'rgba(255,255,255,0.06)',border:'none',borderRadius:10,width:36,height:36,color:T.t1,fontSize:18,cursor:'pointer'}}>‹</button>
        <div style={{fontWeight:900,fontSize:15,color:T.t1,...TT}}>{MESES[mes]} {anio}</div>
        <button onClick={mesSig} disabled={enMesActual} style={{background:enMesActual?'rgba(255,255,255,0.02)':'rgba(255,255,255,0.06)',border:'none',borderRadius:10,width:36,height:36,color:enMesActual?T.t3:T.t1,fontSize:18,cursor:enMesActual?'default':'pointer',opacity:enMesActual?0.4:1}}>›</button>
      </div>

      {/* Selector de comida */}
      <div style={{display:'flex',gap:6,overflowX:'auto',padding:'0 16px 10px',scrollbarWidth:'none'}}>
        {PLAN_TOMAS.map(t=>{ const on=t===tomaSel; return(
          <button key={t} onClick={()=>setTomaSel(t)} style={{flex:'0 0 auto',display:'flex',alignItems:'center',gap:5,padding:'8px 12px',borderRadius:12,cursor:'pointer',background:on?alpha(T.pur,0.18):'rgba(255,255,255,0.05)',border:on?'1.5px solid '+T.pur:'1.5px solid transparent',color:on?T.pur:T.t2,fontSize:12,fontWeight:on?900:700,...TT}}>
            <span>{PLAN_TOMA_IC[t]}</span><span>{TOMA_LBL[t]}</span>
          </button>);})}
      </div>

      {/* Calendario de la comida seleccionada */}
      <div style={{padding:'0 16px'}}>
        <div style={{background:'rgba(255,255,255,0.03)',border:'1.5px solid rgba(255,255,255,0.10)',borderRadius:18,padding:'12px 12px 14px'}}>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:5,marginBottom:6}}>
            {DOW.map((d,i)=>(<div key={i} style={{textAlign:'center',fontSize:10,color:T.t3,fontWeight:800,...TT}}>{d}</div>))}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:5}}>
            {celdas.map((d,i)=>{
              if(d===null) return <div key={'e'+i}/>;
              const e = logs[keyDe(d)]?.meals?.[tomaSel];
              const st = e?estadoDe(e):null;
              const fut = esFutura(d);
              return(
                <div key={d} style={{aspectRatio:'1',borderRadius:9,background:st?st.c+'24':'rgba(255,255,255,0.03)',border:esHoy(d)?'2px solid '+T.au1:(st?'1px solid '+st.c+'66':'1px solid rgba(255,255,255,0.06)'),display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:0,opacity:fut?0.3:1}}>
                  <div style={{fontSize:9,color:st?st.c:T.t3,fontWeight:800,lineHeight:1.1,...TT}}>{d}</div>
                  <div style={{fontSize:13,lineHeight:1.1}}>{st?st.ic:''}</div>
                </div>);
            })}
          </div>
        </div>
        {/* Leyenda */}
        <div style={{display:'flex',flexWrap:'wrap',gap:'6px 12px',padding:'10px 2px 2px'}}>
          {PLAN_CUMPL.filter(c=>!c.oculto).map(c=>(<div key={c.k} style={{display:'flex',alignItems:'center',gap:4,fontSize:10.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}><span>{c.ic}</span>{EN?c.en:c.es}</div>))}
          <div style={{display:'flex',alignItems:'center',gap:4,fontSize:10.5,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}><span style={{width:12,height:12,borderRadius:3,border:'1px solid rgba(255,255,255,0.15)',display:'inline-block'}}/>{EN?'Not logged':'Sin registrar'}</div>
        </div>
      </div>

      {/* Gráficas en carrusel */}
      <div style={{padding:'14px 0 0'}}>
        <div style={{padding:'0 16px',fontSize:11,color:T.au1,fontWeight:900,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8,...TT}}>{EN?`Charts · ${MESES[mes]}`:`Gráficas · ${MESES[mes]}`}</div>
        {!hayDatos ? (
          <div style={{margin:'0 16px',background:'rgba(255,255,255,0.04)',border:'1.5px dashed rgba(255,255,255,0.14)',borderRadius:18,padding:'24px 18px',textAlign:'center'}}>
            <div style={{fontSize:30,marginBottom:8}}>📊</div>
            <div style={{fontSize:13,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.5}}>{EN?'No entries this month yet. Mark your meals in the Daily Schedule and your stats will appear here.':'Aún no hay registros este mes. Marca tus comidas en la Programación diaria y aquí verás tus estadísticas.'}</div>
          </div>
        ) : (<>
          <div ref={scRef} onScroll={onScroll} style={{display:'flex',overflowX:'auto',scrollSnapType:'x mandatory',gap:0,padding:'0 16px',scrollbarWidth:'none',WebkitOverflowScrolling:'touch'}}>
            {/* 1 · Cumplimiento global */}
            <div style={{...cardSty,marginRight:12}}>
              <div style={{fontWeight:900,fontSize:13.5,color:T.t1,marginBottom:12,...TT}}>{EN?'Overall compliance':'Cumplimiento global'}</div>
              <div style={{display:'flex',alignItems:'center',gap:16}}>
                <svg width="116" height="116" viewBox="0 0 120 120" style={{flexShrink:0}}>
                  <circle cx="60" cy="60" r={donutR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12"/>
                  <circle cx="60" cy="60" r={donutR} fill="none" stroke={T.g1} strokeWidth="12" strokeLinecap="round" strokeDasharray={donutC} strokeDashoffset={donutC*(1-stats.cumpl/100)} transform="rotate(-90 60 60)"/>
                  <text x="60" y="56" textAnchor="middle" fontSize="27" fontWeight="900" fill={T.t1} fontFamily="Nunito">{stats.cumpl}%</text>
                  <text x="60" y="76" textAnchor="middle" fontSize="10" fill={T.t3} fontFamily="Nunito">{EN?'followed':'seguidas'}</text>
                </svg>
                <div style={{flex:1}}>
                  <div style={{fontSize:12,color:T.t2,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6}}>
                    <div><b style={{color:T.g1}}>{stats.porEstado.seguida}</b> {EN?'meals followed':'comidas seguidas'}</div>
                    <div><b style={{color:T.t1}}>{stats.totalReg}</b> {EN?'meals logged':'comidas registradas'}</div>
                    <div><b style={{color:T.pur}}>{stats.porEstado.fuera}</b> {EN?'eaten out':'comiste fuera'}</div>
                  </div>
                </div>
              </div>
            </div>
            {/* 2 · Por comida */}
            <div style={{...cardSty,marginRight:12}}>
              <div style={{fontWeight:900,fontSize:13.5,color:T.t1,marginBottom:12,...TT}}>{EN?'Compliance by meal':'Cumplimiento por comida'}</div>
              {PLAN_TOMAS.map((t,i)=>{ const o=stats.porToma[t]; const pct=o.total?Math.round(o.seguida/o.total*100):0; return(
                <div key={t} className="stagger-in" style={{animationDelay:escalon(i),marginBottom:9}}>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:11.5,marginBottom:3,fontFamily:"'DM Sans',sans-serif"}}><span style={{color:T.t2}}>{PLAN_TOMA_IC[t]} {TOMA_LBL[t]}</span><span style={{color:T.t1,fontWeight:800}}>{o.total?pct+'%':'—'}</span></div>
                  <BarraProgreso pct={pct} color={T.g1}/>
                </div>);})}
            </div>
            {/* 3 · Reparto de estados */}
            <div style={{...cardSty,marginRight:12}}>
              <div style={{fontWeight:900,fontSize:13.5,color:T.t1,marginBottom:12,...TT}}>{EN?'Breakdown':'Reparto de estados'}</div>
              {PLAN_CUMPL.filter(c=>!c.oculto).map((c,i)=>{ const n=stats.porEstado[c.k]||0; const pct=stats.totalReg?Math.round(n/stats.totalReg*100):0; return(
                <div key={c.k} className="stagger-in" style={{animationDelay:escalon(i),marginBottom:9}}>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:11.5,marginBottom:3,fontFamily:"'DM Sans',sans-serif"}}><span style={{color:T.t2}}>{c.ic} {EN?c.en:c.es}</span><span style={{color:c.c,fontWeight:800}}>{n} · {pct}%</span></div>
                  <BarraProgreso pct={pct} color={c.c}/>
                </div>);})}
            </div>
            {/* 4 · Tendencia semanal */}
            <div style={{...cardSty}}>
              <div style={{fontWeight:900,fontSize:13.5,color:T.t1,marginBottom:14,...TT}}>{EN?'Weekly trend':'Tendencia semanal'}</div>
              <div style={{display:'flex',alignItems:'flex-end',gap:10,height:130}}>
                {semanasArr.map(w=>{ const o=stats.semanas[w]; const pct=o.total?Math.round(o.seguida/o.total*100):0; return(
                  <div key={w} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:5}}>
                    <div style={{fontSize:10.5,color:T.t1,fontWeight:800,...TT}}>{pct}%</div>
                    <div style={{width:'100%',maxWidth:34,height:84,background:'rgba(255,255,255,0.05)',borderRadius:6,display:'flex',alignItems:'flex-end',overflow:'hidden'}}><div style={{width:'100%',height:Math.max(pct,2)+'%',background:pct>=80?T.g1:pct>=50?T.au1:T.red,borderRadius:6,transition:'height 0.6s'}}/></div>
                    <div style={{fontSize:9,color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>{EN?'W':'S'}{w+1}</div>
                  </div>);})}
              </div>
            </div>
          </div>
          {/* Puntos del carrusel */}
          <div style={{display:'flex',justifyContent:'center',gap:6,padding:'10px 0 0'}}>
            {[0,1,2,3].map(i=>(<div key={i} style={{width:i===card?18:7,height:7,borderRadius:4,background:i===card?T.pur:'rgba(255,255,255,0.15)',transition:'all 0.3s'}}/>))}
          </div>
        </>)}
      </div>
    </div>
  );
}

// ─── Overlay de generación (estándar): bloquea la app mientras Railway cocina ──
// Pantalla completa con mensajes rotatorios para que el paciente NO navegue ni
// cierre hasta que su programación esté volcada (evita estados a medias).
const GEN_MSGS_ES=["🧮 Calculando tus calorías objetivo…","🥗 Eligiendo tus recetas…","📅 Cuadrando la semana…","🛒 Preparando tu lista de la compra…","✨ Últimos retoques…"];
const GEN_MSGS_EN=["🧮 Calculating your target calories…","🥗 Picking your recipes…","📅 Balancing your week…","🛒 Building your shopping list…","✨ Final touches…"];
export function OverlayGenerando({lang}){
  const msgs=lang==='en'?GEN_MSGS_EN:GEN_MSGS_ES;
  const [i,setI]=React.useState(0);
  React.useEffect(()=>{ const id=setInterval(()=>setI(x=>(x+1)%msgs.length),2600); return ()=>clearInterval(id); },[msgs.length]);
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(6,20,9,0.93)",zIndex:3000,
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"32px"}}><Atras cerrar={()=>{}}/>
      <div style={{fontSize:64,animation:"tomaBob 1.4s ease-in-out infinite",marginBottom:18}}>👨‍🍳</div>
      <div style={{fontWeight:900,fontSize:19,color:T.wh,fontFamily:"'Nunito',sans-serif",marginBottom:10,textAlign:"center"}}>
        {lang==='en'?'Generating your plan…':'Generando tu programación…'}
      </div>
      <div style={{fontSize:14,color:T.g2,fontWeight:800,fontFamily:"'Nunito',sans-serif",minHeight:22,textAlign:"center",transition:"all 0.3s"}}>
        {msgs[i]}
      </div>
      <div style={{display:"flex",gap:7,margin:"18px 0 22px"}}>
        {msgs.map((_,j)=>(<span key={j} style={{width:8,height:8,borderRadius:4,background:j===i?T.g1:"rgba(255,255,255,0.18)",transition:"all 0.3s"}}/>))}
      </div>
      <div style={{fontSize:12,color:T.t3,fontFamily:"'DM Sans',sans-serif",textAlign:"center",lineHeight:1.6,maxWidth:280}}>
        {lang==='en'
          ?"Don't close the app — it usually takes under a minute ⏱️"
          :"No cierres la app: suele tardar menos de un minuto ⏱️"}
      </div>
    </div>
  );
}

// La pestaña Plan vive en src/PlanTab.jsx desde el 10-nov (MAESTRO-2026-1238): se carga aparte.


// ─── PlanConfig — el paciente estándar configura su plan (dieta + distribución) ──
export function PlanConfig({profile,lang,config,setConfig,sfx,showT,onClose,onGenerar,primeraVez}){
  const TOMAS=[
    {k:'dist_desayuno',label:lang==='en'?'Breakfast':'Desayuno',ic:'☀️'},
    {k:'dist_almuerzo',label:lang==='en'?'Snack AM':'Almuerzo',ic:'🍎'},
    {k:'dist_comida',  label:lang==='en'?'Lunch':'Comida',ic:'🍽️'},
    {k:'dist_merienda',label:lang==='en'?'Snack PM':'Merienda',ic:'🥤'},
    {k:'dist_cena',    label:lang==='en'?'Dinner':'Cena',ic:'🌙'},
  ];
  // Los valores `v` son los que lee el generador (gbh_automatizacion._norm_dieta):
  // 'Cetogénica' → pool cetogénico; 'Celíaco' → Simple + restricción sin gluten;
  // 'Descarga' → pool de descarga precompetición (plato único). Añadidos el
  // 6-sep-2026 por orden de Alejandro para que el estándar los elija por su cuenta.
  const DIETAS=[
    {v:'Simple',     ic:'🍽️',label:lang==='en'?'Normal':'Normal',     sub:lang==='en'?'Everything':'De todo'},
    {v:'Vegetariana',ic:'🥗',label:lang==='en'?'Vegetarian':'Vegetariano',sub:lang==='en'?'No meat; egg, dairy & fish':'Sin carne; con huevo, lácteos y pescado'},
    {v:'Vegana',     ic:'🌱',label:lang==='en'?'Vegan':'Vegano',     sub:lang==='en'?'Plant-based':'100% vegetal'},
    {v:'Celíaco',    ic:'🌾',label:lang==='en'?'Gluten-free':'Sin gluten',sub:lang==='en'?'Coeliac-safe recipes':'Apta para celíacos'},
    {v:'Cetogénica', ic:'🥑',label:lang==='en'?'Keto':'Cetogénica',  sub:lang==='en'?'Low carb · protein & fat':'Sin hidratos · proteína y grasa'},
    {v:'Descarga',   ic:'⚖️',label:lang==='en'?'Weigh-in':'Descarga',  sub:lang==='en'?'Pre-competition (2 weeks)':'Precompetición (2 semanas)'},
  ];
  // Patrones de repetición de menús — claves EXACTAS del generador (PATRONES)
  const PATRONES_OPC=[
    {v:'Todo igual (LMXJVSD)',      ic:'🍲', n:1, label:lang==='en'?'1 menu':'1 menú',
     sub:lang==='en'?'Cook once, eat all week':'Cocinas 1 vez · misma comida toda la semana'},
    {v:'3+2+2 (LXV/MJ/SD)',         ic:'🍱', n:3, label:lang==='en'?'3 menus':'3 menús',
     sub:lang==='en'?'L-W-F / T-Th / Sa-Su':'LXV · MJ · SD (cocinas 3 veces)'},
    {v:'Estándar (LJ/MS/XV/D)',     ic:'⭐', n:4, label:lang==='en'?'4 menus':'4 menús',
     sub:(lang==='en'?'Recommended · ':'Recomendado · ')+'LJ · MS · XV · D'},
    {v:'Alta repetición (LM/XJ/VS/D)',ic:'📦', n:4, label:lang==='en'?'4 in a row':'4 seguidos',
     sub:lang==='en'?'Mon-Tue / Wed-Thu / Fri-Sat / Sun':'LM · XJ · VS · D (2 días seguidos)'},
  ];
  const [dieta,setDieta]=React.useState(config?.tipo_dieta&&DIETAS.some(d=>d.v===config.tipo_dieta)?config.tipo_dieta:'Simple');
  // Selector de programación estilo «SELECT PLAYER» (SelectorPrograma.jsx):
  // se abre desde el botón-ficha y devuelve aquí con la elección hecha.
  const [selectorAbierto,setSelectorAbierto]=React.useState(false);
  // Alimentos que no quiere / alergias: viven en patient_config.notas como las
  // líneas «Alimentos rechazados: …» y «Alergias: …», que el generador ya lee
  // (interpretar_notas). Las demás líneas de notas se conservan (PlanArcade.jsx).
  const [descartes,setDescartes]=React.useState(()=>leerDescartes(config?.notas).lista);
  // Densidad calórica de las recetas (1-nov-2026): una línea de notas que el generador
  // ya lee (interpretar_notas → pref densidad). Se elige en el semáforo de Bo policía.
  const [densidad,setDensidad]=React.useState(()=>leerDensidad(config?.notas));
  const [semaforoAbierto,setSemaforoAbierto]=React.useState(false);
  const [patron,setPatron]=React.useState(
    PATRONES_OPC.some(p=>p.v===config?.patron_dias) ? config.patron_dias : 'Estándar (LJ/MS/XV/D)');
  const [dist,setDist]=React.useState({
    dist_desayuno: config?.dist_desayuno ?? 20,
    dist_almuerzo: config?.dist_almuerzo ?? 10,
    dist_comida:   config?.dist_comida   ?? 30,
    dist_merienda: config?.dist_merienda ?? 10,
    dist_cena:     config?.dist_cena     ?? 30,
  });
  const [guardando,setGuardando]=React.useState(false);
  // ── Recordatorios de suplementación/medicación (opcional, MÁX. 3) ──────────
  // El paciente standard se los define él mismo (nombre + hora). Límite de 3
  // para acotar las gemas: 3 × 5 💎 = máx. +15 💎/día por esta vía. Se guardan
  // en patient_config.suplementacion con el MISMO formato que el plan_json de
  // premium, así reutilizan botones dorados, pop-up de aviso y daily_logs.
  const MAX_RECS=3;
  const [recs,setRecs]=React.useState(()=>{
    const arr=Array.isArray(config?.suplementacion)?config.suplementacion:[];
    return arr.slice(0,MAX_RECS).map(it=>({
      nombre:(it?.nombre??'').toString(),
      tipo:(it?.tipo==='Medicación'||it?.tipo==='Medicacion')?'Medicación':'Suplemento',
      hora:(it?.hora??'').toString().slice(0,5),
    }));
  });
  const horaOk=(h)=>/^\d{2}:\d{2}$/.test(h);
  // Fila "a medias" (nombre sin hora o hora sin nombre) → bloquea el guardado.
  // Filas totalmente vacías se descartan en silencio.
  const recsAMedias=recs.some(r=>(r.nombre.trim()!=='')!==horaOk(r.hora));
  const recsLimpios=recs.filter(r=>r.nombre.trim()!==''&&horaOk(r.hora))
    .slice(0,MAX_RECS)
    .map(r=>({nombre:r.nombre.trim().slice(0,40),tipo:r.tipo,hora:r.hora}));

  const [finosAbiertos,setFinosAbiertos]=React.useState(false);
  const total=Object.values(dist).reduce((a,b)=>a+b,0);

  // Flechitas ▲▼: pasos de 5, SIN auto-reparto (nada se mueve solo).
  // El total se valida aparte: el botón solo se activa cuando suma 100.
  function ajustarToma(key,delta){
    setDist(d=>({...d,[key]:Math.max(0,Math.min(60,(d[key]||0)+delta))}));
  }

  async function guardar(){
    if(guardando) return;
    setGuardando(true);
    const payload={
      profile_id: profile.id,
      tipo_dieta: dieta,
      patron_dias: patron,
      ...dist,
      suplementacion: recsLimpios,   // [] borra los recordatorios si los quitó todos
      notas: escribirDensidad(escribirDescartes(config?.notas, descartes), densidad),   // alimentos descartados y densidad (líneas que lee el generador)
      config_completa: true,
      auto_generado: true,
    };
    // Guardado VERIFICADO: si la config no llega a Supabase, el generador
    // leería valores viejos (causa del bug "misma receta todos los días").
    // Reintentos DEGRADADOS por si alguna columna opcional no está migrada:
    // completo → sin suplementacion → sin suplementacion ni patron_dias.
    let guardado = false, sinPatron = false, sinSupl = false;
    let r = await sbDirect("POST","patient_config?on_conflict=profile_id",payload);
    if(r.ok){ guardado = true; }
    else {
      const { suplementacion:_s, ...payloadSinSupl } = payload;
      r = await sbDirect("POST","patient_config?on_conflict=profile_id",payloadSinSupl);
      if(r.ok){ guardado = true; sinSupl = true; }
      else {
        const { patron_dias:_p, ...payloadSinAmbas } = payloadSinSupl;
        r = await sbDirect("POST","patient_config?on_conflict=profile_id",payloadSinAmbas);
        if(r.ok){ guardado = true; sinPatron = true; sinSupl = true; }
        else if(r.status === 0){
          // Sin red: encolar para cuando vuelva la conexión
          await sbReq("POST","patient_config?on_conflict=profile_id",payload);
        }
      }
    }
    if(!guardado && r.status !== 0){
      setGuardando(false);
      sfx&&sfx("error");
      // El mensaje dice la CAUSA cuando se sabe. «Inténtalo de nuevo» era falso
      // para un rechazo de la base: el 7-sep-2026 la dieta 'Descarga' se guardaba
      // mal por el CHECK `chk_tipo_dieta` (que no conocía las tres dietas nuevas)
      // y el paciente reintentaba en bucle sin que nadie pudiera diagnosticarlo.
      // sbDirect devuelve {ok, status, data}; el cuerpo del error de PostgREST
      // (code 23514, message con el nombre del CHECK) viene en `data`.
      const _err = (()=>{ try{ return JSON.stringify(r.data||{}); }catch{ return String(r.data||''); } })();
      const _dieta = /chk_tipo_dieta|tipo_dieta/.test(_err);
      showT&&showT({icon:"⚠️",
        title:lang==='en'?'Settings not saved':'No se pudo guardar tu configuración',
        sub:_dieta
          ? (lang==='en'
              ? `“${dieta}” is not enabled on your account yet — tell your nutritionist`
              : `La programación “${dieta}” aún no está habilitada en tu cuenta — avisa a tu nutricionista`)
          : (lang==='en'?'Try again in a moment':'Inténtalo de nuevo en un momento')});
      console.warn("[plan-config] upsert patient_config falló (HTTP "+(r.status||'?')+"): "+_err.slice(0,300));
      return;
    }
    if(sinPatron) console.warn("[plan-config] patron_dias no guardado (columna pendiente de migrar)");
    if(sinSupl)   console.warn("[plan-config] suplementacion no guardada (columna pendiente de migrar en patient_config)");
    setConfig&&setConfig(prev=>({...(prev||{}),...payload}));
    // Refrescar en el acto el pop-up de aviso por hora (sin esperar recarga):
    // misma clave localStorage que usa el recordatorio de Inicio.
    try{
      if(profile?.plan==='standard'){
        lsSet(`gbh:suplplan:${profile.id}`, normSupl({suplementacion:recsLimpios}));
      }
    }catch{}
    sfx&&sfx("recipe");
    // Generar la programación al instante (si el servidor está configurado)
    if(onGenerar){
      // La config ya está verificada en Supabase; el servidor puede leerla
      await onGenerar();
    } else {
      showT&&showT({icon:"✅",title:lang==='en'?'Plan saved!':'¡Plan guardado!',sub:lang==='en'?'Generate it from the Plan screen':'Genérala desde la pantalla de Plan'});
    }
    setGuardando(false);
    onClose&&onClose();
  }

  const nSec=(normal,primera)=>primeraVez?primera:normal;
  const secFinos=(<>
      {/* ── Densidad calórica de las recetas (SemaforoDensidad.jsx, 1-nov-2026): botón-ficha
            que abre a Bo de policía junto a un semáforo; verde = baja-media, ámbar = todas,
            rojo = media-alta (los colores del semáforo del PDF). ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6,marginBottom:4}}>
          {lang==='en'?`${nSec(2,3)} · Calorie density`:`${nSec(2,3)} · Densidad calórica`}
        </div>
        <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginBottom:10,lineHeight:1.4}}>
          {lang==='en'
            ?'More volume or more energy per bite: your calories stay the same.'
            :'Más volumen o más energía por bocado: tus calorías no cambian.'}
        </div>
        <BotonDensidad lang={lang} T={T} valor={densidad} onAbrir={()=>{sfx&&sfx("tap");setSemaforoAbierto(true);}} />
        {semaforoAbierto && (
          <SemaforoDensidad lang={lang} T={T} Sheep={Sheep} profile={profile} sfx={sfx} valor={densidad}
            onElegir={(v)=>{setDensidad(v);setSemaforoAbierto(false);}}
            onClose={()=>setSemaforoAbierto(false)} />
        )}
      </div>

      {/* ── Distribución calórica — tabla con flechas (sin deslizadores que se
            muevan solos al hacer scroll) ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
          <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6}}>
            {lang==='en'?`${nSec(3,4)} · Calorie split`:`${nSec(3,4)} · Distribución de calorías`}
          </div>
          <PillTotal lang={lang} total={total} />
        </div>
        {/* Tabla con la estética del selector arcade (PlanArcade.jsx); la lógica sigue aquí. */}
        <DistribucionKcal lang={lang} T={T} TOMAS={TOMAS} dist={dist} ajustarToma={ajustarToma}
          kcalBase={profile?.target_kcal>0?profile.target_kcal:0}
          onReset={()=>setDist({dist_desayuno:20,dist_almuerzo:10,dist_comida:30,dist_merienda:10,dist_cena:30})} />
      </div>

      {/* ── Patrón de repetición — ¿cuántos menús distintos a la semana? ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6,marginBottom:4}}>
          {lang==='en'?`${nSec(4,5)} · How often do you cook?`:`${nSec(4,5)} · ¿Cuántas veces cocinas a la semana?`}
        </div>
        <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginBottom:10,lineHeight:1.4}}>
          {lang==='en'
            ?'Repeating meals on several days = less cooking and a cheaper shopping list.'
            :'Repetir comidas varios días = cocinar menos y lista de la compra más barata.'}
        </div>
        <PatronCocina lang={lang} T={T} opciones={PATRONES_OPC} valor={patron} onChange={setPatron} sfx={sfx} />
      </div>

  </>);
  const secAlimentos=(<>
      {/* ── Alimentos que no quiere / alergias (PlanArcade.jsx) ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6,marginBottom:4}}>
          {lang==='en'?`${nSec(5,2)} · Foods you don't want`:`${nSec(5,2)} · Alimentos que no quieres`}
        </div>
        <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginBottom:10,lineHeight:1.4}}>
          {lang==='en'
            ?'Dislikes and allergies. They are kept out of your plan: the food and every recipe that uses it.'
            :'Lo que no te gusta y tus alergias. No aparecerán en tu programación: ni el alimento ni las recetas que lo llevan.'}
        </div>
        <AlimentosDescartados lang={lang} T={T} lista={descartes} onChange={setDescartes} sfx={sfx} />
      </div>

  </>);
  const secRecordatorios=(<>
      {/* ── Recordatorios de suplementación/medicación (opcional, máx. 3) ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6,marginBottom:4}}>
          {lang==='en'?'6 · Supplement/medication reminders':'6 · Recordatorios de suplementación/medicación'}
        </div>
        <div style={{fontSize:11,color:T.t3,fontFamily:"'DM Sans',sans-serif",marginBottom:10,lineHeight:1.4}}>
          {lang==='en'
            ?`Optional. Up to ${MAX_RECS}: name it and set the time. Each one completed = +5 💎.`
            :`Opcional. Hasta ${MAX_RECS}: ponles nombre y hora. Cada uno completado = +5 💎.`}
        </div>
        <Recordatorios lang={lang} T={T} recs={recs} setRecs={setRecs} max={MAX_RECS} horaOk={horaOk}
          iconos={SUPL_IC} aMedias={recsAMedias} sfx={sfx} />
      </div>
  </>);

  return(
    <div style={{paddingBottom:24}}>
      <CabeceraPlan lang={lang} primeraVez={primeraVez} />

      {/* ── Tipo de alimentación ── */}
      <div style={{padding:'12px 16px'}}>
        <div style={{fontFamily:FUENTE_PIXEL,fontSize:8,color:T.au1,textTransform:'uppercase',letterSpacing:'0.04em',textShadow:'1px 1px 0 #000',lineHeight:1.6,marginBottom:10}}>
          {lang==='en'?'1 · Diet type':'1 · Tipo de alimentación'}
        </div>
        {/* Botón-ficha que abre el selector arcade (SelectorPrograma.jsx). Sustituye a la
            rejilla de botones de 06b por orden de Alejandro (6-sep-2026): las fichas se
            deslizan, llevan la oveja del paciente con un objeto por dieta y «¡Elijo esta!»
            devuelve aquí con la elección hecha (se puede volver a abrir y cambiar). */}
        <BotonPrograma lang={lang} T={T} valor={dieta} onAbrir={()=>{sfx&&sfx("tap");setSelectorAbierto(true);}} />
        {selectorAbierto && (
          <SelectorPrograma lang={lang} T={T} Sheep={Sheep} profile={profile} sfx={sfx} valor={dieta}
            onElegir={(v)=>{setDieta(v);setSelectorAbierto(false);}}
            onClose={()=>setSelectorAbierto(false)} />
        )}
      </div>

      {/* La primera vez, solo las dos cosas que nadie más puede decidir: cómo come y qué no quiere
            (24-dic-2026). Lo demás ya lleva un valor que funciona y queda en «Ajustes finos». */}
      {primeraVez&&secAlimentos}
      {primeraVez&&(
        <div style={{padding:'4px 16px 12px'}}>
          <button data-ajustes-finos aria-expanded={finosAbiertos} onClick={()=>{sfx&&sfx("tap");setFinosAbiertos(v=>!v);}}
            style={{width:'100%',minHeight:48,borderRadius:14,border:'1.5px solid rgba(255,255,255,0.18)',background:'none',color:T.t2,fontSize:14,fontWeight:800,cursor:'pointer',fontFamily:"'Nunito',sans-serif"}}>
            {lang==='en'?'Fine-tuning (optional)':'Ajustes finos (opcional)'} {finosAbiertos?'▴':'▾'}
          </button>
        </div>
      )}
      {(!primeraVez||finosAbiertos)&&secFinos}
      {!primeraVez&&secAlimentos}
      {(!primeraVez||finosAbiertos)&&secRecordatorios}

      <BotonesGuardar lang={lang} T={T} onGuardar={guardar} guardando={guardando} total={total} aMedias={recsAMedias}
        generaAlGuardar={!!onGenerar} primeraVez={primeraVez} onCancelar={onClose} sfx={sfx} />
    </div>
  );
}

// ─── RewardsModal — tabla de recompensas por nivel ───────────────────────────
function RewardsModal({onClose, currentLevel}){
  const t=useLang();
  const [filter, setFilter] = React.useState("all");
  const rows = [];
  for(let i=1;i<=500;i++){
    const r=LEVEL_REWARDS[i];
    if(filter==="freemeal" && !r.freeMeal) continue;
    if(filter==="report"   && !r.report)  continue;
    if(filter==="frame"    && !r.frame)   continue;
    rows.push({l:i,...r});
  }
  const lv=currentLevel||1;
  return(
    <div style={{position:"fixed",inset:0,zIndex:12000,background:"rgba(0,0,0,0.9)",
      display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"flex-start",overflowY:"auto",padding:"calc(20px + env(safe-area-inset-top, 0px)) 0 40px"}}><Atras cerrar={onClose}/>
      <div style={{width:"100%",maxWidth:420,padding:"0 16px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{fontSize:11,color:T.au1,fontWeight:900,textTransform:"uppercase",
              letterSpacing:"0.1em",marginBottom:2}}>🎁 {t("rewardsTitle")}</div>
            <div style={{fontSize:22,fontWeight:900,color:T.wh}}>{t("rewardsByLevel")}</div>
          </div>
          <button onClick={onClose} style={{background:T.bgCard,border:`1.5px solid ${T.bW}`,
            borderRadius:12,padding:"8px 16px",color:T.t1,fontWeight:700,cursor:"pointer",
            fontSize:13,fontFamily:"'Nunito',sans-serif"}}>{t("rewardsClose")}</button>
        </div>
        <div style={{display:"flex",gap:8,marginBottom:14}}>
          {[["all",t("rewardsAll")],["freemeal",t("rewardsFreeMeal")],["report",t("rewardsReports")],["frame",t("rewardsFrames")]].map(([k,l])=>(
            <button key={k} onClick={()=>setFilter(k)} style={{
              flex:1,padding:"8px 4px",borderRadius:12,border:"none",fontSize:11,fontWeight:900,
              cursor:"pointer",fontFamily:"'Nunito',sans-serif",
              background:filter===k?T.au1:"rgba(255,255,255,0.07)",
              color:filter===k?"#000":T.t2}}>
              {l}
            </button>
          ))}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          {rows.slice(0,200).map(({l,gems,shield,freeMeal,special})=>{
            const done=l<=lv,current=l===lv;
            const bg=current?alpha(T.au1,0.15):done?alpha(T.g1,0.08):"rgba(255,255,255,0.04)";
            const border=current?`1.5px solid ${T.au2}`:done?`1px solid ${alpha(T.g1,0.2)}`:`1px solid rgba(255,255,255,0.06)`;
            return(
              <div key={l} style={{background:bg,border,borderRadius:14,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:44,height:44,borderRadius:12,flexShrink:0,
                  background:done?alpha(T.g1,0.15):current?alpha(T.au1,0.15):"rgba(255,255,255,0.06)",
                  display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
                  border:done?`1.5px solid ${alpha(T.g1,0.4)}`:current?`1.5px solid ${T.au2}`:`1px solid rgba(255,255,255,0.1)`}}>
                  <div style={{fontSize:9,color:done?T.g1:current?T.au1:T.t3,fontWeight:900}}>
                    {done&&!current?"✅":"Lv"}
                  </div>
                  <div style={{fontSize:13,fontWeight:900,color:done?T.g2:current?T.au1:T.t2}}>{l}</div>
                </div>
                <div style={{flex:1,display:"flex",flexWrap:"wrap",gap:6,alignItems:"center"}}>
                  <span style={{fontSize:12,fontWeight:700,color:T.au1}}>+{gems}💎</span>
                  {freeMeal&&<span style={{fontSize:12,fontWeight:900,color:T.moneda,background:alpha(T.au1,0.12),borderRadius:8,padding:"2px 8px"}}>{t("rewardsFreeMealTag")}</span>}
                  {shield&&<span style={{fontSize:11,color:T.platos,fontWeight:700}}>🛡️ {t("streakShield").replace("🛡️ ","")}</span>}
                  {special&&l===500&&<span style={{fontSize:11,color:T.pur,fontWeight:700}}>{t("rewardsChampion")}</span>}
                </div>
              </div>
            );
          })}
          {filter==="all"&&<div style={{textAlign:"center",padding:"12px 0",fontSize:11,
            color:T.t3,fontFamily:"'DM Sans',sans-serif"}}>
            {t("rewardsShowingLevels",{n:500-lv})}
          </div>}
        </div>
      </div>
    </div>
  );
}


// ─── Error Boundary ──────────────────────────────────────────────────────────
// Límite de errores de una pestaña (MAESTRO-2026-1234): si una pestaña falla, se ve este aviso en su
// sitio y la barra de pestañas sigue funcionando. key={tab} en el contenedor lo reinicia al cambiar.
class LimiteSeccion extends React.Component {
  constructor(p){ super(p); this.state={err:null}; }
  static getDerivedStateFromError(e){ return {err:e}; }
  componentDidCatch(e){ console.error("GBH sección:", e?.message); anotarError("pestaña:" + (this.props.donde || "?"), e); }
  render(){
    if(!this.state.err) return this.props.children;
    const en = this.props.lang==="en";
    return (
      <div role="alert" style={{margin:"24px 0",padding:"22px 18px",borderRadius:18,background:"rgba(255,0,0,0.08)",
        border:"1px solid rgba(255,0,0,0.25)",textAlign:"center",color:T.t1}}>
        <div style={{fontSize:32,marginBottom:8}}>🩹</div>
        <div style={{fontSize:15,fontWeight:900,marginBottom:6}}>{en?"This section did not load properly":"Esta sección no ha cargado bien"}</div>
        <div style={{fontSize:12,color:T.t2,marginBottom:14,fontFamily:"'DM Sans',sans-serif"}}>
          {en?"The rest of the app still works. Try again or switch tab.":"El resto de la app sigue funcionando. Vuelve a intentarlo o cambia de pestaña."}
        </div>
        <button onClick={()=>this.setState({err:null})}
          style={{padding:"10px 24px",background:T.g1,border:"none",borderRadius:14,color:T.t1,fontWeight:900,cursor:"pointer",fontSize:14}}>
          {en?"Retry":"Reintentar"}
        </button>
      </div>
    );
  }
}

class ErrorBoundary extends React.Component {
  constructor(props){ super(props); this.state={err:null}; }
  static getDerivedStateFromError(e){ return {err:e}; }
  componentDidCatch(e){ console.error("GBH:",e.message); anotarError("app", e); }
  render(){
    if(this.state.err){
      const lang=lsGet("gbh:lang","es");
      return(
      <div style={{minHeight:"100vh",background:T.bg,display:"flex",
        flexDirection:"column",alignItems:"center",justifyContent:"center",
        padding:24,color:T.t1,fontFamily:"monospace"}}>
        <div style={{fontSize:48,marginBottom:12}}>💥</div>
        <div style={{fontSize:16,fontWeight:700,color:T.red,marginBottom:12}}>
          {lang==="en"?"App error":"Error en la app"}
        </div>
        <div style={{fontSize:12,color:"rgba(255,255,255,0.75)",background:"rgba(255,0,0,0.12)",
          border:"1px solid rgba(255,0,0,0.3)",borderRadius:8,padding:16,maxWidth:360,
          wordBreak:"break-all",whiteSpace:"pre-wrap",textAlign:"left",lineHeight:1.6}}>
          {this.state.err?.message||String(this.state.err)}
        </div>
        <button onClick={()=>this.setState({err:null})}
          style={{marginTop:20,padding:"12px 28px",background:T.g1,border:"none",
            borderRadius:14,color:T.t1,fontWeight:900,cursor:"pointer",fontSize:15}}>
          {lang==="en"?"Retry":"Reintentar"}
        </button>
      </div>
      );
    }
    return this.props.children;
  }
}
// ─── Botón "Compartir receta" (solo recetas del escaparate público) ──────────
// Aparece en la ficha del recetario y en el visor de la toma del plan cuando la
// receta tiene slug público. Comparte la URL /recetas/<slug>: cada paciente que
// comparte su cena es un anuncio del escaparate con la marca GBH.
export function BotonCompartirReceta({rec,lang,sfx,style}){
  const [copiado,setCopiado]=useState(false);
  if(!rec?.slug||!rec?.publica) return null;
  const compartir=async()=>{
    sfx&&sfx("tap");
    const url=`https://app.gbhnutricion.es/recetas/${rec.slug}`;
    const msg=lang==='en'
      ?`${emojiPlato(rec.nombre,rec.tipo)} ${nomEn(rec.nombre)} — ${Math.round(rec.calorias)} kcal, ${Math.round(rec.proteinas_g)} g protein. Full recipe from my GBH Nutrition plan: ${url}`
      :`${emojiPlato(rec.nombre,rec.tipo)} ${rec.nombre} — ${Math.round(rec.calorias)} kcal y ${Math.round(rec.proteinas_g)} g de proteína. Receta completa de mi plan de GBH Nutrición: ${url}`;
    try{ if(navigator.share){ await navigator.share({text:msg}); return; } }
    catch(e){ if(e?.name==="AbortError") return; }
    try{ await navigator.clipboard.writeText(msg); setCopiado(true); setTimeout(()=>setCopiado(false),2200); }catch{}
  };
  return(
    <button onClick={compartir} style={{width:'100%',marginTop:12,padding:'13px',borderRadius:14,
      border:`1.5px solid ${T.au1}`,background:copiado?'rgba(255,255,255,0.10)':alpha(T.au1,0.08),
      color:T.au1,fontWeight:900,fontSize:13.5,cursor:'pointer',fontFamily:"'Nunito',sans-serif",...style}}>
      {copiado?(lang==='en'?'✅ Link copied!':'✅ ¡Enlace copiado!')
              :`📤 ${lang==='en'?'Share this recipe':'Compartir esta receta'}`}
    </button>
  );
}

// ═══ RECETARIO PÚBLICO (escaparate de captación, sin login) ══════════════════
// /recetas → parrilla de las recetas con publica=true · /recetas/<slug> → ficha.
// Es la puerta de entrada ANTES de la cuenta: quien llega desde un Reel o desde
// el link compartido por un paciente ve la receta completa con sus macros, y el
// CTA lleva al registro (trial 7 días). La ruta se decide UNA vez al cargar
// (constante de sesión) para no violar las reglas de hooks; volver al registro
// es navegación completa (location.href), no pushState.
const RUTA_PUBLICA = typeof window!=='undefined' && /^\/recetas(\/|$)/.test(window.location.pathname);

function RecetasPublicas(){
  const [recetas,setRecetas]=useState(null);          // null=cargando · []=error/vacío
  const [slug,setSlug]=useState(()=>{
    const m=window.location.pathname.match(/^\/recetas\/([a-z0-9-]+)/);
    return m?m[1]:null;
  });
  useEffect(()=>{
    sbLeerTodo("recipes?publica=eq.true&select=id_receta,nombre,tipo,categoria,calorias,proteinas_g,hidratos_g,grasas_g,ingredientes,instrucciones,raciones,slug&order=nombre.asc,id_receta.asc")
      .then(rows=>setRecetas(Array.isArray(rows)?rows:[]))
      .catch(()=>setRecetas([]));
    const onPop=()=>{
      const m=window.location.pathname.match(/^\/recetas\/([a-z0-9-]+)/);
      setSlug(m?m[1]:null);
    };
    window.addEventListener("popstate",onPop);
    return ()=>window.removeEventListener("popstate",onPop);
  },[]);
  const abrir=(s)=>{ window.history.pushState({},"",`/recetas/${s}`); setSlug(s); window.scrollTo(0,0); };
  const volver=()=>{ window.history.pushState({},"","/recetas"); setSlug(null); window.scrollTo(0,0); };
  const irRegistro=()=>{ window.location.href="/"; };
  const r = slug && recetas ? recetas.find(x=>x.slug===slug) : null;

  const Chip=({v,l,c})=>(
    <div style={{flex:1,background:"rgba(255,255,255,0.05)",borderRadius:12,padding:"10px 6px",textAlign:"center"}}>
      <div style={{fontSize:16,fontWeight:900,color:c||T.t1,fontFamily:"'Nunito',sans-serif"}}>{v}</div>
      <div style={{fontSize:9.5,color:T.t2,fontFamily:"'DM Sans',sans-serif"}}>{l}</div>
    </div>
  );
  const CTA=()=>(
    <div style={{background:"linear-gradient(180deg,#1d3a14,#142a0e)",border:`2px solid ${T.au1}`,
      borderRadius:20,padding:"22px 18px",textAlign:"center",marginTop:22}}>
      <div style={{fontSize:30,marginBottom:8}}>🌱</div>
      <div style={{fontWeight:900,fontSize:16.5,color:T.au1,fontFamily:"'Nunito',sans-serif",marginBottom:8,lineHeight:1.35}}>
        ¿Y si tu semana entera estuviera organizada así, a tus calorías?
      </div>
      <div style={{fontSize:12.5,color:T.t1,fontFamily:"'DM Sans',sans-serif",lineHeight:1.6,marginBottom:16}}>
        Programación semanal personalizada, recetas con macros exactos y lista de la compra automática.
        Con un nutricionista real detrás.
      </div>
      <button onClick={irRegistro} style={{width:"100%",padding:"15px",borderRadius:16,border:"none",cursor:"pointer",
        background:`linear-gradient(135deg,${T.g1},${T.g2})`,color:T.t1,fontWeight:900,fontSize:15,
        fontFamily:"'Nunito',sans-serif",boxShadow:`0 5px 0 ${T.g3}`}}>
        Pruébalo gratis 7 días
      </button>
      <div style={{fontSize:10,color:T.t3,marginTop:10,fontFamily:"'DM Sans',sans-serif"}}>
        Sin tarjeta · Cancela cuando quieras
      </div>
    </div>
  );
  const compartir=async(rec)=>{
    const url=`https://app.gbhnutricion.es/recetas/${rec.slug}`;
    const msg=`${emojiPlato(rec.nombre,rec.tipo)} ${rec.nombre} — ${Math.round(rec.calorias)} kcal y ${Math.round(rec.proteinas_g)} g de proteína, receta completa de GBH Nutrición: ${url}`;
    try{ if(navigator.share){ await navigator.share({text:msg}); return; } }
    catch(e){ if(e?.name==="AbortError") return; }
    try{ await navigator.clipboard.writeText(msg); alert("Enlace copiado 📋"); }catch{}
  };

  return(
    <div style={{minHeight:"100vh",background:T.bg,color:T.t1,fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{maxWidth:520,margin:"0 auto",padding:"18px 16px 40px"}}>
        {/* Cabecera de marca */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
          <div style={{fontWeight:900,fontSize:15,color:T.au1,fontFamily:"'Nunito',sans-serif",letterSpacing:"0.06em"}}>
            🌱 GBH NUTRICIÓN
          </div>
          <button onClick={irRegistro} style={{background:alpha(T.au1,0.10),border:`1.5px solid ${T.au1}`,
            borderRadius:12,padding:"8px 14px",color:T.au1,fontWeight:900,fontSize:12,cursor:"pointer",
            fontFamily:"'Nunito',sans-serif"}}>
            Probar gratis
          </button>
        </div>

        {recetas===null&&(
          <div style={{textAlign:"center",padding:"60px 0",color:T.t2}}>Cargando recetas…</div>
        )}

        {recetas&&!r&&(
          <>
            <div style={{fontWeight:900,fontSize:24,fontFamily:"'Nunito',sans-serif",marginBottom:6}}>
              Recetas con macros exactos
            </div>
            <div style={{fontSize:13,color:T.t2,lineHeight:1.6,marginBottom:18}}>
              Una muestra del recetario que siguen nuestros pacientes: calorías y macros calculados
              al gramo, listas para cocinar hoy.
            </div>
            {recetas.length===0&&(
              <div style={{textAlign:"center",padding:"40px 0",color:T.t2}}>
                No se pudieron cargar las recetas. Inténtalo de nuevo en un momento.
              </div>
            )}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {recetas.map(rec=>(
                <button key={rec.slug} onClick={()=>abrir(rec.slug)} style={{display:"flex",alignItems:"center",gap:14,
                  background:"rgba(255,255,255,0.04)",border:"1.5px solid rgba(255,255,255,0.08)",borderRadius:16,
                  padding:"14px 16px",cursor:"pointer",textAlign:"left",width:"100%",boxSizing:"border-box"}}>
                  <div style={{fontSize:30,flexShrink:0}}>{emojiPlato(rec.nombre,rec.tipo)}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:800,fontSize:14.5,color:T.t1,fontFamily:"'Nunito',sans-serif",marginBottom:3}}>
                      {rec.nombre}
                    </div>
                    <div style={{fontSize:11.5,color:T.t2}}>
                      {Math.round(rec.calorias)} kcal · {Math.round(rec.proteinas_g)} g proteína
                    </div>
                  </div>
                  <div style={{color:T.t3,fontSize:20,flexShrink:0}}>›</div>
                </button>
              ))}
            </div>
            <CTA/>
          </>
        )}

        {recetas&&slug&&!r&&(
          <div style={{textAlign:"center",padding:"60px 0",color:T.t2}}>
            Esta receta no existe o dejó de ser pública.
            <div style={{marginTop:14}}>
              <button onClick={volver} style={{background:"none",border:`1.5px solid ${T.au1}`,borderRadius:12,
                padding:"10px 18px",color:T.au1,fontWeight:900,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
                Ver todas las recetas
              </button>
            </div>
          </div>
        )}

        {r&&(
          <>
            <button onClick={volver} style={{background:"none",border:"none",color:T.t2,fontWeight:800,
              fontSize:13,cursor:"pointer",fontFamily:"'Nunito',sans-serif",padding:"0 0 14px",display:"block"}}>
              ‹ Todas las recetas
            </button>
            <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14}}>
              <div style={{fontSize:44,flexShrink:0}}>{emojiPlato(r.nombre,r.tipo)}</div>
              <div>
                <div style={{fontWeight:900,fontSize:20,fontFamily:"'Nunito',sans-serif",lineHeight:1.25}}>{r.nombre}</div>
                <div style={{fontSize:11.5,color:T.au1,fontWeight:800,marginTop:3}}>{r.tipo}{r.categoria?` · ${r.categoria}`:''}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginBottom:16}}>
              <Chip v={`${Math.round(r.calorias)}`} l="kcal" c={T.au1}/>
              <Chip v={`${Math.round(r.proteinas_g)}g`} l="proteínas"/>
              <Chip v={`${Math.round(r.hidratos_g)}g`} l="hidratos"/>
              <Chip v={`${Math.round(r.grasas_g)}g`} l="grasas"/>
            </div>
            <div style={{background:"rgba(255,255,255,0.04)",borderRadius:16,padding:"16px",marginBottom:12}}>
              <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:10}}>
                🛒 Ingredientes{r.raciones>1?` (${r.raciones} raciones)`:''}
              </div>
              {String(r.ingredientes||'').split(/[;\n]|, (?=\d)/).map((ing,i)=>ing.trim()&&(
                <div key={i} style={{fontSize:13.5,lineHeight:1.7,color:T.t1}}>• {ing.trim()}</div>
              ))}
            </div>
            <div style={{background:"rgba(255,255,255,0.04)",borderRadius:16,padding:"16px"}}>
              <div style={{fontSize:10,color:T.au1,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:900,marginBottom:10}}>
                👨‍🍳 Preparación
              </div>
              <div style={{fontSize:13.5,lineHeight:1.8,color:T.t1,whiteSpace:"pre-wrap"}}>{r.instrucciones}</div>
            </div>
            <button onClick={()=>compartir(r)} style={{width:"100%",marginTop:12,padding:"13px",borderRadius:14,
              border:`1.5px solid ${T.au1}`,background:alpha(T.au1,0.08),color:T.au1,fontWeight:900,
              fontSize:14,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
              📤 Compartir esta receta
            </button>
            <CTA/>
          </>
        )}
      </div>
    </div>
  );
}

// /gimnasios → landing para dueños de gimnasio (solo web: en las apps de tienda la ruta no existe).
const RUTA_GIMNASIOS = typeof window!=='undefined' && !ES_NATIVO && /^\/gimnasios\/?$/.test(window.location.pathname);
// /g/SOC-… → enlace que el dueño comparte con sus socios.
const RUTA_SOCIO = typeof window!=='undefined' && !ES_NATIVO && window.location.pathname.match(/^\/g\/([^/]+)\/?$/);

export default function App(){
  if(RUTA_SOCIO) return <ErrorBoundary><React.Suspense fallback={null}><SocioGimnasio codigo={normalizarCodigo(RUTA_SOCIO[1],"SOC")}
    verificar={(c)=>sbPinRpc("gbh_gimnasio_socio_ver",{p_codigo:c})} guardar={(v)=>lsSet("gbh:socio",v)}/></React.Suspense></ErrorBoundary>;
  if(RUTA_GIMNASIOS) return <ErrorBoundary><React.Suspense fallback={null}><Gimnasios
    verificar={(c)=>sbPinRpc("gbh_gimnasio_ver",{p_codigo:c})} guardar={(v)=>lsSet("gbh:gimnasio",v)}/></React.Suspense></ErrorBoundary>;
  if(RUTA_PUBLICA) return <ErrorBoundary><RecetasPublicas/></ErrorBoundary>;
  return <ErrorBoundary><GBHApp/></ErrorBoundary>;
}
