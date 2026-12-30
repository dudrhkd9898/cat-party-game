# 되풀이해서 새로 열리는지: 패드가 옛 챕터를 저장한 채 꺼져 있는 동안 TV가 챕터를 바꿈 → 패드를 다시 열면 몇 번 새로 열리는지 셈
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
t0=time.time(); say=lambda *a: print(round(time.time()-t0,1),*a,flush=True)
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
def pin(g,v):
    for c in v: g.click(f'.pkeys button:text-is("{c}")'); g.wait_for_timeout(40)
    g.wait_for_timeout(420)
with sync_playwright() as p:
    c=Class(p,'L'+str(int(time.time())%1000000),quick=False,pads=((390,844),),ch=1); tv,a=c.G; [ready(g) for g in c.G]
    if tv.is_visible('#hOpen'): tv.click('#hOpen')
    a.wait_for_selector('#who .new',timeout=20000); a.click('#who .new'); a.fill('#who input','영광쌤'); a.click('#who .go'); a.wait_for_timeout(150); pin(a,'1234'); pin(a,'1234'); a.wait_for_function('__t.my()>=0',timeout=20000); say('자리',a.evaluate('__t.my()')); a.wait_for_timeout(1200)
    u=a.url0; ctx=a.context; a.close(); say('패드를 닫음'); tv.wait_for_timeout(6000)
    tv.evaluate("__t.X.fresh([...__t.X.dump().filter(([k])=>/^(slot|was)\\d+$/.test(k)),['ch',5],['at',0]])" if tv.evaluate("!!__t.X") else "0"); tv.wait_for_timeout(1500); ready(tv); say('TV 챕터',tv.evaluate("__t.ch"))
    b=ctx.new_page(); n=[0]; b.on('framenavigated',lambda f: f==b.main_frame and (n.__setitem__(0,n[0]+1), say('열림',n[0]))); b.add_init_script("{ const st=window.setTimeout; window.setTimeout=(f,ms,...a)=>st(f,ms===400?900:ms,...a); /* 빠른 폰: 0.4초 뒤에 하는 저장보다 새로 열리는 것이 먼저 */ } window.__init=1; const t=setInterval(()=>{ if(window.__t){ __t.G.blind=true; clearInterval(t);} },20)"); b.goto(u); b.wait_for_timeout(int(sys.argv[1])*1000 if len(sys.argv)>1 else 25000)
    say('모두',n[0],'번 열림'); print('마지막',b.evaluate("[window.__t?.ch, document.querySelector('#pickHead')?.innerText, document.querySelector('#who')?.hidden]")); c.close()
