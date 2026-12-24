# 색 입히기: 텍셀마다 모델 위 자리를 알므로, 그림에서 잰 선과 구역을 모델 좌표로 바로 칠함 → boss.png (2048)
import numpy as np, cv2, pickle
from scipy.interpolate import PchipInterpolator as PCH, CubicSpline
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt as edt
from head_lines import E_TOP,E_BOT,M_TOP,M_BOT
N=2048; X=np.load('texel.npz'); U=pickle.load(open('uv.pkl','rb')); PID,TAG=U['PID'],U['TAG']; M=X['pid']>=0; p,p3,pid,tag=X['pos'][M].astype(float),X['q3'][M].astype(float),X['pid'][M],X['tag'][M]
s2l=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); l2s=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055); L=lambda *c:s2l(np.array(c,float)/255)
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); gs=lambda r,s:np.exp(-.5*(np.asarray(r)/s)**2)
is_=lambda *n:np.isin(pid,[PID.index(k) for k in n]); tg=lambda *n:np.isin(tag,[TAG.index(k) for k in n if k in TAG])
def curve(P,k=400): P=np.array(P,float); u=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1)))]; return CubicSpline(u,P,bc_type='natural')(np.linspace(0,u[-1],k))
def dist(q,P): c=curve(P); r,i=cKDTree(c).query(q,workers=2); return r,i/(len(c)-1.),c[i]
def poly(q,P,soft):      # 닫힌 도형 안쪽 정도(0~1)
    c=np.vstack([curve(a,120) for a in P]) if isinstance(P[0][0],(tuple,list)) else np.array(P,float); r=cKDTree(np.vstack([np.linspace(a,b,12) for a,b in zip(c,np.roll(c,-1,0))])).query(q,workers=2)[0]; ins=np.zeros(len(q),bool); x,y=q.T
    for a,b in zip(c,np.roll(c,-1,0)):
        k=(a[1]<=y)!=(b[1]<=y); 
        if a[1]!=b[1]: ins^=k&(x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))
    return ss(np.where(ins,r,-r),-soft,soft)
C=np.tile(L(243,238,229),(len(p),1))
def lay(k,col,where=None):
    global C
    k=np.broadcast_to(k,(len(p),)) if where is None else np.asarray(k); w=slice(None) if where is None else where; C[w]=C[w]*(1-k[:,None])+np.asarray(col)*k[:,None]
W=L(243,238,229); PE=L(238,204,168); OR=L(222,158,106); EO=L(238,178,116); BR=L(138,78,46); PK=L(222,140,142)
# ───── 머리 ─────
hd=is_('head'); q=p[hd]; ax=np.abs(q[:,0]); Q=np.stack([ax,q[:,2]],1); front=ss(-q[:,1],.02,.10); x,y,z=q.T
def h(k,col): lay(np.asarray(k)*1.,col,hd)
# 살구빛: 눈 둘레, 눈 밑, 볼
h(.62*gs(np.hypot((ax-.185)/.062,(z-.892)/.040),1.)*front,PE); r,u,_=dist(Q,[(.062,.950),(.090,.925),(.135,.910),(.185,.918),(.215,.945)]); h(.62*gs(r,.0165)*front,PE)
r,u,_=dist(Q,[(.050,.995),(.085,1.004),(.125,1.013),(.170,1.016),(.215,1.008),(.240,.996)]); h(.72*gs(r,.0125)*front*(.55+.45*ss(u,.0,.3)),PE)
h(.80*gs(np.hypot(x/.040,(z-1.005)/.050),1.)*front,PE)
# 콧등(주황)과 미간 골
h(.95*poly(Q,[[(-.020,.9890),(0,.9915),(.020,.9885),(.040,.9815),(.060,.9745)],[(.060,.9745),(.056,.960),(.050,.947),(.040,.938)],[(.040,.938),(.02,.935),(-.020,.935)]],.0055)*front,OR)
r,u,_=dist(Q,[(0,1.092),(0,1.050),(0,.990)]); h(PCH([0,.25,.6,1],[0,.35,.75,.9])(u)*gs(r,PCH([0,.6,1],[.0085,.0110,.0130])(u))*front,OR)
r,u,_=dist(Q,[(.058,.962),(.066,.940),(.084,.917),(.106,.898),(.130,.877)]); h(PCH([0,.2,.6,1],[.85,.75,.40,0])(u)*gs(r,.0085)*front,OR)
# 주둥이 흰 덩이
a=np.hypot((ax-.054)/.071,(z-.862)/.056); ub=dist(Q,[(.030,.947),(.052,.936),(.072,.917),(.096,.898),(.122,.876),(.132,.850)]); below=(z<np.interp(ax,[0,.030,.052,.072,.096,.122,.14],[.942,.947,.936,.917,.898,.876,.846])); h(ss(1-a,-.10,.16)*ss(np.where(below,ub[0],-ub[0]),-.0035,.0045)*front,L(244,240,232))
# 선: 눈꺼풀 위 선, 안쪽 주름, 가운데 골, 잔주름, 콧등 윗선, 주둥이 윗선, 눈 밑 선
def ink(P,w,col,k,soft=.0016):
    r,u,_=dist(Q,P); ww=w(u) if callable(w) else w; kk=k(u) if callable(k) else k; h((1-ss(r,ww*.35,ww+soft))*kk*front,col)
ink([(a_,b_+.0022) for a_,b_ in E_TOP]+[(.2095,.9880),(.2230,.9905)],PCH([0,.1,.5,.82,1],[.0036,.0040,.0034,.0034,.0008]),L(120,66,40),PCH([0,.5,.85,1],[.95,.92,.80,.0]),.0024)
r,u,_=dist(Q,[(.190,1.001),(.212,.994),(.236,.994)]); h(.66*gs(r,.0085)*(1-ss(u,.35,1))*front,L(196,126,74)); r,u,_=dist(Q,[(a_,b_+.0055) for a_,b_ in E_TOP]); h(.62*gs(r,.0064)*front,L(202,132,80))
ink([(.0600,.9748),(.042,.9815),(.0255,.9960),(.0195,1.016),(.0215,1.040),(.031,1.063),(.045,1.083)],PCH([0,.3,.7,1],[.0036,.0036,.0024,.0006]),L(168,104,62),PCH([0,.45,.8,1],[.85,.75,.38,0]),.0042)
ink([(0,1.090),(0,1.050),(0,.999)],PCH([0,.6,1],[.0003,.0009,.0010]),L(184,118,74),PCH([0,.3,.8,1],[0,.34,.52,.25]),.0048)
ink([(.103,1.083),(.090,1.066),(.0795,1.047)],PCH([0,.5,1],[.0002,.0008,.0003]),L(214,184,152),PCH([0,.3,.8,1],[0,.38,.42,0]),.0062)
ink([(0,.9925),(.020,.9893),(.040,.9820),(.057,.9755)],.0014,L(176,104,60),.62,.0032)
ink([(.0605,.965),(.0665,.944),(.083,.9205),(.105,.901),(.128,.881)],PCH([0,.3,.7,1],[.0032,.0028,.0016,.0004]),L(158,96,58),PCH([0,.3,.7,1],[.80,.72,.40,0]),.0040)
ink([(.074,.9325),(.098,.9185),(.138,.9105),(.178,.9165),(.205,.9335)],PCH([0,.5,1],[.0004,.0016,.0004]),L(204,150,108),PCH([0,.2,.8,1],[0,.55,.45,0]),.0040)
ink(E_BOT,.0011,L(116,66,44),.85,.0018)
lay(np.full(tg('lidline').sum(),.96),L(92,50,34),tg('lidline')); lay(np.full(tg('socket').sum(),1.),L(96,56,40),tg('socket'))
# 인중과 입
ink([(0,.923),(0,.900),(0,.879)],PCH([0,.5,1],[.0016,.0014,.0018]),L(138,62,50),.92,.0020); ink(M_TOP[4:],PCH([0,.6,1],[.0014,.0012,.0004]),L(128,56,46),PCH([0,.8,1],[.95,.90,.35]),.0022); ink(M_TOP[4:],.0045,L(214,160,140),PCH([0,.7,1],[.30,.25,0]),.0060)
lay(np.ones(tg('lip').sum()),L(122,50,44),tg('lip'))
# 수염 점
for a_,b_ in ((.0540,.9060),(.0425,.8920),(.0725,.8900),(.0590,.8785),(.0870,.8760),(.0745,.8650)): h(.48*(1-ss(np.hypot(ax-a_,z-b_),.0004,.0030))*front,L(196,170,146))
# 흉터(고양이 왼쪽 볼 = 화면 오른쪽)
Qr=np.stack([x,z],1); near=(x>.12)&(x<.27)&(z>.79)&(z<.95)&(y<0); sc=np.zeros(len(q)); SO=[(.1500,.9335),(.1730,.9290),(.1965,.9130),(.2165,.8870),(.2325,.8540),(.2455,.8120)]; SI=[(.2455,.8120),(.2275,.8390),(.2090,.8650),(.1910,.8890),(.1710,.9130),(.1500,.9335)]
sc[near]=poly(Qr[near],[SO,SI],.0016); h(sc*.84,L(224,160,146)); r=np.full(len(q),1.); r[near]=dist(Qr[near],SI)[0]; h((1-ss(r,.0006,.0032))*.45,L(202,130,116)); r[near]=dist(Qr[near],SO)[0]; h((1-ss(r,.0003,.0022))*.28,L(208,140,126))
# 귀: 바깥 주황, 안쪽 분홍
e=np.sqrt(((ax-.392)/.188)**2+((y-.060)/.165)**2+((z-1.205)/.195)**2); dg=z-(1.1500-(ax-.2445)*1.02); mk=np.where((ax>.343)|(y>.030)|(z>1.150),1.,ss(dg,-.002,.007)); h((1-ss(e,.80,1.10))*mk,EO)
hE=tg('earlip','earin'); qe=p[hE]; EC_=np.array([.313,1.120]); 
el=tg('earlip'); qa=p[el]; dd=qa[:,2]-(1.1500-(np.abs(qa[:,0])-.2445)*1.02); lay(ss(dd,.004,.014),L(206,140,88),el); lay(1-ss(dd,-.002,.010),L(243,232,222),el)
ei=tg('earin'); qa=p3[ei]; a_=np.abs(qa[:,0]); cy=qa[:,2]; dc=np.hypot((a_-.313)/.060,(cy-1.112)/.066); lay(np.ones(ei.sum()),L(238,168,166),ei); lay(.62*ss(dc,.66,1.04),L(214,134,118),ei); lay(.38*ss(cy,1.130,1.175),L(208,126,120),ei)
# 입 안
mo=tg('mouth'); lay(np.ones(mo.sum()),L(112,44,46),mo); yy=p3[mo][:,1]; lay(ss(yy,yy.min()+.02,yy.min()+.08),L(58,20,26),mo)
# ───── 눈 ─────
ey=is_('eyeR','eyeL'); s_=np.where(p3[ey][:,0]>0,1.,-1.); rel=(p3[ey]-np.c_[.0856*s_,np.full(ey.sum(),-.1254),np.full(ey.sum(),.955)])*np.c_[s_,np.ones((ey.sum(),2))]/.140
ia=np.array([.0444,0,.030]); ia[1]=-np.sqrt(.14**2-ia@ia); ia/=.14; e1=np.cross([0,0,1.],ia); e1/=np.linalg.norm(e1); e1=e1 if e1[0]>0 else -e1; e2=np.cross(ia,e1); e2=e2 if e2[2]>0 else -e2
an=np.degrees(np.arccos(np.clip(rel@ia,-1,1))); hh,vv=rel@e1,rel@e2; up=vv/np.maximum(np.hypot(hh,vv),1e-9); c=np.tile(L(236,231,230),(ey.sum(),1)); mix=lambda c,k,o:c*(1-k[:,None])+np.asarray(o)*k[:,None]
xw=p3[ey]; axw=np.abs(xw[:,0]); topz=np.interp(axw,[a for a,_ in E_TOP],[b for _,b in E_TOP]); botz=np.interp(axw,[a for a,_ in E_BOT[::-1]],[b for _,b in E_BOT[::-1]]); 
c=mix(c,.22*(1-ss(axw,.060,.095))+.12*ss(axw,.182,.205),L(206,178,176))
ir=1-ss(an,19.6,20.5); col=mix(np.tile(L(34,48,82),(len(an),1)),ss(-vv,-.10,.24),L(70,98,146)); col=mix(col,ss(vv,.02,.22)*.75,L(22,31,56)); col=mix(col,ss(an,16.2,19.2)*.90,L(20,27,50)); col=mix(col,1-ss(an,11.6,14.4),L(28,38,68)); 
ang=np.arctan2(vv,hh); col=col*(1+.05*np.sin(ang*23)*ss(an,11,13)*(1-ss(an,16,18)))[:,None]; c=mix(c,ir,col); pu=1-ss(np.hypot(hh/np.sin(np.radians(11.4)),(vv+.010)/np.sin(np.radians(13.2))),.94,1.03); c=mix(c,pu,L(15,17,27)); c=mix(c,.50*ss(xw[:,2],.978,1.003),L(40,32,42)); C[ey]=c      # 눈꺼풀 그늘은 높이로만: 눈을 굴려도 그대로
# ───── 눈꺼풀·코·작은 것 ─────
for k in ('up',):
    li=is_('lid_upR','lid_dnR','lid_upL','lid_dnL'); la=li&tg('lash'); YY=np.nonzero(M)[0]; tv=(YY[li]-150.)/110; lay(np.ones(li.sum()),L(240,210,178),li); lay(.85*ss(tv,.45,1.),L(204,136,84),li); lay(.35*(1-ss(tv,.10,.30)),L(226,180,140),li); lay(np.ones(la.sum()),L(84,46,34),la)
no=is_('nose'); z_=p3[no][:,2]; x_=np.abs(p3[no][:,0]); lay(np.ones(no.sum()),L(214,106,88),no); lay(.55*ss(z_,.948,.963),L(232,142,120),no); lay(.45*(1-ss(z_,.920,.934)),L(184,78,68),no); lay(.95*(1-ss(np.hypot((x_-.0215)/.0070,(z_-.9365-(x_-.0215)*.55)/.0036),.45,1.15)),L(120,46,42),no); lay(.45*(1-ss(x_,.0004,.0026))*(1-ss(z_,.930,.940)),L(150,60,54),no)
lay(np.ones(tg('white').sum()),L(249,245,238),tg('white')); lay(np.ones(tg('glint').sum()),L(255,255,255),tg('glint')); lay(np.ones(tg('tongue').sum()),L(226,122,122),tg('tongue'))
# ───── 몸 ─────
bo=is_('body'); b=p3[bo]; bx,by,bz=b.T; axb=np.abs(bx)
lay(.62*gs((axb-.470)/.072,1.)*ss(axb,.29,.40)*(.55+.45*ss(bz,.60,.72)),L(236,202,176),bo)      # 팔 바깥쪽 살구빛
ts=(by-.243)*.876-(bz-.317)*.482; tk=(by>.10)*(1-ss(np.hypot(bx,(by-.243)*.482+(bz-.317)*.876),.150,.175)); lay(ss(ts,-.022,.055)*tk,L(232,164,104),bo); lay(.35*ss(ts,.33,.50)*tk,L(214,140,84),bo)      # 꼬리
for y0 in (-.024,.020): lay(.62*(1-ss(np.abs(by-y0),.0010,.0030+.0024*ss(axb,.575,.604)))*ss(axb,.570,.592)*ss(bz,.585,.606)*(1-ss(bz,.672,.700)),L(176,138,116),bo)      # 앞발 발가락 사이: 끝에서 손등으로 올라오는 짧은 홈 둘
for x0 in (-.034,.034): lay(.60*(1-ss(np.abs(axb-.187-x0*(1+.3*(bz))),.0012,.0050))*(by<-.05)*ss(bz,.004,.014)*(1-ss(bz,.040,.066)),L(176,138,116),bo)
im=np.zeros((N,N,3),np.float32); im[M]=l2s(np.clip(C,0,1)); _,(iy,ix)=edt(~M,return_indices=True); im=im[iy,ix]; tm=X['tag'].astype(np.float32); ed=cv2.dilate(tm,np.ones((3,3)))-cv2.erode(tm,np.ones((3,3)))>0; pm=X['pid'].astype(np.float32); ed&=~(cv2.dilate(pm,np.ones((7,7)))-cv2.erode(pm,np.ones((7,7)))>0); k_=cv2.GaussianBlur(cv2.dilate(ed.astype(np.float32),np.ones((3,3))),(0,0),1.)[...,None]; im=im*(1-np.clip(k_*1.4,0,1))+cv2.GaussianBlur(im,(0,0),1.3)*np.clip(k_*1.4,0,1); cv2.imwrite('boss.png',np.clip(im[...,::-1]*255+np.random.default_rng(3).uniform(-.5,.5,im.shape),0,255).round().astype(np.uint8)); print('boss.png')
