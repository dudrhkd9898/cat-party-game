# 이야기의 모든 문제 화면에서 나가기 단추가 글이나 그림을 가리지 않는지: 혼자 하기로 봇이 풀다가, 처음 보는 화면마다 멈춰서 재고 찍음. python3 -u co_quit4.py 800x1165 1,2,3 → shots/quit/s<너비>/
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
W,H=map(int,sys.argv[1].split('x')); L=[int(x) for x in sys.argv[2].split(',')]; D=f'/home/claude/ch1/shots/quit/s{W}/'; os.makedirs(D,exist_ok=True); src=open('/home/claude/ch1/tools/co_quit.py',encoding='utf-8').read(); i=src.index('UNDER="""'); exec(src[i:src.index('"""}"""' if False else 'return out;}"""',i)+len('return out;}"""')]); bad=[]; seen=set(); n=0
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t]); (None if v else print('   단추 없음:',s,t)); return v
ST="(()=>{const d=document.querySelector('#desk'),w=document.querySelector('#write'),q=document.querySelector('#quit'); if(d.hidden&&w.hidden) return [__t.G.scene_,'',q.hidden]; return [__t.G.scene_, d.hidden?'글씨판 '+(document.querySelector('#wPic').childElementCount?'그림 ':'')+(document.querySelector('#wHear').hidden?'':'듣기 ')+(w.classList.contains('stops')?'그만하기':''):d.className.replace(/ (pop|ok)/g,'')+' '+[...d.children].map(e=>e.className.split(' ')[0]).join(','), q.hidden];})()"
with sync_playwright() as p:
    c=Class(p,'V'+str(int(time.time())%1000000),tv=None,pads=((W,H),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','턱시도'); g.wait_for_timeout(2500)
    for ch in L:
        g.wait_for_function("[...document.querySelectorAll('#home button')].some(b=>b.innerText.includes('이야기 고르기')&&b.offsetParent)",timeout=60000); press(g,'#home button','이야기 고르기'); g.wait_for_timeout(600); g.evaluate("(n)=>document.querySelectorAll('#atlas .mp')[n].click()",ch); g.wait_for_timeout(400); press(g,'#atlas .keys button','처음부터'); g.wait_for_timeout(1500); g.wait_for_function("window.__t && __t.ch===%d && __t.G.playing && document.querySelector('#load').hidden"%ch,timeout=170000); g.evaluate("async()=>{ await import('./bot.js'); bot.on=true; bot.pause=false; }"); t0=time.time(); k=0
        while time.time()-t0<260:
            s=g.evaluate(ST)
            if s[0]=='free' and not s[1]: break
            if s[1] and (ch,s[0],s[1]) not in seen:
                seen.add((ch,s[0],s[1])); g.evaluate("void (bot.pause=true)"); g.wait_for_timeout(650); s2=g.evaluate(ST)
                if s2[1]==s[1]:
                    if s2[2]:
                        if '그만하기' not in s[1]: bad.append((ch,s[0],s[1],'단추 없음')); print('!!',bad[-1],flush=True)
                    else:
                        u=g.evaluate(UNDER); n+=1; k+=1
                        if u: bad.append((ch,s[0],s[1],u)); print('!!',bad[-1],flush=True)
                        c.snap(g,f'{D}{ch:02d}_{k:02d}_{s[0]}.png')
                g.evaluate("void (bot.pause=false)")
            g.wait_for_timeout(120)
        print(ch,'화면',k,'가지',round(time.time()-t0),'초',s[:2],c.err[:2],flush=True); g.evaluate("sessionStorage.setItem('nb-back','0'); window.__go=1"); g.reload(); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500)
    print('모두',n,'가지 · 문제',bad or '없음'); c.close()
