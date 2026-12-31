# TV와 패드 하나로 '출발!'을 눌러 시작하기를 되풀이함. 안 되면 그때의 상태를 남김. ROOT=co_old 로 옛 판과 견줌. python3 -u co_start.py 번수
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
N=int(sys.argv[1]); bad=0
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
ST="({go:window.__go,back:sessionStorage.getItem('nb-back'),rest:sessionStorage.getItem('nb-rest'),play:!!__t.G.playing,ch:__t.ch,step:__t.S.step,fade:document.querySelector('#fade').className,host:document.querySelector('#host').hidden,pick:document.querySelector('#pick').hidden,btn:document.querySelector('#hGo').innerText+'/'+document.querySelector('#hGo').disabled,pgo:document.querySelector('#pickGo').innerText,X:__t.X.dump().filter(([k])=>/^(ch|at|~on|slot|lob)/.test(k)),err:document.querySelector('#loadErr').textContent})"
with sync_playwright() as p:
    for k in range(N):
        c=Class(p,'R'+str(int(time.time()*10)%10000000),ch=1,pads=((800,1165),)); tv,a=c.G; [ready(g) for g in c.G]; tv.wait_for_timeout(2500); a.wait_for_function('__t.my()>=0',timeout=20000); a.click('#pickList button[data-n="삼색이"]'); a.wait_for_timeout(150); a.click('#pickGo'); tv.wait_for_timeout(1200); d=tv.evaluate("document.querySelector('#hGo').disabled"); tv.evaluate("document.querySelector('#hGo').click()"); t=time.time()
        try: [g.wait_for_function('__t.G.playing',timeout=45000) for g in c.G]; print(k,'시작',round(time.time()-t,1),'초','(눌렀을 때 단추가 잠겨 있었음)' if d else '',flush=True)
        except Exception: bad+=1; print(k,'안 됨!! 눌렀을 때 단추 잠김',d,'\n  TV',json.dumps(tv.evaluate(ST),ensure_ascii=False)[:900],'\n  패드',json.dumps(a.evaluate(ST),ensure_ascii=False)[:900],c.err[:3],flush=True)
        c.close()
print('안 된 것',bad)
