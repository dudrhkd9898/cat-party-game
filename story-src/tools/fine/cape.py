# 섬지기의 망토(어깨 천, 두건)와 해 배지. 받은 그림의 앞·옆·뒤에서 윤곽을 재어 옮김. 단위 = 고양이 모델(키 1.18), x 오른쪽 · y 위 · z 앞
import sys, json; sys.path.insert(0,'/home/claude/ch1/tools/fine'); from lib import *
from PIL import Image
from scipy.spatial import cKDTree
pi=np.pi; OUT='/home/claude/ch1/co/data/fine_guard.json'; TEX='/home/claude/ch1/co/img/fine_guard.webp'
# ── 그림에서 잰 선 (u: 0 뒤 가운데, ±1 배지) ──
E_={1:(.006,.672,.214),.95:(.025,.6415,.219),.88:(.0635,.589,.226),.80:(.111,.546,.226),.72:(.168,.5195,.212),.64:(.2256,.512,.178),.55:(.292,.519,.112),.46:(.343,.531,.030),.37:(.366,.538,-.058),.28:(.345,.512,-.140),.19:(.269,.485,-.207),.095:(.132,.455,-.255),0:(0,.443,-.268)}
L_={-1:(-.006,.672,.214),-.95:(-.018,.632,.219),-.88:(-.0606,.584,.226),-.80:(-.118,.546,.226),-.72:(-.170,.533,.212),-.64:(-.223,.545,.182),-.55:(-.290,.582,.125),-.46:(-.340,.608,.045),-.37:(-.360,.603,-.050),-.28:(-.338,.553,-.140),-.19:(-.269,.497,-.207),-.095:(-.132,.455,-.255)}
E=curve({**E_,**L_})
N=curve(mirror({1:(.004,.684,.200),.95:(.010,.686,.200),.88:(.018,.689,.198),.80:(.030,.693,.194),.72:(.048,.698,.186),.64:(.080,.704,.170),.55:(.130,.714,.125),.46:(.175,.723,.055),.37:(.196,.72,-.03),.28:(.19,.71,-.09),.19:(.15,.69,-.145),.095:(.08,.66,-.18),0:(0,.65,-.19)}))
UK=(0,.12,.22,.30,.42,.55,.68,.80,.90,1.0); C=lambda *P:curve(mirror(dict(zip(UK,P))))
T=C((0,.769,-.205),(.11,.777,-.205),(.19,.784,-.175),(.226,.786,-.12),(.230,.782,-.03),(.205,.768,.04),(.165,.750,.10),(.111,.727,.155),(.066,.708,.192),(.022,.690,.212))
Q=C((0,.745,-.224),(.115,.752,-.222),(.205,.763,-.187),(.245,.766,-.127),(.250,.763,-.03),(.225,.749,.048),(.181,.732,.113),(.123,.713,.169),(.073,.700,.205),(.024,.684,.221))
G=C((0,.705,-.220),(.11,.716,-.217),(.192,.735,-.182),(.236,.748,-.123),(.242,.748,-.03),(.222,.734,.045),(.182,.717,.109),(.125,.700,.165),(.074,.690,.201),(.024,.678,.217))
M=C((0,.650,-.247),(.11,.662,-.244),(.205,.692,-.213),(.262,.718,-.14),(.273,.726,-.03),(.250,.716,.055),(.205,.703,.123),(.145,.690,.180),(.085,.682,.213),(.026,.672,.225))
B=C((0,.603,-.238),(.10,.617,-.234),(.195,.658,-.202),(.250,.697,-.137),(.262,.710,-.03),(.240,.702,.055),(.195,.691,.122),(.137,.682,.176),(.080,.674,.207),(.026,.667,.220))
ax=np.array([0,.7,-.02])
def out_(p): d=p-ax; d[...,1]=0; return nrm(d)
import os; from scipy.ndimage import spline_filter
RAW=0; PF='/home/claude/ch1/tools/fine/push.npy'; PUSH=np.stack([spline_filter(np.load(PF)[...,k],order=3,mode='nearest') for k in range(3)]) if os.path.exists(PF) and 'push' not in sys.argv else None
# ── 어깨 천: 바깥 → 도톰한 끝단 → 안쪽 ──
TH=.0095      # 두께의 반
def cloth(u,v):      # 한가운데 겉면
    n,e=N(u),E(u); o=out_((n+e)/2+0); c=(n+e)/2+o*(.030*(1-.75*sm(.66,.92,np.abs(u))))[...,None]+np.array([0,.018,0])*(1-.8*sm(.66,.92,np.abs(u)))[...,None]; v=v[...,None]; p=(1-v)**2*n+2*v*(1-v)*c+v*v*e
    a=np.abs(u); f=sm(.50,.70,a)*(1-sm(.95,1.0,a)); v=v[...,0]; near=np.exp(-(v/.42)**2)*sm(0,.10,v)      # 배지에서 퍼지는 주름
    side=np.cos((a-.70)/.30*pi*2*1.55+.5); amp=.0165*f*near*side+.0045*np.cos(u*pi*5.0+.8)*sm(.25,.95,v)*(1-sm(.80,.97,a))
    p=p+out_(p)*amp[...,None]
    if PUSH is not None: x=(np.clip(u,-1,1)+1)*50; y=np.clip(v,0,1)*16; p=p+np.stack([map_coordinates(PUSH[k],[x,y],order=1 if RAW else 3,mode='nearest',prefilter=False) for k in range(3)],-1)
    return p
def shell(u,w):      # w 0~1 바깥, 1~1.5 끝단, 1.5~2.1 안쪽
    e=1e-3; v=np.where(w<1,w,np.where(w<1.5,1.,1-(w-1.5)/.6*.62)); p=cloth(u,v); pu=(cloth(np.clip(u+e,-1,1),v)-cloth(np.clip(u-e,-1,1),v)); v0=np.clip(v-e,0,1); pv=cloth(u,np.clip(v+e,0,1))-cloth(u,v0)
    n=nrm(np.cross(pv,pu)); n=n*np.sign((n*out_(p)).sum(-1,keepdims=True)+1e-9); d=nrm(pv); t=TH*(1+.38*np.exp(-((v-1)/.055)**2)); a=np.clip((w-1)/.5,0,1)*pi
    return p+n*(t*np.cos(a))[...,None]+d*(t*np.sin(a)*1.05)[...,None]
HF='/home/claude/ch1/tools/fine/hood.npy'; HP=np.load(HF) if os.path.exists(HF) and 'push' not in sys.argv else None
# ── 두건: 두 겹으로 말린 천 ──
def hood(u,q):       # q 0~1 단면을 한 바퀴 (0 = 위 테두리)
    o=out_(T(u)); t,qq,g,m,b=T(u),Q(u),G(u),M(u),B(u); k=np.minimum(1,.35+2.2*(1-np.abs(u)))[...,None]; i1=t-o*.030*k-np.array([0,.028,0])*k; i0=b-o*.040*k+np.array([0,.022,0])*k
    pts=[t,(t+qq)/2+o*.0045*k+np.array([0,.003,0])*k,qq,g,(g+m)/2+o*.0045*k,m,b,i0,i1]; key=np.array([0,.09,.19,.33,.43,.55,.70,.82,.92,1.]); X=np.stack(pts+[t],0)
    if HP is not None: X=X+((o*np.array([1,1,1])+np.array([0,.45,0]))*np.interp(u,np.linspace(-1,1,101),HP)[...,None])[None]
    cs=CubicSpline(key,X.reshape(10,-1),bc_type='periodic'); sh=q.shape; uq,inv=np.unique(q,return_inverse=True); V=cs(uq).reshape((len(uq),)+sh+(3,)); I=np.indices(sh); return V[inv.reshape(sh),I[0],I[1]]
# ── 배지: 볼록한 가운데 + 둘레 홈 + 햇살 여덟 ──
BC=np.array([0,.672,.2455]); tilt=np.radians(15); BR=np.stack([[1,0,0],[0,np.cos(tilt),-np.sin(tilt)],[0,np.sin(tilt),np.cos(tilt)]]).T     # 가로, 세로, 앞
def outline():       # 햇살 여덟 개의 테두리: 골은 넓고 끝은 둥근 세모
    from shapely.geometry import Polygon,Point
    D=pi/8; tri=[Polygon([(np.cos(k*2*D+s*D*.90)*.0350,np.sin(k*2*D+s*D*.90)*.0350) for s in (-1,1)]+[(np.cos(k*2*D)*.0640,np.sin(k*2*D)*.0640)][:1]) for k in range(8)]; g=Point(0,0).buffer(.0388,64)
    for t in tri: g=g.union(t)
    g=g.buffer(-.0052,32).buffer(.0052,32).buffer(.0016,32).buffer(-.0016,32); q=np.array(g.exterior.coords); a=np.arctan2(q[:,1],q[:,0]); o=np.argsort(a); return a[o],np.hypot(q[:,0],q[:,1])[o],q
OA,OR,OQ=outline(); _t=np.linspace(0,1,41)[:,None,None]; OK_=cKDTree((OQ[:-1][None]*(1-_t)+OQ[1:][None]*_t).reshape(-1,2))
star=lambda a:np.interp(np.arctan2(np.sin(a),np.cos(a)),OA,OR,period=2*pi)
def badge(a,r):      # r 0~1 앞, 1~1.35 옆, ~1.5 뒤
    ro=star(a); f=np.clip(r,0,1); rr=np.where(f<.62,f/.62*.0318,.0318+(f-.62)/.38*(ro-.0318)); dome=.0050+.0150*np.sqrt(np.clip(1-(rr/.0352)**2,0,1)); xy=np.stack([np.cos(a)*rr,np.sin(a)*rr],-1); d=OK_.query(xy)[0]*(r<1); W=.0048
    ray=.0015+.0070*np.sqrt(np.clip(1-(1-np.minimum(d,W)/W)**2,0,1)); gr=np.exp(-((rr-.0322)/.0011)**2); h=np.where(rr<.0318,dome,ray)-.0034*gr; s=np.clip((r-1)/.35,0,1); h=np.where(r>=1,.0015-.0165*s,h); b=np.clip((r-1.35)/.15,0,1); rr=np.where(r>1,ro*(1-.5*b),rr)
    return BC+np.stack([np.cos(a)*rr,np.sin(a)*rr,h-.004*(r>=1.1)],-1)*.96@BR.T
