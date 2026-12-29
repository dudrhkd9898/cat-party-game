# 닭 찍기: 앞, 옆, 뒤, 위, 날개 편 앞 + 표정과 걷기 → shots/hen.jpg
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=840
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/hen.html',Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    def v(js='',**o): 
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB'))
    calm="hen.blink=9;hen.talk=0;hen.mood=null;hen.flap=0;hen.wing=0;hen.lk=0;hen.tip=0;"
    v(calm+"run(.2)",face=0); v(calm,face=-1.5708); v(calm,face=3.1416); v(calm,face=0,pit=80,h=.1); v(calm+"hen.flap=2;hen.beat=0;run(.25);hen.beat=-.44",face=0)
    v(calm+"hen.feel('joy',3);run(.3);",face=.5); v(calm+"hen.talk=1;run(.33);hen.blink=9;",face=-.6); v(calm+"hen.feel('sad',3);run(.4);hen.blink=9;",face=.3); v(calm+"hen.feel('glare',3);run(.4);hen.blink=9;" if 'glare' in sys.argv else "hen.mood=null;hen.md=0;hen.talk=0;hen.blink=-.05;",face=.2,dt=.001)
    g.evaluate("()=>{const o=hen.tick.bind(hen);hen.tick=(dt,t)=>{hen.px=hen.x-.9*dt;hen.py=hen.y;o(dt,t)};run(.5);hen.blink=9;}"); v('',face=1.2,dt=.03)
    b.close()
W=Image.new('RGB',(5*Z,2*Z)); [W.paste(i,(k%5*Z,k//5*Z)) for k,i in enumerate(R)]; r=Image.open('/home/claude/ch1/ref2/12.png').convert('RGB').crop((40,130,1493,580)); r=r.resize((5*Z,5*Z*r.height//r.width)); M=Image.new('RGB',(5*Z,2*Z+r.height)); M.paste(r,(0,0)); M.paste(W,(0,r.height)); M.save('/home/claude/ch1/shots/hen.jpg',quality=90); print(M.size)
