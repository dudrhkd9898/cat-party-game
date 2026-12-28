# 소품 모아 보기: python3 look4.py 'Bear+BearEye:-.5,.2 Bear+BearEye:0,.1 …' 칸수 파일
import sys, base64, io; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
T=[]
for q in A[0].split():
    n,_,o=q.partition(':'); y,_,r=o.partition(','); T.append((n,{'yaw':float(y or .4),'pit':float(r or .3)}))
C=int(A[1]) if len(A)>1 else 6; Z=int(A[3]) if len(A)>3 else 260
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/icons3.html',560,560); g.wait_for_function('window.__ready',timeout=120000); L=[]
    for n,o in T: L.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([a,b])=>thing(a,b)',[n,o]).split(',')[1]))).convert('RGBA').resize((Z,Z),Image.LANCZOS))
    b.close()
W=Image.new('RGB',(C*Z,-(-len(L)//C)*Z),'#dfe9cf'); [W.paste(i,(j%C*Z,j//C*Z),i) for j,i in enumerate(L)]; W.save(A[2] if len(A)>2 else '/tmp/l.jpg',quality=88)
