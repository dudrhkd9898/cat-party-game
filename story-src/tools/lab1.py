# 실험실: python3 lab.py '[[x,y,h,w,pit,yaw],…]' 파일 [너비 높이] ["js 먼저 할 것"]
import sys, base64, io, json; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
V=json.loads(A[0]); w,h=(int(A[2]),int(A[3])) if len(A)>3 else (900,560)
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/lab1.html',w,h); g.wait_for_function('window.__ready',timeout=120000); L=[]
    for v in V:
        if len(v)>6: g.evaluate(v[6])
        n=g.evaluate('v=>view(...v)',v[:6]); print(n,'면'); L.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
    b.close()
C=2 if len(L)>1 else 1; W=Image.new('RGB',(C*w,-(-len(L)//C)*h)); [W.paste(i,(j%C*w,j//C*h)) for j,i in enumerate(L)]; W.save(A[1],quality=86)
