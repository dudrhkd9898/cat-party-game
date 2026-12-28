# 곳을 찍어 봄: land.py '[["village",{"x":0,"y":0,"w":9,"pit":24},["./js/…","함수"]?],…]' 파일이름 [너비 높이]
import sys, json, io, base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
T=json.loads(sys.argv[1]); W,H=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (900,560); L=[]; last=None
with sync_playwright() as p:
    for t in T:
        n,o=t[0],t[1]; d=t[2] if len(t)>2 else None
        if (n,str(d))!=last:
            if last: b.close()
            b,g=open_page(p,f'http://127.0.0.1:5500/tools/land.html?n={n}',W,H); g.on('console',lambda m:m.type=='error' and print(m.text[:300])); g.wait_for_function('window.__ready',timeout=120000); last=(n,str(d))
            if d: g.evaluate('([a,b])=>dress_(a,b)',d)
        L.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate('(o)=>view_(o)',o).split(',')[1]))).convert('RGB').resize((W,H)))
    b.close()
c=2 if len(L)>1 else 1; r=(len(L)+c-1)//c; M=Image.new('RGB',(c*W,r*H)); [M.paste(i,(j%c*W,j//c*H)) for j,i in enumerate(L)]; M.save(f'/home/claude/ch1/shots/{sys.argv[2]}.jpg',quality=86)
