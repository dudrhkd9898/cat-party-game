# 닭 (받은 그림 12). hen_ref.py 가 그림에서 딴 윤곽(ref2/hen/meas.json)대로 부피를 만들고 겉면을 뜸. 단위 = 그림의 점(px), 내보낼 때 미터. x 옆 · y 위(그림의 아래가 큼) · z 앞. python3 hen.py → co/data/fine_hen.json
import sys, json, math, time; sys.path.insert(0,'/home/claude/ch1/tools/fine'); sys.path.insert(0,'/home/claude/ch1/tools')
import bpy, bmesh, numpy as np; from skimage.measure import marching_cubes; from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d, map_coordinates; from mathutils.bvhtree import BVHTree; from lib import occl, sm; from pack import enc; import pymeshlab, cv2
FT=546.; S=.36/(FT-168); t0=time.time(); nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16) for i in (0,2,4)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
CREAM,RED,BEAK,LEG=lin('#f1eedd'),lin('#e2605c'),lin('#f6ad42'),lin('#f3a53e')
# ── 그림에서 딴 줄: 높이 y → 반너비 a, 앞 f, 뒤 b (가운데에서) ──
A={211:0,212.5:27,216:39,224:54,236:66,248:75,260:80,272:84,284:86.3,296:88,308:91,320:93.7,326:93.8,332:92.8,344:88,356:79,364:71.5,370:67,376:66.3,384:68.5,392:71.5,404:76,416:79.5,428:81.5,440:81.5,452:79.5,464:75.5,476:67,486:54,494:36,499:17,501:0}
F_={211:0,212.5:26,216:37,224:51,236:64,248:73,260:80,272:83,284:85.5,296:86.5,308:86.5,320:85.5,332:83,344:78,356:71,364:66,370:63.5,376:63.5,384:67.5,392:71,404:74.5,416:76,428:76,440:74,452:69.5,464:63,476:53,486:40,494:26,499:13,501:0}
B_={211:0,212.5:26,216:37,224:50,236:63,248:72,260:78,272:82,284:84.5,296:86,308:85.5,320:84,332:80,344:74,356:66,361:63,368:66,376:74,384:81.5,392:87,404:92,416:95,428:96,440:95,452:91,464:84,476:72,486:57,494:37,499:18,501:0}
def prof(D,sg=2.4): k=np.array(sorted(D),float); y=np.arange(205,508,.5); v=PchipInterpolator(k,[D[q] for q in sorted(D)])(np.clip(y,k[0],k[-1])); return y,np.maximum(gaussian_filter1d(v,sg*2),0)
PA,PF,PB=[prof(d) for d in (A,F_,B_)]; at=lambda P,y:np.interp(y,P[0],P[1])
cz=lambda y:-13*sm(376,440,y)      # 몸통에서 가장 넓은 곳
ell2=lambda x,y,z,c,r_:(lambda q,g:(q-1)*q/(g+1e-9))(np.sqrt(((x-c[0])/r_[0])**2+((y-c[1])/r_[1])**2+((z-c[2])/r_[2])**2),np.sqrt(((x-c[0])/r_[0]**2)**2+((y-c[1])/r_[1]**2)**2+((z-c[2])/r_[2]**2)**2))
smin=lambda a,b,k:(lambda h:b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
def core(x,y,z):
    a=np.maximum(at(PA,y),.4); c=cz(y); f=np.maximum(at(PF,y)-c,.4); b=np.maximum(at(PB,y)+c,.4); d=np.where(z>c,f,b); u=x/a; k=np.clip(u*u,0,1); v=(z-c)/d/(1-np.where(z>c,.14*4*k*(1-k)*(1-sm(345,375,y))*sm(225,265,y),0)); q=np.sqrt(u*u+v*v)+1e-6; e=np.maximum((q-1)*q/np.sqrt((u/a)**2+(v/d)**2+1e-12),211.5-y); k=sm(470,488,y); return e*(1-k)+ell2(x,y,z,(0,451,-10.5),(80,50,77))*k
def R(rx=0,ry=0,rz=0): a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]]); Z=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]]); return Y@X@Z
def ell(x,y,z,c,r,M=None,p=2.):      # 타원 덩어리까지의 거리(어림)
    q=np.stack([x-c[0],y-c[1],z-c[2]],-1).astype('f4'); q=q@np.asarray(M,'f4') if M is not None else q; r=np.array(r,'f4'); k=((np.abs(q/r))**p).sum(-1)**(1/p); g=np.sqrt(((q/r/r)**2).sum(-1))+1e-9; return (k-1)*np.where(p==2.,k/g,r.min())
def cone(x,y,z,P,Rr,sx=1.):      # 굵기가 바뀌는 굽은 관(점 사이를 이음)
    d=None
    for (p,q),(r0,r1) in zip(zip(P[:-1],P[1:]),zip(Rr[:-1],Rr[1:])):
        p,q=np.array(p,'f4'),np.array(q,'f4'); v=q-p; X=np.stack([(x-p[0])/sx,y-p[1],z-p[2]],-1).astype('f4'); v=v/np.array([sx,1,1],'f4'); t=np.clip(X@v/(v@v),0,1); e=np.linalg.norm(X-t[...,None]*v,axis=-1)-(r0+(r1-r0)*t); d=e if d is None else np.minimum(d,e)
    return d
def grad(f,P,e=.5): return np.stack([f(*(P+d).T)-f(*(P-d).T) for d in np.eye(3)*e],-1)/(2*e)
def fnorm(P,T): return np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
def stick(f,P,n=3):      # 점을 겉면에 딱 붙임
    for _ in range(n): g=grad(f,P); P=P-np.clip(f(*P.T)/np.maximum((g*g).sum(1),1e-3),-1.2,1.2)[:,None]*g
    return P
def surf(f,lo,hi,h,tris,name='m',adapt=True):      # 부피 → 겉면 → 고른 삼각형으로 줄이기 → 겉면에 다시 붙이기
    ax=[np.arange(a,b+h,h,dtype='f4') for a,b in zip(lo,hi)]; X=np.meshgrid(*ax,indexing='ij'); V=f(*X); v,fc,_,_=marching_cubes(np.asarray(V,'f4'),0.,spacing=(h,)*3); v=stick(f,v+np.array(lo)); ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(v,fc)); ms.meshing_merge_close_vertices(); ms.apply_coord_taubin_smoothing(stepsmoothnum=4)
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=tris,qualitythr=.7,planarquadric=True,planarweight=.002,preservenormal=True,optimalplacement=True); m=ms.current_mesh(); P,T=m.vertex_matrix(),m.face_matrix().astype(int); P=stick(f,P); G=grad(f,P); N=nrm(G); a=np.zeros_like(P); w=fnorm(P,T)
    if (w*N[T].mean(1)).sum()<0: T=T[:,::-1]; w=-w
    for k in range(3): np.add.at(a,T[:,k],w)
    a=nrm(a); N=nrm(np.where(((a*N).sum(1)<.8)[:,None],a,N*.7+a*.3)); print(f'{name:8s} 점 {len(P)} 면 {len(T)} {time.time()-t0:.1f}초',flush=True); return P,N,T
smax=lambda a,b,k:-smin(-a,-b,k)
M3=lambda P:np.stack([P[...,0]*S,(FT-P[...,1])*S,P[...,2]*S],-1)
OUT={}; OCC=[]
def ease(o,T,n=3):      # 그늘을 이웃 점과 고르게
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.r_[E,E[:,::-1]]; c=np.bincount(E[:,0],minlength=len(o)).clip(1)
    for _ in range(n): o=.4*o+.6*np.bincount(E[:,0],o[E[:,1]],len(o))/c
    return o
def put(name,P,N,T,col,ao=1.,far=26,extra=None,own=True,soft=None):      # 틈의 그늘은 따뜻하고 짙은 색으로 점 색에 바로 칠함
    Q=M3(P); n=nrm(N*[1,-1,1]); T=T[:,::-1]; occ=([(Q,T)] if own else [])+(extra or []); from lib import bvh; o=occl(bvh(occ),Q,n,far=far*S,n=40,lift=.0009) if ao else np.ones(len(Q)); c=np.broadcast_to(col,(len(Q),3)).copy() if np.ndim(col)==1 else col.copy(); o=ease(o,T); o=o if soft is None else 1-(1-o)*soft; k=(ao*(1-o))[:,None]; c=c*(1-k*np.array([.46,.60,.74])); OUT[name]=enc(Q,n,np.c_[np.clip(c,0,1),np.ones(len(Q))],T.ravel()); return c
# ── 도톰한 조각: 평면 모양까지의 거리 d2(안쪽이 양수)와 바닥에서 뜬 높이 w → 가장자리가 둥근 판 ──
rext=lambda d2,w,T,c:(lambda a,b:np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-c)(c-d2,w-T+c)
circ2=lambda u,v,a,b,r_:r_-np.hypot(u-a,v-b)
def cap2(u,v,p,q,r0,r1): p,q=np.array(p,float),np.array(q,float); w=q-p; t=np.clip(((u-p[0])*w[0]+(v-p[1])*w[1])/(w@w),0,1); return r0+(r1-r0)*t-np.hypot(u-p[0]-w[0]*t,v-p[1]-w[1]*t)
def oval2(u,v,c,rx,ry,deg): a=math.radians(deg); x=(u-c[0])*math.cos(a)+(v-c[1])*math.sin(a); y=-(u-c[0])*math.sin(a)+(v-c[1])*math.cos(a); k=np.hypot(x/rx,y/ry)+1e-6; return (1-k)*k/np.sqrt((x/rx/rx)**2+(y/ry/ry)**2+1e-9)
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
def field(M,u0,v0,h,sg):      # 켜진 칸(M[v,u]) → 어디서나 물을 수 있는 거리
    D=gaussian_filter((edt(M)-edt(~M))*h,sg/h); return lambda u,v:map_coordinates(D,[np.clip((v-v0)/h,0,D.shape[0]-1).ravel(),np.clip((u-u0)/h,0,D.shape[1]-1).ravel()],order=1).reshape(np.shape(u))
def trace(P,box,h=.25,sg=.9):      # 점을 이은 부드러운 닫힌 선 → 거리
    P=np.array(P,float); n=len(P); t=np.linspace(0,1,9)[:-1,None]; C=[]
    for i in range(n): a,b,c,d=[P[(i+k)%n] for k in (-1,0,1,2)]; C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    C=np.concatenate(C); u0,u1,v0,v1=box; M=np.zeros((int((v1-v0)/h),int((u1-u0)/h)),'u1'); cv2.fillPoly(M,[np.round((C-[u0,v0])/h*16).astype(np.int32)],1,shift=4); return field(M>0,u0,v0,h,sg)
def shape2(f,u0,u1,v0,v1,sg=.8,h=.25): U,V=np.meshgrid(np.arange(u0,u1,h),np.arange(v0,v1,h)); return field(f(U,V)>0,u0,v0,h,sg)      # 여러 동그라미를 합친 모양의 참 거리
# ── 몸 한 덩어리: 머리 · 목 · 몸 · 허벅지 · 꼬리 ── 깃: 뿌리, 끝, 폭 둘, 기운 각
TAIL=[((0,412,-94),(0,377.5,-136),18,17.5,0,1.95),((13,418,-94),(24,394,-141),16,15,28,1.75),((-13,418,-94),(-24,394,-141),16,15,-28,1.75),((25,430,-90),(38,415,-136),15,13,50,1.7),((-25,430,-90),(-38,415,-136),15,13,-50,1.7)]
LOBE=[(-41.5,398,9.8),(-24.5,408.5,11.3),(0,413.5,16.4),(24.5,408.5,11.3),(41.5,398,9.8)]
def _bib(x,y): d=np.max([circ2(x,y,a,b,q) for a,b,q in LOBE],0); top=np.where(np.abs(x)<50,np.interp(x,[p[0] for p in LOBE],[p[1]+2 for p in LOBE])-y,-9.); return np.maximum(d,top)
bib=shape2(_bib,-80,80,340,450,.9)
def body(x,y,z):
    d=core(x,y,z); d=d-np.where(z>0,3.0*sm(-1.4,2.6,bib(x,y))*sm(378,398,y),0)
    d=smin(d,cone(x,y,z,[(0,435,-52),(0,433,-78)],[53,44],1.05),24.); d=smin(d,ell2(x,y,z,(0,428,-92),(36,25,30)),20.); d=smin(d,np.minimum(ell(x,y,z,(36,488,-26),(18.5,19.5,22)),ell(x,y,z,(-36,488,-26),(18.5,19.5,22))),12.)
    t=None
    for p,q,w0,w1,rl,fl in TAIL:      # 납작한 꽃잎 모양 깃
        p,q=np.array(p,'f4'),np.array(q,'f4'); v=q-p; vn=nrm(v); s0=nrm(np.cross(vn,[0,1,0])); u0=np.cross(s0,vn); a=math.radians(rl); s_=(s0*math.cos(a)+u0*math.sin(a)).astype('f4'); u_=(u0*math.cos(a)-s0*math.sin(a)).astype('f4'); X=np.stack([x-p[0],y-p[1],z-p[2]],-1).astype('f4'); tt=np.clip(X@v/(v@v),0,1); e=X-tt[...,None]*v; h=np.sqrt((e@s_)**2+(e@u_*fl)**2+(X@vn.astype('f4')-tt*np.linalg.norm(v))**2); f=(h-(w0+(w1-w0)*tt))*.75; t=f if t is None else smin(t,f,3.5)
    d=smin(d,t,8.)
    for c,X,Y,n in SOCK:      # 눈구멍: 얼굴에서 타원 모양으로 파냄
        q=np.stack([x-c[0],y-c[1],z-c[2]],-1); a,b,h=q@X,q@Y,q@n; cut=np.maximum(-oval2(a,b,(0,0),OPEN[0],OPEN[1],0),-10.-h); d=np.where(np.abs(h)<26,smax(d,-cut,2.4),d)
    return d
# ── 날개 ── 접은 날개는 몸 겉면을 따라 감음: (그림의 옆 x, y) 평면의 조각을 몸 위에 얹음
COV=[(461,375.8),(478,377.5),(494.5,383.5),(506,390.5),(514,398),(518.3,406),(516.5,413),(511,415.2),(513.7,421),(512,428.5),(506,432.8),(498.8,431.8),(498.8,438.5),(494.8,445),(488,448.4),(480,447.5),(474.8,445),(475.2,451),(470.8,457.2),(464,459),(455,453.5),(444,442),(435,431),(429,420),(426.8,408),(428.8,396),(435.5,385),(447,378)]
FE=[((505,408),(535,424),11,6),((497,420),(538.5,439),14,8.4),((484,434),(535.5,451),13,7.4),((466,446),(515,461.5),11,6)]
def fan(cov,F,box,LV):      # 겹친 깃: 전체 모양과 겹마다의 높이
    fc=shape2(cov,*box); fs=[shape2(lambda u,v,q=q:cap2(u,v,*q),*box) for q in F]; al=shape2(lambda u,v:np.max([cov(u,v)]+[cap2(u,v,*q) for q in F],0),*box)
    def lay(u,v):
        L=LV[0]*sm(-1.2,1.8,fc(u,v)); 
        for k,f in enumerate(fs): q=f(u,v); L=np.maximum(L,(LV[k+1]-1.6*(1-np.clip(q/7,0,1))**2)*sm(-1.2,1.4,q))
        return L
    def line(u,v):      # 겹의 가장자리(칠할 가는 그늘)
        K=np.exp(-((fc(u,v)+.9)/1.9)**2); up=fc(u,v)
        for f in fs: K=np.maximum(K,np.exp(-((f(u,v)+.9)/1.8)**2)*sm(-.4,-2.,up)); up=np.maximum(up,f(u,v))
        return K
    return al,lay,line
fal,flay,fline=fan(trace(COV,(400,570,350,490)),FE,(400,570,350,490),(8.8,6.6,5.0,3.4,1.8))
def wing_fold(x,y,z): w=smin(core(np.maximum(x,12),y,z),x-53,8.)+.5; u=446-z; return smax(rext(fal(u,y)*.62,(w-flay(u,y))/(1-.34*sm(432,466,y)-.22*sm(396,378,y)),13.4,12.8),-(w+5),9.)
OF=[((1398,353),(1445.5,322),15,8.6),((1398,367),(1444.5,350.5),13,10),((1390,379),(1431.5,378),13,11.2),((1383,388),(1412.5,395.5),13,11.2),((1373,395),(1395,406.5),12,10.2),((1364,400),(1379,414),11,9.6)]
OCOV=[(1345,374),(1355,366.5),(1368,357),(1388,343.5),(1405,337),(1418,333.5),(1424,337),(1423.8,345),(1420.5,351),(1416.5,355.5),(1419.6,361),(1418,369),(1410,374.8),(1412,380.5),(1408,387),(1399,389.6),(1396.5,394),(1391.5,397.6),(1384.6,397.5),(1384,403.5),(1380,408.2),(1372,409),(1362,406),(1350,412),(1335,404),(1335,385)]
oal,olay,oline=fan(trace(OCOV,(1310,1480,290,450)),OF,(1310,1480,290,450),(6.4,4.9,4.1,3.3,2.5,1.8,1.2))
bendz=lambda x:.0016*np.maximum(x-60,0)**2
def wing_open(x,y,z): u=x+1290.5; return rext(oal(u,y)*.42,np.abs(z-bendz(x))-olay(u,y),5.8,5.7)
# ── 볏, 부리, 고기수염, 눈, 다리 ──
from PIL import Image
def _comb():
    I=np.asarray(Image.open('/home/claude/ch1/ref2/12.png').convert('RGB')).astype(int)[150:262,360:520]; M=(I[...,0]-I[...,1]>58).repeat(4,0).repeat(4,1); from scipy.ndimage import label,binary_fill_holes; L,n=label(M); M=binary_fill_holes(L==1+np.argmax([(L==q+1).sum() for q in range(n)])); M=gaussian_filter(M.astype(float),4)>.5
    v,u=np.meshgrid(150+np.arange(M.shape[0])/4,360+np.arange(M.shape[1])/4,indexing='ij'); base=core(np.zeros_like(u),v,446-u); return field(M|((base<4)&(base>-16)&(u>394)&(u<482)),360,150,.25,1.8)
fcomb=_comb()
def comb(x,y,z): return rext((fcomb(446-z,y)+.8)*.66,np.abs(x),15.7,15.6)
mouth=lambda x,u:329+np.clip(u,0,1.1)**1.3*(9.5*(1-np.clip(np.abs(x)/32,0,1)**2)+3.5*np.exp(-(x/8)**2)); soft=lambda x,W,e=4.:(np.hypot(x,e)-e)/(math.hypot(W,e)-e)
ubk=lambda z:np.clip((z-79)/37.5,-1.5,1.6)
slim=lambda u:1-.80*np.clip(u,0,1)**1.15      # 위에서 본 그림: 앞으로 갈수록 세모로 좁아짐
def beak(x,y,z): u=ubk(z); ym=mouth(x,u); w=soft(x/slim(u),32.5); h=(ym-y)/26.2; k=(w**1.5+np.maximum(h,0)**1.05)**(1/1.25); return smax((np.sqrt(k*k+np.maximum(u,0)**2.5)-1)*15,y-ym,1.4)
def jaw(x,y,z): u=ubk(z); ym=mouth(x,u); w=soft(x/slim(u),32.); h=(y-329)/(24-17*np.clip(u,0,1)**.8); k=(w**1.7+np.maximum(h,0)**1.5)**(1/1.6); return smax((np.sqrt(k*k+np.maximum(u/.93,0)**4)-1)*11,ym+.35-y,1.)
def wattle(x,y,z): f=lambda s:smin(ell(x,y,z,(s*11.3,366,73),(12.2,15.5,12.5)),ell(x,y,z,(s*6.5,350,74),(8,12,9)),7.); return smin(f(1),f(-1),3.)
HX,HZ=36.5,-24      # 다리 자리
def leg(x,y,z):      # 바깥으로 벌어진 발. 발가락은 발목에서 비스듬히 내려와 땅에 닿음
    d=cone(x,y,z,[(HX+.5,490,HZ-1),(HX+.5,506,HZ),(HX+.5,523,HZ+1)],[8.4,7.9,8.6])
    for dx,dz,r,yt in ((17,43,6.3,539.6),(38,21,6.1,539.4),(-14,33,5.9,539.8),(-9,-19,5.6,538)): d=smin(d,cone(x,y,z,[(HX+.5,524,HZ+1),(HX+dx*.42,532.5,HZ+1+dz*.42),(HX+dx*.75,537.4,HZ+1+dz*.75),(HX+dx,yt,HZ+1+dz)],[8.4,7.6,7.2,r]),3.5)
    return np.maximum(d,y-545.6)
def bone_w(P): return 1-sm(362,384,P[:,1])      # 머리를 따르는 무게
EYE=(46.,299.5)
def eye_frame(s):      # 눈이 놓이는 자리: 얼굴 겉면과 그 방향
    x,y=s*EYE[0],EYE[1]; z=80.
    for _ in range(40): z-=float(core(np.array(x),np.array(y),np.array(z)))*.8
    e=.5; g=np.array([float(core(*(np.array([x,y,z])+np.eye(3)[k]*e))-core(*(np.array([x,y,z])-np.eye(3)[k]*e))) for k in range(3)]); n=nrm(g); X=nrm(np.cross([0,-1,0],n)); X=X if X[0]>0 else -X; Y=np.cross(n,X); Y=Y if Y[1]>0 else -Y; return np.array([x,y,z]),X,Y,n
SOCK=[eye_frame(1),eye_frame(-1)]; OPEN=(22.,20.3); BALL=(25.5,23.6,7.6,-.5)      # 눈구멍 크기, 눈알(반지름 둘, 볼록한 높이, 맨 앞이 얼굴 겉면에서 들어간 만큼)
def ball(a,b): return BALL[3]-BALL[2]*(1-np.sqrt(np.clip(1-(a/BALL[0])**2-(b/BALL[1])**2,0,1)))      # 눈알 겉면의 높이
def disc(fr,cx,cy,rx,ry,up,nr=12,na=44):      # 눈알 겉면에 딱 붙은 동그란 조각
    c,X,Y,n=fr; t=np.linspace(0,2*np.pi,na,endpoint=False); K=np.array([(0,0)]+[(q*np.cos(w),q*np.sin(w)) for q in np.linspace(0,1,nr)[1:] for w in t]); a,b=cx+rx*K[:,0],cy+ry*K[:,1]; f=lambda a,b:c+X*a[:,None]+Y*b[:,None]+n*(ball(a,b)+up)[:,None]; P=f(a,b); e=.2; N=nrm(np.cross(f(a+e,b)-f(a-e,b),f(a,b+e)-f(a,b-e))); N=N*np.sign((N@n))[:,None]
    T=np.array([(0,1+i,1+(i+1)%na) for i in range(na)]+[q for k in range(nr-2) for i in range(na) for q in ((1+k*na+i,1+(k+1)*na+i,1+(k+1)*na+(i+1)%na),(1+k*na+i,1+(k+1)*na+(i+1)%na,1+k*na+(i+1)%na))]); return P,N,(T if (fnorm(P,T)@n).sum()>0 else T[:,::-1]),K
def onface(P,n):      # n 방향으로 밀어 (파내기 전) 얼굴 겉면에 놓음
    for _ in range(30): P=P-n*(core(*P.T)*.8)[:,None]
    return P
blush=lambda P:sum(np.exp(-(((P[:,0]-s*66)/17)**2+((P[:,1]-333)/12.5)**2)**1.3) for s in (1,-1))*(P[:,2]>0)
tone=lambda P:(lambda k:CREAM*(1-k)+lin('#f3a59b')*k)(blush(P)[:,None]*.55)
def skin(fr,upper=None,nr=13,na=44):      # 감은 눈의 살갗: 얼굴 겉면 그대로라 이음새가 안 보임. upper(u) 는 눈꺼풀의 아래 선 높이(-1 위 ~ 1 아래)
    c,X,Y,n=fr; R0=(OPEN[0]+7,OPEN[1]+6.5); t=np.linspace(np.pi,2*np.pi,na//2+1) if upper else np.linspace(0,2*np.pi,na+1); Q=np.array([(q*np.cos(w),q*np.sin(w)) for q in np.linspace(0,1,nr) for w in t]); m=len(t)
    if upper: S_=np.sqrt(np.clip(1-Q[:,0]**2,0,1)); Q[:,1]=-S_+(Q[:,1]+S_)/np.maximum(S_,1e-6)*np.maximum(S_+upper(Q[:,0])*np.minimum(1,S_*2),0)
    def f(u,v): q=np.hypot(u,v); return onface(c+X*(R0[0]*u)[:,None]+Y*(R0[1]*v)[:,None],n)+n*(.45+(1.3 if upper else .5)*np.clip(1-(q/.8)**2,0,1)-1.0*sm(.80,1.0,q))[:,None]
    u,v=Q.T; P=f(u,v); N=nrm(grad(core,P)); T=np.array([q for i in range(nr-1) for j in range(m-1) for q in ((i*m+j,(i+1)*m+j,(i+1)*m+j+1),(i*m+j,(i+1)*m+j+1,i*m+j+1))]); T=T if (fnorm(P,T)*N[T].mean(1)).sum()>0 else T[:,::-1]; C=tone(P)
    if SKINC is not None: C=C*(1-(w:=sm(.62,.98,np.hypot(u,v))[:,None]))+SKINC(P)*w
    if upper:      # 눈꺼풀의 두께
        k=29; u=np.linspace(-.80,.80,k); v=upper(u)*np.minimum(1,np.sqrt(1-u*u)*2); A=f(u,v); B=np.concatenate([A,A+Y*1.0-n*.9,A+Y*.9-n*5.]); M=np.concatenate([np.broadcast_to(nrm(n*.7+Y*.7),A.shape),np.broadcast_to(Y,A.shape),np.broadcast_to(Y,A.shape)]); G=np.array([q for i in range(2) for j in range(k-1) for q in ((i*k+j,(i+1)*k+j,(i+1)*k+j+1),(i*k+j,(i+1)*k+j+1,i*k+j+1))]); G=G if (fnorm(B,G)*M[G].mean(1)).sum()>0 else G[:,::-1]; T=np.concatenate([T,G+len(P)]); P=np.concatenate([P,B]); N=np.concatenate([N,M]); C=np.concatenate([C,np.repeat([CREAM*.95,CREAM*[.84,.77,.70],CREAM*[.66,.56,.47]],k,0)])
    return P,N,T,C
SKINC=None      # 몸의 칠이 끝나면 그 색을 가까운 점에서 가져오는 함수가 들어감
def merge(L): o=0; R_=[[],[],[],[]]; [([R_[k].append(v) for k,v in enumerate((P,N,T+sum(len(q) for q in R_[0]),C))]) for P,N,T,C in L]; return [np.concatenate(v) for v in R_]
def eyes():      # 눈구멍 안의 눈알: 흰자, 검은자(아래로 갈수록 갈색), 반짝임이 모두 한 겉면에 놓임
    L=[]
    for s,fr in zip((1,-1),SOCK):
        w=disc(fr,0,0,BALL[0]*.995,BALL[1]*.995,0,18,56); L.append((*w[:3],np.broadcast_to(lin('#fdffff'),(len(w[0]),3)))); d=disc(fr,-s*3.2,1.1,17.2,17.4,.28,16,56); u,v=d[3].T; k=(sm(.62,1.02,np.hypot(u*.92,v+.20))*sm(-.15,.45,v))[:,None]; L.append((*d[:3],lin('#17100f')*(1-k)+lin('#7d4a33')*k)); h=disc(fr,-s*3.2-2.6,-7.8,5.2,4.9,.5,7,28); L.append((*h[:3],np.broadcast_to(lin('#e8e3e4'),(len(h[0]),3))))
    return merge(L)
def arcs(f):      # 감은 눈·웃는 눈
    L=[]
    for s in (1,-1):
        c,X,Y,n=eye_frame(s); t=np.linspace(-1,1,17); P=[]; L.append(skin((c,X,Y,n)))
        for q in t:
            p=c+X*q*16+Y*f(q)
            for _ in range(20): p=p-n*float(core(*[np.array(v) for v in p]))*.8
            P.append(p+n*1.5)
        P=np.array(P); tg=nrm(np.gradient(P,axis=0)); b=nrm(np.cross(np.broadcast_to(n,P.shape),tg)); a=np.linspace(0,2*np.pi,9)[:-1]; r=2.1*np.clip(np.sqrt(1-np.abs(t)**4)+.15,0,1); V=np.concatenate([P[i]+r[i]*(np.cos(a)[:,None]*b[i]+np.sin(a)[:,None]*n) for i in range(17)]); N=np.concatenate([np.cos(a)[:,None]*b[i]+np.sin(a)[:,None]*n for i in range(17)]); T=np.array([q for i in range(16) for j in range(8) for q in ((i*8+j,(i+1)*8+j,(i+1)*8+(j+1)%8),(i*8+j,(i+1)*8+(j+1)%8,i*8+(j+1)%8))]); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); T=T if (fn*N[T[:,0]]).sum()>0 else T[:,::-1]; L.append((V,N,T,np.broadcast_to(lin('#4a3027'),(len(V),3))))
    return merge(L)
def lids(lv,sl,bow=.0): return merge([skin(fr,lambda u,s=s:lv+sl*s*u-bow*(1-(u/.8)**2)) for s,fr in zip((1,-1),SOCK)])      # lv 높이, sl 바깥쪽이 처지는 만큼, bow 가운데가 올라간 만큼
if __name__=='__main__':
    P,N,T=surf(body,(-112,206,-168),(112,512,92),1.0,24000,'몸'); bl=blush(P); ln=.05*np.exp(-((bib(P[:,0],P[:,1])+.6)/1.5)**2)*(P[:,2]>0)*sm(380,398,P[:,1]); c=CREAM*(1-ln[:,None]*[.8,1.,1.25])*(1-bl[:,None]*.55)+lin('#f3a59b')*bl[:,None]*.55
    Bk=surf(beak,(-40,295,55),(40,345,122),.6,3600,'윗부리',1); W=surf(wattle,(-30,335,55),(30,386,92),.9,1500,'고기수염',1); Cb=surf(comb,(-20,162,-52),(20,250,72),.9,2800,'볏',1); J=surf(jaw,(-36,322,45),(36,356,120),.6,2000,'아랫부리',1); Wf=surf(wing_fold,(40,370,-112),(118,482,44),.8,9000,'접은날개',1); Wo=surf(wing_open,(34,304,-13),(172,436,34),.8,9000,'편날개',1); Lg=surf(leg,(6,486,-56),(92,548,36),1.0,2600,'다리',1)
    flip=lambda t:t[:,::-1]; oc=lambda q:(M3(q[0]),flip(q[2])); mir=lambda q:(M3(q[0]*[-1,1,1]),q[2])
    Cb_=put('HenBody',P,N,T,c,1.,30,extra=[oc(Bk),oc(W),oc(Cb),oc(Wf),mir(Wf),oc(eyes())],soft=1-.75*(P[:,2]>0)*sm(388,398,P[:,1])*(1-sm(436,450,P[:,1]))*(1-sm(50,62,np.abs(P[:,0])))); from scipy.spatial import cKDTree; K=cKDTree(P); SKINC=lambda q:(lambda d,i:(Cb_[i]*(1/(d+.3))[...,None]).sum(1)/(1/(d+.3)).sum(1)[:,None])(*K.query(q,k=6)); w=bone_w(P); import base64; OUT['HenBody']['hw']=base64.b64encode(np.round(w*255).astype('u1').tobytes()).decode()
    ho=sum(np.exp(-(((Bk[0][:,0]-s*10.4)/1.9)**2+((Bk[0][:,1]-316)/2.6)**2)) for s in (1,-1))*(Bk[0][:,2]>78); put('HenBeak',*Bk,BEAK*(1-.72*ho[:,None]),.9,14,extra=[(M3(P),flip(T)),oc(J)]); u=nrm(J[1]); red=0*sm(-.55,-.85,u[:,1])[:,None]; put('HenJaw',*J,lin('#ffac44')*(1-red)+lin('#c2584e')*red,.45,10,extra=[(M3(P),flip(T)),oc(Bk)]); put('HenWattle',*W,RED,.9,18,extra=[(M3(P),flip(T))]); put('HenComb',*Cb,RED,1.,18,extra=[(M3(P),flip(T))])
    sh=lambda k:CREAM*(1-.15*k[:,None]*[.8,1.,1.25]); put('HenFold',*Wf,sh(fline(446-Wf[0][:,2],Wf[0][:,1])),1.,20); put('HenWing',*Wo,sh(oline(Wo[0][:,0]+1290.5,Wo[0][:,1])),1.,18); put('HenLeg',*Lg,LEG,.9,16)
    for n,q in (('HenShut',arcs(lambda t:5-4.6*t*t+0)),('HenJoy',arcs(lambda t:-6+11*t*t)),('HenLids',lids(-.06,0)),('HenSad',lids(-.14,.34,.12)),('HenGlare',lids(-.16,-.30))): put(n,q[0],q[1],q[2],q[3],0)
    q=eyes(); put('HenEyes',*q,.42,11,extra=[(M3(P),flip(T))],own=False)
    json.dump({'S':S,'geo':OUT},open('/home/claude/ch1/co/data/fine_hen.json','w'),separators=(',',':')); import os; print('닭',os.path.getsize('/home/claude/ch1/co/data/fine_hen.json')//1024,'KB',round(time.time()-t0,1),'초')
