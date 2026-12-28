# 문제 틀 하나씩: 화면 사진(TV, 세로 패드, 가로 패드)과 봇이 끝까지 푸는지, 틀렸을 때의 말. python3 co_lab.py picks,read … [bad=1]
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/lab'; os.makedirs(D,exist_ok=True)
names=sys.argv[1].split(','); badn=int(os.environ.get('BAD','1')); CHN=int(os.environ.get('CH','1'))
with sync_playwright() as p:
    for nm in names:
        t0=time.time(); c=Class(p,'L'+str(int(time.time()*10)%10000000),ch=CHN,extra='&lab='+nm)
        try:
            for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CHN,timeout=170000); g.evaluate("__t.G.blind=true")
            tv=c['tv']; P=c.G[1:]; tv.wait_for_timeout(2000)
            for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
            tv.wait_for_timeout(800); tv.evaluate("document.querySelector('#hGo').click()")
            for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
            for g in c.G: g.evaluate("async()=>{ window.__botOn=false; await import('./bot.js'); bot.gap=6; bot.hold=['kit']; bot.on=true; }")
            tv.wait_for_timeout(1800); S=[]
            for n,g in zip(c.names,c.G):
                g.evaluate('for(let i=0;i<20;i++) __t.frame(1/30)'); c.snap(g,f'{D}/{nm}_{n}.png'); 
                if n!='p2': S.append(f'{D}/{nm}_{n}.png')
            for g in c.G: g.evaluate(f"bot.kbad={badn}; bot.hold=[]")
            if badn:
                tv.wait_for_timeout(100); g=P[0]
                try: g.wait_for_function("bot.kbad<%d"%badn,timeout=15000); g.wait_for_timeout(350); g.evaluate('bot.on=false'); c.snap(g,f'{D}/{nm}_bad.png'); S.append(f'{D}/{nm}_bad.png'); g.evaluate('bot.on=true')
                except Exception as e: print('  틀리기 안 됨',str(e)[:80])
            try: tv.wait_for_function('window.__labDone===1',timeout=60000); ok='됨'
            except Exception: ok='안 끝남!! '+str([g.evaluate("JSON.stringify([bot.state(),bot.kbad,document.querySelector('#desk .msg')?.textContent])")[:300] for g in c.G])
            print(nm,ok,round(time.time()-t0),'초',[e for e in c.err][:2],flush=True)
            H=560; I=[Image.open(f).convert('RGB') for f in S]; I=[i.resize((int(i.width*H/i.height),H),Image.LANCZOS) for i in I]; W=Image.new('RGB',(sum(i.width+8 for i in I),H)); x=0
            for i in I: W.paste(i,(x,0)); x+=i.width+8
            W.save(f'{D}/all_{nm}.jpg',quality=82)
        finally: c.close()
