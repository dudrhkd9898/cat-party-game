# 저장 시험: 별명·비밀번호 만들기 → 문제 풀기 → 기기 하나가 통째로 지워짐 → 새 기기에서 별명으로 이어 하기 → 선생님 화면과 보고서 → 저장 파일 → 방이 새로 생겨도 진행이 보이는지
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
D='/home/claude/ch1/shots/save'; os.makedirs(D,exist_ok=True); ok=lambda n,v: print('  ','됨' if v else '안 됨!!',n,flush=True); NICK=['하늘','별님','토리']; CATS=['삼색이','턱시도','하양이']; ST=sys.argv[1] if len(sys.argv)>1 else 'count'; UN=int(sys.argv[2]) if len(sys.argv)>2 else 2; CHN=int(os.environ.get('CH','1'))
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
def pin(g,v): 
    for c in v: g.click(f'.pkeys button:text-is("{c}")'); g.wait_for_timeout(40)
    g.wait_for_timeout(420)
with sync_playwright() as p:
    room='V'+str(int(time.time())%1000000); c=Class(p,room,quick=False,step=ST,pads=((800,1165),(1165,800),(800,1165)),ch=CHN); tv=c['tv']; P=c.G[1:]; [ready(g) for g in c.G]
    if tv.is_visible('#hOpen'): tv.click('#hOpen')
    for i,g in enumerate(P):
        g.wait_for_selector('#who .new',timeout=20000); 
        if i==0: g.screenshot(path=D+'/1_who.png')
        g.wait_for_function("!document.querySelector('#who .new').disabled",timeout=30000); g.click('#who .new'); g.wait_for_timeout(250); (g.locator('.sure').count() and g.click('.sure button >> nth=0')); g.wait_for_selector('#who input'); g.fill('#who input',NICK[i]); 
        if i==0: g.screenshot(path=D+'/2_nick.png')
        g.click('#who .go'); g.wait_for_timeout(150)
        if i==0: g.click('.pkeys button:text-is("1")'); g.click('.pkeys button:text-is("2")'); g.screenshot(path=D+'/3_pin.png'); g.click('.pkeys button:text-is("3")'); g.click('.pkeys button:text-is("4")'); g.wait_for_timeout(420)
        else: pin(g,'1234')
        pin(g,'1234'); g.wait_for_function('__t.my()>=0',timeout=20000); s=g.evaluate('__t.my()'); g.click(f'#pickList button[data-n="{CATS[s]}"]'); g.wait_for_timeout(250); 
        if i==0: g.screenshot(path=D+'/4_pick.png')
        g.click('#pickGo')
    tv.wait_for_timeout(1500); ok('TV 자리에 별명: '+tv.inner_text('#hSeats').replace('\n',' '),all(n in tv.inner_text('#hSeats') for n in NICK)); tv.screenshot(path=D+'/5_tv.png'); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ __t.talkState.quick=true; await import('./bot.js'); }")
    P[1].evaluate("bot.count=[50,70]; bot.kbad=2"); t0=time.time(); s0=tv.evaluate('__t.S.step')
    while time.time()-t0<100 and tv.evaluate('__t.S.step')<s0+UN: tv.wait_for_timeout(400)
    print('   장면',tv.evaluate('__t.G.scene_'),'걸린',round(time.time()-t0)); V="JSON.stringify([Object.values(__v0.V.kids).map(k=>k.nick).sort(),Object.keys(__v0.V.prog['반']||{}).map(k=>[k,__v0.V.prog['반'][k].far]),__v0.V.n,Object.values(__v0.V.notes).map(a=>a.length).sort()])"
    [g.evaluate('bot.pause=true') for g in c.G]; tv.wait_for_timeout(7000); S=[g.evaluate(V) for g in c.G]; print('  ',S[0]); ok('모든 기기의 저장이 같음',len(set(S))==1)
    # 기기 하나가 통째로 지워짐
    w=P[0].evaluate('__t.my()'); n0=P[0].evaluate("JSON.parse('[]'),__v0.V.kids[sessionStorage.getItem('nb-kid')].nick"); P[0].context.close(); tv.wait_for_timeout(1500); g=c.page('new',(800,1165),P[0].url0.split('&step')[0]); ready(g); g.wait_for_selector('#who .names button',timeout=20000); g.wait_for_timeout(1500); g.screenshot(path=D+'/6_names.png'); ok('새 기기에 별명이 나옴: '+g.inner_text('#who .names').replace('\n',' '),n0 in g.inner_text('#who .names')); g.click(f'#who .names button:has-text("{n0}")'); g.wait_for_timeout(200); pin(g,'9999'); ok('틀린 비밀번호: '+g.inner_text('#who .sub'),'달라요' in g.inner_text('#who .sub')); pin(g,'1234')
    g.wait_for_function('__t.G.playing',timeout=30000); g.wait_for_timeout(1500); ok(f'같은 자리로 이어짐: {w} → {g.evaluate("__t.my()")}, {g.evaluate("__t.G.scene_")} / {tv.evaluate("__t.G.scene_")}',g.evaluate('__t.my()')==w); S=[q.evaluate(V) for q in (tv,g)]; ok('새 기기의 저장도 같음',S[0]==S[1])
    # 선생님 화면
    x=c.b.new_context(viewport={'width':900,'height':1200}); T=x.new_page(); T.on('pageerror',lambda e:print('!! 선생님',str(e)[:300])); T.goto(f'http://127.0.0.1:5500/{ROOT}/teacher.html?{B}&r={room}'); T.wait_for_selector('.gate input',timeout=20000); T.fill('.gate input','2580'); T.click('.gate .go'); T.wait_for_selector('.kid',timeout=20000); T.wait_for_timeout(3000); ok('아이 '+str(T.locator('.kid').count())+'명, '+T.inner_text('#stat'),T.locator('.kid').count()==3); T.screenshot(path=D+'/7_teacher.png',full_page=True)
    T.click('.kid:has-text("%s")'%P[1].evaluate("__v0.V.kids[sessionStorage.getItem('nb-kid')].nick")); T.wait_for_selector('.rep'); T.wait_for_timeout(400); T.screenshot(path=D+'/8_report.png',full_page=True); print('   보고서:',T.inner_text('.rep').replace('\n',' ')[:700])
    with T.expect_download() as d: T.click('text=뒤로'); T.click('text=저장 파일 받기')
    f=d.value.path(); ok(f'저장 파일 {d.value.suggested_filename} {os.path.getsize(f)}바이트',os.path.getsize(f)>500); T.click('text=상점 열기'); tv.wait_for_timeout(1500); ok('상점 열기가 패드에 닿음',g.evaluate("__v0.V.sets.shop?.v")==1)
    # 새 방, 새 TV
    tv2=c.page('tv2',(1280,720),f'http://127.0.0.1:5500/{ROOT}/index.html?{B}&r={room}Z&tv=1&quick=1'); ready(tv2); q=c.page('p9',(800,1165),f'http://127.0.0.1:5500/{ROOT}/index.html?{B}&r={room}Z&quick=1'); ready(q); inp=T; T.goto(f'http://127.0.0.1:5500/{ROOT}/teacher.html?{B}&r={room}Z'); T.wait_for_selector('.gate input'); T.fill('.gate input','2580'); T.click('.gate .go'); T.wait_for_timeout(6000); ok('방이 달라도 옮겨 감: '+tv2.evaluate(V)[:120],'하늘' in tv2.evaluate(V)); tv2.click('#hBook button'); tv2.wait_for_timeout(600); tv2.screenshot(path=D+'/9_atlas.png'); tv2.click('.mp >> nth=%d'%(CHN-1)); tv2.wait_for_timeout(400); tv2.screenshot(path=D+'/10_one.png'); print('   ',tv2.inner_text('#atlas .card').replace('\n',' ')); print(c.err[:4]); c.close()
