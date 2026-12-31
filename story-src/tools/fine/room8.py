# 새 텐트 여덟의 안(받은 그림 41, 2026-12-31). 바닥 윗면이 y=0, 한 칸 .42m. 뒷벽은 높고 옆벽은 앞으로 올수록 낮아져 화면을 가리지 않음
# python3 room8.py 이름,이름 → fine_test · python3 room8.py all [번호…] → fine_t4 ~ fine_t11 (텐트마다 바깥과 안을 한 묶음으로)
from tent8 import *
C_=.42; P5=lambda x,y,**k:pick('41',x,y,**k); h5=lambda x,y,**k:hx(P5(x,y,**k))
def dims(w,d): W,D=w*C_,d*C_; return W,D,W/2+.045,D/2+.050
def slope(H,h1,b,D,pw=1.55): return lambda z:h1+(H-h1)*(1-np.clip((np.asarray(z,float)+b)/(D/2+b),0,1))**pw      # 옆벽의 윗선
def sec_(H,t,r,m): a=np.radians([22,45,68,90]); return np.array([(0,y) for y in np.linspace(0,H-r,m)]+[(r-r*math.cos(q),H-r+r*math.sin(q)) for q in a]+[(t-r+r*math.sin(q),H-r+r*math.cos(q)) for q in np.r_[0,a]]+[(t,H-.13)])
def wall(at,L,Hf,col,kind,paint,t=.075,r=.030,m=11,rel=None,cap=(),ys=None,**k):      # at(s, 바깥, 높이) → 점. L 은 벽을 따라가는 자리들
    P=[];O=[]
    for s in L:
        H=float(Hf(s)); q=sec_(H,t,r,m) if ys is None else np.r_[[(0,y*(H-r)) for y in ys],sec_(H,t,r,2)[2:]]; o=q[:,0].copy(); n0=m if ys is None else len(ys)
        if rel is not None: o[:n0]=o[:n0]-rel(s,q[:n0,1])
        P.append(np.stack([at(s,a,y) for a,y in zip(o,q[:,1])])); O.append(P[-1]-np.stack([at(s,t/2,min(y,H-r)) for y in q[:,1]]))
    for e in cap:      # 끝을 둥글게 막음
        s=L[e]; c=np.stack([at(s,t/2,y) for y in P[e if e==0 else -1][:,1]]); d=at(L[e]+(.02 if e else -.02),0,0)-at(L[e],0,0); A=[(P[-1] if e else P[0])*(1-q)+c*q+d*w for q,w in ((.35,.7),(.96,1.))]; B=[np.broadcast_to(d*40,A[0].shape)]*2; P=(P+A) if e else (A[::-1]+P); O=(O+B) if e else (B+O)
    return Part(np.stack(P),col,kind,(0,0),out=np.stack(O),paint=paint,**k)
def aog(p,a,b): p.aog=(a,b); return p
def back(X,b,H,col,kind,paint,n=9,t=.075,**k): return aog(wall(lambda s,o,y:A3(s,y,-b-o),np.linspace(-X-t*.55,X+t*.55,n),H if callable(H) else (lambda s:H),col,kind,paint,t=t,**k),int(X*30),34)
def side(I,X,b,D,top_,col,kind,paint,n=15,t=.075,**k): I.add(aog(wall(lambda s,o,y:A3(X+o,y,s),np.linspace(-b-.01,D/2+.045,n),top_,col,kind,paint,t=t,cap=(-1,),**k),30,26).at(T(),T(s=(-1,1,1))))
def path3(X,b,D,top_,H,rc=.10,ns=15,nb=31,over=.045):      # 왼쪽 앞 → 뒤 → 오른쪽 앞으로 이어지는 벽의 윗선
    z=np.linspace(D/2+over,-b+rc,ns); q=np.linspace(0,pi/2,7)[1:-1]; L=[(-X,float(top_(a)),a) for a in z]+[(-X+rc-rc*math.cos(a),H,-b+rc-rc*math.sin(a)) for a in q]; B=[(x,H,-b) for x in np.linspace(-X+rc,X-rc,nb)]; P=np.array(L+B+[(-x,y,zz) for x,y,zz in L[::-1]]); g=gaussian_filter(P[:,1],1.2,mode='nearest'); P[:,1]=g; return P
def gridf(P): nu,nw=P.shape[:2]; return lambda a,t:np.stack([map_coordinates(P[...,i],[np.clip(np.atleast_1d(a),0,1)*(nu-1),np.clip(np.atleast_1d(t),0,1)*(nw-1)],order=1) for i in range(3)],-1)
def frame(I,W,D,col,kind='wood',paint=None,w=.085,h=.085,y=-.022,r=.018,base='#a98f68'):      # 바닥 둘레의 턱
    p=paint or wood(1.,6); I.add(box((0,-.030,0),(W+.02,.03,D+.02),.004,base,'clay',den=.12,ao=.2),beam((-W/2-w,y,0),(W/2+w,y,0),w,h,r,col,kind,paint=p).at(T(0,0,D/2+w/2),T(0,0,-D/2-w/2)),beam((0,y,-D/2),(0,y,D/2),w,h,r,col,kind,paint=p).at(T(-W/2-w/2),T(W/2+w/2)))
def lay(I,w,d,parts,pickf,rot=None):      # 네모칸마다 조각을 놓음. pickf(i,j) → 몇 번째, rot(i,j) → 도
    M=[[] for _ in parts]; W,D=w*C_,d*C_
    for i in range(w):
        for j in range(d): M[pickf(i,j)].append(T((i+.5)*C_-W/2,0,(j+.5)*C_-D/2,ry=rot(i,j) if rot else 0))
    for p,m in zip(parts,M):
        if m: [q.at(*m) for q in (p if isinstance(p,list) else [p])]; I.add(p)
def parquet(col,k,tint=0.,n=4,gap=.0022,bev=.008,dy=.009):      # 나무쪽 넷을 나란히 붙인 한 칸
    h=C_/2; us=np.array([-h+gap,-h+gap+bev*.6,h-gap-bev*.6,h-gap]); w=C_/n; vs=np.concatenate([[-h+i*w+gap,-h+i*w+gap+bev*.35,-h+i*w+gap+bev,-h+(i+1)*w-gap-bev,-h+(i+1)*w-gap-bev*.35,-h+(i+1)*w-gap] for i in range(n)]); yv=np.tile([-dy,-dy*.25,0,0,-dy*.25,-dy],n); yu=np.array([-dy,0,0,-dy]); P=np.stack([np.stack([u*np.ones(len(vs)),np.minimum(yv,a),vs],-1) for u,a in zip(us,yu)]); tn=np.random.default_rng(k).uniform(-.06,.06,n)
    return Part(P,col,'wood',(0,0),out=np.broadcast_to([0,1.,0],P.shape),ao=0,paint=lambda c:(lambda i:.62+tint+tn[np.clip(i,0,n-1)]+grain(c,(2.2,70),.032,k)+.014*np.sin(c.P[...,0]*14+c.P[...,2]*60+i*2.1)-.42*sm(-.0025,-.009,c.P[...,1]))(np.floor((c.P[...,2]+h)/w).astype(int)))
def tile(col,paint,s=.4135,r=.012,h=.03,dy=.007,kind='clay',n=4,bump=None,den=1.):      # 모서리가 둥근 바닥 타일 한 장
    a=s/2; g=np.r_[-a,-a+dy*.35,-a+dy*1.1,np.linspace(-a+dy*1.1,a-dy*1.1,n+1)[1:-1],a-dy*1.1,a-dy*.35,a]; e=lambda v:np.where(np.abs(v)>a-dy*.1,-dy*1.3,np.where(np.abs(v)>a-dy*.6,-dy*.30,0)); U,V=np.meshgrid(g,g,indexing='ij'); Y=np.minimum(e(U),e(V))+(bump(U,V) if bump else 0); return Part(np.stack([U,Y,V],-1),col,kind,(0,0),out=np.broadcast_to([0,1.,0],U.shape+(3,)),paint=paint,ao=0,den=den)
def pane(R,paint,n=40,kind='lamp'): return slab(circ(R,n),.010,(0,0,.002),'#a9d5ec',kind,.3,.004,plane='xy',cen=(0,0),rings=3,back=False,ao=0,paint=paint)      # 동그란 창유리
def sky(c,x,y,top_='#8fc6e8',low='#e4f2f6',cl=1.,seed=0):      # 창밖 낮하늘. x, y 는 -1~1
    a,b=hexc(top_),hexc(low); t=np.clip(.5+.5*y,0,1)[...,None]; v=b*(1-t)+a*t; m=np.zeros(x.shape)
    for q,(cx,cy,r_) in enumerate(((-.42,-.18,.30),(-.14,-.10,.36),(.18,-.20,.30),(.50,.38,.22),(.70,.34,.24))): m=np.maximum(m,sm(r_,r_*.72,np.hypot(x-cx-seed,(y-cy)*1.5)))
    return v*(1-m[...,None]*.85*cl)+np.array([253,253,250.])*m[...,None]*.85*cl
def space(c,x,y,seed=1,top_='#27285e',low='#5b4a92'):      # 창밖 밤하늘과 별
    a,b=hexc(top_),hexc(low); n=noise(x.shape,max(8,min(x.shape)//5),seed); t=np.clip(.5-.5*y+.12*n,0,1)[...,None]; v=a*(1-t)+b*t; r=np.random.default_rng(seed)
    for _ in range(26): sx,sy,q=r.uniform(-.95,.95),r.uniform(-.95,.95),r.uniform(.012,.034); d=np.hypot(x-sx,y-sy); k=np.exp(-(d/q)**2)*r.uniform(.6,1); v=v*(1-k[...,None])+np.array([[255,250,232],[255,232,176],[206,226,255]][r.integers(3)],float)*k[...,None]
    for sx,sy,q in ((.34,.30,.13),(-.46,.10,.10)): dx,dy=np.abs(x-sx)/q,np.abs(y-sy)/q; k=np.clip(1-(dx**.55+dy**.55),0,1)**.8+np.exp(-((dx**2+dy**2)/.05)); k=np.clip(k,0,1)[...,None]; v=v*(1-k)+np.array([255,247,214.])*k
    return v
def rwin(I,M,R,r,col,kind,face,cross=None,bolts=0,bc=None,k=1.):      # 둥근 창: 테 + 유리 + 창살 + 나사
    f=lambda c:face(c,c.P[...,0]/R,c.P[...,1]/R); t=torus(R+r*.55,r,col,kind,40,12,k=k,paint=lambda c:.62+top(c,.06)+spk(c,.012,6)); M=M if isinstance(M,list) else [M]; I.add(t.at(*[m@T(0,0,.008) for m in M]),pane(R+r*.2,f).at(*M))
    if cross: I.add(rod([(-R,0,.016),(R,0,.016)],cross,col,kind,nr=8,up=(0,0,1),cap=0).at(*M),rod([(0,-R,.016),(0,R,.016)],cross,col,kind,nr=8,up=(0,0,1),cap=0).at(*M))
    if bolts: I.add(ell((0,0,0),(r*.27,r*.27,r*.20),bc or col,kind,5,9,paint=lambda c:.62+top(c,.1)).at(*[m@T((R+r*.55)*math.cos(q),(R+r*.55)*math.sin(q),.008+r*k*.95) for m in M for q in np.linspace(0,2*pi,bolts+1)[:-1]]))
on_b=lambda x,y,b,o=0.:T(x,y,-b+o)      # 뒷벽 위의 자리(앞을 봄)
on_s=lambda z,y,X,o=0.:[T(-X+o,y,z,ry=90),T(X-o,y,z,ry=-90)]      # 두 옆벽 위의 자리
def Room4():      # ① 버섯 5×4
    I=Item('Room4'); W,D,X,b=dims(5,4); H=1.13; tp=slope(H,.40,b,D); wb='#a97b50'; col=h5(180,272); lay(I,5,4,[parquet('#d9ab6c',1),parquet('#d3a263',2,.01),parquet('#e0b678',3,-.01)],lambda i,j:(i*2+j)%3,lambda i,j:90*((i+j)%2)); frame(I,W,D,wb,base='#8f6a40')
    cr='#f3e6cb'; blot=lambda c:.79+spk(c,.018,26,1)+spk(c,.012,5,2)-.10*np.max(np.stack([np.exp(-(((c.P[...,0]+c.P[...,2]*.8-x)/r)**2+((c.P[...,1]-y)/r)**2)) for x,y,r in ((-.75,.28,.028),(.32,.86,.020),(.85,.36,.026),(-.18,.34,.018),(.60,.20,.02),(-.95,.74,.022))]),0); I.add(back(X,b,H,cr,'clay',blot)); side(I,X,b,D,tp,cr,'clay',blot)
    bb=wood(1.,4); I.add(beam((-X,.034,-b+.012),(X,.034,-b+.012),.030,.070,.009,wb,paint=bb),beam((X-.012,.034,-b),(X-.012,.034,D/2+.03),.030,.070,.009,wb,paint=bb).at(T(),T(s=(-1,1,1))))
    # 버섯 갓 지붕
    pt=path3(X,b,D,tp,H,.12,17,35); s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pt,axis=0),axis=1))]; pt=np.stack([np.interp(np.linspace(0,s_[-1],121),s_,pt[:,i]) for i in range(3)],-1); s_=np.linspace(0,s_[-1],121); s_=s_-s_[-1]/2; dr=.080+.062*np.abs(np.sin(pi*(s_/.335+.5)))**.55; S_=lambda d:np.array([(-.015,-d),(-.050,-d+.008),(-.078,-d+.045),(-.088,-.020),(-.074,.038),(-.030,.076),(.035,.084),(.100,.060),(.138,.0),(.130,-.070),(.080,-.10),(.030,-.10),(-.015,-d)]); e=np.ones(121); e[0]=e[-1]=.80; rd=h5(120,150); P=loft(pt,np.stack([S_(d)*k for d,k in zip(dr,e)]),(0,1,.001),.42); I.add(Part(P,'#e2614f','clay',(0,1),out=P-np.concatenate([[pt[0]]*3,pt,[pt[-1]]*3])[:,None]-A3(0,-.02,0),paint=lambda c:.62+spk(c,.030,22,1)+spk(c,.012,4,2)+top(c,.05)-.14*np.exp(-((c.b-.02)/.03)**2)))
    g=gridf(P); L=s_[-1]*2; r=np.random.default_rng(3); us=np.arange(-L/2+.10,L/2-.05,.178)
    for k,u in enumerate(us): a=(u+L/2)/L*.952+.024; v=(.27,.40,.20,.47)[k%4]; q=(.052,.038,.034,.046,.040)[k%5]; I.add(deco(g,a,v,circ(1,18)*[q,q*.92],.010,'#f7ead0',S=(0.,.45,.8,.97,1.02),paint=lambda c:.67+spk(c,.014,8)))
    w=wood(1.,3); rwin(I,[on_b(-.56,.600,b),on_b(.56,.600,b),*on_s(-.20,.470,X)],.140,.030,'#b98c5e','wood',lambda c,x,y:sky(c,x,y),.0145); return I
def Room5():      # ② 수박 5×5
    I=Item('Room5'); W,D,X,b=dims(5,5); H=1.16; tp=slope(H,.40,b,D); pk=lambda k:tile('#f4c3c3',lambda c,k=k:.66+k+spk(c,.012,12)+.05*np.exp(-((np.maximum(np.abs(c.P[...,0]),np.abs(c.P[...,2]))-.200)/.006)**2)); lay(I,5,5,[pk(0),pk(-.03),pk(.025)],lambda i,j:(i*3+j*5+i*j)%3); gr='#6fae62'; frame(I,W,D,gr,'clay',lambda c:.62+spk(c,.014,12)+top(c,.05),base='#e2a3a6')
    R1,R2,R3,R4=tone('#ee7a6c'),tone('#f6ead6'),tone('#a5cf7f'),tone('#5f9f56')
    def fl(sx): 
        def f(c):
            s=c.P[...,0] if sx else c.P[...,2]*.9+3.; y=c.P[...,1]; w=.020*np.sin(s*5.2+.6)+.012*np.sin(s*11+2); t=.62+spk(c,.022,24,1)+spk(c,.012,5,2); m1=soft(y-.262-w,.010); m2=soft(y-.200-w*.8,.010); m3=soft(y-.135-w*.6,.008); v=ramp(t,R4)*(1-m3[...,None])+ramp(t,R3)*m3[...,None]; v=v*(1-m2[...,None])+ramp(t,R2)*m2[...,None]; blush=(.30*np.exp(-((y-.30-w)/.06)**2))[...,None]; red=ramp(t+.04*sm(.3,1.,y),R1)*(1-blush)+np.array([250,205,188.])*blush; return v*(1-m1[...,None])+red*m1[...,None]
        return f
    rel=lambda s,y:.016*sm(.20,.12,y); I.add(back(X,b,H,'#ee7a6c','clay',fl(1),n=21,m=15,rel=rel)); side(I,X,b,D,tp,'#ee7a6c','clay',fl(0),m=13,rel=rel)
    sd=poly([(0,.034),(-.017,.006),(-.019,-.012),(-.010,-.027),(0,-.030),(.010,-.027),(.019,-.012),(.017,.006)],22); pz=puffy(sd*1.25,.012,'#5d3b31',lambda c:.56+top(c,.14)+.25*np.exp(-((c.N@nrm(A3(-.4,.6,.7))-1)/.05)**2)); pz.hide=False; M=[on_b(x,y,b,.003)@T(rz=q) for x,y,q in ((-.92,.86,8),(-.70,.56,-10),(-.52,.93,-6),(-.33,.44,8),(-.20,.74,-8),(.06,.98,4),(.12,.52,-6),(.36,.80,10),(.50,.42,-10),(.66,.97,6),(.80,.64,-8),(.95,.88,8),(-.97,.40,0),(.98,.43,6))]+[m@T(0,0,.003,rz=q) for z,y,q in ((-.86,.78,6),(-.58,.50,-8),(-.38,.72,8),(-.10,.42,-6),(.12,.55,6)) for m in on_s(z,y,X)]; I.add(pz.at(*M))
    dt=ell((0,0,0),(.016,.013,.002),'#d9584c','clay',4,10,ao=0); dt.hide=False; I.add(dt.at(*[on_b(x,y,b,.001) for x,y in ((-.62,.76),(-.05,.60),(.27,.62),(.58,.60),(-.80,.70),(.87,.52),(-.40,.68))])); return I
def Room6():      # ③ 눈집 6×5
    I=Item('Room6'); W,D,X,b=dims(6,5); H=1.20; tp=slope(H,.40,b,D); ice=[(0,(112,164,206)),(.35,(158,204,234)),(.62,(194,226,246)),(1,(240,250,255))]; snow=[(0,(150,176,202)),(.35,(196,212,228)),(.62,(233,240,246)),(1,(252,254,255))]
    def pil(k): r=np.random.default_rng(k); q=r.uniform(0,6.3,4); return lambda U,V:.034*(np.clip(1-(U/.2067)**4,0,1)*np.clip(1-(V/.2067)**4,0,1))**.50-.036+.0022*(np.sin(U*24+q[0])*np.sin(V*21+q[1])+np.sin(U*13+V*17+q[2]))
    pl=lambda k:tile(snow,lambda c:.64+spk(c,.020,9)+spk(c,.018,1.6,2)-.22*sm(.188,.207,np.maximum(np.abs(c.P[...,0]),np.abs(c.P[...,2]))),n=6,dy=.010,kind='cloth',bump=pil(k)); lay(I,6,5,[pl(1),pl(2),pl(3)],lambda i,j:(i*2+j*3+i*j)%3,lambda i,j:90*((i*3+j)%4))
    wh=lambda c:.62+spk(c,.030,16,1)+spk(c,.012,4,2)+.05*np.clip(c.P[...,1]*4,-1,1)-.10*sm(.80,1.,np.maximum(np.abs(c.a*2-1),np.abs(c.b*2-1)))
    e_=.036; fx=lambda u,l:np.where(np.abs(u)*l/2>l/2-e_,np.sqrt(np.clip(1-((np.abs(u)*l/2-(l/2-e_))/e_)**2,0,1)),1.)
    def blk(w,h,k): g=np.array([-1,-.985,-.90,-.62,0,.62,.90,.985,1]); r=np.random.default_rng(k); U,V=np.meshgrid(g,g[[0,1,2,4,6,7,8]],indexing='ij'); d=.055*(fx(U,w)*fx(V,h))**.8-.055+.010*(1-U**2)*(1-V**2)+r.uniform(-.004,.004)*U+r.uniform(-.004,.004)*V; P=np.stack([U*(w/2-.0012),V*(h/2-.0012),d+.012],-1); return Part(P,ice,'clay',(0,0),out=np.stack([U*.3,V*.3,np.ones(U.shape)],-1),paint=wh,ao=.35)
    def big(w,h,k,dp=.120):      # 윗면이 보이는 자리의 벽돌: 앞 → 위 → 뒤로 이어지는 둥근 덩이
        r=np.random.default_rng(k+50); q=np.radians([0,30,60,90]); R=.042; pr=np.array([(-.012,-h/2+.001),(0,-h/2+.018),(.010,-h*.12)]+[(.010-R+R*math.cos(a),h/2-R+.006+R*math.sin(a)) for a in q]+[(-dp/2,h/2+.012)]+[(-dp+R-R*math.sin(a),h/2-R+.006+R*math.cos(a)) for a in q]+[(-dp,-h/2+.02)]); g=np.array([-1.0001,-1,-.975,-.88,-.55,0,.55,.88,.975,1,1.0001]); c=np.array([-dp/2,0]); P=[]
        for u in g: f=float(fx(np.array(min(1,max(-1,u))),w))**.75; z=c+(pr-c)*np.array([.62+.38*f,.76+.24*f]) if abs(u)<=1 else np.array([-dp/2,-h/2+.02])+(pr-c)*.02; P.append(np.stack([np.full(len(pr),u*(w/2-.0012)),z[:,1],z[:,0]+.004],-1))
        P=np.stack(P); return Part(P,ice,'clay',(0,0),out=P-np.array([0,-h*.2,-dp/2])+np.stack([np.sign(P[...,0])*(np.abs(P[...,0])>w*.42)*.2,0*P[...,0],0*P[...,0]],-1),paint=lambda c:.62+spk(c,.030,16,1)+spk(c,.012,4,2)+top(c,.07)-.10*sm(.86,1.,np.abs(c.a*2-1)),ao=.35)
    N=6; hh=H/N; wd=[.40,.36,.44]; B={}; bl={}; r=np.random.default_rng(9)
    I.add(back(X,b+.040,H-.05,'#8fb6d4','clay',lambda c:.55+spk(c,.02,8),ao=.2,t=.03,r=.01)); zz=np.linspace(-b,D/2+.05,300); z1=[D/2+.05]+[float(zz[np.flatnonzero(tp(np.minimum(zz,D/2))>=(j+.62)*hh)[-1]]) for j in range(1,N)]+[-b]
    I.add(*[box((X+.055,(j+.5)*hh-.01,(-b+z1[j]-.05)/2),(.02,hh,z1[j]-.05+b),.004,'#8fb6d4','clay',den=.12,ao=.2).at(T(),T(s=(-1,1,1))) for j in range(N) if z1[j]>-b+.12])
    def put(kind,k,w,m): bl.setdefault((kind,k),(blk if kind=='f' else big)(w,hh,k)); B.setdefault((kind,k),[]); B[kind,k]+=m
    for j in range(N):
        y=(j+.5)*hh; x=-X-.02-(0 if j%2==0 else .20); 
        while x<X+.02:
            k=int(r.integers(6)); w=wd[k%3]; xc=x+w/2; x+=w
            if xc-w/2>X or xc+w/2<-X: continue
            a,c=max(xc-w/2,-X-.03),min(xc+w/2,X+.03)
            if c-a<.03: continue
            put('b' if j==N-1 else 'f',k,w,[on_b((a+c)/2,y,b)@T(s=((c-a)/w,1,1))])
        z=-b-(0 if j%2 else .20)
        while z<z1[j]-.02:
            k=int(r.integers(6)); w=wd[k%3]; a,c=max(z,-b-.02),min(z+w,z1[j]); c=z1[j] if z1[j]-c<.13 else c; z=max(z+w,c)
            if c-a<.06: continue
            put('b' if c>z1[j+1]+.01 else 'f',k,w,[m@T(s=((c-a)/w,1,1)) for m in on_s((a+c)/2,y,X)])
    I.add(*[bl[k].at(*m) for k,m in B.items() if m])
    # 바닥 둘레의 얼음 턱
    def cap_(w,k): L=rrect(.120,.075,.030,2); u=np.array([-w/2+.002,-w/2+.012,-w/2+.030,0,w/2-.030,w/2-.012,w/2-.002]); s_=np.array([.80,.93,1,1,1,.93,.80]); return bar(np.stack([u,0*u,0*u],-1),L[None]*s_[:,None,None],(0,1,0),0,ice,'clay',paint=lambda c:.66+spk(c,.030,14,1)+top(c,.06))
    rm=cap_(C_,3); I.add(rm.at(*[T((i+.5)*C_-W/2,-.030,D/2+.055) for i in range(6)],*[T(s*(W/2+.055),-.030,(j+.5)*C_-D/2,ry=90) for s in (1,-1) for j in range(5)],*[T(s*(W/2+.03),-.030,D/2+.055,s=(.34,1,1)) for s in (1,-1)],*[T((i+.5)*C_-W/2,-.030,-D/2-.045) for i in range(6)]),box((0,-.050,-.03),(W+.16,.03,D+.12),.004,'#a9c6de','clay',den=.12,ao=.2)); return I
def Room7():      # ④ 고양이 7×5
    I=Item('Room7'); W,D,X,b=dims(7,5); H=1.14; tp=slope(H,.42,b,D); og,od='#f2b271','#e8965a'
    def paw_(c,k): 
        x,z=c.P[...,0],-c.P[...,2]; m=soft(1-np.hypot((x)/.052,(z+.030)/.042),.10)
        for dx,dy,q in ((-.060,.022,-18),(-.022,.052,-6),(.022,.052,6),(.060,.022,18)): a=math.radians(q); u,v=(x-dx)*math.cos(a)+(z-dy)*math.sin(a),-(x-dx)*math.sin(a)+(z-dy)*math.cos(a); m=np.maximum(m,soft(1-np.hypot(u/.0185,v/.0255),.14))
        return cat(.66+k+spk(c,.012,12)-.08*np.exp(-((np.maximum(np.abs(x),np.abs(z))-.205)/.004)**2),m*.85,tone('#f6e7cd'),tone('#eebd93'))
    lay(I,7,5,[tile('#f6e7cd',lambda c,k=k:paw_(c,k)) for k in (0,-.02,.02)]+[tile('#f6e7cd',lambda c:.66+spk(c,.012,12)-.08*np.exp(-((np.maximum(np.abs(c.P[...,0]),np.abs(c.P[...,2]))-.205)/.004)**2))],lambda i,j:3 if (i*3+j*2)%7==0 else (i+j*2)%3); frame(I,W,D,'#ecd9b8','clay',lambda c:.64+spk(c,.014,12)+top(c,.05),base='#d8bc92')
    def cl(ax): return lambda c:(lambda s,y:.62+spk(c,.014,22,1)+drape_(.022,(34,10),71)(c)-felt(.010)(c)-.12*np.exp(-((y-.060)/.0040)**2)*(np.sin(s*95)>-.2)-.05*sm(.10,0,y)-.08*sm(H-.22,H-.10,y)*(ax==0))(c.P[...,ax],c.P[...,1])
    fold=lambda s,y:.011*np.sin(s*13+.7*np.sin(s*4.1))*sm(1.0,.15,y)+.004*np.sin(s*31); I.add(back(X,b,H,og,'cloth',cl(0),n=61,m=9,rel=fold)); side(I,X,b,D,tp,og,'cloth',cl(2),n=33,m=8,rel=fold)
    # 위쪽 물결 자락
    pt=path3(X,b,D,tp,H,.09,17,35); s0=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pt,axis=0),axis=1))]; n=145; pt=np.stack([np.interp(np.linspace(0,s0[-1],n),s0,pt[:,i]) for i in range(3)],-1); s_=np.linspace(-s0[-1]/2,s0[-1]/2,n); dp=.092+.080*np.abs(np.cos(pi*s_/.42))**.62; S_=lambda d:np.array([(-.006,-d),(-.026,-d-.004),(-.040,-d+.010),(-.044,-d*.5),(-.040,.012),(-.022,.036),(.030,.042),(.085,.034),(.105,.0),(.095,-.050),(.040,-.055),(-.006,-d)]); P=loft(pt,np.stack([S_(d) for d in dp]),(0,1,.001),.42); I.add(Part(P,od,'cloth',(0,1),out=P-np.concatenate([[pt[0]]*3,pt,[pt[-1]]*3])[:,None]+A3(0,.02,0),paint=lambda c:felt(.016)(c)+spk(c,.014,18,1)-.10*np.exp(-((c.b-.115)/.010)**2)))
    # 귀 넷
    o=outl([(-.150,-.03),(-.120,.090),(-.030,.215),(.020,.228),(.060,.205),(.120,.080),(.150,-.03)],49,.030)
    for x0 in (-.78,.78):
        for s in (-1,1): q=o*np.array([-s*1.,1.]); q=q if s<0 else q[::-1]; M=T(x0+s*.27,H+.030,-b-.030,rz=-s*8); e=slab(q[::-1] if sg.Polygon(q).exterior.is_ccw else q,.075,(0,0,0),od,'cloth',.95,.010,cen=(0,.07),rings=3,plane='xy',paint=lambda c:felt(.016)(c)+top(c,.05)).at(M); i_=(q-[0,.03])*[.58,.62]+[0,.050]; i_=i_[::-1] if sg.Polygon(i_).exterior.is_ccw else i_; I.add(e,slab(i_,.018,(0,0,.042),'#f6b7ae','cloth',.8,-.002,cen=(0,.08),rings=2,plane='xy',back=False,paint=felt(.016)).at(M))
    # 묶어 둔 커튼 기둥
    def col_(h,g): 
        pr=[(.090,.0),(.082,.10),(.058,g-.07),(.040,g-.012),(.040,g+.012),(.056,g+.08),(.066,h*.75),(.070,h)]; return [lathe(pr,nr=36,col=og,kind='cloth',round_=16,bump=lambda a,s:1+.13*np.sin(a*8)*(.4+.6*np.abs(s-.38)*1.6),paint=lambda c:felt(.012)(c)+.09*np.sin(np.arctan2(c.P[...,0],c.P[...,2])*8)),lathe([(.044,g-.022),(.054,g-.016),(.056,g),(.054,g+.016),(.044,g+.022)],nr=22,col=od,kind='cloth')]
    I.add(*[p.at(T(-X+.055,0,-b+.065),T(X-.055,0,-b+.065)) for p in col_(H-.06,.46)],*[p.at(T(-X+.010,0,D/2-.02),T(X-.010,0,D/2-.02)) for p in col_(.40,.20)]); return I
def meadow(c,s,y,X):      # 온실 유리 너머: 노을 하늘, 구름, 덤불
    K=[(.20,(252,196,160)),(.42,(252,202,176)),(.66,(247,206,206)),(.92,(214,210,236)),(1.25,(178,208,240))]; v=np.stack([np.interp(y+.02*np.sin(s*3),[k[0] for k in K],[k[1][i] for k in K]) for i in range(3)],-1); m=np.zeros(s.shape)
    for cx,cy,r_ in ((-1.05,.80,.16),(-.90,.86,.13),(-.74,.79,.15),(.10,.66,.12),(.24,.71,.14),(.42,.66,.13),(1.00,.90,.15),(1.18,.85,.13)): m=np.maximum(m,sm(r_,r_*.6,np.hypot(s-cx,(y-cy)*1.7)))
    v=v*(1-.7*m[...,None])+np.array([255,240,232.])*.7*m[...,None]
    for sd,hh,cA,cB,fr in ((1,.40,(176,199,142),(206,205,160),2.6),(2,.29,(124,168,98),(166,194,122),4.2)):
        r=np.random.default_rng(sd); q=r.uniform(0,6.3,4); hl=hh+.050*np.sin(s*fr+q[0])+.030*np.sin(s*fr*2.7+q[1])+.022*np.abs(np.sin(s*fr*4.1+q[2])); k=soft(hl-y,.018)[...,None]; t=np.clip((hl-y)/.30+.10*noise(s.shape,max(6,min(s.shape)//14),sd),0,1)[...,None]; v=v*(1-k)+(np.array(cB)*(1-t)+np.array(cA)*t)*k
    for x0,y0,cc in ((-1.20,.27,(238,140,150)),(-.62,.22,(250,214,130)),(-.20,.29,(236,150,176)),(.36,.21,(240,146,140)),(.80,.30,(250,218,140)),(1.24,.24,(208,176,228)),(-.95,.18,(244,238,232)),(.58,.27,(244,238,232))): k=np.clip(sm(.034,.022,np.hypot(s-x0,y-y0)),0,1)[...,None]; v=v*(1-k)+np.array(cc,float)*k
    g=.10*np.exp(-(((s*.9-y*.55)%.95-.30)/.055)**2)+.07*np.exp(-(((s*.9-y*.55)%.95-.43)/.022)**2); return v*(1-g[...,None])+255*g[...,None]
def Room8():      # ⑤ 꽃밭 7×6
    I=Item('Room8'); W,D,X,b=dims(7,6); H=1.20; tp=slope(H-.10,.40,b,D); wd_='#a9754c'; wl='#bb8659'; Hb=lambda x:H-.30*np.clip((np.abs(x)-(X-.36))/.36,0,1)
    gA=[(0,(66,104,44)),(.35,(104,150,64)),(.62,(142,186,90)),(1,(196,222,140))]
    def tuft(c,k):      # 풀 포기 몇 개: 짧은 잎 셋씩
        x,z=c.P[...,0],c.P[...,2]; r=np.random.default_rng(k+20); v=np.zeros(x.shape)
        for _ in range(4):
            x0,z0,a0=r.uniform(-.14,.14),r.uniform(-.14,.14),r.uniform(0,6.3)
            for da,l in ((-.55,.036),(0,.046),(.55,.036)): u,w=math.cos(a0+da),math.sin(a0+da); t=np.clip(((x-x0)*u+(z-z0)*w)/l,0,1); d=np.hypot(x-x0-t*l*u,z-z0-t*l*w); v=np.maximum(v,np.clip(1-d/(.0052*(1.15-t)),0,1))
        return v
    def gr(k): r=np.random.default_rng(k); q=r.uniform(0,6.3,3); return tile(gA,lambda c:.60+.26*tuft(c,k)+spk(c,.040,2.2,1)+spk(c,.050,9,2)-.30*sm(.196,.207,np.maximum(np.abs(c.P[...,0]),np.abs(c.P[...,2]))+.004*np.sin(c.P[...,0]*150)*np.sin(c.P[...,2]*140)),n=5,dy=.012,kind='cloth',bump=lambda U,V:.005*np.sin(U*17+q[0])*np.sin(V*19+q[1])-.004)
    lay(I,7,6,[gr(1),gr(2),gr(3)],lambda i,j:(i*2+j*3+i*j)%3,lambda i,j:90*((i*3+j)%4)); frame(I,W,D,wl,base='#5d7f38');
    I.add(back(X,b+.012,lambda x:Hb(x)-.02,'#ffffff','lamp',lambda c:meadow(c,c.P[...,0],c.P[...,1],X),n=33,m=5,t=.020,r=.006,ao=0)); side(I,X+.006,b,D,lambda z:np.minimum(tp(z),H-.28)-.03,'#ffffff','lamp',lambda c:meadow(c,c.P[...,2]*1.0+.35,c.P[...,1],X),n=17,m=5,t=.020,r=.006,ao=0)
    w=wood(1.,4); xs=np.linspace(-X+.02,X-.02,7); I.add(*[beam((x,-.02,-b),(x,float(Hb(x))-.01,-b),.052,.060,.010,wd_,up=(0,0,1),paint=w) for x in xs]); 
    for y,k in ((.050,.075),(.440,.050),(.830,.050)): 
        xe=X if y<.88 else X-.1; I.add(beam((-xe,y,-b),(xe,y,-b),.060,k,.010,wd_,paint=w)); 
        ze=D/2+.03 if y<.38 else (float(np.interp(-(y+.02),-tp(np.linspace(-b,D/2,60)),np.linspace(-b,D/2,60)))); I.add(beam((X,y,-b),(X,y,ze),.060,k,.010,wd_,paint=w).at(T(),T(s=(-1,1,1))))
    tl=np.array([(x,float(Hb(x)),-b) for x in (-X,-X+.36,X-.36,X)]); I.add(beam(tuple(tl[1]),tuple(tl[2]),.075,.070,.014,wl,paint=w),beam(tuple(tl[0]),tuple(tl[1]),.075,.070,.014,wl,paint=w),beam(tuple(tl[2]),tuple(tl[3]),.075,.070,.014,wl,paint=w)); zs=np.linspace(-b,D/2+.03,5); I.add(*[beam((X,-.02,z),(X,float(tp(z))-.01,z),.060,.052,.010,wd_,up=(1,0,0),paint=w).at(T(),T(s=(-1,1,1))) for z in zs[1:]]); zz=np.linspace(-b,D/2+.055,15); q=np.stack([X+0*zz,tp(zz),zz],-1); q[:,1]=np.minimum(q[:,1],H-.28+.0*zz); I.add(bar(q,rrect(.075,.070,.014,2),(0,1,.001),.15,wl,paint=w).at(T(),T(s=(-1,1,1))))
    # 덩굴과 꽃
    LV=[];FL=[]; col=['#ee8a78','#f3cb63','#8fb3dc','#dcc0ea','#f2a35e','#f0f0f4']
    vx=np.linspace(-X+.02,X-.02,75); v1=np.stack([vx,[float(Hb(x))+.030+.026*math.sin(x*9)+.014*math.sin(x*23) for x in vx],-b+.052+.016*np.cos(vx*9)],-1); I.add(rod(v1,.0125,GND,'clay',nr=6,up=(0,0,1),paint=lambda c:.62+top(c,.08)))
    for k in range(3,74,5): p=v1[k]; s=1 if k%2 else -1; d=nrm(v1[k+1]-v1[k-1]); LV.append((tuple(p),tuple(p+A3(d[0]*.05,.080*s if s>0 else -.075,.016)),(0,.2,1),.027))
    for k,(i,q) in enumerate(((4,.052),(17,.060),(29,.050),(44,.062),(57,.052),(70,.056))): p=v1[i]+A3(0,-.012,.024); FL.append((tuple(p),(0,.18,1),q,col[k]))
    for x,yb in ((-X+.03,.0),(X-.03,.0),(-.40,.60)):
        t=np.linspace(0,1,40); y0,y1=(.04,float(Hb(x))) if yb==0 else (.62,H); v=np.stack([x+.030*np.sin(t*13)*(1 if x<0 else -1),y0+(y1-y0)*t,-b+.050+.014*np.cos(t*13)],-1); I.add(rod(v,.0105,GND,'clay',nr=6,up=(0,0,1),paint=lambda c:.62+top(c,.08)))
        for k in range(3,38,6): p=v[k]; s=1 if (k//3)%2 else -1; LV.append((tuple(p),tuple(p+A3(.072*s,.035,.014)),(0,.1,1),.024))
        if yb==0: FL.append((tuple(v[14]+A3(0,0,.022)),(0,.05,1),.050,col[0 if x<0 else 2])); FL.append((tuple(v[27]+A3(0,0,.022)),(0,.05,1),.044,col[4 if x<0 else 3]))
    flower(I,FL); leaves(I,LV); return I
def Room9():      # ⑥ 해적선 8×5
    I=Item('Room9'); W,D,X,b=dims(8,5); H=1.20; tp=slope(H,.40,b,D); wA,wB='#b07c50','#c18e60'; lay(I,8,5,[parquet('#b58255',11),parquet('#ab784c',12,.01),parquet('#bd8b5e',13,-.01)],lambda i,j:(i*2+j)%3,lambda i,j:90*((i+j)%2)); frame(I,W,D,'#a9744a',base='#6f4a30'); NP=6; hp=H/NP; r=np.random.default_rng(6); tn=r.uniform(-.045,.045,(NP,7)); ct=[sorted(r.uniform(-X,X,2)) for _ in range(NP)]; ct=[[-.95,.62],[-.30,1.22],[-1.30,.18],[-.62,.98],[-1.02,.40],[-.12,1.32]]
    def pl(ax):
        def f(c):
            s=c.P[...,0] if ax==0 else c.P[...,2]*1.+.55; y=np.clip(c.P[...,1]/hp,0,NP-.001); k=np.floor(y).astype(int); q=np.minimum(y-k,1-(y-k))*hp; t=.62+grain(c,(2.2,70) if c.a.shape[1]>=c.a.shape[0] else (70,2.2),.030)-.34*np.exp(-(q/.0050)**2)+.05*np.exp(-((q-.014)/.006)**2); g=np.zeros(s.shape,int)
            for j in range(NP):
                m=k==j
                for x in ct[j]:
                    d=s-x; t=np.where(m,t-.30*np.exp(-(d/.0040)**2),t); g=np.where(m&(d>0),g+1,g)
                    for sg_ in (-1,1):
                        for yy in (.28,.72): t=np.where(m,t-.42*np.exp(-(((d-sg_*.035)**2+(((y-k)-yy)*hp)**2)/.0062**2)),t)
            t=t+tn[k,np.clip(g+(0 if ax==0 else 3),0,6)]+.024*np.sin(y*17+s*4+k*2.3)*1.; return t
        return f
    ys=np.unique(np.concatenate([[k/NP,k/NP+.010,k/NP+.030,(k+1)/NP-.030,(k+1)/NP-.010] for k in range(NP)]+[[1.]])); rel=lambda s,y:.0135*(1-np.exp(-(np.minimum((y/hp)%1,1-(y/hp)%1)*hp/.011)**2)); I.add(back(X,b,H,wA,'wood',pl(0),n=5,ys=ys,rel=rel,t=.085))
    st=lambda z:np.maximum(np.ceil(tp(z)/hp-.45),2)*hp      # 옆벽은 널빤지마다 계단처럼 낮아짐
    zs=[-b]; hs_=[float(st(z)) for z in np.linspace(-b,D/2,200)]; zz=np.linspace(-b,D/2,200); w=wood(1.,5)
    for k in range(NP):
        ok=[z for z,h in zip(zz,hs_) if h>=(k+1)*hp-1e-6]; z1=(max(ok) if ok else -b)+(.05 if k<2 else 0); 
        if z1<-b+.10: continue
        z1=min(z1,D/2+.05); cs=[-b-.02]+[c for c in ([-.40,.55] if k%2 else [.10])if c<z1-.12]+[z1]
        for a,c in zip(cs,cs[1:]): bm=beam((X+.030,(k+.5)*hp,a+.0015),(X+.030,(k+.5)*hp,c-.0015),.085,hp-.003,.014,np.clip(hexc(wA)*(1+r.uniform(-.06,.06)),0,255),paint=w); I.add(bm.at(T(),T(s=(-1,1,1)))); I.add(ell((X-.0135,(k+.5)*hp,c-.045),(.004,.010,.010),'#7b563a','metal',4,8,ao=0).at(T(),T(s=(-1,1,1)),T(0,.045,0),T(0,.045,0)@T(s=(-1,1,1))))
    I.add(beam((-X-.06,H+.012,-b-.03),(X+.06,H+.012,-b-.03),.115,.050,.016,wB,paint=wood(1.,6)),beam((-X+.03,.030,-b+.020),(X-.03,.030,-b+.020),.036,.062,.010,'#9a6a44',paint=wood(1.,5)))
    br='#cf9f4a'; rwin(I,[on_b(x,.630,b,.010) for x in (-1.08,0,1.08)],.135,.036,br,'metal',lambda c,x,y:sky(c,x,y,'#86c4e4','#d8eef5',.8),bolts=10,k=.62)
    # 밧줄 장식
    px=np.linspace(-X+.12,X-.12,5); 
    for a,c in zip(px,px[1:]): u=np.linspace(0,1,17); I.add(rope([(a+(c-a)*q,1.055-.135*math.sin(q*pi)**.9-.0,-b+.045+.012*math.sin(q*pi)) for q in u],.0175,40))
    for x in px: I.add(rod([(x,1.062,-b-.01),(x,1.062,-b+.060)],.017,'#8a5f3f',nr=10,up=(0,1,0)),torus(.029,.0135,ROPE,'cloth',20,8,k=1.2).at(T(x,1.056,-b+.040)))
    I.add(rope([(px[0]-.002,1.05,-b+.050),(px[0]-.018,.97,-b+.050),(px[0]-.006,.89,-b+.048)],.0165,14),ell((px[0]-.006,.875,-b+.048),(.026,.030,.022),ROPE,'cloth',7,12),rope([(px[-1]+.002,1.05,-b+.050),(px[-1]+.018,.97,-b+.050),(px[-1]+.006,.89,-b+.048)],.0165,14),ell((px[-1]+.006,.875,-b+.048),(.026,.030,.022),ROPE,'cloth',7,12)); return I
def Room10():      # ⑦ 로켓 8×6
    I=Item('Room10'); W,D,X,b=dims(8,6); H=1.18; tp=slope(H,.40,b,D); wh,bl=[(0,(146,162,182)),(.35,(196,208,221)),(.62,(231,237,244)),(1,(252,254,255))],'#8ca5be'; q=C_/2; P=np.array([[(x,0,z) for z in (-q,q)] for x in (-q,q)],float); mk=lambda k:Part(P,'#c3c9cd','metal',(0,0),out=np.broadcast_to([0,1.,0],P.shape),ao=0,paint=lambda c:cat(.62+k+spk(c,.012,14)+spk(c,.008,2,2),soft(np.maximum(np.abs(c.P[...,0]),np.abs(c.P[...,2]))-(q-.0055),.0025),tone('#c3c9cd'),tone('#f2dd84'))); lay(I,8,6,[mk(0),mk(-.02),mk(.02)],lambda i,j:(i*2+j*3+i*j)%3); frame(I,W,D,[(0,(120,136,152)),(.35,(168,182,196)),(.62,(204,214,224)),(1,(240,246,250))],'metal',lambda c:.64+spk(c,.012,12)+top(c,.05),base='#aab2b8')
    def pn(ax):
        def f(c):
            s,y=(c.P[...,0] if ax==0 else c.P[...,2]*1.),c.P[...,1]; t=.75+spk(c,.012,24,1)+spk(c,.008,4,2); L=np.full(s.shape,9.); p=1.12; u=((s+p/2+(0 if ax==0 else .30))%p)-p/2; hw_=.235; ck=.085; oct=lambda u,v,a,h,k:np.maximum(np.maximum(np.abs(u)-a,np.abs(v)-h),(np.abs(u)+np.abs(v)-(a+h-k))*.7071); L=np.minimum(np.abs(oct(u,y-1.02,hw_,.175,ck)),np.abs(oct(u,y-.19,hw_,.165,ck))); L=np.minimum(L,np.where(np.abs(u)>hw_,np.abs(y-.60),9)); inside=(oct(u,y-1.02,hw_,.175,ck)<0)|(oct(u,y-.19,hw_,.165,ck)<0); t=t-.20*np.exp(-(L/.0045)**2)+.05*np.exp(-((L-.011)/.005)**2)-.018*inside
            for a in (-.175,.175):
                for h in (.93,.27): t=t-.22*np.exp(-(((u-a)**2+(y-h)**2)/.0072**2))+.08*np.exp(-(((u-a+.003)**2+(y-h-.004)**2)/.004**2))
            return t
        return f
    I.add(back(X,b,H,wh,'clay',pn(0),t=.085)); side(I,X,b,D,tp,wh,'clay',pn(2),t=.085); mt=lambda c:.62+top(c,.06)+spk(c,.010,8); I.add(bar(path3(X-.004,b-.004,D,lambda z:np.full(np.shape(z),.045),.045,.03,5,5,.035),rrect(.034,.075,.012,2),(0,1,.001),.2,bl,'metal',paint=mt)); pt=path3(X,b,D,tp,H,.05,17,9,.055); I.add(bar(pt+A3(0,.004,0),rrect(.110,.034,.015,2)+[.040,0],(0,1,.001),.2,bl,'metal',paint=mt),beam((X+.040,.0,D/2+.062),(X+.040,.405,D/2+.062),.105,.030,.012,bl,'metal',up=(0,0,1),paint=mt).at(T(),T(s=(-1,1,1))))
    for x,sd in ((-1.12,3),(0,5),(1.12,8)): rwin(I,on_b(x,.610,b),.158,.036,bl,'metal',lambda c,x,y,sd=sd:space(c,x,y,sd),bolts=8,bc='#b9c9d8',k=.7)
    rwin(I,on_s(-.42,.500,X),.115,.028,bl,'metal',lambda c,x,y:space(c,x,y,12),bolts=8,bc='#b9c9d8',k=.7); return I
def Room11():      # ⑧ 별빛 성 9×6
    I=Item('Room11'); W,D,X,b=dims(9,6); H=1.22; tp=slope(H,.42,b,D); lv='#cdb2dd'; pk=lambda col,k:tile(col,lambda c:.65+k+spk(c,.014,12)+spk(c,.008,3,2)); lay(I,9,6,[pk('#b497d2',0),pk('#b89cd5',-.02),pk('#f4e6cc',0),pk('#f1e1c5',.01)],lambda i,j:(0 if (i+j)%2 else 2)+(i*2+j)%3%2); frame(I,W,D,'#b89dd2','clay',lambda c:.64+spk(c,.014,12)+top(c,.05),base='#a98fc0')
    wl=lambda c:.64+spk(c,.018,26,1)+spk(c,.014,5,2); I.add(back(X,b,H,lv,'clay',wl,t=.090)); side(I,X,b,D,tp,lv,'clay',wl,t=.090)
    bk=lambda w,h,k:slab(outl([(-w/2,-h/2),(-w/2,h/2),(w/2,h/2),(w/2,-h/2)],25,.011),.022,(0,0,0),'#c9aedb','clay',.8,.002,cen=(0,0),rings=2,plane='xy',back=False,ao=.5,paint=lambda c:.64+spk(c,.014,10)); BR=[(-1.62,.86),(-1.52,.77),(-1.05,1.08),(-.98,.30),(-.88,.21),(-.30,1.03),(.33,.28),(.43,.37),(.30,1.09),(.98,1.02),(1.08,.27),(1.62,.80),(1.53,.71),(-1.66,.28),(-.36,.20),(1.66,.36)]; ps=[bk(.130,.078,1),bk(.105,.078,2)]; I.add(ps[0].at(*[on_b(x,y,b,.004) for x,y in BR[::2]],*[m for z,y in ((-.95,.72),(-.30,.24),(.32,.36)) for m in on_s(z,y,X,.004)]),ps[1].at(*[on_b(x,y,b,.004) for x,y in BR[1::2]],*[m for z,y in ((-.84,.63),(-.18,.32),(.60,.22)) for m in on_s(z,y,X,.004)]))
    # 바닥 둘레의 돌띠
    st=bar(np.array([(-.0865,0,0),(-.080,0,0),(.080,0,0),(.0865,0,0)]),rrect(.034,.100,.012,2)[None]*np.array([.88,1,1,.88])[:,None,None],(0,1,0),0,'#ecdcc4','clay',paint=lambda c:.65+spk(c,.016,9)+top(c,.04)); n=int(round(2*X/.178)); I.add(st.at(*[T((i+.5)*2*X/n-X,.048,-b+.010,s=(2*X/n/.176,1,1)) for i in range(n)],*[T(s*(X-.010),.048,-b+.10+i*.178,ry=90) for s in (1,-1) for i in range(int((D/2+b-.05)/.178))]))
    # 아치 창과 깃발
    fr='#c3b3d3'; ap=archpath(.110,.150,.330,17,0.,4); sl=np.r_[ap,ap[:1]][::-1]
    for x,sd in ((-1.30,4),(0,9),(1.30,14)):
        M=on_b(x,.455,b)@T(s=(1.28,1.28,1.1)); I.add(slab(sl,.010,(0,0,.002),'#40408a','lamp',.3,plane='xy',cen=(0,.15),rings=3,back=False,ao=0,paint=lambda c,sd=sd:space(c,c.P[...,0]/.16,(c.P[...,1]-.16)/.18,sd,'#3b3f86','#9b86c8')).at(M),bar((lambda q:np.c_[q,np.full(len(q),.010)])(archpath(.132,.150,.352,17,0.,4)),rrect(.050,.056,.018,3),(0,0,1),.2,fr,'clay',paint=lambda c:.62+spk(c,.014,8)+top(c,.05)-.16*np.exp(-(((c.a*9)%1-.5)/.035)**2)).at(M),box((0,-.022,.022),(.350,.046,.070),.014,fr,'clay',paint=lambda c:.64+spk(c,.014,8)+top(c,.05)).at(M))
    go='#dcb45a'; 
    for x in (-1.72,-.66,.66,1.72) if 0 else (-.66,.66,-1.74,1.74):
        M=on_b(x,.93,b,.030); wv,hv_=.170,.330; u=np.linspace(-1,1,9); v=np.linspace(0,1,9); P=np.stack([np.stack([u*wv/2,-v*(hv_-.085*(1-np.abs(u))*1.),.010*np.sin(u*4+v0*2)*v0*np.ones(9)+0*u],-1) for v0,v in zip(v,v)]); P=np.stack([np.stack([u*wv/2,-q*(hv_-.090*(1-np.abs(u))),.008*np.sin(u*4.2+q*2.2)*q],-1) for q in v]); gold=lambda c:cat(felt(.014)(c)+.04*np.sin(c.P[...,0]*60),np.maximum(soft(np.abs(c.P[...,0])-(wv/2-.014),.003),soft(-c.P[...,1]-(hv_-.090*(1-np.abs(c.P[...,0])/(wv/2)))+.016,.003)),tone('#a888cc'),tone('#e6c26c')); I.add(thick(P[:,::-1],.012,'#a888cc','cloth',back=.4,paint=gold).at(M),rod([(-.118,.008,.004),(.118,.008,.004)],.0115,go,'metal',nr=9,up=(0,1,0)).at(M),ell((0,0,0),(.0225,.0225,.0225),go,'metal',8,12,paint=lambda c:.62+top(c,.1)).at(M@T(-.125,.008,.004),M@T(.125,.008,.004)))
    return I
ALL={4:(Mush,Room4),5:(Melon,Room5),6:(Igloo,Room6),7:(CatT,Room7),8:(Green,Room8),9:(Ship,Room9),10:(Rocket,Room10),11:(Castle,Room11)}
# 무늬 없이 넓은 면은 텍스처 자리를 덜 줌(그만큼 다른 곳이 또렷해짐): {모양: {부품 번호: 배율}}
DEN={'Tent4':{10:.55,0:.70},'Tent6':{0:.35,70:.60,66:.7,68:.4,69:.5},'Tent7':{0:.70},'Tent8':{17:.45},'Tent10':{0:.72,1:.7,3:.6,9:.7},'Tent11':{0:.75,6:.75},'Room4':{6:.70,7:.70,10:.70},'Room6':{3:.30},'Room7':{7:.75,8:.75,9:.80},'Room8':{9:.80,10:.80},'Room10':{6:.85,7:.85,8:.6,9:.6},'Room11':{7:.70,8:.70}}
def thin(it):
    for i,f in DEN.get(it.name,{}).items(): it.parts[i].den*=f
    return it
if __name__=='__main__':
    A=sys.argv[1:]
    if A[0]=='all':
        for n in ([int(a) for a in A[1:]] or ALL): bake([thin(f()) for f in ALL[n]],f'fine_t{n}',2048,1024 if n not in () else 2048,den=330)
    else: G=globals(); bake([thin(G[n]()) for n in A[0].split(',')],'fine_test',2048,2048,den=320)
