# 캠핑장 시험: 혼자 하기로 들어가 바깥, 모닥불, 텐트 셋, 꾸미기, 상점을 찍음. python3 co_camp.py 800x1165|1165x800 [고양이] → shots/camp/
import sys; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
W0,H0=map(int,(A[0] if A else '800x1165').split('x')); src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+[str(W0),str(H0)]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D=f'/home/claude/ch1/shots/camp/{W0}_'; os.makedirs('/home/claude/ch1/shots/camp',exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'C'+str(int(time.time())%1000000),tv=None,pads=((W0,H0),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button','삼색이'); g.wait_for_timeout(2000); press(g,'#home button','캠핑장'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(2500)
    snap=lambda n: c.snap(g,f'{D}{n}.png'); ev=g.evaluate; snap('0'); print('들어감',flush=True)
    ev("async()=>{ const s=await import('./js/stage.js'); window.SH=s.shot; SH({x:.6,y:.4,h:.3,w:13,min:9,pit:40},{now:true}); __t.G.on=false; }"); g.wait_for_timeout(300); snap('1'); ev("()=>{__t.G.on=true;SH('follow')}")
    ev("()=>{const m=__t.G.me;m.x=-.1;m.y=-1.35;}"); g.wait_for_timeout(700); print('단추',tx(g,'#act')); ev("()=>{__play.go(6)}"); g.wait_for_timeout(2600); snap('2'); ev("document.querySelector('#act').click()"); wait_free(g)
    ev("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'shop',v:1});__v0.add('coin',{k,u:'t',v:9000});}")
    for n,T in ((3,None),(4,'tent2'),(5,'tent3')):
        if T: ev("(T)=>{const k=sessionStorage.getItem('nb-kid');__v0.add('own',{k,w:T});__v0.add('wear',{k,s:'tent',w:T});}",T); g.wait_for_timeout(1300)
        ev("()=>{const m=__t.G.me;m.x=-2.85;m.y=1.3;}"); g.wait_for_timeout(900); snap(f'{n}a'); ev("()=>{__play.go(5)}"); g.wait_for_timeout(1800); snap(f'{n}b'); 
        if n==4: 
            ev("async()=>{const k=sessionStorage.getItem('nb-kid');const {GEAR}=await import('./js/gear.js');for(const q of GEAR) if(q.v) __v0.add('own',{k,w:q.id});}")
        if n==5:
            press(g,'#innBar button','꾸미기'); g.wait_for_timeout(1500); snap('6')
            for t in ('나무 침대','동그란 깔개','푹신한 소파','곰 인형','접는 탁자','버섯 램프','책장','캣타워','황금 왕좌','알전구 줄','꼬마 난로','금붕어 어항'): press(g,'#deco .gd',t); g.wait_for_timeout(420)
            g.wait_for_timeout(500); snap('7'); press(g,'#deco button','다 했어요'); g.wait_for_timeout(1500); snap('8')
            ev("()=>{const q=__play.inn.items.find(i=>i.g.lie&&i.g.id==='xb5');__play.rest({x:50+q.o.position.x,y:0-q.o.position.z,g:q.g,r:q.r})}"); g.wait_for_timeout(1500); snap('9'); ev("document.querySelector('#act').click()"); g.wait_for_timeout(600)
        ev("()=>{__play.leave()}"); g.wait_for_timeout(1300)
    ev("()=>{const m=__t.G.me;m.x=5.2;m.y=.75;}"); ev("()=>{__play.go(4)}"); g.wait_for_selector('#shop .gd',timeout=20000); g.wait_for_timeout(1500); press(g,'#shop .part_ button','텐트 물건'); g.wait_for_timeout(700); press(g,'#shop .gd','커다란 텐트'); g.wait_for_timeout(700); snap('a'); press(g,'#shop nav button','침대'); g.wait_for_timeout(500); press(g,'#shop .gd','구름 침대'); g.wait_for_timeout(600); snap('b'); press(g,'#shop button','닫기'); wait_free(g); print('오류',c.err[:5]); c.close()
