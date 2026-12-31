# Rotulos de los heroes del duelo en los demas idiomas -> public/duelo/titulos/<idioma>/<heroe>.svg. El espanol sale de titulos.py.
import os,json,sys
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'titulos.py')
src=open(D,encoding='utf8').read()
corte=src.index('o={}\n')
pre=src[:corte]; ns={}; exec(pre,ns)
linea,letras,aplana,W,C=ns['linea'],ns['letras'],ns['aplana'],ns['W'],ns['C']
# comprobacion: el espanol generado hoy = el del repositorio
rep=open('C:/Users/axyde/gbh-repos/gbh-duelo/src/dueloTitulos.js',encoding='utf8').read()
o={k:dict(a=linea(*a),b=linea(*b),c=C[k]) for k,(a,b) in W.items()}
print('es identico',json.dumps(o,ensure_ascii=False,separators=(',',':')) in rep)
N={'en':['Captain Broccoli','Stella Comet','Lady Tide','Baron Sugar','King Ember','Queen Icicle'],
'de':['Kapitän Brokkoli','Stella Komet','Lady Flut','Baron Zucker','König Glut','Königin Eiszapfen'],
'fr':['Capitaine Brocoli','Stella Comète','Dame Marée','Baron Sucre','Roi Braise','Reine Glaçon'],
'pt':['Capitão Brócolo','Stella Cometa','Lady Maré','Barão Açúcar','Rei Brasa','Rainha Gelo'],
'sv':['Kapten Broccoli','Stella Komet','Lady Tidvatten','Baron Socker','Kung Glöd','Drottning Istapp'],
'fi':['Kapteeni Parsakaali','Stella Komeetta','Lady Vuorovesi','Paroni Sokeri','Kuningas Hehku','Kuningatar Jääpuikko'],
'it':['Capitan Broccolo','Stella Cometa','Lady Marea','Barone Zucchero','Re Brace','Regina Ghiacciolo']}
def nat(t,f,esp):   # ancho natural respecto a la altura de las mayusculas
    P=[(p[0]+x) for x,an,v in letras(t,f,esp) for c in aplana(v) for p in c]
    ref=[p[1] for x,an,v in letras('H',f,0) for c in aplana(v) for p in c]
    return (max(P)-min(P))/(max(ref)-min(ref))
def ajusta(cfg,t,tope):
    t0,f,x0,y0,w,h,warp,*r=cfg; esp=r[0] if r else 0
    if t0.isupper(): t=t.upper()
    w1=w*nat(t,f,esp)/nat(t0,f,esp)
    w2=max(min(w1,tope),0)
    x=x0+(w-w2)/2; x=max(12,min(x,348-w2))
    return (t,f,round(x,1),y0,round(w2,1),h,warp,*r), w1/w2
SAL='C:/Users/axyde/gbh-repos/gbh-duelo/public/duelo/titulos/'
capas=lambda d,c,i,g,n:f'<defs><path id="{n}" d="{d}"/></defs><use href="#{n}" transform="translate(0 6)" fill="{c[4]}" stroke="{c[4]}" stroke-width="{g+7}"/><use href="#{n}" fill="{c[4]}" stroke="{c[4]}" stroke-width="{g+7}"/><use href="#{n}" fill="{c[3]}" stroke="{c[3]}" stroke-width="{g}"/><use href="#{n}" fill="{i}"/>'
tot=0
for l,ns_ in N.items():
    os.makedirs(SAL+l,exist_ok=True)
    for k,n in zip(W,ns_):
        u,d=n.split(' '); a,b=W[k]; c=C[k]
        a,ra=ajusta(a,u,250); b,rb=ajusta(b,d,336)
        c6=c[6] if len(c)>6 else c[4]
        s=f'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="316" viewBox="0 -8 360 158"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" stop-color="{c[0]}"/><stop offset=".5" stop-color="{c[1]}"/><stop offset=".95" stop-color="{c[2]}"/></linearGradient></defs><g stroke-linejoin="round">{capas(linea(*b),c,"url(#g)",5,"b")}{capas(linea(*a),[0,0,0,c6,c6],c[5],1,"a")}</g></svg>'
        open(SAL+l+'/'+k+'.svg','w',encoding='utf8',newline='\n').write(s);tot+=len(s)
        if rb>1.35 or ra>1.25: print(l,n,'apretado',round(ra,2),round(rb,2))
print('bytes',tot)
