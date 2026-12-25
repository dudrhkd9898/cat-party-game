# 색 입히기: 그림의 경계선을 모델 겉면으로 옮겨서 점마다 색을 정함 → bulldog_color.png
from sdf import *
import pickle, cv2
N=2048; L.tilt(1.); L.earon(1); parts=pickle.load(open('parts.pkl','rb')); UVM=np.load('uv.npz',allow_pickle=True)['uv'].item(); unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9); S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hx=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
CREAM,BROWN,MUZ,NOSE,RED,GOLD,EARIN,PAD,BLUSH,LIP,DARK,LASH,BROW,TIP=[hx(h) for h in ('#EADBC7','#AF8E80','#987C70','#4B3C37','#C3655A','#D8AF66','#A87B70','#987A6D','#EDB4A4','#6A5149','#54403A','#2E2624','#F2E8D8','#F3EADC')]
TW=1/75.     # 경계를 부드럽게 할 폭(모델 단위, 그림 한 점쯤)
aa=lambda d,w=TW:S(-w,w,-d)         # d<0 이면 안쪽 = 1
mixc=lambda c,k,t:c*(1-t[...,None])+np.asarray(k)*t[...,None]
def spl(P,n=10,close=True):
    P=np.asarray(P,float); m=len(P); out=[]; at=(lambda i:P[i%m]) if close else (lambda i:P[min(max(i,0),m-1)])
    for i in range(m if close else m-1): a,b,c,d=(at(i+k) for k in (-1,0,1,2)); t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    return np.concatenate(out+([] if close else [P[-1:]]))
def poly(P,q):      # 닫힌 2D 윤곽까지 거리(안쪽 -)
    A=np.asarray(P,float); B=np.roll(A,-1,0); d=np.full(len(q),1e9); s=np.zeros(len(q),bool)
    for a,b in zip(A,B):
        e=b-a; w=q-a; t=np.clip((w@e)/max(e@e,1e-12),0,1); d=np.minimum(d,np.hypot(*(w-t[:,None]*e).T)); c=(a[1]<=q[:,1])!=(b[1]<=q[:,1]); s^=c&(q[:,0]<a[0]+(q[:,1]-a[1])*e[0]/(e[1] if abs(e[1])>1e-12 else 1e-12))
    return np.where(s,-d,d)
def curve_d(C,p):    # 3D 꺾은선까지 거리와 그 위 자리(0~1)
    d=np.full(len(p),1e9); at=np.zeros(len(p)); n=len(C)-1
    for i in range(n): a,b=C[i],C[i+1]; e=b-a; t=np.clip(((p-a)@e)/max(e@e,1e-12),0,1); x=np.linalg.norm(p-a-t[:,None]*e,axis=1); k=x<d; d[k]=x[k]; at[k]=(i+t[k])/n
    return d,at
class Chart:      # 중심 c 에서 축 ax 쪽을 가운데로 한 펼친 지도(거리 단위 = 모델)
    def __init__(s,c,ax,R): s.c=np.array(c,float); s.a=unit(np.array(ax,float)); s.u=unit(np.cross([0,0,1.],s.a)); s.v=np.cross(s.a,s.u); s.R=R
    def __call__(s,p): q=unit(p-s.c); al=np.arccos(np.clip(q@s.a,-1,1)); be=np.arctan2(q@s.v,q@s.u); return np.stack([al*np.cos(be),al*np.sin(be)],-1)*s.R
Fn=FUR; 
def U_(view,P):
    P=np.array(P,float); C=np.array(dict(front=(720,600),side=(900,700),back=(715,650))[view],float)
    for _ in range(40):
        p,ok=unproj(view,P,Fn)
        if ok.all(): return p
        P[~ok]+=(C-P[~ok])/np.linalg.norm(C-P[~ok],axis=1,keepdims=True)*5
    raise SystemExit((view,P[~ok]))
# ── 그림에서 옮긴 선들 ──
L.earon(0)     # 머리 겉면(귀 없이)에 놓음
fr=U_('front',[(812,106),(820,140),(850,178),(860,212),(850,250),(826,290),(815,340),(822,392),(848,432),(886,468),(930,506),(985,538),(1035,549)]); sd=U_('side',[(400,551),(470,538),(545,530),(620,529),(676,508),(706,476),(724,424),(738,400)]); bk=U_('back',[(335,388),(385,362),(445,316),(505,262),(555,205),(592,150),(612,108)])
HC=Chart((0.4,-3.7,7.4),(.80,-.30,.45),4.0); FACE=spl(HC(np.concatenate([fr,sd,bk])),8)
rb=U_('back',[(915,140),(925,175),(955,240),(990,300),(1035,362),(1062,388)]); rf=U_('front',[(300,345),(330,300),(365,250),(410,195),(455,152),(492,128)]); RC=Chart((-.4,-3.7,7.4),(-.80,.10,.6),4.0); REAR=spl(RC(np.concatenate([rb,rf])),8)
SP=[(2.9,1.18,6.4),(1.6,1.22,7.2),(.2,1.35,7.4),(-.8,1.75,7.3),(-1.32,2.7,7.),(-1.25,3.9,7.),(-.4,5.0,7.),(1.2,5.6,7.),(2.6,5.7,6.0)]; SC=Chart((0,3.3,2.6),(.72,0,.70),4.0)
ss=U_('side',[(1545,560),(1525,610),(1478,668),(1425,697),(1365,716),(1300,756),(1240,786),(1180,788),(1122,765),(1088,712),(1084,650),(1100,590)]); sp=np.array(SP); tp,ok=cast(Fn,np.array([0,3.3,2.6])+unit(sp-[0,3.3,2.6])*14+np.stack([0*sp[:,0],0*sp[:,0],0*sp[:,0]],1),-unit(sp-[0,3.3,2.6])); bq=SC(np.concatenate([tp,ss])); bc=(bq.min(0)+bq.max(0))/2; bq=bq[np.argsort(np.arctan2(*(bq-bc).T[::-1]))]; BACK=spl(bq,8); from scipy.ndimage import gaussian_filter1d as gf; w=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[BACK,BACK[:1]],axis=0),axis=1))]; BACK=gf(np.stack([np.interp(np.linspace(0,w[-1],160,endpoint=False),w,np.r_[BACK[:,k],BACK[0,k]]) for k in (0,1)],1),4.5,axis=0,mode='wrap')
MH=np.array([(725,470),(810,484),(850,498),(886,518),(909,560),(919,620),(920,688),(915,726),(899,752),(872,772),(835,790),(725,795)],float); MP=spl(np.r_[MH,(MH[1:-1]*[-1,1]+[1450,0])[::-1]],6)
def surf(xz): x=np.asarray(xz,float); return cast(Fn,np.stack([x[:,0],np.full(len(x),-13.),x[:,1]],1),[0,1.,0])[0]
D2=pickle.load(open('step2.pkl','rb')); xs,zz=D2['xs'],D2['zz']; X=np.linspace(-1.55,1.55,61); SLIT=surf(np.stack([X,np.interp(np.abs(X),xs,zz)],1)); FOLD=surf(spl([(1.52,4.44),(1.66,4.1),(1.80,3.75),(2.02,3.42),(2.3,3.25)],6,False))
FR=lambda P:U_('front',spl(P,8,False)); mir=lambda C:C*np.array([-1,1,1.])
WR=[FR([(572,190),(632,190),(682,214),(706,262)]),FR([(604,252),(640,276),(652,322),(642,362)])]; SM=FR([(440,652),(430,672),(442,690),(474,692)]); DOT=U_('front',[(590,557),(552,593),(627,583),(590,616)]); BL=U_('front',[(338,556)])[0]*np.array([-1,1,1.]); BL2=U_('front',[(955,742)])[0]
L.earon(1)
ES,er=ear_surface(90,140); from scipy.spatial import cKDTree; ESg=ES.reshape(140,90,3); EN=unit(np.cross(np.gradient(ESg,axis=1),np.gradient(ESg,axis=0))).reshape(-1,3); ET=cKDTree(ES); EV,EU=[x.ravel() for x in np.meshgrid(np.linspace(0,1,140),np.linspace(0,1,90),indexing='ij')]; ERF=lambda p:ev(L.earv,p); inner=np.sign((np.array([0,-3.,8.])-ESg[70,45])@EN.reshape(140,90,3)[70,45])
TL=spl([(0,6.8,4.78),(0,7.9,4.88),(-.14,8.52,5.42),(-.26,8.62,6.15),(-.27,8.60,6.6)],12,False); Tl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(TL,axis=0),axis=1))]
def fur(p,n):
    c=np.tile(CREAM,(len(p),1)); x,y,z=p.T
    # 볼 분홍(색 구역 아래에 은은하게)
    for q,r,a in ((BL,.95,.60),(mir(BL),.95,.60),(BL2,.75,.30),(mir(BL2),.75,.30)): c=mixc(c,BLUSH,a*np.exp(-(np.linalg.norm(p-q,axis=1)/r*1.25)**2.4))
    # 이마 주름·보조개: 부드러운 선
    for C in WR+[mir(w) for w in WR]: d,t=curve_d(C,p); c=c*(1-.10*np.exp(-(d/.085)**2)*S(0,.18,t)*S(1,.82,t))[:,None]*1.
    for C in (SM,mir(SM)): d,t=curve_d(C,p); c=mixc(c,hx('#B98F7E'),.55*np.exp(-(d/.055)**2)*S(0,.2,t)*S(1,.75,t))
    head=(y<1.0)&(z>4.6)
    pa=np.abs(p*[1,0,0])+p*[0,1,1]; ed=ERF(p); e_,i_=ET.query(np.abs(p*[1,0,0])+p*[0,1,1]); L.earon(0); dh=FUR(p); L.earon(1); ear=np.maximum(S(.03,.07,dh)*(ed<.35),aa(ed-.30))*head
    q=HC(p); d=np.where(head&(q[:,0]**2+q[:,1]**2<11**2),poly(FACE,q),9.); t1=aa(d); q=RC(p); d=np.where(head,poly(REAR,q),9.); t2=aa(d); c=mixc(c,BROWN,np.maximum(np.maximum(t1*(x>-1.2),t2*(x<.5)),ear))
    # 귀 안쪽
    h=((pa-ES[i_])*EN[i_]).sum(1)*inner; b=np.minimum(np.minimum(EU[i_],1-EU[i_])*2.4,(1-EV[i_])*3.2); c=mixc(c,EARIN,(ed<.09)*S(.02,.10,h)*S(.10,.24,b)*S(.14,.30,EV[i_]))
    # 등 무늬
    q=SC(p); d=np.where((y>.2)&(y<6.6)&(z>2.2),poly(BACK,q),9.); c=mixc(c,BROWN,aa(d))
    # 주둥이
    f=(y<-6.6)&(z>3.9)&(z<7.4); g=np.zeros(len(p)); 
    if f.any():
        zs=np.interp(np.abs(x[f]),np.r_[xs,1.9,2.4],np.r_[zz,4.30,4.2]); cr=z[f]-zs; q=proj('front',p[f]); d=poly(MP,q)/102.; up=np.where(cr>0,1.,0.); lowlip=aa(np.maximum(np.abs(x[f])-(.98-.35*np.clip((5.25-z[f])/.25,0,1)**2),5.02+.08*(1-(x[f]/.8)**2)-z[f])); g[f]=aa(d)*up; m=np.zeros(len(p)); m[f]=lowlip*(1-up); c=mixc(c,MUZ,g); c=mixc(c,LIP,m)
        dd=np.min([np.linalg.norm(p-k,axis=1) for k in np.r_[DOT,mir(DOT)]],0); c=mixc(c,DARK,.75*aa(dd-.065,.02)*g)
        ph=np.hypot(x,np.maximum(0,np.maximum(z-6.5,5.6-z))); c=mixc(c,DARK,.55*np.exp(-(ph/.05)**2)*(y<-8.2)*g)
    # 입술 선과 볼주름
    d,t=curve_d(SLIT,p); w=.042*np.clip(np.minimum(t,1-t)/.16,0,1)**.6+.008; c=mixc(c,DARK,aa(d-w,.02))
    for C in (FOLD,mir(FOLD)): d,t=curve_d(C,p); c=mixc(c,hx('#A77D6C'),.52*np.exp(-(d/(.075-.035*t))**2)*S(1,.55,t))
    # 꼬리
    f=(y>6.4)&(z>3.4)&(np.abs(x)<1.3); 
    if f.any():
        q=p[f]; d,t=curve_d(TL,q); dq=((q[:,None]-TL[None])**2).sum(-1); wq=np.exp(-14*(dq-dq.min(1,keepdims=True)))*np.gradient(Tl); s=(wq*Tl).sum(1)/wq.sum(1); ax=np.arctan2(q[:,0]-np.interp(s,Tl,TL[:,0]),(q-np.array([np.interp(s,Tl,TL[:,k]) for k in range(3)]).T)@unit(np.array([0,.6,-.8]))); rr=np.interp(s,[0,1.1,1.95,2.7],[.86,.80,.66,.43]); base=.98; b=c[f]; b=mixc(b,BROWN,aa(np.maximum(base-s,np.where(s<1.5,d-rr-.13,-1.)))); tip=2.10+.10*np.sin(ax*5+.6)+.04*np.sin(ax*9); b=mixc(b,TIP,aa(tip-s)); c[f]=b
    # 발가락 사이를 살짝
    return c
def eye(p,part):
    g=part['gaze']; d=unit(p-part['c']); a=np.degrees(np.arccos(np.clip(d@g,-1,1))); c=np.tile(hx('#F7F2EA'),(len(p),1)); r=np.array([1.,0,0]); r=unit(r-g*(r@g)); u=np.cross(r,g); u=u if u[2]>0 else -u; X=d@r; Y=d@u
    iris=hx('#6B432C')*(1-S(-.30,.45,-Y))[:,None]+hx('#B07A48')*S(-.30,.45,-Y)[:,None]; iris=iris*(1-.45*S(30,38,a))[:,None]; c=mixc(c,iris,aa(a-39,1.)); c=mixc(c,hx('#1D1412'),aa(a-23,1.)); c=mixc(c,hx('#FFFFFF'),aa(np.hypot(X+.20,Y-.27)-.135,.014)); c=mixc(c,hx('#FFFFFF'),.85*aa(np.hypot(X-.22,Y+.24)-.06,.012)); return c*(1-.10*S(.25,.7,Y))[:,None]
FLAT=dict(mouth=hx('#7A3C3A'),lip=DARK,tongue=hx('#DB8E88'),lash=LASH,collar=RED,gold=GOLD,pad=PAD,brow=BROW)
# ── 텍셀마다 자리 구하기 ──
img=np.zeros((N,N,3)); done=np.zeros((N,N),bool); t0=time.time()
for nm,p in parts.items():
    v=p['v']; uv=UVM[nm].astype(float); k=0; T=[];Tu=[];M=[]
    for f,m in zip(p['P'],p['mat']):
        for i in range(1,len(f)-1): T.append((f[0],f[i],f[i+1])); Tu.append((k,k+i,k+i+1)); M.append(m)
        k+=len(f)
    T=np.array(T); Tu=uv[np.array(Tu)]*N-.5; M=np.array(M); pos=np.zeros((N,N,3),'f4'); hit=np.full((N,N),-1,int)
    for j,(t,u) in enumerate(zip(T,Tu)):
        x0,y0=np.floor(u.min(0)-1).astype(int).clip(0,N-1); x1,y1=np.ceil(u.max(0)+1).astype(int).clip(0,N-1); X_,Y_=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); a,b,c=u; D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(D)<1e-9: continue
        w1=((X_-a[0])*(c[1]-a[1])-(Y_-a[1])*(c[0]-a[0]))/D; w2=((b[0]-a[0])*(Y_-a[1])-(b[1]-a[1])*(X_-a[0]))/D; w0=1-w1-w2; e=1.0/np.sqrt(abs(D)); e=min(e,.6); ins=(w0>=-e)&(w1>=-e)&(w2>=-e); exact=(w0>=0)&(w1>=0)&(w2>=0); s=ins&((hit[y0:y1+1,x0:x1+1]<0)|exact); W_=np.stack([w0,w1,w2],-1)[s]; pos[y0:y1+1,x0:x1+1][s]=W_@v[t]; hit[y0:y1+1,x0:x1+1][s]=j
    I=hit>=0; q=pos[I].astype(float); mt=M[hit[I]]; c=np.zeros((len(q),3))
    for m in np.unique(mt):
        s=mt==m
        if m=='fur': r=np.concatenate([fur(a,None) for a in np.array_split(q[s],max(1,s.sum()//200000))])
        elif m=='eye': r=eye(q[s],p)
        elif m=='nose': r=mixc(np.tile(NOSE,(s.sum(),1)),hx('#2A201E'),S(.10,-.02,np.minimum(np.linalg.norm((np.abs(q[s]*[1,0,0])+q[s]*[0,1,1]-[.48,-9.0,6.88])/[1,1.4,.8],axis=1)-.22,9)))
        else: r=np.tile(FLAT[m],(s.sum(),1))
        c[s]=r
    img[I]=c; done|=I; print(nm,I.sum(),round(time.time()-t0,1),flush=True)
from scipy.ndimage import distance_transform_edt; ix=distance_transform_edt(~done,return_distances=False,return_indices=True); img=img[ix[0],ix[1]]; img=np.clip(img,0,255).astype(np.uint8)[::-1]; cv2.imwrite('bulldog_color.png',img[...,::-1]); print('채운 비율',done.mean().round(3))
