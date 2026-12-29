# 곰 찍기: 앞, 옆, 뒤, 위 / 표정 / 걷기, 자기 → shots/bear.jpg. place=altar 처럼 곳의 빛을 고를 수 있음. big 이면 얼굴을 크게
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
Z=640; pl=next((a.split('=')[1] for a in sys.argv if a.startswith('place=')),''); out=next((a.split('=')[1] for a in sys.argv if a.startswith('out=')),'bear')
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/bear.html'+(f'?place={pl}' if pl else ''),Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    def v(js='',**o):
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB'))
    calm="bear.blink=9;bear.talk=0;bear.until=0;bear.mood='base';bear.gl=9;bear.tx=0;bear.sleep=0;bear.clip=null;bear.upTo=0;bear.neck=0;"
    if 'big' in sys.argv:
        f=dict(h=.70,w=.72); v(calm+"run(.8)",face=0,**f); v(calm,face=-.75,**f); v(calm,face=-1.5708,**f)
        for m,a in (('joy',.2),('sad',0),('wow',.4),('glare',0),('smug',-.3)): v(calm+f"bear.mood='{m}';bear.until=1e9;run(.8);bear.blink=9",face=a,**f)
        v(calm+"bear.mood='base';bear.sleep=1;run(2)",face=.2,**f); v(calm+"run(1);bear.talk=1;run(.1)",face=.3,**f); v(calm+"run(1);bear.blink=-.05",face=.0,**f,dt=.001)
    else:
        v(calm+"run(.6)",face=0); v(calm,face=-1.5708); v(calm,face=3.1416); v(calm,face=.55,pit=42); v(calm,face=-.7,pit=16); v(calm+"bear.clip=['Wave_Loop'];run(1.2)",face=.3,pit=12); v(calm+"bear.upTo=1;run(1.2)",face=.3,pit=12); v(calm+"bear.clip=['Sit_Loop'];bear.sleep=1;run(2.2)",face=.5,pit=18); v(calm+"bear.clip=['Dance_Loop'];run(1.3)",face=.2,pit=12); v(calm+"bear.clip=['Push_Loop'];run(1.3)",face=1.0,pit=14); v(calm+"bear.neck=.22;run(1.3)",face=.2,pit=10,h=.6,w=2.3); v(calm+"bear.puff=.5;run(1.3)",face=.2,pit=10)
        g.evaluate("()=>{bear.puff=0;bear.neck=0;bear.clip=null;run(1.5);const o=bear.tick.bind(bear);bear.tick=(dt,t)=>{bear.px=bear.x-1.3*dt;bear.py=bear.y;o(dt,t)};run(.55);bear.blink=9;}"); v('',face=1.3,pit=10,dt=.02); g.evaluate("()=>run(.12)"); v('',face=1.3,pit=10,dt=.02); g.evaluate("()=>run(.12)"); v('',face=.3,pit=14,dt=.02); g.evaluate("()=>run(.12)"); v('',face=3.4,pit=14,dt=.02)
    b.close()
n=4; W=Image.new('RGB',(n*Z,((len(R)+n-1)//n)*Z)); [W.paste(i,(k%n*Z,k//n*Z)) for k,i in enumerate(R)]; W=W.resize((int(W.width*.72),int(W.height*.72)),1); W.save(f'/home/claude/ch1/shots/{out}.jpg',quality=90); print(W.size)
