# 셋이 함께 푼 기록을 받아 봄: python3 co_inkco.py 챕터
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CH=int(sys.argv[1]); CATS=['삼색이','턱시도','하양이']
with sync_playwright() as p:
    c=Class(p,'Y'+str(int(time.time())%1000000),tv=(960,540),ch=CH); t0=time.time()
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2000)
    P=c.G[1:]; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); c['tv'].evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("__t.G.blind=true"); g.evaluate("async()=>{ await import('./bot.js'); }")
    seen=[]
    while time.time()-t0<float(os.environ.get('LIM','200')):
        try: q=c['tv'].evaluate('__t.G.scene_')
        except Exception: print('넘어감'); break
        if q and (not seen or seen[-1]!=q): seen.append(q)
        if q=='free': c['tv'].wait_for_timeout(4000); break
        c['tv'].wait_for_timeout(700)
    print('닿은 장면',seen[-1],len(seen),round(time.time()-t0),'초')
    for g,n in zip(c.G,c.names): 
        try: D=json.loads(g.evaluate('__v0.dump()')); E=[e for x,l in D['log'] for e in l]; print(n,'기록',sum(e[2]=='note' for e in E),'글씨',sum(1 for e in E if e[2]=='note' and e[3].get('s')),'아이',[e[3].get('nick') for e in E if e[2]=='kid']); open(f'/tmp/vault_co{CH}_{n}.json','w').write(json.dumps(D,ensure_ascii=False))
        except Exception as e: print(n,'못 읽음',str(e)[:120])
    print(c.err[:3]); c.close()
