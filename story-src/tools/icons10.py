# 대왕 갈매기 그림(w-king)을 새 모양으로 찍음
import sys, io, base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/land.html?n=play',500,400); g.on('pageerror',lambda e:print('!!',str(e)[:400])); g.wait_for_function('window.__ready',timeout=120000); g.evaluate("()=>dress_('../tools/icons10.js','go')"); O=g.evaluate('window.__out'); b.close()
for n,u in O.items():
    i=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); i=i.crop(i.getbbox()); s=int(max(i.size)*1.05); m=Image.new('RGBA',(s,s)); m.paste(i,((s-i.width)//2,(s-i.height)//2)); m.resize((320,320),Image.LANCZOS).save(f'/home/claude/ch1/co/img/{n}.webp',quality=90)
