# 참고 그림 두 장에서 네 방향 윤곽을 뽑음 → masks.npz
import cv2, numpy as np
from scipy import ndimage as nd
def cut(a, box, seeds, kill=()):
    x0,y0,x1,y1=box; im=a[y0:y1,x0:x1].copy(); f=im.astype(float); L=f.max(2); sat=f.max(2)-f.min(2)
    gc=np.full(im.shape[:2],cv2.GC_PR_BGD,np.uint8); gc[(L>120)]=cv2.GC_PR_FGD; gc[L>165]=cv2.GC_FGD; gc[(L<80)&(sat<14)]=cv2.GC_BGD
    for (kx0,ky0,kx1,ky1) in kill: gc[ky0-y0:ky1-y0,kx0-x0:kx1-x0]=cv2.GC_BGD
    b=np.zeros((1,65)); g=np.zeros((1,65)); cv2.grabCut(im,gc,None,b,g,6,cv2.GC_INIT_WITH_MASK)
    m=(gc==1)|(gc==3); m=nd.binary_opening(m,iterations=1); lb,n=nd.label(m); k=np.zeros_like(m)
    for sx,sy in seeds:
        q=lb[sy-y0,sx-x0]
        if q: k|=lb==q
    return nd.binary_fill_holes(k)
A=cv2.imread('ref_bare.png'); B=cv2.imread('ref_apron.png')
R={'front':((130,70,450,440),[(290,300),(290,120)]),'back':((720,55,910,245),[(815,120),(815,200)]),'side':((660,325,800,490),[(715,420),(715,380),(785,470)]),'top':((850,325,1023,490),[(955,420),(955,345)])}
out={}; vis=[]
for k,(bx,sd) in R.items():
    m=cut(A,bx,sd); out[k]=m; out[k+'_box']=np.array(bx); im=A[bx[1]:bx[3],bx[0]:bx[2]].copy(); c,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); s=640/im.shape[0]; im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
    for q in c: cv2.polylines(im,[np.round((q+.5)*s).astype(int)],True,(0,255,0),1,cv2.LINE_AA)
    vis.append(im); ys,xs=np.where(m); print(k,'x',xs.min()+bx[0],xs.max()+bx[0],'y',ys.min()+bx[1],ys.max()+bx[1],m.sum())
np.savez('masks.npz',**out); cv2.imwrite('seg.png',np.hstack(vis))
