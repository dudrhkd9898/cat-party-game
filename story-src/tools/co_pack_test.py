import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/'
with sync_playwright() as p:
    c=Class(p,'K'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(1165,800),(800,1165)),quick=False); bad=[]; t0=time.time()
    for g,n in zip(c.G,c.names): g.on('response',lambda r,n=n: bad.append((n,r.status,r.url)) if r.status>=400 else None)
    for g in c.G: g.wait_for_function("window.__t && __t.ch===%s"%os.environ.get("CH","1"),timeout=60000); g.wait_for_timeout(300); g.evaluate("__t.G.blind=true")
    for g in c.G: g.wait_for_function("document.querySelector('#load').hidden",timeout=170000)
    print('열림',round(time.time()-t0)); tv=c['tv']; P=c.G[1:]
    for g in c.G: g.evaluate("(()=>{__t.G.blind=false;__t.frame(1e-6);__t.G.blind=true})()")
    tv.screenshot(path=D+'lob-tv0.png'); tv.click('#hOpen'); tv.wait_for_timeout(1800); P[0].screenshot(path=D+'lob-p0.png')
    for k,g in enumerate(P):
        g.wait_for_function('__t.my()>=0',timeout=20000); s=g.evaluate("__t.my()"); g.click(f'#pickList button[data-n="{CATS[s]}"]'); g.wait_for_timeout(150)
        if k==0: g.screenshot(path=D+'lob-p1.png')
        g.evaluate("document.querySelector('#pickGo').click()")
    tv.wait_for_timeout(1500); tv.evaluate("(()=>{__t.G.blind=false;__t.frame(1e-6);__t.G.blind=true})()"); tv.screenshot(path=D+'lob-tv1.png'); P[1].screenshot(path=D+'lob-p2.png'); print('모임',round(time.time()-t0)); tv.evaluate("document.querySelector('#hGo').click()")
    try:
        for g in c.G: g.wait_for_function('__t.G.playing',timeout=30000)
    except Exception:
        for g,n in zip(c.G,c.names): print(n,g.evaluate("JSON.stringify([__t.G.playing,__t.me.role,__t.my(),__t.live(),__t.X.get('go'),__t.G.t,[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()+(b.disabled?'(꺼짐)':'')).slice(0,14)])"))
        print(c.err[:5]); c.close(); sys.exit()
    tv.wait_for_timeout(3000); print('장면',[g.evaluate('__t.G.scene_') for g in c.G],'없는 파일',[b for b in bad if 'favicon' not in b[2]],'오류',c.err); c.close()
