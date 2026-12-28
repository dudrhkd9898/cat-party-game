# 봇 셋과 TV 로 끝까지. python3 co_play.py [옵션 json] — {"step":"mill","until":"trip","pads":3,"tv":true,"bots":[{…},{…},{…}],"lim":280,"shots":"폴더","every":6}
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
o=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}; CATS=['삼색이','턱시도','하양이']; N=('enter steal stuff walls wind chain dict fish night marks notes window dust fill end free' if o.get('ch')==2 else 'intro wake raft combs count guess islet mill clay hen carry fix chart trip crown dict cards flock end free').split()
D='/home/claude/ch1/shots/'+o.get('shots','co'); os.makedirs(D,exist_ok=True); [os.remove(f) for f in glob.glob(D+'/*')]
with sync_playwright() as p:
    pads=((800,1165),(1165,800),(800,1165))[:o.get('pads',3)]; c=Class(p,'P'+str(int(time.time())%1000000),tv=(1280,720) if o.get('tv',True) else None,pads=pads,step=o.get('step'),extra=o.get('extra',''),ch=o.get('ch',1)); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%o.get('ch',1),timeout=170000); g.evaluate("__t.G.blind=true")
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200); order=sorted(range(len(P)),key=lambda i:P[i].evaluate('__t.my()'))
    for k,g in enumerate(P):
        g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(120); g.click('#pickGo')
    P[0].wait_for_timeout(900); (c['tv'] if 'tv' in c.names else P[0]).evaluate("document.querySelector('#hGo,#x').click()" if 'tv' in c.names else "document.querySelector('#pickGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); }")
    P.sort(key=lambda g:g.evaluate('__t.my()'))
    for g,b in zip(P,o.get('bots',[{},{},{}])): g.evaluate('b=>Object.assign(bot,b)',b)
    if o.get('tvbot'): c['tv'].evaluate('b=>Object.assign(bot,b)',o['tvbot'])
    print('시작',round(time.time()-t0),'초'); L=c.G[0]; last=None; T={}; k=0; stuck=0; prev=None; lim=o.get('lim',280); every=o.get('every',0); nxt=0; end=o.get('until')
    while time.time()-t0<lim:
        L.wait_for_timeout(700); s=L.evaluate('bot.state()'); 
        if s['s']!=last: last=s['s']; T[last]=(round(time.time()-t0),s['t']); print('  장면',last,T[last],flush=True)
        if every and time.time()>nxt:
            nxt=time.time()+every; V=[g.evaluate('bot.state()') for g in c.G]
            for i,g in enumerate(c.G): g.evaluate('bot.on=false'); 
            L.wait_for_timeout(60)
            for i,g in enumerate(c.G): c.snap(g,f'{D}/{k:03d}_{c.names[i]}.png'); g.evaluate('bot.on=true')
            open(f'{D}/{k:03d}.json','w').write(json.dumps(V,ensure_ascii=False)); k+=1
        sig=json.dumps([g.evaluate('[bot.seen.size,__t.X.n,__t.S.step]') for g in c.G])
        if sig!=prev: prev=sig; stuck=time.time()
        if time.time()-stuck>o.get('patience',26): print('멈춤!'); break
        if end and s['step']>N.index(end): print('다 함'); break
        if s['s']=='free' and all(g.evaluate("bot.free.length===0") for g in P): print('끝까지 감'); break
        if any(e[1].startswith('ERR') for e in c.err): print('오류로 멈춤'); break
    for g,n in zip(c.G,c.names): print(n,json.dumps(g.evaluate('bot.state()'),ensure_ascii=False))
    for g,n in zip(c.G,c.names): print(n,'한 일',' '.join(q[2] for q in g.evaluate('bot.log') if len(q)>2)[:1800])
    for i,g in enumerate(c.G): g.evaluate('bot.on=false'); L.wait_for_timeout(60); c.snap(g,f'{D}/last_{c.names[i]}.png')
    print(round(time.time()-t0),'초',T); c.close()
