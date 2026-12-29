# (화면 크기는 TV=1920x1080 처럼) 장면을 TV 로 틀어 놓고 시간마다 찍음(글자째). scene.py 챕터 장면 초,초,초 [더 부를 식] → shots/scene_챕터_장면.jpg
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
CH=int(sys.argv[1]); step=sys.argv[2]; T=[float(v) for v in sys.argv[3].split(',')]; more=sys.argv[4] if len(sys.argv)>4 and sys.argv[4]!='pad' else ''; I=[]
with sync_playwright() as p:
    c=Class(p,'C'+str(int(time.time())%1000000),tv=tuple(map(int,os.environ.get('TV','1200x720').split('x'))),pads=((800,1165),),step=step,ch=CH)
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2500)
    [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t0=time.time(); [q.evaluate('__t.talkState.quick=false') for q in c.G]; t.evaluate("__t.G.blind=true"); g.evaluate("__t.G.blind=true")
    for q in c.G: q.on('pageerror',lambda e:print('!!',str(e)[:300]))
    for s in T:
        while time.time()-t0<s: t.wait_for_timeout(30)
        if more: t.evaluate("async(m)=>{ const S=await import('./js/stage.js'); await (new Function('S','G','A','return (async()=>{'+m+'})()'))(S,__t.G,(await import('./js/tale.js')).A); }",more)
        t.evaluate("__t.G.blind=false; for(let i=0;i<2;i++) __t.frame(1/60)"); t.screenshot(path='/tmp/sc.png'); I.append(Image.open('/tmp/sc.png').convert('RGB')); I[-1].save(f'/tmp/scene_{CH}_{step}_{len(I)-1}.png'); ('pad' in sys.argv) and g.evaluate("__t.G.blind=false; __t.frame(1/60)"); ('pad' in sys.argv) and g.screenshot(path=f'/tmp/pad_{CH}_{step}_{len(I)-1}.png'); t.evaluate("__t.G.blind=true"); print(s,round(time.time()-t0,1),flush=True); print('  옛 모양:',' '.join(t.evaluate("()=>{const G=__t.G, s=new Set(); G.scene.traverse((o)=>{ if(o.name&&G.W.G[o.name]&&o.geometry===G.W.G[o.name]) s.add(o.name); if(o.isInstancedMesh){ for(const n in G.W.G) if(o.geometry===G.W.G[n]) s.add(n+'(심음)'); } }); return [...s]}")),flush=True)
    c.close()
n=min(3,len(I)); w,h=I[0].size; k=.62; W=Image.new('RGB',(int(w*k)*n,int(h*k)*((len(I)+n-1)//n)))
for i,m in enumerate(I): W.paste(m.resize((int(w*k),int(h*k)),1),(i%n*int(w*k),i//n*int(h*k)))
W.save(f'/home/claude/ch1/shots/scene_{CH}_{step}.jpg',quality=88); print(W.size)
