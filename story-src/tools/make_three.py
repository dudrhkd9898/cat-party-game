# 3챕터부터 쓰는 소품(2026-12-29): 숲 고양이 집 넷, 시계탑, 징검돌, 제단, 왕좌, 일기장. 도구 = 냥봉섬 tools/props/blob.py. 앞 = -Y, 위 = Z, m(고양이 키 0.5m). 나머지는 냥봉섬 소품에서 꺼냄 → co/data/kit3.json, dog.json
import sys, json, os, time; ARG=sys.argv[1:]; sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/props'); sys.path.insert(0,'/home/claude/ch1/tools')
from blob import *
from pack import enc, pack
pi=np.pi; X90=rotx(pi/2); Y90=roty(pi/2)
CREAM=tone('#f3e4ca','#fdf4e0','#d8c1a0'); WOOD=tone('#b07a52','#cf9a6d','#855a3e'); STONE=tone('#b9aabf','#cfc2d2','#9184a0'); GLOW=lambda p,n,ao: np.broadcast_to(lin('#ffe39a')*1.05,p.shape); DARK=tone('#6b4636','#7d5542','#54362b')
above=lambda f,z,k=.02: (lambda p: -smin(-f(p),p[...,2]-z,k))
def house(roof,door):
    r=tone(roof); B=Blob().add(box((0,0,.36),(.50,.40,.40),.10),CREAM).add(cyl((0,0,.03),.62,.05,.03),STONE,.02)
    d=above(lambda p: ell((0,0,.70),(.70,.60,.42))(p),.70,.05); ears=join([cap((s*.34,-.02,.95),(s*.43,-.03,1.17),.13,.035) for s in (-1,1)],.03)
    B.add(lambda p: smin(d(p),ears(p),.05),groove(r,'#7a4a44',lambda p:np.abs(((p[...,2]-.70)/.115)%1-.5)*.115+.5*(p[...,2]<.74)),.004)
    B.add(tor((0,0,.715),.60,.045),r,.01) if False else B.add(lambda p:(lambda q:np.hypot(np.hypot(q[...,0],q[...,1])-.655,q[...,2]*1.0)-.042)((p-V(0,0,.70))/V(1,.86,1)),tone('#fff2dc','#fffaf0','#e0c9a8'),.006)
    B.add(lambda p: np.maximum(np.minimum(np.hypot(p[...,0]+.0,(p[...,2]-.33))-.165,box((0,-.40,.16),(.165,.2,.17),.01)(p)),np.abs(p[...,1]+.40)-.028),tone(door),.004).add(ell((.095,-.44,.27),(.018,.018,.018)),tone('#ffd36b'),.002)
    for s in (-1,1): B.add(cyl((s*.335,-.405,.40),.085,.022,.012,X90),GLOW,.002).add(tor((s*.335,-.425,.40),.088,.016,X90),WOOD,.003).add(box((s*.335,-.428,.40),(.006,.006,.08),.004),WOOD,.002).add(box((s*.335,-.428,.40),(.08,.006,.006),.004),WOOD,.002)
    return B.add(box((.30,.10,1.02),(.065,.065,.17),.02),STONE,.004).add(box((.30,.10,1.20),(.082,.082,.028),.015),tone('#fff2dc'),.004)
def tower():
    r=tone('#7f78c4','#a49ee0','#5c5596'); B=Blob().add(lathe([(.0,.0),(.60,.0),(.56,.22),(.50,.9),(.46,1.75)],.0),CREAM) if False else Blob().add(lambda p:(lambda R,z:np.maximum(R-(.54-.045*z),np.maximum(-z,z-1.95))-.03)(np.maximum(np.abs(p[...,0]),np.abs(p[...,1]))*.55+np.hypot(p[...,0],p[...,1])*.45,p[...,2]),groove(CREAM,'#cfb592',lambda p:np.abs(((p[...,2])/.24)%1-.5)*.24))
    B.add(box((0,0,.10),(.60,.60,.13),.05),STONE,.02).add(box((0,0,2.0),(.58,.58,.08),.04),tone('#fff2dc'),.01)
    d=above(ell((0,0,2.05),(.62,.62,.62)),2.05,.05); ears=join([cap((s*.30,0,2.45),(s*.39,-.01,2.74),.14,.035) for s in (-1,1)],.03); B.add(lambda p:smin(d(p),ears(p),.05),groove(r,'#5c5596',lambda p:np.abs(((p[...,2]-2.05)/.14)%1-.5)*.14),.004)
    B.add(cyl((0,-.50,1.42),.40,.06,.03,X90),tone('#fffaf0','#ffffff','#e8dccb'),.004).add(tor((0,-.55,1.42),.40,.045,X90),tone('#e9bd55','#f6d98a','#b98a3a'),.004)
    return B.add(lambda p: np.maximum(np.minimum(np.hypot(p[...,0],(p[...,2]-.42))-.17,box((0,-.55,.21),(.17,.2,.22),.01)(p)),np.abs(p[...,1]+.52)-.05),tone('#8a5f9e'),.004).add(ell((.10,-.58,.36),(.02,.02,.02)),tone('#ffd36b'),.002)
def step(): return Blob().add(lambda p:cyl((0,0,.0),.30,.10,.045)(p*V(1,1.12,1))+.010*np.sin(p[...,0]*13)*np.sin(p[...,1]*11),STONE)
def altar():
    B=Blob().add(cyl((0,0,.06),.62,.07,.03),STONE).add(cyl((0,0,.20),.46,.08,.03),STONE,.01).add(cyl((0,0,.44),.34,.18,.04),STONE,.02).add(cyl((0,0,.64),.46,.055,.03),tone('#d9cfe2','#efe8f4','#a99bbb'),.01)
    return B.add(tor((0,0,.695),.36,.016),tone('#e9bd55','#f6d98a','#b98a3a'),.002)
def throne():
    R=tone('#d8645f','#f08a80','#a8474a'); W=tone('#c99a6a','#e2b98a','#976f4a'); B=Blob().add(box((0,0,.16),(.36,.30,.13),.05),W).add(box((0,-.02,.32),(.31,.27,.07),.06),R,.01); back=lambda p:np.minimum(box((0,.24,.62),(.33,.07,.38),.07)(p),join([cap((s*.21,.24,.98),(s*.27,.24,1.16),.09,.03) for s in (-1,1)],.03)(p)); B.add(back,W,.02).add(box((0,.17,.62),(.24,.03,.28),.03),R,.004)
    for s in (-1,1): B.add(box((s*.34,-.02,.42),(.055,.27,.055),.045),W,.01)
    return B.add(ell((0,.165,.80),(.045,.02,.04)),tone('#ffd36b'),.002)
def diary():
    B=Blob().add(box((0,0,.055),(.20,.26,.045),.02),tone('#fffaf0','#ffffff','#e4d6c2')).add(box((0,0,.10),(.215,.275,.014),.012),tone('#8f6bb0','#b08fd0','#6b4c8c'),.002).add(box((0,0,.012),(.215,.275,.014),.012),tone('#8f6bb0','#b08fd0','#6b4c8c'),.002).add(cap((-.215,-.255,.056),(-.215,.255,.056),.056),tone('#7a5899'),.004)
    P=join([ell((0,-.02,.114),(.045,.038,.010))]+[ell((x,.045+y,.114),(.017,.021,.009)) for x,y in ((-.052,.0),(-.018,.022),(.018,.022),(.052,.0))],.002); return B.add(P,tone('#ffd36b','#ffe79a','#d8a53c'),.002)
def bridgeplank(): return Blob().add(box((0,0,0),(.13,.46,.035),.02),groove(WOOD,'#7d5238',lambda p:np.abs(((p[...,0]+.02*np.sin(p[...,1]*6))/.085)%1-.5)*.085))
def cloudy(): return Blob().add(join([ell((0,0,0),(.42,.30,.26)),ell((-.34,.02,-.05),(.26,.22,.19)),ell((.36,.0,-.04),(.28,.23,.20)),ell((.10,-.03,.17),(.25,.22,.20))],.06),tone('#6f6a8c','#918cae','#4e4a68'))
M={'HouseA':(lambda:house('#e58b6b','#7fae6a'),),'HouseB':(lambda:house('#6fa58c','#d98a5a'),),'HouseC':(lambda:house('#e0b25a','#8a78b8'),),'HouseD':(lambda:house('#b58acb','#c96f6c'),),'Tower':(tower,(-.75,-.75,-.02),(.75,.75,2.9),.020,6500),'Step':(step,(-.34,-.32,-.12),(.34,.32,.12),.012,700),'Altar':(altar,(-.68,-.68,-.02),(.68,.68,.74),.014,2600),'Throne':(throne,(-.45,-.36,-.0),(.45,.36,1.24),.012,2800),'Diary':(diary,(-.29,-.29,-.01),(.24,.29,.14),.0075,1600),'PlankB':(bridgeplank,(-.15,-.48,-.05),(.15,.48,.05),.010,600),'Dark':(cloudy,(-.66,-.36,-.30),(.70,.36,.42),.016,1500)}
if __name__=='__main__':
    out='/home/claude/ch1/co/data/kit3.json'; R='/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/public/'
    I={k:(R+f'props/{f}.glb',n) for f,L in {'shop':'Awning Case Frame Lantern Scale:Scale2 Tub:ShopTub Tray2','fish':'Stall','boat':'Balloon0 Balloon1 Balloon2 Log:LogBig LilyB','hide':'Fence Firefly LeafPile','fog':'Arch ChestYellow','den':'Bowl Cushion Post','flame':'Flame'}.items() for q in L.split() for n,k in [(q.split(':')[0],q.split(':')[-1])]}
    if not ARG: pack(I,out); D={'DogBody':(R+'props/bulldog.glb','Dog_Body_all'),'DogHead':(R+'props/bulldog.glb','Dog_Head_all')}; pack(D,'/home/claude/ch1/co/data/dog.json')
    J=json.load(open(out)); start(); only=ARG[0].split(',') if ARG else M
    for k in only:
        t=time.time(); a=M[k]; a=a if len(a)>1 else (*a,(-.74,-.66,-.02),(.74,.66,1.26),.014,4200); v,T,n,c,ao=surface(a[0](),*a[1:5]); Y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]]; J[k]=enc(Y(v),Y(n),np.c_[c,ao],T.ravel()); print(f'{k:8s} 면 {len(T):5d} {np.round(v.max(0)-v.min(0),2)} {time.time()-t:.1f}s',flush=True)
    json.dump(J,open(out,'w'),separators=(',',':')); print(os.path.getsize(out)//1024,'KB')
