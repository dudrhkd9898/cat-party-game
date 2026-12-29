# 문제에 쓰는 불독 그림(w-dog.webp)을 새 모양으로 찍음
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/dog.html',300,300); g.wait_for_function('window.__ready',timeout=170000); i=Image.open(io.BytesIO(base64.b64decode(g.evaluate("()=>{D2.tail.rotation.y=.3; return ruler(-.62,-260,260,120,560,3,.16)}").split(',')[1]))).convert('RGBA'); b.close()
i=i.crop(i.getbbox()); n=int(sys.argv[1]) if len(sys.argv)>1 else 200; k=(n-10)/max(i.size); i=i.resize((round(i.width*k),round(i.height*k)),1); o=Image.new('RGBA',(n,n)); o.alpha_composite(i,((n-i.width)//2,n-5-i.height)); o.save('/home/claude/ch1/co/img/w-dog.webp',quality=92); o.save('/tmp/w-dog.png'); print(o.size)
