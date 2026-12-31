# 텐트 시험: 혼자 하기로 들어가 텐트마다 바깥, 안, 꾸미기를 찍음. python3 co_tent.py 800x1165|1165x800 [번호,번호…] [shop] → shots/tent/
import sys; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
W0,H0=map(int,(A[0] if A else '800x1165').split('x')); NN=[int(i) for i in A[1].split(',')] if len(A)>1 else list(range(4,12)); src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+[str(W0),str(H0)]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D=f'/home/claude/ch1/shots/tent/{W0}_'; os.makedirs('/home/claude/ch1/shots/tent',exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'T'+str(int(time.time())%1000000),tv=None,pads=((W0,H0),),quick=True); g=c.G[0]; ready(g); lite=lambda: g.evaluate("async()=>{(await import('./js/stage.js')).graphics(0)}") if W0>H0 else None; lite(); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button','삼색이'); g.wait_for_timeout(2000); lite(); press(g,'#home button','캠핑장'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(2500)
    snap=lambda n: c.snap(g,f'{D}{n}.png'); ev=g.evaluate; ev("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'shop',v:1});__v0.add('coin',{k,u:'t',v:9000});}")
    if 'shop' in A:
        ev("()=>{const m=__t.G.me;m.x=5.2;m.y=.75;}"); ev("()=>{__play.go(4)}"); g.wait_for_selector('#shop .gd',timeout=20000); g.wait_for_timeout(1500); press(g,'#shop .part_ button','텐트 물건'); g.wait_for_timeout(1500); snap('s0')
        for i,n in enumerate(('고양이 텐트','별빛 성 텐트')): press(g,'#shop .gd',n); g.wait_for_timeout(2600); snap(f's{i*2+1}'); press(g,'#shop footer button','안 보기'); g.wait_for_timeout(1500); snap(f's{i*2+2}')
        press(g,'#shop footer button','별빛 성 텐트 사기'); g.wait_for_timeout(1500); snap('s5'); press(g,'#shop button','닫기'); wait_free(g)
    for n in NN:
        ev("(T)=>{const k=sessionStorage.getItem('nb-kid');__v0.add('own',{k,w:T});__v0.add('wear',{k,s:'tent',w:T});}",f'tent{n}'); g.wait_for_timeout(3500); ev("()=>{const m=__t.G.me;m.x=-2.5;m.y=.95;m.want=null;}"); g.wait_for_timeout(1200); snap(f'{n}a')
        d=ev("async()=>{const t=await import('./js/tent.js');const q=await import('./js/co.js');return t.doorOf(q.my())}"); ev("([x,y])=>{const m=__t.G.me;m.x=x;m.y=y;m.path=null}",d); g.wait_for_timeout(700); print(n,'문 앞',[round(v,2) for v in d],'서 있는 곳',ev("()=>[__t.G.me.x,__t.G.me.y].map(v=>+v.toFixed(2))"),'단추',tx(g,'#act'),flush=True)
        ev("()=>{__play.go(5)}"); g.wait_for_timeout(2600); snap(f'{n}b'); press(g,'#innBar button','꾸미기'); g.wait_for_timeout(1500); snap(f'{n}c'); press(g,'#deco button','다 했어요'); g.wait_for_timeout(900); ev("()=>{__play.leave()}"); g.wait_for_timeout(1300)
    print('오류',c.err[:5]); c.close()
