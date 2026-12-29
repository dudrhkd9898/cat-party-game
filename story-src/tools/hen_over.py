# 닭을 받은 그림 위에 겹쳐 어긋난 만큼 잼 → shots/hen_over.jpg (위: 그림, 가운데: 게임 모양, 아래: 윤곽 겹침 빨강=그림 파랑=모양)
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image; import numpy as np, cv2
from scipy import ndimage as nd
VW=dict(front=(0,180,(60,150,300,560),''),side=(-np.pi/2,446,(320,150,615,560),''),back=(np.pi,735,(625,150,845,560),''),wing=(0,1290.5,(1110,150,1470,560),'wing')); K=2; ref=Image.open('/home/claude/ch1/ref2/12.png').convert('RGB'); C=[]
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/hen.html',300,300); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000)
    for n,(yaw,cx,(x0,y0,x1,y1),act) in VW.items():
        u=g.evaluate("(a)=>ruler(...a)",[float(yaw),x0-cx,x1-cx,y0,y1,K,act]); i=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); r=ref.crop((x0,y0,x1,y1)).resize(i.size,3); bg=Image.new('RGBA',i.size,(248,244,232,255)); bg.alpha_composite(i); m=np.array(i)[...,3]>128; rm=cv2.resize(cv2.imread(f'/home/claude/ch1/ref2/hen/mask_{n}.png',0),i.size,interpolation=cv2.INTER_LINEAR)>128
        iou=(m&rm).sum()/(m|rm).sum(); e=lambda q:q^nd.binary_erosion(q,iterations=1); D=nd.distance_transform_edt(~e(rm)); dd=D[e(m)]/K; print(f'{n:6s} 겹침 {iou*100:.1f}%  윤곽 어긋남 평균 {dd.mean():.1f}점, 큰 쪽 {np.percentile(dd,95):.1f}점 (키 378점)')
        o=np.array(r).astype(float)*.35+165; o[nd.binary_dilation(e(rm))]=(225,40,40); o[nd.binary_dilation(e(m))]=(30,90,230); C.append([np.array(r),np.array(bg.convert('RGB')),o.clip(0,255).astype('u1')])
    b.close()
W=np.vstack([np.hstack([c[k] for c in C]) for k in range(3)]); Image.fromarray(W).save('/home/claude/ch1/shots/hen_over.jpg',quality=90); print(W.shape)
