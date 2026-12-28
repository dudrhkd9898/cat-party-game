# 이야기 고르기 시험: TV 첫 화면에서 2챕터로 → 패드들이 저절로 따라오는지 → 다시 1챕터로(하던 곳) → 1챕터 끝 카드의 '다음 이야기 하기'
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/book'; os.makedirs(D,exist_ok=True)
def ch(g,n,t=60000): g.wait_for_function(f"window.__t && __t.ch==={n} && document.querySelector('#load').hidden",timeout=t)
with sync_playwright() as p:
    c=Class(p,'K'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(1165,800),(800,1165))); tv=c['tv']
    for g in c.G: ch(g,1); g.evaluate("__t.G.blind=true")
    P=[g for g in c.G if g is not tv]; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    tv.wait_for_timeout(1200); c.snap(tv,D+'/a.png'); print('QR',tv.evaluate("document.querySelector('#hUrl').textContent")); tv.click('#hBook button'); tv.wait_for_timeout(300); tv.click('.mp >> nth=1'); tv.wait_for_timeout(200); tv.click('#atlas .one .go')
    for g in c.G: ch(g,2)
    tv.wait_for_timeout(2500); print('2챕터로',[g.evaluate("[__t.ch,__t.my(),__t.live().length,__t.X.get('at')]") for g in c.G]); c.snap(tv,D+'/b.png'); c.snap(P[0],D+'/c.png'); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    tv.evaluate("__t.X.set('at',4)"); tv.wait_for_timeout(1500); print('하는 중',[g.evaluate("[__t.G.scene_,__t.ch]") for g in c.G]); tv.evaluate("__t.toChapter(1)"); tv.wait_for_timeout(500)
    for g in c.G: ch(g,1)
    tv.wait_for_timeout(1500); print('1챕터로',[g.evaluate("[__t.ch,__t.X.get('at'),__t.X.get('was2')]") for g in c.G]); print(c.err[:3]); c.close()
