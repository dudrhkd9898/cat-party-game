# 받은 닭 그림(12)에서 윤곽과 부위를 프로그램으로 땀 → ref2/hen/meas.json, mask_*.png
import numpy as np, json, cv2; from scipy import ndimage as nd
I=cv2.imread('/home/claude/ch1/ref2/12.png')[...,::-1]; L=cv2.cvtColor(I,cv2.COLOR_RGB2LAB).astype(float); hsv=cv2.cvtColor(I,cv2.COLOR_RGB2HSV).astype(float); H,S,V=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
VW=dict(front=(60,150,300,560),side=(320,150,615,560),back=(625,150,845,560),wing=(1110,150,1470,560)); M={}
def big(m,n=1): l,k=nd.label(m); s=nd.sum(m,l,range(1,k+1)); o=np.argsort(-s)[:n]; return [(l==i+1) for i in o]
for n,(x0,y0,x1,y1) in VW.items():
    c=I[y0:y1,x0:x1]; lab=L[y0:y1,x0:x1]; rim=np.concatenate([lab[:12].reshape(-1,3),lab[:260,:6].reshape(-1,3),lab[:260,-6:].reshape(-1,3)]); bg=np.median(rim,0); d=np.linalg.norm((lab-bg)*[1,1.4,1.4],axis=-1); d=cv2.GaussianBlur(d,(0,0),.8)
    edge=cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(c,cv2.COLOR_RGB2GRAY),(0,0),1.0),14,34)
    M[n]=(c,d,bg); print(n,'바탕',bg.round(1),'몸 거리 가운데값',np.percentile(d,[50,75,90]).round(1)); cv2.imwrite(f'/home/claude/ch1/ref2/hen/d_{n}.png',np.clip(d*8,0,255).astype('u1')); cv2.imwrite(f'/home/claude/ch1/ref2/hen/e_{n}.png',edge)
W=np.hstack([np.vstack([cv2.imread(f'/home/claude/ch1/ref2/hen/{k}_{n}.png',0) for k in 'de']) for n in VW]); cv2.imwrite('/home/claude/ch1/shots/m.png',W); print(W.shape)
MK={}; J={}
for n,(x0,y0,x1,y1) in VW.items():
    c,d,bg=M[n]; m=d>3.2; h=H[y0:y1,x0:x1]; s=S[y0:y1,x0:x1]; org=(h>20)&(h<50)&(s>.55); foot=np.arange(y0,y1)[:,None]>506; m=np.where(foot,org,m); m=nd.binary_fill_holes(nd.binary_opening(m,iterations=1)); m=big(m)[0]; MK[n]=m; cv2.imwrite(f'/home/claude/ch1/ref2/hen/mask_{n}.png',m.astype('u1')*255)
    red=((h>345)|(h<14))&(s>.42); 
    def blob(q,k=1): return [(int(x0+np.where(b)[1].min()),int(y0+np.where(b)[0].min()),int(x0+np.where(b)[1].max()),int(y0+np.where(b)[0].max()),int(b.sum())) for b in big(q,k)]
    J[n]=dict(comb=blob(red&(np.arange(y0,y1)[:,None]<245)),wattle=blob(red&(np.arange(y0,y1)[:,None]>320)),beak=blob(org&(np.arange(y0,y1)[:,None]<380)) if n!='back' else [],feet=blob(org&(np.arange(y0,y1)[:,None]>480),2),dark=blob((V[y0:y1,x0:x1]<.42)&(np.arange(y0,y1)[:,None]<330),2) if n!='back' else [],white=blob((s<.045)&(V[y0:y1,x0:x1]>.90)&(np.arange(y0,y1)[:,None]>270)&(np.arange(y0,y1)[:,None]<330)&m,2) if n!='back' else [],bbox=blob(m))
    print(n,J[n])
def row(n,y): m=MK[n]; x0,y0,_,_=VW[n]; r=np.where(m[y-y0])[0]; return (x0+int(r.min()),x0+int(r.max())) if len(r) else None
json.dump(dict(J=J,rows={n:{y:row(n,y) for y in range(165,548)} for n in VW}),open('/home/claude/ch1/ref2/hen/meas.json','w'))
if __name__=='__main__':
    for y in range(212,512,12): print(y,{n:row(n,y) for n in VW})
