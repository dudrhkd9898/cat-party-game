# 섬 둘러보기: python3 isle_shot.py 이름 [너비x높이] [그래픽 0~3] → shots/isle/. 뒤에 "x,y,w,pit,h" 를 더하면 그 자리도
import sys; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
W0,H0=map(int,(A[1] if len(A)>1 else '1400x800').split('x')); Gn=A[2] if len(A)>2 else '3'; src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+[str(W0),str(H0)]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D=f'/home/claude/ch1/shots/isle/{A[0]}_'; os.makedirs('/home/claude/ch1/shots/isle',exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'I'+str(int(time.time())%1000000),tv=None,pads=((W0,H0),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(800); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1200); ready(g); g.wait_for_timeout(800); press(g,'#home button','삼색이'); g.wait_for_selector('#home button',state='visible',timeout=60000); g.wait_for_timeout(1800); press(g,'#home button','캠핑장'); g.wait_for_timeout(1500)
    try: ready(g); g.wait_for_function('window.__play',timeout=60000)
    except Exception as e: print('막힘',c.err[:8]); c.snap(g,D+'err.png'); raise
    ev=g.evaluate; ev("async(n)=>{ const s=await import('./js/stage.js'); s.graphics(n); window.SH=s.shot; document.body.style.setProperty('--x','0'); __t.G.on=false; }",int(Gn)); A3=[q for q in A[3:] if q!='big']
    if 'big' in A: ev("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('own',{k,w:'tent3'});__v0.add('wear',{k,s:'tent',w:'tent3'});const G=__t.G,m=G.me;m.x=-1.35;m.y=-.75;}"); g.wait_for_timeout(900); ev("()=>{__play.go(6)}"); g.wait_for_timeout(2600)
    L=A3 or ['.35,.9,14.2,44,.3','-3.7,-.5,6,36,.2','0,.6,5.4,34,.3','5.2,-.6,6.4,34,.3','0,2.6,7.5,24,.6']
    for i,q in enumerate(L): x,y,w,pit,h=map(float,q.split(',')); ev("([x,y,w,pit,h])=>SH({x,y,w,min:w*.9,pit,h},{now:true})",[x,y,w,pit,h]); g.wait_for_timeout(700); c.snap(g,f'{D}{i}.png')
    print('그리기',ev("()=>{const i=__t.G.R.info.render;return [i.calls,i.triangles]}")); print('오류',c.err[:6]); c.close()
