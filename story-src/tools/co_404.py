# 올릴 묶음(pub3)에서 장면마다 없는 파일을 부르지 않는지: 봇을 끼워 넣어 끝까지 돌림
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
import re, shutil
ver=os.path.basename(glob.glob('/home/claude/ch1/pub3/v/*')[0]); T='/home/claude/ch1/pubt'; shutil.rmtree(T,ignore_errors=True); shutil.copytree('/home/claude/ch1/pub3',T); b=open('/home/claude/ch1/co/bot.js').read(); open(f'{T}/v/{ver}/bot.js','w').write(b)
import co_open; co_open.ROOT='pubt'; CATS=['삼색이','턱시도','하양이']; bad=[]
with sync_playwright() as p:
    c=Class(p,'X'+str(int(time.time())%1000000)); t0=time.time()
    for g,n in zip(c.G,c.names): g.on('response',lambda r,n=n: bad.append((n,r.status,r.url)) if r.status>=400 and 'favicon' not in r.url else None)
    for g in c.G: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
    P=c.G[1:]; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); c['tv'].evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async(v)=>{ await import(`./v/${v}/bot.js`); }",ver)
    while time.time()-t0<float(os.environ.get("LIM","240")) and c['tv'].evaluate('__t.G.scene_')!='free': c['tv'].wait_for_timeout(700)
    c['tv'].wait_for_timeout(5000); print('닿은 장면',c['tv'].evaluate('__t.G.scene_'),round(time.time()-t0),'초 · 없는 파일',bad,'· 오류',[e for e in c.err if 'ERR' in e[1]][:3],'· 못 찾은 모양',(lambda q:q if any(q) else '없음')([g.evaluate('[...new Set((__t.G.W.late||[]).map(q=>q.n))]') for g in c.G])); c.close()
shutil.rmtree(T)
