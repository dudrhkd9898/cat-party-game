# 사용자가 준 그림(2026-12-28)대로 새 소품을 빚음. 도구 = 냥봉섬 tools/props/blob.py. 앞 = -Y, 위 = Z, m(고양이 키 0.5m). 섬지기 옷만 고양이 모델 단위(키 1.24)
import sys, json, time; sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/props'); sys.path.insert(0,'/home/claude/ch1/tools')
from blob import *
from pack import enc
pi=np.pi; X90=rotx(pi/2); Y90=roty(pi/2)
STONE=tone('#b9aabf','#cfc2d2','#9184a0'); STONE_D='#8c7d98'; GOLD=tone('#e9bd55','#f6d98a','#b98a3a'); HONEY=tone('#cf9554','#e3b27a','#a56f3c'); CREAM=tone('#f6ead0','#fff8e6','#dfcba6')
ang=lambda p:np.arctan2(p[...,1],p[...,0]); rad=lambda p:np.hypot(p[...,0],p[...,1]); wrap=lambda a:np.arctan2(np.sin(a),np.cos(a))
def slab(f2,h,r=.008): return lambda p:(lambda a,b:np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r)(f2(p)+r,np.abs(p[...,2]-h)-h+r)      # 평면 모양을 두께 2h 로
seg=lambda p,a,b,r:(lambda a,b:np.linalg.norm(p[...,:2]-a-np.clip(((p[...,:2]-a)@(b-a))/((b-a)@(b-a)),0,1)[...,None]*(b-a),axis=-1)-r)(np.array(a,float),np.array(b,float))
# ── 맷돌 ──
def paw(sx):
    L=[ell((sx*.30,0,.292),(.030,.036,.026)),]+[ell((sx*.30,y,z),(.028,.0135,.016)) for y,z in ((-.046,.322),(-.018,.342),(.018,.342),(.046,.322))]; return join(L,.002)
def mill():
    B=Blob().add(lathe([(.02,.03),(.335,.03),(.385,.16)],.030),STONE,.02).add(tor((0,0,.178),.392,.031),STONE,.015).add(cyl((0,0,.12),.275,.105,.03),STONE,.015)
    B.add(cap((0,-.37,.178),(0,-.492,.150),.062,.050),STONE,.02); B=Blob().add(cut(B.d,cap((0,-.30,.215),(0,-.56,.185),.036,.036),.012),STONE)
    return B.add(box((0,-.447,.072),(.112,.022,.070),.014),CREAM,.004)
def milltop():      # 바닥 = 높이 0 (놓일 때 +0.232)
    z=-.232; f=cyl((0,0,.312+z),.29,.078,.030); B=Blob().add(cut(cut(cut(f,cyl((0,0,.40+z),.040,.06,.012),.008),lambda p:paw(1)(p-V(0,0,z)),.006),lambda p:paw(-1)(p-V(0,0,z)),.006),lambda p,n,ao:mix(STONE(p,n,ao),lin('#7d6f8a'),np.maximum(sm(.006,-.002,paw(1)(p-V(0,0,z))),sm(.006,-.002,paw(-1)(p-V(0,0,z)))+sm(.045,.03,rad(p))*sm(.385+z,.37+z,p[...,2]))*.55))
    B.add(tor((0,0,.366+z),.290,.0105),GOLD,.002); return B.add(cap((.205,0,.37+z),(.205,0,.50+z),.024,.021),HONEY,.004).add(ell((.205,0,.535+z),.043),HONEY,.008)
# ── 빗 ──
def combA(): return Blob().add(slab(lambda p:np.maximum.reduce([np.linalg.norm(p[...,:2]*V(1,1.18),axis=-1)-.150,-.045-p[...,1]]+[-seg(p,(x,-.2),(x,.045-.9*x*x*3),.0078) for x in np.linspace(-.105,.105,7)]),.014,.010),tone('#e6b356','#f3cd85','#b98435'))
def combB(): return Blob().add(slab(lambda p:np.maximum.reduce([box((0,0,0),(.160,.062,1),.030)(p*V(1,1,0))]+[-seg(p,(x,-.2),(x,.004),.0076) for x in np.linspace(-.124,.124,8)]),.014,.010),tone('#ee9fb4','#f9c2cf','#c9748c'))
def combC(): return Blob().add(slab(lambda p:np.maximum.reduce([smin(box((.065,.004,0),(.105,.056,1),.030)(p*V(1,1,0)),seg(p,(-.03,.02),(-.165,.02),.026),.03)]+[-seg(p,(x,-.2),(x,.000),.0076) for x in np.linspace(-.005,.140,6)]),.014,.010),tone('#8ed3b1','#b5e6cd','#5fa98a'))
# ── 왕관(세 조각. 모으면 한 개) ──
def crownwall(p):
    t=ang(p); z=p[...,2]; ear=lambda c:np.exp(-(np.abs(wrap(t-c))/.27)**2.4)*.115; wave=(.5+.5*np.cos(3*(t-pi/2)))*.032*sm(.35,.9,np.abs(wrap(t+pi/2))/pi*1.3)
    h=.098+np.maximum(ear(-pi/2-.84),ear(-pi/2+.84))+wave; R=.158+.012*sm(.02,-.0,z); a=np.abs(rad(p)-R)-.017; b=np.maximum(z-h,-z)*.72; return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-.010
def crown(k):
    c0=-pi/2+k*2*pi/3; zz=lambda z:.10*(np.abs((z/.045)%1-.5)*2-.5); f=lambda p:np.maximum(crownwall(p),(lambda d,z:np.maximum(d-pi/3-zz(z),-d-pi/3+zz(z))*.158)(wrap(ang(p)-c0),p[...,2])); d=V(np.cos(c0),np.sin(c0),0); R=np.stack([V(-np.sin(c0),np.cos(c0),0),V(0,0,1),d],1)
    dents=[ell(V(np.cos(a),np.sin(a),0)*.193+V(0,0,.138),(.014,.024,.036),rotz(a)) for a in (-pi/2-.84,-pi/2+.84)] if k==0 else []
    for q in dents: f=(lambda f,q:cut(f,q,.008))(f,q)
    return Blob().add(f,GOLD).add(tor(d*.180+V(0,0,.060),.0335,.0085,R),GOLD,.004).add(ell(d*.180+V(0,0,.060),(.030,.030,.017),R),tone(*[('#ef6f68','#ff9f94','#b94a50'),('#4fbdb6','#8ee0d6','#2f8a8c'),('#a98ad0','#cdb4ea','#7a5fa6')][k]),.002)
# ── 해변 소품 ──
def shellA():
    P=[(-.085+.020*i-.0006*i*i,0,.040-.0012*i,.040*.80**i) for i in range(9)]; B=Blob(); c=tone('#fbeeda','#fffaf0','#e3c7a4')
    B.add(ell((-.060,0,.040),(.052,.040,.038)),c)
    for i,(r,x) in enumerate(((.040,-.030),(.033,-.004),(.026,.018),(.020,.036),(.015,.050),(.010,.061),(.006,.069))): B.add(ell((x,0,.040+.004*i),(r*.62,r,r)),c,.004)
    return Blob().add(cut(B.d,ell((-.070,-.034,.030),(.034,.020,.018),rotz(-.25)),.008),stripes(c,'#efb2a2',lambda p:.004-ell((-.070,-.034,.030),(.036,.022,.020),rotz(-.25))(p),.003))
def shellB():
    c=tone('#f3a199','#ffc7bd','#c96f6c'); L=[cap((np.sin(t)*.018,-.045+np.cos(t)*.018,.014),(np.sin(t)*.082,-.045+np.cos(t)*.082*1.12,.012),.010,.0165) for t in np.linspace(-1.05,1.05,9)]
    return Blob().add(join(L,.006),c).add(ell((0,-.044,.012),(.028,.013,.011)),c,.006)
def shellC(): return Blob().add(ell((0,0,.026),(.062,.050,.024)),lambda p,n,ao:mix(tone('#b9a2dd','#dccdf2','#8b74b4')(p,n,ao),lin('#8b74b4'),.35*sm(.6,.9,np.sin(np.hypot(p[...,0],(p[...,1]+.05)*1.1)*210))*sm(.02,.03,p[...,2]))).add(ell((0,.0,.012),(.063,.051,.013)),tone('#a78fce'),.0)
def glass(): return Blob().add(lathe([(.0,.0),(.050,.0),(.056,.02),(.056,.105),(.030,.140),(.028,.168)],.006),'#bfe8ea').add(tor((0,0,.166),.031,.008),'#bfe8ea',.004)
def cork(): return Blob().add(cyl((0,0,.182),.026,.024,.008),tone('#c79a68','#ddb98b')).add(cap((-.014,0,.030),(.012,0,.118),.017),tone('#f5e6c4','#fff6dc'),.0).add(tor((.0,0,.075),.0175,.004,roty(.29)),tone('#a97b4d'),.0)
def plat():
    B=Blob().add(cyl((0,0,.035),.80,.055,.03),tone('#cbb6bb','#dccbcd','#a08c98')); B=Blob().add(lambda p,d0=B.d:d0(p)+.004*sm(.9,1,np.cos(ang(p)*6+np.sin(rad(p)*9)*.6)),tone('#cbb6bb','#dccbcd','#a08c98')); R=np.random.RandomState(4); n=18
    for i in range(n): a=(i+R.uniform(-.12,.12))/n*2*pi; B.add(box((np.cos(a)*.86,np.sin(a)*.86,.035+R.uniform(-.008,.012)),(.105,.150,.055),.035,rotz(a)),tone(lin('#c3adb4')*R.uniform(.93,1.06),'#dac8cb','#9a8592'),.004)
    for a,s in ((-1.2,.10),(-2.2,.12),(.3,.11),(2.4,.12)): B.add(ell((np.cos(a)*1.06,np.sin(a)*1.06,.02),(s,s*.8,.045),rotz(a)),tone('#b9a3ac','#cfbcc2','#958190'),.004)
    return B
def pear(): return Blob().add(ell((0,0,.062),(.066,.066,.062)),tone('#e2bd62','#f3d98f','#b98d3e')).add(ell((0,0,.118),(.040,.040,.045)),tone('#e2bd62','#f3d98f','#b98d3e'),.035).add(cap((0,0,.150),(.010,0,.188),.006),'#7a5236',.004).add(ell((.032,0,.180),(.030,.014,.006),roty(-.4)),tone('#7fae5c'),.002)
def pants():
    c=tone('#5f93c4','#8db9de','#41709e'); legs=lambda p:smin(cap((-.098,0,.38),(-.150,0,.02),.094,.108)(p*V(1,1.9,1))/1.4,cap((.098,0,.38),(.150,0,.02),.094,.108)(p*V(1,1.9,1))/1.4,.016)
    B=Blob().add(lambda p:smax(smin(ell((0,0,.40),(.212,.055,.10))(p),legs(p),.04),.030-p[...,2],.012),c); B.add(box((0,0,.485),(.205,.050,.028),.022),tone('#3f6a96'),.006)
    for x in (-.158,.158): B.add(lambda p,x=x:smax(cap((x*.66,0,.38),(x*.975,0,.02),.099,.113)(p*V(1,1.9,1))/1.4,np.abs(p[...,2]-.052)-.022,.008),tone('#7fb0d8','#a9cdea','#5784b0'),.003)
    return B.add(box((0,-.056,.485),(.030,.010,.020),.008),GOLD,.002)
def skirtwall(p,t=.013): return np.abs(np.hypot(p[...,0]/(.17+.26*(.46-p[...,2])),p[...,1]/(.075+.10*(.46-p[...,2])))-1-.060*np.cos(ang(p*V(1,2.2,1))*11)*sm(.46,.1,p[...,2]))*.11-t
def skirt():
    B=Blob().add(lambda p:np.maximum(skirtwall(p),np.abs(p[...,2]-.24)-.23)*.8-.005,tone('#ee8a74','#ffb29f','#bb5f52')).add(lambda p:np.maximum(skirtwall(p,.019),np.abs(p[...,2]-.045)-.032)*.8-.006,tone('#fff1da','#ffffff','#e2c9a8'),.002)
    return B.add(lambda p:(np.maximum(np.abs(np.hypot(p[...,0]/.17,p[...,1]/.075)-1)*.10-.016,np.abs(p[...,2]-.475)-.024))*.8-.006,tone('#c96555'),.002)
def smax(a,b,k): return -smin(-a,-b,k)
# 노: 끝이 넓적하고 손잡이가 T 모양(숟가락처럼 보이지 않게). 밀짚모자: 넓은 챙과 띠
def oar():
    w=tone('#c08a5c','#dcae80','#96653f'); blade=lambda p:slab(lambda q:np.maximum(np.abs(q[...,1])-(.030+.022*sm(.29,.36,q[...,0])),np.abs(q[...,0]-.385)-.095),.0,.0)(p)
    def f(p): a=np.abs(p[...,1])-(.012+.032*sm(.275,.335,p[...,0])); b=np.abs(p[...,0]-.385)-.095; c=np.abs(p[...,2])-.0075; q=np.stack([a+.014,b+.014],-1); d2=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-.014; return smax(d2,c,.006)
    return Blob().add(cap((-.005,0,0),(.33,0,0),.0115,.0125),w).add(cap((.33,0,0),(.440,0,0),.0125,.006),w,.004).add(f,tone('#f0d3a4','#fbe9c8','#c9a574'),.006).add(box((.436,0,0),(.0165,.0475,.0118),.006),tone('#ee7c68','#ffa896','#b9523f'),.0008).add(box((.392,0,0),(.0075,.0470,.0112),.005),tone('#ee7c68','#ffa896','#b9523f'),.0008).add(cap((-.008,-.030,0),(-.008,.030,0),.0130),w,.006)
def hat():
    straw=lambda p,n,ao:mix(tone('#efcb79','#fbe7ae','#c99c4c')(p,n,ao),lin('#c4914a'),.30*sm(.35,.95,np.sin(np.where(rad(p)<.165,p[...,2]*150,rad(p)*150)))*sm(.0,.02,rad(p)-.05))
    B=Blob().add(lambda p:smin(smax(ell((0,0,.045),(.158,.158,.150))(p),p[...,2]-.158,.05),ell((0,0,.012+0),(.292,.292,.024))(p)-.004*np.cos(ang(p)*3+.6)*sm(.15,.29,rad(p)),.028),straw)
    B.add(lambda p:np.maximum(np.abs(rad(p)-(.160-.10*np.maximum(p[...,2]-.05,0)))-.010,np.abs(p[...,2]-.062)-.026)*.8-.004,tone('#e8705c','#ff9c88','#b54a3c'),.002)
    for a,r in ((.75,.5),(-.55,-.4)): B.add(ell((np.sin(.55)*.176+np.cos(.55)*a*.05,-np.cos(.55)*.176+np.sin(.55)*a*.05,.066+.004*r),(.036,.014,.024),rotz(.55)@roty(-r*.5)),tone('#e8705c','#ff9c88','#b54a3c'),.004)
    return B.add(ell((np.sin(.55)*.180,-np.cos(.55)*.180,.064),(.014,.012,.015),rotz(.55)),tone('#c95446'),.003)
def crab():
    c=tone('#ef7d62','#ffa88d','#b9523f'); B=Blob().add(ell((0,0,.050),(.066,.046,.034)),stripes(tone('#fbdcc0'),c,lambda p:p[...,2]-.034,.004))
    for s in (-1,1):
        B.add(cap((s*.022,-.020,.075),(s*.026,-.026,.108),.006),c,.004).add(ell((s*.026,-.027,.115),.0125),'#ffffff',.001).add(ell((s*.026,-.0375,.116),.0065),'#33241f',.0005); B.add(cap((s*.055,-.02,.052),(s*.092,-.045,.066),.010),c,.006)
        B.add(cut(ell((s*.105,-.060,.076),(.030,.022,.024),rotz(s*.5)),box((s*.118,-.082,.084),(.020,.02,.0045),.003,rotz(s*.5)),.004),c,.004)
        for y in (-.012,.012,.034): B.add(tube([(s*.05,y,.045),(s*.085,y*1.5,.050),(s*.098,y*1.7,.008)],[.0085,.0075,.005],.004),c,.004)
    return B.add(tube([(-.012,-.0455,.048),(0,-.047,.043),(.012,-.0455,.048)],.0022),'#7a2f28',.0005)
def star(): return Blob().add(join([cap((0,0,.012),(np.cos(a)*.062,np.sin(a)*.062,.008),.019,.009) for a in np.arange(5)*2*pi/5+pi/2],.02),tone('#f2a65a','#ffcb8f','#c97a3a'))
def bone():
    B=Blob().add(cap((-.055,0,.010),(.040,0,.010),.0055),CREAM).add(ell((.062,0,.012),(.024,.017,.012)),CREAM,.008).add(ell((.068,-.012,.018),.004),'#5a463c',.0005)
    for i,x in enumerate((-.032,-.012,.008,.028)): B.add(cap((x,-.020-.002*i,.010),(x+.006,.020+.002*i,.010),.0042),CREAM,.004)
    for s in (-1,1): B.add(ell((-.068,s*.010,.010),(.016,.007,.005),rotz(-s*.6)),CREAM,.004)
    return B
def perch(L=1.78):      # 갈매기들이 앉는 긴 통나무
    w=tone('#a87353','#c79673','#7a4f3a'); f=lambda p:cap((-L,0,.13),(L,0,.13),.115)(p)+.006*np.sin(ang(np.stack([p[...,1],p[...,2]-.13],-1))*7+p[...,0]*2)
    B=Blob().add(lambda p:np.maximum(f(p),np.abs(p[...,0])-L),stripes(w,tone('#ecca9a','#f7dfb8'),lambda p:np.abs(p[...,0])-L+.012,.004)); [B.add(cap((x,-.02,.17),(x+.05,.05*s,.31),.036,.028),w,.03) for x,s in ((-1.32,1),(1.12,-1))]
    for x in (-1.1,.0,1.15): B.add(ell((x,0,.0),(.12,.20,.10)),tone('#ab9ab2','#c5b7c9','#8a7b96'),.006)
    return B
def castle():
    s=tone('#f0d3a2','#fbe6c2','#cda878'); B=Blob().add(ell((0,0,.0),(.17,.15,.05)),s)
    for x,y,r,h in ((0,0,.062,.15),(-.095,-.02,.04,.10),(.095,-.02,.04,.10),(0,-.09,.036,.075)): B.add(cyl((x,y,h/2),r,h/2+.01,.012),s,.012); [B.add(box((x+np.cos(a)*r*.75,y+np.sin(a)*r*.75,h+.008),(.011,.011,.014),.004),s,.004) for a in np.arange(5)*2*pi/5]
    return B.add(cap((0,0,.16),(0,0,.235),.003),'#8a5a3c').add(box((.022,0,.222),(.022,.002,.013),.002),'#ef6f68')
# ── 자유 맷돌에서 나오는 것들 ──
def whale():
    c=tone('#6fa3cf','#97c3e4','#4a7ba6'); f=lambda p:smin(ell((0,0,.20),(.36,.23,.20))(p),cap((.25,0,.20),(.52,0,.34),.12,.045)(p),.10); B=Blob().add(f,stripes(c,tone('#f6efe2'),lambda p:.125+.10*p[...,0]-p[...,2],.006)); [B.add(ell((.585,s*.075,.375),(.045,.085,.020),rotz(-s*.5)@rotx(s*.25)),c,.02) for s in (-1,1)]
    for s in (-1,1): B.add(ell((-.10,s*.235,.12),(.075,.05,.018),rotz(s*.6)@rotx(-s*.5)),c,.015).add(ell((-.255,s*.150,.225),(.017,.013,.021),rotz(-s*.7)),'#2d2430',.001).add(ell((-.262,s*.158,.234),.0055),'#ffffff',.0005).add(ell((-.215,s*.190,.180),(.022,.008,.014),rotz(-s*.7)),'#f2a5a0',.002)
    return B
def bfly_body(): return Blob().add(cap((0,-.03,.05),(0,.035,.045),.0095,.006),'#6b4a3a').add(ell((0,-.042,.053),.0125),'#6b4a3a',.004).add(tube([(.004,-.050,.060),(.016,-.068,.078)],.0018),'#6b4a3a').add(tube([(-.004,-.050,.060),(-.016,-.068,.078)],.0018),'#6b4a3a')
def bfly_wing(): return Blob().add((lambda p:smin(ell((.045,-.018,0),(.045,.032,.004),rotz(.45))(p),ell((.036,.026,0),(.034,.024,.004),rotz(-.5))(p),.004)),stripes(tone('#f6b84a','#ffd98c'),tone('#ee7f73'),lambda p:.016-np.hypot(p[...,0]-.055,p[...,1]+.022),.003))
def banana(): return Blob().add(tube([(-.095,0,.070),(-.06,0,.036),(0,0,.022),(.06,0,.036),(.09,0,.066)],[.012,.024,.028,.023,.011],.01),stripes(tone('#f6d653','#ffeb93','#cfa433'),'#7a5a30',lambda p:np.abs(p[...,0]+.003)-.093,.003)).add(cap((.09,0,.066),(.098,0,.088),.007),'#8a6a35',.004)
def grapes():
    B=Blob(); R=np.random.RandomState(2); k=0
    for i,(z,n,r) in enumerate(((.030,1,0),(.058,3,.024),(.088,5,.038),(.118,6,.045),(.142,4,.030))):
        for j in range(n): a=j/n*2*pi+i*.7; B.add(ell((np.cos(a)*r,np.sin(a)*r,z),.0235),tone('#8a63b8','#b394da','#5f3f8a'),.002)
    return B.add(cap((0,0,.15),(.006,0,.195),.005),'#7a5236').add(ell((.034,0,.176),(.032,.022,.005),roty(-.3)),tone('#7fae5c'))
def tomato(): return Blob().add(lambda p:ell((0,0,.055),(.068,.068,.055))(p)+.004*np.cos(ang(p)*5),tone('#e8584a','#ff8f7a','#aa3a38')).add(lambda p:np.maximum(rad(p)-.040*(.55+.45*np.cos(ang(p)*5)),np.abs(p[...,2]-.108)-.004)*.6-.003,tone('#6da04e')).add(cap((0,0,.108),(.004,0,.130),.0045),'#5d8a42')
def cucum(): return Blob().add(lambda p:cap((-.10,0,.030),(.10,0,.030),.028,.026)(p)+.0025*np.cos(p[...,0]*150)*np.cos(ang(np.stack([p[...,1],p[...,2]-.03],-1))*6),stripes(tone('#6fae55','#9ccf7a','#467a3a'),tone('#cfe39a'),lambda p:p[...,0]-.098,.01))
def tofu(): return Blob().add(box((0,0,.045),(.075,.055,.045),.012),tone('#fff7e8','#ffffff','#ddd0c0'))
def milk(): return Blob().add(box((0,0,.065),(.040,.040,.065),.006),stripes(tone('#fdfdf8'),tone('#6fb3d9'),lambda p:.022-np.abs(p[...,2]-.060),.002)).add(lambda p:np.maximum(np.abs(p[...,1])-.040+(p[...,2]-.128)*.95,np.maximum(np.abs(p[...,0])-.040,np.abs(p[...,2]-.146)-.022))*.8,tone('#fdfdf8')).add(box((0,0,.172),(.040,.004,.010),.003),'#6fb3d9')
def sweetp(): return Blob().add(lambda p:cap((-.06,0,.036),(.05,0,.036),.030,.033)(p)-.004*np.sin(p[...,0]*60)*np.cos(ang(np.stack([p[...,1],p[...,2]-.036],-1))*2),tone('#a8566b','#c97f90','#7a3a4d'))
def pizza(): return Blob().add(slab(lambda p:np.maximum(np.maximum(np.abs(p[...,0])-(.09-p[...,1])*.42,p[...,1]-.088),-.11-p[...,1]),.010,.006),tone('#f6cf6a','#ffe59c')).add(cap((-.082,-.0+.0,.016),(.082,.0,.016),.0) if 0 else tube([(-.080,.078,.018) if 0 else (-.078,-.098,.018),(0,-.112,.020),(.078,-.098,.018)],.017,.004),tone('#d89a55','#edbd82'),.004).add(ell((-.018,-.05,.021),(.020,.020,.006)),'#dd5b4a',.001).add(ell((.026,-.030,.021),(.017,.017,.006)),'#dd5b4a',.001).add(ell((-.002,.022,.021),(.014,.014,.006)),'#dd5b4a',.001).add(ell((.030,-.072,.021),(.009,.009,.005)),'#6da04e',.001)
def radish(): return Blob().add(lambda p:smin(ell((0,0,.075),(.046,.046,.060))(p),cap((0,0,.05),(0,0,.0),.026,.006)(p),.02),stripes(tone('#fffaf0','#ffffff','#dccfbf'),tone('#a8c46a'),lambda p:p[...,2]-.108,.012)).add(join([cap((0,0,.125),(np.cos(a)*.045,np.sin(a)*.045,.200),.008,.016) for a in (0,1.3,2.6,3.9,5.2)],.006),tone('#7fae5c','#a5cf7e'),.004)
def shoes():
    B=Blob(); c=tone('#7a4a3c','#a3705c','#54312a')
    for x in (-.045,.045): B.add(cut(lambda p,x=x:smin(ell((x,-.022,.026),(.034,.060,.026))(p),ell((x,.032,.036),(.030,.034,.036))(p),.02),ell((x,.026,.070),(.021,.034,.030)),.006),c,.0).add(box((x,.050,.008),(.022,.016,.010),.004),'#3a2320',.002)
    return B
def bus():
    B=Blob().add(box((0,0,.095),(.150,.066,.072),.026),stripes(tone('#f6c24a','#ffdf8c','#c7913a'),tone('#fff3d6'),lambda p:.012-np.abs(p[...,2]-.062),.002))
    for s in (-1,1):
        for x in (-.090,-.020,.050): B.add(box((x,s*.064,.118),(.027,.006,.022),.005),tone('#8fd0dc','#c6ecf0'),.001)
        for x in (-.085,.085): B.add(cyl((x,s*.056,.030),.030,.014,.006,X90),'#4a4350',.0).add(cyl((x,s*.062,.030),.013,.014,.005,X90),'#e9e2d6',.0)
    return B.add(box((.146,0,.118),(.008,.050,.026),.005),tone('#8fd0dc','#c6ecf0'),.001).add(ell((.150,-.040,.062),.0095),'#fff6c8',.001).add(ell((.150,.040,.062),.0095),'#fff6c8',.001)
def train():
    r=tone('#e2685a','#ff9a8a','#a9463f'); g=tone('#4f8f8a','#86c2b8','#35655f'); B=Blob().add(cap((-.02,0,.085),(.115,0,.085),.046),r).add(box((-.080,0,.105),(.050,.052,.070),.010),g,.002).add(box((-.080,0,.180),(.062,.062,.010),.008),'#f2c05a',.002).add(box((.01,0,.036),(.145,.046,.014),.008),'#5a4a5a',.002).add(cyl((.090,0,.150),.017,.030,.006),'#5a4a5a',.004).add(cyl((.090,0,.180),.024,.008,.005),'#f2c05a',.002).add(ell((.162,0,.090),(.010,.018,.018)),'#fff6c8',.001)
    for s in (-1,1):
        B.add(box((-.080,s*.052,.128),(.026,.005,.022),.005),tone('#8fd0dc','#c6ecf0'),.001)
        for x,q in ((-.095,.030),(-.020,.024),(.045,.024),(.105,.024)): B.add(cyl((x,s*.050,q),q,.010,.005,X90),'#4a4350',.0).add(cyl((x,s*.056,q),q*.4,.010,.004,X90),'#f2c05a',.0)
    return B
def rabbit():
    c=tone('#fbf3ea','#ffffff','#d9c8bd'); B=Blob().add(ell((0,.01,.065),(.058,.062,.062)),c).add(ell((0,-.030,.150),(.052,.048,.046)),c,.02).add(ell((0,.075,.050),.022),c,.006)
    for s in (-1,1): B.add(cap((s*.020,-.020,.185),(s*.030,-.006,.270),.014,.017),stripes(c,'#f3b3b0',lambda p:-.012-p[...,1]-.0*p[...,2],.004),.010).add(ell((s*.030,-.052,.016),(.021,.034,.016)),c,.008).add(ell((s*.021,-.0735,.158),(.0062,.004,.0085)),'#33241f',.0005).add(ell((s*.034,-.066,.140),(.010,.005,.007)),'#f7b6b0',.002)
    return B.add(ell((0,-.078,.146),(.006,.004,.0045)),'#e98a8a',.001)
def frog():
    c=tone('#86bf5f','#b0dd87','#588a40'); B=Blob().add(ell((0,0,.052),(.066,.058,.048)),stripes(c,tone('#f4f0cf'),lambda p:.050-p[...,2]-(p[...,1]+.05)*.6,.004))
    for s in (-1,1): B.add(ell((s*.030,-.018,.098),.021),c,.010).add(ell((s*.031,-.036,.102),(.012,.007,.012)),'#ffffff',.001).add(ell((s*.031,-.0425,.102),(.0062,.004,.0075)),'#33241f',.0005).add(ell((s*.062,.018,.026),(.022,.040,.022),rotz(s*.3)),c,.008).add(ell((s*.050,-.046,.008),(.018,.016,.007)),c,.006)
    return B.add(tube([(-.030,-.0535,.062),(0,-.059,.054),(.030,-.0535,.062)],.0022),'#4c7a35',.0005)
def spider():
    c=tone('#6a5a86','#9384b0','#46395e'); B=Blob().add(ell((0,.020,.060),(.050,.050,.042)),c).add(ell((0,-.036,.054),(.034,.030,.028)),c,.008)
    for s in (-1,1): B.add(ell((s*.013,-.062,.062),(.0095,.006,.0105)),'#ffffff',.001).add(ell((s*.013,-.0675,.062),(.005,.003,.006)),'#33241f',.0005); [B.add(tube([(s*.03,y,.055),(s*.080,y*1.7,.090),(s*.108,y*2.2,.006)],[.0075,.0065,.004],.004),c,.004) for y in (-.030,-.008,.014,.036)]
    return B
def cow():
    c=tone('#fbf4ea','#ffffff','#d8c8bc'); d=tone('#6b4a3e','#94705f','#46302a'); spots=[(-.05,-.055,.13,.034),(.055,-.052,.095,.030),(.01,.055,.14,.036),(-.03,.0,.165,.034)]; f=lambda p:np.minimum.reduce([np.linalg.norm(p-V(*s[:3]),axis=-1)-s[3] for s in spots])
    B=Blob().add(ell((0,0,.105),(.100,.062,.060)),stripes(c,d,lambda p:-f(p),.003)); [B.add(cap((x,y,.075),(x,y,.012),.018),stripes(c,d,lambda p:.022-p[...,2],.002),.012) for x in (-.062,.062) for y in (-.034,.034)]
    B.add(ell((-.112,0,.150),(.044,.044,.042)),c,.02).add(ell((-.148,0,.134),(.022,.032,.022)),tone('#f3b7a8'),.006)
    for s in (-1,1): B.add(ell((-.106,s*.052,.160),(.010,.024,.011),rotx(s*.3)),d,.004).add(cap((-.106,s*.024,.185),(-.112,s*.034,.206),.007,.004),'#f0dcae',.003).add(ell((-.146,s*.020,.160),(.004,.005,.007)),'#33241f',.0005).add(ell((-.169,s*.011,.136),(.003,.004,.005)),'#a86a60',.0005)
    return B.add(tube([(.098,0,.125),(.120,0,.10),(.122,0,.06)],[.006,.005,.010],.003),d,.004)
def kite(): return None
# ── 섬지기의 망토·안경·지팡이(고양이 모델 단위, 숨쉬는 자세에서 잰 몸에 맞춤) ──
def cape():
    g=tone('#86a061','#a9c07f','#5f7a45'); H0,H1=.775,.465
    s_=lambda z:np.clip((H0-z)/(H0-H1),0,1.15)**.75; Rr=lambda t,z:1/np.sqrt((np.cos(t)/(.272+.178*s_(z)))**2+(np.sin(t)/(.205+.150*s_(z)))**2)
    def f(p):
        t=ang(p); z=p[...,2]; s=s_(z); fr=np.abs(wrap(t+pi/2)); r=rad(p)-Rr(t,z)-.017*s*np.cos(7*t+1.2*np.sin(2*t))-.012*np.sin((z+.03*np.cos(2*t))*70)*np.exp(-((z-.725)/.04)**2); hem=H1+.018*np.cos(5*t+.5)+.05*sm(.75,.2,fr); op=(np.clip(.665-z,0,1)*2.3-fr)*.36
        a=np.abs(r)-.010; b=np.maximum(np.maximum(hem-z,z-H0),op)*.85; return (np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-.010)*.8
    B=Blob().add(f,g).add(lambda p:np.hypot(rad(p)-Rr(ang(p),.765)+.004,p[...,2]-.765-.012*np.cos(3*ang(p)))-.026,g,.02); y=-Rr(-pi/2,.665)-.018
    B.add(cyl((0,y,.672),.036,.013,.008,X90),GOLD,.003); [B.add(cap((np.cos(a)*.036,y,.672+np.sin(a)*.036),(np.cos(a)*.056,y,.672+np.sin(a)*.056),.0105,.004),GOLD,.004) for a in np.arange(10)*2*pi/10]; return B
def glasses():
    B=Blob(); G=tone('#d9aa4a','#f2d48a','#a67a2e')
    for s in (-1,1): B.add(tor((s*.098,-.292,.932),.078,.0068,X90@roty(-s*.22)),G,.004).add(tube([(s*.172,-.276,.940),(s*.262,-.170,.955),(s*.300,-.03,.965)],[.0062,.0062,.0062],.004),G,.004)
    return B.add(tube([(-.026,-.306,.940),(0,-.312,.950),(.026,-.306,.940)],.0066,.003),G,.004)
def staff():
    w=tone('#b98d5c','#d3ad7f','#8b643c'); P=[(0,0,0),(.006,0,.22),(-.008,0,.46),(.010,0,.70),(-.006,0,.90),(.035,0,1.02),(.055,0,1.12),(.010,0,1.215),(-.055,0,1.235)]; B=Blob().add(tube(P,[.026,.024,.025,.025,.027,.027,.026,.023,.018],.02),w); return B.add(cap((-.052,0,1.23),(-.058,0,1.19),.006),'#8b643c',.003).add(cyl((-.058,0,1.185),.020,.010,.006),GOLD,.002)
def orb(): return Blob().add(ell((-.058,0,1.115),.062),tone('#ffd27a','#fff0c0','#f2a94a'))
M={'Mill':(mill,(-.46,-.56,-.02),(.46,.46,.27),.011,5200),'MillTop':(milltop,(-.33,-.33,-.02),(.33,.33,.37),.0085,5200),
 'CombA':(combA,(-.17,-.07,-.01),(.17,.15,.04),.0042,1700),'CombB':(combB,(-.18,-.08,-.01),(.18,.08,.04),.0042,1700),'CombC':(combC,(-.21,-.08,-.01),(.19,.08,.04),.0042,1500),
 'Crown0':(lambda:crown(0),(-.21,-.23,-.02),(.21,.0,.26),.0048,3000),'Crown1':(lambda:crown(1),(-.05,-.13,-.02),(.23,.21,.20),.0048,2200),'Crown2':(lambda:crown(2),(-.23,-.13,-.02),(.05,.21,.20),.0048,2200),
 'ShellA':(shellA,(-.13,-.06,-.01),(.09,.06,.10),.0036,1300),'ShellB':(shellB,(-.09,-.07,-.02),(.09,.05,.06),.0036,1300),'ShellC':(shellC,(-.08,-.07,-.01),(.08,.07,.06),.0036,800),'Glass':(glass,(-.075,-.075,-.02),(.075,.075,.20),.0040,2600),'Cork':(cork,(-.05,-.04,-.01),(.05,.04,.22),.0036,800),
 'Plat':(plat,(-1.22,-1.22,-.06),(1.22,1.22,.13),.020,5200),'Pear':(pear,(-.08,-.08,-.01),(.08,.08,.20),.0045,900),'Pants':(pants,(-.32,-.11,-.02),(.32,.11,.53),.008,3000),'Skirt':(skirt,(-.36,-.20,-.02),(.36,.20,.53),.0075,5200),'Oar':(oar,(-.04,-.07,-.03),(.51,.07,.03),.0030,2400),'Hat':(hat,(-.32,-.32,-.04),(.32,.32,.19),.0070,4200),
 'Crab':(crab,(-.15,-.10,-.01),(.15,.08,.14),.0032,4000),'Star':(star,(-.09,-.08,-.02),(.09,.09,.045),.004,500),'Bone':(bone,(-.10,-.04,-.01),(.10,.04,.035),.0026,700),'Perch':(perch,(-1.84,-.24,-.14),(1.84,.24,.38),.016,3600),'Castle':(castle,(-.20,-.18,-.06),(.20,.18,.25),.005,2600),
 'Whale':(whale,(-.40,-.32,-.03),(.68,.32,.46),.012,3000),'BflyBody':(bfly_body,(-.03,-.08,.03),(.03,.05,.09),.0028,400),'BflyWing':(bfly_wing,(-.01,-.07,-.01),(.11,.07,.01),.0022,1400),'Banana':(banana,(-.12,-.04,-.01),(.12,.04,.10),.004,900),'Grapes':(grapes,(-.08,-.08,-.0),(.09,.08,.21),.0042,2000),'Tomato':(tomato,(-.08,-.08,-.01),(.08,.08,.14),.004,1100),'Cucumber':(cucum,(-.14,-.04,-.01),(.14,.04,.07),.004,900),'Tofu':(tofu,(-.09,-.07,-.01),(.09,.07,.10),.004,1200,True),'Milk':(milk,(-.05,-.05,-.01),(.05,.05,.19),.004,700),'SweetPotato':(sweetp,(-.11,-.05,-.01),(.10,.05,.08),.004,700),'Pizza':(pizza,(-.11,-.14,-.01),(.11,.10,.05),.004,1100),'Radish':(radish,(-.07,-.07,-.02),(.07,.07,.23),.004,1200),'Shoes':(shoes,(-.09,-.09,-.01),(.09,.08,.08),.004,1200),'Bus':(bus,(-.17,-.08,-.01),(.17,.08,.18),.0048,2200),'Train':(train,(-.16,-.08,-.01),(.19,.08,.20),.0048,2600),
 'Rabbit':(rabbit,(-.07,-.10,-.01),(.07,.11,.30),.0034,4200),'Frog':(frog,(-.10,-.08,-.01),(.10,.08,.13),.0032,3600),'Spider':(spider,(-.13,-.10,-.01),(.13,.10,.11),.0034,3800),'Cow':(cow,(-.19,-.09,-.01),(.15,.09,.22),.0038,4000),
 'Cape':(cape,(-.52,-.42,.40),(.52,.42,.83),.0125,6500),'Glasses':(glasses,(-.33,-.34,.83),(.33,.02,1.04),.0052,2600),'Staff':(staff,(-.10,-.05,-.04),(.10,.05,1.28),.009,1500),'Orb':(orb,(-.13,-.07,1.04),(.02,.07,1.19),.009,500)}
if __name__=='__main__':
    only=sys.argv[1].split(',') if len(sys.argv)>1 else None; out='/home/claude/ch1/site/data/new.json'; start(); J=json.load(open(out)) if only and os.path.exists(out) else {}
    for k,a in M.items():
        if only and k not in only: continue
        t=time.time(); v,T,n,c,ao=surface(a[0](),*a[1:5],k not in('Cape','Glasses','Staff','Orb','BflyWing'),len(a)>5); Y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]]; J[k]=enc(Y(v),Y(n),np.c_[c,ao],T.ravel()); print(f'{k:10s} 점 {len(v):5d} 면 {len(T):5d} {np.round(v.max(0)-v.min(0),3)} {time.time()-t:.1f}s',flush=True)
    json.dump(J,open(out,'w'),separators=(',',':')); print(os.path.getsize(out)//1024,'KB')
