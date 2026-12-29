# 대왕 갈매기를 받은 그림 위에 겹쳐 어긋난 만큼 잼 → shots/king_over.jpg (위: 그림, 가운데: 모양, 아래: 윤곽 겹침 빨강=그림 파랑=모양). 자리 이름을 주면 크게 견줌 → shots/king_zoom.jpg
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image; import numpy as np, cv2
from scipy import ndimage as nd
VW=dict(front=(0,180.5,(60,190,300,560),''),side=(-np.pi/2,440,(312,190,605,560),''),back=(np.pi,723.7,(605,190,843,560),''),wing=(0,1276.3,(1077,190,1480,560),'wing')); K=2; ref=Image.open('/home/claude/ch1/ref2/13.png').convert('RGB')
Z=dict(face=(0,180.5,(116,228,246,334),''),ruff=(0,180.5,(98,312,264,406),''),sface=(-np.pi/2,440,(312,196,500,336),''),sruff=(-np.pi/2,440,(340,300,515,402),''),fold=(-np.pi/2,440,(405,340,600,480),''),back=(np.pi,723.7,(606,300,842,500),''),tail=(np.pi,723.7,(672,430,776,500),''),wing=(0,1276.3,(1340,262,1476,408),'wing'),foot=(0,180.5,(98,488,264,556),''),sfoot=(-np.pi/2,440,(383,488,478,560),''),hair=(0,180.5,(136,196,268,258),''),bhair=(np.pi,723.7,(640,196,770,258),''))
def grab(g,a): return Image.open(io.BytesIO(base64.b64decode(g.evaluate("(a)=>ruler(...a)",a).split(',')[1]))).convert('RGBA')
BG=(249,246,239,255); names=sys.argv[1:]
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/king.html',300,300); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000)
    if names and names[0].startswith('box='):      # box=front|side|back|wing,x0,y0,x1,y1,배 → 그 자리만 아주 크게
        q=names[0][4:].split(','); yaw,cx,_,act=VW[q[0]]; x0,y0,x1,y1,k=map(float,q[1:]); i=grab(g,[float(yaw),x0-cx,x1-cx,y0,y1,k,act]); w=Image.new('RGBA',i.size,BG); w.alpha_composite(i); rr=ref.crop(tuple(map(int,(x0,y0,x1,y1)))).resize(i.size,3); o=Image.new('RGB',(i.width*2+8,i.height),'white'); o.paste(rr,(0,0)); o.paste(w.convert('RGB'),(i.width+8,0)); o.save('/home/claude/ch1/shots/king_zoom.jpg',quality=92); print(o.size)
    elif names:
        T=[]
        for n in (Z if names==['all'] else names):
            yaw,cx,(x0,y0,x1,y1),act=Z[n]; k=5; i=grab(g,[float(yaw),x0-cx,x1-cx,y0,y1,k,act]); q=Image.new('RGBA',i.size,BG); q.alpha_composite(i); r=ref.crop((x0,y0,x1,y1)).resize(i.size,3); w=Image.new('RGB',(i.width*2+8,i.height+8),'white'); w.paste(r,(0,0)); w.paste(q.convert('RGB'),(i.width+8,0)); T.append(w)
        c=[[],[]]; h=[0,0]
        for t in T: j=0 if h[0]<=h[1] else 1; c[j].append(t); h[j]+=t.height
        W=[max([t.width for t in q] or [0]) for q in c]; o=Image.new('RGB',(sum(W)+20,max(h)),'white')
        for j,q in enumerate(c):
            y=0
            for t in q: o.paste(t,(j*(W[0]+20),y)); y+=t.height
        o.save('/home/claude/ch1/shots/king_zoom.jpg',quality=90); print(o.size)
    else:
        C=[]
        for n,(yaw,cx,(x0,y0,x1,y1),act) in VW.items():
            i=grab(g,[float(yaw),x0-cx,x1-cx,y0,y1,K,act]); r=ref.crop((x0,y0,x1,y1)).resize(i.size,3); q=Image.new('RGBA',i.size,BG); q.alpha_composite(i); m=np.array(i)[...,3]>128; rm=cv2.resize(cv2.imread(f'/home/claude/ch1/ref2/king/mask_{n}.png',0),i.size,interpolation=cv2.INTER_LINEAR)>128
            iou=(m&rm).sum()/(m|rm).sum(); e=lambda q:q^nd.binary_erosion(q); D=nd.distance_transform_edt(~e(rm)); dd=D[e(m)]/K; print(f'{n:6s} 겹침 {iou*100:.1f}%  윤곽 어긋남 평균 {dd.mean():.1f}점, 큰 쪽 {np.percentile(dd,95):.1f}점 (키 319점)')
            o=np.array(r).astype(float)*.35+165; o[nd.binary_dilation(e(rm))]=(225,40,40); o[nd.binary_dilation(e(m))]=(30,90,230); C.append([np.array(r),np.array(q.convert('RGB')),o.clip(0,255).astype('u1')])
        W=np.vstack([np.hstack([c[k] for c in C]) for k in range(3)]); Image.fromarray(W).save('/home/claude/ch1/shots/king_over.jpg',quality=90); print(W.shape)
    b.close()
