# 선생님 메뉴 시험: 멈추기, 치즈가 대신하기, 장면 고르기, 기록 모아 저장, 처음부터 다시 / 그리고 ?fps=1 과 'TV 없이 이 패드로 하기'
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
C1=os.environ.get('CH','1')=='1'; CATS=['삼색이','턱시도','하양이']; ok=lambda n,v: print('  ','됨' if v else '안 됨!!',n)
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
def bots(g,b={}): g.evaluate("async()=>{ if(!window.bot) await import('./bot.js'); }"); g.evaluate('b=>Object.assign(bot,b)',b)
def teacher(tv): tv.evaluate("document.querySelector('#gear').click()"); h=tv.locator('#menu .hold'); b=h.bounding_box(); tv.mouse.move(b['x']+20,b['y']+20); tv.mouse.down(); tv.wait_for_timeout(1700); tv.mouse.up(); tv.wait_for_selector('#menu .grid',timeout=5000)
btn=lambda tv,t: tv.evaluate("t=>{ const b=[...document.querySelectorAll('#menu button')].find(q=>q.textContent.trim()===t); if(!b) return false; b.click(); return true; }",t)
with sync_playwright() as p:
    c=Class(p,'M'+str(int(time.time())%1000000),step='mill' if C1 else 'chain'); 
    for g in c.G: ready(g)
    tv=c['tv']; P=c.G[1:]; tv.wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    tv.wait_for_timeout(900); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in c.G]
    P.sort(key=lambda g:g.evaluate('__t.my()')); [bots(g) for g in c.G]; tv.wait_for_timeout(1500)
    teacher(tv); ok('선생님 메뉴 열기',True); tv.screenshot(path='/home/claude/ch1/shots/menu.png'); btn(tv,'모두 잠깐 멈추기'); tv.wait_for_timeout(600); ok('모두 멈춤',all(g.evaluate("__t.G.hold===true && !document.querySelector('#paused').hidden") for g in c.G)); tv.evaluate("document.querySelector('#paused').click()"); tv.wait_for_timeout(600); ok('다시 시작',all(g.evaluate("!__t.G.hold && document.querySelector('#paused').hidden") for g in c.G))
    P[1].evaluate('bot.pause=true'); teacher(tv); n=tv.evaluate("[...document.querySelectorAll('#menu .folk button')].length"); tv.evaluate("document.querySelectorAll('#menu .folk button')[1].click()"); btn(tv,'닫기'); tv.wait_for_timeout(700); ok('치즈가 대신하기 (남은 아이 '+tv.evaluate("__t.live().join('')")+')',tv.evaluate("__t.live().join('')")=='02'); s0=tv.evaluate('__t.S.step'); t0=time.time()
    while time.time()-t0<150 and tv.evaluate('__t.S.step')<(12 if C1 else 9): tv.wait_for_timeout(500)
    ok('노랑 없이 이어짐: '+tv.evaluate('__t.G.scene_'),tv.evaluate('__t.S.step')>=(12 if C1 else 9)); teacher(tv); tv.evaluate("document.querySelectorAll('#menu .folk button')[1].click()"); btn(tv,'닫기'); tv.wait_for_timeout(700); ok('돌아옴',tv.evaluate("__t.live().join('')")=='012'); [g.evaluate('bot.on=false') for g in c.G]
    teacher(tv); 
    with tv.expect_download(timeout=20000) as d: btn(tv,'모두의 기록 저장')
    f=d.value.path(); t=open(f,encoding='utf-8-sig').read(); ok(f'기록 저장 {d.value.suggested_filename} {len(t)}자, 아이 {t.count("기록 ·")}명',t.count('기록 ·')==3); print('\n'.join('      '+q for q in t.split('\n')[:7]))
    btn(tv,'⑦ 받아쓰기' if C1 else '⑤ 받아쓰기'); tv.wait_for_timeout(1500); [ready(g) for g in c.G]; [g.wait_for_function('window.__t.G.playing',timeout=60000) for g in c.G]; tv.wait_for_timeout(1500); print('   단추',tv.evaluate("[...document.querySelectorAll('#menu button')].map(b=>b.textContent.trim()).join(' | ')")); ok('장면 고르기 → '+str([g.evaluate('__t.G.scene_') for g in c.G]),all(g.evaluate('__t.G.scene_')=='dict' for g in c.G))
    teacher(tv); btn(tv,'처음부터 다시'); tv.wait_for_timeout(200); btn(tv,'정말 처음부터 할까요?'); tv.wait_for_timeout(1500); [ready(g) for g in c.G]; [g.wait_for_function('window.__t.G.playing',timeout=60000) for g in c.G]; tv.wait_for_timeout(1500); ok('처음부터 → '+str([g.evaluate('__t.G.scene_') for g in c.G]),all(g.evaluate('__t.S.step')==0 for g in c.G)); print('   오류',[e for e in c.err if 'ERR' in e[1]]); c.close()
    if not C1: sys.exit()
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); x=b.new_context(viewport={'width':800,'height':1165}); g=x.new_page(); g.goto(f'http://127.0.0.1:5500/co/index.html?fps=1&{B}'); ready(g); g.wait_for_function('__t.my()>=0',timeout=20000); g.click('#pickList button[data-n="크림이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(700); ok('fps: 단추 '+g.inner_text('#pickGo'),g.inner_text('#pickGo')=='출발!'); g.evaluate("document.querySelector('#pickGo').click()"); g.wait_for_function('__t.G.playing',timeout=60000); g.evaluate('__t.G.blind=false'); g.wait_for_timeout(6000); ok('혼자 시작 '+g.evaluate('__t.G.scene_')+' / '+g.inner_text('.fps')[:90],g.evaluate('__t.G.scene_')=='intro'); x.close()
    x=b.new_context(viewport={'width':1165,'height':800}); g=x.new_page(); g.goto(f'http://127.0.0.1:5500/co/index.html?{B}'); ready(g); (g.is_visible('#hOpen') and g.click('#hOpen')); g.wait_for_timeout(500); g.evaluate("document.querySelector('#hPad').click()"); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(3200); ok('TV 없이 이 패드로: '+g.evaluate("__t.me.role")+' '+g.inner_text('#pickHead'),g.evaluate("__t.me.role")=='pad'); b.close()
