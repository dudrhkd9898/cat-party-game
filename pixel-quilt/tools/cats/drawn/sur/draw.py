# (놀람) 얼굴 그리기: 자세 값 → 머리 겉면 → 카메라. 턱시도 색(흰자·선·코·초록 그라데이션)
import sys, math, ctypes, numpy as np, cairocffi as C, cv2, os; sys.path[:0]=['/home/claude/work/sur']; sys.path.append('/home/claude/work/tux')
import facegeo as FG; from pose import SH,N,S,EY
ring=lambda t,b,k,e:np.vstack([t,b[::-1][1:]]) if not e else np.vstack([t[::-1],b[1:]])
from numpy.ctypeslib import ndpointer as nd
Z0=25.395; Y0=EY; COL=dict(white=(244,240,230),line=(20,19,22),nose=(211,130,125),mouth_in=(92,38,44),tongue=(226,130,132)); GRAD=[(0,(20,30,31)),(.28,(20,30,24)),(.52,(44,62,34)),(.78,(86,110,54)),(1,(126,152,78))]
gx,gz=np.meshgrid(np.linspace(-4.6,4.6,70),np.linspace(20.8,29.2,70)); gy=np.array([FG.ray(a,b) for a,b in zip(gx.ravel(),gz.ravel())]).reshape(gx.shape); ok=~np.isnan(gy)
T_=lambda x,z:np.stack([((np.asarray(x)/4.6)**2)**i*((np.asarray(z)-25)/4.2)**j for i in range(6) for j in range(10-i)],-1); co=np.linalg.lstsq(T_(gx[ok],gz[ok]),gy[ok],rcond=None)[0]; Ys=lambda x,z:T_(x,z)@co
def lift(p,o): x,z=p[:,0]*S,Z0-(p[:,1]-Y0)*S; e=1e-3; n=np.stack([(Ys(x+e,z)-Ys(x-e,z))/(2*e),-np.ones_like(x),(Ys(x,z+e)-Ys(x,z-e))/(2*e)],-1); n/=np.linalg.norm(n,axis=-1)[:,None]; return np.stack([x,Ys(x,z),z],-1)+n*o
class Cam:
    def __init__(s,az,size,t,px): s.r=np.array([math.cos(az),math.sin(az),0]); s.d=np.array([math.sin(az),-math.cos(az),0]); s.t=np.array(t,float); s.k=px/size; s.px=px
    def __call__(s,P): q=np.asarray(P)-s.t; return np.c_[s.px/2+q@s.r*s.k,s.px/2-q[:,2]*s.k,-(q@s.d)].astype(np.float32)
def path(c,Q,close=True): c.move_to(*Q[0]); [c.line_to(*q) for q in Q[1:]]; close and c.close_path()
rgb=lambda c,k:c.set_source_rgb(*[v/255 for v in COL[k]])
def ribbon(p,w): d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; n=np.c_[-d[:,1],d[:,0]]*(np.asarray(w)[:,None]/2); return np.vstack([p+n,(p-n)[::-1]])
def tube(p,w):                                    # 양 끝이 둥근 획
    d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; n=np.c_[-d[:,1],d[:,0]]; h=np.asarray(w)/2; a=np.linspace(0,np.pi,9)[1:-1,None]; e1=p[-1]+h[-1]*(np.cos(a)*n[-1]+np.sin(a)*d[-1]); e0=p[0]+h[0]*(-np.cos(a)*n[0]-np.sin(a)*d[0]); return np.vstack([p+n*h[:,None],e1,(p-n*h[:,None])[::-1],e0])
def face(c,P,proj,k,line=.056,solid=False,view=(0,0),shine=True):
    """proj(점들 px, 띄움 cm) → 화면. k = 1cm 의 화면 크기. view = 머리에서 본 카메라 방향(반사광이 미끄러짐)"""
    c.set_line_join(C.LINE_JOIN_ROUND); c.set_line_cap(C.LINE_CAP_ROUND); lw=line*k; ps=float(P['ps'][0])
    for e in (0,1):
        t,b=P[f't{e}'],P[f'b{e}']; kk=float(P['k'][0]); E=ring(t,b,kk,e); hgt=(b[:,1]-t[:,1]).max(); cl=max(np.clip((16-hgt)/11,0,1),min(kk*1.2,1)); L=lw*(1+.15*cl); Q=proj(E,.04)
        rgb(c,'line'); path(c,Q); c.set_line_width(2*L*(.62 if solid and cl>.9 else 1)); c.stroke_preserve(); c.fill()
        if solid and cl>.9: continue
        rgb(c,'white'); path(c,Q); c.fill(); op=float(hgt>5.3 and kk<.12); cx,cy,rx,ry=P[f'p{e}']; up=.9*np.clip((10-rx)/5,0,1); rx,ry=rx+up,ry+up; shf=np.clip(.55+.022*rx,0,1); mid=(np.interp(cx,t[:,0],t[:,1])+np.interp(cx,b[:,0],b[:,1]))/2; cy=cy+(mid-cy)*np.clip((14-hgt)/8,0,1)
        if op>0:
            R=SH[e]*ps+(1-ps); el=lambda d:proj(np.c_[cx+(rx*R+d)*np.cos(AN),cy+(ry*R+d)*np.sin(AN)],.05); c.save(); path(c,Q); c.clip(); c.push_group(); path(c,el(.7)); rgb(c,'line'); c.fill(); I=el(-.7); path(c,I); top,bo=proj(np.array([[cx,cy-ry]]),.05)[0],proj(np.array([[cx,cy+ry]]),.05)[0]; g=C.LinearGradient(*top,*bo); [g.add_color_stop_rgb(u*shf,*[v/255 for v in q]) for u,q in GRAD]; c.set_source(g); c.fill()
            z=np.clip((hgt-12)/14,0,1)
            if shine and z>.05:                      # 반사광: 왼쪽 위 둥근 네모 + 가운데 옆 작은 점 (전에 정한 턱시도 눈과 같은 자리)
                sh=np.array([view[0],-view[1]])*.42/S; th=np.linspace(0,2*np.pi,24,endpoint=False); G=max(rx*.27,1.7)*z; sq=np.c_[np.sign(np.cos(th))*np.abs(np.cos(th))**.72*G*.95,np.sign(np.sin(th))*np.abs(np.sin(th))**.72*G*.72]; r=.16; sq=sq@np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]]); h=np.array([cx-.30*rx,cy-.43*ry])+sh; near=t[np.abs(t[:,0]-h[0])<5]; y0=h[1]; h[1]=max(h[1],near[:,1].max()+2.6+G*.72) if len(near) else h[1]; dn=h[1]-y0
                for q,col in ((sq*1.17,(12,18,16)),(sq,(255,255,255)),(np.c_[np.cos(th),np.sin(th)]*max(rx*.085,.0 if rx<8 else .9)*z+[cx+.10*rx+.35*dn-h[0],cy-.02*ry+.75*dn-h[1]]+sh*.45,(255,255,255))): path(c,proj(q+h,.055)); c.set_source_rgb(*[v/255 for v in col]); c.fill()
            c.pop_group_to_source(); c.paint_with_alpha(float(op)); c.restore()
    for e in (0,1):
        for q,am,wd in ((P[f'c{e}'],float(P['ca'][0]),2.),(P[f'w{e}'],float(P['wa'][0]),2.1)):      # 눈가 주름
            am=min(max((am-.45)/.55,0),1)
            if am>.15: q=q.mean(0)+(q-q.mean(0))*am; path(c,proj(tube(q,wd*am*np.sqrt(np.clip(1-np.abs(np.linspace(-1,1,12))**2.5,.08,1))),.045)); rgb(c,'line'); c.fill()
    fa=float(P['fa'][0])
    fa=min(max((fa-.5)/.5,0),1)
    if fa>.1:
        for e in (0,1): q=P[f'f{e}']; t=P[f't{e}']; t=t[N//2:] if e==0 else t[:N//2]; q=q-q[0]+t[np.hypot(*(t-q[0]).T).argmin()]; q=q[0]+(q-q[0])*fa; path(c,proj(tube(q,1.1+1.7*np.sin(np.pi*np.linspace(.12,1,12)**.8)),.05)); rgb(c,'line'); c.fill()        # 미간 쪽으로 휘어 올라간 윗선
    n=P['n']; m,mb=P['m'],P['mb']; ln=lambda q,wd,cl=False:(path(c,proj(q,.036),cl),c.set_line_width(wd),rgb(c,'line'),c.stroke())
    if (mb-m)[:,1].max()>1.2: O=np.vstack([m,mb[::-1][1:-1]]); path(c,proj(O,.034)); rgb(c,'mouth_in'); c.fill(); ln(O,lw*1.15,True)
    else: ln(m,lw*1.15)
    path(c,proj(n,.045)); rgb(c,'nose'); c.fill_preserve(); c.set_source_rgb(188/255,104/255,102/255); c.set_line_width(lw*.45); c.stroke()
AN=np.linspace(-np.pi,np.pi,73)[:-1]
lib=ctypes.CDLL('/home/claude/work/flu/ras.so'); lib.ras.argtypes=[ctypes.c_int,nd(np.int32,flags='C'),nd(np.float32,flags='C'),nd(np.float32,flags='C'),nd(np.uint8,flags='C'),ctypes.c_int,ctypes.c_int,ctypes.c_int,nd(np.float32,flags='C'),nd(np.uint8,flags='C'),ctypes.c_int]
def grow(a,n=14):                                 # 바탕 사진 가장자리 색을 바깥으로 번지게(윤곽에 검은 띠가 안 생기게)
    a=a.copy(); m=(a[...,3]>250).astype(np.uint8); c=a[...,:3]*m[...,None]
    for _ in range(n):
        s=cv2.blur(c.astype(np.float32),(3,3)); w=cv2.blur(m.astype(np.float32),(3,3)); new=(m==0)&(w>1e-3); c[new]=np.clip(s[new]/w[new][:,None]+.5,0,255).astype(np.uint8); m[new]=1
    a[...,:3]=c; return a
class View:
    def __init__(s,vn,az,px,size=15.4,t=(0,0,25.55)):
        s.px=px; s.az=az; s.mv=np.load('/home/claude/work/sur/move.npz'); s.A=np.ascontiguousarray(grow(cv2.imread(f'/home/claude/work/flu/base_{vn}0.png',-1))); s.B=np.ascontiguousarray(cv2.imread(f'/home/claude/work/flu/base_{vn}1.png',-1)); bp=s.A.shape[0]; bc=Cam(az,17.5,(0,0,24.6),bp); s.qb=bc(s.mv['b0'])[:,:2].copy(); s.qw=bc(s.mv['w0'])[:,:2].copy(); s.cam=Cam(az,size,t,px); s.cam2=Cam(az,size,t,px*2); s.d={k:s.mv[k] for k in('FT','WT','B','W','M','nbt')}; s.d['nbt']=int(s.d['nbt']); s.d['WT']=s.d['WT'].astype(np.int32); s.d['FT']=np.ascontiguousarray(s.d['FT'].astype(np.int32))
    def layers(s,f):
        n=s.px*2; Z=np.full((n,n),1e9,np.float32); b=np.zeros((n,n,4),np.uint8); d=s.d; lib.ras(len(d['FT']),d['FT'],s.cam2(d['B'][f]),s.qb,s.A,s.A.shape[0],n,n,Z,b,0); P=s.cam2(d['W'][f]); P[:,2]-=.02; o=[b]
        for a,e in ((0,d['nbt']),(d['nbt'],len(d['WT']))): w=np.zeros((n,n,4),np.uint8); lib.ras(e-a,np.ascontiguousarray(d['WT'][a:e]),P,s.qw,s.B,s.B.shape[0],n,n,Z.copy(),w,1); o.append(w)
        return [prem(cv2.resize(prem(x),(s.px,s.px),interpolation=cv2.INTER_AREA),False) for x in o]
    def frame(s,f,P,bg):
        L=s.layers(f); sf=C.ImageSurface(C.FORMAT_ARGB32,s.px,s.px); c=C.Context(sf); c.set_source_rgb(*bg); c.paint(); M=s.d['M'][f]
        put=lambda x:(c.set_source_surface(C.ImageSurface.create_for_data(bytearray(x.tobytes()),C.FORMAT_ARGB32,s.px,s.px,s.px*4)),c.paint()); put(L[0]); put(L[1]); v=np.linalg.inv(M[:3,:3])@s.cam.d; v/=np.linalg.norm(v); face(c,P,lambda p,o:s.cam(lift(p,o)@M[:3,:3].T+M[:3,3])[:,:2],s.cam.k,view=(v[0],v[2])); put(L[2]); return sf
def prem(x,do=True):
    if not do: return x
    a=x[...,3:4].astype(np.uint16); y=x.copy(); y[...,:3]=(x[...,:3]*a//255).astype(np.uint8); return y
