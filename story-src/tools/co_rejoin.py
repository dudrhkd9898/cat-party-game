# 나갔다가 다른 브라우저(저장이 빈 곳)로 다시 들어오기: 별명과 코인이 바로 보이는지, 저장을 가져오기 전에는 '처음 왔어요'를 못 누르는지. 그리고 별명 합치기
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); exec(src[src.index('def ready'):src.index('with sync_playwright')]); T='/home/claude/ch1/shots/rejoin/'; os.makedirs(T,exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'J'+str(int(time.time())%1000000),ch=1,pads=((800,1165),))
    for g in c.G: ready(g)
    tv=c['tv']; g=c.G[1]; g.wait_for_function('__t.my()>=0',timeout=20000); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); tv.wait_for_timeout(1000)
    # 저장을 크게: 글씨가 든 기록 700개와 코인 60
    g.evaluate("()=>{const k=sessionStorage.getItem('nb-kid');for(let i=0;i<700;i++)__v0.add('note',{k,ch:1,st:'mill',kind:'쓰기',ok:true,read:'흙',target:'흙',s:'x'.repeat(900)});for(let i=0;i<60;i++)__v0.add('coin',{k,u:'z'+i,v:1});}"); tv.wait_for_timeout(9000); nick=g.evaluate("__v0.V.kids[sessionStorage.getItem('nb-kid')].nick"); print('TV 에 건너온 코인',tv.evaluate("Object.values(__v0.V.coins).map(o=>Object.keys(o).length)"),nick)
    u=g.url.replace('&quick=1',''); g.close(); tv.wait_for_timeout(500); B=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']) if False else tv.context.browser; ctx=B.new_context(viewport={'width':800,'height':1165}); n=ctx.new_page(); er=[]; n.on('pageerror',lambda e:er.append(str(e)[:200])); n.goto(u); ready(n); t0=time.time(); seen=[]
    n.wait_for_selector('#who .new',timeout=60000)
    while time.time()-t0<40:
        s=n.evaluate("[document.querySelector('#who .new')?.disabled,document.querySelector('#who .sub')?.innerText,[...document.querySelectorAll('.names button')].map(b=>b.innerText).join()]")
        if not seen or seen[-1][1]!=s: seen.append((round(time.time()-t0,1),s)); print('  ',seen[-1],flush=True)
        if s[0]==False: break
        n.wait_for_timeout(200)
    n.screenshot(path=T+'who.png'); print('코인',n.evaluate("Object.values(__v0.V.coins).map(o=>Object.values(o).reduce((a,[v])=>a+v,0))")); n.click('#who .new'); n.wait_for_timeout(400); n.screenshot(path=T+'sure.png'); n.click('.sure button:not(.go)'); n.fill('#who input','새별명'); n.click('#who .go'); 
    for _ in range(2):
        n.wait_for_selector('.pkeys'); n.wait_for_timeout(300); [n.click('.pkeys button:has-text("1")') for _ in range(4)]; n.wait_for_timeout(500)
    n.wait_for_timeout(1500); print('새로 만든 아이',n.evaluate("Object.values(__v0.V.kids).map(k=>k.nick)")); n.evaluate("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('coin',{k,u:'new1',v:3});}")
    s=tv.context.new_page(); s.goto(tv.url.split('/co/')[0]+'/co/teacher.html?'+tv.url.split('?')[1].split('&quick')[0]); s.wait_for_timeout(4500); s.fill('input[type=password]','2468'); s.click('button.go'); s.wait_for_timeout(1500); s.set_viewport_size({'width':800,'height':1200}); s.screenshot(path=T+'sir.png'); s.click('.kid:has-text("새별명")'); s.wait_for_timeout(600); s.locator(f'button:has-text("{nick}")').scroll_into_view_if_needed(); s.screenshot(path=T+'join.png'); s.click(f'button:has-text("{nick} (")'); s.click('button:has-text("한 번 더 누르면 합쳐요")'); s.wait_for_timeout(2500)
    print('합친 뒤',n.evaluate("(()=>{const V=__v0.V;return [Object.values(V.coins).map(o=>Object.values(o).reduce((a,[v])=>a+v,0)),Object.keys(V.alias).length,[...V.gone].length,JSON.stringify([0,1,2].map(s=>__t.X.get('slot'+s)?.kid)),sessionStorage.getItem('nb-kid')]})()"),er,c.err[:3])
