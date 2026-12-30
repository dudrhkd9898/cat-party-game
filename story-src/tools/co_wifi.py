# 와이파이가 잠깐 끊긴 때: 서버 길도, 바로 가는 길도 '열림'인 채로 죽음. DOWN 초 동안은 새로 잇지도 못함
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); import co_open; co_open.B='b=ws://127.0.0.1:9201,ws://127.0.0.1:9202'; from co_open import *
co_open.ROOT=os.environ.get('ROOT','co')
DOWN=float(sys.argv[1]); LIM=float(sys.argv[2])
def up(g):
    for _ in range(6):
        try: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true"); return
        except Exception: g.wait_for_timeout(500)
CUT="()=>{ RTCDataChannel.prototype.send=function(){}; for (const c of window.__pcs||[]) c.dead=1; }"
see=lambda g:g.evaluate("[__t.live().join(''),__t.status().bus.join(),__t.status().peers.filter(p=>p.on).length,!document.querySelector('#lost').hidden]")
with sync_playwright() as p:
    c=Class(p,'E'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),(800,1165)),step='play',ch=16); t,*P=c.G
    for k in (0,1):
        for g in c.G: up(g)
        t.wait_for_timeout(1500)
    for g,n in zip(P,('삼색이','턱시도')): g.wait_for_function('window.__t && __t.my()>=0',timeout=60000); g.click(f'#pickList button[data-n="{n}"]'); g.wait_for_timeout(200); g.click('#pickGo')
    t.wait_for_timeout(900); t.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    try: t.wait_for_function("__t.status().peers.filter(p=>p.direct).length>=2",timeout=25000)
    except Exception: pass
    t.wait_for_timeout(1500); print('끊기 전',[see(g) for g in c.G],flush=True); open('/tmp/hole.cut','w').close(); DOWN and open('/tmp/hole.down','w').close(); [g.evaluate(CUT) for g in c.G]; t0=time.time(); last=None; back=None
    while time.time()-t0<LIM:
        if DOWN and time.time()-t0>DOWN and os.path.exists('/tmp/hole.down'): os.remove('/tmp/hole.down'); print(round(time.time()-t0,1),'와이파이 돌아옴',flush=True)
        s=[see(g) for g in c.G]
        if s!=last: print(round(time.time()-t0,1),s,flush=True); last=s
        ok=all(q[0]=='01' for q in s)
        if ok and time.time()-t0>max(DOWN,9): back=back or time.time()
        else: back=None
        if back and time.time()-back>4: break
        t.wait_for_timeout(400)
    print('다시 이어짐' if back else '안 이어짐!!'); os.path.exists('/tmp/hole.down') and os.remove('/tmp/hole.down')
    a=P[0]; s=a.evaluate('__t.my()'); a.evaluate("x=>{const m=__t.G.me; m.x=x; m.y=-1.9; m.px=m.x; m.py=m.y;}",-1.3)
    try: t.wait_for_function("([s,x])=>Math.abs(__t.G.team[s].x-x)<.15",arg=[s,-1.3],timeout=9000); print('움직임이 TV 에 보임')
    except Exception: print('움직임이 안 보임!!')
    print('오류',c.err); c.close()
