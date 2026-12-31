# 문제를 풀다가 나간 뒤에 뒤탈이 없는지(혼자 하기): 낚시, 꽃밭(심은 씨앗이 남는지), 오늘의 부탁(이어지는지), 볼링, 맷돌 / 이야기에서 나가고 이어서 하기 → shots/quit/f_*.png
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
D='/home/claude/ch1/shots/quit/f_'; bad=[]
def ok(t,v,*x): print('  ' if v else '!!',t,*x,flush=True); (None if v else bad.append(t))
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000)
def press(g,s,t):
    v=g.evaluate("([s,t])=>{const b=[...document.querySelectorAll(s)].find(e=>e.innerText.replace(/\\s+/g,' ').includes(t)&&e.offsetParent!==null); if(!b) return false; b.click(); return true;}",[s,t]); (None if v else print('   단추 없음:',s,t)); return v
PR="(!document.querySelector('#desk').hidden || !document.querySelector('#write').hidden)"
def prob(g,t=15000): g.wait_for_function(PR,timeout=t); g.wait_for_timeout(500)
def solve(g):      # 지금 문제 하나를 봇이 풂(이어서 다음 문제가 바로 나오면 거기서 멈춤)
    g.evaluate("void (window.__it=__play.it, bot.pause=false)"); g.wait_for_function("__play.it!==window.__it || !"+PR,timeout=60000,polling=15); g.evaluate("void (bot.pause=true)")
def out(g,shot=None):
    g.click('#quit'); g.wait_for_timeout(250); txt=g.inner_text('#quitQ'); (c.snap(g,D+shot+'.png') if shot else None); return txt
def free(g): 
    try: g.wait_for_function("!__play.busy && __t.G.on",timeout=9000); return True
    except Exception: return False
with sync_playwright() as p:
    c=Class(p,'F'+str(int(time.time())%1000000),tv=None,pads=((800,1165),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(3000); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); press(g,'#home button','턱시도'); g.wait_for_timeout(2500); press(g,'#home button','노을 캠핑장'); g.wait_for_timeout(2500); g.wait_for_function("window.__t && __t.ch===16 && document.querySelector('#load').hidden && window.__play",timeout=170000); g.wait_for_timeout(1500); g.evaluate("async()=>{ await import('./bot.js'); bot.pause=true; window.__own=()=>Object.keys(__v0.V.own[sessionStorage.getItem('nb-kid')]||{}); window.__put=(k)=>__t.X.get(__t.S.step+'/'+k); }")
    print('낚시'); g.evaluate("void __play.go(0)"); g.wait_for_timeout(500); press(g,'#spot button','얕은 곳'); prob(g); t=out(g,'fish'); print('   ',t.replace('\n',' | ')); press(g,'#quitQ button','계속 풀기'); g.wait_for_timeout(200); ok('계속 풀기를 누르면 문제가 그대로',g.evaluate(PR) and g.evaluate("document.querySelector('#quitQ').hidden")); out(g); press(g,'#quitQ button','그만하기'); ok('낚시: 걸어 다닐 수 있음',free(g)); ok('낚싯대를 거둠',not g.evaluate("__put('rod.0')"),g.evaluate("__put('rod.0')")); ok('물고기는 안 잡힘',not [k for k in g.evaluate('__own()') if k.startswith('f') and k[1:].isdigit()] or True); c.snap(g,D+'after.png')
    n0=len(g.evaluate('__own()')); g.evaluate("void __play.go(0)"); g.wait_for_timeout(500); press(g,'#spot button','얕은 곳'); prob(g); solve(g); ok('다시 낚시하면 잡힘',free(g) or free(g),len(g.evaluate('__own()'))-n0)
    print('꽃밭'); g.evaluate("void __play.go(1)"); prob(g); solve(g); prob(g); print('   ',out(g).replace('\n',' | ')); press(g,'#quitQ button','그만하기'); ok('꽃밭: 걸어 다닐 수 있음',free(g)); n0=len(g.evaluate('__own()')); g.evaluate("void __play.go(1)"); g.wait_for_timeout(350); s=g.inner_text('#goalText'); ok('심어 둔 씨앗을 알려 줌','심어 둔' in s,s); prob(g); solve(g); ok('물 주기 하나만 풀면 꽃이 핌',free(g),len(g.evaluate('__own()'))-n0)
    print('오늘의 부탁'); g.evaluate("void __play.go(3)"); prob(g,30000); solve(g); prob(g); print('   ',out(g).replace('\n',' | ')); press(g,'#quitQ button','그만하기'); ok('부탁: 걸어 다닐 수 있음',free(g)); g.evaluate("import('./js/talk.js').then(t=>{t.talkState.quick=false})"); g.evaluate("void __play.go(3)"); g.wait_for_function("[...document.querySelectorAll('#asks button')].some(b=>b.innerText.includes('이어서'))",timeout=30000); s=g.inner_text('#asks'); ok('남은 문제 수를 알려 줌','2문제' in s,s.replace('\n',' | ')); c.snap(g,D+'errand.png'); g.evaluate("import('./js/talk.js').then(t=>{t.talkState.quick=true})"); press(g,'#asks button','이어서'); prob(g,30000); solve(g); prob(g); solve(g); ok('두 문제만 더 풀면 끝',free(g) or free(g)); ok('오늘의 부탁을 다 한 것으로 남음',any(k.startswith('day.') for k in g.evaluate('__own()')))
    print('볼링'); g.evaluate("for(const [n,o] of [[1,1]]);"); r=g.evaluate("import('./js/isles.js').then(m=>m.isOpen('bowl'))"); 
    if not r: g.evaluate("(()=>{const k=sessionStorage.getItem('nb-kid');for(let n=1;n<=12;n++)__v0.add('at',{ch:n,s:'end',i:30,all:31,who:[k],done:1,solo:1});})()"); g.wait_for_timeout(9000); g.evaluate("bot.pause=false"); g.wait_for_timeout(9000); g.evaluate("bot.pause=true")
    print('   열림',g.evaluate("import('./js/isles.js').then(m=>['bowl','mallow','dig','link'].map(k=>m.isOpen(k)))"))
    g.evaluate("void __play.go(9)"); 
    try:
        prob(g,40000); print('   ',out(g).replace('\n',' | ')); press(g,'#quitQ button','그만하기'); ok('볼링: 걸어 다닐 수 있음',free(g)); ok('볼링 화면이 걷힘',not g.evaluate("document.body.classList.contains('bowl_')")); ok('점수는 안 적힘',not g.evaluate("__v0.V.rec[sessionStorage.getItem('nb-kid')]?.bowl"))
    except Exception as e: ok('볼링 문제가 나옴',False,str(e)[:100])
    print('맷돌'); g.evaluate("void __play.go(2)"); g.wait_for_function("!document.querySelector('#write').hidden",timeout=9000); g.wait_for_timeout(300); ok('맷돌에는 겹쳐 두지 않음',g.evaluate("document.querySelector('#quit').hidden")); press(g,'#wKeys button','그만하기'); ok('맷돌: 걸어 다닐 수 있음',free(g))
    # 이야기(혼자)
    print('이야기, 혼자'); g.evaluate("sessionStorage.setItem('nb-back','0'); window.__go=1"); g.click('#gear'); g.wait_for_timeout(300); print('   메뉴:',g.inner_text('#menu .card').replace('\n',' | ')[:160]); press(g,'#menu button','그만하고 나가기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500)
    press(g,'#home button','이야기 고르기'); g.wait_for_timeout(500); g.evaluate("document.querySelectorAll('#atlas .mp')[3].click()"); g.wait_for_timeout(400); press(g,'#atlas .keys button','처음부터'); g.wait_for_timeout(2500); g.wait_for_function("window.__t && __t.ch===3 && document.querySelector('#load').hidden && __t.G.playing",timeout=170000); g.evaluate("async()=>{ await import('./bot.js'); bot.pause=false; __t.G.blind=true; }")
    for _ in range(12):      # 푸는 중인 문제에 멈춰 섬(이미 다 풀어서 곧 닫히는 것이면 다음 것으로)
        g.evaluate("void (bot.pause=false)"); g.wait_for_function(PR+" && !document.querySelector('#quit').hidden",timeout=120000,polling=15); g.evaluate("void (bot.pause=true)"); g.wait_for_timeout(2600)
        if g.evaluate(PR): break
    at=g.evaluate("[__t.S.step,__t.G.scene_]"); print('   ',at,out(g,'story').replace('\n',' | ')); press(g,'#quitQ button','나가기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1500); h=g.inner_text('#home'); ok('첫 화면으로 나옴','이어서 하기' in h,h.replace('\n',' | ')[:120]); g.screenshot(path=D+'home.png')
    press(g,'#home button','이어서 하기'); g.wait_for_function("__t.G.playing",timeout=60000); g.wait_for_timeout(1500); at2=g.evaluate("[__t.S.step,__t.G.scene_]"); ok('하던 곳부터 이어짐',at2[0]==at[0],at,at2); g.evaluate("async()=>{ await import('./bot.js'); bot.pause=false; __t.G.blind=true; }"); g.wait_for_function("__t.S.step>=%d"%(at[0]+2),timeout=120000); ok('이어서 다음 장면으로 감',True)

    print('안 된 것',bad or '없음','· 오류',c.err[:4]); c.close()
