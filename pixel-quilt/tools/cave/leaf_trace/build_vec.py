# 그림에서 잎 윤곽 + 잎맥(가려진 곳은 직선으로 이어 줌)을 그림 좌표로 정리
import numpy as np, json, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as nd
paths=json.load(open('/tmp/leafwork/paths.json'))
top=np.load('/tmp/leaf/top.npy').copy()
v=np.load('/tmp/leaf/v.npy'); occ=np.load('/tmp/leafwork/occ.npy')
wd=nd.distance_transform_edt(v)*2
C=(688.2,463.8)
TIP=(742,462)
# 턱시도 고양이 자리 메우기 (물이 아닌 곳)
im=np.array(Image.open('/tmp/leaf/ref.png').convert('RGB')).astype(int); R,G,B=im[...,0],im[...,1],im[...,2]
water=(B>R+20)&(B>G-15)&~(G>R+25)
box=np.zeros(top.shape,bool); box[385:530,790:940]=True
cand=box&~top&~water
lab,n=nd.label(cand); sz=nd.sum(cand,lab,range(1,n+1)); tux=lab==(np.argmax(sz)+1)
tux=nd.binary_closing(tux,iterations=3)
top|=tux; top=nd.binary_fill_holes(top)
# 틈(V자) 빼기
wedge=np.zeros(top.shape,np.uint8)
cv2.fillPoly(wedge,[np.array([TIP,(1170,449-0.067*230),(1170,474+0.062*230)],np.int32)],1)
top&=~wedge.astype(bool)
lab,n=nd.label(top); sz=nd.sum(top,lab,range(1,n+1)); top=lab==(np.argmax(sz)+1)
cs,_=cv2.findContours(top.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
cnt=max(cs,key=len)[:,0,:]
poly=cv2.approxPolyDP(cnt.reshape(-1,1,2),0.8,True)[:,0,:].astype(float)
# 끝점 찾기
def ends_of(p): return [tuple(p[0]),tuple(p[-1])]
def near(pt,r=4):
    for i,p in enumerate(paths):
        for k,e in enumerate(ends_of(p)):
            if abs(e[0]-pt[0])<=r and abs(e[1]-pt[1])<=r: return i,k
    return None
fan=[(738,458),(743,467),(754,468),(770,468)]
drop=set()
for f in fan:
    r=near(f)
    if r: drop.add(r[0])
def width_of(p):
    w=[wd[y,x] for x,y in p]; return float(np.median(w))
V=[]  # (점들, 너비)
for i,p in enumerate(paths):
    if i in drop: continue
    pp=cv2.approxPolyDP(np.array(p,np.int32).reshape(-1,1,2),0.7,False)[:,0,:].tolist()
    V.append([pp,min(width_of(p),5.0),"trace"])
def wof(pt):
    r=near(pt,6); return width_of(paths[r[0]]) if r else 2.5
pairs=[((437,394),(482,403)),((460,430),(518,439)),((358,517),(497,493)),((800,406),(824,394)),((934,417),(789,443)),((890,504),(815,491))]
for a,b in pairs: V.append([[list(a),list(b)],wof(a),'join'])
# 가운데로 잇기: 주황 고양이 근처 끝점
occd=nd.binary_dilation(occ,iterations=14)
dist_out=nd.distance_transform_edt(top)
used=set(sum([[a,b] for a,b in pairs],[]))
endpts=[]
for p in paths:
    for e in ends_of(p): endpts.append((tuple(e),p))
cnt_deg={}
for e,p in endpts: cnt_deg[e]=cnt_deg.get(e,0)+1
TOC=[(611,442),(614,451),(605,475),(730,351),(689,476)]
# 고양이에 가려 끝나는 나머지 두 줄: 가운데에서 90~140px 안의 끝점 중 주황 고양이 둘레
for e,p in endpts:
    d=np.hypot(e[0]-C[0],e[1]-C[1])
    if 20<d<150 and occd[e[1],e[0]] and e[0]<C[0]+10 and cnt_deg[e]==1 and not any(abs(e[0]-t[0])<6 and abs(e[1]-t[1])<6 for t in TOC):
        print('extra center end',e,round(d)); TOC.append(e)
for t in TOC:
    r=near(t,6); p=paths[r[0]]; e=ends_of(p)[r[1]]
    V.append([[list(e),[C[0],C[1]]],width_of(p),'center'])
# 테두리 쪽 끝을 테두리까지 늘리기
for e,p in endpts:
    if dist_out[e[1],e[0]]<12 and cnt_deg[e]==1 and np.hypot(e[0]-C[0],e[1]-C[1])>150:
        q=p if tuple(p[-1])==e else p[::-1]
        a=np.array(q[max(0,len(q)-12)],float); b=np.array(e,float); dvec=(b-a)/max(np.linalg.norm(b-a),1e-6)
        c=b.copy()
        for _ in range(30):
            c2=c+dvec
            if not top[int(round(c2[1])),int(round(c2[0]))]: break
            c=c2
        V.append([[list(b),c.tolist()],width_of(p),'edge'])
# 22번 잎맥: 회색 고양이 귀에 가려 끊긴 윗부분을 테두리까지
for e,p in endpts:
    if abs(e[0]-525)<=4 and abs(e[1]-294)<=4:
        q=p if tuple(p[-1])==e else p[::-1]
        a=np.array(q[0],float); b=np.array(e,float); dvec=(b-a)/np.linalg.norm(b-a); c=b.copy()
        for _ in range(200):
            c2=c+dvec
            if not top[int(round(c2[1])),int(round(c2[0]))]: break
            c=c2
        V.append([[list(b),c.tolist()],width_of(p),'edge']); print('22 연장',c)
json.dump({'C':C,'TIP':TIP,'poly':poly.tolist(),'veins':V},open('/tmp/leafwork/leafvec.json','w'))
print(len(poly),len(V), 'widths', sorted(round(x[1],1) for x in V if x[2]=='trace'))
rw=[wd[y,x] for x,y in cnt[::5] if wd[y,x]>0]; print('rim width med',np.median(rw))
img=Image.open('/tmp/leaf/ref.png').convert('RGB'); d=ImageDraw.Draw(img)
d.line([tuple(p) for p in poly]+[tuple(poly[0])],fill=(255,0,255),width=1)
col={'trace':(255,255,0),'join':(255,60,60),'center':(255,60,60),'edge':(255,140,0)}
for pts,w,k in V: d.line([tuple(p) for p in pts],fill=col[k],width=1)
img.crop((200,220,1170,700)).resize((1940,960),Image.NEAREST).save('/tmp/leafwork/vec.png')
