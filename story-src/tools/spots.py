# 줍는 자리가 걸을 수 있는 곳인지, 길이 이어져 있는지 살핌: spots.py 곳 '[[x,y],…]' [막는 것 '[[x,y,r],…]'] [시작 x,y] → 자리마다 여유(m)
import sys, json, base64, cv2, numpy as np
from scipy.ndimage import label
J=json.load(open(f'/home/claude/ch1/co/data/{sys.argv[1]}.json')); P=json.loads(sys.argv[2]); S=json.loads(sys.argv[3]) if len(sys.argv)>3 else []; st=json.loads(sys.argv[4]) if len(sys.argv)>4 else None
w=(cv2.imdecode(np.frombuffer(base64.b64decode(J['walk']),'u1'),0)[::-1].astype(float)-128)/100; x0,x1,y0,y1=J['box']; h,k=w.shape; gx=x0+(np.arange(k)+.5)*(x1-x0)/k; gy=y0+(np.arange(h)+.5)*(y1-y0)/h; X,Y=np.meshgrid(gx,gy)
for x,y,r in S: w=np.minimum(w,np.hypot(X-x,Y-y)-r)
L,_=label(w>.12); at=lambda x,y:(int((y-y0)/(y1-y0)*h),int((x-x0)/(x1-x0)*k))
for q in P: i=at(*q[:2]); print(q,'여유 %.2f'%w[i],'' if not st else ('이어짐' if L[i]==L[at(*st)] and L[i] else '!! 막힘'))
