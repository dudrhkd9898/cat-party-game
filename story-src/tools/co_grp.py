# TV 와 패드 둘이 한 챕터를 끝까지(봇): python3 co_grp.py 챕터 [초]
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
n=int(sys.argv[1]); LIM=float(sys.argv[2]) if len(sys.argv)>2 else 400; D='/home/claude/ch1/shots/grp/'; os.makedirs(D,exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'G'+str(int(time.time())%1000000),tv=(640,360),pads=((420,612),(612,420)),quick=True,ch=n); tv,a,b=c.G; [g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000) for g in c.G]; a.wait_for_timeout(2500)
    for g,k in ((a,'삼색이'),(b,'턱시도')): g.evaluate("(k)=>[...document.querySelectorAll('#pickList button')].find(e=>e.innerText.includes(k)).click()",k); g.wait_for_timeout(300); g.evaluate("document.querySelector('#pickGo').click()")
    tv.wait_for_function("!document.querySelector('#hGo').disabled",timeout=30000); tv.wait_for_timeout(1500); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function("__t.G.playing",timeout=60000) for g in c.G]
    if os.environ.get('FIX'): tv.evaluate("__v0.add('set',{s:'lvfix',v:1})"); tv.wait_for_timeout(800)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); }")
    tv.evaluate("()=>{window.__ez=[];__t.X.watch((k,v)=>{if(/\\/ez\\./.test(k)) __ez.push(__t.SCENES[__t.S.step][0]+' '+k+'='+__t.X.get(k));});}")
    t0=time.time(); prev=None; st=t0; r='시간 넘음'; ez={}
    while time.time()-t0<LIM:
        tv.wait_for_timeout(1500); s=tv.evaluate("[__t.SCENES[__t.S.step][0],__t.X.n,__t.S.step]"); [ez.__setitem__(k,v) for k,v in tv.evaluate("__t.X.dump().filter(([k])=>k.includes('/ez.'))")]
        if s[0] in ('end','free'): r='끝 장면 '+json.dumps(tv.evaluate("[__t.X.keys('').length,__t.X.keys('').filter(k=>k.includes('ez')).slice(0,20),__t.X.dump().length,__t.lead()]"),ensure_ascii=False); break
        if json.dumps(s)!=prev: prev=json.dumps(s); st=time.time()
        if time.time()-st>60: r='멈춤 '+json.dumps(s,ensure_ascii=False); [g.evaluate('bot.on=false') for g in c.G]; [c.snap(g,f'{D}{i}.png') for i,g in enumerate(c.G)]; break
        if any(e[1].startswith('ERR') for e in c.err): r='오류'; break
    ez=tv.evaluate('__ez'); print(n,r,round(time.time()-t0),'초','쉬운 판:',ez,c.err[:3],flush=True); c.close()
