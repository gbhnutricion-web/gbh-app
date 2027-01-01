// Correo para pedir el PIN, en el idioma que la persona tiene puesto. Lo que va en un mailto: no pasa por la
// capa de traducción (capa.js solo cambia lo que se pinta), así que cada idioma lleva aquí su texto.
// ⚠️ El asunto lleva SIEMPRE «He olvidado mi PIN»: por esas palabras encuentra el correo el reloj de Apps Script que
// manda el PIN nuevo (gbh_pin_olvidado.gs). Sin ellas, la petición se queda sin contestar.
const CLAVE_RELOJ = "He olvidado mi PIN";
const TXT = {
  es: ["He olvidado mi PIN — GBH Nutrición", "Hola, Alejandro: he olvidado mi PIN de acceso a la app.", "Hola, Alejandro: mi cuenta de la app aún no tiene PIN y necesito uno para entrar.", "Mi correo es:"],
  mx: ["He olvidado mi PIN — GBH Nutrición", "Hola, Alejandro: olvidé mi PIN para entrar a la app.", "Hola, Alejandro: mi cuenta de la app todavía no tiene PIN y necesito uno para entrar.", "Mi correo es:"],
  en: ["I forgot my PIN — GBH Nutrition", "Hi Alejandro, I’ve forgotten my PIN for the app.", "Hi Alejandro, my app account doesn’t have a PIN yet and I need one to sign in.", "My email is:"],
  de: ["PIN vergessen — GBH Ernährung", "Hallo Alejandro, ich habe meine PIN für die App vergessen.", "Hallo Alejandro, mein App-Konto hat noch keine PIN und ich brauche eine, um mich anzumelden.", "Meine E-Mail-Adresse lautet:"],
  fr: ["Code PIN oublié — GBH Nutrition", "Bonjour Alejandro, j’ai oublié mon code PIN pour l’application.", "Bonjour Alejandro, mon compte n’a pas encore de code PIN et il m’en faut un pour me connecter.", "Mon adresse e-mail est :"],
  pt: ["Esqueci-me do PIN — GBH Nutrição", "Olá, Alejandro: esqueci-me do meu PIN de acesso à app.", "Olá, Alejandro: a minha conta na app ainda não tem PIN e preciso de um para entrar.", "O meu e-mail é:"],
  sv: ["Jag har glömt min PIN-kod — GBH Nutrition", "Hej Alejandro, jag har glömt min PIN-kod till appen.", "Hej Alejandro, mitt konto i appen har ingen PIN-kod än och jag behöver en för att logga in.", "Min e-postadress är:"],
  fi: ["Unohdin PIN-koodini — GBH Nutrition", "Hei Alejandro, olen unohtanut sovelluksen PIN-koodini.", "Hei Alejandro, tililläni ei ole vielä PIN-koodia ja tarvitsen sellaisen kirjautumiseen.", "Sähköpostiosoitteeni on:"],
  it: ["Ho dimenticato il PIN — GBH Nutrition", "Ciao Alejandro, ho dimenticato il PIN per entrare nell’app.", "Ciao Alejandro, il mio account non ha ancora un PIN e me ne serve uno per entrare.", "La mia e-mail è:"],
};

/** Enlace mailto: para pedir el PIN. `sinPin`: la cuenta nunca lo tuvo. */
export function correoPin(para, correo, sinPin, idioma) {
  const [asunto, olvidado, nunca, mio] = TXT[idioma] || TXT.en;
  const conClave = asunto.includes(CLAVE_RELOJ) ? asunto : `${asunto} (${CLAVE_RELOJ})`;
  const cuerpo = `${sinPin ? nunca : olvidado} ${mio} ${String(correo || "").trim().toLowerCase()}`;
  return `mailto:${para}?subject=${encodeURIComponent(conClave)}&body=${encodeURIComponent(cuerpo)}`;
}
