# 게임 끝내기: TV 메뉴에서, 선생님 화면에서 → 모든 기기가 '오늘은 여기까지'. 다시 열면 첫 화면
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); exec(src[src.index('def ready'):src.index('with sync_playwright')]); T='/home/claude/ch1/shots/end/'; os.makedirs(T,exist_ok=True); S="[!document.querySelector('#bye').hidden,document.querySelector('#bye').innerText.replace(/\\s+/g,' ').slice(0,90)]"
with sync_playwright() as p:
    c=Class(p,'E'+str(int(time.time())%1000000),ch=1,pads=((800,1165),))
    for g in c.G: ready(g)
    tv=c['tv']; P=c.G[1:]; tv.wait_for_timeout(1500); g=P[0]; g.wait_for_function('__t.my()>=0',timeout=20000); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); tv.wait_for_timeout(1200); tv.screenshot(path=T+'tv0.png'); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in c.G]; [g.evaluate('__t.G.blind=true') for g in c.G]; tv.wait_for_timeout(6500)
    g.evaluate("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('coin',{k,u:'t1',v:7});}"); how=sys.argv[1] if len(sys.argv)>1 else 'tv'
    if how=='tv':
        tv.evaluate("document.querySelector('#gear').click()"); h=tv.locator('#menu .hold').bounding_box(); tv.mouse.move(h['x']+20,h['y']+20); tv.mouse.down(); tv.wait_for_timeout(2600); tv.mouse.up(); tv.wait_for_timeout(300); tv.screenshot(path=T+'menu.png'); K="[...document.querySelectorAll('#menu button')].find(b=>/게임 끝내기|한 번 더/.test(b.innerText)).click()"; tv.evaluate(K); print('한 번 누름',tv.evaluate(S)); tv.evaluate(K)
    else:
        s=tv.context.new_page(); s.goto(tv.url.split('/co/')[0]+'/co/teacher.html?'+tv.url.split('?')[1].split('&quick')[0]); s.wait_for_timeout(4500); s.fill('input[type=password]','2468'); s.click('button.go'); s.wait_for_timeout(1500); s.set_viewport_size({'width':800,'height':1100}); s.screenshot(path=T+'sir.png'); s.click('button:has-text("게임 끝내기")'); s.click('button:has-text("한 번 더")')
    tv.wait_for_timeout(2500); print([q.evaluate(S) for q in c.G]); tv.screenshot(path=T+how+'_tv.png'); g.screenshot(path=T+how+'_pad.png'); g.evaluate("document.querySelector('#bye button').click()"); tv.evaluate("document.querySelector('#bye button').click()"); tv.wait_for_timeout(3000); [ready(q) for q in c.G]; tv.wait_for_timeout(7500); print('다시 열면',[q.evaluate("[!!__t.G.playing,document.querySelector('#bye').hidden,__t.X.has('~on')]") for q in c.G],c.err[:2])
