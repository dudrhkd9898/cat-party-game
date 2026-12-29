# 대왕 갈매기 찍기: 앞, 옆, 뒤, 위에서, 날개 편 앞 / 표정과 걷기 → shots/king.jpg. place=face(12챕터 노을) 처럼 곳의 빛을 고를 수 있음
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=760; pl=next((a.split('=')[1] for a in sys.argv if a.startswith('place=')),''); out=next((a.split('=')[1] for a in sys.argv if a.startswith('out=')),'king')
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/king.html'+(f'?place={pl}' if pl else ''),Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    def v(js='',**o):
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB'))
    calm="king.blink=9;king.talk=0;king.mood=null;king.md=0;king.flap=0;king.wing=0;king.gl=9;king.tx=king.ty=0;king.low=0;king.fly=0;king.fat=0;"
    v(calm+"run(.6)",face=0); v(calm,face=-1.5708); v(calm,face=3.1416); v(calm+"run(.2)",face=.55,pit=42,h=.5); v(calm+"king.flap=2;king.beat=0;run(.3);king.beat=-.3",face=0,w=1.9); v(calm+"run(.3)",face=-.7,pit=16)
    v(calm+"king.feel('joy',3);king.flap=0;run(.6);",face=.35); v(calm+"king.feel('wow',3);king.flap=0;run(.6);king.blink=9;",face=-.3); v(calm+"king.feel('sad',3);king.low=.12;run(.8);king.blink=9;",face=.35); v(calm+"king.feel('glare',3);run(.7);king.blink=9;",face=-.3); v(calm+"run(.8);king.talk=1;run(.34);king.blink=-.05;",face=.3,dt=.001)
    g.evaluate("()=>{king.talk=0;const o=king.tick.bind(king);king.tick=(dt,t)=>{king.px=king.x-.9*dt;king.py=king.y;o(dt,t)};run(.62);king.blink=9;}"); v('',face=.9,dt=.02)
    if 'big' in sys.argv:      # 얼굴과 목을 크게
        R.clear(); f=dict(h=.90,w=.62)
        v("king.tick=king.constructor.prototype.tick.bind(king);king.px=king.x;king.py=king.y;king.step=0;"+calm+"run(.8)",face=0,**f); v(calm,face=-.75,**f); v(calm,face=-1.5708,**f); v(calm+"king.feel('joy',3);king.flap=0;run(.7);",face=0,**f); v(calm+"king.feel('wow',3);king.flap=0;run(.7);king.blink=9;",face=-.3,**f); v(calm+"king.feel('sad',3);king.low=.10;run(.8);king.blink=9;",face=.2,**f)
        v(calm+"king.feel('glare',3);run(.8);king.blink=9;",face=0,**f); v(calm+"run(.8);king.talk=1;run(.34);king.blink=9;",face=.5,dt=.001,**f); v(calm+"king.talk=0;run(.6);king.blink=-.05;",face=0,dt=.001,**f); v(calm+"run(.5)",face=0,h=.62,w=.6); v(calm,face=3.1416,h=.45,w=.8,pit=25); v(calm,face=.5,h=.12,w=.55,pit=22)
    b.close()
W=Image.new('RGB',(6*Z,2*Z)); [W.paste(i,(k%6*Z,k//6*Z)) for k,i in enumerate(R)]; W=W.resize((W.width//2,W.height//2),1); W.save(f'/home/claude/ch1/shots/{out}.jpg',quality=90); print(W.size)
