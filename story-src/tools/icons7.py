# 모으는 것의 그림(옷, 물고기, 꽃)을 게임 안의 모양 그대로 찍음 → co/img/g-*.webp, 그리고 한눈에 보는 shots/goods.jpg
import sys, io, base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/land.html?n=play',500,400); g.on('console',lambda m:m.type=='error' and print(m.text[:300])); g.on('pageerror',lambda e:print('!!',str(e)[:400])); g.wait_for_function('window.__ready',timeout=120000); g.evaluate("()=>dress_('../tools/icons7.js','go')"); O=g.evaluate('window.__out'); b.close()
T=[]; ONLY=sys.argv[1] if len(sys.argv)>1 else ''      # 예: python3 icons7.py '^g-[fb][0-9]' 이면 물고기와 꽃만 저장
import re
for n,u in O.items():
    if ONLY and not re.match(ONLY,n): continue
    i=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); q=i.getbbox(); i=i.crop(q); s=max(i.size); m=Image.new('RGBA',(s,s)); m.paste(i,((s-i.width)//2,(s-i.height)//2)); m=m.resize((180,180),Image.LANCZOS); m.save(f'/home/claude/ch1/co/img/{n}.webp',quality=88); T.append(m)
w=10; M=Image.new('RGB',(w*184,((len(T)+w-1)//w)*184),'#fbeedb'); [M.paste(i,(j%w*184,j//w*184),i) for j,i in enumerate(T)]; M.save('/home/claude/ch1/shots/goods.jpg',quality=86); print(len(T))
