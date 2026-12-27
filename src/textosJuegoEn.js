// ─── Textos en inglés del juego, de la oveja, de la ruleta, de los cofres y de los avisos ───
// tx("texto en español") devuelve el inglés si la app está en inglés; si no hay traducción,
// deja el español. Los números viajan como «#»: "Te quedan 2 hoy" busca "Te quedan # hoy".
// Las variables de texto van con llaves: tx("Personalizar a {n}", { n: nombre }).
const TEXTOS = {
  // Zona de juego
  "Zona de juego": "Game zone", "🐑 Zona de juego": "🐑 Game zone",
  "Puedes jugar un total de": "You can play up to", "3 partidas al día": "3 games a day",
  "Cada partida cuesta un diamante 💎": "Each game costs one diamond 💎",
  "Te quedan # hoy": "# left today", "Sin partidas por hoy — ¡vuelve mañana!": "No games left today — come back tomorrow!",
  "Hoy:": "Today:", "Semana:": "Week:", "Jugar": "Play",
  "⏳ Leyendo tus partidas…": "⏳ Loading your games…", "⏳ Siguiente partida en # s": "⏳ Next game in # s",
  "⚔️ Te han retado # vez": "⚔️ You've been challenged once", "⚔️ Te han retado # veces": "⚔️ You've been challenged # times",
  "# victoria": "# win", "# victorias": "# wins", "# derrota": "# loss", "# derrotas": "# losses",
  "puntos": "points", "⚔️ Devolver el golpe": "⚔️ Strike back", "Elige tu juego": "Choose your game",
  "El Salto del Rebaño": "Flock Jump",
  "Toca para saltar lobos al atardecer. Los cuervos no matan: te empujan hacia atrás.": "Tap to jump over wolves at dusk. Crows won't end your run: they push you back.",
  "La Cámara del Banco": "The Bank Vault",
  "Salta entre bloques y recoge monedas €. Si caes al hueco o te come el borde, fin.": "Jump between blocks and collect € coins. Fall into a gap or touch the edge and it's over.",
  "El Vuelo de Bo": "Bo's Flight",
  "Desliza ↑↓: la avioneta se queda donde la dejes. Esquiva cuervos y atraviesa los anillos dorados por dentro.": "Swipe ↑↓: the plane stays where you leave it. Dodge crows and fly through the golden rings.",
  "El Rey Lobo": "The Wolf King",
  "Disparas sola. Jefe abajo: salta su bola y acierta desde el suelo. Jefe arriba: no saltes… salvo para darle.": "You shoot automatically. Boss down: jump his ball and hit him from the ground. Boss up: don't jump… unless it's to hit him.",
  "Duelo de Ovejas": "Sheep Duel",
  "Elige rival y combate por cartas: ⚔️ 🛡️ 🍎. El rival aprende tu patrón, 🛡️ contra 🛡️ desgasta a los dos y a los # turnos gana quien tenga más PS. El ganador le quita # puntos al perdedor; encadenar duelos suma botín creciente a la partida (#, #, #…).":
    "Pick a rival and fight with cards: ⚔️ 🛡️ 🍎. Your rival learns your pattern, 🛡️ against 🛡️ wears you both down, and after # turns whoever has more HP wins. The winner takes # points from the loser; winning duels in a row adds a growing bonus to your game (#, #, #…).",
  "💥 ¡{n} ha tropezado!": "💥 {n} tripped!", "Puntos: # · Récord: #": "Points: # · Best: #",
  "+# pts a tu marcador → esta semana llevas #": "+# pts to your score → # so far this week",
  "Volver": "Back", "Para jugar otra vez, paga una gema 💎 desde el botón de la oveja": "To play again, spend a gem 💎 from the sheep button",
  // Duelo y lienzo del juego
  "DUELO DE OVEJAS": "SHEEP DUEL", "Elige a tu rival": "Choose your rival", "Buscando al rebaño…": "Looking for the flock…",
  "Aún no hay rivales con puntos esta semana": "No rivals with points yet this week", "Entrena contra Bo: nadie pierde puntos": "Train against Bo: nobody loses points",
  "«entrenador»": "“coach”", "Amistoso": "Friendly", "Sin robo de puntos · el botín de partida sí cuenta": "No points stolen · the game bonus still counts",
  "Aleatorio": "Random", "¿?": "??", "Ganador +# · Perdedor −#": "Winner +# · Loser −#", "Turno #/#": "Turn #/#",
  "Elige una carta": "Choose a card", "🐑 Tu Bo": "🐑 Your Bo", "Empate": "Draw", "¡Victoria!": "Victory!", "Derrota…": "Defeat…",
  "Sin cambios en el marcador": "Score unchanged", "Amistoso · sin robo de puntos": "Friendly · no points stolen",
  "+# puntos": "+# points", "−# puntos": "−# points", "Límite de # turnos · decide quien tenga más PS": "#-turn limit · whoever has more HP wins",
  "+# a la partida": "+# to this game", "+# a la partida  ·  #ª seguida": "+# to this game  ·  # in a row",
  "Esta semana llevas # pts": "# pts so far this week", "🔮 Pasar al siguiente juego": "🔮 On to the next game",
  "🎲 Otro duelo · rival aleatorio": "🎲 Another duel · random rival", "Toca para terminar la partida": "Tap to finish the game", "¡Prepárate!": "Get ready!",
  // Avisos
  "Datos sincronizados": "Data synced", "# acción enviada a la nube ✅": "# action sent to the cloud ✅", "# acciones enviadas a la nube ✅": "# actions sent to the cloud ✅",
  "El servidor no ha aceptado la partida": "The server didn't accept the game", "Motivo: {m}. Te devolvemos el diamante.": "Reason: {m}. Your diamond is back.",
  "Partida guardada": "Game saved", "Tus # pts ya están en el marcador.": "Your # pts are on the board.",
  "Guardando la partida anterior": "Saving your last game", "Un momento y podrás jugar la siguiente.": "One moment and you can play the next one.",
  "Guardando tu partida anterior": "Saving your last game",
  "Tus # pts aún no han llegado al servidor. Se envían solos en cuanto haya conexión; después podrás jugar.": "Your # pts haven't reached the server yet. They'll be sent as soon as you're online; then you can play.",
  "Siguiente partida en # s": "Next game in # s", "El servidor pide # segundos entre partidas; así no se pierde ningún diamante.": "There's a #-second wait between games, so no diamond gets lost.",
  "Sin diamantes": "No diamonds", "Cada partida cuesta # 💎. Los consigues con las misiones diarias, el quiz y la ruleta.": "Each game costs # 💎. Earn them with daily missions, the quiz and the wheel.",
  "Partida pendiente de guardar": "Game waiting to be saved", "Tus # pts no se pierden: se envían solos en cuanto haya conexión.": "Your # pts are safe: they'll be sent as soon as you're online.",
  "Ya has jugado las # partidas de hoy": "You've played today's # games", "Te devolvemos el diamante. Mañana hay más.": "Your diamond is back. More tomorrow.",
  "Partida demasiado seguida": "Too soon after the last game", "El servidor pide # s entre partidas. Te devolvemos el diamante.": "There's a # s wait between games. Your diamond is back.",
  "Marcador no válido": "Invalid score", "El servidor no acepta más de # puntos por partida. Te devolvemos el diamante.": "The server accepts up to # points per game. Your diamond is back.",
  "Cuenta no encontrada": "Account not found", "Vuelve a entrar en la app. Te devolvemos el diamante.": "Please sign in again. Your diamond is back.",
  "¡#.# pasos!": "#,# steps!", "Meta de pasos alcanzada ✅": "Step goal reached ✅",
  "¡Tendencia bajando!": "Trending down!", "La línea va en la dirección correcta 💚": "The line is heading the right way 💚", "Máximo #MB": "#MB maximum",
  // Misiones, ruleta y cofres
  "¡Día Perfecto!": "Perfect day!", "Todas las misiones completadas": "All missions completed",
  "🎰 Ruleta diaria": "🎰 Daily wheel", "🎰 ¡Girar ya!": "🎰 Spin now!", "⏳ Girando…": "⏳ Spinning…", "¡Has ganado!": "You won!", "¡Recoger!": "Collect!",
  "GBH NUTRICIÓN · RULETA DIARIA": "GBH NUTRITION · DAILY WHEEL",
  "Cofre de Oro": "Gold chest", "Cofre de Plata": "Silver chest", "Cofre de Bronce": "Bronze chest",
  "¡{c} listo!": "{c} ready!", "¡Ábrelo! 🎉": "Open it! 🎉", "# día para abrirlo": "# day to go", "# días para abrirlo": "# days to go",
  "Racha #/# días": "Streak #/# days", "🎁 ¡Abrir {c}!": "🎁 Open {c}!", "⚡ ¡Doble XP!": "⚡ Double XP!", "💎 ¡Doble gemas!": "💎 Double gems!",
  "Abriendo...": "Opening...", "Recompensa de racha": "Streak reward", "Gemas 💎": "Gems 💎", "← Inicio": "← Home",
  "Juego": "Game", "Puntos de juego · se reinicia cada lunes": "Game points · resets every Monday",
  // Panel de la oveja
  "🎨 Personalizar a {n}": "🎨 Customise {n}", "Nombre": "Name", "máx. #": "max. #", "🎭 Carácter": "🎭 Personality",
  "El carácter añade coletillas a los mensajes de {n} — toca el bocadillo para probarlo.": "Personality adds a little line to {n}'s messages — tap the speech bubble to try it.",
  "🎨 Color y skins": "🎨 Colour and skins", "🏆 Selecciones · Mundial #": "🏆 National teams · World Cup #",
  "Viste a {n} con los colores de tu selección durante el Mundial. ⚽": "Dress {n} in your national team's colours for the World Cup. ⚽",
  "#/# · libre": "#/# · empty", "🔒 desde Nv #": "🔒 from Lv #", "Nv #": "Lv #",
  "Aún no hay nada desbloqueado aquí. La primera pieza llega al": "Nothing unlocked here yet. The first piece arrives at",
  "— sigue registrando para subir de nivel. 💪": "— keep logging to level up. 💪",
  "🎭 Conjuntos completos": "🎭 Full outfits", "Tocar un conjunto equipa sus piezas desbloqueadas. Todas son combinables entre sets.": "Tapping an outfit puts on its unlocked pieces. You can mix pieces from any outfit.",
  "↺ Restablecer oveja original": "↺ Reset to the original sheep", "✓ Aplicar cambios": "✓ Apply changes",
  "Cabeza": "Head", "Cuernos": "Horns", "Cara": "Face", "Cuello": "Neck", "Espalda": "Back", "Orejas": "Ears", "Cola": "Tail",
  "Blanca": "White", "Marrón": "Brown", "Gris": "Grey", "Azul": "Blue", "Negra": "Black", "Roja": "Red", "Naranja": "Orange", "Rosa": "Pink", "Morada": "Purple",
  "Dálmata": "Dalmatian", "Payasa": "Clown", "Verde GBH": "GBH green", "Verde": "Green", "Esqueleto": "Skeleton", "Arcoíris": "Rainbow", "Dorada": "Golden",
  "Brasil": "Brazil", "Francia": "France", "España": "Spain", "Inglaterra": "England", "Alemania": "Germany", "Países Bajos": "Netherlands", "Bélgica": "Belgium",
  "Croacia": "Croatia", "Noruega": "Norway", "México": "Mexico", "EE. UU.": "USA", "Canadá": "Canada", "Marruecos": "Morocco", "Japón": "Japan",
  "Alitas de ángel": "Angel wings", "Aureola de ángel": "Angel halo", "Bufanda GBH": "GBH scarf", "Burro": "Donkey", "Búho verde": "Green owl",
  "Campeón GBH": "GBH Champion", "Capa de héroe": "Hero cape", "Capa estrellada": "Starry cape", "Casco de soldado": "Soldier helmet", "Chistera": "Top hat",
  "Cinta deportiva": "Sports headband", "Cinturón de campeón": "Champion belt", "Cofia sanitaria": "Nurse cap", "Cola de burro": "Donkey tail", "Cola de pompón": "Pompom tail",
  "Cola de unicornio": "Unicorn tail", "Cola de zorro": "Fox tail", "Conejo": "Rabbit", "Corbata": "Tie", "Corona Campeón": "Champion crown", "Cuerno de unicornio": "Unicorn horn",
  "Cuernos de carnero": "Ram horns", "Cuernos de demonio": "Devil horns", "Enfermería": "Nurse", "Flor": "Flower", "Fonendoscopio": "Stethoscope", "Gafas de aviador": "Aviator glasses",
  "Gafas de sol": "Sunglasses", "Gorra de policía": "Police cap", "Gorro de chef": "Chef hat", "Gorro de dormir": "Nightcap", "Gorro de lana": "Woolly hat", "Lazo de lunares": "Polka-dot bow",
  "Loro al hombro": "Shoulder parrot", "Mago": "Wizard", "Mascarilla": "Face mask", "Monóculo": "Monocle", "Nariz de payaso": "Clown nose", "Orejas de burro": "Donkey ears",
  "Orejas de conejo": "Rabbit ears", "Orejas de zorro": "Fox ears", "Oveja clásica GBH": "Classic GBH sheep", "Pajarita": "Bow tie", "Parche pirata": "Pirate patch", "Payaso": "Clown",
  "Pañuelo de cocina": "Kitchen neckerchief", "Peluca de colores": "Rainbow wig", "Penachos de búho": "Owl tufts", "Pico de búho": "Owl beak", "Pirata": "Pirate", "Policía": "Police",
  "Ricachón": "Tycoon", "Sombrero de mago": "Wizard hat", "Sombrero vaquero": "Cowboy hat", "Tricornio": "Tricorne", "Unicornio": "Unicorn", "Vaquero": "Cowboy", "Zorro": "Fox", "Ángel": "Angel",
  "Capitán Brócoli": "Captain Broccoli", "Casco de brócoli": "Broccoli helmet", "Antifaz de hoja": "Leaf mask", "Capa de hoja": "Leaf cape",
  "Estela Cometa": "Stella Comet", "Casco de cometa": "Comet helmet", "Visor espacial": "Space visor", "Capa de la noche": "Night-sky cape",
  "Doña Marea": "Lady Tide", "Cresta de ola": "Wave crest", "Antifaz de ola": "Wave mask", "Capa de mar": "Sea cape",
  "Barón Azúcar": "Baron Sugar", "Chistera de caramelo": "Candy top hat", "Bigote de caramelo": "Candy moustache", "Capa de caramelo": "Candy cape",
  "Rey Brasa": "King Ember", "Cuernos de lava": "Lava horns", "Grietas de lava": "Lava cracks", "Rocas de volcán": "Volcano rocks",
  "Reina Témpano": "Queen Icicle", "Corona de hielo": "Ice crown", "Antifaz de escarcha": "Frost mask", "Capa de nieve": "Snow cape",
  "Optimista": "Optimist", "Gruñona": "Grumpy", "Melancólica": "Melancholic", "Teatrera": "Drama queen",
  // Coletillas del carácter
  "¡Y recuerda: tú puedes con esto y con más! 💪": "And remember: you can handle this and more! 💪",
  "¡Hoy va a ser un día ESTUPENDO, lo presiento!": "Today is going to be a GREAT day, I can feel it!",
  "¡Cada día que pasa estás más cerca! ✨": "You're closer with every day that goes by! ✨",
  "¡Beee-nial, sigamos así!": "Baaa-rilliant, let's keep it up!",
  "¡El rebaño entero cree en ti! 🐑🐑🐑": "The whole flock believes in you! 🐑🐑🐑",
  "¡Si yo puedo con esta lana en agosto, tú puedes con todo!": "If I can cope with this wool in August, you can cope with anything!",
  "...no es que a ti te importe mucho, claro. 🙄": "...not that you care much, of course. 🙄",
  "Beee. Sí, lo dice una oveja. ¿Algún problema?": "Baaa. Yes, a sheep said it. Got a problem?",
  "...te lo repito porque ayer ni me escuchaste.": "...I'm repeating it because you didn't listen yesterday.",
  "Y no me hagas repetirlo, que se me gasta la lana.": "And don't make me say it again, it wears out my wool.",
  "...aunque tú harás lo que te dé la gana, como siempre. 😒": "...though you'll do whatever you like, as always. 😒",
  "De nada, ¿eh? Un 'gracias' no estaría de más.": "You're welcome, by the way. A 'thank you' wouldn't hurt.",
  "...en fin, todo pasa. Como el otoño en la pradera. ☁️": "...oh well, everything passes. Like autumn in the meadow. ☁️",
  "*suspiro lanudo*... qué bonito era todo antes.": "*woolly sigh*... how lovely everything used to be.",
  "...como decía mi abuela oveja: beee. Cuánta razón tenía.": "...as my grandma sheep used to say: baaa. How right she was.",
  "La vida es un prado... y a veces llueve. 🌧️": "Life is a meadow... and sometimes it rains. 🌧️",
  "...me he acordado de mi esquilada de #. No preguntes.": "...I just remembered my # shearing. Don't ask.",
  "Qué le vamos a hacer... *mira al horizonte*": "What can you do... *gazes at the horizon*",
  "¡¡Y ESCRÍBELO EN TU CORAZÓN!! *cae sobre la hierba*": "AND WRITE IT IN YOUR HEART!! *collapses on the grass*",
  "...*pausa dramática*... eso es TODO. Telón. 🎭": "...*dramatic pause*... that is ALL. Curtain. 🎭",
  "¡Oh, destino! ¡Qué sabia soy y qué poco me aplauden!": "Oh, fate! So wise, and so little applause!",
  "*se desmaya de la emoción* ...estoy bien, estoy bien.": "*faints with emotion* ...I'm fine, I'm fine.",
  "¡Que conste en acta, ante todo el rebaño! 📜": "Let it be recorded, before the whole flock! 📜",
  "¡BEEE! Perdón, me he emocionado. *reverencia*": "BAAA! Sorry, I got carried away. *bows*",
};

export function enIngles() {
  try { return localStorage.getItem("gbh:lang") === '"en"'; } catch { return false; }
}

export function tx(texto, vars) {
  let s = texto;
  if (typeof texto === "string" && enIngles()) {
    s = TEXTOS[texto];
    if (s === undefined) {
      const nums = texto.match(/\d+/g);
      const plantilla = nums && TEXTOS[texto.replace(/\d+/g, "#")];
      if (plantilla) { let i = 0; s = plantilla.replace(/#/g, () => nums[i++] ?? ""); }
      else s = texto;
    }
  }
  if (vars && typeof s === "string") for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}

// Fecha AAAA-MM-DD como día/mes, y decimales con coma en español
export const fechaDM = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d || "") ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d);
export const dec1 = (n) => { const s = Number(n).toFixed(1); return enIngles() ? s : s.replace(".", ","); };
