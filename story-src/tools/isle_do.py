# 섬의 자리마다 단추가 뜨는지, 맷돌과 옷장 화면 → shots/isle/do_*.png
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
sys.argv=sys.argv[:1]+['800','1165']; src=open('/home/claude/ch1/tools/co_solo.py').read(); exec(src[src.index('W,H='):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/isle/do_'
with sync_playwright() as p:
    c=Class(p,'D'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(800); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1200); ready(g); g.wait_for_timeout(800); press(g,'#home button','삼색이'); g.wait_for_timeout(1500); press(g,'#home button','캠핑장'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(2500)
    for n,x,y in (('못 오른쪽',-3.35,.0),('부두',-4.0,.67),('못 앞',-5.,-.75),('못 왼쪽',-6.55,1.05),('꽃밭',6.3,-1.5),('맷돌 앞',-3.1,-3.35),('맷돌 뒤',-3.0,-.8),('부탁',1.6,.55),('상점',5.3,.8),('텐트',-2.85,1.7),('불',.0,-1.35),('통나무',-1.2,.25),('이야기',5.2,-1.95),('바닷가',3.0,-3.0),('가운데',2.5,-.6)):
        g.evaluate("([x,y])=>{const m=__t.G.me;m.x=x;m.y=y;m.px=x;m.py=y;}",[x,y]); g.wait_for_timeout(650); print(n,tx(g,'#act'),g.evaluate("(()=>{const m=__t.G.me;return [m.x.toFixed(2),m.y.toFixed(2),(m.h||0).toFixed(2),document.querySelector('#act').hidden]})()"))
        if n=='부두': c.snap(g,D+'pier.png')
        if n=='바닷가': c.snap(g,D+'sand.png')
    g.evaluate("()=>{const m=__t.G.me;m.x=-3.1;m.y=-3.35;}"); g.wait_for_timeout(500); g.evaluate("()=>{__play.go(2)}"); g.wait_for_timeout(2500); c.snap(g,D+'mill.png'); print('맷돌',tx(g,'#write button')[:8]); print('오류',c.err[:5]); c.close()
