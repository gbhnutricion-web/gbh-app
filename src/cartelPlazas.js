// Los dos archivos del gimnasio: su QR con el enlace y su cartel con ese mismo QR. Se componen aquí, en el móvil del dueño.
// El fondo y las letras pintadas salen de Piloto_2027-01/carteles/base_plazas.py; las medidas, del cartel maestro (3328 de ancho).
import { qr } from "./qr.js";
import { dinero } from "./gimnasios.js";

const E=1654/3328,INC=Math.tan(3.6*Math.PI/180);
const LETRAS={"A":[0,78,200],"B":[82,69,200],"C":[155,64,200],"D":[223,68,200],"E":[295,60,200],"F":[359,57,200],"G":[420,64,200],"H":[488,67,200],"I":[559,28,200],"J":[591,65,200],"K":[660,76,200],"L":[740,56,200],"M":[800,101,200],"N":[905,71,200],"O":[980,66,200],"P":[1050,70,200],"Q":[1124,72,200],"R":[1200,70,200],"S":[1274,88,200],"T":[1366,66,200],"U":[1436,66,200],"V":[1506,82,200],"W":[1592,101,200],"X":[1697,78,200],"Y":[1779,72,200],"Z":[1855,64,200],"0":[1923,66,200],"1":[1993,28,200],"2":[2025,88,200],"3":[2117,66,200],"4":[2187,88,200],"5":[2279,88,200],"6":[2371,66,200],"7":[2441,68,200],"8":[2513,66,200],"9":[2583,66,200],"&":[2653,98,200],"'":[2755,33,72],".":[2792,30,200],"-":[2826,48,200],"$":[2878,93,215]};

export const enlacePlaza=(codigo)=>`https://app.gbhnutricion.es/p/${codigo}`;
// Lo que la brocha sabe escribir: sin tildes ni signos raros.
export const paraPintar=(s)=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘´`]/g,"'").replace(/[–—_/|]/g,"-").toUpperCase()
  .replace(/[^A-Z0-9&'.\-$ ]/g," ").replace(/ +/g," ").trim();
// Un nombre largo se parte en dos líneas parecidas; uno corto va en una.
export function partir(s){
  if(s.length<=14||!s.includes(" ")) return [s];
  const p=s.split(" "); let m=[s],d=Infinity;
  for(let i=1;i<p.length;i++){const a=p.slice(0,i).join(" "),b=p.slice(i).join(" "),x=Math.max(a.length,b.length); if(x<d){d=x;m=[a,b];}}
  return m;
}
export const textoPrecio=(precio,moneda)=>paraPintar(dinero(precio,moneda))+" A MONTH";

const imagen=(src)=>new Promise((ok,no)=>{const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error("sin imagen")); i.src=src;});
const lienzo=(w,h)=>{const c=document.createElement("canvas"); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h)); return c;};
const fichero=(c,tipo,cal)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("sin fichero")),tipo,cal));

function rotulo(atlas,texto,color){
  let w=0; for(const x of texto) w+=x===" "?46:LETRAS[x][1]+11;
  const c=lienzo(w,230),k=c.getContext("2d"); let x=0;
  for(const l of texto){ if(l===" "){x+=46;continue;} const [ax,aw,ah]=LETRAS[l]; k.drawImage(atlas,ax,0,aw,ah,x,l==="$"?7:15,aw,ah); x+=aw+11; }
  k.globalCompositeOperation="source-in"; k.fillStyle=color; k.fillRect(0,0,c.width,c.height);
  return c;
}
// Mete las líneas en el hueco sin deformarlas. centro=true las centra; si no, van pegadas a la izquierda.
function encaja(k,atlas,lineas,color,x,y,w,h,centro){
  const r=lineas.map(l=>rotulo(atlas,l,color)),a=Math.min(h/(r.length*230),...r.map(c=>w/c.width)),y0=y+(h-a*230*r.length)/2;
  r.forEach((c,i)=>k.drawImage(c,centro?x+(w-c.width*a)/2:x,y0+i*230*a,c.width*a,230*a));
}
function pintaQr(k,m,x,y,lado,color){
  const u=Math.floor(lado/m.length),d=(lado-u*m.length)/2; k.fillStyle=color;
  m.forEach((f,r)=>f.forEach((v,c)=>{if(v)k.fillRect(Math.round(x+d)+c*u,Math.round(y+d)+r*u,u,u);}));
}

const FONDOS=["de","en","es","fi","fr","it","mx","pt","sv"];   // los fondos pintados que hay en public/cartel; en otro idioma, el inglés
export async function cartelPlazas({gimnasio,codigo,precio,moneda,conPrecio=true,url=enlacePlaza(codigo),fondo:cual="en"}){
  const [fondo,atlas]=await Promise.all([imagen(`/cartel/${FONDOS.includes(cual)?cual:"en"}.webp`),imagen("/cartel/letras.webp")]);
  const c=lienzo(fondo.width,fondo.height),k=c.getContext("2d"),nombre=partir(paraPintar(gimnasio)||"YOUR GYM");
  k.drawImage(fondo,0,0);
  k.shadowColor="rgba(0,0,0,.6)"; k.shadowBlur=14; k.shadowOffsetY=3;
  encaja(k,atlas,nombre,"#fbf6ea",700*E,240*E,1930*E,650*E,true);
  k.setTransform(1,-INC,0,1,0,INC*190*E);
  encaja(k,atlas,nombre,"#efc75e",190*E,3560*E,1900*E,390*E,false);
  if(conPrecio&&precio) encaja(k,atlas,[textoPrecio(precio,moneda)],"#fbf6ea",190*E,4165*E,1500*E,215*E,false);
  k.setTransform(1,0,0,1,0,0); k.shadowColor="transparent";
  pintaQr(k,qr(url),(2708-375)*E,(3895-375)*E,750*E,"#081a0f");
  return fichero(c,"image/jpeg",.92);
}

export async function qrPlazas({gimnasio,codigo,url=enlacePlaza(codigo),rotulo=url}){
  const c=lienzo(1200,1420),k=c.getContext("2d");
  k.fillStyle="#fff"; k.fillRect(0,0,1200,1420);
  pintaQr(k,qr(url),110,90,980,"#081a0f");
  k.textAlign="center"; k.fillStyle="#081a0f";
  const texto=(s,y,tam)=>{ do k.font=`800 ${tam}px Nunito,Arial,sans-serif`; while(k.measureText(s).width>1080&&--tam>18); k.fillText(s,600,y); };
  texto(gimnasio||"",1210,64); texto(rotulo.replace("https://",""),1300,44);
  return fichero(c,"image/png");
}
