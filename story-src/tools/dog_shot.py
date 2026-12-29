# 불독 찍기: 앞, 옆, 뒤, 위 / 표정 / 걷기, 자기 → shots/dog.jpg. place=altar 처럼 곳의 빛을 고를 수 있음. big 이면 얼굴을 크게
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=640; pl=next((a.split('=')[1] for a in sys.argv if a.startswith('place=')),''); out=next((a.split('=')[1] for a in sys.argv if a.startswith('out=')),'dog')
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/dog.html'+(f'?place={pl}' if pl else ''),Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    def v(js='',**o):
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB'))
    calm="dog.blink=9;dog.talk=0;dog.mood=null;dog.md=0;dog.gl=9;dog.tx=dog.ty=0;dog.sleep=0;dog.shut=undefined;"
    if 'big' in sys.argv:
        f=dict(h=1.15,w=1.35); v(calm+"run(.8)",face=0,**f); v(calm,face=-.75,**f); v(calm,face=-1.5708,**f); v(calm+"dog.feel('joy',3);run(.6)",face=.2,**f); v(calm+"dog.feel('sad',3);run(.8);dog.blink=9",face=0,**f); v(calm+"dog.feel('wow',3);run(.7);dog.blink=9",face=.4,**f); v(calm+"dog.feel('glare',3);run(.7);dog.blink=9",face=0,**f); v(calm+"dog.feel('fluster',3);run(.7);dog.blink=9",face=-.3,**f)
    else:
        v(calm+"run(.6)",face=0); v(calm,face=-1.5708); v(calm,face=3.1416); v(calm,face=.55,pit=42); v(calm,face=-.7,pit=16); v(calm+"dog.feel('joy',3);run(.6)",face=.5,pit=14); v(calm+"dog.sleep=1;run(2.2)",face=.7,pit=24); v(calm+"dog.sleep=1;run(.2)",face=-1.1,pit=18)
        g.evaluate("()=>{dog.sleep=0;run(1.5);const o=dog.tick.bind(dog);dog.tick=(dt,t)=>{dog.px=dog.x-1.3*dt;dog.py=dog.y;o(dt,t)};run(.55);dog.blink=9;}"); v('',face=1.3,pit=10,dt=.02); g.evaluate("()=>run(.12)"); v('',face=1.3,pit=10,dt=.02); g.evaluate("()=>run(.12)"); v('',face=1.3,pit=10,dt=.02); g.evaluate("()=>run(.12)"); v('',face=.3,pit=14,dt=.02)
    b.close()
n=4; W=Image.new('RGB',(n*Z,((len(R)+n-1)//n)*Z)); [W.paste(i,(k%n*Z,k//n*Z)) for k,i in enumerate(R)]; W=W.resize((int(W.width*.72),int(W.height*.72)),1); W.save(f'/home/claude/ch1/shots/{out}.jpg',quality=90); print(W.size)
