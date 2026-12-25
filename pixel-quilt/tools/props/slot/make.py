# 미니게임 룰렛 기계(2026-12-25, 사용자 그림 slot-*-2026-12-25.png): 그림 100점 = 1칸. 앞 = -Y, 바닥 z = 0
import bpy, sys, numpy as np
from mathutils import Matrix, Vector
OUT=sys.argv[1]; NC,NE=14,8; N=4*(NC+NE)
bpy.ops.wm.read_factory_settings(use_empty=False)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for d in (bpy.data.meshes,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.collections): [d.remove(x) for x in list(d)]
S=bpy.context.scene; S.name='룰렛 기계'; S.view_settings.view_transform='Standard'; col=bpy.data.collections.new('룰렛 기계'); S.collection.children.link(col)
lin=lambda h:[(lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in (1,3,5)]
M=dict(크림=('#EFE7D5',.8,.2,0,0),보라=('#D2C1DE',.8,.2,0,0),꿀색=('#D3A16B',.72,.25,0,0),꿀색진한=('#A06A3E',.8,.2,0,0),원통=('#F1EADB',.75,.2,0,0),전구=('#FFF0A8',.5,.3,0,.75),금=('#E2BC62',.34,.5,.45,0),빨강=('#E8605C',.45,.35,0,0),막대=('#D9C09A',.75,.2,0,0),귀속=('#EACDB9',.85,.15,0,0),속=('#4A3226',.9,.1,0,0))
def mat(n):
    if n in bpy.data.materials: return bpy.data.materials[n]
    h,r,s,me,em=M[n]; m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); c=(*lin(h),1); b.inputs['Base Color'].default_value=c; m.diffuse_color=c; b.inputs['Roughness'].default_value=r; b.inputs['Specular IOR Level'].default_value=s; b.inputs['Metallic'].default_value=me
    if em: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=em
    return m
class Part:
    def __init__(s,name,at=(0,0,0)): s.n=name; s.at=np.array(at,float); s.v=[]; s.f=[]; s.m=[]; s.k=0
    def add(s,V,F,m): 
        s.v.append(np.asarray(V,float)); s.f+=[[i+s.k for i in f] for f in F]; s.m+=[m]*len(F) if isinstance(m,str) else list(m); s.k+=len(V); return s
    def loft(s,R,m,cap=(False,False),closed=True,wrap=False):
        """고리 R[i] = (n,3) 을 차례로 이음. cap = 처음·끝을 막기, wrap = 끝 고리를 처음과 이음"""
        R=[np.asarray(r,float) for r in R]; n=len(R[0]); F=[];mm=[]; K=len(R)
        for a in range(K if wrap else K-1):
            for j in range(n if closed else n-1): F.append([a*n+j,((a+1)%K)*n+j,((a+1)%K)*n+(j+1)%n,a*n+(j+1)%n]); mm.append(m if isinstance(m,str) else m(a,j))
        V=np.concatenate(R)
        for c,i in zip(cap,(0,K-1)):
            if c:
                V=np.r_[V,[R[i].mean(0)]]; q=len(V)-1
                for j in range(n): t=[i*n+j,i*n+(j+1)%n,q]; F.append(t if i==0 else t[::-1]); mm.append(m if isinstance(m,str) else m(0 if i==0 else K-2,j))
        return s.add(V,F,mm)
    def lathe(s,prof,m,axis='z',c=(0,0,0),n=40):
        """prof = [(길이 방향, 반지름)…] 을 축 둘레로 돌림"""
        t=np.arange(n)*2*np.pi/n; R=[]
        for h,r in prof:
            p={'z':np.stack([r*np.cos(t),r*np.sin(t),np.full(n,h)],1),'x':np.stack([np.full(n,h),r*np.cos(t),r*np.sin(t)],1),'y':np.stack([r*np.sin(t),np.full(n,h),r*np.cos(t)],1)}[axis]; R.append(p+c)
        return s.loft(R,m,(prof[0][1]>0,prof[-1][1]>0))
    def done(s,parent=None,sharp=42):
        import bmesh
        me=bpy.data.meshes.new(s.n); me.from_pydata((np.concatenate(s.v)-s.at).tolist(),[],s.f); ms=list(dict.fromkeys(s.m)); [me.materials.append(mat(k)) for k in ms]; me.polygons.foreach_set('material_index',[ms.index(k) for k in s.m])
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=np.radians(sharp)); me.update(); o=bpy.data.objects.new(s.n,me); col.objects.link(o); o.location=s.at-(np.array(parent.matrix_world.translation) if parent else 0); o.parent=parent; bpy.context.view_layer.update(); return o
def rr(hw,hh,r,bx=0,bz=0,cz=0,cx=0):
    """둥근 네모 고리(늘 같은 점 수·같은 차례): 오른쪽 가운데부터 반시계. bx·bz = 변이 바깥으로 부푼 정도"""
    P=[]
    for q,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for i in range(NC): a=np.pi/2*(q+(i+.0)/(NC-1)); P.append((sx*(hw-r)+r*np.cos(a),sz*(hh-r)+r*np.sin(a)))
        a,b=[((sx*(hw-r),hh*sz),(-sx*(hw-r),hh*sz)),((-hw,hh-r),(-hw,-(hh-r))),((-(hw-r),-hh),(hw-r,-hh)),((hw,-(hh-r)),(hw,hh-r))][q]
        for i in range(1,NE+1): t=i/(NE+1); P.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    P=np.array(P); x,z=P.T; return np.stack([x+np.sign(x)*bx*np.clip(1-(z/hh)**2,0,1)*np.minimum(1,np.abs(x)/(hw*.8))+cx,z+np.sign(z)*bz*np.clip(1-(x/hw)**2,0,1)*np.minimum(1,np.abs(z)/(hh*.8))+cz],1)
at=lambda P,y:np.stack([P[:,0],np.full(len(P),y) if np.isscalar(y) else y,P[:,1]],1)
def bar(p,out,inn,y0,y1,m,b=.07,k=5):
    """테: 바깥 고리 out(d) 와 안쪽 고리 inn(d)(d = 안으로 물러난 거리) 사이, y0(앞)~y1(뒤), 앞 모서리를 b 만큼 둥글게"""
    a=np.linspace(0,np.pi/2,k); R=[at(out(0),y1)]+[at(out(b*(1-np.cos(t))),y0+b*(1-np.sin(t))) for t in a]+[at(inn(b*(1-np.cos(t))),y0+b*(1-np.sin(t))) for t in a[::-1]]+[at(inn(0),y1)]; return p.loft(R,m)
# ───────── 몸통 ─────────
CZ=2.87; W,Hh=2.60,2.47
def ob(d,cz=CZ): return rr(W-d,Hh-d,max(.2,1.08-d*.6),.13,.11,cz)
base=ob(0); seam=1.68
def body_ring(y,d):
    P=ob(d).copy(); g=np.exp(-((P[:,1]-seam)/.03)**2)*(P[:,1]<3); return at(P,y)
b=Part('몸통'); ys=[(.24,.03),(.34,0),(.8,-.03),(1.4,-.05),(2.0,-.03),(2.45,.02),(2.62,.07),(2.70,.14)]; top=base[:,1]
lav=lambda a,j:'크림' if (top[j]+top[(j+1)%N])/2>4.97 else '보라'
b.loft([body_ring(.24,.42)]+[body_ring(y,d) for y,d in [(.24,.07)]+ys],lav); bb=np.array([(2.70,.14),(2.72,.17),(2.80,.20),(2.88,.27),(2.94,.38),(2.97,.55),(2.98,.9)]); b.loft([at(ob(d),y) for y,d in bb],'크림',(False,True))
# 앞판(창 구멍까지) + 창 안쪽
win=lambda d=0:rr(1.60-d,1.03-d,max(.1,.36-d),0,0,3.35); fr_in=lambda d=0:rr(2.24+d,2.23+d,.88+d,.055,.085,2.795)
b.loft([at(fr_in(.1),.13),at(fr_in(),.13),at(rr(1.98,1.42,.55,0,0,3.34),.13),at(win(-.06),.13)],'크림'); b.loft([at(win(-.02),.0),at(win(-.02),.5),at(rr(1.62,1.35,.1,0,0,3.35),.5),at(rr(1.62,1.35,.1,0,0,3.35),2.84)],'속',(False,True)); BODY=b.done()
# 옆의 이음매 선: 아주 얕은 홈 대신 가는 어두운 줄
p=Part('이음매'); 
for s in (1,-1):
    for zz in (seam,):
        Y=np.linspace(.3,2.66,14); xs=[]
        for y in Y: d=np.interp(y,[q[0] for q in ys],[q[1] for q in ys]); P=ob(d); k=(P[:,0]>0)&(P[:,1]<3.4); i=np.argsort(P[k][:,1]); xs.append(np.interp(zz,P[k][i][:,1],P[k][i][:,0]))
        xs=np.array(xs); p.loft([np.stack([s*(xs+e),Y,np.full(14,zz+h)],1) for e,h in ((-.02,.017),(.009,.012),(.009,-.012),(-.02,-.017))],'보라진한' if '보라진한' in M else '보라',closed=False)
M['보라진한']=('#B3A0C6',.85,.1,0,0); p.m=['보라진한']*len(p.m); p.done(BODY)
# 앞 아래 귀퉁이의 보라 판
for s,nm in ((1,'오른쪽'),(-1,'왼쪽')):
    p=Part('귀퉁이 '+nm); t=np.linspace(0,np.pi/2,20); cx,cz,rx,rz=2.36,.44,1.05,1.24; A=np.stack([cx-rx*np.cos(t),cz+rz*np.sin(t)],1); fo=fr_in(.09); fo=fo[(fo[:,0]>.5)&(fo[:,1]<2.6)]; fo=fo[np.argsort(np.arctan2(fo[:,1]-1.9,fo[:,0]-1.0))]; ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(fo,axis=0),axis=1))]
    i0=np.argmin(np.linalg.norm(fo-A[0],axis=1)); i1=np.argmin(np.linalg.norm(fo-A[-1],axis=1)); q=np.linspace(ln[i0],ln[i1],20); O=np.stack([np.interp(q,ln,fo[:,0]),np.interp(q,ln,fo[:,1])],1); D=(O-A)/np.linalg.norm(O-A,axis=1)[:,None]; mk=lambda P,y:np.stack([s*P[:,0],np.full(20,y),P[:,1]],1)
    p.loft([mk(A,.15),mk(A,.105),mk(A+D*.012,.092),mk(A+D*.035,.085),mk((A+O)/2,.085),mk(O,.085)],'보라',closed=False); p.done(BODY)
p=Part('바깥 테'); bar(p,lambda d:rr(2.445-d,2.44-d,1.08-d,.065,.09,2.795),lambda d:fr_in(d-.01),0,.34,'꿀색',.075); p.done(BODY)
# 나사
p=Part('나사')
for sx in (1,-1):
    for z in (4.52,1.04): p.lathe([(2.90,.13),(3.0,.13),(3.02,.115),(3.02,0)],'크림','y',(sx*1.84,0,z),20); p.add([(sx*1.84+a*.1*.8+c*.02,3.024,z+a*.1*.6-c*.026) for a,c in ((-1,-1),(1,-1),(1,1),(-1,1))],[[0,1,2,3]],'꿀색진한')
p.done(BODY)
# ───────── 큰 창 ─────────
p=Part('창틀'); bar(p,lambda d:rr(2.03-d,1.43-d,.66-d,0,0,3.34),lambda d:rr(1.66+d,1.09+d,.42+d,0,0,3.35),-.03,.14,'꿀색',.05)
a=np.linspace(-np.pi*.5,np.pi*1.0,9); p.loft([at(rr(1.67-.075*np.cos(t)*-1-.0,1.10+.075*np.cos(t),.40+.075*np.cos(t),0,0,3.35),-.035-.075*np.sin(t)) for t in np.linspace(-.6,np.pi+.6,10)],'꿀색'); WIN=p.done(BODY)
BX=[(x,z) for z in (1.28,-1.28) for x in np.arange(-3,4)*.437]+[(sx*1.73,sz*1.115) for sx in (1,-1) for sz in (1,-1)]+[(sx*1.89,z) for sx in (1,-1) for z in (.685,.23,-.23,-.685)]
ang=sorted(BX,key=lambda q:np.arctan2(q[0],q[1])%(2*np.pi)); pr=[(-.10*np.cos(t),.095*np.sin(t)) for t in np.linspace(0,np.pi*.62,7)]
for i,(x,z) in enumerate(ang): p=Part(f'전구 {i+1:02d}',(x,-.05,3.34+z)); p.lathe([(-.05+h-.02,max(r,0)) for h,r in pr],'전구','y',(x,0,3.34+z),18); p.done(BODY)
for s,nm in ((1,'오른쪽'),(-1,'왼쪽')): p=Part('바늘 '+nm,(s*1.80,-.16,3.33)); p.lathe([(s*(1.80-h),r) for h,r in ((0,.0),(0,.185),(.02,.205),(.05,.205),(.075,.18),(.12,.172),(.2,.15),(.28,.105),(.35,.05),(.39,.012),(.395,0))],'금','x',(0,-.16,3.33),28); p.done(BODY)
def drum(name,r,hw,c,n,rim):
    p=Part(name,c); t=np.arange(n+1)*2*np.pi/n; p.loft([np.stack([np.full(n,x),c[1]-r*np.cos(t[:n]),c[2]+r*np.sin(t[:n])],1) for x in (-hw,hw)],'원통')
    for s in (1,-1): p.loft([np.stack([np.full(n,s*x),c[1]-q*np.cos(t[:n]),c[2]+q*np.sin(t[:n])],1) for x,q in ((hw,r-.05),(hw,r+rim),(hw+.05,r+rim),(hw+.05,r*.2))],'꿀색진한' if rim>0 else '원통',(False,True))
    o=p.done(BODY); me=o.data; uv=me.uv_layers.new(name='UV')      # 가로 0~1, 세로 = 한 바퀴 0~1 (사진을 둘러 붙일 자리)
    for f in me.polygons:
        A=[(me.vertices[me.loops[l].vertex_index].co) for l in f.loop_indices]; th=[np.arctan2(q.z,-q.y)/(2*np.pi)%1 for q in A]; 
        if max(th)-min(th)>.5: th=[q+1 if q<.5 else q for q in th]
        for l,q,v in zip(f.loop_indices,A,th): uv.data[l].uv=(q.x/(2*hw)+.5,v)
    return o
drum('큰 원통',1.297,1.485,(0,1.47,3.35),80,.012)
# ───────── 작은 창 ─────────
p=Part('작은 창틀'); bar(p,lambda d:rr(1.13-d,.37-d,.19-d,0,0,1.38),lambda d:rr(1.0+d,.25+d,.10+d,0,0,1.38),-.02,.14,'꿀색',.05); p.done(BODY); drum('작은 원통',.497,1.05,(0,.575,1.38),48,0)
# ───────── 발바닥 받침 ─────────
p=Part('받침 접시'); n=N; tw,ty0,ty1=.73,.34,-.86; cy=(ty0+ty1)/2; hd=(ty0-ty1)/2
n=168
def foot(d):
    P=rr(tw-d,hd-d,.30-d*.6); P=np.r_[P,P[:1]]; ref=rr(tw,hd,.30); ref=np.r_[ref,ref[:1]]; w=np.linalg.norm(np.diff(ref,axis=0),axis=1)*np.where(ref[:-1,1]<-.2,3.,1.); l=np.r_[0,np.cumsum(w)]; q=np.linspace(0,l[-1],n,endpoint=False); return np.interp(q,l,P[:,0]),np.interp(q,l,P[:,1])+cy
def topz(x,y): f=np.clip((-.50-y)/.22,0,1); f=f*f*(3-2*f); sc=.47+.20*np.abs(np.sin(np.pi*x/.385))**.6; sd=.58+.24*np.clip((y+.45)/.55,0,1)**1.6; return sd*(1-f)+sc*f
X,Y=foot(0); rings=[]
for d,z in ((.16,.165),(.07,.175),(.02,.21),(0,.27)): x,y=foot(d); rings.append(np.stack([x,y,np.full(n,z)],1))
for d,e in ((0,-.05),(.012,-.018),(.04,0),(.08,0),(.11,-.02),(.12,-.06)): x,y=foot(d); rings.append(np.stack([x,y,topz(*foot(.05))+e],1))
x,y=foot(.13); fl=lambda y:.33+.21*np.clip((y+.62)/.60,0,1); rings.append(np.stack([x,y,fl(y)+.03],1)); x,y=foot(.17); rings.append(np.stack([x,y,fl(y)],1)); rings+= [np.stack([x*k,y,fl(y)],1) for k in (.6,.2)]; p.loft(rings,lambda a,j:'꿀색진한' if a>=9 else '꿀색',(True,True)); p.done(BODY)
p=Part('받침 구멍'); q=lambda d:rr(.68-d,.27-d,.08,0,0,.60); p.loft([at(q(0),.122),at(q(.01),.5)],'꿀색진한',(False,True)); p.add(at(q(-.0),.124),[list(range(N))],'꿀색진한'); p.done(BODY)
# ───────── 발 ─────────
p=Part('발')
for x in (1.64,-1.64):
    for y in (.64,2.10): p.lathe([(.62,.36),(.40,.345),(.22,.315),(.08,.285),(.03,.265),(.005,.225),(0,.15),(0,0)],'크림','z',(x,y,0),32)
p.done(BODY)
# ───────── 귀 ─────────
def spl(P,n):
    P=np.array(P,float); m=len(P); g=lambda i:P[min(max(i,0),m-1)]; o=[]
    for i in range(m-1): a,b_,c,d=(g(i+k) for k in (-1,0,1,2)); t=np.linspace(0,1,n,endpoint=False)[:,None]; o.append(.5*(2*b_+(c-a)*t+(2*a-5*b_+4*c-d)*t**2+(3*b_-a-3*c+d)*t**3))
    return np.concatenate(o+[P[-1:]])
E0=spl([(-2.20,4.75),(-2.14,5.18),(-2.05,5.62),(-1.90,5.99),(-1.69,6.15),(-1.45,6.13),(-1.20,5.95),(-.96,5.68),(-.76,5.47),(-.50,5.34),(-.36,4.75)],7); c0=np.array([-1.36,4.85]); I0=spl([(-1.86,5.24),(-1.82,5.50),(-1.71,5.80),(-1.58,5.90),(-1.44,5.85),(-1.25,5.64),(-1.05,5.38),(-.98,5.20)],10); I0=np.r_[I0]
for s,nm in ((-1,'왼쪽'),(1,'오른쪽')):
    p=Part('귀 '+nm,(s*1.36,1.2,5.25)); f=lambda P,y:np.stack([-s*P[:,0]*1.0 if s>0 else P[:,0],np.full(len(P),y),P[:,1]],1); sh=lambda kx,kz:c0+(E0-c0)*[kx,kz]; n0=len(E0)
    R=[f(sh(.955,.955),.93),f(sh(.985,.985),.955),f(sh(1,1),1.02)]+[f(sh(1-.55*(1-np.cos(t))**1.0,.02+.98*np.cos(t)**.85),1.02+1.05*np.sin(t)) for t in np.linspace(.12,1.45,12)]
    ii=np.interp(np.linspace(0,1,n0),np.linspace(0,1,len(I0)),np.arange(len(I0))); I=np.stack([np.interp(ii,np.arange(len(I0)),I0[:,k]) for k in (0,1)],1); ci=np.array([-1.42,5.2]); I=ci+(I-ci)*[1.07,1.05]; J=lambda k:ci+(I-ci)*k
    p.loft([f(J(.93),1.07),f(J(.97),1.05),f(J(1.0),.97),f(J(1.03),.935),f(J(1.08),.925)]+R,lambda a,j:'귀속' if a<1 else '크림',closed=False); p.add(f(np.r_[J(.93),[ci+(0,.02)]],1.072),[[i,i+1,n0] for i in range(n0-1)],'귀속')
    # 안쪽 아래 막기
    a_=f(J(1.08),.925); q=f(np.array([J(1.08)[0]-(0,.35),J(1.08)[-1]-(0,.35)]),.925); p.add([a_[0],a_[-1],q[1],q[0]],[[0,1,2,3]],'크림'); p.done(BODY)
# ───────── 왕관 ─────────
cr=(0,.62,5.41); p=Part('왕관',cr); n=80; t=np.arange(n)*2*np.pi/n; tip=np.abs(((t/(2*np.pi)*5+.5)%1)-.5)*2; hz=.44-.235*np.clip(tip*1.12,0,1)**.9; dr=np.stack([np.sin(t),-np.cos(t)],1); rad=lambda z:.335+.085*(z/.44)**1.5
rg=lambda r,z:np.stack([dr[:,0]*r+cr[0],dr[:,1]*r+cr[1],np.broadcast_to(z,n)+cr[2]],1)
p.loft([rg(.30,0),rg(.365,0),rg(.385,.025),rg(.385,.06),rg(.36,.085),rg(.342,.10)]+[rg(rad(.1+(hz-.1)*q),.1+(hz-.1)*q) for q in (.25,.5,.75,.95)]+[rg(rad(hz)-.018,hz+.004),rg(rad(hz)-.04,hz-.02)]+[rg(rad(.1+(hz-.1)*q)-.045,.1+(hz-.1)*q) for q in (.6,.2)]+[rg(.28,.09)],'금',(True,True))
for i in range(5): a=i*2*np.pi/5; r=.062 if i==0 else .054; c=(np.sin(a)*rad(.44)*.97,cr[1]-np.cos(a)*rad(.44)*.97,cr[2]+.47); p.lathe([(-r*np.cos(q),r*np.sin(q)) for q in np.linspace(0,np.pi,9)],'금','z',c,16)
p.done(BODY)
# ───────── 레버: 고리 = 몸에 붙음, 레버 = 고리 가운데(통)를 축으로 돎 ─────────
hy,hz_=1.43,2.42; p=Part('레버 받침'); p.lathe([(2.55,.60),(2.76,.60),(2.82,.575),(2.85,.52),(2.86,.3),(2.86,0)],'꿀색','x',(0,hy,hz_),48); p.done(BODY)
p=Part('레버',(3.0,hy,hz_)); p.lathe([(2.80,.375),(3.15,.375),(3.205,.36),(3.23,.31),(3.23,0)],'꿀색','x',(0,hy,hz_),40); d=np.array([.07,-.58,1.45]); L=np.linalg.norm(d); u=d/L; e1=np.cross(u,[1,0,0]); e1/=np.linalg.norm(e1); e2=np.cross(u,e1); o0=np.array([3.03,hy,hz_]); t=np.arange(20)*2*np.pi/20; p.loft([o0+u*h+.112*(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2) for h in (.2,.8,L-.2)],'막대'); c=o0+d; p.lathe([(-.335*np.cos(q),.335*np.sin(q)) for q in np.linspace(0,np.pi,21)],'빨강','z',c,36); LV=p.done(BODY)
LV.keyframe_insert if False else None
W_=bpy.data.worlds[0] if bpy.data.worlds else bpy.data.worlds.new('배경'); S.world=W_; W_.use_nodes=True; g=next(x for x in W_.node_tree.nodes if x.type=='BACKGROUND'); g.inputs[0].default_value=(1,.985,.96,1); g.inputs[1].default_value=.72
st=bpy.data.collections.new('촬영 (카메라·빛)'); S.collection.children.link(st)
def aim(o,to): o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
for nm,loc,sz,e in (('큰 빛',(-7,-9,11),6,1150),('채움 빛',(9,-6,5),8,240)): l=bpy.data.lights.new(nm,'AREA'); l.energy=e; l.size=sz; o=bpy.data.objects.new(nm,l); st.objects.link(o); o.location=loc; aim(o,(0,1,2.8))
c=bpy.data.cameras.new('카메라'); c.lens=70; o=bpy.data.objects.new('카메라',c); st.objects.link(o); o.location=(6.5,-15,6.2); aim(o,(.2,1.2,2.9)); S.camera=o; S.render.resolution_x,S.render.resolution_y=1344,1008
for sc in bpy.data.screens:
    for a in sc.areas:
        if a.type=='VIEW_3D': a.spaces[0].shading.type='MATERIAL'; a.spaces[0].region_3d.view_perspective='CAMERA'
bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=BODY; BODY.select_set(True); bpy.ops.wm.save_as_mainfile(filepath=OUT,compress=True); T=0
for o in col.objects: o.data.calc_loop_triangles(); T+=len(o.data.loop_triangles)
print('삼각형',T,'부품',len(col.objects))
