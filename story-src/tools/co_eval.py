# 어떤 화면에서 값을 들여다봄: {"step":"gulls","when":"조건 식(패드)","eval":"식"}
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
o=json.loads(sys.argv[1]); CATS=['삼색이','턱시도','하양이']
with sync_playwright() as p:
    pads=tuple(tuple(q) for q in o.get('size',((800,1165),(1165,800),(800,1165))))[:o.get('pads',3)]; c=Class(p,'E'+str(int(time.time())%1000000),tv=tuple(o.get('tvsize',(1280,720))) if o.get('tv',True) else None,pads=pads,step=o.get('step')); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(800); (c['tv'] if 'tv' in c.names else P[0]).evaluate("document.querySelector('#hGo').click()" if 'tv' in c.names else "document.querySelector('#pickGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); }")
    P.sort(key=lambda g:g.evaluate('__t.my()'))
    for g,b in zip(P,o.get('bots',[{},{},{}])): g.evaluate('b=>Object.assign(bot,b)',b)
    while time.time()-t0<o.get('lim',120):
        P[0].wait_for_timeout(60)
        if P[0].evaluate(o['when']): break
    for g in c.G: g.evaluate('bot.on=false')
    for g,n in zip(c.G,c.names):
        g.evaluate('for(let i=0;i<%d;i++) __t.frame(1/30)'%o.get('more',40)); print(n,g.evaluate('JSON.stringify(%s)'%o['eval'])); c.snap(g,f'/home/claude/ch1/shots/ev-{n}.png')
    c.close()
