# 올릴 묶음(pub3)에서 장면마다 없는 파일을 부르지 않는지: 봇을 끼워 넣어 끝까지 돌림
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
import re, shutil
ver=os.path.basename(glob.glob('/home/claude/ch1/pub3/v/*')[0]); T='/home/claude/ch1/pubt'; shutil.rmtree(T,ignore_errors=True); shutil.copytree('/home/claude/ch1/pub3',T); b=open('/home/claude/ch1/co/bot.js').read(); open(f'{T}/v/{ver}/bot.js','w').write(b)
import co_open; co_open.ROOT='pubt'; CATS=['삼색이','턱시도','하양이']; bad=[]
with sync_playwright() as p:
    c=Class(p,'X'+str(int(time.time())%1000000)); t0=time.time()
    for g,n in zip(c.G,c.names): g.on('response',lambda r,n=n: bad.append((n,r.status,r.url)) if r.status>=400 and 'favicon' not in r.url else None)
    CH=int(os.environ.get('CH','1'))
    for k in (0,1):      # 패드는 TV 의 챕터로 한 번 새로 열리므로, 모두 그 챕터가 된 것을 두 번 봄
        for g in c.G:
            g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
            try: g.evaluate("__t.G.blind=true")
            except Exception: pass
        c.G[0].wait_for_timeout(1500)
    for g in c.G: g.evaluate("__t.G.blind=true")
    P=c.G[1:]; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); c['tv'].evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async(v)=>{ await import(`./v/${v}/bot.js`); }",ver)
    stuck,still={},[None]*len(c.G); SPOT="async(v)=>{ const s=await import(`./v/${v}/js/stage.js`), G=s.G, m=G.me; if(!m||!G.on) return null; return [G.scene_, +m.x.toFixed(2), +m.y.toFixed(2), +s.room(m.x,m.y).toFixed(2), m.r, m.path?.length||0]; }"
    seen,late,end=[],[set() for _ in c.G],''      # 지나온 장면, 못 찾은 모양(기기마다). 챕터가 끝나 다른 곳으로 넘어가면 거기서 멈춤
    while time.time()-t0<float(os.environ.get("LIM","240")):
        try:
            for k,g in enumerate(c.G): late[k].update(g.evaluate('(__t.G.W?.late||[]).map(q=>q.n)'))
            for k,g in enumerate(c.G[1:]):      # 막힌 곳에 끼었거나, 길이 있는데 10초 넘게 제자리인 고양이
                z=g.evaluate(SPOT,ver)
                if not z: still[k]=None; continue
                if z[3]<z[4]-.04: stuck.setdefault((z[0],'끼임'),(k,z[1],z[2],z[3]))
                if still[k] and still[k][0]==z[1:3] and z[5]:
                    if time.time()-still[k][1]>10: stuck.setdefault((z[0],'못 움직임'),(k,z[1],z[2],z[3]))
                else: still[k]=[z[1:3],time.time()]
            q=c['tv'].evaluate('__t.G.scene_')
        except Exception: end='넘어감'; break
        if q and (not seen or seen[-1]!=q): seen.append(q)
        if q=='free' and end=='': end='끝'; t1=time.time()
        if end=='끝' and time.time()-t1>5: break
        c['tv'].wait_for_timeout(700)
    print('닿은 장면',seen[-1] if seen else '없음',f'({len(seen)}곳, {end or "시간이 다 됨"})',round(time.time()-t0),'초 · 없는 파일',bad,'· 오류',[e for e in c.err if 'ERR' in e[1]][:3],'· 못 찾은 모양',[sorted(q) for q in late] if any(late) else '없음','· 끼인 고양이',stuck or '없음')
    try: c.close()
    except Exception: pass
shutil.rmtree(T)
