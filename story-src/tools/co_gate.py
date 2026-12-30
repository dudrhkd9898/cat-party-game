# 들어오는 문과 열쇠(gate.js, lock.js) 시험. 쓰는 법: python3 co_gate.py 이름  (NEW=co 또는 pub3)
#   move 문이 없던 판(oldtest/ = ba736a4)에서 넘어오기   gate 문만 있던 판(oldgate/ = 8593846)에서 넘어오기   door 허락, 돌려보내기, 열기, 닫기   sir 선생님 화면, 내보내기, 게임 끝내기, 다 꺼졌을 때
#   tv 새 컴퓨터, 저장이 지워진 TV, 새 반 열쇠   many 셋이 한꺼번에, 메뉴, 별명이 같은 기기   break 링크만 아는 사람이 프로그램을 고쳐서 뚫어 보기   flap 길을 자꾸 끊는 서버   rough 새로 열림, 끊김, 서버가 껐다 켜짐, 선생님 기기 둘이 한꺼번에
import sys, re; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
D='/home/claude/ch1/shots/gate/'; t0=time.time(); say=lambda *a: print(round(time.time()-t0),*a,flush=True); BAD=[]; NEW=os.environ.get('NEW','co')
def ok(n,v): say('됨' if v else '안 됨!!!!!!',n); v or BAD.append(n)
U='http://127.0.0.1:5500'; H="b=ws://127.0.0.1:9101,ws://127.0.0.1:9102"; G=f'{U}/{NEW}/index.html?{H}'; TE=f'{U}/{NEW}/teacher.html?{H}'
def ready(g,ms=170000): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=ms); g.evaluate("__t.G.blind=true")
def pin(g,v):
    for c in v: g.click(f'.pkeys button:text-is("{c}")'); g.wait_for_timeout(40)
    g.wait_for_timeout(420)
class B0:
    def __init__(s,p): s.b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); s.err=[]
    def ctx(s,wh=(800,1165),touch=True,js=''):      # 예전 판은 어제 한 것으로: 문이 생긴 때(vault.js 의 GATED)보다 앞이어야 쓰던 TV 로 봄
        c=s.b.new_context(viewport={'width':wh[0],'height':wh[1]},device_scale_factor=1,has_touch=touch,is_mobile=touch); c.add_init_script("if(location.pathname.includes('/oldtest/')){ const R=Date.now; Date.now=()=>R()-864e5; }"); js and c.add_init_script(js); return c
    def open(s,c,u,n):
        g=c.new_page(); g.on('pageerror',lambda e: (s.err.append((n,str(e)[:300])),print('!!',n,str(e)[:300],(getattr(e,'stack',None) or '')[:400]))); g.on('console',lambda m: print('!!',n,m.type,m.text[:300]) if (m.type=='error' and 'favicon' not in m.text and '404' not in m.text) or '문' in m.text[:3] else None); g.goto(u); return g
    def end(s): say('오류',s.err,'안 된 것',BAD); s.b.close()
def login(g,n,cat,new=True,pw='1234'):
    if new:
        g.wait_for_selector('#who .new',timeout=30000); g.wait_for_function("!document.querySelector('#who .new').disabled",timeout=30000); g.click('#who .new'); g.wait_for_timeout(250); (g.locator('.sure').count() and g.click('.sure button >> nth=0')); g.wait_for_selector('#who input'); g.fill('#who input',n); g.click('#who .go'); g.wait_for_timeout(150); pin(g,pw)
    else: g.wait_for_selector('.pkeys button',timeout=30000)
    pin(g,pw); g.wait_for_function('__t.my()>=0',timeout=20000)
    if cat and g.is_visible('#pickList'): g.click(f'#pickList button[data-n="{cat}"]'); g.wait_for_timeout(250); g.click('#pickGo')
ask=lambda g,n: (g.wait_for_selector('#porch input',timeout=20000), g.fill('#porch input',n), g.click('#porch .go'))
porch=lambda g: g.evaluate("document.querySelector('#porch').hidden ? '' : document.querySelector('#porch').innerText.replace(/\\n+/g,' ')")
isin=lambda g,ms=20000: g.wait_for_function("document.querySelector('#porch') && document.querySelector('#porch').hidden && window.__t && !__t.me.out",timeout=ms)
out=lambda g,w='',ms=40000: g.wait_for_function("w=>document.querySelector('#porch') && !document.querySelector('#porch').hidden && document.querySelector('#porch').innerText.includes(w)",arg=w,timeout=ms)
room=lambda g: g.evaluate("__t.status().room"); wake=lambda tv: (tv.is_visible('#hOpen') and tv.click('#hOpen'))
def sirqr(tv): tv.evaluate("document.querySelector('#menu').hidden=true"); tv.click('#hSir'); tv.wait_for_function("document.querySelector('#menu .qr')?.dataset.u",timeout=9000); u=tv.evaluate("document.querySelector('#menu .qr').dataset.u"); tv.evaluate("document.querySelector('#menu').hidden=true"); return u
def sirpin(s,v): s.wait_for_selector('.gate input',timeout=30000); s.fill('.gate input',v); s.click('.gate .go')
def newclass(b,wh=(1600,900)): c=b.ctx(wh,False); tv=b.open(c,G+'&new=1','tv'); ready(tv); wake(tv); return c,tv,f'{G}&r={room(tv)}'
yes=lambda g,n,how='오늘만 허락': (g.wait_for_selector(f'#calls .call:has-text("{n}")',timeout=20000), g.click(f'#calls .call:has-text("{n}") button:text-is("{how}")'))

def move(b,old='oldtest'):
    T=b.ctx((1600,900),False); A=b.ctx(); C=b.ctx(); S=b.ctx((412,892)); O=f'{U}/{old}/index.html?{H}'
    tv=b.open(T,O+('&new=1' if old=='oldgate' else ''),'옛tv'); ready(tv); r0=room(tv); wake(tv); say('예전 방',r0); s=b.open(S,f'{U}/{old}/teacher.html?{H}&r={r0}','옛선생님'); sirpin(s,'2580'); s.wait_for_selector('.grid',timeout=20000)
    P=[]
    for c,n,k in ((A,'하늘','삼색이'),(C,'별님','턱시도')):
        g=b.open(c,f'{O}&r={r0}','옛'+n); P.append(g)
        if old=='oldgate': ask(g,n); yes(tv,n,'늘 허락'); isin(g)
        ready(g); login(g,n,k)
    tv.wait_for_timeout(1500); tv.evaluate("document.querySelector('#hGo').click()")
    for g in (tv,*P): g.wait_for_function('__t.G.playing',timeout=60000)
    tv.wait_for_timeout(3500); at=tv.evaluate("[__t.X.get('ch'),__v0.V.n]"); say('예전 판에서 놂',[g.evaluate('__t.G.scene_') for g in (tv,*P)],at); [g.close() for g in (*P,tv,s)]
    # 선생님 폰: 오늘 밤에 집에서 먼저 열면(TV 는 꺼져 있음)
    s=b.open(S,f'{TE}&r={r0}','선생님'); sirpin(s,'1111'); s.wait_for_function("document.querySelector('.gate .err')?.textContent.includes('달라요')",timeout=9000); sirpin(s,'2580'); s.wait_for_selector('.kid',timeout=20000); say('선생님 폰만:',s.inner_text('#stat'),'|',s.inner_text('.card:has(.how)').replace('\n',' ')); s.screenshot(path=D+'70_local.png',full_page=True); ok('TV 가 꺼져 있어도 기록은 보임',s.locator('.kid').count()==2); s.close()
    # 새 판
    tv=b.open(T,G,'tv'); ready(tv,120000); r1=room(tv); ok(f'쓰던 TV 는 묻지 않고 열림, 방 {r0} → {r1}',tv.evaluate("!!__g0.T") and re.match(r'^z[a-z2-9]{13}$',r1)); ok('기록이 그대로 '+str(tv.evaluate("[__t.X.get('ch'),__v0.V.n]")),tv.evaluate("__v0.V.n")>=at[1]); wake(tv); tv.wait_for_timeout(600); say('TV 자리',tv.inner_text('#hSeats').replace('\n',' ')); tv.reload(); ready(tv); ok('새로 열어도 같은 방',room(tv)==r1); wake(tv)
    a=b.open(A,f'{G}&r={r0}','a옛링크'); out(a,'안 써요'); a.screenshot(path=D+'71_old.png'); ok('예전 링크: '+porch(a)[:70],True)
    a.goto(f'{G}&r={r1}'); a.wait_for_selector('#porch .names button',timeout=20000); a.click('#porch .names button:has-text("하늘")'); yes(tv,'하늘'); isin(a); ready(a); login(a,'하늘','',new=False); ok('새 QR 로 허락받고 전에 쓰던 별명으로',True); a.wait_for_timeout(1500); ok('TV 자리 '+tv.inner_text('#hSeats').replace('\n',' '),'하늘' in tv.inner_text('#hSeats'))
    s=b.open(S,sirqr(tv),'선생님'); sirpin(s,'2580'); s.wait_for_selector('.pass',timeout=30000); s.wait_for_timeout(2500); ok('선생님 폰도 이어짐: '+s.inner_text('#stat'),s.evaluate("!!__g0.T")); say(s.inner_text('.card:has(.pass)').replace('\n',' ')[:300]); s.close(); s=b.open(S,f'{TE}&r={r0}','선생님예전주소'); sirpin(s,'2580'); s.wait_for_selector('.pass',timeout=30000); ok('폰의 예전 주소로도 새 반이 열림',s.evaluate("__g0.T && true")); s.close()
    a.reload(); ready(a); ok('패드는 새로 열어도 그대로',a.evaluate("document.querySelector('#porch').hidden && !__t.me.out")); a.close(); a=b.open(A,G,'a주소만'); isin(a,60000); ok('아이 기기로 주소만 열면 패드로',a.evaluate("__t.me.role")=='pad'); b.end()

def door(b):
    T,tv,L=newclass(b); a=b.open(b.ctx(),L,'a'); ask(a,'하늘'); tv.wait_for_selector('#calls .call',timeout=15000); a.wait_for_function("document.querySelector('.tagme i')",timeout=9000); no=a.inner_text('.tagme i'); tv.wait_for_timeout(300); a.screenshot(path=D+'2_wait.png'); tv.screenshot(path=D+'3_tv_call.png'); ok(f'패드의 번호 {no} = TV: '+tv.inner_text('#calls').replace('\n',' '),no in tv.inner_text('#calls'))
    x=b.open(b.ctx((390,844)),L,'x'); ask(x,'지나가'); tv.wait_for_function("document.querySelectorAll('#calls .call').length===2",timeout=15000); ok('문밖의 기기에는 기록도 열쇠도 없음 '+str(x.evaluate("[__v0.V.n,__g0.ck]")),x.evaluate("__v0.V.n===0 && !__g0.ck")); yes(tv,'지나가','돌려보내기'); out(x,'지금은 들어올 수 없어요',15000); ok('돌려보내짐',True)
    t1=time.time(); yes(tv,'하늘'); isin(a); say('허락하고 문이 열리기까지',round(time.time()-t1,1),'초'); ready(a); login(a,'하늘','삼색이'); c=b.open(b.ctx(),L,'c'); ask(c,'별님'); yes(tv,'별님','늘 허락'); isin(c); ready(c); login(c,'별님','턱시도'); tv.wait_for_timeout(1500); ok('TV 자리 '+tv.inner_text('#hSeats').replace('\n',' '),all(n in tv.inner_text('#hSeats') for n in ('하늘','별님')))
    t1=time.time(); a.reload(); ready(a); ok(f'새로 열어도 다시 묻지 않음({round(time.time()-t1)}초)',a.evaluate("document.querySelector('#porch').hidden && !__t.me.out")); a.wait_for_function('__t.my()>=0',timeout=20000)
    tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in (tv,a,c)]; tv.wait_for_timeout(6000); say('바로 가는 길',[g.evaluate("__t.status().peers.map(p=>p.role+(p.direct?' 바로':' 돌아'))") for g in (tv,a,c)])
    # 놀이 중에 한 기기를 내보냄 → 열쇠가 바뀌고, 남은 기기는 그대로 이어짐
    k0=tv.evaluate("__g0.ck.id"); dv=a.evaluate("__t.me.dv"); tv.evaluate("dv=>__g0.remove(dv)",dv); c.wait_for_function("k=>__g0.ck.id!==k",arg=k0,timeout=9000); t1=time.time(); ok('반 열쇠가 바뀌고 남은 패드도 받음',c.evaluate("__g0.ck.id")==tv.evaluate("__g0.ck.id")); out(a,''); ok('내보낸 패드는 문 앞으로, 새 열쇠는 없음 '+str(a.evaluate("__g0.ck")),not a.evaluate("__g0.ck"))
    c.wait_for_function("__t.status().peers.some(p=>p.role==='tv'&&p.on&&p.direct)",timeout=20000); say('남은 패드가 TV 와 바로 가는 길을 다시 잇기까지',round(time.time()-t1,1),'초'); ok('남은 패드는 놀이가 그대로',c.evaluate("__t.G.playing && document.querySelector('#porch').hidden"))
    # 열어 두기 → 묻지 않고 들어옴 → 다시 허락 받기: 안에 있던 기기는 그대로
    tv.evaluate("__g0.setMode('open')"); isin(a); isin(x); ok('열어 두면 모두 묻지 않고 들어옴',True); ready(a); ready(x); k1=tv.evaluate("__g0.ck.id"); tv.wait_for_timeout(2500); tv.evaluate("__g0.setMode('ask')"); tv.wait_for_timeout(5000); ok('다시 허락 받기: 안에 있던 기기는 그대로, 열쇠는 바뀜 '+str([k1,tv.evaluate("__g0.ck.id")]),all(not g.evaluate("__t.me.out") and g.evaluate("__g0.ck.id")==tv.evaluate("__g0.ck.id") for g in (a,c,x)) and k1!=tv.evaluate("__g0.ck.id"))
    tv.evaluate("__g0.setMode('shut')"); [out(g,'문이 닫혀') for g in (a,c,x)]; ok('닫아 두면 모두 나감',all(not g.evaluate("__g0.ck") for g in (a,c,x))); a.screenshot(path=D+'9_shut.png'); tv.evaluate("__g0.setMode('ask')"); [isin(g) for g in (a,c,x)]; ok('다시 열면 저절로 들어옴',True); ready(c); c.wait_for_function('__t.G.playing',timeout=60000); ok('하던 이야기로 다시',True); b.end()

def sir(b):
    T,tv,L=newclass(b,(1280,720)); S=b.ctx((412,892)); u=sirqr(tv); s=b.open(S,u,'선생님'); s.wait_for_selector('.gate input',timeout=30000); say('처음:',s.inner_text('#main').replace('\n',' ')); sirpin(s,'2580'); s.wait_for_selector('.pass',timeout=30000); s.wait_for_timeout(2600); s.screenshot(path=D+'25_teacher.png',full_page=True); ok('비밀번호를 정하고 선생님 기기가 됨',s.evaluate("!!__g0.T") and tv.evaluate("!!__g0.D.get('pin')")); ok('네모 그림의 코드가 주소에 남지 않음 '+s.url[-30:],'#' not in s.url)
    # 코드 없이, 틀린 비밀번호로
    y=b.open(b.ctx((412,892)),u.split('#')[0],'코드없이'); y.wait_for_function("document.querySelector('#main').innerText.includes('교실 TV에서 열어')",timeout=20000); ok('코드 없이는 선생님 화면이 안 열림',not y.evaluate("__g0.T")); y.close(); y=b.open(b.ctx((412,892)),sirqr(tv),'아이가찍음'); 
    for k in range(5): sirpin(y,'%04d'%k); y.wait_for_function("document.querySelector('.gate .err')?.textContent.includes('달라요') || document.querySelector('.gate h2').textContent.includes('다시 찍어')",timeout=15000)
    say('다섯 번 틀림:',y.inner_text('#main').replace('\n',' ')); ok('비밀번호를 모르면 선생님 기기가 못 됨, 받은 기록 '+str(y.evaluate("__v0.V.n")),not y.evaluate("__g0.T") and y.evaluate("__v0.V.n")==0); y.close()
    A=b.ctx(); a=b.open(A,L,'a'); ask(a,'토리'); s.wait_for_selector('#calls .call',timeout=15000); s.evaluate("scrollTo(0,900)"); s.wait_for_timeout(300); s.screenshot(path=D+'26_teacher_call.png'); yes(s,'토리','늘 허락'); isin(a); ready(a); login(a,'토리','하양이'); X_=b.ctx(); x=b.open(X_,L,'x'); ask(x,'별님'); yes(tv,'별님'); isin(x); ready(x); s.wait_for_timeout(3500); say('문 카드:',s.inner_text('.card:has(.pass)').replace('\n',' ')); s.evaluate("scrollTo(0,0)")
    # TV 에서는 허락하지 못하게
    s.click('text=TV에서는 허락하지 못하게 하기'); tv.wait_for_function("document.querySelector('#hGate').innerText.includes('선생님 화면에서')",timeout=15000); ok('TV 의 문 단추가 사라짐',tv.locator('#hGate button').count()==0); s.click('text=TV에서도 허락할 수 있게 하기'); tv.wait_for_function("document.querySelectorAll('#hGate button').length===3",timeout=15000)
    # 비밀번호 바꾸기, 선생님 기기 더하기
    s.click('text=선생님 비밀번호 바꾸기'); s.wait_for_timeout(300); s.fill('.card:has(.pass) input','7777'); s.click('.card:has(.pass) button:text-is("바꾸기")'); s.wait_for_timeout(900); s.click('text=선생님 기기 더하기'); s.wait_for_function("document.querySelector('.card:has(.pass) .qr')?.dataset.u",timeout=9000); u2=s.evaluate("document.querySelector('.card:has(.pass) .qr').dataset.u"); z=b.open(b.ctx((1000,900),False),u2,'컴퓨터'); sirpin(z,'2580'); z.wait_for_function("document.querySelector('.gate .err')?.textContent.includes('달라요')",timeout=15000); sirpin(z,'7777'); z.wait_for_selector('.pass',timeout=30000); ok('폰이 준 링크와 새 비밀번호로 컴퓨터도 선생님 기기가 됨',True); zdv=z.evaluate("__g0.T && true"); z.screenshot(path=D+'28_pc.png',full_page=True)
    # 선생님 기기도 내보냄
    s.wait_for_timeout(2800); s.evaluate("document.activeElement?.blur?.()"); s.click('.pass li:has-text("선생님 기기"):has-text("컴퓨터") button:text-is("내보내기")'); s.wait_for_timeout(250); s.click('.pass button:text-is("한 번 더")'); z.wait_for_function("!__g0.T",timeout=15000); ok('내보낸 컴퓨터에서 선생님 열쇠가 지워짐',True); z.close()
    # 게임 끝내기
    k0=tv.evaluate("__g0.ck.id"); s.evaluate("[...document.querySelectorAll('button')].find(q=>q.textContent==='게임 끝내기').click()"); s.wait_for_timeout(300); s.evaluate("[...document.querySelectorAll('button')].find(q=>q.textContent.startsWith('한 번 더')).click()"); a.wait_for_url('**/bye.html',timeout=30000); x.wait_for_function("location.pathname.endsWith('bye.html') || (document.querySelector('#porch') && !document.querySelector('#porch').hidden)",timeout=40000); tv.wait_for_timeout(1500); ok('끝내면 반 열쇠가 바뀜',tv.evaluate("__g0.ck.id")!=k0); x.goto(L); out(x,''); ok('오늘만 허락한 패드는 다시 물어봐야 함: '+porch(x)[:50],True); a.goto(L); isin(a,60000); ready(a); ok('늘 허락한 패드는 그대로',True)
    s.wait_for_timeout(3000); s.click('.pass li:has-text("토리") button:text-is("내보내기")'); s.wait_for_timeout(250); s.click('.pass li:has-text("토리") button:text-is("한 번 더")'); out(a,''); ok('내보내면 문 앞으로',True); x.evaluate("sessionStorage.setItem('nb-solo','1')"); x.goto(L); out(x,''); ok('혼자 하기도 허락이 있어야 함',True); x.evaluate("sessionStorage.setItem('nb-solo','')")
    # 선생님 기기가 모두 꺼져 있을 때
    s.click('.gk button:text-is("열어 두기")'); s.wait_for_timeout(1800); s.close(); tv.close(); a.close(); x.close(); time.sleep(6); n=b.open(b.ctx(),L,'새기기'); t1=time.time(); isin(n,30000); ok(f'열어 두고 다 끈 뒤에도 새 기기가 들어옴({round(time.time()-t1,1)}초)',n.evaluate("__g0.mode()")=='open'); n.close()
    tv=b.open(T,G,'tv'); ready(tv); wake(tv); ok('TV 도 폰에서 연 것을 앎',tv.evaluate("__g0.mode()")=='open'); tv.click('#hGate button:text-is("허락 받기")'); C=b.ctx(); c=b.open(C,L,'c'); ask(c,'누리'); yes(tv,'누리','늘 허락'); isin(c); ready(c); login(c,'누리','크림이'); c.close(); tv.wait_for_timeout(2500); tv.close(); time.sleep(6); c=b.open(C,L,'c혼자'); isin(c,30000); ok('늘 허락한 기기는 선생님 기기가 꺼져 있어도 들어옴',True); n=b.open(b.ctx(),L,'새기기2'); ask(n,'나그네'); n.wait_for_timeout(4500); n.screenshot(path=D+'30_wait_off.png'); ok('처음 온 기기는 기다림: '+porch(n)[:80],n.evaluate("__t.me.out") and '꺼져 있어요' in porch(n)); n.close(); c.close()
    # 시계가 하루 빠른 패드
    k=b.open(b.ctx(js="{ const R=Date, d=864e5; R.now=()=>performance.timeOrigin+performance.now()+d; }"),L,'시계'); ask(k,'시계'); tv=b.open(T,G,'tv'); ready(tv); yes(tv,'시계'); isin(k); ready(k); k.wait_for_timeout(3500); ok('시계가 하루 빠른 패드도 오늘만 허락됨',not k.evaluate("__t.me.out")); k.reload(); ready(k); ok('새로 열어도',k.evaluate("document.querySelector('#porch').hidden")); b.end()

def tv_(b):
    # 새 컴퓨터를 선생님 폰으로
    T,tv,L=newclass(b,(1280,720)); S=b.ctx((412,892)); s=b.open(S,sirqr(tv),'선생님'); sirpin(s,'2580'); s.wait_for_selector('.pass',timeout=30000); s.close(); a=b.open(b.ctx(),L,'a'); ask(a,'하늘'); yes(tv,'하늘','늘 허락'); isin(a); ready(a); login(a,'하늘','삼색이'); tv.wait_for_timeout(1500); r=room(tv); tv.close()
    N=b.ctx((1280,720),False); n=b.open(N,G,'새컴퓨터'); n.wait_for_function("document.querySelector('.booth .qr')?.dataset.u",timeout=20000); n.wait_for_timeout(400); n.screenshot(path=D+'22_booth.png'); say('처음 여는 컴퓨터:',porch(n)); ok('새 반을 만드는 단추가 없음',n.locator('#porch button').count()==0); u=n.evaluate("document.querySelector('.booth .qr').dataset.u")
    z=b.open(b.ctx((412,892)),G,'폰'); z.wait_for_selector('#porch:not([hidden])',timeout=20000); z.wait_for_timeout(500); ok('폰으로 주소만 열면: '+porch(z),z.locator('#porch button').count()==0 and z.locator('.booth').count()==0); z.screenshot(path=D+'20_lost.png'); z.close()
    k=b.open(b.ctx((412,892)),u,'아이폰'); k.wait_for_function("document.querySelector('#main').innerText.includes('아직 선생님 기기가 아니')",timeout=20000); ok('선생님 기기가 아닌 폰으로 찍으면 안 됨',True); k.close()
    s=b.open(S,u,'선생님'); sirpin(s,'2580'); s.wait_for_selector('text=네, TV로 써요',timeout=30000); s.screenshot(path=D+'29_gift.png'); s.click('text=네, TV로 써요'); n.wait_for_function("window.__t && document.querySelector('#load').hidden && document.querySelector('#porch').hidden",timeout=90000); ok('새 컴퓨터가 우리 반 TV 가 됨',room(n)==r and n.evaluate("__t.me.role")=='tv' and n.evaluate("!!__g0.T")); n.wait_for_timeout(2500); ok('기록도 옮겨 옴 '+str(n.evaluate("Object.values(__v0.V.kids).map(k=>k.nick)")),'하늘' in n.evaluate("Object.values(__v0.V.kids).map(k=>k.nick)")); n.close(); s.close()
    # 문이 없던 판을 쓰던 반: TV 의 저장이 모두 지워짐 → 쓰던 선생님 폰으로
    T2=b.ctx((1280,720),False); S2=b.ctx((412,892)); o=b.open(T2,f'{U}/oldtest/index.html?{H}','옛tv'); ready(o); q=b.open(S2,f'{U}/oldtest/teacher.html?{H}&r={room(o)}','옛선생님'); sirpin(q,'2580'); q.wait_for_selector('.grid',timeout=20000); q.close(); o.close(); n=b.open(b.ctx((1280,720),False),G,'지워진TV'); n.wait_for_function("document.querySelector('.booth .qr')?.dataset.u",timeout=20000); u=n.evaluate("document.querySelector('.booth .qr').dataset.u"); q=b.open(S2,u,'선생님'); sirpin(q,'2580'); q.click('text=네, TV로 써요',timeout=30000); n.wait_for_function("window.__t && document.querySelector('#load').hidden && document.querySelector('#porch').hidden",timeout=90000); ok('저장이 지워진 TV 도 쓰던 선생님 폰으로 열림',n.evaluate("!!__g0.T")); n.close(); q.close()
    # 패드로도 써 본 적이 있는 예전 TV: 비밀번호로 확인
    o=b.open(T2,f'{U}/oldtest/index.html?{H}','옛tv'); ready(o); o.evaluate("localStorage.setItem('nb-kid-last','abc')"); o.wait_for_timeout(1200); o.close(); n=b.open(T2,G,'tv비밀번호'); n.wait_for_selector('#porch input',timeout=30000); n.wait_for_timeout(300); n.screenshot(path=D+'50_tvpin.png'); n.fill('#porch input','1234'); n.keyboard.press('Enter'); n.wait_for_function("document.querySelector('#porch .err').textContent.includes('달라요')",timeout=9000); n.fill('#porch input','2580'); n.keyboard.press('Enter'); ready(n); ok('비밀번호를 맞히면 이어짐',n.evaluate("!!__g0.T")); n.close()
    # 새 반 열쇠 링크
    key=open('/home/claude/keys/make.txt').read().split()[0]; M=b.ctx((1280,720),False); n=b.open(M,G+'#make=wrongwrongwrongwrongwron','엉뚱한열쇠'); out(n,'허락이 있어야',20000); ok('엉뚱한 열쇠로는 새 반이 안 됨',not n.evaluate("__g0.T")); n.close(); n=b.open(M,G+'#make='+key,'새반'); ready(n); r1=room(n); ok('선생님께 드린 열쇠로는 새 반이 열림, 주소에서 열쇠가 지워짐',n.evaluate("!!__g0.T") and '#' not in n.url); n.close(); n=b.open(M,G+'#make='+key,'새반또'); ready(n); ok('또 열어도 같은 반',room(n)==r1); b.end()

def many(b):
    T,tv,L=newclass(b); P=[b.open(b.ctx(),L,'p%d'%i) for i in range(3)]; [ask(g,n) for g,n in zip(P,('하늘','별님','토리'))]; tv.wait_for_function("document.querySelectorAll('#calls .call').length===3",timeout=20000); tv.wait_for_timeout(600); tv.screenshot(path=D+'40_three.png'); tv.set_viewport_size({'width':1280,'height':720}); tv.wait_for_timeout(300); tv.screenshot(path=D+'41_three720.png'); tv.set_viewport_size({'width':1600,'height':900}); tv.click('#calls .all'); [isin(g) for g in P]; ok('셋 모두 한 번에 허락',True); [ready(g) for g in P]
    q=[b.open(b.ctx(),L,'같은별명%d'%i) for i in range(2)]; [ask(g,'구름') for g in q]; tv.wait_for_function("document.querySelectorAll('#calls .call').length===2",timeout=20000); q[0].wait_for_function("document.querySelector('.tagme i')",timeout=9000); tv.wait_for_timeout(700); tv.screenshot(path=D+'47_twin.png'); no=q[0].inner_text('.tagme i'); say('별명이 같은 두 기기:',tv.inner_text('#calls').replace('\n',' ')); ok('모두 허락 단추가 없음',tv.locator('#calls .all').count()==0); yes(tv,no+' '); isin(q[0]); ok('번호로 골라 허락',q[1].evaluate("__t.me.out")); q[1].close()
    for g,n,k in zip(P,('하늘','별님','토리'),('삼색이','턱시도','하양이')): login(g,n,k)
    tv.wait_for_timeout(1500); tv.evaluate("document.querySelector('#gear').hidden=false; document.querySelector('#gear').click()"); tv.wait_for_timeout(300); tv.click('text=패드 네모 그림'); tv.wait_for_timeout(700); tv.screenshot(path=D+'42_qr.png'); tv.evaluate("document.querySelector('#menu').hidden=true; document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in (tv,*P)]; tv.wait_for_timeout(5000); ok('셋이 함께 시작함 '+str([g.evaluate('__t.G.scene_') for g in (tv,*P)]),len({g.evaluate('__t.G.scene_') for g in (tv,*P)})==1); ok('기록이 모두 같음',len({g.evaluate("JSON.stringify(Object.keys(__v0.V.kids).sort())") for g in (tv,*P)})==1); b.end()

def hack(b):
    """링크만 아는 사람이 프로그램을 고쳐서 하는 일들"""
    T,tv,L=newclass(b,(1280,720)); A=b.ctx(); a=b.open(A,L,'a'); ask(a,'하늘'); yes(tv,'하늘','늘 허락'); isin(a); ready(a); login(a,'하늘','삼색이'); C=b.ctx(); c=b.open(C,L,'c'); ask(c,'별님'); yes(tv,'별님'); isin(c); ready(c); login(c,'별님','턱시도'); r=room(tv)
    H_=b.ctx((1000,700),False); m=H_.new_page(); m.goto(f'{U}/{NEW}/bye.html'); m.add_script_tag(content=open('/home/claude/ch1/tools/co_hack.js',encoding='utf-8').read()); m.evaluate("([u,r])=>spy(u,r).then(()=>1)",['ws://127.0.0.1:9101',r])
    say('엿듣기 시작'); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in (tv,a,c)]; x=b.open(b.ctx(),L,'x'); ask(x,'구경꾼'); tv.wait_for_selector('#calls .call',timeout=15000); tv.evaluate("__v0.add('set',{s:'perday',v:33})"); tv.wait_for_timeout(9000)
    # 1 엿듣기: 서버에 오가는 모든 것을 받아, 링크로 만들 수 있는 열쇠를 모두 넣어 봄
    q=m.evaluate("""async()=>{ const R={모두:S.got.length,문의모습:0,두드리기:0,반의것:0,반의것을_연_수:0,길:Object.keys(S.topics).length}; let plain=''; for(const g of S.got){ let o=null; for(const k in S.KEYS) o??=await S.open(g.u,S.KEYS[k]); if(g.to===S.door+'/door'){ R.문의모습++; S.doc=o; S.first??=o; plain+=JSON.stringify(o); } else if(g.to===S.door){ R.두드리기++; plain+=JSON.stringify(o);} else { S.cls=g.to; R.반의것++; if(o) R.반의것을_연_수++; } } R.글=plain.length; S.plain=plain; return R; }"""); say('엿듣기',q); ok('반에서 오간 것은 하나도 못 엶',q['반의것']>5 and q['반의것을_연_수']==0)
    ok('문의 모습에 반 열쇠도, 아이들 별명도 없음',m.evaluate("([k,n])=>!S.plain.includes(k)&&!n.some(x=>S.plain.includes(x))",[tv.evaluate("__g0.ck.k"),['하늘','별님']])); ok('선생님 열쇠도 없음',not m.evaluate("k=>S.plain.includes(k)",tv.evaluate("__g0.T.d")))
    # 2 끼어들기: 반의 길에 가짜와, 엿들은 것을 그대로 다시 보냄
    n0=tv.evaluate("[__t.status().peers.length,Object.keys(__v0.V.kids).length,__t.X.get('ch')]"); m.evaluate("""async()=>{ for(const k in S.KEYS){ S.pub(S.cls,await S.seal({k:'h',r:'pad',i:'hacker',j:'1',n:1,dv:'x',u:true,ep:9,c:1,m:1,t:1},S.KEYS[k])); S.pub(S.cls,await S.seal({k:'s',ep:99,e:[['ch',9,9999,'hacker']],i:'hacker',j:'1',n:2},S.KEYS[k])); S.pub(S.cls,await S.seal({k:'ve',dv:'zz',ev:[[1,Date.now(),'kid',{id:'hack',nick:'해커',pin:''}]],i:'hacker',j:'1',n:3},S.KEYS[k])); } for(const g of S.got.filter(g=>g.to===S.cls).slice(0,60)) S.pub(S.cls,g.u); }"""); tv.wait_for_timeout(2500); n1=tv.evaluate("[__t.status().peers.length,Object.keys(__v0.V.kids).length,__t.X.get('ch')]"); ok(f'반에 끼어들지 못함 {n0} → {n1}',n0==n1 and all(g.evaluate("__t.G.playing") for g in (tv,a,c)))
    # 3 가짜 문: 문의 모습을 고쳐서 서버에 남김
    m.evaluate(r"""async()=>{ const K=S.KEYS.porch, D=S.door+'/door', d=S.doc, b=JSON.parse(d.b), P=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']), j=await crypto.subtle.exportKey('jwk',P.privateKey), b6=(u)=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''), sg=async(t)=>b6(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},P.privateKey,new TextEncoder().encode(t)));
      const fake=[ {k:'door',b:JSON.stringify({...b,m:'open',n:b.n+1e9}),g:d.g}, {k:'door',b:JSON.stringify({...b,m:'shut',n:b.n+1e9,w:{}}),g:d.g} ]; { const t=JSON.stringify({...b,m:'shut',n:b.n+1e9,w:{},sp:j.x+'.'+j.y}); fake.push({k:'door',b:t,g:await sg(t)}); } { const t=JSON.stringify({...b,m:'shut',n:b.n+1e9,w:{}}); fake.push({k:'door',b:t,g:await sg(t)}); } fake.push({k:'door',e:[['m','open',Date.now()+1e9]]},S.first,{k:'gift',sp:'x',x:'y'}); for(const f of fake) S.pub(D,await S.seal(f,K),true); S.pub(D,crypto.getRandomValues(new Uint8Array(300)),true); }"""); tv.wait_for_timeout(5000)
    ok('가짜 문에 속지 않음 '+str([g.evaluate("[__g0.mode(),__t.me.out]") for g in (tv,a,c,x)]),all(g.evaluate("__g0.mode()")=='ask' for g in (tv,a,c,x)) and not any(g.evaluate("__t.me.out") for g in (tv,a,c)) and x.evaluate("__t.me.out")); y=b.open(b.ctx(),L,'y'); y.wait_for_timeout(5000); ok('가짜가 남아 있어도 새 기기는 문밖 '+porch(y)[:40],y.evaluate("__t.me.out && __g0.mode()==='ask'")); y.close()
    # 4 프로그램을 고친 기기: '들어와도 된다'고 스스로 말하게 함
    Z=b.ctx(); fix=lambda s: s.replace("export const may = () => FREE ||","export const may = () => true ||").replace("export const inside = () => FREE ||","export const inside = () => true ||").replace("await setClass(K.un64(ck.k)); } me.out = false;","if (ck) await setClass(K.un64(ck.k)); } me.out = false;"); n=[0]
    def rt(route):
        t=open(route.request.url.split('5500')[1].split('?')[0].replace('/'+NEW,'/home/claude/ch1/'+NEW,1),encoding='utf-8').read(); u=fix(t); n[0]+=u!=t; route.fulfill(body=u,content_type='text/javascript')
    Z.route('**/js/gate.js',rt); z=b.open(Z,L,'고친기기'); ready(z,60000); z.wait_for_timeout(9000); ok(f'고친 프로그램(고친 곳 {n[0]})으로 들어가도 아무도 없고 기록도 없음 '+str(z.evaluate("[__t.status().peers.length,__v0.V.n,Object.keys(__v0.V.kids).length]")),n[0]==1 and z.evaluate("__t.status().peers.length===0&&__v0.V.n===0")); ok('교실에서는 그 기기가 보이지 않음',tv.evaluate("__t.status().peers.length")==n1[0]); z.close()
    # 5 내보낸 기기가 프로그램을 고쳐서 옛 열쇠로 계속 엿들음
    k=c.evaluate("__g0.ck.k"); cid=c.evaluate("__t.me.id"); dv=c.evaluate("__t.me.dv"); tv.evaluate("dv=>__g0.remove(dv)",dv); a.wait_for_function("k=>__g0.ck.k!==k",arg=k,timeout=9000); tv.wait_for_timeout(1500); t1=m.evaluate("performance.now()"); tv.evaluate("__v0.add('set',{s:'perday',v:44})"); tv.wait_for_timeout(5000); q=m.evaluate("""async([k,t,me])=>{ const un=(s)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)), h=new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array([...new TextEncoder().encode('nyangbong class '),...un(k)]))), K=await crypto.subtle.importKey('raw',h,'AES-GCM',false,['decrypt']); let before=0,after=0,all=0; for(const g of S.got){ if(g.to===S.door||g.to===S.door+'/door') continue; const o=await S.open(g.u,K); if(g.at<t){ if(o) before++; } else { all++; if(o&&o.i!==me) after++; } } return {before,after,all}; }""",[k,t1,cid]); ok('내보낸 기기의 옛 열쇠로는 그 뒤에 남들이 하는 말을 못 엶 '+str(q),q['before']>0 and q['all']>0 and q['after']==0)
    # 6 허락한 패드가 문을 열어 보려 함
    a.evaluate("__g0.setMode('open')"); a.evaluate("__g0.allow(%r,'always')"%dv); a.wait_for_timeout(1500); ok('허락한 패드도 문은 못 바꿈',tv.evaluate("__g0.mode()")=='ask' and not a.evaluate("__g0.T")); b.end()


def rough(b):
    """거친 상황: 이야기가 바뀌어 모두 새로 열림, 인터넷이 끊긴 사이 열쇠가 바뀜, 서버가 껐다 켜짐, 선생님 기기 둘이 한꺼번에 누름"""
    import subprocess, signal
    T,tv,L=newclass(b,(1280,720)); s=b.open(b.ctx((412,892)),sirqr(tv),'선생님'); sirpin(s,'2580'); s.wait_for_selector('.pass',timeout=30000); P=[]
    for n,k in (('하늘','삼색이'),('별님','턱시도'),('토리','하양이')): g=b.open(b.ctx(),L,n); ask(g,n); yes(tv,n); isin(g); ready(g); login(g,n,k); P.append(g)
    A=[tv,*P]; tv.wait_for_timeout(1500); tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in A]; [g.evaluate("window.__saw=0; setInterval(()=>{ if(!document.querySelector('#porch').hidden) window.__saw++; },50)") for g in P]
    same=lambda ms=15000: tv.wait_for_function("__t.status().peers.filter(p=>p.on&&p.role==='pad').length===3",timeout=ms)
    # 이야기 바꾸기: 모두 새로 열림
    for ch in (16,2):
        t1=time.time(); tv.evaluate("n=>__t.toChapter(n)",ch); [g.wait_for_function("n=>window.__t&&__t.ch===n&&document.querySelector('#load').hidden&&document.querySelector('#porch').hidden",arg=ch,timeout=90000) for g in A]; [g.evaluate("__t.G.blind=true") for g in A]; same(20000); ok(f'{ch}번으로 모두 옮겨 감, 다시 이어지기까지 {round(time.time()-t1,1)}초, 문 앞 화면은 안 나옴',all(g.evaluate("!__t.me.out") for g in P))
    if not tv.evaluate("__t.G.playing"): tv.evaluate("document.querySelector('#hGo').click()"); [g.wait_for_function('__t.G.playing',timeout=60000) for g in A]
    # 한 패드의 인터넷이 끊긴 사이에 열쇠가 바뀜
    x=b.open(b.ctx(),L,'손님'); ask(x,'손님'); yes(tv,'손님'); isin(x); dx=x.evaluate("__t.me.dv"); p0=P[0]; p0.context.set_offline(True); p0.evaluate("()=>1"); tv.wait_for_timeout(1500); tv.evaluate("dv=>__g0.remove(dv)",dx); tv.wait_for_timeout(9000); k=tv.evaluate("__g0.ck.id"); ok('끊긴 패드는 옛 열쇠',p0.evaluate("__g0.ck.id")!=k); p0.context.set_offline(False); t1=time.time(); p0.wait_for_function("k=>__g0.ck?.id===k",arg=k,timeout=40000); same(40000); ok(f'다시 이어지면 새 열쇠를 받아 옴({round(time.time()-t1,1)}초)',p0.evaluate("document.querySelector('#porch').hidden && __t.G.playing")); x.close()
    # 서버가 껐다 켜짐(남겨 둔 글이 모두 사라짐)
    subprocess.run("pkill -f 'node broker.cjs'",shell=True); time.sleep(4); subprocess.run('bash /home/claude/ch1/tools/up.sh',shell=True); t1=time.time(); tv.wait_for_timeout(9000); same(40000); y=b.open(b.ctx(),L,'새기기'); ask(y,'누리'); tv.wait_for_selector('#calls .call:has-text("누리")',timeout=30000); ok('서버가 껐다 켜져도 놀이가 이어지고, 새 기기가 물어볼 수 있음',all(g.evaluate("__t.G.playing && !__t.me.out") for g in P))
    # 둘이 한꺼번에: TV 는 허락, 폰은 돌려보내기와 내보내기
    dy=y.evaluate("__t.me.dv"); d2=P[2].evaluate("__t.me.dv"); tv.evaluate("document.querySelector('#calls button').click()"); s.evaluate("d=>__g0.remove(d)",d2); tv.wait_for_timeout(4000); ok('두 선생님 기기의 열쇠와 문이 같아짐 '+str([tv.evaluate("__g0.ck.id"),s.evaluate("__g0.ck.id")]),tv.evaluate("__g0.ck.id")==s.evaluate("__g0.ck.id") and tv.evaluate("JSON.stringify([...__g0.D].sort())")==s.evaluate("JSON.stringify([...__g0.D].sort())")); isin(y); out(P[2],''); ok('허락한 기기는 들어오고 내보낸 기기는 나감',True); tv.wait_for_timeout(2500); ok('나머지 둘은 그대로',all(g.evaluate("__t.G.playing && !__t.me.out && __g0.ck.id")==tv.evaluate("__g0.ck.id") for g in P[:2])); b.end()

def flap(b):
    """나쁜 서버: 9103 은 남겨 두는 글을 받으면 길을 끊는 서버, 9104 는 글을 올릴 때마다 길이 끊기는 와이파이(linktest/broker2.cjs)"""
    import urllib.request, json, subprocess
    ask5=lambda q: json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open('http://127.0.0.1:9105'+q).read())
    try: ask5('/x')
    except Exception: subprocess.Popen('cd /home/claude/linktest; setsid nohup node broker2.cjs >/dev/null 2>&1 &',shell=True); time.sleep(2)
    global G; g0=G
    # 멀쩡한 서버 하나와, 남겨 두는 글을 싫어하는 서버 하나
    G=g0.replace('9102','9103'); a=ask5('/x')['9103']; T,tv,L=newclass(b,(1280,720)); x=b.open(b.ctx(),L,'하늘'); ask(x,'하늘'); yes(tv,'하늘'); isin(x); ok('싫어하는 서버가 섞여 있어도 허락하고 들어옴',True); tv.wait_for_timeout(45000); z=ask5('/x')['9103']; n=z['retain']-a['retain']; ok(f'싫어하는 서버에는 가끔만 올림(45초 동안 {n}번)',n<=8); T.close(); x.context.close()
    # 서버가 하나뿐인데, 글을 올리자마자 길이 끊기는 일이 이어짐
    G=g0.replace('9101,ws://127.0.0.1:9102','9104'); T,tv,L=newclass(b,(1280,720)); x=b.open(b.ctx(),L,'하늘'); ask(x,'하늘'); yes(tv,'하늘'); isin(x)
    for k in range(4): tv.evaluate("k=>__g0.setMode(k%2?'ask':'open')",k); tv.wait_for_timeout(350); ask5('/drop?p=9104'); tv.wait_for_timeout(2600)
    t1=time.time(); y=b.open(b.ctx(),L,'별님'); ask(y,'별님'); tv.wait_for_selector('#calls .call:has-text("별님")',timeout=60000); yes(tv,'별님'); isin(y,90000); w=round(time.time()-t1,1); ok(f'길이 네 번 이어서 끊긴 뒤에도 새 기기가 들어옴({w}초)',w<45); tv.wait_for_function("__t.status().peers.filter(p=>p.on&&p.role==='pad').length===2",timeout=60000); ok('먼저 들어온 패드도 그대로',x.evaluate("!__t.me.out")); G=g0; b.end()


if __name__=='__main__':
    with sync_playwright() as p:
        for n in sys.argv[1:] or ['door']:
            BAD.clear(); t0=time.time(); print('==',n,flush=True); b=B0(p); {'move':move,'gate':lambda b: move(b,'oldgate'),'door':door,'sir':sir,'tv':tv_,'many':many,'break':hack,'rough':rough,'flap':flap}[n](b)
