# (1) 캠핑장에서 길이 죽어도 TV 에 움직임이 보이는지 (2) 한쪽만 죽었을 때 (3) 길이 되살아나면 다시 바로 이어지는지
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
def up(g):
    for _ in range(6):
        try: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true"); return
        except Exception: g.wait_for_timeout(500)
CUT="()=>{ window.__real??=RTCDataChannel.prototype.send; RTCDataChannel.prototype.send=function(){}; }"; MEND="()=>{ RTCDataChannel.prototype.send=window.__real; }"
way=lambda g:g.evaluate("__t.status().peers.filter(p=>p.on).map(p=>p.direct?'바로':'돌아').join()")
with sync_playwright() as p:
    c=Class(p,'E'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(800,1165)),step='play',ch=16); t,*P=c.G
    for k in (0,1):
        for g in c.G: up(g)
        t.wait_for_timeout(1500)
    for g,n in zip(P,('삼색이','턱시도')): g.wait_for_function('window.__t && __t.my()>=0',timeout=60000); g.click(f'#pickList button[data-n="{n}"]'); g.wait_for_timeout(200); g.click('#pickGo')
    t.wait_for_timeout(900); t.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    a,b=P; t.wait_for_function("__t.status().peers.filter(p=>p.direct).length>=2",timeout=40000); a.wait_for_function('__t.G.roam',timeout=30000); t.wait_for_timeout(1500); s=a.evaluate('__t.my()')
    def go(tag,x):
        a.evaluate("x=>{const m=__t.G.me; m.x=x; m.y=-1.9; m.px=m.x; m.py=m.y;}",x); t0=time.time()
        try: t.wait_for_function("([s,x])=>Math.abs(__t.G.team[s].x-x)<.15",arg=[s,x],timeout=20000); print('  ','됨',tag,round(time.time()-t0,1),'초 만에 TV 에 보임',way(t),flush=True)
        except Exception: print('  ','안 됨!!',tag,t.evaluate("s=>__t.G.team[s].x",s),way(t),flush=True)
    go('이어져 있을 때',-1.2); [g.evaluate(CUT) for g in c.G]; go('모두 끊긴 바로 뒤',.8); t.wait_for_timeout(7000); go('끊기고 7초 뒤',-1.0); [g.evaluate(MEND) for g in c.G]; t0=time.time()
    try: t.wait_for_function("__t.status().peers.filter(p=>p.on&&p.direct).length>=2",timeout=70000); print('   됨 길이 되살아난 뒤',round(time.time()-t0),'초 만에 다시 바로 이어짐')
    except Exception: print('   아직 돌아감',way(t))
    go('다시 이어진 뒤',.6); a.evaluate(CUT); go('패드가 보내는 쪽만 끊김',-1.3); t.wait_for_timeout(8000); go('8초 뒤',.4); print('길',way(t),way(a),way(b),'오류',c.err); c.close()
