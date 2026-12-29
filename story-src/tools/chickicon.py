# 끼룩이 그림(w-gull.webp)을 새 모양으로 찍음
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/chick.html',300,300); g.wait_for_function('window.__ready',timeout=170000); i=Image.open(io.BytesIO(base64.b64decode(g.evaluate("()=>ruler(.42,-200,200,140,570,4,.10)").split(',')[1]))).convert('RGBA'); b.close()
i=i.crop(i.getbbox()); n=320; k=(n-14)/max(i.size); i=i.resize((round(i.width*k),round(i.height*k)),1); o=Image.new('RGBA',(n,n)); o.alpha_composite(i,((n-i.width)//2,n-7-i.height)); o.save('/home/claude/ch1/co/img/w-gull.webp',quality=92); o.save('/tmp/w-gull.png'); print(o.size)
