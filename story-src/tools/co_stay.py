# 패드에서 실수로 나가지 않는지: 누르면 전체 화면, 뒤로 가기를 눌러도 그대로, 챕터가 바뀌는 새로 열기는 그대로 됨
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
with sync_playwright() as p:
    c=Class(p,'K'+str(int(time.time())%1000000),ch=1,pads=()); tv=c['tv']; ready(tv); ctx=tv.context.browser.new_context(viewport={'width':800,'height':1165},has_touch=True,is_mobile=True); g=ctx.new_page(); er=[]; D=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.on('dialog',lambda d:(D.append(d.type),d.dismiss())); g.goto('about:blank'); g.goto(tv.url.replace('&quick=1','&free=1').replace('&tv=1','').split('&ch=')[0]); ready(g)
    g.wait_for_selector('#who .new:not([disabled])',timeout=60000); g.tap('#who .new'); g.fill('#who input','시험이'); g.tap('#who .go')
    for _ in range(2): g.wait_for_selector('.pkeys'); g.wait_for_timeout(300); [g.tap('.pkeys button:has-text("1")') for _ in range(4)]; g.wait_for_timeout(500)
    g.wait_for_function('__t.my()>=0',timeout=20000); g.tap('#pickList button[data-n="삼색이"]'); g.tap('#pickGo'); g.wait_for_timeout(800); print('전체 화면',g.evaluate('!!document.fullscreenElement'),'쌓인 자리',g.evaluate('history.length')); tv.evaluate("document.querySelector('#hGo').click()"); g.wait_for_function('__t.G.playing',timeout=60000); g.evaluate('__t.G.blind=true')
    for i in range(6): g.evaluate('history.back()'); g.wait_for_timeout(400)
    print('뒤로 여섯 번 뒤',g.evaluate('[!!__t.G.playing,location.pathname]')); g.touchscreen.tap(400,600); g.wait_for_timeout(500); print('다시 누르면 전체 화면',g.evaluate('!!document.fullscreenElement')); tv.evaluate("(async()=>{const m=await import('./js/net.js');m.X.fresh([...m.X.dump().filter(([k])=>/^slot/.test(k)),['at',0],['ch',2]])})()"); g.wait_for_timeout(6000); ready(g); print('챕터가 바뀜',g.evaluate('__t.ch'),'물어본 창',D,er)
