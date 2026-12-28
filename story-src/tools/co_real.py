# 진짜 빠르기로 해 봄(quick 아님, 소리도 켬): 대사가 떠 있는 시간, 장면마다 걸린 시간. 봇은 놀이만 하고 대사는 건드리지 않음
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
o=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}; CATS=['삼색이','턱시도','하양이']; N='enter steal stuff walls wind chain dict fish night marks notes window dust fill end free'.split() if os.environ.get('CH')=='2' else 'intro wake raft combs count guess islet mill clay hen carry fix chart trip crown dict cards flock end free'.split()
JS="""()=>{ const G=__t.G, T=window.__rec={L:[],S:[],t0:performance.now(),last:null,sc:null}; const f=()=>{ const id=__t.talkState.on?__t.talkState.id:null; if(id!==T.last){ T.last=id; T.L.push([+((performance.now()-T.t0)/1000).toFixed(1),G.scene_,id]); } if(G.scene_!==T.sc){ T.sc=G.scene_; T.S.push([+((performance.now()-T.t0)/1000).toFixed(1),G.scene_]); } }; setInterval(f,50); }"""
with sync_playwright() as p:
    c=Class(p,'R'+str(int(time.time())%1000000),tv=(960,540) if o.get('tv',True) else None,pads=((480,700),(700,480),(480,700))[:o.get('pads',3)],step=o.get('step'),quick=False); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; tv=c['tv'] if 'tv' in c.names else None
    if tv: tv.click('#hOpen')
    P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); (tv or P[0]).evaluate("document.querySelector('%s').click()"%('#hGo' if tv else '#pickGo'))
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    # 봇을 부르되 시간은 화면 그대로 흐르게 하고(manual 끔), 대사는 빨리 넘기지 않음
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); __t.talkState.quick=false; __t.G.manual=false; __t.G.blind=true; __t.S.set.voice=true; bot.real=true; bot.gap=40; }"); g.evaluate(JS)
    E=tv or P[0]; end=o.get('until')
    while time.time()-t0<o.get('lim',280):
        E.wait_for_timeout(1000); st=E.evaluate('__t.S.step')
        if end and st>N.index(end): break
        if any(e[1].startswith('ERR') for e in c.err): break
    r=E.evaluate('__rec'); print('장면',r['S']); L=r['L']; print('대사(떠 있던 시간)'); print(' '.join(f"{a[2]}:{b[0]-a[0]:.1f}" for a,b in zip(L,L[1:]) if a[2])); print('소리',[g.evaluate("[document.querySelector('#sndOn')?.hidden]") for g in c.G]); c.close()
