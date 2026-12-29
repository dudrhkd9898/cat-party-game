# 놀이터 읽기 문제(PICK)를 세로 패드에 하나씩 띄워 넘치는 것과 눌리는지 봄
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
src=open('/home/claude/ch1/tools/co_solo.py').read(); exec(src[src.index('def ready'):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/p36'; os.makedirs(D,exist_ok=True)
from PIL import Image
with sync_playwright() as p:
    c=Class(p,'K'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','모래'); g.wait_for_timeout(1500)
    press(g,'#home button','이야기 고르기'); g.wait_for_timeout(500); g.evaluate("document.querySelectorAll('#atlas .mp')[3].click()"); g.wait_for_timeout(400); g.evaluate("[...document.querySelectorAll('#atlas .keys button')].find(b=>b.innerText.includes('처음부터')).click()"); g.wait_for_timeout(1500); g.wait_for_function("window.__t && __t.ch===3 && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true"); g.wait_for_function('__t.G.playing',timeout=60000); g.wait_for_timeout(1500)
    F=[]; bad=0
    for k in ('aim','diary','think','about','live'):
        n=0; seen=set(); s=0
        while len(seen)<10 and s<400:
            s+=1; t=g.evaluate("async([k,s])=>{const B=await import('./js/bank.js'); return B.item(k,s).text}",[k,s])
            if t in seen: continue
            seen.add(t); r=g.evaluate("""async([k,s])=>{const B=await import('./js/bank.js'), it=B.item(k,s), h=new AbortController(); window.__h=h; window.__res=null; B.solve(it,false,h.signal,'시험').then(v=>window.__res=v===null?'null':'ok').catch(()=>{}); await new Promise(r=>setTimeout(r,700));
              const W=innerWidth,H=innerHeight,out=[]; for(const e of document.querySelectorAll('body *')){ if(!e.offsetParent||!e.innerText?.trim()||e.children.length) continue; const b=e.getBoundingClientRect(); if(b.width<1) continue; if(b.left<-1||b.right>W+1||b.top<-1||b.bottom>H+1) out.push(['밖',e.innerText.slice(0,30),b.left|0,b.top|0,b.right|0,b.bottom|0]); if(e.scrollWidth>e.clientWidth+2&&e.clientWidth) out.push(['넘침',e.innerText.slice(0,30)]); } return out.concat([...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&e.innerText?.includes(it.text.slice(0,8))).length?[]:[['글 안 보임',it.text.slice(0,12)]]); }""",[k,s])
            if r: bad+=1; print(k,t[:24],r)
            if len(F)<60 and len(seen) in (3,5,7,9): f=f'{D}/{k}{len(seen)}.png'; c.snap(g,f); F.append(f)
            g.evaluate("()=>{__h.abort()}"); g.wait_for_timeout(350)
        print(k,len(seen))
    print('이상한 것',bad,c.err[:3]); I=[Image.open(f).convert('RGB').resize((300,437),Image.LANCZOS) for f in F]; W=Image.new('RGB',(300*7,437*((len(I)+6)//7)))
    for i,m in enumerate(I): W.paste(m,(i%7*300,i//7*437))
    W.save(D+'/all.jpg',quality=88)
