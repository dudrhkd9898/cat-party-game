# 텍스처: 그림에서 잰 색 단계(어두움→밝음)를 따라 틈의 그늘, 주름, 끝단, 잔결을 칠함. 해의 방향이 있는 큰 그늘은 칠하지 않음(게임 빛이 만듦)
from build import *; import time
GREEN=[(0,(70,76,47)),(.18,(101,110,76)),(.42,(133,143,101)),(.62,(158,169,122)),(.82,(180,190,141)),(1,(198,207,162))]      # 그림에서 잰 단계에 게임 빛이 어둡게 하는 만큼 더 밝게
GOLDR=[(0,(112,74,36)),(.18,(150,108,58)),(.42,(196,154,88)),(.62,(219,179,106)),(.82,(238,206,132)),(1,(252,230,160))]
WOODR=[(0,(104,76,48)),(.18,(140,106,72)),(.42,(176,138,97)),(.62,(204,164,120)),(.82,(224,187,143)),(1,(240,208,168))]
S0=1024; t0=time.time(); box=lambda k:[int(round(v*S0)) for v in AT[k]]
def region(k):      # 텍스처 칸마다의 (u, w)
    x0,y0,x1,y1=AT[k]; X=(np.arange(int(x0*S0),int(np.ceil(x1*S0)))+.5)/S0; Y=(np.arange(int(y0*S0),int(np.ceil(y1*S0)))+.5)/S0; a=np.clip((X-x0)/(x1-x0),0,1); b=np.clip((Y-y0)/(y1-y0),0,1); return a,b,(int(X[0]*S0),int(Y[0]*S0))
def up(A,shape): return np.clip(zoom(A,(shape[0]/A.shape[0],shape[1]/A.shape[1]),order=3,mode='nearest',grid_mode=True),0,1)
def cavity(P,Nn,s): Q=np.stack([gaussian_filter(P[...,i],s,mode='nearest') for i in range(3)],-1); return ((Q-P)*Nn).sum(-1)      # + 오목, - 볼록
def run():
    S,H,D=parts(1); from fit import body; V,I=body(); occ=[(V,I)]+[(g['P'].reshape(-1,3),g['F']) for g in (S,H,D)]; TT=bvh(occ); img=np.zeros((S0,S0,3)); img[:]=ramp(np.array(.5),GREEN)
    hb=grid(hood,np.linspace(-1,1,400),np.linspace(.55,.80,30)).reshape(-1,3); KH=cKDTree(hb); KBd=cKDTree(np.stack([np.cos(OA)*OR,np.sin(OA)*OR,0*OA-.006],-1)@BR.T+BC)
    def coarse(fn,a,b,na,nb,flip):       # 성긴 격자에서 틈의 그늘
        A=np.linspace(0,1,na); Bq=np.linspace(0,1,nb); P=fn(A[:,None]*np.ones(nb),np.ones(na)[:,None]*Bq); n=normals(P); n=n*flip; return up(occl(TT,P.reshape(-1,3),n.reshape(-1,3),far=.13,n=40).reshape(na,nb).T,(len(b),len(a)))
    # 어깨 천
    a,b,(ox,oy)=region('shell'); f=lambda A,Bq:shell(A*2-1,vw(Bq)); P=f(a[:,None]*np.ones(len(b)),np.ones(len(a))[:,None]*b); n=normals(P); fl=np.sign((n[:,40]*out_(P[:,40])).sum()); n=n*fl; w=vw(b)[:,None]; ao=coarse(f,a,b,170,64,fl)
    d=KH.query(P.reshape(-1,3))[0].reshape(P.shape[:2]).T; db=KBd.query(P.reshape(-1,3))[0].reshape(P.shape[:2]).T; cv=(cavity(P,n,(11,9))*900).T; cv2=(cavity(P,n,(30,24))*260).T; outer=(w<1.02)
    au=np.abs(a*2-1)[None]; vv=np.clip(w,0,1); fan=sm(.60,.80,au)*(1-sm(.975,1,au))*np.exp(-(vv/.50)**1.6)*sm(.02,.14,vv); fold=np.cos((au-.70)/.30*pi*2*1.55+.5)
    t=.66+.055*noise((len(b),len(a)),95,1)*.5+.02*noise((len(b),len(a)),30,2)*.6; t=t-.62*(1-ao)**1.15*outer-.30*(1-ao)*(~outer); t=t+fan*(.15*fold-.05)
    t=t-outer*(.42*np.exp(-(np.maximum(d-.004,0)/.0075))+.16*np.exp(-(np.maximum(d-.004,0)/.026))); t=t-outer*(.30*np.exp(-(db/.006))+.12*np.exp(-(db/.018)))
    t=t-.045*np.exp(-((w-.945)/.018)**2)+.20*np.exp(-((w-1.05)/.055)**2)-.24*sm(1.16,1.36,w)-.16*sm(1.46,1.60,w); t=t+.013*np.random.default_rng(5).standard_normal(t.shape)
    img[oy:oy+len(b),ox:ox+len(a)]=ramp(t,GREEN); print('어깨 천',round(time.time()-t0,1),'초 · 톤',np.percentile(t[outer[:,0]],[3,50,97]).round(2),flush=True)
    # 두건
    a,b,(ox,oy)=region('hood'); f=lambda A,Bq:hood(A*2-1,Bq); P=f(a[:,None]*np.ones(len(b)),np.ones(len(a))[:,None]*b); n=normals(P); fl=np.sign((n[:,int(len(b)*.5)]*out_(P[:,int(len(b)*.5)])).sum()); n=n*fl; ao=coarse(f,a,b,150,56,fl)
    cv=(cavity(P,n,(9,6))*900).T; cv2=(cavity(P,n,(24,15))*300).T; q=b[:,None]; au=np.abs(a*2-1)[None]; vis=(q<.74); db=KBd.query(P.reshape(-1,3))[0].reshape(P.shape[:2]).T
    t=.68+.03*noise((len(b),len(a)),90,3)+.012*noise((len(b),len(a)),28,4); t=t-.55*(1-ao)**1.2*vis-.40*(~vis); gq=.33; t=t-(.24*np.exp(-((q-gq)/.026)**2)+.12*np.exp(-((q-gq)/.070)**2)); st=sm(.55,.90,au); t=t+st*(.10*np.cos((q-.19)*2*pi/.155)*(q<.34)+.10*np.cos((q-.50)*2*pi/.13)*(q>=.34)*(q<.66)); t=t-.34*sm(.645,.72,q); t=t+.11*np.exp(-((q-.19)/.05)**2)+.12*np.exp(-((q-.50)/.06)**2)-.05
    t=t-.24*np.exp(-(db/.008))-.10*sm(.80,.97,au); t=t+.013*np.random.default_rng(6).standard_normal(t.shape); img[oy:oy+len(b),ox:ox+len(a)]=ramp(t,GREEN); print('두건',round(time.time()-t0,1),'초',flush=True)
    # 배지
    a,b,(ox,oy)=region('badge'); r=vr(b)[:,None]; A=(a*2*pi)[None]; ro=star(A); f=np.clip(r,0,1); rr=np.where(f<.62,f/.62*.0318,.0318+(f-.62)/.38*(ro-.0318)); xy=np.stack([np.cos(A)*rr,np.sin(A)*rr],-1); dd=OK_.query(xy)[0]*(r<1); th=np.where(rr<.0318,.74-.18*(rr/.0318)**3,.60+.16*np.clip((rr-.036)/.020,0,1)); th=th-.55*np.exp(-((rr-.0322)/.00095)**2)-.12*np.exp(-((rr-.0322)/.0028)**2); th=np.where(rr>.0335,th-.30*np.exp(-(dd/.0016)),th); th=np.where(r>1,.22-.15*np.clip((r-1)/.35,0,1),th); th=th+.012*np.random.default_rng(7).standard_normal(th.shape)
    img[oy:oy+len(b),ox:ox+len(a)]=ramp(th,GOLDR)
    from wear import staff,GC,GR
    a,b,(ox,oy)=region('gold'); t=.66+.05*noise((len(b),len(a)),24,9)*.5-.16*np.cos(b[:,None]*2*pi)*0+.012*np.random.default_rng(8).standard_normal((len(b),len(a))); img[oy:oy+len(b),ox:ox+len(a)]=ramp(t,GOLDR)
    # 나무: 길이로 흐르는 결 + 깊은 골 몇 줄 + 등불 쪽의 따뜻한 빛
    a,b,(ox,oy)=region('wood'); V=np.clip(a*1.06-.03,0,1); P,d,sv=staff(V,96); th=np.linspace(0,1,97); idx=b*96; X=np.arange(len(a))[None]*np.ones(len(b))[:,None]; Y=idx[:,None]*np.ones(len(a)); PP=np.stack([map_coordinates(P[...,i].T,[Y,X],order=1) for i in range(3)],-1); NN=np.stack([map_coordinates(d[...,i].T,[Y,X],order=1) for i in range(3)],-1)
    ang=b[:,None]*2*pi; L=sv[None]; r=np.random.default_rng(4); t=.60+.05*np.sin(L*9+ang)+.035*np.sin(L*23+2*ang+1)
    for k in range(7):      # 골
        c=r.random()*2*pi; s0,s1=np.sort(r.random(2)*1.35); s1=max(s1,s0+.28); q=np.arctan2(np.sin(ang-c-.42*np.sin(L*4.2+k)-.12*np.sin(L*13+k*2)),np.cos(ang-c-.42*np.sin(L*4.2+k)-.12*np.sin(L*13+k*2))); m=sm(s0,s0+.10,L)*(1-sm(s1-.10,s1,L)); t=t-m*(.30*np.exp(-(q/.055)**2)+.10*np.exp(-(q/.17)**2))+m*.07*np.exp(-((q-.16)/.08)**2)
    g=np.random.default_rng(12).standard_normal((len(b),len(a))); g=gaussian_filter(g,(1.1,26),mode='wrap'); t=t+.034*g/g.std(); kn=np.exp(-((L-.858)/.030)**2); t=t-.10*kn*np.cos(ang*1+.6); end=(a<.03)|(a>.972); t=t+.10*end[None]
    W=ramp(t,WOODR); D_=PP-np.array(GC); ds=np.linalg.norm(D_,axis=-1); face=np.clip(-(NN*D_).sum(-1)/np.maximum(ds,1e-6),0,1); gl=(np.exp(-np.maximum(ds-GR,0)/.050)*(.25+.75*face))[...,None]; W=W*(1-.75*gl)+np.array([255,192,108])*.75*gl; img[oy:oy+len(b),ox:ox+len(a)]=W
    a,b,(ox,oy)=region('cap'); t=.62-.30*np.exp(-((b[:,None]-.62)/.05)**2)+.05*noise((len(b),len(a)),20,10)*.4; img[oy:oy+len(b),ox:ox+len(a)]=ramp(t,WOODR)*(1-.25*(b[:,None,None]<.3))+np.array([255,196,110])*.25*(b[:,None,None]<.3)
    a,b,(ox,oy)=region('lamp'); img[oy:oy+len(b),ox:ox+len(a)]=(255,214,140)
    for k in AT:      # 칸 둘레를 넉넉히 이어 칠함(가장자리 색이 새지 않게)
        x0,y0,x1,y1=[int(round(v*S0)) for v in AT[k]]; x0+=1; y0+=1; x1-=2; y1-=2; m=5; yy,xx=np.mgrid[max(0,y0-m):min(S0,y1+m+1),max(0,x0-m):min(S0,x1+m+1)]; img[yy,xx]=img[np.clip(yy,y0,y1),np.clip(xx,x0,x1)]
    Image.fromarray(np.clip(img,0,255).round().astype('u1')).save(TEX,quality=92,method=6); print('텍스처',os.path.getsize(TEX)//1024,'KB',round(time.time()-t0,1),'초')
if __name__=='__main__': run()
