# 자유 맷돌이 끝난 뒤: 끝 카드(TV, 패드)를 찍고, 눌러서 처음 화면으로 돌아가는지 봄
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/fin'; os.makedirs(D,exist_ok=True); [os.remove(f) for f in glob.glob(D+'/*')]
tvon=len(sys.argv)<2 or sys.argv[1]!='notv'
with sync_playwright() as p:
    c=Class(p,'F'+str(int(time.time())%1000000),step=(('fix' if os.environ.get('CH','1')=='1' else 'fill') if len(sys.argv)<3 else sys.argv[2]),tv=(1280,720) if tvon else None); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); L=c.G[0]; L.evaluate("document.querySelector('%s').click()"%('#hGo' if tvon else '#pickGo'))
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); bot.free=['닭','돌']; }")
    while time.time()-t0<200 and L.evaluate("__t.G.scene_")!='free': L.wait_for_timeout(300)
    print('자유 맷돌',round(time.time()-t0)); t1=time.time()
    for g in P: print(g.evaluate("JSON.stringify([...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).slice(0,14))"))
    while time.time()-t1<60:
        L.wait_for_timeout(500)
        if all(g.evaluate("bot.free.length===0") for g in P): break
    for g,n in zip(c.G,c.names):
        try: c.snap(g,f'{D}/a_{n}.png')
        except Exception as e: print(n,'찍지 못함',str(e)[:60])
    print('봇 다 씀',round(time.time()-t0)); L.wait_for_timeout(14000)
    for g,n in zip(c.G,c.names): 
        try: c.snap(g,f'{D}/b_{n}.png')
        except Exception as e: print(n,'찍지 못함',str(e)[:80])
        print(n,g.evaluate("JSON.stringify([window.__t?.G.playing,window.__t?.G.scene_,window.__t?.S?.step,[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).slice(0,14)])"))
    c.close()
