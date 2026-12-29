# 절벽 시장 (받은 그림 21, 2026-12-29): 노점 넷, 생선 가게, 나무 상자, 바구니, 밧줄 울타리, 종이 등, 계단 발판. 앞 = +z. python3 gear7.py [이름,이름] → fine_stall
from gear6 import *
from gear1 import rope, glow
from tents import thick, drape_
BR='#a8764e'; BR2='#b98658'; BRL='#d6a876'; DKB='#a06f49'
def flute(W,P,n,cA,cB,solid_=0.,drop=.075,dep=.040,t=.030,m=65,na=5,first=1):      # 줄무늬 차양: P = 옆에서 본 길 [(z,y)…], 앞 끝은 둥근 물결로 늘어짐. solid_ 까지는 한 색
    p=np.array(P,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L_=[]; T0,T1=tone(cA),tone(cB); kn=np.r_[np.linspace(0,.80,na),.88,.95,1.]
    for u in np.linspace(0,1,m):
        sc=abs(math.sin(u*n*pi))**.62; a=np.minimum(kn/.80,1.)*s[-1]; dn=np.clip((kn-.80)/.20,0,1); z=np.interp(a,s,p[:,0]); y=np.interp(a,s,p[:,1])-dn*(drop*.45+drop*.80*sc); z=z+dep*np.sin(dn*pi*.55); L_.append(np.stack([(u-.5)*W*np.ones(len(kn)),y,z],-1))
    def pt(c):
        k=c.a*n; q=np.abs(k-np.round(k)); f=c.j/ (c.P.shape[0] and 1); w=np.clip(c.P[...,1],None,None); st=np.floor(np.clip(k,0,n-.001))%2==(0 if first else 1); y0=np.interp(solid_*s[-1],s,p[:,1]); on=soft(y0-w,.006) if solid_ else np.ones(c.a.shape); m_=soft(np.where(st,-1.,1.),.01)*on
        return cat(drape_(.012,(20,9),41)(c)-.16*np.exp(-(q/.022)**2)*on-.10*np.exp(-((w-y0)/.004)**2)*(solid_>0),m_,T0,T1)
    r_=thick(np.stack(L_),t,cA,'cloth',paint=pt,ao=.7); return r_
def sign(w,h,z,y,x=0,rx=0,arch=0.,t=.060,fr=.045,col=BR2,inn=BRL):      # 빈 간판: 도톰한 틀과 들어간 안판
    o=rc(-w/2,-h/2,w/2,h/2).buffer(-.05).buffer(.05,quad_segs=6)
    if arch: o=o.union(sg.Polygon([tuple(p) for p in poly([(-w*.30,-h*.2),(-w*.30,h*.45),(-w*.20,h*.52+arch*.35),(0,h*.5+arch),(w*.20,h*.52+arch*.35),(w*.30,h*.45),(w*.30,-h*.2)],60)])).buffer(.02).buffer(-.02)
    o=o.simplify(.0022); i=o.buffer(-fr,join_style=2).buffer(-.012).buffer(.012,quad_segs=3); M=T(x,y,z,rx=rx); return [p.at(M) for p in board(o.difference(i.buffer(-.004)),t,.018,0,col,along='x',c=0,h=.09,paint=wood(.8,4),back=True)+board(i.buffer(.004),t*.55,.004,-.004,inn,along='x',c=0,paint=wood(.9,6),back=True)]
def lantern(s=1.,col='#fbeecb',h=.27,r=.125):      # 종이 등: 옆 주름, 위아래 검은 테. 매다는 점이 (0,0,0)
    y0=-.075*s-h*s; pr=[(r*s*math.sin(math.acos(np.clip(1-2*t,-1,1)))**.62*.98+.012*s,y0+h*s*t) for t in np.linspace(.055,.945,21)]; g=glow('#fff8dd','#f3cf8d',1.25,(0,y0+h*s*.52,r*s*.35),(r*s*1.15,h*s*.62,r*s*1.05))
    def pt(c): q=((c.P[...,1]-y0)/(h*s)*8.5)%1; v=g(c); e=np.exp(-((q-.5)/.12)**2); return v*(1-.13*e[...,None]*np.array([.6,1.,1.5]))+8*np.exp(-((q-.0)/.2)**2)[...,None]
    P=[lathe(pr,nr=22,col=col,kind='lamp',paint=pt,bump=lambda a,t:1+.012*np.cos(t*2*pi*8.5*.89))]; cap=lambda y,up:lathe([(0,y),(.052*s,y),(.056*s,y+.006*s),(.056*s,y+.024*s),(.050*s,y+.030*s),(0,y+.030*s)],nr=16,col='#6b4a38',kind='wood')
    P+=[cap(y0-.012*s,0),cap(y0+h*s-.018*s,1),rod([(.022*s*math.sin(a),-.028*s+.030*s*math.cos(a),0) for a in np.linspace(-2.6,2.6,13)],.0062*s,'#6b4a38','metal',nr=6,up=(0,0,1)),rod([(0,y0-.012*s,0),(0,y0-.030*s,0)],[.020*s,.014*s],'#6b4a38',nr=8,up=(1,0,0))]; return P
def shift(L,*M): return [p.at(*[m@q for m in M for q in p.M]) for p in L]
def stall(name,col,lite,fp,bp,inn='#a8754c'):      # 노점 하나. col 벽과 지붕, lite 줄무늬, fp bp 앞뒤 기둥 색
    I=Item(name); X,Zf,Zb,E,R=.470,.340,-.340,.915,1.315; wp=wood(.6,2)
    for sx in (-1,1):
        I.add(beam((sx*X,0,Zf),(sx*X,E+.02,Zf),.095,.095,.014,fp,up=(0,0,1),mid=2,paint=w3),beam((sx*X,0,Zb),(sx*X,E+.02,Zb),.095,.095,.014,bp,up=(0,0,1),mid=2,paint=w3))
        g=sg.Polygon([(Zb+.03,.012),(Zf-.03,.012),(Zf-.03,E),(0,R-.035),(Zb+.03,E)]); I.add(*[p.at(T(sx*(X-.008),0,0,ry=90*sx)) for p in planks(sa.scale(g,-sx,1,origin=(0,0)) if sx<0 else g,.098,.040,'y',.007,3+sx,.03,0,col,paint=wp,r=.007,c=.005,lo=1,back=True)])
        I.add(beam((sx*(X+.004),E-.028,Zb-.04),(sx*(X+.004),E-.028,Zf+.04),.075,.070,.012,BR2,mid=2,paint=w3),beam((sx*(X+.010),E,0),(sx*(X+.010),R-.05,0),.060,.050,.010,BR2,up=(0,0,1),paint=w3))
        I.add(rod([(sx*X,.640,Zf+.045),(sx*X,.715,Zf+.070),(sx*X,.775,Zf+.125),(sx*X,.815,Zf+.205)],[.026,.028,.026],BR2,n=7,nr=9,paint=w3,up=(1,0,0)))
    I.add(board(rc(-X+.03,.014,X-.03,.40),.02,.002,Zf-.035,np.array(hexc(col))*.55,'wood',c=0)[0]); I.add(*planks(rc(-X+.035,.014,X-.035,.405),.092,.044,'y',.007,5,.03,Zf-.004,col,paint=wp,r=.007,c=.005,lo=1))
    I.add(*planks(rc(-X+.035,.40,X-.035,E),.105,.034,'x',.007,7,.05,Zf-.150,inn,paint=wood(1.,5),r=.007,c=.005,lo=1),board(rc(-X+.03,.40,X-.03,E),.02,.002,Zf-.175,'#7d5236','wood',c=0)[0])
    I.add(*planks(rc(-X+.035,.05,X-.035,E),.14,.034,'y',.007,9,.03,-Zb-.004,col,paint=wp,r=.007,c=.005,lo=1).__class__([p.at(T(0,0,0,ry=180)) for p in planks(rc(-X+.035,.05,X-.035,E),.14,.034,'y',.007,9,.03,-Zb-.004,col,paint=wp,r=.007,c=.005,lo=1)]))
    I.add(box((0,.432,Zf+.085),(1.045,.062,.300),.022,BR2,paint=wood(1.1,9)),box((0,E-.030,Zf),(.86,.070,.070),.012,BR2,paint=w3))
    # 지붕: 뒤쪽은 반듯한 판, 앞쪽은 아래가 줄무늬 차양
    W=1.16; f=flute(W,[(-.02,R+.028),(.05,R+.020),(.30,R-.170),(.575,R-.400)],8,col,lite,.50,.072,.030,.050); b=flute(W,[(-.02,R+.028),(.05,R+.020),(.30,R-.170),(.500,R-.340)],8,col,col,1.,.0,.0,.050,9,3); I.add(f,b.at(T(0,0,0,ry=180)))
    I.add(*sign(.660,.262,.335,R-.105,0,-9)); I.add(box((0,R-.190,.290),(.10,.07,.09),.012,BR2).at(T(-.2),T(.2))); return I
def ShopM():      # 생선 가게: 두 기둥과 가로대, 줄무늬 차양, 아치 간판, 진열대와 기운 쟁반 셋, 양옆 종이 등
    I=Item('ShopM'); X=.965; Y=1.80
    for sx in (-1,1):
        I.add(Part(loft([(sx*X,0,.10),(sx*X,.05,.10),(sx*X,1.0,.10),(sx*X,1.86,.10),(sx*X,1.925,.10)],rrect(.155,.155,.045,3)[None]*np.array([1.05,1.03,1.,1.,.93])[:,None,None],(0,0,1),.25),BR,'wood',(0,1),paint=wood(1.,6)))
        I.add(beam((sx*X,0,-.46),(sx*X,1.52,-.46),.12,.12,.03,BR,up=(0,0,1),mid=2,paint=wood(1.,4)),beam((sx*X,1.46,-.50),(sx*X,1.46,.62),.085,.085,.02,BR,mid=2,paint=w3))
        I.add(rod([(sx*(X-.02),1.500,.10),(sx*(X+.455),1.500,.10)],.034,BR,n=5,nr=11,paint=wood(1.,3),cap=.5),*[p.at(T(sx*(X+.360),1.462,.10)) for p in lantern(1.12)])
    I.add(rod([(-1.225,Y,.10),(-.6,Y,.10),(0,Y,.10),(.6,Y,.10),(1.225,Y,.10)],.066,BR2,n=11,nr=15,paint=wood(1.,6),cap=.35),beam((-X,1.50,-.46),(X,1.50,-.46),.09,.09,.02,BR,mid=3,paint=w3))
    I.add(flute(2.10,[(.13,Y+.035),(.22,Y+.030),(.55,Y-.235),(.80,Y-.470)],9,'#86c2bd','#f8efdc',0.,.105,.045,.040,91,6))
    b=flute(2.10,[(-.07,Y+.035),(-.16,Y+.030),(-.40,Y-.180),(-.60,Y-.330)],9,'#86c2bd','#f8efdc',0.,.0,.0,.040,37,3); I.add(b)
    I.add(*sign(1.300,.400,.455,Y+.030,0,-3,.135,.080,.050),beam((0,Y-.02,.10),(0,Y+.0,.44),.06,.06,.01,BR,paint=w3).at(T(-.4),T(.4)))
    # 진열대
    I.add(*planks(rc(-.86,.012,.86,.345),.172,.050,'y',.008,4,.05,.500,BR,paint=wood(1.,4),r=.010,c=.007,lo=1),*[p.at(T(sx*.86,0,.20,ry=90*sx)) for sx in (-1,1) for p in planks(rc(-.30,.012,.30,.345),.15,.050,'y',.008,6,.05,0,BR,paint=wood(1.,4),r=.010,c=.007,lo=1)])
    I.add(box((0,.382,.255),(1.905,.082,.690),.034,BR2,paint=wood(1.1,12)),box((0,.17,.20),(1.68,.30,.50),.01,'#6d4630',paint=plain))
    for x in (-.565,0,.565):
        M=T(x,.565,.215,rx=36); w,d=.485,.360; I.add(*[p.at(M@T(rx=-90)) for p in board(rc(-w/2,-d/2,w/2,d/2).buffer(-.03).buffer(.03,quad_segs=4).difference(rc(-w/2+.042,-d/2+.042,w/2-.042,d/2-.042).buffer(-.015).buffer(.015,quad_segs=2)).simplify(.001),.115,.016,.0,BR2,along='x',c=0,h=9,paint=wood(.9,3))],*[p.at(M@T(0,-.020,0,rx=-90)) for p in planks(rc(-w/2+.03,-d/2+.03,w/2-.03,d/2-.03),.105,.02,'x',.006,int(x*10)+9,.05,-.02,DKB,paint=wood(1.,4),r=.004,c=.003,lo=1)],*[box((0,0,0),(.045,.16,.05),.01,BR,ax=1,paint=w3).at(T(x+q,.485,.075)) for q in (-.17,.17)])
    return I
def bx(c,s,r,col,along='x',M=None,**k): return [p.at((np.eye(4) if M is None else M)@T(*c)) for p in board(rc(-s[0]/2,-s[1]/2,s[0]/2,s[1]/2),s[2],r,0,col,along=along,c=r,lo=1,back=True,**k)]      # 면이 적은 각재
def crate(name,w=.36,h=.30,d=.34,cross=True,seed=1,open_=False):      # 나무 상자: 모서리 틀, 가로 널, 엇댄 대
    I=Item(name); e=.040; c1,c2=BRL,'#c08f5e'; I.add(*[p for sx in (-1,1) for sz in (-1,1) for p in bx((sx*(w/2-e/2),h/2,sz*(d/2-e/2)),(e,h,e),.007,c2,'y',paint=w3)])
    for ry,W,D in ((0,w,d),(90,d,w),(180,w,d),(270,d,w)):
        M=T(0,0,0,ry=ry); ys=[.004,h*.345,h*.665,h-.004]; 
        if open_: L=[board(rc(-W/2+.012,y0,W/2-.012,y0+h*.225),.020,.005,D/2-.020,c1,along='x',c=.006,paint=wood(1.,3),back=True,lo=1) for y0 in (.012,h*.375,h*.755)]
        else: L=[planks(rc(-W/2+.02,.006,W/2-.02,h-.006),h/3,.018,'x',.006,seed+ry,.05,D/2-.022,'#bb8a5b',paint=wood(1.,3),r=.004,c=.004,lo=1)]
        for l in L: I.add(*[p.at(M) for p in l])
        I.add(*[p for y in ((e/2+.002,h-e/2-.002) if not open_ else ()) for p in bx((0,y,D/2-.010),(W-e*1.5,e,.022),.006,c1,M=M,paint=w3)])
        if cross and ry in (0,90,180,270): a=math.atan2(h-2*e,W-2*e); I.add(*bx((0,0,D/2-.012),(math.hypot(h-2*e,W-2*e)+.01,.034,.018),.005,c1,M=M@T(0,h/2,0,rz=math.degrees(a)*(1 if ry%180==0 else -1)),paint=w3))
    if open_: I.add(*[p.at(T(0,.030,0,rx=-90)) for p in planks(rc(-w/2+.02,-d/2+.02,w/2-.02,d/2-.02),.09,.016,'x',.006,seed,.05,0,'#9c6c45',paint=wood(1.,3),r=.003,c=.003,lo=1)])
    else: I.add(*[p.at(T(0,h-.022,0,rx=-90)) for p in planks(rc(-w/2+.03,-d/2+.03,w/2-.03,d/2-.03),.075,.016,'x',.006,seed+4,.05,0,'#a97a50',paint=wood(1.,3),r=.003,c=.003,lo=1)],*[p for z in (d/2-.020,-d/2+.020) for p in bx((0,h-.012,z),(w-.004,.026,.040),.007,c1,paint=w3)],*[p for x in (w/2-.020,-w/2+.020) for p in bx((0,0,0),(d-.004,.026,.040),.007,c1,M=T(x,h-.012,0,ry=90),paint=w3)])
    return I
def Bask():
    I=Item('Bask'); hb=.036; pr=[(.118,0),(.132,.012),(.146,.07),(.158,.14),(.168,.21),(.176,.265)]; I.add(surf_(pr,54,20,weave(13,hb,.011),'#d9b27c',lambda sy:wicker(13,hb,sy),den=1.),lathe([(.172,.262),(.152,.22),(.139,.12),(.121,.03),(.06,.027),(0,.026)],nr=26,col='#a57a4c',kind='wood'))
    a=np.linspace(pi,3*pi,49); I.add(*twist(np.stack([np.sin(a)*.174,np.full(49,.268),np.cos(a)*.174],-1),.0115,.0135,9,3,'#dcb680',up=(0,1,.001),nr=6,closed=True))
    for s in (1,-1): q=np.linspace(-1.15,1.15,17); I.add(Part(loft(np.stack([s*.182+.008*s*np.cos(q),.262+.062*np.cos(q),.066*np.sin(q)],-1),circ(.0115,8),(1,0,.001),.4),'#dcb680','wood',(0,1),paint=w3))
    return I
def wraps(y,r=.058): return [rope([(r*math.cos(q),y+dy+.012*q/(2*pi),r*math.sin(q)) for q in np.linspace(0,2*pi,17)],.0135,0,'#dfc49a',closed=True) for dy in (-.014,.012)]
def postm(I,h,r=.056): I.add(lathe([(0,-.05),(r*1.02,-.05),(r*1.03,.03),(r,h*.5),(r*.99,h-.022),(r*.93,h-.006),(r*.80,h),(0,h+.001)],nr=18,col=BR,kind='wood',paint=lambda c:.60+grain(c,(3,40),.035)+.13*sm(h-.012,h-.002,c.P[...,1])-.10*np.exp(-((np.sin(np.arctan2(c.P[...,0],c.P[...,2])*5+np.sin(c.P[...,1]*7))+1)/.10)**2)*(c.P[...,1]<h-.02))); return I
def PostM(): return postm(Item('PostM'),.500).add(*wraps(.385))
def PostR(): I=postm(Item('PostR'),.660); I.add(*wraps(.385),rod([(-.02,.565,0),(.06,.567,0),(.215,.572,0)],[.036,.033,.031],BR2,n=6,nr=11,paint=wood(1.,3),cap=.5)); return I.add(*[p.at(T(.158,.538,0)) for p in lantern(.88)])
def Rope1(): x=np.linspace(0,1,27); return Item('Rope1').add(rope(np.stack([x,.385-.125*(1-(2*x-1)**2),0*x],-1),.0165,0,'#dfc49a',tw=11,nr=8))
def Deck():      # 둥근 나무 발판과 세 기둥(계단 한 칸). 윗면 y=0
    I=Item('DeckR'); o=sg.Polygon([tuple(p) for p in poly([(-.50,-.05),(-.36,-.30),(0,-.37),(.36,-.30),(.50,-.05),(.40,.26),(0,.35),(-.40,.26)],60)]); I.add(*[p.at(T(0,-.048,0,rx=-90)) for p in planks(o,.108,.096,'x',.008,3,.05,0,BR2,paint=wood(1.1,5),r=.024,c=.004,back=True,h=.09)])
    for x,z,h in ((-.44,.20,.10),(.43,.22,.16),(.02,-.36,.12)): I.add(lathe([(.080,-1.35),(.083,-.6),(.081,h-.03),(.075,h-.006),(.062,h),(0,h+.001)],(x,0,z),16,BR,'wood',paint=lambda c,h=h:.60+grain(c,(3,40),.035)+.12*sm(h-.012,h-.002,c.P[...,1])))
    return I
ALL=[lambda:stall('StallR','#e58f7e','#f6d3b8',BR2,BR2),lambda:stall('StallM','#93c7ac','#c3e2cd','#93c7ac',BR2),lambda:stall('StallC','#f3dfb0','#fdf5dd','#efdcb2','#efdcb2'),lambda:stall('StallP','#f0a3a3','#fbe0d3','#f0a3a3',BR2),ShopM,lambda:crate('Crate1'),lambda:crate('Crate2',.38,.24,.30,False,3,True),lambda:crate('Crate3',.32,.26,.30,False,5,True),Bask,PostM,PostR,Rope1,Deck]
if __name__=='__main__':
    A=[f() for f in ALL]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_stall' if not W_ else 'fine_test',2048,2048,den=330)
