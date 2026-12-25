# 입안·눈알·속눈썹·코·목줄·메달·젤리 + 눈 뜨기·입 벌리기 모양. 결과 parts.pkl = {이름: dict(v, P, n, keys={이름: v})}
from quad import *
import pickle, bpy
from mesh import grid
L.tilt(0.); D=pickle.load(open('step2.pkl','rb')); v,P,Re,Rr,Rm,evE,evM=[D[k] for k in ('v','P','Re','Rr','Rm','evE','evM')]; xs,zz=D['xs'],D['zz']; ml=lambda x:np.interp(np.abs(x),xs,zz)
unit=lambda a:a/np.linalg.norm(a,axis=-1,keepdims=True); S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
E0=np.array([2.30,-6.30,7.78]); AX=unit(np.array([.36,-.93,-.05])); UU=unit(np.cross([0,0,1.],-AX)); UU=UU if UU[0]>0 else -UU; VV=np.cross(UU,AX); VV=VV if VV[2]>0 else -VV; REYE=.76; MIR=np.array([-1,1,1.])
n0=len(v); nrm=normal(FUR,v)
# ── 눈 뜨기(왼눈 좌표에서 계산, 오른눈은 뒤집어서) ──
rim=v[Re[-1]]; q=rim-E0; lam=np.arctan2(q@UU,q@AX); th=np.arcsin(np.clip(q@VV/np.linalg.norm(q,axis=1),-1,1)); o=np.argsort(lam); LS,TS=lam[o],th[o]; l0,l1=LS[0],LS[-1]; print('눈 틈 각',np.degrees([l0,l1]).round(),np.degrees(TS[[0,len(TS)//2,-1]]).round())
def open_eye(p,up,k=1.,dU=50,dL=9):
    q=p-E0; r=np.linalg.norm(q,axis=1); la=np.arctan2(q@UU,q@AX); t=np.arcsin(np.clip(q@VV/r,-1,1)); ts=np.interp(la,LS,TS); lc,lh=(l0+l1)/2,(l1-l0)/2; w=np.clip(1-((la-lc)/lh)**2,0,1)**.62*(1-S(1.12,1.4,r))*((q@AX)>-.1); top=np.radians(74)
    f=np.clip(1-(t-ts)/(top-ts),0,1); g=np.clip(1-(ts-t)/np.radians(26),0,1); t2=np.where(up,t+k*np.radians(dU)*w*f,t-k*np.radians(dL)*w*g*g); r2=r+np.where(up,(np.clip(r,.845,.87)-r)*w,(np.clip(r,.83,.95)-r)*w*.5)
    d=np.cos(t2)[:,None]*(np.cos(la)[:,None]*AX+np.sin(la)[:,None]*UU)+np.sin(t2)[:,None]*VV; return np.where((w>0)[:,None]&(r<1.4)[:,None],E0+d*r2[:,None],p)
upF=np.zeros(n0,bool); q=(v*[1,1,1]-E0); upF=((v-E0)@VV)>np.interp(np.arctan2((v-E0)@UU,(v-E0)@AX),LS,TS)*0+np.sin(np.interp(np.arctan2((v-E0)@UU,(v-E0)@AX),LS,TS))*np.linalg.norm(v-E0,axis=1)
vm=v*MIR; upR=((vm-E0)@VV)>np.sin(np.interp(np.arctan2((vm-E0)@UU,(vm-E0)@AX),LS,TS))*np.linalg.norm(vm-E0,axis=1)
for r in Re: upF[r]=np.sin(evE)>1e-6
for r in Rr: upR[r]=np.sin(evE)>1e-6
def eyes(k=1.): a=open_eye(v,upF,k); b=open_eye(vm,upR,k)*MIR; return v+(a-v)+(b-v)
# ── 입 벌리기 ──
HY,HZ=-4.6,5.2
def jaw(p,w,deg=17):
    a=np.radians(deg)*w; y,z=p[:,1]-HY,p[:,2]-HZ; c,s=np.cos(a),np.sin(a); return np.stack([p[:,0],HY+y*c-z*s,HZ+y*s+z*c],1)
low=np.zeros(n0,bool); low|=(v[:,2]<np.where(np.abs(v[:,0])<1.62,ml(v[:,0]),4.35))
for r in Rm: low[r]=np.sin(evM)<-1e-6
ax=np.abs(v[:,0]); xa=np.interp(v[:,2],[3.2,4.3,4.8],[1.3,.5,.3]); xb=np.interp(v[:,2],[3.2,4.3,4.8],[2.6,1.8,1.6]); wj=np.where(low,1-S(0,1,(ax-xa)/(xb-xa)),0)*S(2.3,3.7,v[:,2])*S(-4.6,-6.6,v[:,1])
print('턱 점',(wj>.01).sum())
parts={}
# 눈꺼풀·입술 두께 = 틈에서 안으로 한 줄 더, 입안 = 여러 줄
V=[v]; EY=[eyes()]; JW=[wj]; k=n0; Q=list(P); mats=['fur']*len(P); nn=[nrm]
ey=EY[0]
for R,side in ((Re,1),(Rr,-1)):
    r=R[-1]; c=E0*([side,1,1]); a=c+unit(v[r]-c)*(REYE-.06); b=c+unit(ey[r]-c)*(REYE-.06); fold=np.linalg.norm(v[r]-c,axis=1)>1.02; a[fold]=v[r][fold]*.75+c*.25; b[fold]=ey[r][fold]*.75+c*.25; V.append(a); EY.append(b); JW.append(np.zeros(len(r))); m=len(r); cur=np.arange(k,k+m); k+=m; f=[[int(r[i]),int(r[(i+1)%m]),int(cur[(i+1)%m]),int(cur[i])] for i in range(m)]; f=f if side>0 else [x[::-1] for x in f]; Q+=f; mats+=['fur']*m; nn.append(nrm[r])
r=Rm[-1]; m=len(r); s=np.sin(evM); cs=np.cos(evM); prev=r; upz=np.where(s>0,1.,-1.)*np.abs(s)**.5; lw=np.where(s<-1e-6,1.,np.where(np.abs(s)<=1e-6,0,0.)); base=v[r]
for dep,shr,h in ((.12,.99,.0),(.45,.95,.10),(1.0,.86,.20),(1.7,.66,.22),(2.1,.35,.12)):
    q=base.copy(); q[:,0]*=shr; q[:,1]=base[:,1]*(1-min(dep,1))+(base[:,1].min()+.35)*min(dep,1)+dep; q[:,2]=base[:,2]*(1-min(dep,1)*.75)+5.05*min(dep,1)*.75+upz*h; V.append(q); EY.append(q); JW.append(np.where(lw>0,1-S(0,1,(np.abs(base[:,0])-.3)/1.27),0)); nn.append(np.tile([0,-1.,0],(m,1))); cur=np.arange(k,k+m); k+=m; Q+=[[int(prev[i]),int(prev[(i+1)%m]),int(cur[(i+1)%m]),int(cur[i])] for i in range(m)]; mats+=['mouth' if dep>.2 else 'lip']*m; prev=cur
V.append(q.mean(0)[None]); EY.append(V[-1]); JW.append(np.array([.5])); nn.append(np.array([[0,-1.,0]])); Q+=[[int(prev[i]),int(prev[(i+1)%m]),k] for i in range(m)]; mats+=['mouth']*m
v1=np.concatenate(V); ey1=np.concatenate(EY); jw=np.concatenate(JW); nn=np.concatenate(nn)
# 안쪽 면의 앞뒤를 이웃과 맞춤
def consistent(P):
    E={}; [E.setdefault(tuple(sorted((p[i],p[(i+1)%len(p)]))),[]).append((j,p[i]<p[(i+1)%len(p)])) for j,p in enumerate(P) for i in range(len(p))]; bad=[e for e,a in E.items() if len(a)==2 and a[0][1]==a[1][1]]; return bad,[e for e,a in E.items() if len(a)>2],[e for e,a in E.items() if len(a)==1]
E={}; [E.setdefault(tuple(sorted((p[i],p[(i+1)%len(p)]))),[]).append((j,p[i]<p[(i+1)%len(p)])) for j,p in enumerate(Q) for i in range(len(p))]; nb={}
for e,a in E.items():
    if len(a)==2: nb.setdefault(a[0][0],[]).append((a[1][0],a[0][1]==a[1][1])); nb.setdefault(a[1][0],[]).append((a[0][0],a[0][1]==a[1][1]))
st=[0]; flip={0:False}
while st:
    j=st.pop()
    for u,fl in nb.get(j,[]):
        if u not in flip: flip[u]=flip[j]!=fl; st.append(u)
c_=np.array([v1[Q[j]].mean(0) for j in range(len(P))]); fn_=np.array([np.cross(v1[Q[j][1]]-v1[Q[j][0]],v1[Q[j][2]]-v1[Q[j][0]])*(-1 if flip[j] else 1) for j in range(len(P))]); G_=(fn_*normal(FUR,c_)).sum()<0; print('면 묶음',len(flip),len(Q)); Q=[p[::-1] if flip[j]!=G_ else p for j,p in enumerate(Q)]; bad,more,open_=consistent(Q)
print('어긋난 선',len(bad),'겹친 선',len(more),'열린 선',len(open_))
parts['몸']=dict(v=v1,P=Q,mat=mats,n=nn,keys={'눈 뜨기':ey1,'입 벌리기':jaw(v1,jw)},jw=jw)
# ── 혀 ──
def polar(rings,close=True):
    vv=np.concatenate(rings); F=[]; o=0
    for a,b in zip(rings[:-1],rings[1:]):
        k=o+len(a); n=len(b) if len(a)==1 else len(a)
        for j in range(n):
            j2=(j+1)%n; F.append([o,k+j,k+j2] if len(a)==1 else [o+j,k,o+(j2)][::1] if len(b)==1 else [o+j,k+j,k+j2,o+j2])
        o=k
    return vv,F
def ball(c,r,ax=(0,0,1.),nu=16,nv=9,squash=None):
    ax=unit(np.array(ax,float)); a=unit(np.cross(ax,[.13,.2,.97] if abs(ax[2])<.9 else [1.,0,0])); b=np.cross(ax,a); t=np.linspace(0,np.pi,nv+1); R=[]
    for x in t: ph=np.arange(1 if x in(t[0],t[-1]) else nu)*2*np.pi/nu; R.append(np.array(c)+np.array(r)*(np.cos(x)*ax+np.sin(x)*(np.cos(ph)[:,None]*a+np.sin(ph)[:,None]*b)))
    return polar(R)
tv,tf=ball((0,-7.45,4.98),1.,(0,0,1.),16,8); tv=(tv-[0,-7.45,4.98])*[.72,1.15,.17]; tv[:,2]-=.10*(tv[:,0]/.72)**2*-1; tv=tv+[0,-7.35,4.98]; tv[:,2]+=.10*S(-7.0,-8.3,tv[:,1]); parts['혀']=dict(v=tv,P=tf,mat=['tongue']*len(tf),n=None,keys={'입 벌리기':jaw(tv,np.full(len(tv),.93))})
# ── 눈알: 극점이 보는 쪽 ──
G=unit(np.array([.10,-1.,-.06]))
for s,nm in ((1,'눈알 왼쪽'),(-1,'눈알 오른쪽')):
    ev_,ef=ball(E0*[s,1,1],REYE,G*[s,1,1],20,12); parts[nm]=dict(v=ev_,P=ef,mat=['eye']*len(ef),n=unit(ev_-E0*[s,1,1]),keys={},gaze=G*[s,1,1],c=E0*[s,1,1])
# ── 속눈썹 선: 위 눈꺼풀 가장자리를 따라감 ──
ii=[i for i in np.argsort(-np.cos(evE)*-1) if np.sin(evE[i])>-1e-6]; ii=sorted(ii,key=lambda i:lam[i]); r=Re[-1][ii]
def tube(C,r_,N,ns=6):
    T=unit(np.gradient(C,axis=0)); B=unit(np.cross(T,N)); N=np.cross(B,T); R=[C[:1]-T[:1]*r_[0]]
    for c,t,b,n,x in zip(C,T,B,N,r_): ph=np.arange(ns)*2*np.pi/ns; R.append(c+x*(np.cos(ph)[:,None]*n*.8+np.sin(ph)[:,None]*b))
    R.append(C[-1:]+T[-1:]*r_[-1]); return polar(R)
def dens(C,n=17): d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; return np.stack([np.interp(np.linspace(0,d[-1],n),d,C[:,k]) for k in range(3)],1)
A=dens(v[r]); B=dens(ey[r]); x=np.linspace(-1,1,len(A)); rad=.078-.05*np.abs(x)**2.2; NA=normal(FUR,A); NB=unit(B-E0)
a_,f_=tube(A+NA*.012,rad,NA); b_,_=tube(B+NB*.012,rad,NB)
for s,nm in ((1,'속눈썹 왼쪽'),(-1,'속눈썹 오른쪽')): parts[nm]=dict(v=a_*[s,1,1],P=f_ if s>0 else [p[::-1] for p in f_],mat=['lash']*len(f_),n=None,keys={'눈 뜨기':b_*[s,1,1]})
# ── 눈썹: 이마 겉면에 얹은 둥근 알약 ──
for s_,nm in ((1,'눈썹 왼쪽'),(-1,'눈썹 오른쪽')):
    A_,B_=np.array([1.86,-12.,9.05]),np.array([2.52,-12.,8.86]); a_,b2=(cast(FUR,x,[0,1.,0])[0] for x in (A_,B_)); na=normal(FUR,(a_+b2)/2,.3); T_=unit(b2-a_); T_=unit(T_-na*(T_@na)); H_=np.cross(na,T_); c_=(a_+b2)/2; rg=[]
    for x in np.linspace(0,np.pi,9): u_=-np.cos(x)*.58; w_=np.sin(x)**.75; ph=np.arange(1 if x in (0,np.pi) else 12)*2*np.pi/12; q=c_+T_*u_+w_*(.265*np.cos(ph)[:,None]*H_+.19*np.sin(ph)[:,None]*na); rg.append(q+na*(FUR(c_+T_*u_)*-1+.02) if False else q-na*(FUR(c_+T_*u_)-.02))
    rg[-1]=rg[-1][:1]; bv,bf=polar(rg); parts[nm]=dict(v=bv*[s_,1,1],P=bf if s_<0 else [p[::-1] for p in bf],mat=['brow']*len(bf),n=None,keys={})
# ── 코 ──
def remesh(part,lo,hi,h,N,seed=1):
    x,f,n=grid(part,lo,hi,h); bpy.ops.wm.read_factory_settings(use_empty=True); import bmesh; bm=bmesh.new(); w=[bm.verts.new(q) for q in x]; [bm.faces.new([w[i] for i in t]) for t in f]; bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=h*.05); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.quadriflow_remesh(target_faces=N,use_mesh_symmetry=True,mode='FACES',seed=seed); x=np.array([q.co[:] for q in o.data.vertices]); return x,[list(q.vertices) for q in o.data.polygons]
NF=lambda p:ev(L.evalpart,p,1); x,f=remesh(1,(-1.3,-9.6,6),(1.3,-7.5,8),.025,1000); x=stick(NF,x,5,.05); x=relax(NF,x,f,6,.4); parts['코']=dict(v=x,P=orient(NF,x,f),mat=['nose']*len(f),n=normal(NF,x),keys={})
# ── 목줄 ──
ny,nz=-.74,.673; nl=np.hypot(ny,nz); c0=ny*-2.86+nz*5.05-.05; ax_=np.array([0,ny,nz])/nl; e1=np.array([1.,0,0]); e2=np.cross(ax_,e1); C0=np.array([0,-2.86,5.05]); C0=C0+ax_*((c0-(ny*C0[1]+nz*C0[2]))/nl); CF=lambda p:ev(L.evalpart,p,3); seg=96; ph=np.arange(seg)*2*np.pi/seg+np.pi/seg*0; dr=np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2
def cp(rho,s): p=C0+dr*rho[:,None]; return p+ax_*((s-.32*(p[:,0]/4.4)**2)/nl)[:,None]
def cast_r(s):
    a=np.full(seg,7.5); 
    for _ in range(120): a-=np.clip(CF(cp(a,s))*.6,0,.2)
    return a
R=[]; rh={s:cast_r(s) for s in (-.38,-.15,.15,.38)}; e=.42
prof=[(-.415,rh[-.38]-.30),(-.42,rh[-.38]-.04),(-.36,rh[-.38]+.0),(-.13,rh[-.15]),(.13,rh[.15]),(.36,rh[.38]+.0),(.42,rh[.38]-.04),(.415,rh[.38]-.30)]
cr=[cp(r_,s) for s,r_ in prof]; vv=np.concatenate(cr); F=[[a*seg+j,(a+1)*seg+j,(a+1)*seg+(j+1)%seg,a*seg+(j+1)%seg] for a in range(len(cr)-1) for j in range(seg)]
m=vv[F].mean(1); fn=np.array([np.cross(vv[p[1]]-vv[p[0]],vv[p[2]]-vv[p[0]]) for p in F]); F=F if ((m-C0)*fn).sum()>0 else [p[::-1] for p in F]; parts['목줄']=dict(v=vv,P=F,mat=['collar']*len(F),n=None,keys={})
bot=cp(np.interp([0],[0],[0])*0+rh[.15].copy(),0.); jb=np.argmin(bot[:,2]+np.abs(bot[:,0])*2); B0=bot[jb]; print('목줄 맨 아래',B0.round(2))
# ── 고리와 메달 ──
def torus(c,R_,r_,a,b,nu=18,nv=8):
    a,b=np.array(a,float),np.array(b,float); n=np.cross(a,b); t=np.arange(nu)*2*np.pi/nu; s=np.arange(nv)*2*np.pi/nv; d=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b; vv=(np.array(c)+d[:,None]*(R_+r_*np.cos(s))[None,:,None]+n*(r_*np.sin(s))[None,:,None]).reshape(-1,3); return vv,[[i*nv+j,((i+1)%nu)*nv+j,((i+1)%nu)*nv+(j+1)%nv,i*nv+(j+1)%nv] for i in range(nu) for j in range(nv)]
rc=np.array([0,B0[1]-.10,B0[2]-.20]); a1,f1=torus(rc,.27,.075,(0,1,0),(0,0,1)); mc=np.array([0,rc[1]-.02,rc[2]-.27-.80]); a2,f2=torus(mc+[0,0,.80],.17,.06,(1,0,0),(0,0,1),14,7)
rg=[np.array([[0,.5,0]])]+[np.stack([r_*np.cos(np.arange(28)*2*np.pi/28),np.full(28,y),r_*np.sin(np.arange(28)*2*np.pi/28)],1) for r_,y in ((.70,.5),(.77,.42),(.79,0),(.77,-.42),(.70,-.5))]+[np.array([[0,-.5,0]])]; a3,f3=polar(rg); a3=a3*[1,.18,1]+mc
vv=np.r_[a1,a2,a3]; F=f1+[[i+len(a1) for i in p] for p in f2]+[[i+len(a1)+len(a2) for i in p] for p in f3]; parts['메달']=dict(v=vv,P=F,mat=['gold']*len(F),n=None,keys={}); print('메달 아래 끝',vv[:,2].min().round(2),'메달 y',mc[1].round(2))
# ── 발바닥 젤리(왼쪽을 만들고 뒤집음) ──
def pad(cx,cy,rx,ry,a,axis,wob=0,ns=18):
    d=np.array([0,-1.,0]) if axis=='y' else np.array([0,0,1.]); R=[]
    for f,h in ((0,.085),(.62,.078),(.95,.03),(1.04,-.10)):
        t=np.arange(1 if f==0 else ns)*2*np.pi/ns; w=1+wob*np.cos(3*t-np.pi/2); u=f*rx*np.cos(t)*w; w_=f*ry*np.sin(t)*w; X=cx+u*np.cos(a)-w_*np.sin(a); Y=cy+u*np.sin(a)+w_*np.cos(a); o=np.stack([X,np.full_like(X,14.),Y],1) if axis=='y' else np.stack([X,Y,np.full_like(X,-4.)],1); p,_=cast(FUR,o,d); R.append(p+normal(FUR,p,.12)*h)
    return polar(R)
Lp=[pad(4.22,1.46,.56,.36,-.35,'y',.11,30),pad(3.86,.66,.27,.29,0,'y'),pad(4.62,.70,.30,.31,0,'y'),pad(5.14,1.18,.25,.27,0,'y'),pad(3.92,-5.5,.62,.46,np.pi,'z',.12,30)]+[pad(x,y,.25,.31,0,'z') for x,y in ((3.02,-6.32),(3.60,-6.68),(4.24,-6.68),(4.80,-6.30))]
vv=[];F=[];k=0
for s in (1,-1):
    for a,f in Lp:
        a=a*[s,1,1]; c=a.mean(0); fn=sum(np.cross(a[p[1]]-a[p[0]],a[p[2]]-a[p[0]]) for p in f[:14]); nr=normal(FUR,a[:1])[0]; g=f if fn@nr>0 else [p[::-1] for p in f]; F+=[[i+k for i in p] for p in g]; vv.append(a); k+=len(a)
parts['발바닥 젤리']=dict(v=np.concatenate(vv),P=F,mat=['pad']*len(F),n=None,keys={})
# 꼬리를 살짝 기울임
def tiltv(p): t=S(7.7,8.6,p[:,1])*S(4.4,5.6,p[:,2]); q=p.copy(); q[:,0]-=.24*t*S(4.9,6.6,p[:,2]); return q
b=parts['몸']; b['v']=tiltv(b['v']); b['keys']={k_:tiltv(x) for k_,x in b['keys'].items()}
def vol(v,P): return sum(np.dot(v[p[0]],np.cross(v[p[i]],v[p[i+1]])) for p in P for i in range(1,len(p)-1))
for nm in ('혀','눈알 왼쪽','눈알 오른쪽','속눈썹 왼쪽','속눈썹 오른쪽','눈썹 왼쪽','눈썹 오른쪽','코'):
    p=parts[nm]; c=p['v'].mean(0)
    if vol(p['v']-c,p['P'])<0: p['P']=[q[::-1] for q in p['P']]; print('뒤집음',nm)
g_=parts['메달']; vv=g_['v']; F=g_['P']; o_=0
for a_,b_ in ((0,len(f1)),(len(f1),len(f1)+len(f2)),(len(f1)+len(f2),len(F))):
    c=vv[sorted({i for p in F[a_:b_] for i in p})].mean(0)
    if vol(vv-c,F[a_:b_])<0: F[a_:b_]=[p[::-1] for p in F[a_:b_]]
tri=0
for nm,p in parts.items(): t=sum(len(f)-2 for f in p['P']); tri+=t; print(nm,'점',len(p['v']),'삼각형',t)
print('모두',tri); pickle.dump(parts,open('parts.pkl','wb'))
