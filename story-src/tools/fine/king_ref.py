# 받은 대왕 갈매기 그림(13)에서 윤곽과 색깔 자리를 프로그램으로 땀 → ref2/king/mask_*.png(전체), cls_*.png(색깔 자리), meas.json
import numpy as np, json, cv2; from scipy import ndimage as nd
R='/home/claude/ch1/ref2/'; I=cv2.imread(R+'13.png')[...,::-1]; L=cv2.cvtColor(I,cv2.COLOR_RGB2LAB).astype(float); L[...,0]*=100/255; L[...,1:]-=128; HSV=cv2.cvtColor(I,cv2.COLOR_RGB2HSV).astype(float); H,S,V=HSV[...,0]*2,HSV[...,1]/255,HSV[...,2]/255
VW=dict(front=(60,190,300,560),side=(312,190,605,560),back=(605,190,843,560),top=(862,255,1088,530),wing=(1077,190,1480,560))
def big(m,n=1): l,k=nd.label(m); s=nd.sum(m,l,range(1,k+1)); return [(l==i+1) for i in np.argsort(-s)[:n]]
def snap(m,rgb,inn=8.,out=1.5,k=4):      # 그림 둘레의 흰 번짐을 빼고 진짜 가장자리(안쪽이 어두워지는 곳)로 윤곽을 당김
    from scipy.ndimage import map_coordinates as mc, gaussian_filter1d as g1; g=cv2.GaussianBlur(cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype('f4'),(0,0),.8); M=cv2.resize(m.astype('f4'),None,fx=k,fy=k,interpolation=cv2.INTER_LINEAR); C=max(cv2.findContours((M>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float); C=(C+.5)/k-.5
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[C,C[:1]],axis=0),axis=1))]; n=int(L[-1]/.5); t=np.linspace(0,L[-1],n,endpoint=False); P=np.stack([np.interp(t,L,np.r_[C[:,i],C[:1,i]]) for i in (0,1)],1); P=g1(P,2.4,axis=0,mode='wrap'); T=np.roll(P,-2,0)-np.roll(P,2,0); N=np.stack([-T[:,1],T[:,0]],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; sd=cv2.distanceTransform(m.astype('u1'),2,5)-cv2.distanceTransform(1-m.astype('u1'),2,5); q=P+N*2; N*=np.sign((mc(sd,[q[:,1],q[:,0]],order=1)-mc(sd,[P[:,1],P[:,0]],order=1)).mean())
    O=np.arange(-out,inn,.25); Q=P[:,None]+N[:,None]*O[None,:,None]; W=mc(g,[Q[...,1],Q[...,0]],order=1,mode='nearest'); D=-(np.roll(W,-3,1)-np.roll(W,3,1)); D[:,:3]=D[:,-3:]=-5; D=np.clip(D,-5,14)-np.abs(O-2.)*.10      # 안쪽으로 갈수록 어두워지는 정도
    c=np.zeros_like(D); b=np.zeros(D.shape,int); c[0]=D[0]; sh=range(-2,3)
    for i in range(1,n): S=np.stack([np.pad(c[i-1],2,constant_values=-1e9)[2+j:2+j+len(O)]-1.1*abs(j) for j in sh]); a=S.argmax(0); b[i]=np.arange(len(O))+np.array(sh)[a]; c[i]=S.max(0)+D[i]
    j=np.zeros(n,int); j[-1]=c[-1].argmax()
    for i in range(n-1,0,-1): j[i-1]=np.clip(b[i,j[i]],0,len(O)-1)
    R_=P+N*g1(O[j],1.5,mode='wrap')[:,None]; z=np.zeros(m.shape,'u1'); z=cv2.fillPoly(np.zeros((m.shape[0]*k,m.shape[1]*k),'u1'),[np.round((R_+.5)*k-.5).astype(np.int32)],255); return cv2.resize(z,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_AREA)>127
def seg(n):
    x0,y0,x1,y1=VW[n]; lab=L[y0:y1,x0:x1]; h,s,v=[q[y0:y1,x0:x1] for q in (H,S,V)]; hh,ww=lab.shape[:2]; yy,xx=np.mgrid[:hh,:ww]; rim=np.zeros((hh,ww),bool); rim[:8]=1; rim[:,:5]=1; rim[:,-5:]=1; rim[-8:]=1
    A=np.stack([np.ones(hh*ww),xx.ravel()/ww,yy.ravel()/hh,(yy.ravel()/hh)**2],1); W=rim.ravel()&(np.linalg.norm(lab.reshape(-1,3)-np.median(lab[rim],0),axis=1)<5); C=np.linalg.lstsq(A[W],lab.reshape(-1,3)[W],rcond=None)[0]; d=(lab.reshape(-1,3)-A@C).reshape(hh,ww,3); dist=cv2.GaussianBlur(np.sqrt((d[...,0]*.9)**2+(d[...,1]*1.6)**2+(d[...,2]*1.9)**2),(0,0),1.0)
    org=(h>14)&(h<48)&(s>.5); mint=(h>140)&(h<185)&(s>.18); gray=(s<.22)&(v<.74)&(lab[...,2]<3.5); dark=gray&(v<.555)&(v>.25); black=(v<.30); cls=np.zeros((hh,ww),'u1'); cls[gray]=1; cls[dark]=2; cls[org]=3; cls[mint]=4; cls[black]=5
    foot=yy+y0>511; d2=cv2.GaussianBlur(dist,(0,0),1.3); disk=np.hypot(*np.mgrid[-3:4,-3:4])<=2.6; hard=nd.binary_opening((cls>0)&(dist>4),iterations=1); m=np.where(foot,org,nd.binary_opening(d2>2.3,disk)|hard); m=cv2.GaussianBlur(m.astype('f4'),(0,0),.9)>.5; m=nd.binary_fill_holes(m) if n!='wing' else m|(nd.binary_fill_holes(m)&(np.abs(xx+x0-1276)<70)); m=big(m)[0]; m=snap(m,I[y0:y1,x0:x1]); m=big(nd.binary_opening(m,np.hypot(*np.mgrid[-2:3,-2:3])<=1.6))[0]; return m,cls,dist,(x0,y0)
if __name__=='__main__':
    O=[]; J={}
    for n in VW:
        m,cls,dist,(x0,y0)=seg(n); cv2.imwrite(R+f'king/mask_{n}.png',m.astype('u1')*255); cv2.imwrite(R+f'king/cls_{n}.png',cls*50); c=I[y0:y0+m.shape[0],x0:x0+m.shape[1]].copy(); e=m^nd.binary_erosion(m); pal=np.array([[255,255,255],[150,150,170],[80,85,110],[240,150,40],[90,200,170],[30,20,20]],'u1')[cls]; pal[~m]=(255,235,215); a=cv2.resize(c,None,fx=3,fy=3,interpolation=2); e3=cv2.resize(e.astype('u1'),None,fx=3,fy=3,interpolation=0)>0; a[e3]=(230,30,30); O.append(np.vstack([a,cv2.resize(pal,None,fx=3,fy=3,interpolation=0)]))
        r={}
        for y in range(m.shape[0]):
            q=np.where(m[y])[0]
            if len(q): r[y+y0]=(int(q.min()+x0),int(q.max()+x0))
        J[n]=r; print(n,'바탕과 다른 곳',m.sum(),'위아래',min(r),max(r),'좌우',min(q[0] for q in r.values()),max(q[1] for q in r.values()))
    h=max(o.shape[0] for o in O); cv2.imwrite('/tmp/m.png',np.hstack([np.pad(o,((0,h-o.shape[0]),(0,10),(0,0)),constant_values=255) for o in O])[...,::-1]); json.dump(J,open(R+'king/meas.json','w'))
