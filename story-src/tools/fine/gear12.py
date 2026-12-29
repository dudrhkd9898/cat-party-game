# 멈춘 시계탑과 이야기 소품(받은 그림 18, 19, 26, 2026-12-30): 시계탑과 두 바늘, 일기장, 깃털 편지, 종이 등, 흙덩이, 디딤돌, 제단과 돌판, 왕좌, 깃발 팻말. 앞 = +z. python3 gear12.py [이름,이름] → fine_story
from gear10 import *
BRK=['#a399b0','#aba2b8','#9b91aa','#a79fb7','#9d94ad']; RFW='#cf9f66'; STG=['#c3b8aa','#bbb0a2','#cbc1b3','#b6ab9e']
def earshell(o,cen,front,back,paint,col,M,rr=(0,.40,.52,.62,.72,.82,.92,.98,1.)):      # 가운데에서 가장자리로 도는 껍데기(앞은 파이고 뒤는 볼록)
    o=np.asarray(o,float); q=np.array(cen); P=[np.c_[q+(o-q)*s,np.full(len(o),front(s))] for s in rr]+[np.c_[q+(o-q)*s,np.full(len(o),back(s))] for s in rr[::-1][1:]]; out=np.array([np.c_[np.zeros((len(o),2)),np.ones(len(o))]]*len(rr)+[np.c_[np.zeros((len(o),2)),-np.ones(len(o))]]*(len(rr)-1)); n=len(P); u=np.array([s for s in rr]+[2-s for s in rr[::-1][1:]]); r_=Part(np.array(P),col,'wood',(0,1),out=out,paint=paint); r_.sv=u; return r_.at(M)
def TowerC():
    I=Item('TowerC'); q=N(4); H=2.34; nr=8; h=H/nr; R=lambda y:.850-.030*y; S=np.eye(4); S[0,1]=.050; W_=[22,26,30,34,38]; V=[[] for _ in W_]      # 살짝 기운 탑: 높이만큼 옆으로 밀림
    rows=[[30,34,26,30,38,22,30,34,26,30,38,22],[26,38,30,22,34,30,34,26,30,38,22,30]]
    for k in range(nr):
        a=q.uniform(0,30)+(15 if k%2 else 0)
        for w in rows[k%2] if k%3 else rows[(k+1)%2][::-1]: V[W_.index(w)].append(S@T(0,k*h,0,ry=a+w/2,s=(R(k*h+h/2),1,R(k*h+h/2)))); a+=w
    for i,w in enumerate(W_):
        A=math.radians(w)/2-.012; e=.040; a=np.array([-A,-A+e*.30,-A+e*.95,A-e*.95,A-e*.30,A]); y=np.array([.006,.015,.038,h-.038,h-.015,h-.006]); pr=lambda v,lo,hi,e_:np.sqrt(np.clip(1-(1-np.clip(np.minimum(v-lo,hi-v)/e_,0,1))**2,0,1)); P=np.array([[(lambda r:(r*math.sin(b),c,r*math.cos(b)))(1+.050*float(pr(b,-A,A,e))*float(pr(c,.006,h-.006,.034))+.004*math.sin(b*9+i)) for b in a] for c in y]); f=lambda c,i=i:.60+.10*np.clip(c.N[...,1],-.6,.8)+.030*(lambda g:g/max(g.std(),1e-6))(gaussian_filter(N(20+i).standard_normal(c.a.shape),7,mode='nearest'))+.05*np.exp(-((c.P[...,1]-h+.03)/.02)**2); I.add(Part(P,BRK[i],'clay',(0,0),paint=f,out=P*np.array([1,0,1])).at(*V[i]))
    I.add(lathe([(R(0)*1.004,-.02),(R(H/2)*1.004,H/2),(R(H)*1.004,H+.02)],nr=40,col='#7d738b',kind='clay',paint=lambda c:np.full(c.a.shape,.50),ao=.3).at(S))
    RM=T(.050*H,H-.012,0,rz=-4.2)      # 지붕은 조금 더 기욺
    I.add(lathe([(0,0),(.80,0),(.890,.004),(.930,.026),(.945,.070),(.940,.125),(.915,.165),(.870,.182),(.74,.190)],nr=48,col='#c6935a',kind='wood',paint=lambda c:.62+grain(c,(2.5,70),.035)-.05*np.exp(-((c.P[...,1]-.02)/.02)**2)).at(RM))
    t=np.linspace(0,pi/2,13); sg_=12; gv=lambda a:np.exp(-(np.abs(np.sin(a*sg_/2+.26))/.085)**1.6); I.add(lathe([(.770*math.cos(k)**.86,.175+.575*math.sin(k)) for k in t],nr=72,col=RFW,kind='wood',bump=lambda a,tt:1-.028*gv(a)*np.clip((1-tt)*6,0,1),paint=lambda c:(lambda a:.63+.030*np.sin(c.P[...,1]*13+np.floor((a*sg_/2+.26)/pi)*2.3+3*np.sin(a*31))+.018*np.sin(a*120+4*np.sin(c.P[...,1]*7))+.022*np.sin(np.floor((a*sg_/2+.26)/pi)*4.1)-.32*gv(a)*np.clip((.75-c.P[...,1])*9,.3,1))(np.arctan2(c.P[...,0],c.P[...,2]))).at(RM))
    o=poly([(-.265,.02),(-.272,.20),(-.262,.38),(-.215,.52),(-.12,.605),(-.02,.600),(.085,.520),(.190,.400),(.275,.265),(.325,.13),(.330,.00),(.18,-.10),(-.10,-.10)],28); fr=lambda s:np.interp(s,[0,.50,.62,.74,.84,.93,1],[-.005,.005,.030,.088,.096,.070,.0]); bk=lambda s:-.150*math.sqrt(max(0,1-s**2.2)); 
    def ep(c): s=np.interp(c.a,np.linspace(0,1,64),np.interp(np.linspace(0,1,64),[0,1],[0,1])); r=np.hypot(c.P[...,0]-.0,(c.P[...,1]-.24)*.86); d=c.P[...,2]; inn=(d<.050)&(d>-.012)&(r<.21); return cat(.62+grain(c,(3,30),.03)+.03*np.sin(c.P[...,1]*30),gaussian_filter(inn.astype(float),1.6),tone(RFW),tone('#b0744c'))
    for s in (-1,1): M=RM@T(s*.475,.470,.02,ry=0,rz=s*-6)@(np.diag([-s*-1.,1.,1.,1.]) if s>0 else np.eye(4)); M=RM@T(s*.475,.470,.02,rz=-s*6)@np.diag([1. if s<0 else -1.,1.,1.,1.]); I.add(earshell(o,(.0,.235),fr,bk,ep,RFW,M))
    cy=1.700; cx=.050*cy; zf=.845; I.add(lathe([(.575,.50),(.585,zf-.05),(.585,zf+.03)],nr=40,col='#cbb588',kind='clay').at(T(cx,cy,0,rx=90)),ringq(.560,.120,.115,.050,zf+.105,'#e2ca95',n=44,paint=lambda c:.64+.02*np.sin(c.a*40)).at(T(cx,cy,0)),slab(circ(.515,40),.03,(0,0,zf+.045),'#f3ebdc','clay',.4,cen=(0,0),rings=3,plane='xy',back=False,paint=lambda c:.72+.010*(lambda g:g/g.std())(gaussian_filter(N(3).standard_normal(c.a.shape),9))).at(T(cx,cy,0)))
    for i in range(12): a=i*pi/6; r=.036 if i%3==0 else .028; I.add(ell((cx+.452*math.sin(a),cy+.452*math.cos(a),zf+.062),(r,r,r*.75),'#e0b252','metal',6,10))
    dy=.475; zd=.905; I.add(lathe([(.475,.45),(.482,zd+.02)],nr=40,col='#a8743f',kind='wood').at(T(.024,dy,0,rx=90)),ringq(.350,.135,.110,.048,zd+.070,'#d09a60',n=40,paint=wood(1.,3)).at(T(.024,dy,0)))
    I.add(*[p.at(T(.024,dy,zd)) for p in planks(sg.Polygon(circ(.352,40)[:-1]),.176,.05,along='y',gap=.004,seed=2,tint=.05,col='#c18a53',r=.012,c=.004,h=.10,paint=wood(1.1,6),back=False)],ell((.024+.225,dy-.005,zd+.075),(.040,.040,.036),'#e2b860','metal',8,14)); return I
def hand(name,L,w,R0,r0,col):      # 바늘: 고리 가운데가 (0,0,0), 끝은 +y
    I=Item(name); a=np.linspace(math.asin(w/2/R0),2*pi-math.asin(w/2/R0),26); o=[(R0*math.sin(t),R0*math.cos(t)) for t in a]; tip=np.linspace(pi,0,9); p=sg.Polygon(o+[(w/2*math.cos(t),L-w/2+w/2*math.sin(t)) for t in tip]).buffer(0).difference(sg.Point(0,0).buffer(r0,quad_segs=6)); I.add(*board(p,.028,.010,0,col,'clay',c=0,lo=1,paint=plain,back=False)); return I
def paw(x,y,z,s,col): return [ell((x,y,z-.0),(.030*s,.026*s,.012*s),col,'metal',6,10)]+[ell((x+dx*s,y+dy*s,z),(.0115*s,.0140*s,.010*s),col,'metal',5,8) for dx,dy in ((-.034,.020),(-.013,.040),(.013,.040),(.034,.020))]
def DiaryC():      # 닫힌 일기장: 책등이 -x, 발바닥 단추로 잠긴 끈. 윗면이 위
    I=Item('DiaryC'); w,d,t=.40,.50,.125; cv='#c98f58'; I.add(*bookl(w,d,t,cv,T())); f=lambda y:-w/2+.052
    I.add(*[rod([(f(0),y,-d/2+.006),(f(0),y,d/2-.006)],.0055,'#a87342','cloth',nr=6,cap=.3) for y in (t+.0005,)])
    P=np.array([(-.02,t+.004,0),(.04,t+.007,0),(.10,t+.007,0),(w/2-.05,t+.007,0),(w/2-.012,t+.005,0),(w/2+.012,t-.014,0),(w/2+.016,t*.5,0),(w/2+.010,.012,0),(w/2-.012,.001,0)],float)+np.array([0,0,.02]); I.add(Part(loft(np.array([np.interp(np.linspace(0,1,22),np.linspace(0,1,9),P[:,i]) for i in range(3)]).T,rrect(.016,.120,.007),(0,0,1),.3),'#b67d4b','cloth',(0,1),paint=felt(.025))); M=T(.012,t+.012,.02,rx=-90,rz=0); I.add(lathe([(0,0),(.082,0),(.090,.008),(.087,.018),(.076,.024),(.069,.019),(0,.019)],nr=26,col='#d9b25c',kind='metal').at(M@T(rx=90)),*[p.at(M@T(0,-.010,.021)) for p in paw(0,0,0,1.30,'#e8c673')]); return I
def LetterF():      # 깃털이 달린 편지. 윗면이 위, 앞(+z)이 아래쪽
    I=Item('LetterF'); W,D=.46,.32; M=T(rx=-90); cr='#f3ebd8'; b=lambda p,t,z,c=cr,**k:[q_.at(M@T(0,0,z)) for q_ in board(p,t,.008,0,c,'cloth',c=.012,h=.09,paint=felt(.016),**k)]
    I.add(*b(rc(-W/2,-D/2,W/2,D/2),.034,.017,back=True),*b(sg.Polygon([(-W/2+.004,-D/2+.004),(W/2-.004,-D/2+.004),(.03,-.005),(-.03,-.005)]),.010,.036,'#ece2cf'),*b(sg.Polygon([(-W/2+.004,D/2-.004),(W/2-.004,D/2-.004),(.045,-.030),(0,-.052),(-.045,-.030)]),.011,.044,'#f2eada')); I.add(lathe([(0,0),(.036,0),(.040,.006),(.036,.013),(.026,.012),(.022,.008),(0,.008)],nr=18,col='#cfa691',kind='clay').at(T(0,.052,.036)))
    F=T(.052,.074,-.030,ry=-36)@T(rx=-90)@T(rx=7); o=[(-.010,-.115),(-.040,-.075),(-.030,-.062),(-.058,-.030),(-.044,-.022),(-.066,.030),(-.062,.085),(-.040,.140),(.004,.185),(.040,.160),(.056,.105),(.050,.055),(.034,.042),(.050,.020),(.036,-.020),(.022,-.026),(.030,-.055),(.012,-.095)]; I.add(*[p.at(F) for p in board(sg.Polygon(o),.016,.006,0,'#aeb0ba','cloth',c=.006,h=.05,paint=lambda c:.62+.045*np.sin((c.P[...,1]-np.abs(c.P[...,0])*1.1)*260)-.10*np.exp(-(c.P[...,0]/.006)**2),back=True)],rod([(0,-.20,.004),(-.002,-.10,.010),(.002,.05,.012),(.004,.165,.010)],[.0085,.0070,.0050,.0025],'#c6c8d0','clay',n=9,nr=7).at(F)); return I
def LampB():      # 켜진 둥근 종이 등(손잡이). 바닥이 y=0
    I=Item('LampB'); y0=.185; t=np.linspace(.40,pi-.40,11); pr=[(.168*math.sin(a),y0-.168*math.cos(a)) for a in t]; rib=lambda y:np.exp(-((np.abs(((y+.012)/.046)%1-.5)-.5)/.10)**2)
    def pt(q): y=q.P[...,1]; g=np.exp(-((y-y0+.012)/.085)**2)*np.clip(.35+.75*q.N[...,2],.25,1); v=np.array([250,214,132.])+(np.array([255,248,214.])-np.array([250,214,132.]))*g[...,None]; a=np.arctan2(q.P[...,0],q.P[...,2]); return np.clip(v*(1-.13*rib(y)-.05*np.exp(-(np.sin(a*3)/.07)**2))[...,None],0,255)
    I.add(lathe(pr,nr=22,col='#ffdf95',kind='lamp',paint=pt)); w='#c99a5c'; I.add(lathe([(.052,.328),(.066,.330),(.070,.338),(.070,.358),(.064,.366),(.054,.366),(.050,.350)],nr=18,col=w,kind='wood',paint=w3),lathe([(0,0),(.058,0),(.064,.006),(.064,.026),(.056,.034),(0,.034)],nr=18,col=w,kind='wood',paint=w3),slab(circ(.052,16),.004,(0,.348,0),'#ffe9a8','lamp',.4,cen=(0,0),rings=1,back=False,ao=0)); a=np.linspace(0,pi,11); return I.add(rod([(.050*math.cos(k),.362+.066*math.sin(k),0) for k in a],.0085,w,'wood',nr=7,up=(0,0,1),cap=0))
def dents(D,L): g=1.; return 1-sum(k*np.exp(-(((D@nrm(np.array(u)))/a)**2+((D@nrm(np.array(v)))/b)**2)*1.)*(D@nrm(np.array(n))>0) for n,u,v,a,b,k in L)
def facets(seed,n,lo,hi): q=N(seed); return [(nrm(q.normal(size=3)),q.uniform(lo,hi)) for _ in range(n)]+[(np.eye(3)[i]*s,1.) for i in range(3) for s in (1,-1)]
def Soil():      # 손가락 자국 둘이 난 흙덩이
    I=Item('Soil'); L=facets(9,34,.93,1.0); e_=lambda D,x0,y0,k,w,h:np.exp(-((((D[...,0]-x0-k*(D[...,1]-y0))/w)**2+((D[...,1]-y0)/h)**2))**1.7)*sm(-.1,.25,D[...,2]); r=lambda D:facet(L,D,46.)*(1-.30*e_(D,-.36,.50,-.10,.185,.27)-.30*e_(D,.16,.52,.38,.175,.29)); I.add(ell((0,.178,0),(.268,.205,.215),'#b87c56','clay',26,46,f=r,paint=lambda c:.60+.13*np.clip(c.N[...,1],-.4,1)+.05*c.N[...,2]+.012*(plain(c)-.64)/.018)); return I
def Step():      # 납작한 보랏빛 디딤돌(가운데가 y=0, 윗면 .11)
    I=Item('Step'); q=N(2); a=np.linspace(0,2*pi,41); r=1+.020*np.sin(a*3+1)+.016*np.sin(a*5); R=[]
    for s,y in ((.02,.112),(.60,.112),(.84,.110),(.93,.094),(.975,.060),(.99,.02),(.985,-.05),(.95,-.092),(.88,-.108),(.02,-.110)): R.append(np.stack([.300*s*r*np.cos(a)*(1+.012*np.sin(a*9+y*40)*(s>.9)),y+.004*np.sin(a*4+s*3)*(s>.5),.270*s*r*np.sin(a)*(1+.012*np.sin(a*9+y*40)*(s>.9))],-1))
    P=np.array(R); I.add(Part(P,'#c0add0','clay',(0,1),out=P,paint=lambda c:.62+.09*np.clip(c.N[...,1],-.5,1)+.03*np.exp(-((np.hypot(c.P[...,0]/.3,c.P[...,2]/.27)-.80)/.06)**2)+.012*(plain(c)-.64)/.018)); return I
def AltarS():      # 세 단짜리 둥근 제단. 윗면 y=.60
    I=Item('AltarS'); q=N(6)
    for k,(r0,r1,y,h,n) in enumerate(((.60,1.00,0,.205,11),(.40,.79,.20,.205,9),(.0,.585,.40,.20,7))):
        e=np.cumsum(np.r_[0,q.uniform(.88,1.14,n)]); e=e/e[-1]*360+k*23
        for i,(a,b) in enumerate(zip(e,e[1:])): 
            p=arcst(max(r0-.06,.205),r1*q.uniform(.992,1.008),a,b,.0065,6); I.add(*[g.at(T(0,y+h/2,0,rx=-90)) for g in board(p,h+(0 if k<2 else 0),.034,0,STG[(i+k)%4],'clay',c=.016,lo=1,paint=rockp,edge=rockp,back=False)])
    I.add(*[g.at(T(0,.5,0,rx=-90)) for g in board(sg.Polygon(circ(.200,22)[:-1]),.198,.02,0,STG[2],'clay',c=0,h=.12,paint=rockp,edge=rockp)]); return I
def tablet(w,h,d,col,seed): 
    q=N(seed); L=[(np.array(v,float),1.) for v in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]
    for v in ((1,1,0),(1,-1,0),(-1,1,0),(-1,-1,0)): L.append((nrm(np.array(v,float)),1.27+q.uniform(-.03,.02)))
    for v in ((1,0,1),(-1,0,1),(0,1,1),(0,-1,1),(1,0,-1),(-1,0,-1),(0,1,-1)): 
        for _ in range(2): L.append((nrm(np.array(v,float)*np.array([1,1,.9])+q.normal(0,.13,3)),1.31+q.uniform(-.05,.03)))
    return ell((0,h/2,0),(w/2,h/2,d/2),col,'clay',26,44,f=lambda D:facet(L,D,70.),paint=lambda c:.61+.10*np.clip(c.N[...,1],-.5,1)+.09*np.exp(-((np.max(np.abs(c.N),-1)-.86)/.09)**2)*(c.N[...,1]>-.2)+.014*(plain(c)-.64)/.018+.02*np.sin(c.P[...,1]*9+c.P[...,0]*5))
def TabletS(): return Item('TabletS').add(tablet(.98,1.02,.36,'#c4baad',5))
def ThroneS():
    I=Item('ThroneS'); c='#c3b8ab'; bk=sg.Polygon([(-.375,0),(-.385,.62),(-.392,1.00),(-.382,1.20),(-.350,1.315),(-.300,1.335),(-.240,1.265),(-.170,1.195),(-.08,1.205),(0,1.210),(.08,1.205),(.170,1.195),(.240,1.265),(.300,1.335),(.350,1.315),(.382,1.20),(.392,1.00),(.385,.62),(.375,0)]); I.add(*board(bk,.255,.055,-.285,c,'clay',c=.030,h=.09,paint=lambda c_:rockp(c_)-.05*np.exp(-((np.hypot((c_.P[...,0])/.27,(c_.P[...,1]-.84)/.33)-1)/.10)**2),edge=rockp,back=True))
    for s in (-1,1): I.add(box((s*.440,.335,.035),(.200,.70,.70),.062,STG[1],'clay',ax=1,paint=rockp),rod([(s*.462,.665,-.330),(s*.466,.680,.0),(s*.462,.665,.395)],[.128,.136,.134],STG[2],'clay',n=7,nr=16,cap=.35,paint=rockp))
    I.add(box((0,.150,.030),(.72,.30,.62),.045,STG[1],'clay',paint=rockp),box((0,.360,.045),(.70,.155,.68),.055,STG[2],'clay',paint=rockp)); cs=CUSH[1]; CUSH[1]=('#e07f74',(0,0)); u=Cush(1); CUSH[1]=cs; I.add(*[p.at(T(0,.430,.075,s=(1.10,1.,1.02))) for p in u.parts]); return I
def Sign():      # 깃발을 단 화살 팻말. 판 가운데 (0,.33,.05)
    I=Item('Sign'); I.add(lathe([(0,-.04),(.036,-.04),(.036,.06),(.032,.35),(.034,.60),(.031,.640),(.020,.648),(0,.648)],nr=14,col='#b27d4e',kind='wood',paint=lambda c:.60+grain(c,(3,50),.035)-.13*np.exp(-((np.sin(np.arctan2(c.P[...,0],c.P[...,2])*3+1)+1)/.08)**2)))
    ar=sg.Polygon([(-.245,-.098),(.170,-.098),(.262,-.005),(.170,.098),(-.245,.098)]).buffer(-.012).buffer(.012,quad_segs=2); I.add(*board(ar,.046,.014,.052,'#c8935c','wood',along='x',c=0,h=.10,paint=lambda c:wood(1.,5)(c)-.30*np.exp(-((np.abs(c.P[...,1])-.036)/.0034)**2)*(np.abs(c.P[...,0]+.02)>.115),back=True))
    I.parts=I.parts[:1]+[p.at(T(0,.33,0)) for p in I.parts[1:]]; I.add(*[p.at(T(.026,.565,0)) for p in board(sg.Polygon([(0,-.062),(.190,-.004),(0,.064)]).buffer(-.008).buffer(.008,quad_segs=2),.020,.008,0,'#8fbfb0','cloth',c=.004,h=.06,paint=felt(.02),back=True)]); return I
STORY=[TowerC,lambda:hand('HandH',.262,.062,.060,.028,'#dc6a62'),lambda:hand('HandM',.420,.043,.050,.026,'#5da598'),DiaryC,LetterF,LampB,AltarS,TabletS,ThroneS]; TOOL2=[Soil,Step,Sign]      # 뒤의 셋은 맷돌이 있는 모든 곳에서 씀 → fine_thing
if __name__=='__main__':
    A=[f() for f in STORY+TOOL2]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; T2=('Soil','Step','Sign'); bake([i for i in A if (i.name not in T2 if not W_ else i.name in W_)],'fine_story' if not W_ else 'fine_test',2048,1024,den=300)
