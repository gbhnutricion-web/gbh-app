// ─── Los consejos de tu oveja (24-dic-2026, orden de Alejandro) ─────────────
// «Evaluar todos los posibles escenarios que puedan ocurrirle a un paciente […] diseñar un pop-up con su
//  oveja […] que una vez lo cierre no le vuelva a salir […] para todos los servicios de la app, con un
//  límite de un pop-up diario, para que no agobie.»
//
// Aquí solo se decide QUÉ consejo toca, sin pantalla ni red: se prueba con casos (tests/consejosBo.test.mjs).
//   · Primero la SITUACIÓN (lo que le está pasando hoy) y, si no hay ninguna, un SERVICIO que no usa.
//   · Cada consejo sale UNA vez en la vida: `vistos` trae los ya cerrados.
//   · Uno al día como mucho: `ultimoDia` es el último día en que se enseñó alguno.
//   · Solo hechos comprobables. Lo que no se sabe, no se afirma: la condición devuelve false.

const DIA = 86400000;
const aDia = (k) => { const [y, m, d] = String(k).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d) / DIA; };
export const diasEntre = (a, b) => aDia(b) - aDia(a);

const algoApuntado = (l) => !!(l && (l.diet || l.steps || l.hydration || l.sleep || (l.meals && Object.keys(l.meals).length)));

// Resume en hechos lo que hay en pantalla. Todo lo que falte queda en null.
export function hechos({ hoy, logs, weights, profile }) {
  const conAlgo = (logs || []).filter((l) => l?.date && l.date <= hoy && algoApuntado(l)).map((l) => l.date).sort();
  const ultimo = conAlgo.length ? conAlgo[conAlgo.length - 1] : null;
  const sem = (logs || []).filter((l) => l?.date && diasEntre(l.date, hoy) >= 0 && diasEntre(l.date, hoy) < 7);
  const pes = (weights || []).filter((w) => w?.date && Number(w.weight) > 0 && w.date <= hoy).sort((a, b) => (a.date < b.date ? -1 : 1));
  const up = pes[pes.length - 1] || null, ap = pes[pes.length - 2] || null;
  const meta = Number(profile?.goal_weight) || null;
  return {
    diasSinApuntar: ultimo ? diasEntre(ultimo, hoy) : null,
    diasApuntados: conAlgo.length,
    diasSinPeso: up ? diasEntre(up.date, hoy) : null,
    pesajes: pes.length,
    peso: up ? Number(up.weight) : null,
    subida: up && ap && diasEntre(ap.date, up.date) <= 14 && diasEntre(up.date, hoy) <= 3 ? Number(up.weight) - Number(ap.weight) : null,
    pesoInicial: pes.length ? Number(pes[0].weight) : null,
    meta,
    fuera: sem.reduce((s, l) => s + Object.values(l.meals || {}).filter((v) => v === 'fuera').length, 0),
    dietaSinAgua: sem.filter((l) => (l.diet || Object.keys(l.meals || {}).length) && !l.hydration).length,
    diasConAgua: sem.filter((l) => l.hydration).length,
    pausaAcabo: profile?.pausa_hasta && profile.pausa_hasta < hoy ? diasEntre(profile.pausa_hasta, hoy) : null,
    enPausa: !!(profile?.pausa_desde && profile?.pausa_hasta && profile.pausa_desde <= hoy && profile.pausa_hasta >= hoy),
  };
}

const quierePerder = (c) => c.meta && c.peso && c.meta < c.peso;
const n1 = (x, en) => { const s = (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, ''); return en ? s : s.replace('.', ','); };

// ── 1. Situaciones, por orden de importancia ───────────────────────────────
// si(c): ¿le está pasando? · dest: adónde lleva el botón (null = solo «Entendido»)
export const SITUACIONES = [
  { id: 's_pausa_fin', icono: '🏖️', dest: 'plan:daily', si: (c) => c.pausaAcabo !== null && c.pausaAcabo <= 3 && c.diasSinApuntar !== 0 && c.tienePlan,
    es: ['¡Qué bien verte de vuelta!', 'Tu descanso ha terminado y tu racha sigue donde la dejaste. Empieza por marcar la próxima comida.', 'Ver el plan de hoy'],
    en: ['Good to have you back!', 'Your break is over and your streak is right where you left it. Start by ticking your next meal.', "See today's plan"] },
  { id: 's_mes', icono: '🌱', dest: (c) => (c.plan === 'premium' ? 'peso' : 'objetivo'), si: (c) => c.diasSinApuntar >= 21,
    es: (c) => ['¡Te echaba de menos!', c.plan === 'premium'
      ? 'Ha pasado un tiempo, y no pasa nada. Cuando puedas, pésate: con ese dato tu nutricionista ajusta desde donde estás hoy.'
      : 'Ha pasado un tiempo, y no pasa nada. Repasa tu objetivo con tu peso de hoy: así las calorías salen de donde estás ahora.',
      c.plan === 'premium' ? 'Ir a mi peso' : 'Repasar mi objetivo'],
    en: (c) => ['I missed you!', c.plan === 'premium'
      ? "It's been a while, and that's fine. Weigh in when you can: your nutritionist adjusts from where you are today."
      : "It's been a while, and that's fine. Check your goal with today's weight, so your calories start from where you are now.",
      c.plan === 'premium' ? 'Go to my weight' : 'Check my goal'] },
  { id: 's_semana', icono: '👋', dest: (c) => (c.tienePlan ? 'plan:daily' : null), si: (c) => c.diasSinApuntar >= 7 && c.diasSinApuntar < 21,
    es: (c) => ['¡Hola otra vez!', c.tienePlan
      ? 'Una semana suelta no estropea nada. No intentes recuperarla: marca solo la próxima comida y ya has vuelto.'
      : 'Una semana suelta no estropea nada. No intentes recuperarla: apunta hoy tu agua y ya has vuelto.', c.tienePlan ? 'Marcar una comida' : null],
    en: (c) => ['Hello again!', c.tienePlan
      ? "One week off doesn't ruin anything. Don't try to make up for it: tick just your next meal and you're back."
      : "One week off doesn't ruin anything. Don't try to make up for it: log today's water and you're back.", c.tienePlan ? 'Tick a meal' : null] },
  { id: 's_dias', icono: '😴', dest: 'pausa', si: (c) => c.diasSinApuntar >= 3 && c.diasSinApuntar < 7,
    es: ['¿Unos días liados?', 'Para la próxima vez: si sabes que vas a parar, por un viaje o una enfermedad, pide un descanso y tu racha se queda congelada.', 'Ver el descanso'],
    en: ['Busy few days?', "For next time: if you know you'll stop, because of a trip or an illness, take a break and your streak stays frozen.", 'See breaks'] },
  { id: 's_ayer', icono: '📝', dest: 'plan:ayer', si: (c) => c.diasSinApuntar !== null && c.diasSinApuntar < 3 && c.ayerVacio && c.diaSemana !== 1 && c.tienePlan && c.planDeEstaSemana && c.diasApuntados >= 2,
    es: ['Ayer se quedó en blanco', 'Todavía puedes rellenarlo. En Plan, toca el día de ayer y marca lo que comiste: puedes hacerlo hasta el domingo.', 'Ir a ayer'],
    en: ['Yesterday is still blank', 'You can still fill it in. In Plan, tap yesterday and tick what you ate: you have until Sunday.', 'Go to yesterday'] },
  { id: 's_sin_objetivo', icono: '🎯', dest: 'objetivo', si: (c) => c.plan !== 'premium' && !c.targetKcal,
    es: ['Aún no tienes tus calorías', 'Con unas pocas preguntas te digo cuánto necesitas comer para llegar a tu meta.', 'Calcularlas'],
    en: ["You don't have your calories yet", "Answer a few questions and I'll tell you how much to eat to reach your goal.", 'Work them out'] },
  { id: 's_sin_plan', icono: '📅', dest: 'plan', si: (c) => c.plan === 'standard' && !c.tienePlan && !!c.targetKcal,
    es: ['Tu primera semana te espera', 'Ya tengo tus calorías. Ahora puedo prepararte la semana entera, con sus recetas y su lista de la compra.', 'Preparar mi semana'],
    en: ['Your first week is waiting', 'I have your calories. Now I can prepare your whole week, with recipes and a shopping list.', 'Prepare my week'] },
  { id: 's_peso_hoy', icono: '⚖️', dest: 'peso', si: (c) => c.diasSinPeso >= 8 && c.hoySePesa,
    es: (c) => ['Hoy toca báscula', `Tu último peso es de hace ${c.diasSinPeso} días. En ayunas y después de ir al baño: así se compara bien con el anterior.`, 'Apuntar mi peso'],
    en: (c) => ["It's scale day", `Your last weigh-in was ${c.diasSinPeso} days ago. Do it before breakfast and after the bathroom, so it compares well with the last one.`, 'Log my weight'] },
  { id: 's_peso_ventanas', icono: '⚖️', dest: null, si: (c) => c.diasSinPeso >= 15 && !c.hoySePesa,
    es: (c) => ['Se nos ha pasado la báscula', `Llevas ${c.diasSinPeso} días sin pesarte. No hace falta que sea hoy: te espero ${c.proximoPeso}. Se puede los miércoles, sábados y domingos.`, null],
    en: (c) => ['We missed the scale', `It's been ${c.diasSinPeso} days since your last weigh-in. It doesn't have to be today: see you ${c.proximoPeso}. You can do it on Wednesdays, Saturdays and Sundays.`, null] },
  { id: 's_peso_sube', icono: '🌊', dest: (c) => (c.sexo === 'F' && !c.usa.ciclo ? 'ciclo' : 'peso'), si: (c) => c.subida !== null && c.subida >= 0.5 && quierePerder(c),
    es: (c) => ['Que no te asuste la báscula', c.sexo === 'F' && !c.usa.ciclo
      ? `Ha subido ${n1(c.subida)} kg, y muchas veces es agua. Si tienes la regla, puedes activar tu ciclo y verás qué peso es normal en cada semana.`
      : `Ha subido ${n1(c.subida)} kg, y un pesaje suelto cambia con la sal, el agua o lo que cenaste. Mira la línea de varias semanas.`, c.sexo === 'F' && !c.usa.ciclo ? 'Ver mi ciclo' : 'Ver mi línea'],
    en: (c) => ["Don't let the scale scare you", c.sexo === 'F' && !c.usa.ciclo
      ? `It's up ${n1(c.subida, true)} kg, and it's often water. If you have periods, you can turn on your cycle and see what weight is normal each week.`
      : `It's up ${n1(c.subida, true)} kg, and a single weigh-in changes with salt, water or last night's dinner. Look at the line over several weeks.`, c.sexo === 'F' && !c.usa.ciclo ? 'See my cycle' : 'See my line'] },
  { id: 's_meta_cerca', icono: '🏁', dest: 'peso', si: (c) => c.meta && c.peso && c.pesoInicial && c.pesajes >= 3 && Math.abs(c.pesoInicial - c.meta) >= 2 && Math.abs(c.peso - c.meta) <= 1 && Math.abs(c.peso - c.meta) > 0 && (c.pesoInicial > c.meta) === (c.peso > c.meta),
    es: (c) => ['¡Ya casi estás!', `Te ${n1(Math.abs(c.peso - c.meta)) === '1' ? 'queda' : 'quedan'} ${n1(Math.abs(c.peso - c.meta))} kg para tu meta. Mantén lo que haces: el último tramo suele ir más despacio, y es normal.`, 'Ver mi progreso'],
    en: (c) => ['Almost there!', `You're ${n1(Math.abs(c.peso - c.meta), true)} kg from your goal. Keep doing what you do: the last stretch is often slower, and that's normal.`, 'See my progress'] },
  { id: 's_fuera', icono: '🍽️', dest: 'plan:daily', si: (c) => c.fuera >= 2 && c.tienePlan,
    es: ['¿Comiste otra cosa?', 'Perfecto, también cuenta. Al marcar que comiste fuera del plan, dime qué fue y verás tus calorías reales del día.', 'Ir al plan de hoy'],
    en: ['Ate something else?', "Great, it counts too. When you mark a meal as off-plan, tell me what it was and you'll see your real calories for the day.", "Go to today's plan"] },
  { id: 's_agua', icono: '💧', dest: null, si: (c) => c.dietaSinAgua >= 4 && c.diasConAgua === 0,
    es: ['¿Y el agua?', 'Esta semana apuntas tus comidas, pero ningún vaso. Toca uno en Inicio cada vez que bebas: la meta son unos 2 litros.', null],
    en: ['What about water?', 'You log your meals this week, but no glasses. Tap one on Home every time you drink: the goal is about 2 litres.', null] },
];

// ── 2. Servicios: uno por cada cosa que la app sabe hacer ──────────────────
// si(c) exige que lo tenga a mano (por plan y por móvil) y que aún no lo use.
export const SERVICIOS = [
  { id: 'v_avisos', icono: '🔔', dest: 'avisos', si: (c) => c.nativo && !c.usa.avisos,
    es: ['¿Te lo recuerdo yo?', 'Puedo avisarte de tus comidas, de tus suplementos y del día de báscula. Tú eliges cuáles.', 'Elegir avisos'],
    en: ['Shall I remind you?', 'I can remind you of meals, supplements and scale day. You choose which ones.', 'Choose reminders'] },
  { id: 'v_lista', icono: '🛒', dest: 'plan:lista', si: (c) => c.tienePlan && !c.usa.lista,
    es: ['Tu lista de la compra, hecha', 'Bueno, casi: tienes la lista de toda la semana, ordenada por secciones. Ve marcando lo que metes en el carro.', 'Abrir la lista'],
    en: ['Your shopping is done', 'Well, almost: you have the whole week’s list, sorted by section. Tick things off as you go.', 'Open the list'] },
  { id: 'v_cambiar', icono: '🔄', dest: 'plan:daily', si: (c) => c.tienePlan && !c.esPrueba && c.gemas >= 10,
    es: ['¿Un plato no te apetece?', 'Ábrelo en tu plan y toca «Cambiar». Por 10 💎 te doy otro que encaja en la misma comida.', 'Ir al plan de hoy'],
    en: ["Don't fancy a dish?", 'Open it in your plan and tap “Change”. For 10 💎 I’ll give you another one that fits the same meal.', "Go to today's plan"] },
  { id: 'v_foto', icono: '📸', dest: 'foto', si: (c) => c.foto && !c.usa.foto,
    es: ['Hazle una foto a tu plato', 'Si comes algo que no está en tu plan, hazle una foto y te digo las calorías aproximadas.', 'Probar la foto'],
    en: ['Snap your plate', "If you eat something that isn't in your plan, take a photo and I'll estimate the calories.", 'Try it'] },
  { id: 'v_barras', icono: '🏷️', dest: 'plan:daily', si: (c) => c.tienePlan && c.escaner,
    es: ['Escanea y listo', '¿Has comido algo de paquete? En «Añadir algo más», escanea el código de barras y me ahorras buscarlo.', 'Ir al plan de hoy'],
    en: ['Scan and done', 'Had something packaged? In “Add something”, scan the barcode and I’ll find it for you.', "Go to today's plan"] },
  { id: 'v_agua', icono: '💧', dest: null, si: (c) => c.diasConAgua === 0 && c.diasApuntados >= 1,
    es: ['Un vaso, un toque', 'En Inicio tienes tus vasos de agua. Toca uno cada vez que bebas y suma puntos al llegar a la meta.', null],
    en: ['One glass, one tap', 'Your water glasses are on Home. Tap one each time you drink and earn points when you reach the goal.', null] },
  { id: 'v_pasos', icono: '👟', dest: 'home:pasos', si: (c) => c.nativo && !c.usa.pasos,
    es: ['Tus pasos, solos', 'Tu móvil ya los cuenta. Si me dejas leerlos, no tendrás que apuntarlos nunca más.', 'Conectar mis pasos'],
    en: ['Your steps, automatic', 'Your phone already counts them. If you let me read them, you’ll never have to log them again.', 'Connect my steps'] },
  { id: 'v_medidas', icono: '📏', dest: 'medidas', si: (c) => c.pesajes >= 2 && !c.usa.medidas,
    es: ['La báscula no lo cuenta todo', 'A veces el peso no baja y la cintura sí. Apunta tus medidas y lo verás.', 'Apuntar medidas'],
    en: ["The scale doesn't tell it all", "Sometimes your weight stays put and your waist doesn't. Log your measurements and you'll see it.", 'Log measurements'] },
  { id: 'v_seguimiento', icono: '📊', dest: 'plan:seguimiento', si: (c) => c.tienePlan && c.diasApuntados >= 7,
    es: ['Mira lo que llevas hecho', 'Con lo que apuntas te dibujo el mes: qué comidas se te dan bien y cuáles cuestan más.', 'Ver mi seguimiento'],
    en: ["See what you've done", 'I turn what you log into a monthly picture: which meals go well and which are harder.', 'See my tracking'] },
  { id: 'v_guardar', icono: '⭐', dest: 'receta', si: (c) => !c.usa.guardadas && c.gemas >= 20,
    es: ['Guarda las que te gusten', 'Cuando una receta te encante, guárdala por 20 💎 y la tendrás siempre en la pestaña Recetas.', 'Ver recetas'],
    en: ['Keep the ones you love', "When you love a recipe, save it for 20 💎 and you'll always find it in the Recipes tab.", 'See recipes'] },
  { id: 'v_estilo', icono: '🕹️', dest: 'plan:config', si: (c) => c.plan === 'standard' && c.tienePlan,
    es: ['Cambia de estilo cuando quieras', 'Vegetariana, sin gluten, vegana… Antes de preparar tu semana puedes elegir otra programación.', 'Ver las opciones'],
    en: ['Change style any time', 'Vegetarian, gluten-free, vegan… You can pick another programme before preparing your week.', 'See the options'] },
  { id: 'v_densidad', icono: '🚦', dest: 'plan:config', si: (c) => c.plan === 'standard' && c.tienePlan,
    es: ['¿Te quedas con hambre?', 'Al preparar tu semana, pon el semáforo en verde: mismas calorías, con platos más grandes.', 'Ver el semáforo'],
    en: ['Still hungry?', 'When you prepare your week, set the traffic light to green: same calories, bigger plates.', 'See the traffic light'] },
  { id: 'v_cafeina', icono: '☕', dest: 'cafeina', si: (c) => c.supl && !c.usa.cafeina,
    es: ['¿Café antes de entrenar?', 'Te calculo cuánta cafeína te conviene y a qué hora, para que no te quite el sueño.', 'Calcularlo'],
    en: ['Coffee before training?', "I'll work out how much caffeine suits you and when, so it doesn't cost you sleep.", 'Work it out'] },
  { id: 'v_creatina', icono: '💪', dest: 'creatina', si: (c) => c.supl && !c.usa.creatina,
    es: ['¿Tomas creatina?', 'Dime cuánto entrenas y te digo tu dosis diaria. Son pocas preguntas.', 'Calcular mi dosis'],
    en: ['Do you take creatine?', "Tell me how much you train and I'll give you your daily dose. Just a few questions.", 'Work out my dose'] },
  { id: 'v_ciclo', icono: '🌙', dest: 'ciclo', si: (c) => c.sexo === 'F' && !c.usa.ciclo && c.pesajes >= 2,
    es: ['Tu ciclo también pesa', 'Si tienes la regla, algunas semanas retienes más agua. Actívalo y tu peso esperado lo tendrá en cuenta.', 'Ver mi ciclo'],
    en: ['Your cycle weighs in too', 'If you have periods, some weeks you hold more water. Turn it on and your expected weight will allow for it.', 'See my cycle'] },
  { id: 'v_quiz', icono: '🧠', dest: 'quiz', si: (c) => !c.usa.quiz && !c.quizHoy,
    es: ['Una pregunta al día', 'Aprende algo de nutrición en un minuto y llévate puntos y 💎.', 'Jugar el quiz'],
    en: ['One question a day', 'Learn something about nutrition in a minute and win points and 💎.', 'Play the quiz'] },
  { id: 'v_ruleta', icono: '🎡', dest: 'ruleta', si: (c) => !c.usa.ruleta && !c.ruletaHoy,
    es: ['Tienes una tirada gratis', 'La ruleta se gira una vez al día y siempre toca algo.', 'Girar la ruleta'],
    en: ['You have a free spin', 'Spin the wheel once a day. You always win something.', 'Spin the wheel'] },
  { id: 'v_desafios', icono: '🏆', dest: 'desafios', si: (c) => !c.usa.desafios,
    es: ['Tres retos por semana', 'Cada lunes cambian. Muchos se cumplen solos con lo que ya haces: solo falta recoger el premio.', 'Ver mis desafíos'],
    en: ['Three challenges a week', 'They change every Monday. You’ll complete many just by doing what you do: remember to collect the prize.', 'See my challenges'] },
  { id: 'v_juego', icono: '⚔️', dest: 'juego', si: (c) => !c.usa.juego && c.gemas >= 1,
    es: ['¿Echamos una partida?', 'Elige superhéroe y rétate con otra persona de la app. Cada partida cuesta 1 💎 y entras en la clasificación.', 'Jugar'],
    en: ['Fancy a game?', 'Pick a superhero and duel another player. Each game costs 1 💎 and gets you on the leaderboard.', 'Play'] },
  { id: 'v_bo', icono: '🎨', dest: 'bo', si: (c) => !c.usa.bo,
    es: ['¿Me pones guapo?', 'Puedes elegir mi nombre, mi color y mi ropa.', 'Vestirme'],
    en: ['Will you dress me up?', 'You can pick my name, my colour and my clothes.', 'Dress me up'] },
  { id: 'v_gym', icono: '🏋️', dest: 'perfil', si: (c) => c.puedeGym && !c.usa.gym && c.plan !== 'premium' && !c.dueno,
    es: ['¿Vienes de un gimnasio?', 'Si te dieron un código, mételo en tu perfil y verás la clasificación de tu gimnasio.', 'Meter mi código'],
    en: ['Did your gym send you?', "If they gave you a code, enter it in your profile and you'll see your gym's leaderboard.", 'Enter my code'] },
  { id: 'v_rank_gym', icono: '🥇', dest: 'ranking:gym', si: (c) => c.usa.gym,
    es: ['Tu gimnasio también compite', 'En Progreso tienes una clasificación solo con la gente de tu gimnasio.', 'Ver la clasificación'],
    en: ['Your gym competes too', 'In Progress there is a leaderboard with just the people from your gym.', 'See the leaderboard'] },
  { id: 'v_ranking', icono: '📈', dest: 'ranking', si: (c) => !c.usa.gym && c.diasApuntados >= 3,
    es: ['¿En qué puesto vas?', 'Cada cosa que apuntas suma puntos. Mira cómo vas en la clasificación.', 'Ver la clasificación'],
    en: ["What's your position?", 'Everything you log earns points. See how you’re doing on the leaderboard.', 'See the leaderboard'] },
  { id: 'v_escudo', icono: '🛡️', dest: null, si: (c) => c.racha >= 3 && c.escudos === 0 && c.gemas >= 200,
    es: ['Protege tu racha', 'Tienes gemas para un escudo. Si un día se te olvida apuntar, él salva tu racha por ti. Está en Inicio, en tu racha.', null],
    en: ['Protect your streak', 'You have enough gems for a shield. If you forget to log one day, it saves your streak. Find it on Home, in your streak.', null] },
  { id: 'v_pareja', icono: '💑', dest: 'pareja', si: (c) => c.tienePlan && !c.usa.pareja,
    es: ['¿Coméis juntos en casa?', 'Si tu pareja también usa la app, vinculad las cuentas: cocináis una vez para los dos y con una sola lista de la compra.', 'Ver cómo'],
    en: ['Do you eat together at home?', 'If your partner uses the app too, link your accounts: cook once for both of you, with a single shopping list.', 'See how'] },
  { id: 'v_invitar', icono: '🎁', dest: 'invitar', si: (c) => !c.ios && !c.dueno && c.codigoAmigo && c.diasApuntados >= 14,
    es: ['Mejor en compañía', 'Por cada amigo que invites y se quede, un mes gratis para ti. Tu código está en la pestaña Tú.', 'Ver mi código'],
    en: ['Better together', 'For every friend you invite who stays, you get a free month. Your code is in the You tab.', 'See my code'] },
  { id: 'v_fuentes', icono: '📚', dest: 'fuentes', si: (c) => c.diasApuntados >= 5,
    es: ['Nada me lo invento', 'Cada recomendación sale de estudios publicados. Si tienes curiosidad, aquí están, con su enlace.', 'Ver las fuentes'],
    en: ["I don't make things up", 'Every recommendation comes from published studies. If you’re curious, here they are, with links.', 'See the sources'] },
  { id: 'v_afiliados', icono: '🏋️', dest: 'afiliados', si: (c) => c.dueno,
    es: ['Tu gimnasio, en una barra', 'En Afiliados ves cuánta gente de tu gimnasio se ha dado de alta y lo que supone para ti.', 'Ver mis afiliados'],
    en: ['Your gym, in one bar', 'In Affiliates you can see how many of your members have joined and what it means for you.', 'See my affiliates'] },
];

export const CONSEJOS = [...SITUACIONES, ...SERVICIOS];

// ¿Qué toca hoy? Devuelve {id, icono, titulo, cuerpo, boton, dest} o null.
// ctx = hechos() + lo que solo sabe la pantalla (plan, usa, gemas, nativo…).
export function elegirConsejo(ctx, { vistos = {}, ultimoDia = '', hoy, lang = 'es' } = {}) {
  if (!ctx || !hoy) return null;
  if (ultimoDia === hoy) return null;                       // uno al día
  if (Object.values(vistos || {}).includes(hoy)) return null;   // …también si hoy cerró uno en otro móvil
  if (ctx.enPausa) return null;                             // ha pedido descanso: silencio
  if (!(ctx.diasDesdeAlta >= 1)) return null;               // el primer día ya tiene tutorial
  const c = { usa: {}, gemas: 0, racha: 0, escudos: 0, nombreBo: 'Bo', ...ctx };
  c.usa = ctx.usa || {};
  for (const k of CONSEJOS) {
    if (vistos[k.id]) continue;
    let toca = false;
    try { toca = !!k.si(c); } catch { toca = false; }
    if (!toca) continue;
    return pintarConsejo(k, c, lang);
  }
  return null;
}

export function pintarConsejo(k, c, lang = 'es') {
  const f = lang === 'en' ? k.en : k.es;
  const [titulo, cuerpo, boton] = typeof f === 'function' ? f(c) : f;
  const dest = typeof k.dest === 'function' ? k.dest(c) : k.dest;
  return { id: k.id, icono: k.icono, titulo, cuerpo, boton: dest ? boton : null, dest: dest || null };
}

// Lo cerrado en este móvil y lo guardado en la cuenta, juntos: nunca se pierde un «ya visto».
export const unirVistos = (a, b) => ({ ...(a || {}), ...(b || {}) });
