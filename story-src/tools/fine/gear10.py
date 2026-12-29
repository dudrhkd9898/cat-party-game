# 등불 책방 안의 물건(받은 그림 24, 2026-12-29): 벽을 따라 휜 책장 셋, 사다리, 둥근 탁자, 큰 책, 방석 여섯, 책 더미, 둥근 돌창. 앞 = +z. 책장은 방 가운데가 (0,0). python3 gear10.py [이름,이름] → fine_shelf
from gear9 import *
SH='#bd8450'; SHD='#8a5833'; BC_=['#8d7da8','#da8a80','#dcb768','#7fa6a0','#93a873','#b489a6','#e2caa2','#6f9ba9','#cf7f74']; R1,D1,H1=3.86,.44,2.14; pol=lambda a,r,y=0.:np.array([r*math.sin(a),y,-r*math.cos(a)])
def arcbar(a0,a1,r,w,h,rr,y,col,n=9,**k): return Part(loft(np.stack([pol(a,r,y) for a in np.linspace(a0,a1,n)]),rrect(w,h,rr),(0,1,.001),0),col,'wood',(0,1),paint=wood(1.,5),**k)
def ushape(w,h,d,r):      # 책의 앞(책등)과 두 옆, 위. 앞면 가운데 바닥이 (0,0,0)
    e=.0015; x=[(-w/2,-d),(-w/2,-r-e*2),(-w/2,-r),(-w/2+r*.30,-r*.30),(-w/2+r,0),(-w/2+r+e,0),(w/2-r-e,0),(w/2-r,0),(w/2-r*.30,-r*.30),(w/2,-r),(w/2,-r-e*2),(w/2,-d)]; return np.array([[(a,y,b) for a,b in x] for y in (0,h-.004,h)]),np.array([[(np.sign(a)*max(abs(a)-.004,0),h+.0005,b-.003*(b>-d*.9)) for a,b in x],[(0,h+.0005,b) for a,b in x]])
def bookv(w,h,d,col,M,seed):      # 세운 책
    q=N(seed); A,B=ushape(w,h,d,min(.014,w*.3)); bd=q.random()<.55; y0,y1=h*q.uniform(.10,.16),h*q.uniform(.80,.88); sp=lambda c:.62+.035*np.sin(c.P[...,1]*40+seed)-.0+(.17*(np.exp(-((c.P[...,1]-y0)/.006)**2)+np.exp(-((c.P[...,1]-y1)/.006)**2)) if bd else 0)*(c.P[...,2]>-.02)-.12*sm(.55,1.,np.abs(c.P[...,0])/(w/2))*(c.P[...,2]>-.02)
    return [Part(A,col,'cloth',(0,0),paint=sp,out=np.broadcast_to([0,0,1.],A.shape)*1+A*np.array([8,0,0]),den=.62).at(M),Part(B,col,'cloth',(0,0),paint=lambda c:.74,out=np.broadcast_to([0,1.,0],B.shape),den=.4).at(M)] if 0 else [Part(A,col,'cloth',(0,0),paint=sp,out=A*np.array([8,0,0])+np.array([0,0,1.]),den=.62).at(M),Part(B,col,'cloth',(0,0),paint=lambda c:np.full(c.a.shape,.74),out=np.broadcast_to([0,1.,0],B.shape),den=.4).at(M)]
def shelf(name,seed,ang=14.6):
    I=Item(name); q=N(seed); A=math.radians(ang); rf=R1-D1; P=3; pw=.115; ap=pw/rf
    I.add(Part(np.array([[pol(a,R1-.03,y) for a in np.linspace(-A,A,10)] for y in (.05,H1*.5,H1-.05)]),SHD,'wood',(0,0),paint=lambda c:.40+grain(c,(3,40),.03),out=np.array([[-pol(a,1.) for a in np.linspace(-A,A,10)]]*3)))
    LV=[.125,.605,1.085,1.560]; I.add(arcbar(-A,A,R1-D1/2+.004,D1-.012,.125,.022,.062,SH),arcbar(-A,A,R1-D1/2-.010,D1+.035,.150,.034,H1-.070,SH,11)); I.add(*[arcbar(-A,A,R1-D1/2+.008,D1-.035,.050,.013,y-.025,SH) for y in LV[1:]])
    for s in (-1,1): a=s*(A-ap*.5); I.add(box((0,0,0),(pw,H1+.012,D1+.060),.030,SH,ax=1,paint=wood(1.1,6)).at(T(*pol(a,R1-D1/2-.012,H1/2),ry=-math.degrees(a))))
    k=0; top=LV[1:]+[H1-.145]
    for i,(y,yt) in enumerate(zip(LV,top)):      # 칸마다: 세운 책 묶음, 기댄 책, 눕힌 책 더미
        a=-A+ap*1.0+.012; e=A-ap*1.0-.012; H=yt-.05-y if i<3 else yt-y; mode=q.permutation(4); st=int(q.integers(0,3)); g=0
        while a<e-.012:
            r=rf+.045+q.uniform(-.010,.016); left=(e-a)*r; kind='v' if g%5<3 or left<.30 else ('s' if (g+st)%2 else 'l')
            if kind=='v':
                for _ in range(int(q.integers(2,5))):
                    w=q.uniform(.052,.086); h=H*q.uniform(.68,.90); 
                    if (e-a)*r<w+.004: a=e; break
                    c=a+w/2/r; I.add(bookv(w-.004,h,.24,BC_[int(q.integers(0,9))],T(*pol(c,r,y),ry=-math.degrees(c)),seed*100+k)); k+=1; a+=w/r
            elif kind=='l':
                w=q.uniform(.06,.08); h=H*q.uniform(.66,.76); t=q.uniform(12,19)*(1 if q.random()<.5 else -1); sp=(w*math.cos(math.radians(abs(t)))+h*math.sin(math.radians(abs(t))))+.012
                if left<sp: g+=1; continue
                c=a+(sp-.004-w/2*math.cos(math.radians(abs(t))) if t<0 else w/2*math.cos(math.radians(abs(t)))+.004)/r if t>0 else a+(sp-w/2*math.cos(math.radians(abs(t)))-.004)/r
                lean=T(*pol(c,r,y+w/2*math.sin(math.radians(abs(t)))),ry=-math.degrees(c))@T(rz=-t); I.add(bookv(w-.004,h,.24,BC_[int(q.integers(0,9))],lean,seed*100+k)); k+=1; a+=(sp+.004)/r
            else:
                L=q.uniform(.24,.29); 
                if left<L+.01: g+=1; continue
                yy=y; c=a+(L/2+.006)/r
                for _ in range(int(q.integers(2,4))):
                    t=q.uniform(.066,.090); 
                    if yy+t>yt-.07: break
                    l=L*q.uniform(.86,1.); I.add(bookv(t-.003,l,.24,BC_[int(q.integers(0,9))],T(*pol(c,r,yy+t/2),ry=-math.degrees(c)+q.uniform(-4,4))@T(l/2*0,0,0)@T(rz=90)@T(0,-l/2,0),seed*100+k)); k+=1; yy+=t
                a+=(L+.014)/r
            g+=1
    return I
def LadderB():      # 앞이 +z, 뒤로 기댐. 바닥 가운데 (0,0,0)
    I=Item('LadderB'); L=1.72; M=T(rx=-13); f=lambda y:.225-.035*y/L
    for s in (-1,1): I.add(rod([(s*f(0),0,0),(s*f(L*.5),L*.5,0),(s*f(L),L,0)],[.052,.049,.047],'#c98f56',n=6,nr=11,paint=wood(1.1,4),cap=.7).at(M))
    I.add(*[rod([(-f(y),y,0),(f(y),y,0)],.030,'#c08650',nr=9,paint=w3,cap=0).at(M) for y in (.22,.55,.88,1.21,1.52)]); return I
def TableR():
    I=Item('TableR'); c='#cf9b63'; o=circ(.74,44); I.add(*[p.at(T(0,.322,0,ry=16)@T(rx=-90)) for p in planks(sg.Polygon(o[:-1]),.247,.086,along='y',gap=.004,seed=4,tint=.045,col=c,r=.030,c=.014,h=.13,paint=wood(1.2,8),back=True)])
    for i in range(4): a=math.radians(45+i*90+16); I.add(lathe([(0,0),(.066,0),(.074,.010),(.076,.15),(.076,.285)],(.50*math.sin(a),0,.50*math.cos(a)),18,'#c08650','wood',paint=lambda c:.60+grain(c,(3,40),.035)))
    return I
def BookB():      # 탁자 위의 큰 펼친 책. 바닥 가운데 (0,0,0)
    I=Item('BookB'); W,D=.475,.66; cv='#a5654c'
    for s in (1,-1): I.add(*[p.at(T(0,.012,0,rx=-90)) for p in board(rc(*(sorted((s*.012,s*(W+.030)))[0],-D/2-.026,sorted((s*.012,s*(W+.030)))[1],D/2+.026)),.020,.008,0,cv,'cloth',along='y',c=.020,paint=felt(.02),back=True)])
    I.add(rod([(0,.016,-D/2-.022),(0,.016,D/2+.022)],.030,cv,'cloth',nr=10,cap=.3,paint=felt(.02)))
    for s in (1,-1):
        n=15; x=np.linspace(0,1,n); top=.040+.085*np.sin(np.clip(.16+x*.98,0,1)*pi*.86)**.9*(1-.30*x); top[0]=.052; Z_=[-D/2,-D/2+.001,-D/2+.006,-D/4,D/4,D/2-.006,D/2-.001,D/2]
        P=np.array([np.stack([s*x*W,top-(.004 if k in (0,7) else 0),np.full(n,z)],-1) for k,z in enumerate(Z_)]); ln=lambda c:.72-.20*np.exp(-(c.P[...,0]/.045)**2)+.018*np.sin(c.P[...,0]*16)-.05*np.exp(-((W-np.abs(c.P[...,0]))/.012)**2); I.add(Part(P,'#f3e6cd','cloth',(0,0),out=np.broadcast_to([0,1.,0],P.shape),paint=ln))
        pg=lambda c:.60+.075*np.sign(np.sin(c.P[...,1]*620+3*np.sin(c.P[...,0]*4)))+.03*np.sin(c.P[...,1]*230); m=4; ys=np.linspace(0,1,m)
        for z,sg_ in ((D/2,1),(-D/2,-1)): I.add(Part(np.array([np.stack([s*x*W*(1-.012*(1-v)),.022+(top-.026)*v,np.full(n,z+sg_*.006*math.sin(v*pi))],-1) for v in ys]),'#e6d3b0','cloth',(0,0),out=np.broadcast_to([0,0,float(sg_)],(m,n,3)),paint=pg))
        I.add(Part(np.array([[(s*(W+.010*math.sin(v*pi)),.022+(top[-1]-.022)*v,z) for z in np.linspace(-D/2,D/2,5)] for v in ys]),'#e6d3b0','cloth',(0,0),out=np.broadcast_to([float(s),0,0],(m,5,3)),paint=pg))
    return I
CUSH=[('#ecc09c',(0,0)),('#e08c82',(0,0)),('#7fb9c4',(0,0)),('#ead17f',(0,0)),('#92b183',(0,0)),('#abaccd',(0,0))]
def Cush(i):      # 귀가 뾰족한 도톰한 방석. 가운데가 단추로 눌림
    I=Item(f'Cush{i+1}'); n=13; t=np.linspace(-1,1,n); t=np.sign(t)*np.abs(t)**.86; U,V=np.meshgrid(t,t,indexing='ij'); a=.275; k=lambda u,v:a*u*(1-.150*(1-np.abs(v)**2.2)*np.abs(u)**2.6); X,Z_=k(U,V),k(V,U); rim=np.clip((1-np.abs(U)**3.2)*(1-np.abs(V)**3.2),0,1); r2=X**2+Z_**2; q=N(i); w=.006*np.sin(np.arctan2(Z_,X)*8+i)*np.exp(-((np.sqrt(r2)-.11)/.06)**2)
    top=.075+.115*rim**.40-.050*np.exp(-r2/.0028)-.014*np.exp(-r2/.018)+w*(rim>.05); bot=.075-.075*rim**.36; c=CUSH[i][0]; st=lambda c_:felt(.030)(c_)-.13*np.exp(-(np.hypot(c_.P[...,0],c_.P[...,2])/.045)**2)+.05*np.sin(np.arctan2(c_.P[...,2],c_.P[...,0])*8+i)*np.exp(-((np.hypot(c_.P[...,0],c_.P[...,2])-.11)/.06)**2)
    I.add(Part(np.stack([X,top,Z_],-1),c,'cloth',(0,0),out=np.broadcast_to([0,1.,0],(n,n,3)),paint=st),Part(np.stack([X,bot,Z_],-1)[::2,::2],c,'cloth',(0,0),out=np.broadcast_to([0,-1.,0],(7,7,3)),paint=felt(.02),den=.5),ell((0,.150,0),(.021,.011,.021),c,'cloth',6,12)); I.add(rod([(float(k(np.float64(u),np.float64(v))),.075,float(k(np.float64(v),np.float64(u)))) for u,v in [(x,-1) for x in np.linspace(-1,1,9)]+[(1,x) for x in np.linspace(-1,1,9)[1:]]+[(x,1) for x in np.linspace(1,-1,9)[1:]]+[(-1,x) for x in np.linspace(1,-1,9)[1:]]],.0065,c,'cloth',nr=6,cap=0,paint=lambda c_:np.full(c_.a.shape,.52))); return I
def bookl(w,d,t,col,M):      # 눕힌 책: 책등이 -x, 속지가 앞(+z)과 오른쪽에서 보임. 바닥 가운데 (0,0,0)
    h=.013; r=t*.42; A=np.linspace(pi/2,3*pi/2,6); L=sg.LineString([(w/2,t-h/2),(-w/2+r,t-h/2)]+[(-w/2+r+(r)*math.cos(a),t/2+(t/2-h/2)*math.sin(a)) for a in A[1:-1]]+[(-w/2+r,h/2),(w/2,h/2)]).buffer(h/2,cap_style='flat',quad_segs=2); o=board(L,d,.004,0,col,'cloth',lo=1,c=0,paint=felt(.02),back=True); pg=lambda c:.60+.07*np.sign(np.sin(c.P[...,1]*520)); return [p.at(M) for p in o]+[p.at(M@T(.004,t/2,0)) for p in board(rc(-w/2+r*.42,-t/2+h,w/2-.016,t/2-h),d-.030,.003,0,'#ecdcbc','cloth',lo=1,c=.0,paint=pg,edge=pg)]
def Stack(name,L): 
    I=Item(name); y=0
    for w,d,t,c,x,z,ry in L: I.add(*bookl(w,d,t,c,T(x,y,z,ry=ry))); y+=t+.001
    return I
def WinR(r0=.62,r1=.88,D=.40):      # 둥근 돌창: 가운데가 (0,0,0), 뒤는 노을빛
    I=Item('WinR'); q=N(8); e=np.cumsum(np.r_[0,q.uniform(.86,1.16,15)]); e=e/e[-1]*360+4; ST=['#a58993','#98808c','#b39aa0','#a08590']
    for i,(a,b) in enumerate(zip(e,e[1:])): I.add(*board(arcst(r0*q.uniform(.985,1.01),r1*q.uniform(.98,1.03),a,b,.008,5),D+q.uniform(-.02,.03),.050,0,ST[i%4],'clay',c=.026,h=.15,paint=rockp,edge=rockp,back=False))
    g=lambda c:(lambda t:np.stack([255-6*t,246-44*t,222-66*t],-1))(np.clip(.5-.62*(c.P[...,1]*.8-c.P[...,0]*.5),0,1)); I.add(slab(circ(r0+.05,36),.02,(0,0,-.03),'#ffe2bd','lamp',.4,cen=(0,0),rings=3,plane='xy',back=False,ao=0,paint=g)); return I
def Knot(): I=Item('Knot'); I.add(ell((0,0,.03),(.052,.050,.046),'#d8bc92','cloth',7,12,f=lambda D:1+.10*np.sin(np.arctan2(D[...,1],D[...,0])*3+D[...,2]*4)),rope([(.050*math.cos(a),.050*math.sin(a),.03+.01*math.sin(2*a)) for a in np.linspace(0,2*pi,13)],.016,0,'#dcc199',closed=True)); return I
def Dais():      # 맷돌을 올리는 둥근 나무 단. 윗면 y=.10
    I=Item('Dais'); o=circ(1.02,48); I.add(*[p.at(T(0,.041,0,ry=-24)@T(rx=-90)) for p in planks(sg.Polygon(o[:-1]),.292,.088,along='y',gap=.004,seed=6,tint=.045,col='#b98352',r=.022,c=.012,h=.2,paint=wood(1.1,7),back=False)]); return I
BOOK=[Dais,lambda:shelf('ShelfA',3),lambda:shelf('ShelfB',8),lambda:shelf('ShelfC',21),LadderB,TableR,BookB,*[lambda i=i:Cush(i) for i in range(6)],lambda:Stack('StackA',[(.42,.31,.100,'#a08fb6',0,0,4),(.40,.29,.094,'#d99089',-.012,.006,-5),(.37,.27,.090,'#97a98a',.010,-.004,7)]),lambda:Stack('StackB',[(.42,.31,.100,'#dc9488',0,0,-8),(.40,.30,.096,'#dcc27c',.006,.004,6),(.38,.28,.092,'#a893c0',-.006,0,-4)]),lambda:Stack('StackC',[(.42,.30,.096,'#93b8a8',0,0,9),(.40,.29,.092,'#e59a8a',.006,.004,-3)]),WinR,Knot]
if __name__=='__main__':
    A=[f() for f in BOOK]; W_=sys.argv[1].split(',') if len(sys.argv)>1 else None; bake([i for i in A if not W_ or i.name in W_],'fine_shelf' if not W_ else 'fine_test',2048,2048,den=330)
