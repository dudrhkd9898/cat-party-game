# 등불 책방 안(받은 그림 24): 앞이 트인 둥근 돌방, 비스듬한 널 바닥. python3 make_book.py → co/data/book.json, fine_book_in 땅 자료. 가운데 C, 반지름 R 은 co/js/face.js 의 ROOM 과 같아야 함
from place import *
C=(0.,-1.0); R=3.92; FY=-3.62; TA=math.radians(34); SEA=-9
if __name__=='__main__':
    setpal(grass='#8d7a86',grass_d='#7d6a76',path='#c9935c',dirt='#a8713f',rock='#8f7793',sand='#b98a5a'); cx,cy=C; at=lambda a,r:(cx+r*math.sin(a),cy+r*math.cos(a))      # a: 뒤(+y)에서 오른쪽으로 잰 각
    sec=lambda a0,a1,r0,r1,n=None:(lambda t:sg.Polygon([at(a,r1) for a in t]+[at(a,r0) for a in t[::-1]]))(np.linspace(a0,a1,n or max(3,int(abs(a1-a0)/.09))))
    AE=math.radians(136); TH=.52; Hw=lambda a:np.interp(np.abs(a),np.radians([0,62,80,96,112,124,136,180]),[2.92,2.80,2.55,1.95,1.15,.62,.42,.42]); ang=lambda xy:np.arctan2(xy[:,0]-cx,xy[:,1]-cy)
    # 벽: 안팎으로 깎인 돌벽 하나, 그 위에 굵은 돌덩이를 둘러 얹음(그림의 톱니 같은 테두리)
    cliff(sec(-AE,AE,R,R+TH,80),lambda xy:Hw(ang(xy))-.36,-.75,11,'wall',lean=.02,amp=.075,ds=.15,row=.50,r=.05,top=True,sharp=11)
    q=np.random.default_rng(7); e=np.cumsum(np.r_[0,q.uniform(.78,1.24,19)]); e=-AE+2*AE*e/e[-1]
    for k,(u,v) in enumerate(zip(e,e[1:])):
        m=(u+v)/2; h=float(Hw(np.array([m]))[0])+q.uniform(-.07,.07); hh=.31*q.uniform(.94,1.14)+.10*min(1,abs(m)/2.4); rm=R+TH/2-.02+q.uniform(-.03,.03); sl=q.uniform(-.05,.05)-.16*np.sign(m)*(abs(m)>1.3); chunk(lambda P,m=m,rm=rm,h=h,hh=hh,sl=sl:np.c_[cx+(rm+P[:,1])*np.sin(m+P[:,0]/rm),cy+(rm+P[:,1])*np.cos(m+P[:,0]/rm),h-hh+P[:,2]+sl*P[:,0]],(v-u)*rm/2*1.045,TH/2+.085+q.uniform(0,.04),hh,300+k*13,f'rim{k}')
    # 바닥: 비스듬한 널. 앞은 반듯하게 잘려 널 끝이 보임
    fl=sg.Polygon([at(a,R+.10) for a in np.linspace(-math.pi,math.pi,161)[:-1]]).intersection(sg.box(-9,FY,9,9)); ca,sa=math.cos(TA),math.sin(TA); to=lambda p:np.c_[p[:,0]*ca-p[:,1]*sa,p[:,0]*sa+p[:,1]*ca]; PL=[]; y=-4.6; k=0
    while y<4.6:
        w=.335*q.uniform(.94,1.06); x=-6-q.uniform(0,2.)
        while x<6: L=q.uniform(1.9,3.3); p=sg.Polygon(to(np.array([(x,y),(x+L,y),(x+L,y+w),(x,y+w)]))).intersection(fl); PL+=[s for s in polys(p.buffer(-.016,join_style='mitre').buffer(.010)) if s.area>.012]; x+=L
        y+=w; k+=1
    PL=[sg.Polygon(p.exterior) for p in PL]; boards_mesh(PL,-.032,.032,'planks',seed=2); flat(fl.buffer(-.01),lambda xy:0*xy[:,0]-.045,'under',area=.3,ds=.3)
    cliff(sg.Polygon([at(a,R+TH*.62) for a in np.linspace(-math.pi,math.pi,121)[:-1]]).intersection(sg.box(-9,FY-.10,9,9)),-.075,-.85,77,'base',lean=.05,amp=.07,ds=.18,row=.42,r=.05,top=True,sharp=12)
    class Wood(Stones):      # 널: 널마다 결이 다름
        def raster(s,TW,TH,wx,wy,ppm): super().raster(TW,TH,wx,wy,ppm); s.X=wx.inv((np.arange(TW)+.5)/TW); s.Y=wy.inv(1-(np.arange(TH)+.5)/TH); r=np.random.default_rng(9); s.o=r.uniform(-40,40,(len(s.L)+1,2)); s.nz=r.standard_normal((1024,1024)).astype('f4'); s.nz=cv2.GaussianBlur(np.tile(s.nz,(3,3)),(0,0),2.2)[1024:2048,1024:2048]; s.nz/=s.nz.std()
        def over(s,c,a,b,mask=None):
            m=s.m[a:b].ravel(); Gx,Gy=np.meshgrid(s.X,s.Y[a:b]); x,y=Gx.ravel(),Gy.ravel(); u=x*ca+y*sa+s.o[m,0]; v=-x*sa+y*ca+s.o[m,1]; f=lambda fu,fv,k:cv2.remap(s.nz,((u*fu+k*37)%1024).astype('f4').reshape(b-a,-1),((v*fv+k*91+3*np.sin(u*1.3+k))%1024).astype('f4').reshape(b-a,-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP).ravel()
            g=.55*f(9,150,1)+.45*f(4,60,2)+.40*f(22,420,3); ln=np.exp(-(np.abs(((v*7.3+.55*np.sin(u*1.1)+.3*f(3,20,4))%1)-.5)/.035)**2)*(f(5,9,5)>.15); k=s.c[np.maximum(m-1,0)]; al=s.a[a:b].ravel(); di=s.din[a:b].ravel(); gr=(s.gx[a:b]*.55+s.gy[a:b]*.83).ravel(); k=k*(1+.050*g-.17*ln+.30*np.exp(-(((x+1.62)*.80+(y-.12)*.60)/1.15)**2-(((x+1.62)*-.60+(y-.12)*.80)/.62)**2))[:,None]*np.array([1.02,1.,.97]); k=mixc(k,s.lite,np.clip(gr*.5,0,1)*np.exp(-(di/.022)**2)*.5); k=k*(1-.42*np.exp(-(di/.010)**1.4))[:,None]; return s.j*(1-al[:,None])+k*al[:,None]
    WS=Wood(PL,['#d1a16f','#c99866','#d8aa79','#c29160','#d2a272'],3,'#5f3a22',lite='#f0cfa0')
    WA=math.radians(-52); wx_,wy_=at(WA,R-.35)
    def paint(F,xy): return np.broadcast_to(PAL['path'],(len(xy),3)).copy()
    spots=[(.05,.92,.60,.50)]+[(*at(math.radians(a),R-.20),.30,.45) for a in range(-10,86,8)]
    P=[]; obst=[(.05,.92,.80)]+[(.05+1.10*math.sin(math.radians(a)),.92+1.10*math.cos(math.radians(a)),.24) for a in (-90,-60,60,90)]
    wk=sg.Polygon([at(a,R-.42) for a in np.linspace(-math.pi,math.pi,161)[:-1]]).intersection(sg.box(-9,FY+.30,9,9)).difference(sec(math.radians(-8),math.radians(82),R-.95,R+1)).difference(shapely.union_all([sg.Point(*p).buffer(.5) for p in (at(-AE,R+.1),at(AE,R+.1))]))
    finish('book',(-4.8,4.8,-4.9,3.9),(-4.0,4.0,-3.7,3.0),paint,lambda xy:dict(n=fb(xy,1.1,3,21)),lambda xy:shapely.contains_xy(wk,xy[:,0],xy[:,1]),SEA,lambda xy:np.zeros(len(xy),bool),dict(TREES=[],BUSH=[],ROCK=[],TUFT=[],PALMS=[],SET=[['Boul2',*at(math.radians(-84),R-.42),0.72,.4,0.,[.80,.68,.82]],['Boul1',*at(math.radians(-90),R-.36),.42,1.4,0.,[.80,.68,.82]]],LOW=[]),obst,spots,stones=WS,ao=.85,TW=3072,m=(.03,.03),hmax=4,strata=dict(base='#8f7793',c=['#937a94','#ab909f','#7d6682','#a0879c'],h=[.40,.33,.44,.30]),bnd=(-6,6,-6,5))
