# 캠핑장의 새 물건(2026-12-30): 가장 큰 물고기 판(RecB). 앞 = +z, 바닥 y=0. 자는 1cm = .0095m, 0 은 x=-.475. python3 gear21.py [이름,이름] → fine_test, 이름 없이 all → fine_play
from yard import *; from gear12 import paw
CR='#fdeecb'; BL='#9bdde2'; LX,CM=-.475,.0095
def wave(c):      # 물빛 판: 붓으로 그은 물결
    x,y=c.P[...,0],c.P[...,1]; t=.70+.10*(y-.81)/.35+(plain(c)-.64)*1.4
    for i,(y0,a,x0,x1,ph) in enumerate(((.545,.012,-.50,-.10,0),(.610,.011,.10,.48,1),(.700,.012,-.42,-.02,2),(.775,.011,.16,.52,3),(.880,.012,-.50,-.14,4),(.955,.011,-.02,.40,5),(1.055,.012,-.36,.02,1.5),(1.085,.010,.22,.50,2.5))):
        q=y-(y0+a*np.sin(x*17+ph)); w=.0075*np.clip(np.minimum(x-x0,x1-x)/.10,0,1)**.5; t=t+.34*soft(w-np.abs(q),.003)*(w>1e-4)
    return t
def ticks(c):      # 자의 눈금: 10마다 길게, 5마다 짧게
    x,y=c.P[...,0],c.P[...,1]; t=.80+(plain(c)-.64); f=c.N[...,2]>.6
    for i in range(21):
        X=LX+i*5*CM; big=i%2==0; h=.034 if big else .019; m=soft((.0033 if big else .0024)-np.abs(x-X),.0016)*(y>.447-h)*(y<.4475)*f; t=t-.62*m
    return t
def hline(y0,k=.16):      # 널빤지의 결과 가운데 금
    return lambda c:.65+.040*np.sin(c.P[...,1]*95+4*np.sin(c.P[...,0]*5)+c.id)+(plain(c)-.64)*1.3+grain(c,(2.2,60),.016)
def floatb(x,y,z,s,a,b):      # 두 색 찌
    e=lambda c:cat(plain(c)-(.62*(1-c.ao)**1.15),soft(c.P[...,1]-y-.004,.0022),tone(b),tone(a)); r=(.050*s,.056*s,.050*s); return [ell((x,y,z),r,a,'clay',14,22,paint=e),lathe([(r[0]*1.015,-.0045),(r[0]*1.05,-.002),(r[0]*1.05,.0045),(r[0]*1.015,.007)],(x,y+.001,z),22,'#5a4038','clay'),lathe([(.0,.0),(.013,.001),(.014,.018),(.009,.024),(0,.025)],(x,y+r[1]*.97,z),12,'#8a5a3c','wood')]
def RecB():
    I=Item('RecB'); H=1.40
    for s in (-1,1): I.add(post(s*.665,-.018,-.05,H,.047,LOG)); I.add(coil((s*.665,1.185,-.018),.047,.0110,2.6,(0,1,0)),coil((s*.665,.205,-.018),.047,.0110,2.4,(0,1,0)))
    for i,y in enumerate((.275,.462,.649,.836,1.023)): d=.006*((i*7)%3-1); I.add(beam((-.655+d,y+.02,-.012),(.655+d,y+.02+.003*(i%2),-.012),.030,.176,.012,[PLK,'#ad744c','#bd875b'][i%3],paint=hline(y),den=.6))
    I.add(slab(rrect(1.10,.700,.045,5),.020,(0,.810,.026),BL,'wood',.5,cen=(0,0),rings=6,plane='xy',back=False,paint=wave,den=.8))
    for y in (.457+.008,1.163): I.add(beam((-.590,y,.034),(.590,y,.034),.036,.036,.012,BRK,paint=w_(4),den=.8))
    for s in (-1,1): I.add(beam((s*.566,.468,.032),(s*.566,1.160,.032),.036,.036,.012,BRK,up=(0,0,1),paint=w_(4),den=.8))
    I.add(slab(rrect(1.12,.112,.018,4),.018,(0,.390,.036),CR,'wood',.5,cen=(0,0),rings=4,plane='xy',back=False,paint=ticks,den=1.15))
    I.add(slab(rrect(1.12,.170,.034,5),.022,(0,.240,.038),CR,'wood',.5,cen=(0,0),rings=4,plane='xy',back=False,paint=lambda c:.80+(plain(c)-.64)*1.2-.12*np.exp(-((np.abs(c.P[...,1]-.240)-.072)/.0030)**2)*(np.abs(c.P[...,0])<.535)*(c.N[...,2]>.6),den=.7)); I.add([ell((s*.535,.240,.050),(.0105,.0105,.007),'#8d7a70','metal',5,9) for s in (-1,1)])
    for y in (1.232,1.330): I.add(beam((-.655,y,-.012),(.655,y,-.012),.030,.070,.012,[BRK,PLK][y>1.3],paint=w_(4),den=.6))      # 이름 널빤지를 받치는 가로대
    # 이름 널빤지(위가 둥근)
    x=np.linspace(-.50,.50,31); top=.085+.045*np.cos(x/.50*pi/2)**.8; P=[(-.50,-.085),(.50,-.085)]+[(a,b) for a,b in zip(x[::-1],top[::-1])]; o=np.array(sg.Polygon(P).buffer(-.022).buffer(.022,quad_segs=5).exterior.coords)[::-1]; o=np.array([sg.LineString(o).interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,91)]); I.add(slab(o,.040,(0,1.290,.030),'#d99a63','wood',.42,cen=(0,0),rings=5,plane='xy',paint=lambda c:.67+.045*np.sin(c.P[...,1]*110+4*np.sin(c.P[...,0]*6))+(plain(c)-.64),den=.85)); I.add([ell((s*.455,1.285,.053),(.0115,.0115,.0075),'#8d7a70','metal',5,9) for s in (-1,1)])
    # 지붕: 널빤지 두 장씩, 가운데에 작은 왕관
    for s in (-1,1):
        for z,e in ((-.052,.0),(.040,.010)): a=A3(s*.012,1.560+e*.2,z); b=A3(s*.800,1.392+e*.2,z); I.add(beam(a,b,.098,.028,.010,['#c98a5a','#b77a4e'][int(z>0)],up=(0,1,.001),paint=w_(5),den=.8))
    I.add(beam((0,1.566,-.108),(0,1.566,.096),.050,.034,.012,BRK,up=(0,1,0),paint=w_(4)))
    AU=tone('#f2bf52',.70,.6); AL=tone('#f8d782',.74,.7); gold=lambda c:.66+.09*np.clip(c.N[...,1],-1,1)+(plain(c)-.64)*.9; y0=1.584
    A=np.linspace(0,2*pi,61)[None]; tri=1-np.abs(((A*5/(2*pi)+.5)%1)*2-1); tri=1-(1-tri)**1.25; V=[(.052,-.004,0),(.058,.000,0),(.0605,.006,0),(.0605,.018,0),(.0585,.022,0),(.0590,.026,.0),(.0615,.030,.45),(.0650,.034,.90),(.0655,.036,1.0),(.0620,.036,1.0),(.0590,.031,.85),(.0555,.026,.30),(.0540,.010,0),(.0500,.000,0)]
    P=np.stack([np.stack([r*np.sin(A[0])*(1+.10*k*tri[0]),y0+y+k*.050*tri[0],-.005+r*np.cos(A[0])*(1+.10*k*tri[0])],-1) for r,y,k in V]); out=np.stack([np.stack([np.sin(A[0])*(1 if i<9 else -1),np.zeros(61)+(.4 if 7<=i<=9 else 0),np.cos(A[0])*(1 if i<9 else -1)],-1) for i in range(len(V))]); I.add(Part(P,AU,'metal',(0,1),out=out,paint=gold,den=1.4)); I.add(slab(circ(.052,24),.010,(0,y0+.004,-.005),'#d2504c','cloth',.5,.010,cen=(0,0),rings=3,back=False,paint=felt(.02)))
    for i in range(5): a=i/5*2*pi; I.add(ell((math.sin(a)*.0735,y0+.092,-.005+math.cos(a)*.0735),(.0105,.0105,.0105),AL,'metal',7,11,paint=gold),ell((math.sin(a+pi/5)*.0615,y0+.012,-.005+math.cos(a+pi/5)*.0615),(.0070,.0070,.0045),['#e2574e','#4b93c9'][i%2],'metal',6,9).at(np.eye(4)))
    # 오른쪽 기둥에 매단 찌, 왼쪽에 불가사리
    for x,y,z,s,a,b,l in ((.742,1.020,.030,1.0,'#e2574e','#fbf0dc',.105),(.700,.885,.050,.86,'#4b93c9','#fbf0dc',.250)): I.add(rod([(.700,1.185,.030),(x*.6+.700*.4,(1.185+y+.07)/2,z),(x,y+.056*s+.022,z)],.0052,ROPE,'cloth',n=9,nr=7,paint=ropep(.0052))); I.add(floatb(x,y,z,s,a,b))
    q=np.linspace(0,2*pi,61); r=.052*(1+.42*np.cos(5*(q-pi/2))); I.add(slab(np.stack([np.cos(q)*r,np.sin(q)*r],-1),.020,(-.500,1.180,.058),'#f0905a','clay',.8,.010,cen=(0,0),rings=5,plane='xy',back=False,paint=lambda c:.66+(plain(c)-.64)+.10*np.exp(-((np.hypot(c.P[...,0]+.500,c.P[...,1]-1.180)%.016-.008)/.0025)**2)))
    return I
PLAY=[RecB]
if __name__=='__main__':
    A=sys.argv[1] if len(sys.argv)>1 else ''; L=[f() for f in PLAY]
    if A=='all': bake(L,'fine_play',2048,1024,den=560)
    else: bake([o for o in L if not A or o.name in A.split(',')],'fine_test',2048,1024,den=560)
