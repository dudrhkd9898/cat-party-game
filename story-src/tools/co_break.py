# 끊기고 다시 들어오는 것 시험. 장면마다: 도중에 한 패드를 새로 열기 / 한 패드를 아예 닫기 / TV 를 새로 열기 / TV 닫기
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
o=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}; CATS=['삼색이','턱시도','하양이']; N=('enter steal stuff walls wind chain dict fish night marks notes window dust fill end free' if o.get('ch')==2 else 'intro wake raft combs count guess islet mill clay hen carry fix chart trip crown dict cards flock end free').split(); how=o.get('how','pad'); extra=o.get('extra','')
def bots(g,b={}): g.evaluate("async()=>{ if(!window.bot) await import('./bot.js'); }"); g.evaluate('b=>Object.assign(bot,b)',b)
def ready(g): g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%o.get('ch',1),timeout=170000); g.evaluate("__t.G.blind=true")
with sync_playwright() as p:
    c=Class(p,'B'+str(int(time.time())%1000000),tv=(1280,720) if o.get('tv',True) else None,pads=((800,1165),(1165,800),(800,1165))[:o.get('pads',3)],step=o.get('step'),extra=extra,ch=o.get('ch',1)); t0=time.time()
    for g in c.G: ready(g)
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); tv=c['tv'] if 'tv' in c.names else None; (tv or P[0]).evaluate("document.querySelector('%s').click()"%('#hGo' if tv else '#pickGo'))
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: bots(g)
    P.sort(key=lambda g:g.evaluate('__t.my()')); done=set(); prev=None; stuck=time.time(); log=[]; alive=list(P); end=o.get('until')
    while time.time()-t0<o.get('lim',280):
        E=tv if (tv and not tv.is_closed()) else alive[0]; E.wait_for_timeout(350); s=E.evaluate('bot.state()'); st=s['s']
        if st and st not in done and s['t']-0>0:
            done.add(st); E.wait_for_timeout(o.get('after',900)); k=len(done)
            if how=='pad': g=alive[k%len(alive)]; at=time.time(); g.reload(); ready(g); g.wait_for_function('window.__t.G.playing',timeout=60000); bots(g); log.append((st,'패드 새로 열기',round(time.time()-at,1)))
            elif how=='tv' and tv: at=time.time(); tv.reload(); ready(tv); tv.wait_for_function('window.__t.G.playing',timeout=60000); bots(tv); log.append((st,'TV 새로 열기',round(time.time()-at,1)))
            elif how=='leave' and len(alive)>1 and st==o.get('at'): g=alive.pop(o.get('who',1)); g.close(); log.append((st,'패드 닫음')); 
            elif how=='tvgone' and tv and st==o.get('at'): tv.close(); log.append((st,'TV 닫음'))
            elif how=='net' and st==o.get('at'): g=alive[1]; g.context.set_offline(True); E.wait_for_timeout(12000); g.context.set_offline(False); log.append((st,'12초 끊김'))
            print('  ',st,log[-1:],flush=True); stuck=time.time()
        for g,n in zip(c.G,c.names):
            if g.is_closed() or g.evaluate('!!window.bot'): continue
            print('   ',n,'저절로 다시 들어옴',flush=True); ready(g); g.wait_for_function('window.__t.G.playing',timeout=60000); bots(g); stuck=time.time()
        L=[g for g in c.G if not g.is_closed()]; sig=json.dumps([g.evaluate('[window.bot?bot.seen.size:0,__t.X.n,__t.S.step]') for g in L])
        if sig!=prev: prev=sig; stuck=time.time()
        if time.time()-stuck>25: print('멈춤!'); [print('   #',n,g.evaluate("""JSON.stringify([__t.X.dump().filter(q=>/^\\d+\\/(who|comb|gd|gv|cv|cd|cr|up|tap|go|ride|k)/.test(q[0])).map(q=>q[0]+'='+JSON.stringify(q[1])).join(' ').slice(0,900), __t.G.P?.combs?.map((o,i)=>[i,o.visible?1:0,+o.userData.x.toFixed(2),+o.userData.y.toFixed(2)].join(',')).join(' '), __t.G.me?.path])""")) for g,n in zip(c.G,c.names) if not g.is_closed()]; break
        if end and s['step']>N.index(end): print('다 함'); break
        if st=='free': tf=globals().setdefault('tf',time.time())
        if st=='free' and (s['t']>4 or time.time()-tf>6): print('끝까지 감'); break
        if any(e[1].startswith('ERR') for e in c.err): break
    for g,n in zip(c.G,c.names):
        if not g.is_closed(): print(n,json.dumps(g.evaluate('bot.state()'),ensure_ascii=False))
    print(round(time.time()-t0),'초',log); c.close()
