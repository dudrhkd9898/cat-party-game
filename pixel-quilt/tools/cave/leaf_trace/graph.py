import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import skeletonize
keep=np.load('/tmp/leafwork/keep.npy')
H,W=keep.shape
yy,xx=np.mgrid[0:H,0:W]
excl=(((xx-432)/72.)**2+((yy-525)/66.)**2<1)|((xx-595)**2+(yy-617)**2<12**2)
keep=keep&~excl
lab,n=nd.label(keep,structure=np.ones((3,3)))
sl=nd.find_objects(lab)
for i,s in enumerate(sl):
    if max(s[0].stop-s[0].start,s[1].stop-s[1].start)<12: keep[lab==i+1]=False
sk=skeletonize(keep).astype(np.uint8)
def nb(y,x):
    return [(y+dy,x+dx) for dy in (-1,0,1) for dx in (-1,0,1) if (dy or dx) and 0<=y+dy<H and 0<=x+dx<W and sk[y+dy,x+dx]]
pts=set(zip(*np.where(sk)))
deg={p:len(nb(*p)) for p in pts}
nodes={p for p in pts if deg[p]!=2}
seen=set(); paths=[]
for s in nodes:
    for q in nb(*s):
        if (s,q) in seen: continue
        path=[s,q]; prev=s; cur=q
        while cur not in nodes:
            nx=[r for r in nb(*cur) if r!=prev and r not in path[-3:]]
            if not nx: break
            prev,cur=cur,nx[0]; path.append(cur)
        seen.add((s,q)); seen.add((path[-1],path[-2]))
        paths.append(path)
# 짧은 가지 지우기 (한쪽 끝이 막다른 곳이고 8px 미만)
def isend(p): return deg[p]==1
paths=[p for p in paths if not ((isend(p[0]) or isend(p[-1])) and len(p)<8 and not (isend(p[0]) and isend(p[-1])))]
# 중복(양방향) 제거
uniq={}
for p in paths:
    k=tuple(sorted([p[0],p[-1]]))+(len(p),)
    uniq[k]=p
paths=list(uniq.values())
paths=[[(int(x),int(y)) for y,x in p] for p in paths if len(p)>=3]
json.dump(paths,open('/tmp/leafwork/paths.json','w'))
ends=[]
for p in paths:
    for e in (p[0],p[-1]):
        if deg[(e[1],e[0])]==1: ends.append(e)
json.dump(ends,open('/tmp/leafwork/ends.json','w'))
img=Image.open('/tmp/leaf/ref.png').convert('RGB'); d=ImageDraw.Draw(img)
for p in paths: d.line(p,fill=(255,255,0),width=1)
for i,e in enumerate(ends):
    d.ellipse((e[0]-2,e[1]-2,e[0]+2,e[1]+2),outline=(255,0,0)); d.text((e[0]+3,e[1]-4),str(i),fill=(255,80,80))
img.crop((200,220,1170,700)).resize((1940,960),Image.NEAREST).save('/tmp/leafwork/ends.png')
print(len(paths),len(ends))
for i,e in enumerate(ends): print(i,e)
