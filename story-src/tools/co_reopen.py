# TV를 새로 켰을 때 저절로 시작하지 않는지: ①아이들이 하는 중에 TV만 새로 엶 ②아이들이 모두 나간 뒤 TV를 새로 엶 → 다시 모여 시작
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); exec(src[src.index('def ready'):src.index('with sync_playwright')]); T='/home/claude/ch1/shots/reopen/'; os.makedirs(T,exist_ok=True)
def tvopen(tv):
    u=tv.url.replace('&quick=1','&free=1').replace('?quick=1&','?').replace('&quick',''); tv.evaluate("sessionStorage.clear()"); tv.goto(u); ready(tv); tv.wait_for_timeout(700)
    if tv.evaluate("!document.querySelector('#hOpen').hidden"): tv.mouse.click(400,300)
S="[__t.G.playing,document.querySelector('#host').hidden,document.querySelector('#hGo').innerText,__t.X.has('~on'),[0,1,2].map(s=>!!__t.X.get('slot'+s)?.cat).join()]"
with sync_playwright() as p:
    c=Class(p,'O'+str(int(time.time())%1000000),ch=1,pads=((800,1165),))
    for n,g in zip(c.names,c.G): print('열림',n,flush=True); ready(g)
    tv=c['tv']; P=c.G[1:]; [g.set_default_timeout(25000) for g in c.G]; print(tv.url[-60:]); tv.wait_for_timeout(2500)
    def pick(P):
        for g in P: g.wait_for_function('__t.my()>=0',timeout=20000)
        for g in P:
            if not g.evaluate("document.querySelector('#pickList').hidden"): g.click('#pickList button[data-n="%s"]'%['삼색이','턱시도','하양이'][g.evaluate('__t.my()')]); g.wait_for_timeout(150); g.click('#pickGo')
    pick(P); print('골랐음',flush=True); tv.wait_for_function("!document.querySelector(\"#hGo\").disabled",timeout=20000); tv.evaluate("document.querySelector(\"#hGo\").click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in c.G]; print('시작',flush=True); [g.evaluate('__t.G.blind=true') for g in c.G]; tv.wait_for_timeout(1500)
    tvopen(tv); print('새로 엶',flush=True); tv.wait_for_timeout(9000); print('① 하는 중에 TV만 새로 엶',tv.evaluate(S)); tv.screenshot(path=T+'a.png'); tv.evaluate("document.querySelector('#hGo').click()"); tv.wait_for_function('__t.G.playing',timeout=60000); print('   누르면 이어짐',tv.evaluate('__t.G.playing'),[g.evaluate('__t.G.playing') for g in P])
    urls=[g.url for g in P]; [g.goto('about:blank') for g in P]; tv.wait_for_timeout(1500); tvopen(tv); tv.wait_for_timeout(12000); print('② 모두 나간 뒤 TV를 새로 엶',tv.evaluate(S)); tv.screenshot(path=T+'b.png')
    for g,u in zip(P,urls): g.goto(u); ready(g)
    P[0].wait_for_timeout(4000); print('   패드도 고르는 곳',[g.evaluate("[__t.G.playing,!document.querySelector('#pick').hidden]") for g in P]); P[0].screenshot(path=T+'c.png'); pick(P); tv.wait_for_timeout(1500); print('   ',tv.evaluate(S)); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in c.G]; print('   다시 시작됨 · 오류',c.err[:3])
