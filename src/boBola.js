// GENERADO desde el dibujo de Bo (04_VECTOR/bo_bola.js): no editar a mano.
/* Bo bolita: dibujo por piezas + pose con muelles. Sin librerías. Dibujo propio de GBH. */
const SUELO = 222;
const BASE = { y:0,sx:1,sy:1,r:0,fx:0,fy:0, lx:0,ly:0,lr:24, dx:0,dy:0,dr:24, plx:0,ply:0,plr:0, pdx:0,pdy:0,pdr:0,
  el:0,er:0, ol:1,od:1,bajo:0,mx:0,my:0,pu:1, ce:0,ca:0, bw:15,bo:0,bs:1, co:.55 };
export const ESTADOS_BO = {
  feliz:{ bo:.32,bw:17,ce:2,el:6,er:6 }, normal:{},
  hambrienta:{ ce:3,ca:9,bw:9,bo:.42,bs:.1,my:3,el:-8,er:-8,lx:26,ly:16,lr:-48,dx:26,dy:16,dr:-48 },
  triste:{ ca:17,ce:1,ol:.8,od:.8,my:4,bw:12,bs:-1,el:-22,er:-22,sy:.96,sx:1.02,fy:4,co:.3 },
  dormida:{ ol:0,od:0,bw:6,bo:.18,bs:.3,el:-20,er:-20,sy:.93,sx:1.04,fy:7,lr:8,dr:8,ce:-1 } };
const ARRIBA = { lr:140,dr:140,ly:-54,dy:-54,lx:-4,dx:-4 };
const BARRA = { lr:174,dr:174,ly:-62,dy:-62,lx:0,dx:0 };
const MANOS = { lx:27,dx:27,ly:40,dy:40,lr:-66,dr:-66 };          // las dos pezuñas sujetan algo delante
const RISA = { bo:1,bw:23,bs:1,ce:6,bajo:.55,co:1 };
/* p: [segundo, pose]; s: saltos [inicio, duración, altura]; c: confeti; t: total
   v: vueltas [inicio, duración, cuántas]; sube: [qué, cada cuánto, colores]; lleva: objeto entre las pezuñas */
export const GESTOS_BO = {
  saluda:{ t:2.1, p:[[0,{...RISA,r:-5,dr:120,dy:-52,dx:-6,er:-14,fx:3}],[.3,{dr:158}],[.55,{dr:112}],[.8,{dr:158}],[1.05,{dr:112}],[1.3,{dr:158}],[1.55,{dr:115}]] },
  celebra:{ t:2.7, c:[.35,1.2], s:[[.2,.62,58],[1.06,.62,66]], p:[[0,{sy:.8,sx:1.14,lr:0,dr:0,ol:.9,od:.9,el:-16,er:-16}],[.2,{...RISA,...ARRIBA,sy:1.12,sx:.92,el:40,er:40,plr:26,pdr:26}],[.82,{sy:.9,sx:1.08,el:-22,er:-22,plr:0,pdr:0,lr:70,dr:70}],[1.06,{...ARRIBA,sy:1.13,sx:.92,r:9,el:42,er:42,plr:34,pdr:10}],[1.68,{sy:.84,sx:1.12,r:0,el:-18,er:-18,plr:0,pdr:0}],[1.88,{sy:1,sx:1,el:8,er:8}]] },
  baila:{ t:3.2, p:[0,1,2,3,4,5].map(i=>[i*.48, i%2?{...RISA,r:9,fx:7,lr:145,ly:-52,lx:-4,dr:50,plr:0,ply:0,pdr:22,pdy:-10,el:24,er:-6,sy:.97}:{...RISA,r:-9,fx:-7,lr:50,dr:145,dy:-52,dx:-4,pdr:0,pdy:0,plr:22,ply:-10,el:-6,er:24,sy:.97}]) },
  guino:{ t:1.5, p:[[0,{od:0,ce:4,bw:20,bo:.35,r:7,fx:4,dr:128,dy:-46,co:1,er:-10}],[1.05,{od:1,r:0,dr:24,dy:0}]] },
  pesas:{ t:3.6, pesa:1, p:[[0,{lr:4,dr:4,ly:4,dy:4,ol:.8,od:.8,ca:-12,ce:-3,bw:14,bo:.12,bs:.4,sy:.98,sx:1.01}],[.55,{...BARRA,sy:1.04,sx:.98,ol:.5,od:.5,ca:-16,co:1}],[1.2,{lr:4,dr:4,ly:2,dy:2,sy:.98,sx:1.01}],[1.75,{...BARRA,sy:1.04,sx:.98}],[2.35,{...RISA,ol:1,od:1,ca:0}],[3.1,{lr:4,dr:4,ly:4,dy:4}]] },
  come:{ t:3.2, comida:1, p:[[0,{dx:36,dy:0,dr:-20,mx:4,my:5,ce:5,bo:.5}],[.45,{dx:62,dy:-6,dr:-66,bo:1,bw:19}],[.75,{bo:.05,bw:14,bajo:.5,co:1}],[.95,{bo:.3}],[1.12,{bo:.04}],[1.3,{bo:.3}],[1.46,{bo:.04}],[1.65,{bo:1,bw:19,bajo:0}],[1.9,{bo:.05,bajo:.6}],[2.08,{bo:.3}],[2.24,{bo:.04}],[2.42,{...RISA,ol:0,od:0,dr:24,dx:0,dy:0,el:20,er:20}]] },
  sorpresa:{ t:1.5, s:[[.08,.4,22]], p:[[0,{sy:1.1,sx:.93,ol:1.18,od:1.18,pu:.72,ce:12,bw:9,bo:.75,bs:0,el:38,er:38,lr:96,dr:96}],[.8,{ol:1,od:1,pu:1,ce:3,bw:18,bo:.4,bs:1,el:4,er:4}]] },
  mareo:{ t:4, mareo:1, p:[[0,{ol:1.05,od:1.05,ce:5,ca:8,bw:15,bo:.5,bs:-.5,co:.25,el:-14,er:-14,lr:58,dr:58}],[3.25,{ol:0,od:0,bw:14,bo:0,bs:.4,ce:-2}],[3.5,{...RISA,ol:1,od:1}]] },
  tocado:{ t:1.1, p:[[0,{sy:.76,sx:1.17,ol:0,od:0,bw:21,bo:.7,bs:1,co:1,el:-30,er:-30,lr:80,dr:80}],[.16,{sy:1.08,sx:.95,el:26,er:26}],[.4,{sy:1,sx:1}]] },
  brinco:{ t:2, s:[[.35,.42,26],[1,.36,16]], p:[[0,{sy:.86,sx:1.1,mx:0,my:5,ce:4,lr:10,dr:10}],[.35,{...RISA,sy:1.08,sx:.95,lr:92,dr:92,ly:-24,dy:-24,el:26,er:26}],[.8,{sy:.92,sx:1.06,el:-12,er:-12,lr:40,dr:40,ly:0,dy:0}],[1,{sy:1.05,sx:.97,lr:80,dr:80}],[1.4,{sy:1,sx:1,od:0,r:6}]] },
  puno:{ t:2.3, s:[[.42,.4,24],[1.18,.4,30]], p:[[0,{ca:-13,ce:-2,bw:16,bo:.1,bs:.6,sy:.88,sx:1.08,dr:30,dy:18,r:-6}],[.42,{...RISA,ca:-9,ce:3,dr:162,dy:-62,dx:-2,lr:44,sy:1.09,sx:.94,r:7,el:28,er:28}],[.86,{dr:40,dy:14,sy:.9,sx:1.07,r:-6,bo:.2}],[1.18,{...RISA,dr:166,dy:-66,sy:1.1,sx:.93,r:9,co:1}],[1.75,{sy:1,sx:1,r:4}]] },
  flexiona:{ t:3, p:[[0,{lr:112,dr:112,ly:-30,dy:-30,lx:-8,dx:-8,ca:-12,ce:0,bw:20,bo:.16,bs:1,sy:.95,sx:1.05}],[.4,{lr:150,dr:96,ly:-44,r:-8,sx:1.09}],[.85,{lr:96,dr:150,ly:-26,dy:-44,r:8}],[1.3,{lr:150,ly:-44,dr:96,dy:-26,r:-8}],[1.75,{lr:138,dr:138,ly:-42,dy:-42,r:0,sy:1.07,sx:1.02,od:0,...{bo:.6}}],[2.5,{od:1,co:1}]] },
  corre:{ t:2.9, p:[...Array(12)].map((_,i)=>[i*.2, i%2?{...RISA,bw:18,bo:.5,ca:-7,r:4,fx:3,lr:84,ly:-20,dr:-6,dy:8,ply:-16,plr:16,pdy:0,pdr:0,y:-5,el:-26,er:-26}:{...RISA,bw:18,bo:.5,ca:-7,r:4,fx:3,lr:-6,ly:8,dr:84,dy:-20,ply:0,plr:0,pdy:-16,pdr:16,y:0,el:-14,er:-14}]).concat([[2.4,{...RISA,...ARRIBA,ply:0,pdy:0,plr:0,pdr:0,y:0,r:0}]]) },
  voltereta:{ t:2.8, c:[1.25], s:[[.35,.95,70]], v:[[.35,.95,2]], p:[[0,{sy:.76,sx:1.17,ca:-8,bw:15,bo:.1,lr:0,dr:0,el:-20,er:-20}],[.35,{...RISA,sy:1.12,sx:.93,lr:100,dr:100,plr:24,pdr:24,el:34,er:34}],[1.3,{sy:.8,sx:1.15,lr:70,dr:70,plr:0,pdr:0,el:-26,er:-26}],[1.55,{...ARRIBA,sy:1.05,sx:.97,el:18,er:18}]] },
  trofeo:{ t:3.6, lleva:"trofeo", c:[.95,2], sube:["e",.3,["#FFD23F","#FFF3B0"]], s:[[.9,.5,34],[1.95,.45,24]], p:[[0,{...MANOS,my:7,ol:1.12,od:1.12,ce:9,bw:10,bo:.6}],[.7,{sy:.82,sx:1.12}],[.9,{...RISA,...BARRA,sy:1.1,sx:.94,my:-4,el:30,er:30}],[1.45,{sy:.94,sx:1.05,r:-7}],[1.95,{sy:1.08,sx:.95,r:7}],[2.6,{sy:1,sx:1,r:0,ol:0,od:0}]] },
  fuego:{ t:3.4, c:[1.5], sube:["f",.1,["#FF7A1A","#FFB52E","#FF4B2B"]], s:[[1.4,.6,56]], p:[[0,{ca:-19,ce:-5,sy:.86,sx:1.1,lr:30,dr:30,bw:19,bo:.12,bs:.2,el:-24,er:-24,my:3}],[.55,{r:-4,fx:-2}],[.75,{r:4,fx:2}],[.95,{r:-4,fx:-2}],[1.15,{r:0,fx:0,sy:.78,sx:1.17}],[1.4,{...RISA,ca:-14,ce:1,bajo:.2,...ARRIBA,sy:1.13,sx:.92,el:40,er:40}],[2.05,{sy:.88,sx:1.1,lr:112,dr:112,ly:-30,dy:-30}],[2.4,{sy:1,sx:1,ca:-9}]] },
  apoteosis:{ t:4.6, lleva:"corona", c:[.4,1.35,2.3,3.2], v:[[.35,.9,2]], sube:["e",.14,["#FFD23F","#fff","#B98AE8","#4FA8F5"]], s:[[.35,.9,66],[1.55,.55,44],[2.3,.55,44]], p:[[0,{sy:.76,sx:1.16,lr:0,dr:0}],[.35,{...RISA,...BARRA,sy:1.12,sx:.93,plr:24,pdr:24}],[1.3,{sy:.84,sx:1.12,plr:0,pdr:0}],[1.55,{sy:1.1,sx:.94,r:9,el:36,er:36}],[2.15,{sy:.86,sx:1.1}],[2.3,{sy:1.1,sx:.94,r:-9}],[2.9,{sy:1,sx:1,r:0,ol:0,od:0}],[3.5,{ol:1,od:1,bajo:.3}]] },
  piensa:{ t:3.2, p:[[0,{dx:50,dy:16,dr:-104,mx:6,my:-8,ce:7,ca:4,bw:9,bo:0,bs:-.2,r:6,er:-10,el:14}],[1.1,{mx:-7,r:-5}],[2,{mx:0,my:-3,ol:1.12,od:1.12,ce:11,bw:16,bo:.5,bs:1,dx:-4,dy:-50,dr:150,r:0,el:26,er:26}]] },
  aplaude:{ t:2.6, p:[...Array(10)].map((_,i)=>[i*.2, i%2?{...RISA,lx:28,dx:28,ly:16,dy:16,lr:-46,dr:-46,sy:1}:{...RISA,lx:54,dx:54,ly:18,dy:18,lr:-74,dr:-74,sy:.97}]).concat([[2.1,{...RISA,lx:0,dx:0,ly:0,dy:0,lr:60,dr:60}]]) },
  bascula:{ t:3.4, lleva:"bascula", p:[[0,{...MANOS,my:9,ce:5,bw:9,bo:0,bs:.3,fy:3}],[.7,{mx:-3,r:-3}],[1.2,{mx:3,r:3}],[1.8,{mx:0,my:0,r:0,fy:0,...RISA,bo:.5,bajo:.2,bw:19}],[2.4,{od:0}],[2.9,{od:1}]] },
  bebe:{ t:3.2, lleva:"vaso", p:[[0,{...MANOS,my:7,ce:5}],[.6,{ly:-2,dy:-2,ol:0,od:0,r:-7,fy:-4,bw:8,bo:.2}],[1.05,{fy:-1}],[1.35,{fy:-4}],[1.65,{fy:-1}],[2,{...RISA,...MANOS,ol:1,od:1,r:0,fy:0,el:18,er:18}]] },
  lee:{ t:3.4, lleva:"lista", p:[[0,{...MANOS,my:9,mx:-5,ce:3,bw:9,bo:0,bs:.4,fy:3}],[.45,{mx:5}],[.75,{mx:-5}],[1.2,{mx:5}],[1.5,{mx:-5}],[1.95,{mx:0,my:0,fy:0,...RISA,bw:19,bo:.55,el:16,er:16}]] },
  foto:{ t:3, lleva:"movil", p:[[0,{...MANOS,ly:22,dy:22,my:7,od:0,ce:2,bw:10,bo:0,bs:.6,r:-4}],[1.1,{sy:.95}],[1.25,{od:1,ol:1.12,sy:1.03}],[1.6,{...RISA,...MANOS,r:4}]] },
  abraza:{ t:2.8, sube:["♥",.36,["#FF6B81"]], p:[[0,{...RISA,lr:92,dr:92,ly:-18,dy:-18,lx:-14,dx:-14,sy:1.05,el:20,er:20}],[.8,{...MANOS,lx:46,dx:46,ly:10,dy:10,ol:0,od:0,bw:19,bo:.3,co:1,sy:.95,sx:1.05,r:-5}],[1.4,{r:5}],[2,{r:-5}]] },
  espera:{ t:1.9, p:[...Array(9)].map((_,i)=>[i*.2,{lx:44,dx:44,ly:14,dy:14,lr:-104,dr:-104,ol:1.15,od:1.15,ce:9,ca:6,bw:7,bo:.3,bs:0,my:-9,r:i%2?2.5:-2.5,sy:.95,sx:1.03,el:22,er:22}]) },
  corazon:{ t:2.2, amor:1, p:[[0,{lx:44,ly:6,lr:-74,dx:44,dy:6,dr:-74,ol:0,od:0,bw:20,bo:.45,co:1,r:-5,el:12,er:12}],[.6,{r:5}],[1.2,{r:-5}],[1.8,{r:0}]] },
};
/* Lo que sujeta entre las pezuñas, centrado en 0,0 */
// gorros que tapan la coronilla: el trofeo se levanta por encima
const ALTOS = new Set(["gorro","gorrochef","gorrodormir","policia","soldado","corona","chistera","sombreromago","sombrerovaquero","tricornio","aureola","cofia","cascobrocoli","cascocometa","crestamarea","chisteraazucar","coronatempano"]);
const LLEVA = {
  trofeo:`<path d="M-17-16h-13c0 16 6 22 17 23M17-16h13c0 16-6 22-17 23" fill="none" stroke="#A87400" stroke-width="6"/><path d="M-20-24h40c0 24-4 34-15 38v8h10v8h-30v-8h10v-8c-11-4-15-14-15-38Z" fill="#FFD23F" stroke="#A87400" stroke-width="4" stroke-linejoin="round"/><path d="M-10-16c0 12 2 18 6 22" stroke="#FFF3B0" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  corona:`<path d="M-30 20L-36-14-17 1 0-24 17 1 36-14 30 20Z" fill="#FFD23F" stroke="#A87400" stroke-width="4" stroke-linejoin="round"/><circle cy="8" r="6" fill="#E5484D"/><circle cx="-18" cy="10" r="4" fill="#4FA8F5"/><circle cx="18" cy="10" r="4" fill="#4FA8F5"/>`,
  bascula:`<rect x="-36" y="-17" width="72" height="36" rx="11" fill="#EAF2F6" stroke="#5B6E7A" stroke-width="4"/><path d="M-17 2a17 17 0 0 1 34 0Z" fill="#fff" stroke="#5B6E7A" stroke-width="3"/><path d="M0 1L7-9" stroke="#E5484D" stroke-width="4" stroke-linecap="round"/>`,
  vaso:`<path d="M-17-24h34l-4 46h-26Z" fill="#EAF8FF" stroke="#5B8FB0" stroke-width="4" stroke-linejoin="round"/><path d="M-14-9q7-5 14 0t14 0l-3 28h-22Z" fill="#4FA8F5"/>`,
  lista:`<rect x="-25" y="-27" width="50" height="54" rx="7" fill="#B07A45" stroke="#6B431F" stroke-width="4"/><rect x="-18" y="-18" width="36" height="39" rx="3" fill="#fff"/><rect x="-10" y="-31" width="20" height="10" rx="4" fill="#C7D0D8" stroke="#5B6E7A" stroke-width="3"/><path d="M-12-6l3 3 5-6M-12 8l3 3 5-6M2-5h10M2 9h10" stroke="#2D9B5A" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  movil:`<rect x="-17" y="-28" width="34" height="56" rx="8" fill="#26323B" stroke="#10181E" stroke-width="4"/><circle cx="-6" cy="-17" r="5" fill="#8FD3FF"/><circle cx="6" cy="-17" r="2.5" fill="#FFF3B0"/>`,
};
const LLAMITA = "M0 12C-8 12-10 5-8 0-6-5-3-6-3-13 4-9 9-2 8 4 7 10 4 12 0 12Z", ESTRE = "M0-12L3.6-4 12-3.4 5.6 2.4 7.6 11 0 6.4-7.6 11-5.6 2.4-12-3.4-3.6-4Z";
const lana = (cx,cy,rx,ry,n,b,g0=0) => { let d=""; for(let i=0;i<=n;i++){ const a=g0+i/n*6.28319,x=(cx+rx*Math.cos(a)).toFixed(1),y=(cy+ry*Math.sin(a)).toFixed(1); d+=i?`A${b} ${b} 0 0 1 ${x} ${y}`:`M${x} ${y}`; } return d+"Z"; };
const mezcla=(a,b,k)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
const CUERPO = lana(130,132,80,74,13,21,-1.33);
const CARNERO = `<g stroke-linecap="round" fill="none"><path d="M84 66C52 74 32 54 42 32 52 14 80 18 80 38 79 50 66 52 62 43" stroke="#6B431F" stroke-width="23"/><path d="M84 66C52 74 32 54 42 32 52 14 80 18 80 38 79 50 66 52 62 43" stroke="#B07A45" stroke-width="16"/><path d="M62 61l-3 12M45 52l-10 6M42 36l-11-4M54 25l-5-10M70 23l4-10" stroke="#6B431F" stroke-width="3"/></g>`;
/* Accesorios de revolución: se redibujan según el ángulo a (radianes). Punto a g grados: x = 130+R·sen, z = cos (z>0 = delante). */
const N1 = x => Math.round(x*10)/10, GR = Math.PI/180;
const vuelta = (a,m,f,d=0) => { let o=""; for (let i=0;i<m;i++) { const t=a+(d+i*360/m)*GR, z=Math.cos(t); if (z>.05) o+=f(Math.sin(t),z,i); } return o; };
const media = (de,a,f) => { let o=""; for (let g=-90;g<=90;g+=3) { const t=(de+g)*GR; o+=(o?"L":"M")+f(Math.sin(t),Math.cos(t),t-a); } return o; };
export const ACC_BO = {
  carnero:{ k:CARNERO },
  gorro:{ vf:a => { const tx=130+17*Math.sin(a+2.5), ty=20-3*Math.cos(a+2.5), Y=z=>66+6*z;
    return `<path d="M78 68C80 34 ${N1(tx-24)} ${N1(ty)} ${N1(tx)} ${N1(ty)}S180 34 182 68Q130 84 78 68Z" fill="#E0534F" stroke="#8E2A2A" stroke-width="4"/>`
      + `<g fill="none" stroke="#B93B3B" stroke-width="3.500">${vuelta(a,10,(x,z)=>`<path d="M${N1(130+51*x)} ${N1(Y(z))}Q${N1(130+44*x)} 32 ${N1(tx+5*x)} ${N1(ty+6)}"/>`)}</g>`
      + vuelta(a,5,(x,z)=>`<path transform="translate(${N1(130+47*x)} ${N1(44+4*z)}) scale(${N1(z*10)/10} 1)" d="M0-8L2.500-2.500 8 0 2.500 2.500 0 8-2.500 2.500-8 0-2.500-2.500Z" fill="#FFF4E6"/>`,18)
      + `<path d="M70 66Q70 60 78 61Q130 75 182 61Q190 60 190 66V74Q190 80 183 82Q130 96 77 82Q70 80 70 74Z" fill="#F4EBDD" stroke="#A89A84" stroke-width="4"/>`
      + `<g stroke="#CDBFA8" stroke-width="3.500" stroke-linecap="round">${vuelta(a,16,(x,z)=>`<path d="M${N1(130+58*x)} ${N1(66+7*z)}v${N1(9+z*2)}"/>`)}</g>`
      + `<path transform="translate(${N1(tx)} ${N1(ty-3)}) rotate(${N1(a/GR%360)})" d="${lana(0,0,11,10,7,6)}" fill="#F4EBDD" stroke="#A89A84" stroke-width="4"/>`; } },
  corona:{ vf:a => { const pico=t=>{ const u=((t/(Math.PI/4))%1+1)%1; return Math.abs(u-.5)*2; }, H=t=>1-pico(t+Math.PI/8);
    const borde=(x,z,t)=>{ const h=H(t),R=45+9*h; return `${N1(130+R*x)} ${N1(52-28*h+5*z)}`; }, base=(x,z)=>`${N1(130-46*x)} ${N1(70+7*z)}`;
    const punta=(m)=>{ let o=""; for(let i=0;i<8;i++){ const t=a+i*45*GR, z=Math.cos(t); if (m*z>0||(m>0&&z>-.05)) o+=`<circle cx="${N1(130+54*Math.sin(t))}" cy="${N1(23+5*z)}" r="4.500" fill="${m>0?"#FFE07A":"#D99A14"}" stroke="#9A6A00" stroke-width="3"/>`; } return o; };
    return `<path d="${media(180,a,borde)}L176 70Q130 58 84 70Z" fill="#C98A10" stroke="#9A6A00" stroke-width="4" stroke-linejoin="round"/>${punta(-1)}`
      + `<path d="${media(0,a,borde)}${media(0,a,base).replace("M","L")}Z" fill="#FFC93A" stroke="#9A6A00" stroke-width="4" stroke-linejoin="round"/>${punta(1)}`
      + vuelta(a,8,(x,z,i)=>`<ellipse cx="${N1(130+47*x)}" cy="${N1(57+6*z)}" rx="${N1((i%2?4.5:6.5)*z)}" ry="${i%2?4.5:6.5}" fill="${i%2?"#4FA8F5":"#E5484D"}"/>`); } },
  gorrochef:{ vf:a => { const b=[]; for(let i=0;i<7;i++){ const t=a+i*360/7*GR; b.push([Math.cos(t),130+30*Math.sin(t),28+4*Math.cos(t)-(i%2)*4,19+(i%3)*2]); } b.sort((p,q)=>p[0]-q[0]);
    const c=(x,y,R,e)=>`<circle cx="${N1(x)}" cy="${N1(y)}" r="${N1(R)}" ${e}/>`, F='fill="#fff"';
    return `<g stroke="#9BA3A8" stroke-width="8">${b.map(p=>c(p[1],p[2],p[3],F)).join("")}${c(130,16,20,F)}</g><g>${b.map(p=>c(p[1],p[2],p[3],F)).join("")}${c(130,22,24,F)}</g>`
      + `<g fill="none" stroke="#DCE2E5" stroke-width="3.500" stroke-linecap="round">${b.filter(p=>p[0]>.1).map(p=>`<path d="M${N1(p[1]-p[3]*.6*p[0])} ${N1(p[2]+5)}q${N1(p[3]*.6*p[0])} 9 ${N1(p[3]*1.200*p[0])} 0"/>`).join("")}</g>`
      + `<path d="M91 44Q130 56 169 44V68Q130 82 91 68Z" fill="#fff" stroke="#9BA3A8" stroke-width="4" stroke-linejoin="round"/><g stroke="#CBD2D6" stroke-width="4" stroke-linecap="round">${vuelta(a,10,(x,z)=>`<path d="M${N1(130+37*x)} ${N1(50+5*z)}v13"/>`)}</g>`; } },
  gafas:{ c:`<g stroke="#101820" stroke-width="4" stroke-linejoin="round"><path d="M80 110h44v13q-3 20-22 20t-22-20ZM136 110h44v13q-3 20-22 20t-22-20Z" fill="#22364A"/><path d="M124 116h12" fill="none"/></g><path d="M88 116l10 0-9 14ZM144 116l10 0-9 14Z" fill="#fff" opacity=".35"/>`,
    vg:a => [1,-1].map(l=>{ let o=""; for(let g=36;g<=92;g+=4){ const t=a+l*g*GR; if(Math.cos(t)>.02) o+=(o?"L":"M")+N1(130+81*Math.sin(t))+" "+N1(115+(g-36)*.05); } return `<path d="${o||"M0 0"}" fill="none" stroke="#101820" stroke-width="5" stroke-linecap="round"/>`; }).join("") },
  bufanda:{ vf:a => `<path d="M62 176Q130 214 198 176L200 194Q130 234 60 194Z" fill="#2FA85C" stroke="#14602F" stroke-width="4" stroke-linejoin="round"/><g stroke="#C9F0D4" stroke-width="5">${vuelta(a,14,(x,z)=>`<path d="M${N1(130+67*x)} ${N1(178.500+18*z)}L${N1(130+68*x)} ${N1(192+19*z)}" stroke-width="${N1(1.500+4*z)}"/>`)}</g>`,
    g:[38,200,`<path d="M-13-4L11-9 19 26-7 33Z" fill="#2FA85C" stroke="#14602F" stroke-width="4" stroke-linejoin="round"/><path d="M-8 14l23-6" stroke="#C9F0D4" stroke-width="5"/>`] },
};
/* ── Ayudantes de los accesorios ─────────────────────────────────────────────
   vb = detrás de la lana · vg = sobre la lana, detrás de orejas y manos · vf = delante de todo menos las manos.
   oreja = [radio, altura, dibujo] sustituye a las orejas de Bo · cola:1 esconde la suya. */
const sn = Math.sin, cs = Math.cos;
const punta5 = (R,r) => { let d=""; for(let i=0;i<10;i++){ const t=i*Math.PI/5,k=i%2?r:R; d+=(i?"L":"M")+N1(k*sn(t))+" "+N1(-k*cs(t)); } return d+"Z"; };
const ESTRELLA = punta5(9,4);
/* pegado a un cilindro de radio R a la altura y (ry = cuánto baja por delante) */
const sobre = (a,g,R,y,ry,s,min=.06) => { const t=a+g*GR, z=cs(t); return z>min?`<g transform="translate(${N1(130+R*sn(t))} ${N1(y+ry*z)}) scale(${N1(z*20)/20} 1)">${s}</g>`:""; };
const aro = (R,y,ry,h,e) => `<path d="M${130-R} ${y}Q130 ${y+2*ry} ${130+R} ${y}V${y+h}Q130 ${y+h+2*ry} ${130-R} ${y+h}Z" ${e} stroke-linejoin="round"/>`;
/* contorno cerrado de un ala: f(ángulo propio) = [radio, altura extra] */
const ala = (a,y,ry,f,e) => { let o=""; for(let g=0;g<360;g+=6){ const t=g*GR,[R,h]=f(t-a); o+=(o?"L":"M")+N1(130+R*sn(t))+" "+N1(y+ry*cs(t)+h); } return `<path d="${o}Z" ${e} stroke-linejoin="round"/>`; };
/* pieza que sale hacia fuera desde el ángulo g; se dibuja mirando a la derecha con su origen en el anclaje */
const pieza = (a,tras,g,R,y,s,des=0) => { const t=a+g*GR, z=cs(t), k=sn(t)*1.6; if ((z<-.1)!==tras) return ""; const w=Math.max(.3,Math.min(1,Math.abs(k)))*(k<0?-1:1); return `<g transform="translate(${N1(130+R*sn(t)+(tras?-des*z*Math.sign(k):0))} ${N1(y+5*z)}) scale(${N1(w*50)/50} 1)">${s}</g>`; };
const piezas = l => ({ vb:a=>l.map(p=>pieza(a,true,...p)).join(""), vg:a=>l.map(p=>pieza(a,false,...p)).join("") });
/* cinta alrededor de la bola entre dos ángulos: f(grados) = altura */
const tira = (a,de,h,f,e) => { let o="",s=false; for(let g=de;g<=h;g+=4){ const t=a+g*GR; if(cs(t)>.02){ const y=f(g),R=82*Math.sqrt(Math.max(.05,1-((y-132)/78)**2)); o+=(s?"L":"M")+N1(130+R*sn(t))+" "+N1(y); s=true; } else s=false; } return o?`<path d="${o}" fill="none" stroke-linecap="round" ${e}/>`:""; };
const cuello = (c,b,k=0) => `<path d="M${62+k} ${176+k}Q130 ${214+k} ${198-k} ${176+k}L${200-k} ${192-k}Q130 ${232-k} ${60+k} ${192-k}Z" fill="${c}" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>`;
const bolas = (l,b,x="") => `<g stroke="${b}" stroke-width="8">${l.map(p=>`<circle cx="${N1(p[0])}" cy="${N1(p[1])}" r="${N1(p[2])}"/>`).join("")}</g><g ${x}>${l.map(p=>`<circle cx="${N1(p[0])}" cy="${N1(p[1])}" r="${N1(p[2])}" fill="${p[3]}"/>`).join("")}</g>`;
/* capa: medio cilindro abierto por delante; col = [tela, borde, forro] */
const capa3 = (a,col,tras,adorno) => { const t0=a+98*GR, n=41, A=[],B=[],P=[]; let o="";
  for(let i=0;i<n;i++){ const u=i/(n-1), t=t0+u*164*GR, z=cs(t); if((z<0)!==tras) continue; const s=sn(t); A.push(N1(130+62*s)+" "+N1(88+5*z)); B.unshift(N1(130+(110+4*cs(u*25))*s)+" "+N1(214+8*z+2.5*cs(u*25))); P.push(N1(130+90*s)+" "+N1(122+7*z)); if(i%7===3) o+=`M${N1(130+78*s)} ${N1(112+7*z)}Q${N1(130+98*s)} 150 ${N1(130+106*s)} ${N1(206+8*z)}`; }
  if(A.length<2) return "";
  const q=(x,y,m)=>{ const [a1,a2]=x.split(" ").map(Number),[b1,b2]=y.split(" ").map(Number),[c1,c2]=m.split(" ").map(Number); return `Q${N1(2*c1-(a1+b1)/2)} ${N1(2*c2-(a2+b2)/2)} ${b1} ${b2}`; };
  return `<path d="M${A.join("L")}${q(A[A.length-1],B[0],P[P.length-1])}L${B.join("L")}${q(B[B.length-1],A[0],P[0])}Z" fill="${tras?col[2]:col[0]}" stroke="${col[1]}" stroke-width="4" stroke-linejoin="round"/><path d="${o}" fill="none" stroke="${col[1]}" stroke-width="3" stroke-linecap="round" opacity=".55"/>${tras?"":adorno||""}`; };
const hazCapa = (col,broche,est) => ({ vb:a=>capa3(a,col,true), vg:a=>capa3(a,col,false,est?[[140,120],[180,112],[222,124],[158,160],[202,164],[130,196],[180,198],[230,196]].map(([g,y])=>sobre(a,g,78+(y-112)*.32,y,5,`<path d="${ESTRELLA}" fill="#FFD23F"/>`)).join(""):"")
    + tira(a,-104,104,g=>190-Math.abs(g)**1.7*.037,`stroke="${col[1]}" stroke-width="12"`)+tira(a,-104,104,g=>190-Math.abs(g)**1.7*.037,`stroke="${col[0]}" stroke-width="6"`), g:[0,192,broche], cola:1 });
const OBURRO = (f,b,i) => `<path d="M-12 10C-30-20-28-58-14-74 6-58 14-22 10 10Z" fill="${f}" stroke="${b}" stroke-width="4" stroke-linejoin="round"/><path d="M-7 4C-19-20-18-46-12-58 1-44 5-18 3 4Z" fill="${i}"/>`;
const LAZO = (f,b,n,k,x="") => `<g transform="scale(${k})"><path d="M0 0C-10-18-30-18-32-12-34-4-34 4-32 12-30 18-10 18 0 0ZM0 0C10-18 30-18 32-12 34-4 34 4 32 12 30 18 10 18 0 0Z" fill="${f}" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>${x}<rect x="-7" y="-8" width="14" height="16" rx="5" fill="${n}" stroke="${b}" stroke-width="3.5"/></g>`;
const PLUMAS = (f,b,l) => `<path d="M-4 14C-6-14 14-44 58-50 62-40 58-32 52-28 60-26 58-14 48-12 54-8 48 4 38 4 40 12 26 20 14 20 4 22-2 20-4 14Z" fill="${f}" stroke="${b}" stroke-width="4" stroke-linejoin="round"/><path d="M52-28Q32-26 18-10M48-12Q32-10 20 2M38 4Q28 6 20 11" fill="none" stroke="${l}" stroke-width="3.5" stroke-linecap="round"/>`;
const COLORINES = ["#E5484D","#FFC93A","#4FA8F5","#4DC97A","#B98AE8","#FF8A3D"];

Object.assign(ACC_BO, {
  /* ── Cabeza ── */
  flor:{ g:[-40,76,`<g fill="#FF8FB8" stroke="#B8447A" stroke-width="3.5">${[0,72,144,216,288].map(r=>`<ellipse cy="-13" rx="9" ry="11" transform="rotate(${r})"/>`).join("")}</g><circle r="8" fill="#FFD23F" stroke="#B07A00" stroke-width="3"/>`] },
  gorrodormir:{ vf:a => { const t=a+62*GR,s=sn(t),z=cs(t),l=[]; for(let i=0;i<=14;i++){ const u=i/14; l.push([130+s*(88*u-6*u*u), 36-30*sn(u*2.1)+u*u*66+8*z*u, 25-17*u, "#8CC8F2"]); }
      const F=l[14], cola=bolas(l,"#3B78A8")+`<g fill="#fff" opacity=".9">${[3,7,11].map(i=>`<path transform="translate(${N1(l[i][0])} ${N1(l[i][1])}) scale(${N1(l[i][2]/22)})" d="${ESTRELLA}"/>`).join("")}</g><path d="${lana(F[0],F[1]+10,11,10,7,6)}" fill="#F4F8FC" stroke="#8FA6B8" stroke-width="4"/>`;
      const cup=`<path d="M78 70C78 22 182 22 182 70Q130 86 78 70Z" fill="#8CC8F2" stroke="#3B78A8" stroke-width="4"/>`+[-50,20,95,165,-120].map(g=>sobre(a,g,45,48,4,`<path d="${ESTRELLA}" fill="#fff" opacity=".9"/>`)).join("");
      return (z<0?cola+cup:cup+cola)+aro(60,63,7,15,'fill="#F4F8FC" stroke="#8FA6B8" stroke-width="4"')+`<g stroke="#C6D5E0" stroke-width="3.5" stroke-linecap="round">${vuelta(a,16,(x,z)=>`<path d="M${N1(130+58*x)} ${N1(67+7*z)}v8"/>`)}</g>`; } },
  sombrerovaquero:{ vf:a => ala(a,66,15,u=>[92-5*sn(u)**2,-9*sn(u)**2],'fill="#A9693A" stroke="#5B3417" stroke-width="4"')+ala(a,65,11,u=>[70-4*sn(u)**2,-5*sn(u)**2],'fill="#8E5530"')
      + `<path d="M84 66C86 40 88 18 100 12 114 6 120 18 130 18S148 6 160 12C172 18 174 40 176 66Q130 84 84 66Z" fill="#B87745" stroke="#5B3417" stroke-width="4" stroke-linejoin="round"/><path d="M130 19q2 12 0 20" fill="none" stroke="#8E5530" stroke-width="4" stroke-linecap="round"/>`
      + aro(45.5,56,7,11,'fill="#5B3417"')+sobre(a,0,46,61,7,`<path d="${punta5(9,4.5)}" fill="#FFD23F" stroke="#9A6A00" stroke-width="2"/>`) },
  cinta:{ vf:a => aro(60,68,8,17,'fill="#2F86E0" stroke="#174E8C" stroke-width="4"')+`<path d="M71 76Q130 92 189 76" fill="none" stroke="#fff" stroke-width="4"/>`+sobre(a,0,60,76,8,'<rect x="-13" y="-7" width="26" height="14" rx="5" fill="#fff"/><path d="M2-6L-5 1H0L-2 6 5-1H0Z" fill="#2F86E0"/>') },
  peluca:(()=>{ const rizos=a=>{ const l=[]; [[14,64,70,17,0],[11,50,46,18,16],[7,30,26,18,8],[1,0,14,17,0]].forEach(([m,R,y,r,d],f)=>{ for(let i=0;i<m;i++){ const t=a+(d+i*360/m)*GR,z=cs(t); l.push([130+R*sn(t),y+7*z,r,COLORINES[(i+f*2)%6],z-(3-f)*.02]); } }); [-1,1].forEach(k=>[56,78,100,122].forEach((g,i)=>{ const t=a+k*g*GR; l.push([130+84*sn(t),94+5*cs(t),17,COLORINES[(i*2+(k>0?1:3))%6],cs(t)]); })); return l.sort((p,q)=>p[4]-q[4]); };
      const pinta=l=>l.map(p=>`<circle cx="${N1(p[0])}" cy="${N1(p[1])}" r="${p[2]}" fill="${p[3]}" stroke="${mezcla(p[3],"#1A120C",.45)}" stroke-width="3.5"/><path d="M${N1(p[0]-6)} ${N1(p[1]+3)}a7 7 0 1 1 8 5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`).join("");
      return { vb:a=>pinta(rizos(a).filter(p=>p[4]<=-.15)), vf:a=>pinta(rizos(a).filter(p=>p[4]>-.15)) }; })(),
  policia:{ vf:a => { const c=cs(a), V=(()=>{ let i="",e=""; for(let g=-62;g<=62;g+=4){ const t=a+g*GR,k=cs(g*1.45*GR); i+=(i?"L":"M")+N1(130+53*sn(t))+" "+N1(70+7*cs(t)); e=`L${N1(130+(55+24*k)*sn(t))} ${N1(74+12*cs(t)+4*k)}`+e; } return `<path d="${i}${e}Z" fill="#1A1F2B" stroke="#0B0E15" stroke-width="4" stroke-linejoin="round"/>`; })();
      return (c<0?V:"")+`<path d="M78 66C74 52 58 46 62 34 72 14 188 14 198 34 202 46 186 52 182 66Q130 82 78 66Z" fill="#2B4A8C" stroke="#14264D" stroke-width="4" stroke-linejoin="round"/><path d="M66 38Q130 62 194 38" fill="none" stroke="#14264D" stroke-width="3.5" opacity=".6"/>`+aro(52.5,56,7,13,'fill="#14264D" stroke="#0E1B38" stroke-width="3"')+(c<0?"":V)
        + sobre(a,0,60,40,8,'<path d="M0-15L5-10 13-11 12-2C12 8 6 12 0 16-6 12-12 8-12-2L-13-11-5-10Z" fill="#FFD23F" stroke="#9A6A00" stroke-width="3" stroke-linejoin="round"/><circle r="3.5" fill="#9A6A00"/>'); } },
  cofia:{ vf:a => `<path d="M85 66C78 34 96 20 130 20S182 34 175 66Q130 84 85 66Z" fill="#fff" stroke="#8D98A3" stroke-width="4" stroke-linejoin="round"/><path d="M96 34Q130 22 164 34" fill="none" stroke="#DCE3E8" stroke-width="4" stroke-linecap="round"/>`+aro(46,58,8,9,'fill="#E4EAEE" stroke="#8D98A3" stroke-width="3.5"')+sobre(a,0,48,44,6,'<path d="M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z" fill="#E5484D"/>') },
  aureola:{ vb:()=>'<path d="M82 14A48 13 0 0 1 178 14" fill="none" stroke="#A87400" stroke-width="13"/><path d="M82 14A48 13 0 0 1 178 14" fill="none" stroke="#F0B81E" stroke-width="7"/>', vf:a=>'<path d="M82 14A48 13 0 0 0 178 14" fill="none" stroke="#A87400" stroke-width="13" stroke-linecap="round"/><path d="M82 14A48 13 0 0 0 178 14" fill="none" stroke="#FFD84D" stroke-width="7" stroke-linecap="round"/>'+vuelta(a,4,(x,z)=>`<ellipse cx="${N1(130+48*x)}" cy="${N1(13+13*z)}" rx="${N1(8*z)}" ry="2" fill="#FFF7D0"/>`,30) },
  tricornio:{ vf:a => { const alt=u=>.5+.5*cs(3*u), b=(x,z,u)=>{ const h=alt(u); return `${N1(130+(86-20*h)*x)} ${N1(60-24*h+9*z)}`; }, d=(x,z,u)=>{ const h=alt(u+0); return `${N1(130-(84-24*h)*x)} ${N1(66+4*(1-h)+9*z)}`; };
      const orla=de=>`<path d="${media(de,a,b)}" fill="none" stroke="#E8C24A" stroke-width="4" stroke-linejoin="round"/>`, inv=(x,z,u)=>d(x,z,-u-2*a);
      return `<path d="${media(180,a,b)}L190 72Q130 60 70 72Z" fill="#14161C" stroke="#07080B" stroke-width="4"/>${orla(180)}<path d="M86 66C86 14 174 14 174 66Z" fill="#33363F" stroke="#07080B" stroke-width="4"/><path d="${media(0,a,b)}${media(0,a,(x,z,u)=>{ const v=Math.atan2(-x,z)-a, h=alt(v); return `${N1(130-(84-24*h)*x)} ${N1(66+4*(1-h)+9*z)}`; }).replace("M","L")}Z" fill="#262933" stroke="#07080B" stroke-width="4" stroke-linejoin="round"/>${orla(0)}`
        + [0,120,240].map((g,i)=>sobre(a,g,67,54,9,i?'<circle r="5" fill="#E8C24A"/>':`<path d="${punta5(12,5)}" fill="#F4F1E6"/>`)).join(""); } },
  soldado:{ vf:a => `<path d="M70 66C62 2 198 2 190 66Q130 88 70 66Z" fill="#6E8B45" stroke="#33441D" stroke-width="4"/>`+[[-70,42,12,8],[-20,28,14,8],[35,46,13,9],[88,30,12,8],[140,44,14,9],[195,30,12,8],[240,48,12,7]].map(([g,y,w,h],i)=>sobre(a,g,56-(50-y)*.6,y,6,`<path d="${lana(0,0,w,h,6,7,i)}" fill="${i%2?"#4F6A2E":"#8CA85C"}"/>`,.42)).join("")
      + aro(64,64,8,10,'fill="#5B763A" stroke="#33441D" stroke-width="4"')+sobre(a,0,60,52,8,`<path d="${punta5(12,5)}" fill="#F0E6B8" stroke="#33441D" stroke-width="2.5"/>`) },
  sombreromago:{ vf:a => { const x=130+22*sn(a+2.3), y=-20-3*cs(a+2.3), k=N1(130+6*sn(a+2.3)); return ala(a,66,14,u=>[88+2*cs(3*u),2*cs(4*u)],'fill="#5A35A0" stroke="#2C1657" stroke-width="4"')
      + `<path d="M84 64Q${N1(+k-26)} 30 ${N1(x-3)} ${N1(y)}Q${N1(x+2)} ${N1(y-5)} ${N1(x+5)} ${N1(y+1)}Q${N1(+k+24)} 30 176 64Q130 82 84 64Z" fill="#7548C4" stroke="#2C1657" stroke-width="4" stroke-linejoin="round"/>`+aro(45,55,7,11,'fill="#FFD23F" stroke="#9A6A00" stroke-width="3"')
      + [[-40,42,34,1],[25,34,29,1.2],[-5,10,15,.8],[80,44,35,.9],[140,32,28,1.1],[200,44,35,1],[260,24,22,.8]].map(([g,q,R,s])=>sobre(a,g,R,q,4,`<path transform="scale(${s})" d="${ESTRELLA}" fill="#FFE07A"/>`,.42)).join(""); } },
  chistera:{ vf:a => ala(a,66,14,()=>[74,0],'fill="#23262E" stroke="#07080B" stroke-width="4"')+`<path d="M86 64C88 44 84 20 80 4Q130-12 180 4C176 20 172 44 174 64Q130 82 86 64Z" fill="#33363F" stroke="#07080B" stroke-width="4" stroke-linejoin="round"/><ellipse cx="130" cy="3" rx="50" ry="8" fill="#4A4E5A" stroke="#07080B" stroke-width="3.5"/><path d="M96 20Q100 40 99 50" fill="none" stroke="#5E6370" stroke-width="6" stroke-linecap="round"/>`+aro(44.5,50,7,14,'fill="#FFC93A" stroke="#9A6A00" stroke-width="3"')+sobre(a,40,45,57,7,LAZO("#E5484D","#7A1518","#FF7A7E",.5)) },
  /* ── Cuernos y orejas ── */
  cuernos:{ k:'<path d="M66 72C50 58 44 34 56 8 62 32 74 46 98 54Z" fill="#A8283A" stroke="#56101B" stroke-width="4" stroke-linejoin="round"/><path d="M59 52q9-1 15-7M56 38q6 0 10-4" fill="none" stroke="#56101B" stroke-width="3.5" stroke-linecap="round"/><path d="M60 26Q62 40 74 52" fill="none" stroke="#DE6172" stroke-width="4" stroke-linecap="round"/>' },
  cuernounicornio:(()=>{ const f=a=>{ const s=sn(a),z=cs(a),x=130+30*s,y=70+7*z,X=130+48*s,Y=-14+5*z,p=(u,l)=>`${N1(x+(X-x)*u+l*13*(1-u))} ${N1(y+(Y-y)*u)}`; return `<path d="M${p(0,-1)}L${p(1,0)}L${p(0,1)}Q${N1(x)} ${N1(y+9)} ${p(0,-1)}Z" fill="#FFD84D" stroke="#A87400" stroke-width="4" stroke-linejoin="round"/><path d="${[.12,.34,.56].map(u=>`M${p(u,-1)}Q${N1(x+(X-x)*u)} ${N1(y+(Y-y)*u+9)} ${p(u+.1,1)}`).join("")}" fill="none" stroke="#FF8FB8" stroke-width="5"/>`; }; return { vb:a=>cs(a)<-.35?f(a):"", vf:a=>cs(a)<-.35?"":f(a) }; })(),
  orejasburro:{ oreja:[40,74,`<g transform="rotate(-34) scale(1.25 .95)">${OBURRO("#8F969D","#43494F","#D9B8B0")}<path d="M-24-52C-22-62-18-70-14-74-6-68 0-60 4-50-6-58-16-58-24-52Z" fill="#43494F"/></g>`] },
  orejasconejo:{ oreja:[28,68,`<g transform="rotate(-6) scale(1 1.18)">${OBURRO("#FFF3F5","#B98792","#FF9DB5")}</g>`] },
  orejaszorro:{ oreja:[40,74,'<path d="M-26 12C-32-14-34-36-28-52-8-44 14-24 22 0Z" fill="#F0833A" stroke="#7E3A10" stroke-width="4" stroke-linejoin="round"/><path d="M-28-52C-20-49-12-45-5-38L-30-32Q-31-44-28-52Z" fill="#3A2A22"/><path d="M-18 4C-22-10-23-20-22-28-10-22 0-10 6-1Z" fill="#FFE9D2"/>'] },
  penachos:{ k:'<path d="M62 78C48 60 44 36 50 14 56 24 62 28 66 30 68 24 70 22 73 20 76 36 88 48 106 58Z" fill="#8A5A34" stroke="#472A12" stroke-width="4" stroke-linejoin="round"/><path d="M64 64C58 52 55 42 55 32M76 58C70 50 68 44 68 38" fill="none" stroke="#D9A873" stroke-width="4" stroke-linecap="round"/>' },
  /* ── Cara ── */
  aviador:{ c:'<g fill="#BFE6F5" fill-opacity=".28" stroke="#D9A21B" stroke-width="5"><circle cx="104" cy="126" r="24"/><circle cx="156" cy="126" r="24"/><path d="M126 118q4-5 8 0" fill="none"/></g><path d="M90 118l12-12M142 118l12-12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>', vg:a=>[1,-1].map(l=>tira(a,l>0?34:-92,l>0?92:-34,()=>120,'stroke="#D9A21B" stroke-width="5"')).join("") },
  narizpayaso:{ c:'<circle cx="130" cy="149" r="13" fill="#E5383B" stroke="#8E1518" stroke-width="4"/><ellipse cx="125" cy="144" rx="4" ry="3" fill="#fff" opacity=".8"/>' },
  mascarilla:{ c:'<path d="M88 142Q130 132 172 142L170 168Q150 187 130 187T90 168Z" fill="#A9DDF5" stroke="#4C8DAF" stroke-width="4" stroke-linejoin="round"/><path d="M96 152Q130 145 164 152M97 162Q130 158 163 162M102 172Q130 171 158 172" fill="none" stroke="#6FB4D4" stroke-width="3.5" stroke-linecap="round"/>', vg:a=>[1,-1].map(l=>[[142,122],[168,132]].map(([y,f])=>tira(a,l>0?32:-88,l>0?88:-32,g=>y+(f-y)*(Math.abs(g)-32)/56,'stroke="#F4FAFD" stroke-width="4"')).join("")).join("") },
  parche:{ c:'<path d="M80 104Q124 100 182 126" fill="none" stroke="#14161C" stroke-width="6"/><path d="M134 108Q158 100 179 114 182 146 158 150 134 146 134 108Z" fill="#23262E" stroke="#07080B" stroke-width="4" stroke-linejoin="round"/><path d="M144 116q8-5 16-3" fill="none" stroke="#565B68" stroke-width="4" stroke-linecap="round"/>', vg:a=>tira(a,40,320,g=>126-(g-40)*.08,'stroke="#14161C" stroke-width="6"') },
  monoculo:{ c:'<path d="M176 138Q188 166 168 190" fill="none" stroke="#A87400" stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round"/><circle cx="156" cy="126" r="24" fill="#DDF3FB" fill-opacity=".28" stroke="#A87400" stroke-width="8"/><circle cx="156" cy="126" r="24" fill="none" stroke="#FFD23F" stroke-width="4"/><path d="M142 118l12-12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>' },
  picobuho:{ c:'<path d="M112 142Q130 130 148 142 146 160 130 176 114 160 112 142Z" fill="#FFA62B" stroke="#8F4F00" stroke-width="4" stroke-linejoin="round"/><path d="M117 150Q130 158 143 150" fill="none" stroke="#8F4F00" stroke-width="3.5" stroke-linecap="round"/><path d="M124 141q4-3 8-2" stroke="#FFE0A6" stroke-width="4" stroke-linecap="round"/>' },
  /* ── Cuello ── */
  corbata:{ vf:a=>cuello("#F4F1EA","#A89A84",3)+sobre(a,0,68,181,19,'<path d="M-8-6H8L5 4 12 32 0 42-12 32-5 4Z" fill="#E5383B" stroke="#7E1518" stroke-width="4" stroke-linejoin="round"/><path d="M-6 16L8 9M-8 28L10 19" stroke="#FF8E8E" stroke-width="4"/>') },
  panuelochef:{ vf:a=>cuello("#E5383B","#7E1518",2)+sobre(a,0,68,181,19,'<path d="M-26-2Q0 6 26-2L4 30Q0 34-4 30Z" fill="#E5383B" stroke="#7E1518" stroke-width="4" stroke-linejoin="round"/><circle cy="1" r="7" fill="#FF6B6B" stroke="#7E1518" stroke-width="3.5"/>') },
  bandana:{ vf:a=>cuello("#2A4688","#111F45",1)+vuelta(a,16,(x,z)=>`<ellipse cx="${N1(130+68*x)}" cy="${N1(185+18*z)}" rx="${N1(3.5*z)}" ry="3.5" fill="#fff"/>`)+sobre(a,42,68,183,19,'<path d="M-2 0L-18 22-6 21-1 30 4 4ZM2 0L20 18 9 20 6 30-2 4Z" fill="#2A4688" stroke="#111F45" stroke-width="3.5" stroke-linejoin="round"/><circle r="8" fill="#3F62B5" stroke="#111F45" stroke-width="3.5"/>') },
  pajarita:{ vf:a=>cuello("#F4F1EA","#A89A84",4)+sobre(a,0,68,184,19,LAZO("#8A56D0","#3F1F70","#FFD23F",.95)) },
  lazolunares:{ vf:a=>cuello("#8A56D0","#3F1F70",3)+sobre(a,0,68,185,19,LAZO("#8A56D0","#3F1F70","#A97BE6",1.35,'<g fill="#FFD23F"><circle cx="-23" cy="-6" r="3.5"/><circle cx="-24" cy="7" r="3.5"/><circle cx="-14" cy="1" r="3"/><circle cx="23" cy="-6" r="3.5"/><circle cx="24" cy="7" r="3.5"/><circle cx="14" cy="1" r="3"/></g>')) },
  fonendo:{ vf:a=>tira(a,-180,180,g=>180+16*cs(g*GR),'stroke="#14161C" stroke-width="9"')+tira(a,-180,180,g=>179+16*cs(g*GR),'stroke="#4A4E5A" stroke-width="3"')+sobre(a,26,68,177,19,'<path d="M0 0Q-2 14 0 20" stroke="#14161C" stroke-width="8" fill="none"/><circle cy="28" r="12" fill="#C9D1D9" stroke="#3A414A" stroke-width="4"/><circle cy="28" r="5" fill="#EEF2F5"/>') },
  cinturon:{ vf:a=>cuello("#2B2E36","#07080B",1)+vuelta(a,14,(x,z)=>`<ellipse cx="${N1(130+68*x)}" cy="${N1(184.5+18*z)}" rx="${N1(2.5*z)}" ry="2.5" fill="#6B707C"/>`)+sobre(a,0,68,184,19,'<rect x="-19" y="-14" width="38" height="28" rx="6" fill="#FFD23F" stroke="#9A6A00" stroke-width="4"/><rect x="-9" y="-6" width="18" height="12" rx="3" fill="#2B2E36" stroke="#9A6A00" stroke-width="3"/>') },
  /* ── Espalda y cola ── */
  capa:hazCapa(["#E5383B","#7E1518","#A82226"],'<circle r="9" fill="#FFD23F" stroke="#9A6A00" stroke-width="3.5"/>'),
  capaestrellas:hazCapa(["#6B3FC0","#2C1657","#4B2A8C"],`<path d="${punta5(14,6.5)}" fill="#FFD23F" stroke="#9A6A00" stroke-width="3" stroke-linejoin="round"/>`,1),
  alitas:piezas([[128,72,132,PLUMAS("#F7FAFC","#8B99A6","#C3CDD6")],[-128,72,132,PLUMAS("#F7FAFC","#8B99A6","#C3CDD6")]]),
  loro:piezas([[66,82,90,'<g stroke-linejoin="round"><path d="M-4 26L-8 52 4 46 8 24Z" fill="#2E86DE" stroke="#123F73" stroke-width="3.5"/><path d="M-12 8C-16-16-6-34 8-34 24-34 28-18 22-4 18 14 14 30 2 30-8 30-11 20-12 8Z" fill="#3DBB5E" stroke="#14602F" stroke-width="4"/><path d="M-9 4C-4-4 8-2 8 8 8 18 0 24-5 23-9 18-10 12-9 4Z" fill="#E5383B" stroke="#7E1518" stroke-width="3"/><path d="M-4-22C-2-36 16-40 24-26Q12-18-4-22Z" fill="#E5383B"/><path d="M22-22Q36-20 32-6 26-10 20-10Z" fill="#FFC93A" stroke="#8F5A00" stroke-width="3.5"/><circle cx="14" cy="-20" r="5.5" fill="#fff"/><circle cx="15.5" cy="-20" r="3" fill="#17100C"/></g>']]),
  colaburro:{ cola:1, ...piezas([[152,80,176,'<path d="M-6 0C22 8 38-4 44-26" fill="none" stroke="#4B5157" stroke-width="14" stroke-linecap="round"/><path d="M-6 0C22 8 38-4 44-26" fill="none" stroke="#9AA0A6" stroke-width="7" stroke-linecap="round"/><path d="M36-24C26-44 40-56 50-62 50-52 62-46 56-26 50-16 40-16 36-24Z" fill="#2B2B2B" stroke="#0E0E0E" stroke-width="3.5" stroke-linejoin="round"/>',36]]) },
  colaconejo:{ cola:1, ...piezas([[152,86,176,`<path d="${lana(6,0,19,17,9,10)}" fill="#F7F7F7" stroke="#8E9499" stroke-width="4"/><path d="M0 2a7 7 0 1 1 8 6" fill="none" stroke="#C9CED2" stroke-width="4" stroke-linecap="round"/>`,44]]) },
  colazorro:{ cola:1, ...piezas([[152,76,182,'<path d="M-6-8C16-2 26-16 26-34 26-58 44-70 62-68 56-60 74-44 70-20 66 8 30 24-4 14Z" fill="#F0833A" stroke="#7E3A10" stroke-width="4" stroke-linejoin="round"/><path d="M27-42C30-60 46-70 62-68 57-60 70-50 71-34L60-42 52-32 42-44 36-34Z" fill="#FFF1E0" stroke="#7E3A10" stroke-width="3" stroke-linejoin="round"/>',34]]) },
  colaunicornio:{ cola:1, ...piezas([[152,76,176,'<g fill="none" stroke-linecap="round"><path d="M-2 0C30-34 56-20 54 6 53 22 44 34 60 42" stroke="#7A2B6B" stroke-width="35"/>'+["#FF6B81","#FFB14D","#FFE25C","#7ED987","#62B4F7","#B98AE8"].map((c,i)=>`<path d="M-2 ${N1(-10+i*4)}C${N1(30-i*1.5)} ${N1(-46+i*5)} ${N1(68-i*5.5)} ${N1(-26+i*2.5)} ${N1(66-i*5)} 6 ${N1(65-i*5)} 22 ${N1(56-i*5)} 30 ${N1(70-i*4)} ${N1(38+i*3)}" stroke="${c}" stroke-width="6"/>`).join("")+'</g>',34]]) },
});
/* ── Héroes y villanos propios de GBH (27-dic-2026) ── */
const OJOS_M = "M104 105a17 20 0 1 0 .1 0ZM156 105a17 20 0 1 0 .1 0Z";
const antifaz = (d,c,b,x="") => ({ c:`<path d="${d}${OJOS_M}" fill="${c}" fill-rule="evenodd" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>${x}`, vg:a=>tira(a,36,324,()=>122,`stroke="${b}" stroke-width="13"`)+tira(a,36,324,()=>122,`stroke="${c}" stroke-width="6"`) });
const reflejo = (a,s,min) => { const w=cs(a+.45); return `scale(${N1((w<0?-1:1)*Math.max(min,Math.abs(w))*20)/20} 1)`; };
const esquirla = (h,w) => `<path d="M${-w} 4L${-w*.7} ${-h*.62} 0 ${-h} ${w*.8} ${-h*.55} ${w} 4Z" fill="#BDEBFF" stroke="#2C6E9E" stroke-width="3.5" stroke-linejoin="round"/><path d="M0 ${-h}L${-w*.15} 3 ${-w} 4 ${-w*.7} ${-h*.62}Z" fill="#fff" opacity=".75"/>`;
Object.assign(ACC_BO, {
  cascobrocoli:{ vf:a => { const l=[]; for(let i=0;i<8;i++){ const t=a+i*45*GR; l.push([cs(t),130+41*sn(t),44+5*cs(t)-(i%2)*7,19+(i%3)*2]); } for(let i=0;i<5;i++){ const t=a+(i*72+20)*GR; l.push([cs(t)*.6-.05,130+22*sn(t),18+4*cs(t),18]); } l.sort((p,q)=>p[0]-q[0]);
    return bolas(l.map(p=>[p[1],p[2],p[3],p[0]>.35?"#4DB04F":p[0]>-.2?"#3F9B46":"#2E7D38"]),"#1B5226")+`<g fill="none" stroke="#8EDB7C" stroke-width="4" stroke-linecap="round">${l.filter(p=>p[0]>.15).map(p=>`<path d="M${N1(p[1]-p[3]*.5)} ${N1(p[2]-3)}q${N1(p[3]*.2)}-9 ${N1(p[3]*.62)}-9"/>`).join("")}</g>`
      + aro(52,56,8,13,'fill="#CFE8A9" stroke="#5E8A3A" stroke-width="4"')+`<g stroke="#8DB865" stroke-width="3.5" stroke-linecap="round">${vuelta(a,12,(x,z)=>`<path d="M${N1(130+52*x)} ${N1(60+8*z)}v7"/>`)}</g>`; } },
  antifazhoja:antifaz("M66 92Q98 96 130 113Q162 96 194 92Q196 134 173 149Q150 156 130 141Q110 156 87 149Q64 134 66 92Z","#2FA85C","#14602F",'<path d="M72 98Q84 108 86 126M188 98Q176 108 174 126" fill="none" stroke="#A8EBB8" stroke-width="3.5" stroke-linecap="round"/>'),
  capahoja:hazCapa(["#2FA85C","#14602F","#1F7A42"],'<path d="M0-14C14-10 15 6 0 14C-15 6-14-10 0-14Z" fill="#C9F28B" stroke="#4F8A1F" stroke-width="3.500"/><path d="M0-7V13" stroke="#4F8A1F" stroke-width="3" stroke-linecap="round"/>'),

  cascocometa:{ vf:a => { const s=sn(a+2.7), z=cs(a+2.7), cola=(k,c,w)=>`<path d="M${N1(130-w*.9)} 14Q${N1(130+34*s)} ${N1(-26-w*.5)} ${N1(130+k*s)} ${N1(-16+k*.42-10*z)}Q${N1(130+44*s)} ${N1(4+w*.3)} ${N1(130+w*.9)} 18Z" fill="${c}" stroke-linejoin="round"`;
    return cola(96,"#FF7A1A",19)+' stroke="#8E3A00" stroke-width="4"/>'+cola(74,"#FFC93A",11)+"/>"
      + `<path d="M74 70C74 18 186 18 186 70Q130 90 74 70Z" fill="#3B4CB8" stroke="#141C52" stroke-width="4" stroke-linejoin="round"/><path d="M92 54Q98 38 114 33" fill="none" stroke="#9FB0FF" stroke-width="6" stroke-linecap="round"/>`
      + aro(56,60,9,13,'fill="#FFC93A" stroke="#8E5A00" stroke-width="4"')+vuelta(a,8,(x,q)=>`<circle cx="${N1(130+56*x)}" cy="${N1(67+9*q)}" r="${N1(1+2.600*q)}" fill="#fff"/>`)
      + `<circle cx="130" cy="17" r="14" fill="#FFF3B0" stroke="#8E5A00" stroke-width="4"/><circle cx="126" cy="13" r="4" fill="#fff"/>`+sobre(a,0,51,49,8,`<path d="${punta5(15,7)}" fill="#fff" stroke="#141C52" stroke-width="3" stroke-linejoin="round"/>`); } },
  visorcometa:{ c:'<path d="M78 108Q130 92 182 108Q190 126 178 142Q152 150 130 143Q108 150 82 142Q70 126 78 108Z" fill="#FFC93A" fill-opacity=".34" stroke="#141C52" stroke-width="5" stroke-linejoin="round"/><path d="M88 114L103 109 92 134ZM110 107L117 106 104 138 98 138Z" fill="#fff" opacity=".6"/>', vg:a=>tira(a,38,322,()=>120,'stroke="#141C52" stroke-width="12"')+tira(a,38,322,()=>120,'stroke="#FFC93A" stroke-width="5"') },
  capacometa:hazCapa(["#2A3796","#10174A","#FF7A1A"],`<path d="${punta5(15,7)}" fill="#FFC93A" stroke="#8E5A00" stroke-width="3" stroke-linejoin="round"/>`,1),

  crestamarea:{ vf:a => aro(53,58,8,14,'fill="#0E7C98" stroke="#063F55" stroke-width="4"')+`<g transform="translate(130 64) ${reflejo(a,1,.42)}"><path d="M-52 2C-54-46-14-78 26-66C56-56 60-22 34-16C40-34 22-44 8-34C-6-22 6-2 52 2Q0 22-52 2Z" fill="#1FA9C4" stroke="#063F55" stroke-width="4" stroke-linejoin="round"/><path d="M-38-4C-36-36-10-56 18-54M-20 0C-20-24-8-38 6-42" fill="none" stroke="#8FEAF0" stroke-width="5" stroke-linecap="round"/>${bolas([[-22,-58,8,"#fff"],[-4,-69,10,"#fff"],[17,-71,11,"#fff"],[37,-62,11,"#fff"],[50,-45,10,"#fff"],[50,-28,8,"#fff"],[38,-17,7,"#fff"]],"#063F55")}</g>`
      + `<g fill="#DDF8F5" stroke="#063F55" stroke-width="3">${vuelta(a,10,(x,z)=>`<circle cx="${N1(130+53*x)}" cy="${N1(66+9*z)}" r="${N1(2+4*z)}"/>`)}</g>` },
  antifazola:antifaz("M68 116Q74 98 92 106Q110 96 130 111Q150 96 168 106Q186 98 192 116Q190 142 170 147Q148 154 130 141Q112 154 90 147Q70 142 68 116Z","#0E7C98","#063F55",'<path d="M76 134q6 8 14 5t14 7M184 134q-6 8-14 5t-14 7" fill="none" stroke="#8FEAF0" stroke-width="3.5" stroke-linecap="round"/>'),
  capaola:hazCapa(["#1FA9C4","#063F55","#0E7C98"],'<path d="M0-15C10-2 12 3 12 6A12 12 0 0 1-12 6C-12 3-10-2 0-15Z" fill="#DDF8F5" stroke="#063F55" stroke-width="3.500"/><path d="M-6 6q1 6 6 6" fill="none" stroke="#1FA9C4" stroke-width="3" stroke-linecap="round"/>'),

  chisteraazucar:{ vf:a => { let r=""; for(let i=0;i<8;i++){ let d="",e=""; for(let k=0;k<=8;k++){ const u=k/8,y=60-54*u,R=43+6*u,p=a+(i*45+u*70)*GR; const q=p+22*GR; if(cs(p)>0||cs(q)>0){ const f=v=>cs(v)>0?sn(v):Math.sign(sn(v)); d+=(d?"L":"M")+N1(130+R*f(p))+" "+N1(y+9*Math.max(0,cs(p))); e="L"+N1(130+R*f(q))+" "+N1(y+9*Math.max(0,cs(q)))+e; } } if(d) r+=`<path d="${d}${e}Z" fill="#FF5C9A"/>`; }
    return ala(a,66,14,()=>[74,0],'fill="#E8367C" stroke="#7A1140" stroke-width="4"')+`<path d="M87 62C87 40 82 20 80 4H180C178 20 173 40 173 62Q130 82 87 62Z" fill="#fff"/>${r}<path d="M87 62C87 40 82 20 80 4Q130-12 180 4C178 20 173 40 173 62Q130 82 87 62Z" fill="none" stroke="#7A1140" stroke-width="4" stroke-linejoin="round"/><ellipse cx="130" cy="4" rx="50" ry="8" fill="#FFD3E4" stroke="#7A1140" stroke-width="3.500"/>`
      + aro(44.5,50,7,13,'fill="#7A1140" stroke="#4A0725" stroke-width="3"')+sobre(a,38,46,40,7,'<path d="M0 0V26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cy="-8" r="15" fill="#FFD23F" stroke="#7A1140" stroke-width="3.500"/><path d="M0-8q5-5 7 1t-7 8-11-9 12-11" fill="none" stroke="#E8367C" stroke-width="4" stroke-linecap="round"/>'); } },
  bigoteazucar:{ c:'<g stroke-linecap="round" fill="none"><path d="M128 150C116 144 104 150 94 154 82 158 74 148 82 142M132 150C144 144 156 150 166 154 178 158 186 148 178 142" stroke="#7A1140" stroke-width="15"/><path d="M128 150C116 144 104 150 94 154 82 158 74 148 82 142M132 150C144 144 156 150 166 154 178 158 186 148 178 142" stroke="#fff" stroke-width="8"/><path d="M128 150C116 144 104 150 94 154 82 158 74 148 82 142M132 150C144 144 156 150 166 154 178 158 186 148 178 142" stroke="#FF5C9A" stroke-width="8" stroke-linecap="butt" stroke-dasharray="7 8"/></g>' },
  capaazucar:hazCapa(["#E8367C","#7A1140","#FFB3D1"],'<g stroke="#7A1140" stroke-width="3" stroke-linejoin="round"><path d="M-9 0L-24-9V9ZM9 0L24-9V9Z" fill="#fff"/><circle r="11" fill="#FFD23F"/></g><path d="M-5-4a7 7 0 0 1 8-1" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),

  cuernosbrasa:{ k:'<path d="M94 74C58 74 26 50 36-2C48 24 66 34 104 44Z" fill="#4A3A3C" stroke="#1C1214" stroke-width="4" stroke-linejoin="round"/><path d="M36-2C40 9 45 16 51 22L38 28C34 19 34 9 36-2Z" fill="#FF7A1A" stroke="#1C1214" stroke-width="3.500" stroke-linejoin="round"/><path d="M50 50l9-7 1 11 12-4M74 66l3-10 10 2" fill="none" stroke="#FFB52E" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>' },
  grietasbrasa:{ c:'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M80 96l10 8 3-9 9 7M180 96l-10 8-3-9-9 7M78 142l9 4 2 9 9 2M182 142l-9 4-2 9-9 2" stroke="#5A1200" stroke-width="10"/><path d="M80 96l10 8 3-9 9 7M180 96l-10 8-3-9-9 7M78 142l9 4 2 9 9 2M182 142l-9 4-2 9-9 2" stroke="#FF8A1F" stroke-width="5"/></g><path d="M112 164l5 13 6-11M148 164l-5 13-6-11" fill="#FFF4E6" stroke="#5A1200" stroke-width="3" stroke-linejoin="round"/>' },
  rocasbrasa:piezas([[88,68,120,1.1],[128,66,96,1.25],[180,60,80,1.3],[232,66,96,1.25],[272,68,120,1.1],[150,76,150,1],[210,76,150,1]].map(([g,R,y,k])=>[g,R,y,`<g transform="scale(${k})"><path d="M-4 18L4-8 40-34 32-2 22 20Z" fill="#4A3A3C" stroke="#1C1214" stroke-width="4" stroke-linejoin="round"/><path d="M40-34L26-24 34-10Z" fill="#FF7A1A" stroke="#1C1214" stroke-width="3" stroke-linejoin="round"/><path d="M8 8l8-8 2 8 8-6" fill="none" stroke="#FFB52E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`,14])),

  coronatempano:{ vf:a => { const l=[]; for(let i=0;i<9;i++){ const t=a+i*40*GR; l.push([cs(t),130+48*sn(t),62+8*cs(t),i%9===0?74:i%2?34:50,i%9===0?13:10,sn(t)*16]); } l.sort((p,q)=>p[0]-q[0]);
    return l.map((p)=>`<g transform="translate(${N1(p[1])} ${N1(p[2])}) rotate(${N1(p[5])})">${esquirla(p[3],p[4])}</g>`).join("")+aro(53,58,8,13,'fill="#5FA9D8" stroke="#1F4E75" stroke-width="4"')+vuelta(a,9,(x,z,i)=>`<path transform="translate(${N1(130+53*x)} ${N1(65+8*z)}) scale(${N1(z*10)/10} 1)" d="M0-6L5 0 0 6-5 0Z" fill="${i%2?"#fff":"#B98AE8"}"/>`); } },
  antifaztempano:antifaz("M62 88L92 100 112 94 130 112 148 94 168 100 198 88 190 128 174 148 152 146 130 140 108 146 86 148 70 128Z","#8FD3F5","#1F4E75",'<path d="M70 95l14 9M190 95l-14 9M126 118l4-4 4 4-4 10Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  capatempano:hazCapa(["#6C7FD8","#26306E","#C9E8FA"],'<path d="M0-16V16M-14-8L14 8M-14 8L14-8M-5-12L0-8 5-12M-5 12L0 8 5 12" stroke="#1F4E75" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M0-16V16M-14-8L14 8M-14 8L14-8M-5-12L0-8 5-12M-5 12L0 8 5 12" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>'),
});
ACC_BO.sombreromago.alto = ACC_BO.chistera.alto = 1;
const ARCO = ["#FF6B6B","#FFB14D","#FFE25C","#7ED987","#62B4F7","#B98AE8"];
/* Lanas con cara propia: f = piel, b = bajo los ojos, d = delante, p = párpado, c = cejas */
const CARAS = {
  payaso:{ f:"#FFF1E2", p:"#5AA9F0", c:"#C2452D", b:'<path d="M104 92L124 126 104 162 84 126ZM156 92L176 126 156 162 136 126Z" fill="#5AA9F0"/><path d="M96 158Q130 148 164 158 160 183 130 183T96 158Z" fill="#E5383B"/>', d:'<circle cx="130" cy="148" r="12" fill="#E5383B" stroke="#8E1518" stroke-width="4"/><ellipse cx="125" cy="143" rx="4" ry="3" fill="#fff" opacity=".8"/>' },
  esqueleto:{ f:"#F3EFE2", p:"#1A1A1A", c:"#9C9684", b:'<ellipse cx="104" cy="127" rx="24" ry="27" fill="#1A1A1A"/><ellipse cx="156" cy="127" rx="24" ry="27" fill="#1A1A1A"/><path d="M98 163Q130 172 162 163" fill="none" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round"/><path d="M106 158v12M118 160v12M130 161v12M142 160v12M154 158v12" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round"/>', d:'<path d="M130 143l6 10h-4l-2-3-2 3h-4Z" fill="#1A1A1A" stroke="#1A1A1A" stroke-width="3" stroke-linejoin="round"/>' } };
let serie = 0;
/* Puntos sobre la bola: [ángulo en grados, altura]. Al girar se recolocan como en una esfera. */
const RIZOS = [[-62,86],[58,172],[-66,180],[72,96],[108,140],[150,92],[180,128],[-150,170],[-108,120],[142,186],[-168,74],[-125,70]];
const MANCHAS = [[-60,86,13,10],[-18,60,9,7],[44,66,13,10],[74,150,11,13],[-64,182,11,9],[18,200,13,8],[118,100,14,12],[165,160,15,12],[-170,90,12,10],[-118,140,13,12]];
const ESPIRAL = (()=>{ let d=""; for(let i=0;i<=44;i++){ const a=i*.4,k=.6+i*.36; d+=(i?"L":"M")+(k*Math.cos(a)).toFixed(1)+" "+(k*Math.sin(a)).toFixed(1); } return d; })();
const RAD = Math.PI/180, VUELTA = Math.PI*2;
export function crearBo(svg, op = {}) {
  const id = "bo" + (++serie), P = "#4F3829", PO = "#2E1E15";
  const pez = `<path d="M-17 4C-19 26-15 40 0 40S19 26 17 4Q0-8-17 4Z" fill="${P}" stroke="${PO}" stroke-width="4"/><path d="M0 40V24" stroke="${PO}" stroke-width="4.5" stroke-linecap="round"/><path d="M-9 12q-3 8 0 15" stroke="#84634A" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const mano = `<g class="esc">${pez}</g><path class="puno" d="${lana(0,2,12,8,8,6)}"/>`;
  const pie = `<path d="M-26 20C-29-4 27-6 27 20 27 32-26 32-26 20Z" fill="${P}" stroke="${PO}" stroke-width="4"/><path d="M1 29V15" stroke="${PO}" stroke-width="4.5" stroke-linecap="round"/><path d="M-15 11q5-6 12-6" stroke="#84634A" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const oreja = `<path d="M8-9C-14-20-36-8-38 14-38 28-22 30-10 21 0 14 8 12 10 6Z" fill="${P}" stroke="${PO}" stroke-width="4" stroke-linejoin="round"/><path d="M-4-3C-16-7-28 2-29 14-29 21-20 21-13 15-7 10-2 7-1 4Z" fill="#E58A86"/>`;
  const ojo = (l,x) => `<clipPath id="${id}ojo${l}"><ellipse data-p="cl${l}" cx="${x}" cy="126" rx="17" ry="20"/></clipPath><g clip-path="url(#${id}ojo${l})"><rect x="${x-20}" y="100" width="40" height="52" fill="#fff"/><g data-p="iris${l}"><circle cx="${x}" cy="127" r="12.5" fill="#17100C"/><circle cx="${x+4}" cy="121" r="4.6" fill="#fff"/><circle cx="${x-4}" cy="132" r="2.4" fill="#fff"/></g><g data-p="esp${l}" display="none"><path d="${ESPIRAL}" fill="none" stroke="#17100C" stroke-width="4" stroke-linecap="round"/></g><ellipse data-p="baj${l}" cx="${x}" cy="166" rx="24" ry="18" fill="#5D4433"/></g><path data-p="cer${l}" d="M${x-15} 128Q${x} 114 ${x+15} 128" fill="none" stroke="#17100C" stroke-width="5.5" stroke-linecap="round"/>`;
  svg.setAttribute("viewBox","-20 -34 300 296");
  svg.innerHTML = `<defs><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="100" cy="84" r="140"><stop data-p="g0" offset="0"/><stop data-p="g1" offset=".5"/><stop data-p="g2" offset="1"/></radialGradient>
<radialGradient id="${id}c" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#76573F"/><stop offset="1" stop-color="#4F3829"/></radialGradient>
<linearGradient data-p="franjas" id="${id}a" x2="0" y2="1"></linearGradient>
<clipPath id="${id}l"><path d="${CUERPO}"/></clipPath><clipPath id="${id}b"><path data-p="clb"/></clipPath></defs>
<ellipse data-p="sombra" cx="130" cy="243" rx="70" ry="8" opacity=".28"/>
<g data-p="chispas"></g><g data-p="todo"><g data-p="pl">${pie}</g><g data-p="pd"><g transform="scale(-1 1)">${pie}</g></g>
<g data-p="cuerpo"><g data-p="accb"></g><g data-p="atras"></g><path data-p="lana" d="${CUERPO}" stroke-width="5"/>
<g clip-path="url(#${id}l)" data-p="patron"></g>
<g data-p="rizos" fill="none" stroke-width="4.5" stroke-linecap="round">${RIZOS.map(()=>'<path d="M-6 5a8 8 0 1 1 9 7"/>').join("")}</g>
<g data-p="cara"><path d="M130 88C92 82 74 108 76 138 78 168 102 184 130 184S182 168 184 138C186 108 168 82 130 88Z" fill="url(#${id}c)" stroke="${PO}" stroke-width="4" data-p="piel"/><g data-p="carab"></g>
<ellipse data-p="c1" cx="90" cy="156" rx="11" ry="7" fill="#F0817F"/><ellipse data-p="c2" cx="170" cy="156" rx="11" ry="7" fill="#F0817F"/>
${ojo("l",104)}${ojo("d",156)}
<path data-p="cejl" stroke="${PO}" stroke-width="6" stroke-linecap="round" d="M93 0q10-5 21 0"/><path data-p="cejd" stroke="${PO}" stroke-width="6" stroke-linecap="round" d="M146 0q11-5 21 0"/>
<path data-p="nariz" d="M122 146q8-5 16 0-1 7-8 8-7-1-8-8Z" fill="#E58A86"/>
<path data-p="boca" fill="#3A1010" stroke="#1D110B" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><g clip-path="url(#${id}b)"><ellipse data-p="leng" rx="13" ry="9" fill="#F0787C"/></g>
<g data-p="carad"></g><g data-p="accc"></g></g>
<path data-p="flequillo" d="M88 100A15 15 0 0 1 97 78A17 17 0 0 1 122 70A18 18 0 0 1 150 73A16 16 0 0 1 170 90A12 12 0 0 1 172 103A15 15 0 0 1 150 99A16 16 0 0 1 126 98A17 17 0 0 1 104 98A13 13 0 0 1 88 100Z"/>
<g data-p="accv"></g><g data-p="accg"></g><g data-p="delante"><g data-p="ol"></g><g data-p="or"><g transform="scale(-1 1)"></g></g><g data-p="ci"></g><g data-p="cd"></g><g data-p="cola"><path d="${lana(0,0,13,12,8,7)}" stroke-width="4"/></g></g><g data-p="accf"></g>
<g data-p="pesa" display="none"><path d="M-6 0H146" stroke="#C7D0D8" stroke-width="8"/><g fill="#39444E" stroke="#1B2229" stroke-width="4"><rect x="-30" y="-27" width="17" height="54" rx="7"/><rect x="-14" y="-20" width="12" height="40" rx="5"/><rect x="142" y="-20" width="12" height="40" rx="5"/><rect x="153" y="-27" width="17" height="54" rx="7"/></g></g>
<g data-p="manos"><g data-p="ml">${mano}</g><g data-p="md"><g transform="scale(-1 1)">${mano}</g>
<g data-p="comida" display="none" transform="translate(0 46)"><path d="M0-12C-12-22-22-10-18 4-14 18-6 18 0 14 6 18 14 18 18 4 22-10 12-22 0-12Z" fill="#E5484D" stroke="#8E2A2A" stroke-width="3.5"/><path d="M0-12q0-10 7-12" stroke="#5A3A22" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M3-19q12-8 15 1-9 6-15-1Z" fill="#5CBF6E"/></g></g></g>
</g><g data-p="lleva" display="none"></g><g data-p="aros"></g></g>`;
  const q = {}; svg.querySelectorAll("[data-p]").forEach(e => q[e.dataset.p] = e);
  const ult = {}, pon = (k,a,v) => { const c = k+a; if (ult[c]!==v) { ult[c] = v; q[k].setAttribute(a,v); } };
  const v = {}, vel = {}; for (const k in BASE) { v[k] = BASE[k]; vel[k] = 0; }
  let estado = op.estado || "feliz", g = null, t0 = 0, raf = 0, ant = 0, reloj = 0, acum = 0;
  let parp = 2, cierre = 0, mira = 3, mxy = [0,0], raton = null, giro = 0, vg = 0, asido = false, vueltas = 0, meta = null, tic = 6, ticL = 0, chis = [], zz = 0, vivo = true;
  const quieto = op.quieto;
  function objetivo() {
    const o = { ...BASE, ...ESTADOS_BO[estado] }; let y = 0;
    if (g) { const t = reloj - t0;
      if (t > g.t) g = null; else {
        g.p.forEach(([s,p]) => { if (t >= s) Object.assign(o,p); });
        (g.s||[]).forEach(([s,d,h]) => { const k=(t-s)/d; if (k>0&&k<1) y = -4*h*k*(1-k); });
        (g.c||[]).forEach((s,i) => { if (t>=s && !g["c"+i]) { g["c"+i]=1; confeti(); } });
        (g.v||[]).forEach(([s,d,c],i) => { if (t>=s && !g["v"+i] && !asido) { g["v"+i]=1; vt = { k:0, d, a:giro, b:(Math.round(giro/VUELTA)+c)*VUELTA }; } });
        if (g.sube && t > g.am && t < g.t-.5) { const [k,cada,c] = g.sube; g.am += cada; chis.push({ k, x:130+Math.random()*190-95, y:k==="f"?225:130-Math.random()*90, vx:Math.random()*24-12, vy:k==="f"?-120-Math.random()*70:-40, v:1.2, c:c[Math.random()*c.length|0], r:k==="e"?Math.random()*60:0, w:k==="e"?90:0 }); }
        if (g.amor && t > g.am) { g.am += .32; chis.push({ k:"♥",x:130+Math.random()*90-45,y:60,vx:Math.random()*30-15,vy:-46,v:1.5,c:"#FF6B81",r:0,w:0 }); }
      } }
    return [o,y];
  }
  function confeti() { const c=["#FFD23F","#4DC97A","#4FA8F5","#FF6B81","#B98AE8","#fff"]; for(let i=0;i<16;i++){ const a=-Math.PI*(.12+.76*i/15); chis.push({k:"r",x:130,y:70,vx:Math.cos(a)*(150+Math.random()*90),vy:Math.sin(a)*(190+Math.random()*110),v:1.3,c:c[i%6],r:Math.random()*90,w:300*(Math.random()-.5)}); } }
  let vt = null;
  function gira(h) {
    if (vt && !asido) { vt.k = Math.min(1,vt.k+h/vt.d); giro = vt.a+(vt.b-vt.a)*(.5-Math.cos(vt.k*Math.PI)/2); if (vt.k===1) { giro = meta = vt.b; vg = 0; vt = null; } return; }
    if (!asido) {
      if (Math.abs(vg) > 3.6) { vg *= Math.exp(-1.15*h); meta = null; }
      else { if (meta===null) meta = Math.round((giro+vg*.22)/VUELTA)*VUELTA; vg += ((meta-giro)*46-vg*11.5)*h; }
      giro += vg*h; if (meta!==null && Math.abs(meta-giro)<.002 && Math.abs(vg)<.02) { giro = meta; vg = 0; }
      if (vueltas > 3.4 && Math.abs(vg) < 5) { vueltas = 0; api.gesto("mareo"); }
    }
    vueltas = Math.max(0, vueltas + Math.abs(vg)*h/VUELTA - .3*h);
  }
  function paso(h) {
    reloj += h; const [o,salto] = objetivo(), dorm = estado==="dormida"&&!g, w = dorm?1.5:2.4;
    const resp = Math.sin(reloj*w)*(dorm?.028:.013); o.sy += resp; o.sx -= resp*.7; o.fy += Math.sin(reloj*w-.5)*1.2;
    if (g&&g.mareo) { const k = Math.max(0,1-(reloj-t0)/3.4), f = Math.sin(reloj*4.2); o.r += f*11*k; o.fx += Math.cos(reloj*4.2)*8*k; o.lr += f*24*k; o.dr -= f*24*k; o.plr += f*8*k; o.pdr -= f*8*k; }
    else { const f = Math.min(1,Math.abs(vg)/16); o.lr += 74*f; o.dr += 74*f; o.el += 34*f; o.er += 34*f; o.sx += .05*f; o.sy -= .04*f; if (f>.35) { o.bo = Math.max(o.bo,.8); o.bw = 20; } }
    gira(h);
    if (!g) { o.r += Math.sin(reloj*.9)*1.1; o.lr += Math.sin(reloj*w-.6)*4; o.dr += Math.sin(reloj*w-1)*4; }
    if (reloj>parp) { cierre = reloj+.11; parp = reloj+(Math.random()<.2?.3:2+Math.random()*3); }
    if (reloj<cierre) { o.ol*=.02; o.od*=.02; }
    if (reloj>mira) { mxy = Math.random()<.45?[0,0]:[(Math.random()-.5)*12,(Math.random()-.5)*6]; mira = reloj+1.2+Math.random()*2.4; }
    if (!g && !dorm) { const m = raton||mxy; o.mx+=m[0]; o.my+=m[1]; o.fx+=m[0]*.7; o.fy+=m[1]*.6; }
    if (reloj>tic) { ticL = Math.random()<.5?1:2; tic = reloj+4+Math.random()*4; } if (ticL && tic-reloj<9) { const f=Math.sin(reloj*26)*15; if (ticL===1) o.el+=f; else o.er+=f; if (Math.random()<h*2.4) ticL=0; }
    for (const k in v) { const oj = k==="ol"||k==="od"||k==="bo"||k==="mx"||k==="my", K = oj?620:210, C = oj?44:17; vel[k] += ((o[k]-v[k])*K - vel[k]*C)*h; v[k] += vel[k]*h; }
    v.salto = salto;
    if (dorm && reloj>zz) { zz = reloj+1.3; chis.push({k:"z",x:176,y:58,vx:13,vy:-24,v:2.4,c:"#BFE3FF",r:0,w:0}); }
    chis.forEach(c => { if (c.k==="r") c.vy += 420*h; c.x+=c.vx*h; c.y+=c.vy*h; c.r+=c.w*h; c.v-=h; }); chis = chis.filter(c=>c.v>0);
  }
  const n = x => Math.round(x*100)/100;
  let pintado = null, puesto = [], orj = [74,110,1], piel = null;
  function pinta() {
    const y = (v.salto||0) + v.y, S = Math.sin(giro), C = Math.cos(giro), tn = Math.atan2(S,C);
    const capa = (k,z,f) => { const d = q[z<-.2?"atras":f]; if (q[k].parentNode!==d) d.appendChild(q[k]); };
    const plano = (k,R,m) => { const al = Math.asin(m/R), a = Math.max(tn-al,-Math.PI/2), b = Math.min(tn+al,Math.PI/2), ve = b>a+.02; q[k].style.display = ve?"":"none"; return ve ? [130+R*(Math.sin(a)+Math.sin(b))/2, R*(Math.sin(b)-Math.sin(a))/(2*m)] : [130,0]; };
    const lado = c => { const k = Math.max(-1,Math.min(1,c*1.8)); return Math.abs(k)<.32 ? (k<0?-.32:.32) : k; }, L = n(lado(C));
    const punto = (e,g0,yy,w=1) => { const a = giro+g0*RAD, c = Math.cos(a), rr = 82*Math.sqrt(Math.max(.05,1-((yy-132)/78)**2)); e.style.display = c>.06?"":"none"; e.setAttribute("transform",`translate(${n(130+rr*Math.sin(a))} ${yy}) scale(${n(c*w)} 1)`); };
    if (giro!==pintado) { pintado = giro; q.accb.innerHTML = puesto.map(k=>ACC_BO[k]?.vb?.(giro)||"").join(""); q.accv.innerHTML = puesto.map(k=>ACC_BO[k]?.vg?.(giro)||"").join(""); q.accf.innerHTML = puesto.map(k=>ACC_BO[k]?.vf?.(giro)||"").join(""); [...q.rizos.children].forEach((e,i) => punto(e,RIZOS[i][0],RIZOS[i][1])); [...q.patron.children].forEach((e,i) => punto(e,MANCHAS[i][0],MANCHAS[i][1])); [...q.accg.children].forEach(e => punto(e,+e.dataset.a,+e.dataset.y)); }
    ["ol","ci"].forEach(k => capa(k,S,"delante")); ["or","cd"].forEach(k => capa(k,-S,"delante")); capa("ml",S,"manos"); capa("md",-S,"manos"); capa("cola",-C-.2,"delante");
    pon("cola","transform",`translate(${n(130-84*S)} 178)`); pon("ci","transform",`translate(${n(130-70*C)} 0) scale(${L} 1) translate(-60 0)`); pon("cd","transform",`translate(${n(130+70*C)} 0) scale(${-L} 1) translate(-60 0)`);
    pon("todo","transform",`translate(130 ${n(SUELO+y)}) rotate(${n(v.r)}) translate(-130 ${-SUELO})`);
    pon("cuerpo","transform",`translate(130 ${SUELO}) scale(${n(v.sx*100)/100} ${n(v.sy*100)/100}) translate(-130 ${-SUELO})`);
    const s = Math.max(.45,1+y/130); pon("sombra","transform",`translate(130 0) scale(${n(s*v.sx)} 1) translate(-130 0)`);
    const pe = Math.max(0,v.sy-1)*24 + Math.min(4,Math.max(0,-y)*.12);
    pon("pl","transform",`translate(${n(130-37*C+9*S+v.plx)} ${n(205-pe+v.ply)}) rotate(${n(v.plr)}) scale(1.08 1.2)`); pon("pd","transform",`translate(${n(130+37*C+9*S-v.pdx)} ${n(205-pe+v.pdy)}) rotate(${n(-v.pdr)}) scale(1.08 1.2)`);
    pon("ml","transform",`translate(${n(130-(80-v.lx)*C+14*S)} ${n(154+v.ly)}) scale(${L} 1) rotate(${n(v.lr)})`); pon("md","transform",`translate(${n(130+(80-v.dx)*C+14*S)} ${n(154+v.dy)}) scale(${L} 1) rotate(${n(-v.dr)})`);
    pon("ol","transform",`translate(${n(130-orj[0]*C-v.fx*.25)} ${orj[1]}) scale(${L} 1) rotate(${n(v.el*orj[2])})`); pon("or","transform",`translate(${n(130+orj[0]*C-v.fx*.25)} ${orj[1]}) scale(${L} 1) rotate(${n(-v.er*orj[2])})`);
    const ca = plano("cara",82,56), fl = plano("flequillo",74,46); pon("cara","transform",`translate(${n(ca[0]+v.fx*C)} ${n(v.fy)}) scale(${n(ca[1])} 1) translate(-130 0)`); pon("flequillo","transform",`translate(${n(fl[0]+v.fx*.55*C)} ${n(v.fy*.4)}) scale(${n(fl[1])} 1) translate(-130 0)`); pon("accf","transform",`translate(${n(v.fx*.3)} ${n(v.fy*.3)})`);
    [["l",v.ol,104],["d",v.od,156]].forEach(([l,a,x]) => { const c = a<.3; pon("cl"+l,"ry",c?0:n(20*a)); pon("cl"+l,"cy",n(126+(1-a)*5)); q["cer"+l].style.display = c?"":"none";
      pon("iris"+l,"transform",`translate(${n(x+v.mx*.75)} ${n(127+v.my*.9)}) scale(${n(v.pu)}) translate(${-x} -127)`); pon("baj"+l,"cy",n(166-Math.max(0,v.bajo)*22)); });
    const mar = !!(g&&g.mareo&&reloj-t0<3.25); ["l","d"].forEach((l,i) => { q["iris"+l].style.display = mar?"none":""; q["esp"+l].style.display = mar?"inline":"none"; if (mar) pon("esp"+l,"transform",`translate(${i?156:104} 126) rotate(${n((i?1:-1)*reloj*300%360)})`); });
    if (mar||q.aros.firstChild) q.aros.innerHTML = mar ? [0,1,2,3].map(i => { const a = reloj*3.4+i*VUELTA/4, z = Math.sin(a); return `<path transform="translate(${n(130+88*Math.cos(a))} ${n(44+15*z)}) scale(${n(.85+.25*z)})" opacity="${z<-.1?.45:1}" d="M0-12L3.6-4 12-3.4 5.600 2.400 7.600 11 0 6.400-7.600 11-5.600 2.400-12-3.400-3.600-4Z" fill="#FFD23F" stroke="#A87400" stroke-width="2.500" stroke-linejoin="round"/>`; }).join("") : "";
    pon("cejl","transform",`translate(0 ${n(100-v.ce)}) rotate(${n(-v.ca)} 104 0)`); pon("cejd","transform",`translate(0 ${n(100-v.ce)}) rotate(${n(v.ca)} 156 0)`);
    pon("c1","opacity",n(Math.max(0,v.co))); pon("c2","opacity",n(Math.max(0,v.co)));
    const bw=Math.max(4,v.bw),bo=Math.max(0,v.bo),bs=v.bs,yb=162; let d=`M${n(130-bw)} ${n(yb-bs*3)}Q130 ${n(yb+bs*7-bo*3)} ${n(130+bw)} ${n(yb-bs*3)}`;
    if (bo>.06) d+=`C${n(130+bw*.95)} ${n(yb+bo*24)} ${n(130-bw*.95)} ${n(yb+bo*24)} ${n(130-bw)} ${n(yb-bs*3)}Z`;
    pon("boca","d",d); pon("boca","fill",bo>.06?"#3A1010":"none"); pon("clb","d",d); pon("leng","cx",130); pon("leng","cy",n(yb+5+bo*17)); pon("leng","ry",bo>.2?9:0);
    q.pesa.style.display = g&&g.pesa?"inline":"none"; if (g&&g.pesa) { const a=v.lr*Math.PI/180; pon("pesa","transform",`translate(${n(60)} ${n(154+v.ly+34*Math.cos(a))})`); }
    q.lleva.style.display = g&&g.lleva?"inline":"none"; if (g&&g.lleva) { const a=Math.cos((v.lr+v.dr)*Math.PI/360); pon("lleva","transform",`translate(130 ${n(146+(v.ly+v.dy)/2+34*a+(a<0?38*a-(puesto.some(k=>ALTOS.has(k))?46:0):0))}) scale(${n(1.3*Math.min(1,(reloj-t0)*5,Math.max(0,(g.t-reloj+t0)*6)))})`); }
    const com = g&&g.comida ? reloj-t0 : 9; q.comida.style.display = com<2.0?"inline":"none"; if (com<2) q.comida.setAttribute("transform",`translate(0 46) scale(${com<.7?1:com<1.8?.68:.3})`);
    if (chis.length||q.chispas.firstChild) q.chispas.innerHTML = chis.map(c => c.k==="f"||c.k==="e" ? `<path d="${c.k==="f"?LLAMITA:ESTRE}" fill="${c.c}" opacity="${n(Math.min(1,c.v*1.6))}" transform="translate(${n(c.x)} ${n(c.y)}) rotate(${n(c.r)}) scale(${n(c.k==="f"?.5+c.v:Math.min(1,(1.2-c.v)*5))})"/>` : c.k==="r" ? `<rect x="-5" y="-5" width="10" height="10" rx="2" fill="${c.c}" opacity="${n(Math.min(1,c.v*2))}" transform="translate(${n(c.x)} ${n(c.y)}) rotate(${n(c.r)})"/>` : `<text x="${n(c.x)}" y="${n(c.y)}" fill="${c.c}" opacity="${n(Math.min(1,c.v))}" font-size="${c.k==="z"?n(30-c.v*6):26}" font-weight="900" text-anchor="middle">${c.k}</text>`).join("");
  }
  function cuadro(t) { raf = 0; if (!vivo) return; if (!g && !asido && !vg && !chis.length && t-ant < 30) { raf = requestAnimationFrame(cuadro); return; } const dt = Math.min(.05,(t-ant)/1000||0); ant = t; acum += dt; let toca=false; while (acum>=1/120) { paso(1/120); acum-=1/120; toca=true; } if (toca) pinta(); raf = requestAnimationFrame(cuadro); }
  let listo = false, enMano = "";
  const api = {
    /* arrastre: agarra() · gira(radianes, segundos) · suelta(); impulso(v) lo lanza */
    agarra() { asido = true; vt = null; meta = null; vg = 0; if (g&&!g.mareo) g = null; },
    gira(a,s) { giro += a; if (quieto) return pinta(); vg += (a/Math.max(.008,s)-vg)*.4; }, suelta() { asido = false; if (quieto) { giro = 0; vg = 0; pinta(); } else vg = Math.max(-34,Math.min(34,vg)); },
    impulso(x) { if (g) g = null; vt = null; meta = null; if (!quieto) vg = Math.max(-34,Math.min(34,vg+x)); }, giro() { return giro; }, pose(a) { giro = a; meta = a; pinta(); },
    estado(e) { estado = e; if (quieto) api.avanza(1.2); }, gesto(k) { if (!GESTOS_BO[k]) return; g = { ...GESTOS_BO[k], am:.3 }; t0 = reloj; if (vt) { giro = 0; vg = 0; meta = 0; vt = null; } const l = LLEVA[g.lleva]||""; if (l!==enMano) { enMano = l; q.lleva.innerHTML = l; } },
    mira(x,y) { raton = x==null?null:[x,y]; },
    color(c) { const { W, w, patron, bandas } = c, fr = bandas||(patron==="arcoiris"?ARCO:null), abajo = fr?fr[fr.length-1]:W, osc = mezcla(w,"#1A120C",.52); pon("g0","stop-color",mezcla(W,"#ffffff",.42)); pon("g1","stop-color",W); pon("g2","stop-color",mezcla(w,"#5A4636",.12));
      if (fr) q.franjas.innerHTML = fr.map((x,i)=>`<stop offset="${i/fr.length}" stop-color="${x}"/><stop offset="${(i+1)/fr.length}" stop-color="${x}"/>`).join("");
      const f = fr?`url(#${id}a)`:`url(#${id}g)`; ["lana","flequillo"].forEach(k=>{ pon(k,"fill",k==="flequillo"&&fr?mezcla(fr[0],"#ffffff",.14):f); pon(k,"stroke",osc); }); pon("flequillo","stroke-width",4); q.cola.firstChild.setAttribute("fill",abajo); q.cola.firstChild.setAttribute("stroke",osc); pintado = null;
      q.rizos.setAttribute("stroke",fr?"#ffffff66":mezcla(w,"#5A4636",.18)); svg.querySelectorAll(".puno").forEach(e=>{e.setAttribute("fill",abajo);e.setAttribute("stroke",osc);e.setAttribute("stroke-width",3.5)});
      const lun = patron==="dalmata"||patron==="payaso"; q.rizos.style.visibility = lun?"hidden":""; q.patron.innerHTML = lun?MANCHAS.map((m,i)=>`<ellipse rx="${m[2]}" ry="${m[3]}" fill="${patron==="payaso"?COLORINES[i%6]:"#2B2B2B"}"/>`).join(""):"";
      const cp = CARAS[patron]; pon("piel","fill",cp?cp.f:`url(#${id}c)`); q.nariz.style.display = cp?"none":""; q.carab.innerHTML = cp?cp.b:""; q.carad.innerHTML = cp?cp.d:""; ["l","d"].forEach(l=>{ pon("baj"+l,"fill",cp?cp.p:"#5D4433"); pon("cej"+l,"stroke",cp?cp.c:PO); }); if (listo) pinta(); },
    ropa(l) { puesto = l; const oa = l.map(k=>ACC_BO[k]?.oreja).filter(Boolean)[0], oh = oa?oa[2]:oreja; orj = oa?[oa[0],oa[1],.45]:[74,110,1]; if (piel!==oh) { piel = oh; q.ol.innerHTML = oh; q.or.firstChild.innerHTML = oh; } q.cola.style.display = l.some(k=>ACC_BO[k]?.cola)?"none":""; q.ci.innerHTML=q.cd.innerHTML=l.map(k=>ACC_BO[k]?.k||"").join(""); q.accg.innerHTML=l.map(k=>ACC_BO[k]?.g).filter(Boolean).map(a=>`<g data-a="${a[0]}" data-y="${a[1]}">${a[2]}</g>`).join(""); pintado=null; if (listo) pinta(); q.accc.innerHTML=l.map(k=>ACC_BO[k]?.c||"").join(""); },
    avanza(s) { for (let i=0;i<s*120;i++) paso(1/120); pinta(); }, para() { vivo=false; cancelAnimationFrame(raf); raf = 0; }, sigue() { if (quieto) return; vivo=true; ant=performance.now(); acum=0; if(!raf) raf=requestAnimationFrame(cuadro); } };
  api.color(op.color||{W:"#FDF6E3",w:"#E3D5B3"}); api.ropa(op.ropa||[]);
  listo = true;
  if (quieto) api.avanza(1); else { pinta(); api.sigue(); }
  return api;
}
