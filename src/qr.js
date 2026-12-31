// QR propio y pequeño: modo byte, corrección M, versiones 1 a 6 (hasta 106 letras). Devuelve filas de 0/1, sin margen.
const V=[[16,10,1],[28,16,1],[44,26,1],[32,18,2],[43,24,2],[27,16,4]];   // [datos por bloque, corrección, bloques]
const EXP=[],LOG=[]; for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285;}
const por=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;

function correccion(datos,n){
  let g=[1];
  for(let i=0;i<n;i++){const s=[...g,0]; g.forEach((c,j)=>{s[j+1]^=por(c,EXP[i]);}); g=s;}
  const r=[...datos,...Array(n).fill(0)];
  for(let i=0;i<datos.length;i++){const f=r[i]; if(f) g.forEach((c,j)=>{r[i+j]^=por(c,f);});}
  return r.slice(datos.length);
}

const MASCARAS=[(r,c)=>(r+c)%2,(r)=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+Math.floor(c/3))%2,
  (r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];

function castigo(m){
  const n=m.length; let p=0,negros=0;
  const lineas=[...m,...m.map((_,i)=>m.map(f=>f[i]))];
  for(const l of lineas){
    let s=1; for(let i=1;i<=n;i++){ if(i<n&&l[i]===l[i-1]) s++; else { if(s>=5) p+=s-2; s=1; } }
    const t=l.join(""); for(const k of ["10111010000","00001011101"]) for(let i=t.indexOf(k);i>=0;i=t.indexOf(k,i+1)) p+=40;
  }
  for(let r=0;r<n;r++) for(let c=0;c<n;c++){ negros+=m[r][c]; if(r&&c&&m[r][c]===m[r-1][c]&&m[r][c]===m[r][c-1]&&m[r][c]===m[r-1][c-1]) p+=3; }
  return p+10*Math.floor(Math.abs(negros*20/(n*n)-10));
}

export function qr(texto){
  const b=[...new TextEncoder().encode(texto)];
  const v=V.findIndex(([d,,k])=>d*k-2>=b.length)+1;
  if(!v) throw new Error("texto demasiado largo para el QR");
  const [d,ec,k]=V[v-1],n=17+4*v;
  let s="0100"+b.length.toString(2).padStart(8,"0")+b.map(x=>x.toString(2).padStart(8,"0")).join("")+"0000";
  s=s.slice(0,d*k*8); while(s.length%8) s+="0";
  const cod=s.match(/.{8}/g).map(x=>parseInt(x,2)); for(let i=0;cod.length<d*k;i++) cod.push(i%2?17:236);
  const bl=Array.from({length:k},(_,i)=>cod.slice(i*d,i*d+d)),co=bl.map(x=>correccion(x,ec)),fin=[];
  for(let i=0;i<d;i++) bl.forEach(x=>fin.push(x[i]));
  for(let i=0;i<ec;i++) co.forEach(x=>fin.push(x[i]));
  const bits=fin.map(x=>x.toString(2).padStart(8,"0")).join("");

  const m=Array.from({length:n},()=>Array(n).fill(null));
  const ojo=(r,c)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++){const y=r+i,x=c+j; if(y<0||x<0||y>=n||x>=n)continue;
    const a=Math.max(Math.abs(i-3),Math.abs(j-3)); m[y][x]=a===2||a===4?0:1;}};
  ojo(0,0);ojo(0,n-7);ojo(n-7,0);
  if(v>1) for(let i=-2;i<3;i++)for(let j=-2;j<3;j++) m[n-7+i][n-7+j]=Math.max(Math.abs(i),Math.abs(j))===1?0:1;
  for(let i=8;i<n-8;i++) m[6][i]=m[i][6]=i%2?0:1;
  const formato=(x,mk)=>{
    let f=mk<<10; for(let i=14;i>=10;i--) if(f>>i&1) f^=1335<<(i-10); f=(mk<<10|f)^21522;   // M = 00
    for(let i=0;i<15;i++){const bit=f>>i&1;
      x[i<6?i:i<8?i+1:n-15+i][8]=bit;
      x[8][i<8?n-1-i:i<9?7:14-i]=bit;}
    x[n-8][8]=1;
  };
  formato(m,0);
  const libre=m.map(f=>f.map(x=>x===null));
  let i=0,sube=true;
  for(let c=n-1;c>0;c-=2){ if(c===6)c--; for(let q=0;q<n;q++){const r=sube?n-1-q:q; for(const x of [c,c-1]) if(libre[r][x]) m[r][x]=+(bits[i++]||0);} sube=!sube; }
  let mejor=null,menos=Infinity;
  MASCARAS.forEach((f,mk)=>{const x=m.map((fila,r)=>fila.map((z,c)=>libre[r][c]&&!f(r,c)?1-z:z)); formato(x,mk); const p=castigo(x); if(p<menos){menos=p;mejor=x;}});
  return mejor;
}
