# 받은 곰 그림(a_bear)에서 윤곽을 프로그램으로 땀 → ref2/bear/mask_*.png, meas.json. python3 bear_ref.py
import numpy as np, cv2, json; from scipy import ndimage as nd
R='/home/claude/ch1/ref2/'; I=cv2.imread(R+'a_bear.png'); VW=dict(front=(70,90,430,575),side=(445,90,715,575),back=(735,90,1090,575),top=(1090,195,1440,465)); H,W=I.shape[:2]
L=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype(float); L[...,0]*=100/255; L[...,1:]-=128; bg=np.median(np.r_[L[:40].reshape(-1,3),L[-30:].reshape(-1,3)],0); C=np.hypot(L[...,1]-bg[1],L[...,2]-bg[2]); D=bg[0]-L[...,0]; M={}
for n,(x0,y0,x1,y1) in VW.items():
    q=I[y0:y1,x0:x1]; c,d=C[y0:y1,x0:x1],D[y0:y1,x0:x1]; sure=(c>9)|(d>34); m=np.full(q.shape[:2],cv2.GC_PR_BGD,'u1'); m[(c<2.5)&(d<3)]=cv2.GC_BGD; m[(c>6)|(d>28)]=cv2.GC_PR_FGD; m[nd.binary_erosion(sure,iterations=2)]=cv2.GC_FGD; b,f=np.zeros((1,65)),np.zeros((1,65)); cv2.grabCut(q.copy(),m,None,b,f,6,cv2.GC_INIT_WITH_MASK); g=(m==1)|(m==3); l,z=nd.label(g); s=nd.sum(g,l,range(1,z+1)); g=l==(np.argmax(s)+1); g=nd.binary_opening(g,iterations=1); inv,zz=nd.label(~g); ss=nd.sum(~g,inv,range(1,zz+1)); g|=np.isin(inv,[i+1 for i in range(zz) if ss[i]<60]); F=np.zeros((H,W),'u1'); F[y0:y1,x0:x1]=g*255; M[n]=F>0; cv2.imwrite(R+f'bear/mask_{n}.png',F[y0:y1,x0:x1]); ys,xs=np.where(F); print(n,xs.min(),xs.max(),ys.min(),ys.max(),int(g.sum()))
O={n:{int(y):[int(np.where(m[y])[0].min()),int(np.where(m[y])[0].max())] for y in range(H) if m[y].any()} for n,m in M.items()}; json.dump(O,open(R+'bear/meas.json','w'))
o=I.copy(); 
for m in M.values(): e=m^nd.binary_erosion(m); o[e]=(0,0,255)
cv2.imwrite('/tmp/bearmask.png',o)
for n in ('front','side','back'): print(n,{y:O[n].get(y) for y in range(104,560,12)})
