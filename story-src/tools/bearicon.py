# 문제에 쓰는 곰 그림(w-bear.webp 손 흔드는 곰, w-neck.webp 목이 길어진 곰)을 새 모양으로 찍음
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
def fit(i,n,pad=5): i=i.crop(i.getbbox()); k=(n-2*pad)/max(i.size); i=i.resize((round(i.width*k),round(i.height*k)),1); o=Image.new('RGBA',(n,n)); o.alpha_composite(i,((n-i.width)//2,n-pad-i.height)); return o
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/bear.html',300,300); g.wait_for_function('window.__ready',timeout=170000); G_=lambda js:Image.open(io.BytesIO(base64.b64decode(g.evaluate(js).split(',')[1]))).convert('RGBA')
    a=G_("()=>{D2.swing(1,-.15,2.35); D2.swing(0,0,.10); return ruler(.30,-190,190,90,432,3,.06)}"); h=a.crop((0,0,a.width,int((418-90)*3))); 
    n=G_("()=>{D2.swing(1,0,.12); D2.swing(0,0,.12); D2.head.position.y+=.46; D2.neck.visible=true; D2.neck.scale.y=.50; return ruler(.30,-230,230,-140,565,2,.05)}"); b.close()
q=h.crop(h.getbbox()); k=292/max(q.size); q=q.resize((round(q.width*k),round(q.height*k)),1); o=Image.new('RGBA',(300,300)); o.alpha_composite(q,((300-q.width)//2,300-q.height)); o.save('/home/claude/ch1/co/img/w-bear.webp',quality=92); w=fit(n,200); w.save('/home/claude/ch1/co/img/w-neck.webp',quality=92)
W=Image.new('RGB',(520,310),'#f6ecd8'); W.paste(o,(5,5),o); W.paste(w,(312,60),w); W.save('/tmp/ic.png')
