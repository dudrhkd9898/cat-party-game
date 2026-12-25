# 그림마다 카메라(내려다보는 각, 거리, 원점 자리, 배율)를 윤곽이 가장 잘 겹치게 찾음
from view import *
from scipy.optimize import minimize
import json
def sil(view,x,k=8):
    e,inv,ox,oy,S=x; M=mask(view)[::k,::k]; h,w=M.shape; r,u,d=cam(view,e); s=.01*k/S; c=r*((w/2-ox/k)*s)+u*((oy/k-h/2)*s); o=np.zeros((h,w),'u1'); a=[np.array(q,'f4') for q in (c,r,u,d)]; L.sil(w,h,*[fp(q) for q in a],ctypes.c_float(s),ctypes.c_float(1/max(inv,.002)),o.ctypes.data_as(ctypes.c_void_p)); return o>0,M
J={'cam':{},'org':{}}
for v in ('front','side','back'):
    def cost(z): x=np.array([z[0]*4,z[1]*.02,z[2]*20,z[3]*40,z[4]*.05])+x0; N,M=sil(v,x); return 1-(N&M).sum()/(N|M).sum()+.02*max(0,abs(x[0]-8)-7)+(1e1*max(0,.002-x[1]))+10*max(0,x[1]-.045)
    x0=np.array([CAM[v][0],CAM[v][1],*ORG[v][:3]],float); b=minimize(cost,np.zeros(5),method='Nelder-Mead',options=dict(initial_simplex=np.r_[np.zeros((1,5)),np.eye(5)],maxfev=140,xatol=.02,fatol=2e-4)); x=np.array([b.x[0]*4,b.x[1]*.02,b.x[2]*20,b.x[3]*40,b.x[4]*.05])+x0; x[1]=max(x[1],.002); print(v,'겹침',round(1-b.fun,3),'각 %.1f 거리 %.0f 원점 %.0f %.0f 배율 %.3f'%(x[0],1/x[1],x[2],x[3],x[4])); J['cam'][v]=[x[0],x[1]]; J['org'][v]=[x[2],x[3],x[4]]
json.dump(J,open('cam.json','w'))
