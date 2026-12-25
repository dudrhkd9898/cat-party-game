# 거리 식을 그림과 같은 각도로 찍어 나란히 + 윤곽 겹침 비율
import ctypes, numpy as np, cv2, subprocess, sys, os, time
os.chdir('/home/claude/work/dog'); subprocess.run('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC dog.c -o dog.so -lm',shell=True,check=True); L=ctypes.CDLL('./dog.so'); fp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
exec(open('ear.py').read()); G_,O_,H_=ear_grid(); G_=np.ascontiguousarray(G_,'f4'); L.ears(*G_.shape,*[ctypes.c_float(x) for x in (*O_,H_)],fp(G_))
R=np.radians
CAM=dict(front=[6.5,1/90],side=[7.6,1/90],back=[7.0,1/90],belly=[0,1/200],top=[0,1/200],q=[18,1/90],q2=[20,1/90])
if os.path.exists('cam.json'): import json; J=json.load(open('cam.json')); CAM.update(J['cam'])
def cam(view,e=None):
    e=R(CAM[view][0] if e is None else e)
    if view=='front': r,d=(1,0,0),(0,np.cos(e),-np.sin(e))
    if view=='back': r,d=(-1,0,0),(0,-np.cos(e),-np.sin(e))
    if view=='side': r,d=(0,1,0),(-np.cos(e),0,-np.sin(e))
    if view=="belly": r,d=(1,0,0),(0,0,1)
    if view=='top': r,d=(1,0,0),(0,0,-1)
    if view in('q','q2'): a=R(35 if view=='q' else 145); r,d=(np.cos(a),np.sin(a),0),(-np.sin(a)*np.cos(e),np.cos(a)*np.cos(e),-np.sin(e))
    r,d=np.array(r,float),np.array(d,float); return r,np.cross(r,d),d
# 그림에서 원점(0,0,0)이 놓이는 자리(4배 그림 점)와 그림 이름
ORG=dict(front=(715,1118,1),side=(1000,1138,1),back=(712,1097,1))
if os.path.exists('cam.json'): ORG.update(J['org'])
def render(view,w,h,s,org):      # org = 화면에서 원점 자리(점), s = 점 하나의 크기
    r,u,d=cam(view); c=r*((w/2-org[0])*s)+u*((org[1]-h/2)*s); o=np.zeros((h,w),'f4'); i=np.zeros((h,w),'i4'); a=[np.array(x,'f4') for x in (c,r,u,d)]
    L.render(w,h,*[fp(x) for x in a],ctypes.c_float(s),ctypes.c_float(1/CAM[view][1]),fp(o),i.ctypes.data_as(ctypes.POINTER(ctypes.c_int))); return o,i
TINT={0:(1,1,1),1:(.42,.42,.45),2:(.2,.2,.2),3:(.72,.72,.8),4:(.8,.85,.9),5:(.62,.62,.66)}
def pic(o,i,bg=245):
    g=np.full(o.shape+(3,),bg,'f4')
    for k,t in TINT.items(): m=i==k; g[m]=o[m][:,None]*np.array(t)*250
    return np.clip(g,0,255).astype(np.uint8)
def mask(view):
    m=cv2.imread('m.png',0); x0,x1=dict(front=(40,400),side=(410,940),back=(950,1310))[view]; return cv2.resize(m[230:550,x0:x1],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)>127
def compare(views=('front','side','back'),k=2,out='cmp.jpg'):
    rows=[]
    for v in views:
        a=cv2.imread(f'c_{v}.png'); M=mask(v)[::k,::k]; a=cv2.resize(a,(M.shape[1],M.shape[0]),interpolation=cv2.INTER_AREA); h,w=M.shape; o,i=render(v,w,h,.01*k/ORG[v][2],(ORG[v][0]/k,ORG[v][1]/k)); p=pic(o,i); N=i>=0; iou=(M&N).sum()/(M|N).sum(); print(v,'겹침 %.3f'%iou, '넘침 %.3f 모자람 %.3f'%((N&~M).sum()/M.sum(),(M&~N).sum()/M.sum()))
        ov=(a*.55+110).astype(np.uint8); cn,_=cv2.findContours(N.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(ov,cn,-1,(0,0,230),2)
        e=(cv2.Canny(pic(o,i),40,110)>0); ov[e]=(200,60,0); rows.append([a,p,ov])
    W=max(sum(x.shape[1] for x in r) for r in rows); R_=[]
    for r in rows: q=np.hstack(r); R_.append(cv2.copyMakeBorder(q,0,6,0,W-q.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255)))
    cv2.imwrite(out,np.vstack(R_))
if __name__=='__main__': t=time.time(); compare(tuple(sys.argv[1].split(',')) if len(sys.argv)>1 else ('front','side','back')); print(round(time.time()-t,1),'초')
