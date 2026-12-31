# Títulos de los héroes: letra -> trazado deformado -> dueloTitulos.js (no hace falta cargar ninguna fuente)
import math,json,random
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
F='C:/Windows/Fonts/'
def letras(t,f,esp=0):
    ft=TTFont(F+f);gs=ft.getGlyphSet();cm=ft.getBestCmap();x=0;R=[]
    for ch in t:
        g=cm[ord(ch)];p=DecomposingRecordingPen(gs);gs[g].draw(p);R.append((x,gs[g].width,p.value));x+=gs[g].width+esp*ft['head'].unitsPerEm
    return R
def aplana(segs):   # contornos de puntos, para poder doblar sin que se note
    C=[];c=[]
    for op,a in segs:
        if op=='moveTo': c=[a[0]]
        elif op=='lineTo':
            p=c[-1];n=3
            for i in range(1,n+1): c.append((p[0]+(a[0][0]-p[0])*i/n,p[1]+(a[0][1]-p[1])*i/n))
        elif op=='qCurveTo':
            q=list(a)
            if q[-1] is None: q=q[:-1];s=((q[-1][0]+q[0][0])/2,(q[-1][1]+q[0][1])/2);c=[s];q.append(s)
            p=c[-1]
            for i in range(len(q)-1):
                k=q[i];e=q[i+1] if i==len(q)-2 else ((q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2)
                for j in (1,2,3): u=j/3;c.append(tuple((1-u)**2*p[m]+2*u*(1-u)*k[m]+u*u*e[m] for m in (0,1)))
                p=e
        elif op=='curveTo':
            p=c[-1]
            for j in (1,2,3,4): u=j/4;c.append(tuple((1-u)**3*p[m]+3*u*(1-u)**2*a[0][m]+3*u*u*(1-u)*a[1][m]+u**3*a[2][m] for m in (0,1)))
        elif op in('closePath','endPath') and len(c)>2: C.append(c);c=[]
    return C
def linea(t,f,x0,y0,w,h,warp,esp=0,bota=0):
    G=[]
    for i,(x,an,v) in enumerate(letras(t,f,esp)):
        a=math.radians(bota*(-1)**i)
        for c in aplana(v):
            G.append([((px-an/2)*math.cos(a)-(py-an/2)*math.sin(a)+an/2+x,(px-an/2)*math.sin(a)+(py-an/2)*math.cos(a)+an/2+abs(bota)*(9 if i%2 else 0)) for px,py in c])
    X=[p[0] for c in G for p in c];Y=[p[1] for c in G for p in c];ax,bx,ay,by=min(X),max(X),min(Y),max(Y)
    d=''
    for c in G:
        P=[]
        for px,py in c:
            u=(px-ax)/(bx-ax);v=1-(py-ay)/(by-ay);X1,Y1=warp(u,v);P.append((round(x0+X1*w,1),round(y0+Y1*h,1)))
        Q=[P[0]]
        for p in P[1:]:
            if abs(p[0]-Q[-1][0])+abs(p[1]-Q[-1][1])>.7: Q.append(p)
        d+='M'+' '.join('%g %g'%p for p in Q)+'z'
    return d
arco=lambda k,g:(lambda u,v:(u,v*(1-g+g*(1-(2*u-1)**2))+k*(2*u-1)**2*(1)))         # sube en el centro
def rnd(u,s): random.seed(int(u*23)*7+s);return random.random()
W={
 'brocoli':(('CAPITÁN','SHOWG.TTF',95,4,170,34,lambda u,v:(u,v+.55*(2*u-1)**2-.0)),('BRÓCOLI','SHOWG.TTF',18,40,324,92,lambda u,v:(u,v*(1.12-.30*(2*u-1)**2)+.20*(2*u-1)**2),.0)),
 'cometa':(('ESTELA','ERASBD.TTF',34,34,150,26,lambda u,v:(u+.10*(1-v),v-.35*u),.06),('COMETA','MAGNETOB.TTF',14,50,332,84,lambda u,v:(u+.03*(1-v),v*(.72+.36*u)+.26*(1-u)))),
 'marea':(('Doña','FORTE.TTF',48,8,98,42,lambda u,v:(u,v)),('Marea','FORTE.TTF',34,42,296,92,lambda u,v:(u,v*.9+.09*math.sin(u*6.28*1.25)))),
 'azucar':(('BARÓN','RAVIE.TTF',96,6,168,34,lambda u,v:(u,v+.35*(2*u-1)**2)),('AZÚCAR','RAVIE.TTF',12,44,336,90,lambda u,v:(u,v*(1.02-.14*(2*u-1)**2)+.10*(2*u-1)**2),.02,5)),
 'brasa':(('REY','STENCIL.TTF',128,4,104,34,lambda u,v:(u,v)),('BRASA','STENCIL.TTF',22,42,316,92,lambda u,v:((u-.5)*(.90+.10*v)+.5,v*(.86+.22*(2*u-1)**2)-.02),.02)),
 'tempano':(('REINA','PERTIBD.TTF',108,6,144,28,lambda u,v:(u,v),.10),('TÉMPANO','PERTIBD.TTF',12,42,336,84,lambda u,v:(u,v*(1+.26*(2*u-1)**2)-.02),.01)),
}
# relleno (3 paradas), borde fino, borde grueso/fondo, color de la línea pequeña
C={'brocoli':('#F4FFC9','#8FE05A','#2E9E3C','#fff','#0E4A22','#FFE27A'),'cometa':('#FFFFFF','#B9A2FF','#5B3FE0','#FFD25A','#1B1459','#FFD25A'),
 'marea':('#FFFFFF','#7DEBF0','#0FA3C0','#fff','#075267','#E4FAF8'),'azucar':('#FFFFFF','#FFB3D4','#F0438A','#fff','#8E1850','#FFE27A'),
 'brasa':('#FFF3A0','#FF9A1E','#D92A05','#2B1210','#FF7A1E','#FFD23E','#2B1210'),'tempano':('#FFFFFF','#CFF1FF','#5FB6EA','#fff','#1C4E86','#FFFFFF')}
o={}
for k,(a,b) in W.items():
    A=linea(*a);B=linea(*b);c=C[k]
    o[k]=dict(a=A,b=B,c=c)
vs=linea('VS','SHOWG.TTF',16,18,146,146,lambda u,v:(u+.10*(1-v),v+.12*(1-2*u)*.6),-.02)
js='''// GENERADO por titulos.py: los rótulos de los héroes como trazados (sin fuentes que descargar). No editar a mano.
const T=%s;
const capas=(d,c,id,g)=>`<path d="${d}" transform="translate(0 6)" fill="${c[4]}" stroke="${c[4]}" stroke-width="${g+7}"/><path d="${d}" fill="${c[4]}" stroke="${c[4]}" stroke-width="${g+7}"/><path d="${d}" fill="${c[3]}" stroke="${c[3]}" stroke-width="${g}"/><path d="${d}" fill="${id}"/>`;
const grad=(id,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset=".95" stop-color="${c[2]}"/></linearGradient>`;
export const urlTitulo=(id)=>{const t=T[id]||T.brocoli,c=t.c;return "data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="316" viewBox="0 -8 360 158"><defs>${grad("g",c)}</defs><g stroke-linejoin="round">${capas(t.b,c,"url(#g)",5)}${capas(t.a,[0,0,0,c[6]||c[4],c[6]||c[4]],c[5],1)}</g></svg>`)};
export const urlVs="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="376" viewBox="0 0 200 188"><defs>${grad("g",["#FFFBD6","#FFD23E","#F0641E"])}</defs><g stroke-linejoin="round">${capas("%s",[0,0,0,"#fff","#2A0F3A"],"url(#g)",6)}</g></svg>`);
'''%(json.dumps(o,ensure_ascii=False,separators=(',',':')),vs)
open('C:/Users/axyde/gbh-repos/gbh-duelo/src/dueloTitulos.js','w',encoding='utf8',newline='\n').write(js);print(len(js))
