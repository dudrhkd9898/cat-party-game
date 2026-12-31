# 새로 열리는 것이 느릴 때(인터넷이 느린 교실) 고른 곳으로 바로 들어가는지. 혼자 하기: 캠핑장, 다른 이야기, 같은 이야기 처음부터 / TV: 캠핑장으로. ROOT=co_old 로 옛 판과 견줌
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
import re
HELD=[0]
LAG=float(os.environ.get('LAG','1.5')); ROOT_=os.environ.get('ROOT','co'); out=[]
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t]); (None if v else print('   단추 없음:',s,t)); return v
def slow(g):      # 화면을 새로 열 때만 늦게 대답함
    def f(route):
        if route.request.is_navigation_request(): HELD[0]+=1; time.sleep(LAG)
        route.continue_()
    g.route(re.compile(r'index\.html'),f)
def there(g,ch,sec=40):
    try: g.wait_for_function("window.__t && __t.ch===%d && __t.G.playing && document.querySelector('#load').hidden"%ch,timeout=sec*1000); return True
    except Exception: return False
with sync_playwright() as p:
    c=Class(p,'W'+str(int(time.time()*10)%10000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','모래'); g.wait_for_timeout(2500); slow(g)
    press(g,'#home button','노을 캠핑장'); g.wait_for_timeout(3500); out.append(('혼자: 캠핑장',there(g,16))); g.evaluate("sessionStorage.setItem('nb-back','0'); window.__go=1"); g.reload(); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500)
    press(g,'#home button','이야기 고르기'); g.wait_for_timeout(500); g.evaluate("document.querySelectorAll('#atlas .mp')[3].click()"); g.wait_for_timeout(400); press(g,'#atlas .keys button','처음부터'); g.wait_for_timeout(3500); out.append(('혼자: 다른 이야기',there(g,3))); g.evaluate("sessionStorage.setItem('nb-back','0'); window.__go=1"); g.reload(); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500)
    press(g,'#home button','이야기 고르기'); g.wait_for_timeout(500); g.evaluate("document.querySelectorAll('#atlas .mp')[3].click()"); g.wait_for_timeout(400); press(g,'#atlas .keys button','처음부터'); g.wait_for_timeout(3500); out.append(('혼자: 같은 이야기 처음부터',there(g,3))); print(c.err[:3]); c.close()
    c=Class(p,'W'+str(int(time.time()*10)%10000000),tv=(960,540),pads=((800,1165),),quick=True,ch=2); tv,a=c.G
    for k in (0,1):
        for q in c.G: q.wait_for_function("window.__t && __t.ch===2 && document.querySelector('#load').hidden",timeout=170000)
        tv.wait_for_timeout(2000)
    a.wait_for_function('__t.my()>=0',timeout=20000); press(a,'#pickList button','삼색이'); a.wait_for_timeout(300); a.evaluate("document.querySelector('#pickGo').click()"); tv.wait_for_function("!document.querySelector('#hCamp').disabled",timeout=30000); tv.wait_for_timeout(800); slow(tv); slow(a); tv.evaluate("document.querySelector('#hCamp').click()"); tv.wait_for_timeout(4000)
    out.append(('TV: 캠핑장으로(TV)',there(tv,16))); out.append(('TV: 캠핑장으로(패드)',there(a,16))); print(c.err[:3]); c.close()
print('늦게 연 횟수',HELD[0],'· 늦춘 시간',LAG)
for t,v in out: print(ROOT_,'됨  ' if v else '안 됨!!',t)
