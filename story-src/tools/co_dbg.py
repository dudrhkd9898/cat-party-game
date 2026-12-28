import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CATS=['삼색이','턱시도','하양이']
def bots(g,b={}): g.evaluate("async()=>{ if(!window.bot) await import('./bot.js'); }"); g.evaluate('b=>Object.assign(bot,b)',b)
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
with sync_playwright() as p:
    c=Class(p,'D'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(1165,800),(800,1165)))
    for g in c.G: ready(g)
    P=c.G[1:]; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); tv=c['tv']; tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: bots(g)
    P[0].wait_for_timeout(int(sys.argv[1])); g=P[1]; print('tv',tv.evaluate('JSON.stringify(bot.state())')); g.reload(); ready(g); g.wait_for_function('window.__t.G.playing',timeout=60000)
    print('들어옴',g.evaluate("JSON.stringify([__t.G.join,__t.G.rush,__t.G.scene_,__t.X.dump().map(q=>q[0]),__t.status()])")); bots(g)
    for k in range(6):
        g.wait_for_timeout(1500); print(k,g.evaluate("JSON.stringify([__t.G.join,__t.G.rush,__t.G.scene_,__t.X.dump().map(q=>q[0]).filter(k=>k[0]=='0').join(' ')])")); print('  tv',tv.evaluate("JSON.stringify([__t.G.scene_,__t.X.dump().map(q=>q[0]).filter(k=>k[0]=='0').join(' ')])"))
    [print(n,q.evaluate('JSON.stringify([bot.on,bot.state(),bot.log.slice(-6)])')) for n,q in zip(c.names,c.G)]; c.close()
