# 캠핑장 둘레에 하나씩 솟아오르는 작은 섬 셋(2026-12-30): A 볼링, B 보물찾기, C 별 보기. python3 make_islets.py → co/data/islets.json(벽과 테두리, 물가까지의 거리) + co/data/fine_islets.json, co/img/fine_islets(4).webp(윗면)
# 만드는 법은 make_isle.py 와 같음(같은 색, 같은 벼랑). 모양은 저마다 가운데가 (0,0) 이 되게 옮겨서 담음: 게임에서 바다 밑에서 솟아오름
import re, sys, math
src=open('/home/claude/ch1/tools/make_isle.py').read(); a=src.index("import re, sys, math"); b=src.index("OUT=[(-6.7,-2.5)"); exec(src[a:b].replace("SEA=-.62;",""),globals()); SEA=-.62
k0=src.index('def grab(L):'); k1=src.index('J={}'); exec(src[k0:k1],globals())
from scipy.ndimage import gaussian_filter; from scipy.interpolate import LinearNDInterpolator; from PIL import Image; import triangle as _t; sys.path.insert(0,'/home/claude/ch1/tools/fine'); import lib
fb=lambda xy,f,o,s:fbm(np.c_[xy*f,np.full(len(xy),s+.3)],o,s); W01=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
S={'A':dict(c=(-4.15,-7.45),h=(2.20,2.45),p=5.,seed=31),'B':dict(c=(1.35,-7.35),h=(2.20,1.55),p=2.7,seed=47),'C':dict(c=(-9.95,-1.10),h=(1.60,1.62),p=2.3,seed=59)}
def outline(q):
    t=np.linspace(0,2*math.pi,96,endpoint=False); r=(np.abs(np.cos(t)/q['h'][0])**q['p']+np.abs(np.sin(t)/q['h'][1])**q['p'])**(-1/q['p']); n=.075*np.sin(t*3+q['seed'])+.050*np.sin(t*5+q['seed']*2)+.030*np.sin(t*8+q['seed']*3); return sg.Polygon(np.c_[q['c'][0]+np.cos(t)*(r+n),q['c'][1]+np.sin(t)*(r+n)])
rbox=lambda xy,cx,cy,hx,hy,r:(lambda d:np.hypot(np.maximum(d[:,0],0),np.maximum(d[:,1],0))+np.minimum(d.max(1),0)-r)(np.abs(xy-np.array([cx,cy]))-np.array([hx-r,hy-r]))
def bare(k,xy):      # 흙·모래와 풀의 경계까지(음수 = 흙·모래)
    x,y=xy[:,0],xy[:,1]; n=.16*(fb(xy,1.6,2,9)-.5)+.06*(fb(xy,5.,2,4)-.5)
    if k=='A': return np.minimum(rbox(xy,0,-.04,1.66,1.98,.35),rbox(xy,0,2.2,.42,.8,.25))+n
    if k=='B': return -np.minimum(np.hypot(x+1.35,(y-.62)*1.15)-.52,np.hypot(x-1.42,(y-.74)*1.25)-.40)+n*1.2
    return np.minimum(np.hypot(x-.05,y)-.86,rbox(xy,1.3,-.08,.9,.34,.2))+n
def paint(k,xy,E):      # xy = 섬 가운데에서 잰 자리
    w=xy+np.array(S[k]['c']); n=fb(w,.7,3,21); n2=fb(w,2.3,3,8); n3=fb(w,9.,2,5); W=W01; g=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.40)*2.6+(n2-.5)*1.4,0,1)*.9); g=mixc(g,PAL['rim'],np.clip((n2-.62)*4,0,1)*.28); g=g*(1+.10*(n3-.5))[:,None]; er=E+.16*(n2-.5)-.02
    g=mixc(g,PAL['rim'],1-W(.20,.26,er)); g=mixc(g,PAL['grass_d'],(1-W(.0,.05,np.abs(er-.27)))*.30); b=bare(k,xy); sand=mixc(PAL['sand'],PAL['sand_d'],np.clip((n2-.4)*2.2,0,1))*(1+.05*(n3-.5))[:,None]
    if k=='B': wav=np.abs(((xy[:,1]*2.1+.35*np.sin(xy[:,0]*2.3+n*5)+n2*.7)%1)-.5); sand=mixc(sand,PAL['sand_d']*.97,(1-W(.02,.09,wav))*.55); sand=mixc(sand,PAL['wet'],(1-W(.02,.20,er))*.50); dirt=sand
    else: dirt=mixc(PAL['dirt'],PAL['dirt_l'],np.clip((n-.36)*2.4+(n2-.5)*.9,0,1))*(1+.07*(n3-.5))[:,None]
    c=mixc(dirt,g,W(-.006,.010,b)); c=mixc(c,PAL['rim'],(1-W(.012,.045,np.abs(b-.030)))*.70); return mixc(c,dirt*.80,((1-W(.0,.075,-b))*(b<0))*.50)
col.objects  # 있는지 확인
def put(g,name,kind): return g.to_object(name,col,None,kind=kind)
def clear():
    for o in [o for o in bpy.data.objects if o.type=='MESH']: bpy.data.objects.remove(o,do_unlink=True)
DEN=212; AT={'A':(0,0),'B':(1,0),'C':(1,1)}; J={}; F={}; TILE={}; clear(); t0=time.time()
for k,q in S.items():
    ISL=outline(q); shapely.prepare(ISL); sd=q['seed']; cc=np.array(q['c']); inside=lambda xy:(lambda p:np.where(shapely.contains(ISL,p),shapely.distance(p,ISL.exterior),-shapely.distance(p,ISL.exterior)))(shapely.points(xy)); H=1.0; n=7
    ring=lambda i,z,a=sd%17:dict(d=lambda s,L,info:(.15*i**1.3+.09*(loop_noise(info['n'],max(2.,L/1.6),seed=a+1)-.5)+.05*(loop_noise(info['n'],max(2.,L/.8),seed=a+int(i*3))-.5)),z=z,col=PAL['rock'])
    put(solid(ISL.buffer(-.04),.13,[dict(d=-.12,z=-.02,col=PAL['rock'])]+[ring(i/(n-1),-.05-(H+.10)*i/(n-1)) for i in range(n)]),'rock','rock'); r=.085; low=lambda s,L,info,a=sd%13:-.17-.15*(lambda w:w*w*(3-2*w))(np.clip((loop_noise(info['n'],max(3.,L/.8),seed=a)-.3)/.5,0,1)); cl=lambda c:c
    R=[dict(d=d+.10,z=zz,col=PAL['rim'] if k!='B' else PAL['sand']) for d,zz in arc(r,4,0.,0.)]+[dict(d=.114,z=lambda s,L,i:-r+(low(s,L,i)+r+.06)*.45,col=PAL['rim']*.97 if k!='B' else PAL['sand']*.97),dict(d=.110,z=lambda s,L,i:low(s,L,i)+.05,col=mixc(PAL['rim'],PAL['rim_low'],np.array(.35)) if k!='B' else PAL['sand_d']*.94),dict(d=.088,z=lambda s,L,i:low(s,L,i)+.02,col=PAL['rim_low'] if k!='B' else PAL['wet']),dict(d=.05,z=low,col=(PAL['rim_low'] if k!='B' else PAL['wet'])*.92),dict(d=-.03,z=lambda s,L,i:low(s,L,i)+.05,col=(PAL['rim_low'] if k!='B' else PAL['wet'])*.8)]
    put(solid(ISL,.11,R),'lid','cap'); EI=sg.polygon.orient(ISL.buffer(.03),1.); ro=ring_sample(EI.exterior.coords,.12)[0]; A=dict(vertices=ro,segments=np.array([(i,(i+1)%len(ro)) for i in range(len(ro))])); T_=_t.triangulate(A,'pq28a.045Y'); V=T_['vertices']; e=inside(V); z=(.030*(fb(V,.9,2,3)-.5)+(.05*np.exp(-((V-cc)**2).sum(1)/1.1) if k=='C' else 0))*sm(0,.5,e); z[:len(ro)]=.003; g=Geo(); g.add(np.c_[V,z],[tuple(t) for t in T_['triangles']],np.ones((len(V),3))); top=g.to_object('top',col,None,kind='top')
    objs=[o for o in bpy.data.objects if o.type=='MESH']; bpy.context.view_layer.update(); bv=scene_bvh(objs); bake_ao(objs,bv,dist=.6,rays=18); off=np.array([cc[0],0,-cc[1]])
    for kind in ('rock','cap'): P,N,K,I=grab([o for o in objs if o['kind']==kind]); J[f'Isl{k}_{kind}']=enc(P-off,N,K,I); print(k,kind,'점',len(P),'면',len(I)//3,flush=True)
    P,N,K,I=grab([top]); P=P-off; bx=[P[:,0].min(),P[:,0].max(),-P[:,2].max(),-P[:,2].min()]; w=int((bx[1]-bx[0])*DEN); h=int((bx[3]-bx[2])*DEN); gx,gy=np.meshgrid(bx[0]+(np.arange(w)+.5)/w*(bx[1]-bx[0]),bx[3]-(np.arange(h)+.5)/h*(bx[3]-bx[2])); XY=np.c_[gx.ravel(),gy.ravel()]; C_=paint(k,XY,inside(XY+cc)).reshape(h,w,3); r_=np.random.default_rng(3); C_=C_*(1+.018*r_.standard_normal((h,w,1))); TILE[k]=(C_,bx,P,N,I); clear()
pad=6; wa=TILE['A'][0].shape[1]+pad*2; pos={'A':(pad,pad),'B':(wa+pad,pad),'C':(wa+pad,TILE['B'][0].shape[0]+pad*3)}; TW=2048; TH=int(math.ceil(max(pos[k][1]+TILE[k][0].shape[0]+pad for k in TILE)/4)*4); print('자리',{k:(pos[k],TILE[k][0].shape[:2]) for k in TILE},TW,TH); assert max(pos[k][0]+TILE[k][0].shape[1]+pad for k in TILE)<=TW
img=np.zeros((TH,TW,3)); 
for k,(C_,bx,P,N,I) in TILE.items():
    x,y=pos[k]; h,w=C_.shape[:2]; img[y-pad:y+h+pad,x-pad:x+w+pad]=np.pad(C_,((pad,pad),(pad,pad),(0,0)),mode='edge'); uv=np.c_[(x+(P[:,0]-bx[0])/(bx[1]-bx[0])*w)/TW,1-(y+(1-(-P[:,2]-bx[2])/(bx[3]-bx[2]))*h)/TH]; F['Isl'+k]=lib.enc(P,N,uv,I.reshape(-1,3))
s8=lambda c:np.clip(np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)*255,0,255).round().astype('u1'); im=Image.fromarray(s8(img)); im.save('/home/claude/ch1/co/img/fine_islets4.webp',quality=84,method=5); im.resize((TW//2,TH//2),3).save('/home/claude/ch1/co/img/fine_islets.webp',quality=88,method=5); json.dump(F,open('/home/claude/ch1/co/data/fine_islets.json','w'))
# 물가까지의 거리(빨강 A, 초록 B, 파랑 C)
BX=[-14.4,6.6,-12.2,3.8]; H=.05; gx=np.arange(BX[0],BX[1],H)+H/2; gy=np.arange(BX[2],BX[3],H)+H/2; GX,GY=np.meshgrid(gx,gy); pts=shapely.points(np.c_[GX.ravel(),GY.ravel()]); ch=[]
for k in 'CBA': land=shapely.contains(outline(S[k]).buffer(.10),pts).reshape(GX.shape); d=np.maximum(cv2.GaussianBlur((edt(~land)*H-edt(land)*H).astype('f4'),(0,0),2.2),0); ch.append(cv2.resize(np.clip(d/3*255,0,255).astype('u1')[::-1],(len(gx)//2,len(gy)//2),interpolation=cv2.INTER_AREA))
json.dump({'geo':J,'box':BX,'shore':base64.b64encode(cv2.imencode('.png',np.stack(ch,-1))[1]).decode(),'at':{k:q['c'] for k,q in S.items()},'half':{k:q['h'] for k,q in S.items()},'p':{k:q['p'] for k,q in S.items()}},open('/home/claude/ch1/co/data/islets.json','w'),separators=(',',':')); print('islets',os.path.getsize('/home/claude/ch1/co/data/islets.json')//1024,'KB · 윗면',os.path.getsize('/home/claude/ch1/co/img/fine_islets.webp')//1024,'KB',round(time.time()-t0,1),'초')
