# iconf.py 묶음 '[["housea","HouseA",yaw,pit],…]' [크기] → co/img/<이름>.webp (투명 바탕), shots/iconf.png
import sys, io, json, base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
Z=int(sys.argv[3]) if len(sys.argv)>3 else 280; L=[]
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/land.html?n=play',500,400); g.on('pageerror',lambda e:print('!!',str(e)[:400])); g.wait_for_function('window.__ready',timeout=120000); g.evaluate("([a,b])=>import('/tools/iconf.js').then(m=>m.go(a,b))",[sys.argv[1],json.loads(sys.argv[2])]); O=g.evaluate('window.__out'); b.close()
for n,u in O.items():
    i=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); i=i.crop(i.getbbox()); s=int(max(i.size)*1.05); m=Image.new('RGBA',(s,s)); m.paste(i,((s-i.width)//2,(s-i.height)//2)); m=m.resize((Z,Z),Image.LANCZOS); m.save(f'/home/claude/ch1/co/img/{n}.webp',quality=90); L.append(m)
W=Image.new('RGB',(Z*min(6,len(L)),Z*((len(L)+5)//6)),'#ffe9cf'); [W.paste(i,(j%6*Z,j//6*Z),i) for j,i in enumerate(L)]; W.save('/home/claude/ch1/shots/iconf.png')
