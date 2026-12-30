# TV + 패드 둘로 캠핑장: 첫 화면 → 캠핑장으로 → 문 두드리기(허락) → 친구 텐트 → 이야기 떠나기 → 끝 장면에서 캠핑장으로. shots/camp3/
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
D='/home/claude/ch1/shots/camp3/'; os.makedirs(D,exist_ok=True); src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); t0=time.time(); say=lambda *a: print(round(time.time()-t0),*a,flush=True)
J="window.__t && document.querySelector('#load').hidden"
def ready(g):      # 그림은 찍을 때만(소프트웨어로 그리면 느려서 기다리다 끝남). 새로 열리는 중이면 다시 기다림
    for _ in range(6):
        try: g.wait_for_function(J,timeout=170000); g.evaluate("__t.G.blind=true"); return
        except Exception as e:
            if 'context' not in str(e): raise
            g.wait_for_timeout(700)
with sync_playwright() as p:
    c=Class(p,'K'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(1165,800)),quick=True); tv,a,b=c.G; [ready(g) for g in c.G]; say('열림')
    for g,n in ((a,'삼색이'),(b,'턱시도')):
        g.wait_for_function("document.querySelector('#pickList') && !document.querySelector('#pick').hidden",timeout=60000); g.wait_for_timeout(1500); press(g,'#pickList button',n); g.wait_for_timeout(300); g.evaluate("document.querySelector('#pickGo').click()")
    tv.wait_for_function("!document.querySelector('#hCamp').disabled",timeout=30000); tv.wait_for_timeout(1200); tv.screenshot(path=D+'0.png'); say('TV 단추',tx(tv,'#hKeys button')); tv.evaluate("document.querySelector('#hCamp').click()"); tv.wait_for_timeout(2500)
    for g in c.G: ready(g); g.wait_for_function("__t.G.playing && __t.ch===16",timeout=90000)
    for g in (a,b): g.wait_for_function("window.__play",timeout=60000)
    say('모두 캠핑장'); tv.wait_for_timeout(2500); c.snap(tv,D+'1.png')
    a.evaluate("()=>{const m=__t.G.me,s=m.slot;m.x=[0,-2.6][1-s]??-2.6;}"); sa=a.evaluate('__t.my()'); sb=b.evaluate('__t.my()'); say('자리',sa,sb)
    a.evaluate("async(s)=>{const T=await import('./js/tent.js'); const [x,y]=T.doorOf(s); const m=__t.G.me; m.x=x; m.y=y-.1; }",sb); a.wait_for_timeout(1200); say('단추',tx(a,'#act')); c.snap(a,D+'2.png'); a.evaluate("document.querySelector('#act').click()"); b.wait_for_function("!document.querySelector('#knock').hidden",timeout=15000); b.wait_for_timeout(500); c.snap(b,D+'3.png'); c.snap(a,D+'4.png'); say('물음',tx(b,'#knock div')); b.evaluate("()=>{__play.enter(__t.my())}"); b.wait_for_timeout(1600); press(b,'#knock button','들어와'); a.wait_for_function('__play.inn',timeout=9000); a.wait_for_timeout(1800); c.snap(a,D+'5.png'); c.snap(b,D+'6.png'); say('들어감',tx(a,'#innBar'))
    b.evaluate("()=>{const {V}=__v0;const k=sessionStorage.getItem('nb-kid');__v0.add('own',{k,w:'xd3'});__v0.add('tent',{k,w:'xd3',v:{x:2,y:2,r:0}});}"); a.wait_for_timeout(1500); say('친구 화면에도 곰 인형',a.evaluate("__play.inn.items.map(i=>i.g.n)")); c.snap(tv,D+'7.png'); a.evaluate("()=>{__play.leave()}"); a.wait_for_timeout(1500); 
    a.evaluate("()=>{const m=__t.G.me;m.x=5.1;m.y=-1.85;}"); a.wait_for_timeout(500); say('단추',tx(a,'#act')); a.evaluate("document.querySelector('#act').click()"); tv.wait_for_timeout(700); say('TV',tx(tv,'#campBar button')); c.snap(tv,D+'8.png'); press(tv,'#campBar button','이야기'); tv.wait_for_timeout(600); tv.screenshot(path=D+'9.png'); press(tv,'#atlas .mp','2. 곰이'); tv.wait_for_timeout(500); press(tv,'#atlas button','처음부터'); tv.wait_for_timeout(2500)
    for g in c.G: ready(g); g.wait_for_function("__t.ch===2",timeout=90000)
    tv.wait_for_timeout(3000); say('모이는 화면에서 기다림',[g.evaluate("!__t.G.playing") for g in c.G],tx(tv,'#hKeys button')); tv.screenshot(path=D+'b.png'); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function("__t.G.playing && __t.ch===2",timeout=90000)
    say('2챕터 시작'); tv.evaluate("__t.jump(__t.SCENES.findIndex(q=>q[0]==='end'))"); tv.wait_for_timeout(2500)
    for g in c.G: ready(g); g.wait_for_function("__t.G.playing",timeout=90000)
    tv.wait_for_function("!document.querySelector('#end').hidden",timeout=120000); tv.wait_for_timeout(900); tv.screenshot(path=D+'a.png'); say('끝 단추',tx(tv,'#end .keys button')); press(tv,'#end button','캠핑장으로'); tv.wait_for_timeout(2500)
    for g in c.G: ready(g); g.wait_for_function("__t.G.playing && __t.ch===16",timeout=90000)
    say('끝나고 캠핑장 됨',c.err[:4]); c.close()
