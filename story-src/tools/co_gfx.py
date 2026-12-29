# 그래픽 고르기: TV 첫 화면에서, 놀이 중 선생님 화면에서. TV와 패드에 바로 전해지는지, 단계마다 어떻게 보이는지. shots/gfx/
import sys, re; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/gfx/'; os.makedirs(D,exist_ok=True)
Q="(async()=>{const S=await import('./js/stage.js');return [S.quality(),S.G.R.shadowMap.autoUpdate,S.G.W.grass.map(m=>m.count+'/'+m.userData.all).slice(0,3).join(' ')]})()"
with sync_playwright() as p:
    c=Class(p,'Q'+str(int(time.time())%1000000),tv=(1366,768),pads=((800,1165),),quick=True,ch=1); tv,a=c.G; [ready(g) for g in c.G]; a.wait_for_timeout(2500); print('처음 TV',tv.evaluate(Q)); print('처음 패드',a.evaluate(Q)); tv.screenshot(path=D+'tv0.png')
    tv.locator('#hGfx .gfx>div').nth(1).locator('button',has_text='낮음').click(); tv.locator('#hGfx .gfx>div').nth(0).locator('button',has_text=re.compile('^높음$')).click(); tv.wait_for_timeout(1500); print('TV 높음 · 패드 낮음',tv.evaluate(Q),a.evaluate(Q)); tv.screenshot(path=D+'tv1.png')
    press(a,'#pickList button','삼색이'); a.wait_for_timeout(300); a.evaluate("document.querySelector('#pickGo').click()"); tv.wait_for_function("!document.querySelector('#hGo').disabled",timeout=30000); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function("__t.G.playing",timeout=60000)
    s=tv.context.new_page(); s.on('pageerror',lambda e:print('!! 선생님',str(e)[:300])); s.set_viewport_size({'width':420,'height':900}); s.goto(tv.url.split('/co/')[0]+'/co/teacher.html?'+tv.url.split('?')[1].split('&quick')[0]); s.wait_for_timeout(4500); s.fill('input[type=password]','2468'); s.click('button.go'); s.wait_for_timeout(2000); s.locator('.gfx').scroll_into_view_if_needed(); s.screenshot(path=D+'sir.png')
    for n in ('아주 높음','높음','중간','낮음'):
        [s.locator('.gfx>div').nth(k).locator('button',has_text=re.compile('^'+n+'$')).click() for k in (0,1)]; a.wait_for_timeout(2500); print(n,'패드',a.evaluate(Q),'TV',tv.evaluate(Q)); a.screenshot(path=D+f'pad-{n}.png'); tv.screenshot(path=D+f'tv-{n}.png')
    print('오류',c.err[:4]); c.close()
