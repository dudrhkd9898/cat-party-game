# 닭의 자리마다 크게 견줌 → shots/hen_zoom.jpg (왼쪽 그림, 오른쪽 모양)
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image; import numpy as np
Z=dict(face=(0,180,(105,255,255,400),''),foot=(0,180,(95,470,265,560),''),side=(-np.pi/2,446,(405,360,610,520),''),beak=(-np.pi/2,446,(320,270,440,390),''),tail=(np.pi,735,(655,380,815,500),''),bfoot=(np.pi,735,(655,470,815,560),''),wing=(0,1290.5,(1340,300,1470,440),'wing'),bib=(0,180,(110,370,250,450),'')); K=4; ref=Image.open('/home/claude/ch1/ref2/12.png').convert('RGB'); T=[]
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/hen.html',300,300); g.wait_for_function('window.__ready',timeout=170000)
    for n in (sys.argv[1:] or Z):
        yaw,cx,(x0,y0,x1,y1),act=Z[n]; u=g.evaluate("(a)=>ruler(...a)",[float(yaw),x0-cx,x1-cx,y0,y1,K,act]); i=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); bg=Image.new('RGBA',i.size,(248,244,232,255)); bg.alpha_composite(i); r=ref.crop((x0,y0,x1,y1)).resize(i.size,3); w=Image.new('RGB',(i.width*2+8,i.height+8),'white'); w.paste(r,(0,0)); w.paste(bg.convert('RGB'),(i.width+8,0)); T.append(w)
    b.close()
c=[[],[]]; h=[0,0]
for t in T: k=0 if h[0]<=h[1] else 1; c[k].append(t); h[k]+=t.height
W=[max([t.width for t in q] or [0]) for q in c]; o=Image.new('RGB',(sum(W)+20,max(h)),'white')
for k,q in enumerate(c):
    y=0
    for t in q: o.paste(t,(k*(W[0]+20),y)); y+=t.height
o.save('/home/claude/ch1/shots/hen_zoom.jpg',quality=90); print(o.size)
