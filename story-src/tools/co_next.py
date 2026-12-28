# 1챕터 끝 카드의 '다음 이야기 하기' → 모두 2챕터 처음부터, 고른 고양이 그대로인지
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CATS=['삼색이','턱시도','하양이']; tvon=len(sys.argv)<2; D='/home/claude/ch1/shots/book'
def ready(g,n): g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%n,timeout=170000); g.evaluate("__t.G.blind=true")
with sync_playwright() as p:
    c=Class(p,'N'+str(int(time.time())%1000000),step='end',tv=(1280,720) if tvon else None,ch=1); t0=time.time(); [ready(g,1) for g in c.G]
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); L=c.G[0]; L.evaluate("document.querySelector('%s').click()"%('#hGo' if tvon else '#pickGo'))
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); bot.on=true; const o=document.querySelector('#end'); new MutationObserver(()=>{ if(!o.hidden) bot.on=false; }).observe(o,{attributes:true}); }")
    try: L.wait_for_function("!document.querySelector('#end').hidden",timeout=90000)
    except Exception as e: print('끝 카드 안 뜸',[g.evaluate("[__t.G.scene_,bot.on]") for g in c.G]); raise
    L.wait_for_timeout(1500); [c.snap(g,f'{D}/end_{n}.png') for g,n in zip(c.G,c.names)]
    print('단추',[g.evaluate("[...document.querySelectorAll('#end .keys button')].map(b=>b.textContent)") for g in c.G]); L.evaluate("[...document.querySelectorAll('#end .keys button')].find(b=>b.textContent==='다음 이야기 하기').click()")
    [ready(g,2) for g in c.G]; L.wait_for_timeout(6000); print([g.evaluate("[__t.ch,__t.my(),__t.G.playing,__t.G.scene_,__t.S.step,__t.X.get('slot'+__t.my())?.cat]") for g in c.G]); [c.snap(g,f'{D}/two_{n}.png') for g,n in zip(c.G,c.names)]; print(c.err[:3]); c.close()
