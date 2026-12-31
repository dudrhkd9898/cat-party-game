# 셋이 함께 하다가 한 아이만 나가기: TV와 패드 셋. 나간 뒤에도 남은 둘이 막히지 않는지, TV에 알려지는지, 첫 화면의 '다시 들어가기'로 이어지는지, 다시 안 들어와도 다음 이야기에는 함께 가는지. python3 -u co_quit3.py 챕터 → shots/quit/g_*.png
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
CH=int(sys.argv[1]) if len(sys.argv)>1 else 3; D='/home/claude/ch1/shots/quit/g_'; os.makedirs(os.path.dirname(D),exist_ok=True); bad=[]; CATS=['삼색이','턱시도','하양이']
def ok(t,v,*x): print('  ' if v else '!!',t,*x,flush=True); (None if v else bad.append(t))
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t]); (None if v else print('   단추 없음:',s,t)); return v
PR="(!document.querySelector('#desk').hidden || !document.querySelector('#write').hidden)"; BOT="async()=>{ await import('./bot.js'); bot.on=true; bot.pause=false; }"
rest=lambda L,v:[g.evaluate('(v)=>{if(window.bot)bot.pause=v}',v) for g in L]      # 봇을 쉬게(시간은 흐름)
at=lambda g:g.evaluate("[__t.S.step,__t.G.scene_,!!__t.G.playing]")
with sync_playwright() as p:
    c=Class(p,'G'+str(int(time.time())%1000000),tv=(1280,720),pads=((800,1165),)*3,quick=True,ch=CH); tv=c['tv']; P=c.G[1:]; t0=time.time()
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        tv.wait_for_timeout(2000)
    P[0].wait_for_timeout(2000)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(900); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate(BOT)
    a=P[0]; me=a.evaluate('__t.my()'); nick=a.evaluate("__v0.V.kids[sessionStorage.getItem('nb-kid')].nick"); print('나갈 아이',me,nick,round(time.time()-t0),'초',flush=True)
    for _ in range(14):
        a.evaluate("void (bot.pause=false)"); a.wait_for_function(PR+" && !document.querySelector('#quit').hidden",timeout=150000,polling=15); a.evaluate("void (bot.pause=true)"); a.wait_for_timeout(2600)
        if a.evaluate(PR+" && !document.querySelector('#quit').hidden"): break
    s0=at(a); print('문제에 멈춤',s0,'TV',at(tv),flush=True); c.snap(a,D+'prob.png'); a.click('#quit'); a.wait_for_timeout(250); print('   ',a.inner_text('#quitQ').replace('\n',' | ')); c.snap(a,D+'ask.png')
    tv.evaluate("()=>{const n=document.querySelector('#news'); window.__news=[]; new MutationObserver(()=>{ if(!n.hidden) __news.push(n.innerText); }).observe(n,{childList:true,attributes:true,subtree:true}); }")
    rest(P[1:],True); press(a,'#quitQ button','나가기'); tv.wait_for_timeout(900); c.snap(tv,D+'tv.png'); ok('TV에 알려 줌',any('잠깐 나갔어요' in q for q in tv.evaluate('__news')),tv.evaluate('[...new Set(__news)]'))
    a.wait_for_timeout(1500); ready(a); a.wait_for_timeout(2500); h=a.inner_text('#pick'); ok('나간 패드: 다시 들어가기가 나옴','다시 들어가기' in h,h.replace('\n',' | ')[:200]); a.screenshot(path=D+'rest.png'); a.wait_for_timeout(3000); ok('저절로 다시 들어가지 않음',not a.evaluate('!!__t.G.playing'))
    ok('남은 아이들은 그 아이가 없는 것으로 봄',P[1].evaluate(f"import('./js/co.js').then(m=>!m.present({me}) && m.live().length===2)"))
    s1=at(tv); t1=time.time(); rest(P[1:],False)
    try: tv.wait_for_function("__t.S.step>=%d"%(s1[0]+2),timeout=170000); ok('남은 둘이 막히지 않고 두 장면을 더 감',True,s1,'→',at(tv),round(time.time()-t1),'초')
    except Exception: ok('남은 둘이 막히지 않고 두 장면을 더 감',False,s1,'→',at(tv),[at(g) for g in P[1:]])
    rest(P[1:],True); ok('쉬는 패드는 그대로',not a.evaluate('!!__t.G.playing') and '다시 들어가기' in a.inner_text('#pick'))
    press(a,'#pickGo','다시 들어가기'); a.wait_for_function('__t.G.playing',timeout=60000); a.evaluate(BOT); a.wait_for_timeout(4000); s2=at(a); ok('다시 들어가면 친구들과 같은 곳',abs(s2[0]-at(tv)[0])<=1,s2,at(tv)); ok('모두 셋으로 봄',tv.evaluate("import('./js/co.js').then(m=>m.live().length===3)")); 
    s1=at(tv); rest(P,False)
    try: tv.wait_for_function("__t.S.step>=%d"%(s1[0]+2),timeout=170000); ok('셋이 이어서 감',True,s1,'→',at(tv),'나갔던 패드',at(a))
    except Exception: ok('셋이 이어서 감',False,at(tv),[at(g) for g in P])
    rest(P,True)
    # 이번에는 나가서 안 돌아옴 → 다른 이야기(캠핑장)로 갈 때 함께 감
    b=P[1]; b.evaluate("void (bot.pause=true)"); b.click('#gear') if b.evaluate("document.querySelector('#gear').offsetParent && getComputedStyle(document.querySelector('#gear')).visibility!=='hidden' && document.querySelector('#desk').hidden && document.querySelector('#tvcard').hidden") else b.evaluate("document.querySelector('#gear').click()"); b.wait_for_timeout(300); print('   메뉴:',b.inner_text('#menu .card').replace('\n',' | ')[:200]); c.snap(b,D+'menu.png'); press(b,'#menu button','나가기'); b.wait_for_timeout(200); press(b,'#quitQ button','나가기'); b.wait_for_timeout(1500); ready(b); b.wait_for_timeout(2500); ok('메뉴로도 나가짐','다시 들어가기' in b.inner_text('#pick'))
    tv.evaluate("import('./js/bye.js').then(m=>m.campAll())"); b.wait_for_timeout(3000)
    try:
        for g in c.G: g.wait_for_function("window.__t && __t.ch===16 && __t.G.playing",timeout=90000)
        ok('모두 캠핑장으로 갈 때는 쉬던 아이도 함께 감',True)
    except Exception: ok('모두 캠핑장으로 갈 때는 쉬던 아이도 함께 감',False,[g.evaluate("[__t.ch,!!__t.G.playing,sessionStorage.getItem('nb-rest')]") for g in c.G])
    print('안 된 것',bad or '없음','· 오류',c.err[:4]); c.close()
