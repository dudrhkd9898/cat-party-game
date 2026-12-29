# 내려다보는 각마다 얼굴 → shots/king_pit.jpg
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=560; R=[]
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/king.html',Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000)
    calm="king.blink=9;king.talk=0;king.mood=null;king.md=0;king.flap=0;king.wing=0;king.gl=9;king.tx=king.ty=0;king.low=0;king.fly=0;king.fat=0;"
    for fa in (0,-.6):
        for pit in (4,14,24,36,54):
            g.evaluate("(s)=>{(0,eval)(s)}",calm+"run(.4)"); R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",dict(face=fa,pit=pit,h=.80,w=.95)).split(',')[1]))).convert('RGB'))
    for m in ('sad','glare','joy','wow',None):
        g.evaluate("(s)=>{(0,eval)(s)}",calm+(f"king.feel('{m}',3);king.flap=0;run(.8);king.blink=9;" if m else "king.low=.22;run(.8);king.blink=-.05;")); R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",dict(face=-.4,pit=22,h=.80,w=.95)).split(',')[1]))).convert('RGB'))
    b.close()
W=Image.new('RGB',(5*420,3*420)); [W.paste(i.resize((420,420),1),(k%5*420,k//5*420)) for k,i in enumerate(R)]; W.save('/home/claude/ch1/shots/king_pit.jpg',quality=90); print(W.size)
