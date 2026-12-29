# 노을 캠핑장의 텐트와 가구(2026-12-29). 도구 = 냥봉섬 tools/props/blob.py. 앞 = -Y, 위 = Z, m(고양이 키 0.5m). 텐트 안의 한 칸 = 0.42m, 가구는 차지하는 칸의 한가운데가 (0,0). 결과 = co/data/gear.json
# python3 make_camp.py [이름,이름…] 이름을 주면 그것만 다시 빚음. 사용자의 제미나이 그림이 오면 그 그림대로 여기만 고치면 됨
import sys, json, os, time; ARG=sys.argv[1:]; sys.argv=sys.argv[:1]; sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/props'); sys.path.insert(0,'/home/claude/ch1/tools')
from blob import *
from pack import enc, meshes
pi=np.pi; X90=rotx(pi/2); Y90=roty(pi/2)
CREAM=tone('#f7ead0','#fff8e6','#d9c4a2'); WOOD=tone('#c08a58','#dcab78','#8a5e3c'); DWOOD=tone('#8d5f41','#ab7a56','#65422d'); CORAL=tone('#ee7d66','#ffa48c','#bb5445'); MINT=tone('#8fd0b4','#b9ead2','#5f9f88'); SKY=tone('#7fb9dd','#a9d6ef','#5788ab'); YEL=tone('#ffce55','#ffe490','#d69a2c'); LAVN=tone('#b79ddb','#d5c2ef','#866fae'); GRN=tone('#7fae5c','#a5cd7e','#587f42'); IRON=tone('#5c5a6b','#7d7b8e','#403e4c'); GLOW=lambda p,n,ao: np.broadcast_to(lin('#ffe08c')*1.05,p.shape); GOLD=tone('#e9bd55','#f8dc92','#b58734'); BROWN=tone('#a8714c','#c99068','#7c5036'); WHITE=tone('#fffdf6','#ffffff','#dfd3c4')
r2=lambda p:np.hypot(p[...,0],p[...,1])
def legs(w,d,h,r=.014,c=WOOD,lean=.0): return lambda B: [B.add(cap((sx*w,sy*d,h),(sx*(w+lean),sy*(d+lean*.6),r),r),c,.004) for sx in (-1,1) for sy in (-1,1)] and B
# ── 랜턴 ──
def candle(): return Blob().add(lathe([(.0,.012),(.075,.012),(.082,.05),(.080,.12),(.070,.15)],.007),tone('#cfe8ea','#e8f7f6','#9fc4c8')).add(cyl((0,0,.065),.045,.05,.015),CREAM,.002).add(ell((0,0,.145),(.018,.018,.034)),GLOW,.002).add(tor((0,0,.153),.071,.009),DWOOD,.003).add(lambda p:np.maximum(np.hypot(np.hypot(p[...,0],p[...,2]-.155)-.085,p[...,1])-.006,.155-p[...,2]),DWOOD,.002)
def lantern():
    B=Blob().add(cyl((0,0,.025),.082,.025,.014),GRN).add(cyl((0,0,.120),.058,.070,.02),GLOW,.002).add(cyl((0,0,.205),.080,.022,.014),GRN,.002).add(cyl((0,0,.238),.045,.016,.012),GRN,.004).add(tor((0,0,.295),.040,.007,X90),IRON,.003)
    for k in range(4): a=k*pi/2+pi/4; B.add(cap((.068*np.cos(a),.068*np.sin(a),.04),(.068*np.cos(a),.068*np.sin(a),.20),.006),IRON,.002)
    return B
def star(p0,R,r,th):
    def f(p):
        q=p-V(*p0); a=np.arctan2(q[...,0],q[...,2]); m=np.hypot(q[...,0],q[...,2]); s=np.abs((a/(2*pi/5)+.5)%1-.5)*2; e=R*(1-s)**1.15+r*s; return np.hypot(np.maximum(m-e+.02,0),np.maximum(np.abs(q[...,1])-th+.02,0))-.02+np.minimum(np.maximum(m-e+.02,np.abs(q[...,1])-th+.02),0)
    return f
def starl(): return Blob().add(cyl((0,0,.02),.078,.02,.012),WOOD).add(cap((0,0,.03),(0,0,.10),.013),WOOD,.006).add(star((0,0,.215),.135,.072,.045),GLOW,.004)
def mush(): return Blob().add(lathe([(.0,.010),(.05,.010),(.042,.07),(.036,.13)],.018),tone('#fff0cf','#fff8e6','#e8cfa0')).add(cyl((0,0,.10),.036,.06,.015),GLOW,.01).add(lambda p:-smin(-ell((0,0,.135),(.135,.135,.115))(p),p[...,2]-.135,.02),stripes(CORAL,CREAM,lambda p:np.max([.026-np.linalg.norm(p-V(*c),axis=-1) for c in ((0,-.03,.248),(.085,-.06,.205),(-.09,-.05,.20),(.03,.09,.215),(-.05,.06,.23),(.0,-.115,.17),(.115,.03,.18))],0)),.004)
def moonl(): return Blob().add(cyl((0,0,.02),.080,.02,.012),WOOD).add(tube([(.075,0,.02),(.10,0,.16),(.075,0,.30),(.0,0,.345)],.011,.01),WOOD,.006).add(cap((0,0,.345),(0,0,.30),.004),CREAM,.002).add(cut(ell((0,0,.215),(.088,.035,.088)),ell((.045,0,.235),(.070,.06,.070)),.008),GLOW,.002)
def paperl():
    B=Blob().add(ell((0,0,.235),(.105,.105,.090)),lambda p,n,ao:np.broadcast_to(lin('#ffcf9d')*1.03,p.shape)*(1-.10*(np.abs(((p[...,2])/.03)%1-.5)<.10))[...,None]).add(cyl((0,0,.33),.034,.010,.006),DWOOD,.002).add(cyl((0,0,.142),.034,.010,.006),DWOOD,.002)
    for k in range(3): a=k*2*pi/3+.5; B.add(cap((.0,.0,.14),(.085*np.cos(a),.085*np.sin(a),.010),.009),GRN,.004)
    return B
def fishl(): return Blob().add(cyl((0,0,.02),.078,.02,.012),WOOD).add(cap((0,0,.03),(0,0,.13),.010),WOOD,.004).add(ell((-.01,0,.215),(.105,.060,.078)),stripes(tone('#4fb8b8','#86dcd6','#33888c'),GLOW,lambda p:.055-np.hypot(p[...,0]+.01,p[...,2]-.205))).add(join([ell((.125,0,.245),(.035,.016,.042)),ell((.125,0,.185),(.035,.016,.042))],.015),tone('#4fb8b8','#86dcd6','#33888c'),.02).add(ell((-.075,-.052,.232),(.012,.008,.012)),tone('#2d2430'),.001).add(ell((-.075,.052,.232),(.012,.008,.012)),tone('#2d2430'),.001).add(ell((.0,0,.295),(.040,.012,.022)),tone('#4fb8b8','#86dcd6','#33888c'),.012)
def bulbs():
    B=Blob(); [B.add(cyl((s*.55,0,.02),.060,.02,.012),WOOD,.004).add(cap((s*.55,0,.02),(s*.55,0,.52),.016),WOOD,.006).add(ell((s*.55,0,.535),(.024,.024,.024)),CORAL,.004) for s in (-1,1)]; Z=lambda x:.50-.15*(1-(x/.55)**2)
    B.add(tube([(x,0,Z(x)) for x in np.linspace(-.55,.55,13)],.006),DWOOD,.002); [B.add(ell((x,0,Z(x)-.045),(.032,.032,.040)),(lambda c:lambda p,n,ao:np.broadcast_to(lin(c)*1.03,p.shape))(c),.002).add(cyl((x,0,Z(x)-.010),.015,.012,.005),DWOOD,.002) for x,c in zip(np.linspace(-.42,.42,6),('#ffe08c','#ffb99a','#b7e8c4','#ffe08c','#a9d6ff','#ffc2dc'))]; return B
# ── 카페트와 방석 ──
def rug(w,d,col,h=.012): return Blob().add(box((0,0,h),(w,d,h),.011),col)
def rug1():
    B=rug(.37,.37,stripes(CORAL,CREAM,lambda p:np.abs((p[...,1]/.148)%1-.5)*.148-.037)); [B.add(cap((x,s*.37,.008),(x,s*.402,.006),.008),CREAM,.002) for s in (-1,1) for x in np.linspace(-.33,.33,10)]; return B
def rug2(): return Blob().add(cyl((0,0,.013),.395,.013,.012),stripes(stripes(SKY,CREAM,lambda p:.040-np.abs(r2(p)-.29)),tone('#5e97c0','#7fb9dd','#40708f'),lambda p:.12-r2(p)))
def rug3():
    f=lambda p:np.maximum(smin(np.hypot(p[...,0]/1.28+.10,p[...,1])-.36,box((.48,0,0),(.10,.30,1),.09)(p)*1.0,.10),np.abs(p[...,2]-.013)-.012)
    return Blob().add(f,stripes(stripes(tone('#ff9d52','#ffbb80','#cf7430'),CREAM,lambda p:.030-np.abs(p[...,0]+.18)),tone('#3a2c36'),lambda p:.028-np.hypot(p[...,0]+.36,p[...,1]-.09)))
def rug4(): return Blob().add(lambda p:np.maximum(join([lambda p,c=c:np.hypot(p[...,0]-c[0],p[...,1]-c[1])-c[2] for c in ((0,0,.34),(-.33,-.04,.26),(.33,-.05,.27),(-.14,.15,.24),(.18,.14,.24),(.0,-.14,.24))],.04)(p),np.abs(p[...,2]-.018)-.016),stripes(tone('#f6fbff','#ffffff','#cddaea'),tone('#d7e6f6','#e9f3fb','#b3c8dd'),lambda p:.012-np.abs(np.hypot(p[...,0]+.06,p[...,1]+.02)-.20)*(1+9*(p[...,1]<-.05)))) 
def rug5():
    C=[tone(c) for c in ('#f29a8c','#ffd98a','#a8d8b8','#a9cbe8','#fbe9cf','#d3b8e6','#ffc2a0','#b9dc98','#f5b8cf')]
    def col(p,n,ao):
        i=np.clip(((p[...,0]+.37)/.2467).astype(int),0,2); j=np.clip(((p[...,1]+.37)/.2467).astype(int),0,2); k=(i+j*3+j)%9; out=np.zeros(p.shape); [out.__setitem__(k==q,C[q](p,n,ao)[k==q]) for q in range(9)]; g=np.minimum(np.abs(((p[...,0]+.37)/.2467+.5)%1-.5),np.abs(((p[...,1]+.37)/.2467+.5)%1-.5)); return mix(out,out*.80,sm(.045,.02,g))
    return rug(.37,.37,col,.013)
def cush1():
    paw=lambda p:np.max([.040-np.hypot(p[...,0],(p[...,1]+.022)*1.1)]+[.017-np.hypot(p[...,0]-x,p[...,1]-y) for x,y in ((-.050,.022),(-.018,.048),(.018,.048),(.050,.022))],0)
    return Blob().add(cyl((0,0,.045),.178,.045,.040),stripes(YEL,tone('#f0a94a','#ffc26a','#c47e28'),paw)).add(tor((0,0,.045),.176,.010),tone('#e8a83c'),.004)
def cush2(): return Blob().add(lambda p:(np.abs(p[...,0]/.165)**4+np.abs(p[...,1]/.165)**4+np.abs((p[...,2]-.052)/.055)**2.4)**.27*.06-.06,LAVN).add(ell((0,0,.105),(.020,.020,.010)),CREAM,.006)
def cush3(): return Blob().add(ell((-.02,0,.060),(.125,.092,.056)),MINT).add(join([ell((.135,.034,.055),(.040,.036,.030)),ell((.135,-.034,.055),(.040,.036,.030))],.02),MINT,.03).add(ell((-.092,-.050,.088),(.012,.012,.010)),tone('#2d2430'),.001).add(ell((-.092,.050,.088),(.012,.012,.010)),tone('#2d2430'),.001)
# ── 의자와 탁자 ──
def stump(): return Blob().add(lambda p:cyl((0,0,.085),.120,.085,.02)(p)+.006*np.sin(np.arctan2(p[...,1],p[...,0])*9),lambda p,n,ao:np.where((n[...,2]>.6)[...,None],mix(lin('#edc797')[None]*np.ones(p.shape),lin('#c99663')[None]*np.ones(p.shape),(np.abs((r2(p)/.034)%1-.5)<.16)*1.),BROWN(p,n,ao))).add(cyl((0,0,.182),.108,.020,.018),GRN,.004)
def camp():
    B=Blob(); [B.add(cap((s*.115,-.10,.012),(s*.115,.085,.30),.012),WOOD,.002).add(cap((s*.115,.11,.012),(s*.115,-.09,.21),.012),WOOD,.004) for s in (-1,1)]
    return B.add(tube([(0,-.10,.200),(0,-.02,.155),(0,.06,.180),(0,.10,.30),(0,.135,.400)],.0),CORAL,.0) if False else B.add(lambda p:(lambda q:np.maximum(tube([(0,-.115,.205),(0,-.03,.160),(0,.05,.180),(0,.095,.28),(0,.140,.400)],.014,.03)(np.stack([np.zeros_like(q[...,0]),q[...,1],q[...,2]],-1)),np.abs(q[...,0])-.112))(p),CORAL,.004).add(cap((-.115,.140,.405),(.115,.140,.405),.013),WOOD,.004)
def rock():
    B=Blob(); [B.add(tube([(s*.115,-.17,.055),(s*.115,-.06,.015),(s*.115,.07,.015),(s*.115,.18,.065)],.013,.01),DWOOD,.004).add(cap((s*.115,-.09,.02),(s*.115,-.09,.27),.012),WOOD,.006).add(cap((s*.115,.09,.02),(s*.115,.135,.46),.012),WOOD,.006).add(cap((s*.115,-.105,.27),(s*.115,.10,.285),.014),WOOD,.008) for s in (-1,1)]
    B.add(box((0,-.005,.155),(.115,.105,.014),.012),WOOD,.004); [B.add(cap((x,.092,.16),(x,.128,.44),.010),WOOD,.004) for x in (-.06,0,.06)]
    return B.add(cap((-.12,.135,.455),(.12,.135,.455),.018),WOOD,.006).add(box((.0,.112,.36),(.092,.022,.105),.018,rotx(-.12)),CREAM,.006).add(box((0,-.01,.182),(.100,.092,.016),.014),MINT,.004)
def sofa():
    C=tone('#6f93b8','#93b4d3','#4c6a8a'); B=Blob().add(box((0,.0,.10),(.375,.155,.085),.045),C).add(box((0,.115,.235),(.360,.060,.145),.055),C,.03); [B.add(box((s*.345,-.01,.185),(.050,.150,.095),.045),C,.02).add(cap((s*.30,-.11,.03),(s*.30,-.11,.01),.018),WOOD,.004) for s in (-1,1)]
    return B.add(box((-.15,-.02,.200),(.140,.125,.035),.032),tone('#86a8ca','#a8c5df','#5d7d9e'),.006).add(box((.15,-.02,.200),(.140,.125,.035),.032),tone('#86a8ca','#a8c5df','#5d7d9e'),.006).add(ell((-.24,.03,.285),(.065,.035,.065)),YEL,.004).add(ell((.24,.03,.285),(.065,.035,.065)),CORAL,.004)
def logt(): return Blob().add(lambda p:cyl((0,0,.175),.185,.028,.012)(p)+.006*np.sin(np.arctan2(p[...,1],p[...,0])*7),lambda p,n,ao:np.where((n[...,2]>.6)[...,None],mix(lin('#edc797')[None]*np.ones(p.shape),lin('#c99663')[None]*np.ones(p.shape),(np.abs((r2(p)/.045)%1-.5)<.14)*1.),BROWN(p,n,ao))).add(cap((.10,-.06,.15),(.13,-.09,.015),.018),DWOOD,.008).add(cap((-.10,-.06,.15),(-.13,-.09,.015),.018),DWOOD,.008).add(cap((0,.11,.15),(0,.145,.015),.018),DWOOD,.008)
def foldt():
    B=Blob().add(box((0,0,.235),(.385,.165,.016),.012),groove(WOOD,'#8a5e3c',lambda p:np.abs((p[...,1]/.11)%1-.5)*.11-.0)); [B.add(cap((s*.29,-.13,.012),(s*.29,.12,.225),.012),DWOOD,.004).add(cap((s*.27,.13,.012),(s*.27,-.12,.225),.012),DWOOD,.004) for s in (-1,1)]; return B.add(cap((-.29,0,.12),(.29,0,.12),.009),DWOOD,.004)
def tea():
    B=Blob().add(lambda p:np.maximum(r2(p)-(.165+.018*sm(.22,.05,p[...,2])*(1+np.sin(np.arctan2(p[...,1],p[...,0])*10)*.45)),np.abs(p[...,2]-.115)-.108)*.8-.006,WHITE).add(cyl((0,0,.230),.172,.010,.008),WHITE,.004)
    return B.add(ell((.02,.045,.290),(.052,.052,.044)),SKY,.004).add(cap((.065,.045,.285),(.108,.045,.318),.012),SKY,.008).add(ell((.02,.045,.337),(.014,.014,.012)),YEL,.004).add(tor((-.040,.045,.290),.024,.007,X90),SKY,.006).add(lathe([(.0,.246),(.022,.246),(.028,.275)],.005,(-.07,-.06,0)),CORAL,.002).add(lathe([(.0,.246),(.022,.246),(.028,.275)],.005,(.075,-.075,0)),MINT,.002)
def picnic(): W=groove(WOOD,'#9c6b43',lambda p:np.minimum(np.abs((p[...,2]/.034)%1-.5)*.034,np.abs(((np.arctan2(p[...,1]*1.3,p[...,0])*.17)/.045)%1-.5)*.045)); return Blob().add(box((0,0,.095),(.170,.125,.092),.045),W).add(box((0,0,.200),(.182,.136,.018),.015),tone('#d9a26c','#efc08e','#a87647'),.004).add(box((0,-.02,.222),(.105,.100,.008),.006),stripes(CORAL,WHITE,lambda p:(np.sin(p[...,0]/.018)*np.sin(p[...,1]/.018))*.01),.002).add(lambda p:np.maximum(np.hypot(np.hypot(p[...,0],p[...,2]-.20)-.135,p[...,1]-.05)-.012,.2-p[...,2]),DWOOD,.004)
# ── 침낭과 침대 ──
def bag(c1,c2,pil): return Blob().add(lambda p:box((0,-.03,.045),(.165+.0,.345,.042),.040)(p*V(1+.22*sm(-.05,-.38,p[...,1:2])[...,0:1]*V(1,0,0)+0,1,1) if False else p),c1).add(box((0,.20,.082),(.150,.135,.018),.016),c2,.006).add(box((0,.285,.105),(.120,.068,.038),.034),pil,.004)
def bag1(): return bag(tone('#7fae6a','#a3cb8a','#577d49'),CREAM,tone('#a9cf90','#c8e6b2','#7fa268'))
def bag2(): return bag(stripes(CORAL,CREAM,lambda p:np.abs((p[...,1]/.12)%1-.5)*.12-.03),CREAM,YEL)
def bag3():
    O=groove(tone('#ff9440','#ffb573','#cc6a24'),'#d8722a',lambda p:np.abs((p[...,1]/.13)%1-.5)*.13+.2*(np.abs(p[...,0])<.05)); B=Blob().add(lambda p:(lambda y:np.hypot(p[...,0]*1.0,(p[...,2]-.060)*1.7)-(.070+.105*sm(-.42,.10,y))+.0)(p[...,1])*.62+.02*np.maximum(np.abs(p[...,1]+.03)-.36,0)*40*.5,O).add(ell((0,.18,.108),(.120,.135,.022)),CREAM,.006)
    [B.add(cap((0,.33,.075),(s*.085,.405,.105),.030,.018),GRN,.01) for s in (-1,0,1)]; return B
def hammock():
    B=Blob(); [B.add(box((s*.33,0,.018),(.030,.150,.018),.014),WOOD,.004).add(cap((s*.33,0,.02),(s*.375,0,.36),.018),WOOD,.008) for s in (-1,1)]; B.add(box((0,0,.018),(.33,.026,.016),.012),WOOD,.004)
    Z=lambda x:.150+.16*(x/.34)**2; return B.add(lambda p:np.maximum(np.abs(p[...,2]-Z(p[...,0])-.55*p[...,1]**2/.15*.35)-.012,np.maximum(np.abs(p[...,0])-.30,np.abs(p[...,1])-.150+.10*(p[...,0]/.34)**4))*.8,stripes(SKY,CREAM,lambda p:np.abs((p[...,1]/.10)%1-.5)*.10-.026),.002).add(tube([(-.37,0,.345),(-.29,0,.262)],.008),CREAM,.004).add(tube([(.37,0,.345),(.29,0,.262)],.008),CREAM,.004).add(ell((.17,0,.232),(.050,.082,.030)),YEL,.004)
def bed(frame,cover,pil,h=.13):
    B=Blob().add(box((0,-.01,h*.62),(.375,.385,h*.42),.03),frame); [B.add(cap((sx*.34,sy*.35,.05),(sx*.34,sy*.35,.02),.026),frame,.006) for sx in (-1,1) for sy in (-1,1)]
    return B.add(box((0,-.01,h+.040),(.355,.365,.050),.040),CREAM,.004).add(box((0,-.10,h+.062),(.372,.285,.048),.040),cover,.004).add(box((0,.150,h+.108),(.366,.040,.016),.014),CREAM,.004).add(box((-.16,.275,h+.108),(.140,.078,.040),.036),pil,.004).add(box((.16,.275,h+.108),(.140,.078,.040),.036),pil,.004)
def bed1(): return bed(WOOD,MINT,CREAM).add(box((0,.385,.20),(.385,.026,.19),.03),WOOD,.006)
def donut(): return Blob().add(lambda p:tor((0,0,.095),.275,.095)(p)+.006*np.sin(np.arctan2(p[...,1],p[...,0])*14),LAVN).add(cyl((0,0,.060),.255,.045,.035),tone('#f3e8fb','#ffffff','#cbb8dd'),.02)
def cloudb():
    W=tone('#f4faff','#ffffff','#c5d6ea'); C=((0,0,.09,.30),(-.25,-.10,.08,.17),(.25,-.10,.08,.17),(-.24,.14,.09,.18),(.24,.14,.09,.18),(0,-.25,.08,.17),(-.13,-.24,.07,.15),(.14,-.24,.07,.15)); B=Blob().add(join([ell((x,y,z),(r,r,.105)) for x,y,z,r in C],.05),W); [B.add(ell((x,.33,z),(r,.085,r)),W,.04) for x,z,r in ((-.24,.20,.13),(0,.26,.17),(.24,.20,.13))]
    return B.add(box((0,-.08,.185),(.26,.215,.026),.024),tone('#bcd9f2','#d8eafa','#8fb3d3'),.01).add(star((0,.0,0),.105,.058,.032) if False else (lambda s:lambda p:s(np.stack([p[...,0],p[...,2]-.225,p[...,1]-.185+0*p[...,0]],-1)))(star((0,0,0),.110,.062,.034)),YEL,.004)
def canopy():
    B=bed(tone('#d9b083','#f0cda3','#a87f58'),tone('#f2a6b8','#ffc9d5','#c27689'),WHITE); B.add(join([box((0,.385,.27),(.385,.026,.25),.03),cap((-.26,.385,.52),(-.31,.385,.62),.075,.02),cap((.26,.385,.52),(.31,.385,.62),.075,.02)],.02),tone('#d9b083','#f0cda3','#a87f58'),.006)
    [B.add(cap((sx*.375,sy,.05),(sx*.375,sy,.80),.016),tone('#d9b083','#f0cda3','#a87f58'),.004) for sx in (-1,1) for sy in (-.365,.385)]; B.add(box((0,.01,.81),(.40,.40,.020),.016),WHITE,.004)
    [B.add(lambda p,sx=sx,y=y:np.maximum(np.hypot(p[...,0]-sx*.365-.012*np.sin(p[...,2]*20),(p[...,1]-y)*.55)-.045-.018*np.sin(p[...,2]*3+1),np.abs(p[...,2]-.50)-.29)*.8,tone('#fff6ea','#ffffff','#e4cfc0'),.006) for sx in (-1,1) for y in (-.31,)]; return B
# ── 꾸미기 ──
def pot():
    B=Blob().add(lathe([(.0,.012),(.072,.012),(.092,.085),(.096,.115)],.014),tone('#d9825c','#f0a57f','#a85b3d')).add(tor((0,0,.120),.098,.015),tone('#e08d66','#f5b08c','#b06546'),.004).add(cyl((0,0,.108),.090,.012,.008),tone('#7b5038'),.002)
    for k in range(9): a=k*2.4; r=.055+.055*(k%3)/2; z=.20+.05*((k*5)%4); B.add(cap((0,0,.11),(r*np.cos(a),r*np.sin(a),z),.007),GRN,.004).add(ell((r*1.35*np.cos(a),r*1.35*np.sin(a),z+.02),(.052,.052,.020),rotz(-a)@roty(-.5)),tone('#7fb95c' if k%2 else '#93c86d','#b5e08d','#54803e'),.006)
    return B
def shelf():
    B=Blob().add(cut(box((0,0,.235),(.375,.125,.235),.02),join([box((0,-.06,.125),(.345,.14,.090),.01),box((0,-.06,.345),(.345,.14,.095),.01)],.001),.004),WOOD); C='#ee7d66 #8fd0b4 #ffce55 #7fb9dd #b79ddb #f7ead0 #f2a6b8 #9cc37a'.split(); x=-.32; k=0
    for z0 in (.038,.253):
        x=-.325
        while x<.30: w=.020+.008*((k*7)%3); h=.062+.012*((k*5)%3); (B.add(box((x+w,-.02,z0+h),(w,.078,h),.008),C[(k*3+1)%8],.001) if (k*11)%7 else B.add(ell((x+.035,-.03,z0+.035),(.032,.032,.034)),C[(k*3+2)%8],.001)); x+=2*w+.004 if (k*11)%7 else .075; k+=1
    return B.add(ell((-.22,-.02,.498),(.045,.045,.032)),MINT,.004).add(box((.18,.0,.490),(.085,.062,.016),.008),CORAL,.004).add(box((.19,.0,.520),(.075,.056,.014),.008),SKY,.004)
def bear():
    F=tone('#b57d55','#d29f74','#865a3b'); L=tone('#eccfa2','#fbe6c4','#c2a071'); B=Blob().add(ell((0,.0,.125),(.120,.105,.122)),F).add(ell((0,-.045,.120),(.080,.075,.085)),L,.01).add(ell((0,-.010,.305),(.108,.095,.095)),F,.02).add(ell((0,-.090,.285),(.045,.034,.034)),L,.008).add(ell((0,-.122,.298),(.015,.010,.011)),tone('#3a2a26'),.002)
    [B.add(ell((s*.078,.0,.385),(.036,.022,.036)),F,.01).add(ell((s*.078,-.014,.385),(.020,.014,.020)),L,.003).add(cap((s*.105,-.02,.19),(s*.140,-.085,.115),.036),F,.015).add(cap((s*.070,-.05,.050),(s*.105,-.155,.048),.046),F,.02).add(ell((s*.107,-.193,.050),(.028,.012,.028)),L,.003).add(ell((s*.040,-.098,.325),(.011,.008,.012)),tone('#2d2028'),.001) for s in (-1,1)]
    return B.add(join([ell((-.028,-.092,.222),(.026,.014,.019)),ell((.028,-.092,.222),(.026,.014,.019))],.004),CORAL,.004)
def tower():
    P=tone('#f2dcb6','#fdf0d6','#c9ae84'); S=groove(CREAM,'#cdb48c',lambda p:np.abs((p[...,2]/.022)%1-.5)*.022); return Blob().add(box((0,0,.022),(.185,.185,.022),.018),P).add(cyl((-.06,.06,.22),.042,.20,.01),S,.004).add(cyl((-.02,.02,.42),.150,.020,.016),P,.004).add(tor((-.02,.02,.445),.138,.018),LAVN,.004).add(cyl((.06,.05,.55),.036,.12,.01),S,.004).add(cyl((.04,.03,.68),.125,.020,.016),P,.004).add(tor((.04,.03,.705),.113,.017),MINT,.004).add(cap((-.12,-.08,.40),(-.12,-.08,.30),.004),DWOOD,.002).add(ell((-.12,-.08,.275),(.028,.028,.028)),CORAL,.002)
def guitar():
    R=rotx(-.20); W=tone('#e0a05c','#f6c287','#aa7038'); f=lambda p:np.maximum(join([lambda p:np.hypot(p[...,0],p[...,2]-.155)-.098,lambda p:np.hypot(p[...,0],p[...,2]-.285)-.074],.035)(p),np.abs(p[...,1])-.030)-.006; q=Blob().add(f,stripes(W,tone('#4a3026'),lambda p:.028-np.hypot(p[...,0],p[...,2]-.235))).add(box((0,-.030,.415),(.017,.012,.130),.008),DWOOD,.003).add(box((0,-.022,.570),(.028,.012,.036),.010),DWOOD,.004).add(box((0,-.040,.125),(.034,.008,.010),.005),DWOOD,.002)
    B=Blob().add(cap((-.10,-.08,.015),(-.03,.10,.17),.011),DWOOD).add(cap((.10,-.08,.015),(.03,.10,.17),.011),DWOOD,.004).add(cap((0,.16,.012),(0,.09,.20),.011),DWOOD,.004); return B.put(q,(0,.0,.045),R)
def scope():
    B=Blob(); [B.add(cap((0,0,.27),(.135*np.cos(a),.135*np.sin(a),.012),.011),WOOD,.004) for a in (pi/2,pi/2+2.094,pi/2-2.094)]; a,b=V(.0,.09,.24),V(.0,-.13,.42); L=lambda t:tuple(a+(b-a)*t)
    return B.add(ell((0,0,.285),(.030,.030,.030)),IRON,.006).add(cap(L(.0),L(.45),.030),GOLD,.004).add(cap(L(.45),L(1),.042),tone('#c9784f','#e59c74','#96553a'),.002).add(cap(L(.98),L(1.06),.050),GOLD,.002).add(cap(L(-.10),L(0),.022),IRON,.002)
def stove():
    B=Blob().add(cyl((0,0,.17),.130,.115,.05),IRON); [B.add(cap((.095*np.cos(a),.095*np.sin(a),.07),(.120*np.cos(a),.120*np.sin(a),.012),.014),IRON,.006) for a in (pi/4,3*pi/4,5*pi/4,7*pi/4)]
    return B.add(lambda p:np.maximum(box((0,-.118,.165),(.058,.030,.045),.016)(p),-9+0*p[...,0]),lambda p,n,ao:np.broadcast_to(lin('#ff9a3c')*1.02,p.shape),.002).add(tor((0,-.132,.165),.0,.0) if False else box((0,-.150,.165),(.006,.004,.044),.003),IRON,.001).add(cyl((0,0,.292),.098,.010,.008),IRON,.004).add(cap((.085,.075,.26),(.085,.075,.62),.020),IRON,.006).add(ell((-.02,-.015,.352),(.066,.066,.052)),tone('#d9473f','#f4766a','#9c2f30'),.002).add(cap((-.075,-.015,.350),(-.118,-.015,.385),.012),tone('#d9473f','#f4766a','#9c2f30'),.006).add(lambda p:np.maximum(np.hypot(np.hypot(p[...,0]+.02,p[...,2]-.385)-.050,p[...,1]+.015)-.007,.385-p[...,2]),IRON,.002).add(ell((-.02,-.015,.408),(.013,.013,.011)),IRON,.002)
def bowl():
    O=tone('#ff8a3c','#ffb277','#cc5f1f'); B=Blob().add(box((0,0,.185),(.150,.150,.018),.014),WOOD); legs(.115,.115,.17,.014,WOOD,.012)(B)
    return B.add(ell((0,0,.315),(.135,.135,.118)),stripes(tone('#a9dcec','#d6f2f8','#7cb6cc'),tone('#f0fbfd','#ffffff','#cfe6ec'),lambda p:p[...,2]-.375),.004).add(tor((0,0,.420),.070,.012),tone('#e6f6f9'),.004).add(ell((.02,-.112,.315),(.042,.030,.028)),O,.001).add(join([ell((.070,-.106,.330),(.018,.012,.018)),ell((.070,-.106,.302),(.018,.012,.018))],.006),O,.006).add(ell((-.004,-.140,.322),(.005,.005,.006)),tone('#2d2028'),.0005).add(cap((-.055,-.105,.225),(-.062,-.100,.30),.010),GRN,.002)
# ── 텐트 바깥 ── 문은 -Y
def tarp():
    C=stripes(tone('#efdcb8','#fdf0d4','#c4aa80'),tone('#e3a27d','#f4bf9e','#b57956'),lambda p:np.maximum(.105-np.maximum(np.abs(p[...,0]+.16),np.abs(p[...,1]-.10)),.075-np.maximum(np.abs(p[...,0]-.25),np.abs(p[...,1]+.12)))); T=lambda p:p[...,2]-(.60-.62*sm(-.42,.46,p[...,1])*((p[...,1]+.42)/.88)-.045*np.cos(p[...,0]/.46*pi/2)*(np.sin(np.clip((p[...,1]+.42)/.88,0,1)*pi)))
    B=Blob().add(lambda p:np.maximum(np.abs(T(p))*.75-.011,np.maximum(np.abs(p[...,0])-.45,np.abs(p[...,1]-.02)-.44)),C); [B.add(cap((s*.43,-.40,.0),(s*.43,-.40,.62),.018),WOOD,.004).add(cap((s*.43,-.40,.60),(s*.56,-.66,.02),.006),CREAM,.002).add(cap((s*.56,-.66,.0),(s*.57,-.68,.06),.012),DWOOD,.002).add(cap((s*.43,.46,.0),(s*.44,.50,.05),.013),DWOOD,.002) for s in (-1,1)]
    return B.add(box((0,.0,.008),(.40,.36,.008),.006),tone('#d8b98a','#ead0a6','#ad8d61'),.002)
def bell():
    R0=.96; Z=lambda r:np.where(r<R0,1.62-(1.62-.62)*(r/R0)**.86,0); STR=stripes(tone('#fbefd6','#fffaf0','#d8c29c'),CORAL,lambda p:np.where(p[...,2]>.66,np.abs(((np.arctan2(p[...,0],-p[...,1])/(2*pi/12))%1)-.5)*.26-.065,np.minimum(p[...,2]-.555,9)))
    roof=lambda p:(p[...,2]-Z(r2(p)))*.62; body=lambda p:np.maximum(r2(p)-(R0-.02),p[...,2]-.66); out=lambda p:np.maximum(np.maximum(np.minimum(np.maximum(roof(p),-(p[...,2]-.60)),body(p)),r2(p)-(R0+.035)),-p[...,2]); door=lambda p:np.maximum(join([lambda p:np.hypot(p[...,0],(p[...,2]-.46))-.30,box((0,0,.22),(.30,2,.26),.02)],.02)(p),p[...,1]+.30)
    B=Blob().add(cut(out,door,.02),lambda p,n,ao:np.where(((np.abs(p[...,0])<.33)&(p[...,1]<-.25)&(p[...,2]<.78)&(r2(p)<.90))[...,None],mix(lin('#6b4a4a')[None]*np.ones(p.shape),lin('#a5776a')[None]*np.ones(p.shape),np.clip(p[...,2]/.8,0,1)),STR(p,n,ao))).add(tor((0,0,.625),R0+.03,.030),CREAM,.006)
    [B.add(lambda p,s=s:np.maximum(np.hypot(p[...,0]-s*(.315+.02*np.cos(p[...,2]*9)),(p[...,1]+.905)*1.2)-.055-.020*np.abs(p[...,2]-.36),np.abs(p[...,2]-.37)-.35)*.8,tone('#ffd9b8','#ffeeda','#d6a684'),.006).add(tor((s*.315,-.905,.36),.062,.012),YEL,.004).add(cyl((s*.66,-.70,.37),.095,.03,.01,X90@rotz(0) if False else rotz(-s*.75)@X90),lambda p,n,ao:np.broadcast_to(lin('#ffe39a')*1.03,p.shape),.002).add(tor((s*.665,-.705,.37),.100,.018,rotz(-s*.75)@X90),WOOD,.004) for s in (-1,1)]
    return B.add(cap((0,0,1.55),(0,0,1.92),.020),WOOD,.004).add(lambda p:np.maximum(np.abs(p[...,1]+.010*np.sin(p[...,0]*22))-.010,np.maximum(p[...,0]-.30+np.abs(p[...,2]-1.81)*1.6,.0-p[...,0]))*.8,CORAL,.002).add(ell((0,0,1.93),(.034,.034,.034)),YEL,.004).add(box((0,-1.02,.030),(.40,.17,.030),.018),groove(WOOD,'#8a5e3c',lambda p:np.abs((p[...,1]/.085)%1-.5)*.085),.004)
def fire():      # 돌 고리와 장작(불꽃은 따로)
    ST=[tone('#a99cab','#c9bccb','#7f7288'),tone('#b8a9a6','#d6c8c2','#8b7c80'),tone('#978c9e','#b7abbc','#6f6579')]; B=Blob()
    for k in range(11): a=k*2*pi/11; B.add(ell((.275*np.cos(a),.275*np.sin(a),.045),(.072,.062,.062+.012*(k%3)),rotz(a+.4)),ST[k%3],.004)
    for k,(a,z) in enumerate(((.3,.05),(1.5,.06),(2.6,.055),(.9,.10),(2.1,.105))): B.add(cap((.17*np.cos(a),.17*np.sin(a),z),(-.17*np.cos(a),-.17*np.sin(a),z+.02),.032),DWOOD,.004)
    return B.add(cyl((0,0,.012),.22,.012,.008),tone('#5a4640'),.002)
def seatlog(): return Blob().add(cap((-.40,0,.17),(.40,0,.17),.085),groove(BROWN,'#7a4f36',lambda p:np.abs((np.arctan2(p[...,1],p[...,2]-.17)/.7)%1-.5)*.06)).add(cap((-.27,-.10,.05),(-.27,.10,.05),.045),DWOOD,.01).add(cap((.27,-.10,.05),(.27,.10,.05),.045),DWOOD,.01)
B1=((-.20,-.20,-.01),(.20,.20,.40),.0085,1500)
M={'l1':(candle,(-.11,-.11,-.01),(.11,.11,.26),.0062,1100),'l2':(lantern,(-.11,-.11,-.01),(.11,.11,.36),.0065,1500),'l3':(starl,(-.16,-.10,-.01),(.16,.10,.37),.0070,1200),'l4':(mush,(-.16,-.16,-.01),(.16,.16,.27),.0055,5200),'l5':(moonl,(-.12,-.11,-.01),(.13,.11,.38),.0065,1300),'l6':(paperl,(-.13,-.13,-.01),(.13,.13,.36),.0070,1300),'l7':(fishl,(-.14,-.10,-.01),(.18,.10,.34),.0068,1400),'l8':(bulbs,(-.63,-.08,-.01),(.63,.08,.58),.0095,2400),
 'r1':(rug1,(-.40,-.43,-.01),(.40,.43,.04),.0085,9000),'r2':(rug2,(-.42,-.42,-.01),(.42,.42,.04),.0090,4000),'r3':(rug3,(-.62,-.42,-.01),(.62,.42,.05),.0100,4500),'r4':(rug4,(-.63,-.43,-.01),(.63,.43,.06),.0100,1500),'r5':(rug5,(-.40,-.40,-.01),(.40,.40,.05),.0085,7000),'r6':(cush1,(-.20,-.20,-.01),(.20,.20,.12),.0075,1300),'r7':(cush2,(-.19,-.19,-.02),(.19,.19,.14),.0075,900),'r8':(cush3,(-.17,-.13,-.01),(.20,.13,.14),.0065,900),
 'c1':(stump,(-.15,-.15,-.01),(.15,.15,.22),.0072,1300),'c2':(camp,(-.15,-.15,-.01),(.15,.18,.44),.0075,1700),'c3':(rock,(-.15,-.20,-.01),(.15,.22,.50),.0080,2400),'c4':(sofa,(-.43,-.20,-.01),(.43,.20,.42),.0105,2000),'t1':(logt,(-.21,-.21,-.01),(.21,.21,.23),.0070,4200),'t2':(foldt,(-.41,-.19,-.01),(.41,.19,.27),.0095,1700),'t3':(tea,(-.21,-.21,-.02),(.21,.21,.37),.0075,2200),'t4':(picnic,(-.20,-.16,-.01),(.20,.16,.36),.0075,1900),
 'b1':(bag1,(-.19,-.41,-.01),(.19,.38,.17),.0090,1300),'b2':(bag2,(-.19,-.41,-.01),(.19,.38,.17),.0070,12000),'b3':(bag3,(-.20,-.45,-.01),(.20,.45,.16),.0075,5000),'b4':(hammock,(-.42,-.18,-.01),(.42,.18,.40),.0080,4200),'b5':(bed1,(-.42,-.42,-.01),(.42,.43,.43),.0120,2200),'b6':(donut,(-.39,-.39,-.01),(.39,.39,.21),.0120,1500),'b7':(cloudb,(-.44,-.45,-.03),(.44,.44,.46),.0120,2200),'b8':(canopy,(-.44,-.44,-.01),(.44,.44,.85),.0130,3200),
 'd1':(pot,(-.20,-.20,-.01),(.20,.20,.42),.0078,2200),'d2':(shelf,(-.39,-.14,-.01),(.39,.14,.56),.0098,2800),'d3':(bear,(-.20,-.22,-.01),(.20,.13,.44),.0082,2000),'d4':(tower,(-.20,-.20,-.01),(.20,.20,.75),.0090,2200),'d5':(guitar,(-.13,-.16,-.01),(.13,.26,.68),.0078,1900),'d6':(scope,(-.17,-.20,-.01),(.17,.17,.50),.0078,1500),'d7':(stove,(-.17,-.18,-.01),(.17,.16,.66),.0088,1900),'d8':(bowl,(-.17,-.17,-.01),(.17,.17,.45),.0065,4200),
 'Tarp':(tarp,(-.62,-.74,-.02),(.62,.56,.68),.0125,3000),'Bell':(bell,(-1.05,-1.24,-.02),(1.05,1.05,1.99),.0190,15000),'FireRing':(fire,(-.38,-.38,-.02),(.38,.38,.16),.0095,2400),'SeatLog':(seatlog,(-.50,-.17,-.01),(.50,.17,.27),.0110,1200)}
if __name__=='__main__':
    out='/home/claude/ch1/co/data/gear.json'; J=json.load(open(out)) if os.path.exists(out) else {}; start(); t0=time.time()
    if not ARG or 'tent2' in ARG[0]:      # 원래 텐트: 고구마 캠핑장에서 그대로 꺼냄(민트 텐트)
        P,N,C,I=meshes('/home/claude/dudrhkd9898/cat-party-game/game/maps/potato-camp.glb')['K_cloth']; T=I.reshape(-1,3); c=P[T].mean(1)
        for nm,x,y,f in (('Tent2',3.35,.2,3.717551306747922),('Tent2B',-3.48,3.58,-.3839724354387525)):
            m=np.hypot(c[:,0]-x,-c[:,2]-y)<1.15; t=T[m]; u,inv=np.unique(t,return_inverse=True); a=-np.pi/2-f; ca,sa=np.cos(a),np.sin(a); q=lambda X,Y:(ca*X-sa*Y,sa*X+ca*Y); X,Y_=q(P[u,0]-x,-P[u,2]-y); nx,ny=q(N[u,0],-N[u,2]); z=P[u,1]; z=z-np.percentile(z,1); J[nm]=enc(np.c_[X,z,-Y_],np.c_[nx,N[u,1],-ny],C[u],inv.reshape(-1)); print(nm,'면',len(t),np.round([X.min(),X.max(),Y_.min(),Y_.max(),z.max()],2))
    for k in (ARG[0].split(',') if ARG else M):
        if k not in M: continue
        t=time.time(); a=M[k]; v,T,n,c,ao=surface(a[0](),*a[1:5]); Y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]]; J[k]=enc(Y(v),Y(n),np.c_[c,ao],T.ravel()); print(f'{k:8s} 면 {len(T):5d} {np.round(v.max(0)-v.min(0),2)} {time.time()-t:.1f}s',flush=True)
    json.dump(J,open(out,'w'),separators=(',',':')); print(out,os.path.getsize(out)//1024,'KB',round(time.time()-t0),'초')
