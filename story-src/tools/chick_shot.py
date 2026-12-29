# 끼룩이 찍기 → shots/chick.jpg. place=village 처럼 곳의 빛을 고를 수 있음
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=560; pl=next((a.split('=')[1] for a in sys.argv if a.startswith('place=')),''); out=next((a.split('=')[1] for a in sys.argv if a.startswith('out=')),'chick')
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/chick.html'+(f'?place={pl}' if pl else ''),Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    def v(js='',**o):
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB'))
    calm="chick.blink=9;chick.talk=0;chick.mood=null;chick.md=0;chick.flap=0;chick.gl=9;chick.tx=chick.tz=0;chick.fly=0;"
    v(calm+"run(.6)",face=0); v(calm,face=-1.5708); v(calm,face=3.1416); v(calm,face=.6,pit=40); v(calm+"chick.flap=2;run(.3);chick.beat=-.05",face=0,dt=.001); v(calm+"chick.flap=0;run(.5)",face=-.7,pit=16); v(calm+"chick.feel('joy',3);chick.flap=0;run(.5)",face=.4,pit=14); v(calm+"chick.feel('wow',3);chick.flap=0;run(.5);chick.blink=9",face=-.3,pit=10); v(calm+"chick.feel('sad',3);run(.7);chick.blink=9",face=.2); v(calm+"chick.feel('glare',3);run(.6);chick.blink=9",face=-.2)
    v(calm+"chick.fly=1;chick.h=.05;run(.4)",face=.9,pit=14); g.evaluate("()=>{chick.fly=0;run(.5);const o=chick.tick.bind(chick);chick.tick=(dt,t)=>{chick.px=chick.x-.9*dt;chick.py=chick.y;o(dt,t)};run(.42);chick.blink=9;}"); v('',face=1.1,pit=10,dt=.02)
    b.close()
n=4; W=Image.new('RGB',(n*Z,((len(R)+n-1)//n)*Z)); [W.paste(i,(k%n*Z,k//n*Z)) for k,i in enumerate(R)]; W=W.resize((int(W.width*.8),int(W.height*.8)),1); W.save(f'/home/claude/ch1/shots/{out}.jpg',quality=90); print(W.size)
