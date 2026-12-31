# 문제를 풀다가 나가기(quit.js): 캠핑장의 모든 문제 종류에서 단추가 글을 가리지 않는지, 누르면 물어보고 나가지는지. python3 co_quit.py 800x1165 [난이도 0|1|2] [종류,종류…] → shots/quit/
import sys; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
W,H=map(int,(A[0] if A else '800x1165').split('x')); LV=int(A[1]) if len(A)>1 else 1; D=f'/home/claude/ch1/shots/quit/{W}_{LV}/'; os.makedirs(D,exist_ok=True); [os.remove(f) for f in glob.glob(D+'*.png')]
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t]); (None if v else print('   단추 없음:',s,t)); return v
# 단추 아래에 글이나 그림이 있는지: 단추 네모와 겹치는, 글이 있는(또는 그림인) 가장 안쪽 요소
UNDER="""()=>{const q=document.querySelector('#quit'); if(q.hidden) return ['단추가 안 보임']; const r=q.getBoundingClientRect(), out=[]; const root=!document.querySelector('#desk').hidden?document.querySelector('#desk'):document.querySelector('#write'); const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT); let n; while(n=W.nextNode()){ let R=[]; if(n.nodeType===3){ if(!n.textContent.trim()) continue; const g=document.createRange(); g.selectNodeContents(n); R=[...g.getClientRects()]; } else if(/^(IMG|SVG|CANVAS|BUTTON|svg)$/.test(n.tagName)) R=[n.getBoundingClientRect()]; else continue; for(const c of R) if(c.width&&c.height&&c.left<r.right-1&&c.right>r.left+1&&c.top<r.bottom-1&&c.bottom>r.top+1){ out.push((n.tagName||'글')+':'+(n.textContent||'').trim().slice(0,20)); break; } } const d=root; const over=d.scrollHeight-d.clientHeight; for(const k of root.querySelectorAll('.kc,.cd,.clue,.wn,.th6,.tray,.zone,.oslot,.hk,.ktext')){ const R=k.getBoundingClientRect(); if(!R.width) continue; for(const e of k.querySelectorAll('svg,img,span,p,b,small')){ const q=e.getBoundingClientRect(); if(q.width&&(q.left<R.left-4||q.right>R.right+4||q.top<R.top-14||q.bottom>R.bottom+10)&&!e.closest('.vs')&&getComputedStyle(e).position!=='absolute'){ out.push('카드 밖 '+k.className+' > '+e.tagName+'.'+(e.className.baseVal??e.className)+' '+(k.textContent||'').trim().slice(0,12)); break; } } } const m=root.querySelector('.msg'); if(over>2) out.push('넘침 '+over); if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight) out.push('단추가 화면 밖'); return out;}"""
with sync_playwright() as p:
    c=Class(p,'Q'+str(int(time.time())%1000000),tv=None,pads=((W,H),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','모래'); g.wait_for_timeout(2500); ready(g); g.wait_for_timeout(1500)
    g.evaluate("(v)=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'lvfix',v:1});for(const sj of ['국','수'])__v0.add('lv',{k,sj,v});}",LV); g.wait_for_timeout(300)
    press(g,'#home button','노을 캠핑장'); g.wait_for_timeout(2500); g.wait_for_function("window.__t && __t.ch===16 && document.querySelector('#load').hidden && window.__play",timeout=170000); g.wait_for_timeout(1500); g.evaluate("__t.G.blind=true")
    K=A[2].split(',') if len(A)>2 else g.evaluate("import('./js/bank.js').then(B=>[...B.MATHS,...B.KORS])"); print(len(K),'가지',flush=True); bad=[]
    for i,sk in enumerate(K):
        g.evaluate("(sk)=>{__play.got='아직'; __play.quiz(sk);}",sk)
        try: g.wait_for_function("!document.querySelector('#desk').hidden || !document.querySelector('#write').hidden",timeout=9000)
        except Exception: bad.append((sk,'안 열림')); print('!!',sk,'안 열림'); continue
        g.wait_for_timeout(550); u=g.evaluate(UNDER); 
        if u: bad.append((sk,u)); print('!!',sk,u,flush=True)
        g.screenshot(path=f'{D}{i:02d}_{sk}.png'); g.click('#quit') if not g.evaluate("document.querySelector('#quit').hidden") else None; g.wait_for_timeout(120)
        if i==0: g.wait_for_timeout(300); g.screenshot(path=D+'ask.png')
        if not press(g,'#quitQ button','그만하기'): bad.append((sk,'묻는 창 없음')); continue
        try: g.wait_for_function("!__play.busy && document.querySelector('#desk').hidden && document.querySelector('#write').hidden && document.querySelector('#quit').hidden && document.querySelector('#quitQ').hidden",timeout=5000)
        except Exception: bad.append((sk,'안 나가짐',g.evaluate("[__play.busy,document.querySelector('#desk').hidden,document.querySelector('#write').hidden,document.querySelector('#quit').hidden]"))); print('!!',bad[-1]); break
        if g.evaluate('__play.got') is not False: bad.append((sk,'값',g.evaluate('__play.got')))
    print('문제',bad or '없음','· 오류',c.err[:3]); L=[f for f in sorted(glob.glob(D+'[0-9]*.png'))]; h=430; n=max(1,int(2300/(W*h/H+8)))
    for k in range(0,len(L),n*3):
        M=[Image.open(f).convert('RGB') for f in L[k:k+n*3]]; w=round(W*h/H); S=Image.new('RGB',(n*(w+8),((len(M)+n-1)//n)*(h+8)),'#555')
        for j,im in enumerate(M): S.paste(im.resize((w,h),Image.LANCZOS),((j%n)*(w+8)+4,(j//n)*(h+8)+4))
        S.save(D+f'sheet{k//(n*3)}.png')
    print('묶음',len(glob.glob(D+'sheet*.png'))); c.close()
