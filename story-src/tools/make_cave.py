# 폭포 뒤 동굴(받은 그림 22): 앞이 트인 둥근 동굴. python3 make_cave.py → co/data/cave.json, fine_cave.json, co/img/fine_cave(4).webp. 가운데 CC 는 make_fall.py 와 같아야 함
from place import *
CC=(20.,-.70); RX,RY,RF=3.40,2.52,3.50; PM=(CC[0]-.15,CC[1]-.42,1.62,1.02); PI_=(CC[0]-2.02,CC[1]+1.42,1.12,.60)
el=lambda x,y,rx,ry,n=90:sg.Polygon([(x+rx*math.cos(a),y+ry*math.sin(a)) for a in np.linspace(0,2*math.pi,n+1)[:-1]])
POOL=el(*PM).union(el(*PI_)).union(sg.Polygon([(CC[0]-2.2,CC[1]+1.0),(CC[0]-1.35,CC[1]+1.35),(CC[0]-.62,CC[1]+.52),(CC[0]-1.35,CC[1]+.02)])).buffer(.24).buffer(-.42).buffer(.18)
if __name__=='__main__':
    setpal(grass='#8f9860',grass_d='#7b8652',path='#a08d72',dirt='#8d7a63',rock='#9d8780',sand='#b7a48a'); cx,cy=CC
    # 껍데기: 안쪽 벽 → 둥근 테 → 바깥 벽. 뒤는 높이 말려 올라오고 앞은 낮은 턱
    na,nt=176,20; a=np.linspace(0,2*math.pi,na,endpoint=False); s=(1+np.sin(a))/2; ln=lambda f,sd:loop_noise(na,f,seed=sd)-.5
    ryb=np.where(np.sin(a)>0,RY,RF); pm=np.radians(3.4+(73-3.4)*np.clip(s*1.06-.06,0,1)**.90)+np.radians(3.2)*ln(7,3)*np.clip(s*3,0,1); HD=2.95; band=lambda z,H=.98:(lambda f:np.interp(f,[0,.29,.31,.47,.49,.66,.68,1.],[.030,.030,-.022,-.022,.020,.020,-.028,-.028]))(np.mod(z+.075*np.sin(a*2)+.03,H)/H)
    def mer(ph,rx,ry,hd,k=1.):      # 자오선 위의 한 고리
        z=hd*np.sin(ph)**.93; r=np.cos(ph)**.56; d=band(z)*1.15*k+k*(.10*(facetn(na,20,5,1.0)*.6+facetn(na,20,int(9+np.mean(ph)*9),.9)*.45)); return np.stack([cx+(rx*r+d)*np.cos(a),cy+(ry*r+d)*np.sin(a),z],-1)
    R=[mer(pm*t,RX,ryb,HD) for t in np.linspace(0,1,nt)]; R[0][:,2]=-.06; th=.40+.12*(1-s); O=[mer(pm*t,RX+.44,ryb+.44,HD+.36,.8) for t in np.linspace(1,0,9)]; up=lambda k:(R[-1]*(1-k)+O[0]*k)+np.stack([0*a,0*a,np.sin(k*math.pi)*(.07+.10*np.clip(s*2,0,1)+.05*ln(9,8))],-1)-np.stack([np.cos(a)*0,np.sin(a)*np.sin(k*math.pi)*.10*s,0*a],-1)
    rows=R+[up(k) for k in (.10,.28,.5,.72,.90)]+O+[np.c_[O[-1][:,:2]*1.0+(O[-1][:,:2]-np.array(CC))*.03*k,np.full(na,-.55*k)] for k in (1,2,3)]; g=Geo(); base=None
    for r_ in rows:
        b=g.add(r_,[],np.broadcast_to(PAL['rock'],(na,3)))
        if base is not None: g.f+=[(base+i,b+i,b+(i+1)%na,base+(i+1)%na) for i in range(na)]; g.fc+=[None]*na
        base=b
    # 안쪽을 보게: 첫 면의 방향을 보고 뒤집음
    V=g.verts(); f=g.f[na*3+10]; n=np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]]); c_=V[list(f)].mean(0)
    if n[:2]@(c_[:2]-np.array(CC))>0: g.f=[tuple(q[::-1]) for q in g.f]
    put(g,'shell','rock',math.radians(24))
    def stal(ad,k,L,r,sd):      # 종유석
        i=int(ad/360*na)%na; p=mer(pm*k,RX,ryb,HD)[i]; q=np.random.default_rng(sd); G=Geo(); b0=None; m=9; aa=np.linspace(0,2*math.pi,m,endpoint=False); ph=q.uniform(.85,1.12,m)
        for t in (-.55,0,.22,.45,.68,.88,1.): rr=r*(1-np.clip(t,0,1))**.80*(1.15 if t<=0 else 1); b=G.add(np.c_[p[0]+rr*ph*np.cos(aa)+t*.03,p[1]+rr*ph*np.sin(aa),np.full(m,p[2]+.10-t*L)],[],np.broadcast_to(PAL['rock'],(m,3))); (b0 is not None) and (G.f.extend([(b0+j,b+j,b+(j+1)%m,b0+(j+1)%m) for j in range(m)]),G.fc.extend([None]*m)); b0=b
        put(G,f'stal{sd}','rock',math.radians(30))
    for v in ((108,.86,.62,.21,1),(63,.88,.56,.20,2),(31,.84,.50,.17,3),(86,.93,.40,.15,4),(152,.80,.34,.13,5),(14,.80,.30,.12,6)): stal(*v)
    fl=sg.Polygon([(cx+(RX+.12)*math.cos(t),cy+((RY if math.sin(t)>0 else RF)+.12)*math.sin(t)) for t in np.linspace(0,2*math.pi,151)[:-1]]); flat(fl.difference(POOL),lambda xy:.012*(fb(xy,1.6,2,5)-.5),'floor',area=.03,ds=.10)
    put(solid(POOL,.09,[dict(d=.0,z=-.17,col=PAL['sand'])],top=dict(z=lambda xy,d:-.17-.03*np.clip(d/.5,0,1)+.02*(fb(xy,1.4,2,4)-.5),col=PAL['sand'],ease=.01),area=.04),'pool','top'); put(solid(POOL.buffer(.02),.10,[dict(d=0.,z=.01,col=PAL['path']),dict(d=-.03,z=-.22,col=PAL['path'])]),'poolw','rock')
    gap=lambda p,A,B:not (A<math.degrees(math.atan2((p.centroid.y-PM[1])/PM[3],(p.centroid.x-PM[0])/PM[2]))%360<B)
    r1=[p for p in ringstones(PM[0],PM[1],PM[2]*.965,PM[2]*.965+.30,27,3,ky=PM[3]/PM[2]*1.0,gap=.030,rnd=.045) if gap(p,113,166)]
    r2=[]; q=np.random.default_rng(6); E=np.linspace(0,2*math.pi,21)+np.r_[0,q.uniform(-.05,.05,19),0]
    for u,v in zip(E,E[1:]):
        A0,A1=(PM[2]+.37,PM[3]+.36),(PM[2]+.93+q.uniform(-.05,.06),PM[3]+.80+q.uniform(-.04,.05)); f=lambda k,A:(PM[0]+(A0[0]+(A1[0]-A0[0])*k)*math.cos(A),PM[1]+(A0[1]+(A1[1]-A0[1])*k)*math.sin(A)); sec=lambda k0,k1,u=u,v=v:sg.Polygon([f(k0,t) for t in np.linspace(u,v,6)]+[f(k1,t) for t in np.linspace(v,u,6)]); r2+=[sec(0,1)] if q.random()>.28 else [sec(0,.5),sec(.5,1)]
    E3=np.linspace(math.radians(196),math.radians(344),10)+np.r_[0,q.uniform(-.04,.04,8),0]
    for u,v in zip(E3,E3[1:]):
        if q.random()<.16: continue
        A0,A1=(PM[2]+1.00,PM[3]+.90),(PM[2]+1.50+q.uniform(-.06,.05),PM[3]+1.42+q.uniform(-.06,.05)); f=lambda k,A:(PM[0]+(A0[0]+(A1[0]-A0[0])*k)*math.cos(A),PM[1]+(A0[1]+(A1[1]-A0[1])*k)*math.sin(A)); r2.append(sg.Polygon([f(0,t) for t in np.linspace(u,v,6)]+[f(1,t) for t in np.linspace(v,u,6)]))
    r2=[p for p in trim_(r2,fl.buffer(-.14),.055,.075,.02) if gap(p,104,172)]; stones_mesh(r1,lambda xy:0*xy[:,0],.062,'ring1',r=.030,ds=.09,seed=1); stones_mesh(r2,lambda xy:0*xy[:,0],.036,'ring2',r=.026,ds=.10,seed=2); SX=Stones(r1+r2,['#b9a59a','#ab968d','#c0ada0','#a5938c','#b39e93'],4,'#75664f',lite='#e9dcd0')
    pd=lambda xy:np.where(shapely.contains_xy(POOL,xy[:,0],xy[:,1]),-1.,1.)*shapely.distance(POOL.boundary,shapely.points(xy))
    def paint(F,xy):
        n,n2=F['n'],F['n2']; n3=fb(xy,9.,2,5); g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.4+(n2-.5)*1.4,0,1)*.9); p=mixc(PAL['path'],PAL['dirt'],np.clip((n2-.4)*2,0,1)); g=mixc(g,p,np.clip(1-(F['p']-.62)/.50+(n2-.5)*1.4,0,1)*.88); g=g*(1+.10*(n3-.5))[:,None]
        w=mixc(lin('#9fc9b8'),lin('#6fb3ad'),np.clip(-F['p']/.7,0,1)); ca=np.abs(fb(xy,2.6,2,31)-fb(xy+3.3,2.9,2,33)); w=w*(1+.24*np.exp(-(ca/.022)**2)*np.clip(-F['p']/.2,0,1))[:,None]; return mixc(g,w,W01(.01,-.01,F['p']))
    P=[['Boul3',cx-.52,cy+1.98,.92,.3],['Boul1',cx+.28,cy+2.02,.80,1.3],['Boul2',cx-.10,cy+1.72,.62,.8],['Boul2',cx-1.22,cy+1.92,.95,.2],['Boul2',cx-1.02,cy+1.52,.72,1.6],['Boul1',cx-1.42,cy+.72,.66,.6],['Boul2',cx-.80,cy+1.02,.80,2.2],['Boul3',cx-2.96,cy+.22,.78,2.4],['Boul1',cx-2.62,cy-.32,.0001,.5],['Boul2',cx-2.62,cy+.30,.70,.1],['Boul1',cx-3.02,cy-.36,.82,1.7],
       ['Boul2',cx+1.42,cy+1.72,.80,.5],['Peb1',cx+1.10,cy+1.66,1.6,.2],['Boul1',cx+3.02,cy-.62,.78,.4],['Boul2',cx+2.78,cy-.28,.60,1.1],['Boul2',cx+2.52,cy-1.32,.72,2.1],['Peb1',cx+2.18,cy-1.62,1.3,.7],['Peb1',cx-2.02,cy-1.62,1.3,.4],['Peb2',cx-1.72,cy-1.76,1.2,1.],['Boul2',PM[0]+.62,PM[1]+.40,.55,.4,-.22],['Boul2',PM[0]+.88,PM[1]+.32,.52,1.4,-.21],['Peb1',PM[0]-.92,PM[1]-.34,1.8,.3,-.17],['Peb1',PM[0]-.72,PM[1]-.44,1.3,1.3,-.16],['Boul2',PM[0]+.86,PM[1]-.40,.50,2.,-.22],
       ['Cry1',cx-.12,cy+1.98,1.05,.1,.20],['Cry2',cx+1.36,cy+1.86,1.0,.15,.05],['Cry2',cx-3.02,cy+.02,1.10,.3,.18],['Cry1',cx+3.06,cy-.36,1.05,-.35,.05],['Cry3',cx+2.42,cy+1.38,.9,.4],['Fern1',cx-1.02,cy+1.86,1.0,.4,.10],['Fern2',cx+.86,cy+1.90,1.12,1.0],['Fern1',cx-2.92,cy-1.22,1.10,2.],['Fern1',cx+2.92,cy-1.30,1.15,.8],['Boul2',cx-2.55,cy-2.35,.8,.7],['Boul2',cx+2.45,cy-2.45,.75,1.7],['Fern2',cx+2.15,cy-2.75,.9,.2],['Peb1',cx-2.2,cy-2.62,1.3,.3],['Fern2',cx+3.0,cy+.46,.7,.3]]
    P=[p for p in P if p[3]>.01]+[['Tuft2',cx+.42,cy+1.50,1.,.3],['Tuft1',cx-.52,cy+1.48,1.,1.],['Tuft2',cx+1.12,cy+1.86,1.2,.2],['Tuft2',cx-1.96,cy-1.34,1.3,.5],['Tuft3',cx-2.32,cy-1.22,1.1,.1],['Tuft1',cx+2.36,cy-1.52,1.1,.7],['Tuft3',cx+2.02,cy+.98,1.,.4],['Tuft2',cx+2.72,cy+.10,1.,1.2],['Tuft1',cx+1.86,cy+1.52,1.1,.6]]
    P=[[p[0],round(p[1],3),round(p[2],3),*p[3:]] for p in P]; spots=[(p[1],p[2],.20*p[3],.42) for p in P if p[0][:4]=='Boul' and len(p)==5]+[(cx+2.02,cy+.52,.42,.38)]
    finish('cave',(cx-4.0,cx+4.0,cy-4.1,cy+3.2),(cx-3.6,cx+3.6,cy-3.7,cy+2.7),paint,lambda xy:dict(n=fb(xy,1.1,3,21),n2=fb(xy,2.7,3,8),p=pd(xy)),None,-9,None,dict(SET=P),(),spots,TW=2560,m=(.03,.03),stones=SX,ao=.9,geo_only=True,q=(86,88),strata=dict(base='#9d8780',c=['#a99287','#8c7770','#b5a093','#957f78'],h=[.29,.17,.19,.33]),falls=[[cx-2.36,cy+1.66,2.12,-.05,1.50,.70,.30,1]])
