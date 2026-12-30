import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
ok=lambda n,v: print('  ','됨' if v else '안 됨!!',n,flush=True)
def up(g,pl=False):
    g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
    if pl: g.wait_for_function('__t.G.playing',timeout=60000)
vis=lambda g,q: g.evaluate("q=>{const e=document.querySelector(q); return !!e && !e.hidden && e.getClientRects().length>0}",q)
txt=lambda g,q: g.evaluate("q=>document.querySelector(q)?.innerText.replace(/\\s+/g,' ').trim()",q)
hit=lambda g,q,t: g.evaluate("([q,t])=>{const b=[...document.querySelectorAll(q)].find(x=>x.textContent.trim().startsWith(t)); if(!b) return false; b.click(); return true}",[q,t])
with sync_playwright() as p:
    room='D'+str(int(time.time())%1000000); c=Class(p,room,tv=(1600,900),pads=((800,1165),(800,1165)),step='play',ch=16); t,a,b=c.G
    for k in (0,1):
        for g in c.G: up(g)
        t.wait_for_timeout(1500)
    for g,n in zip((a,b),('삼색이','턱시도')): g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{n}"]'); g.wait_for_timeout(200); g.click('#pickGo')
    t.wait_for_timeout(900); t.evaluate("()=>{ for(let i=1;i<=2;i++) __v0.add('at',{ch:i,s:'end',i:9,all:10,who:[],done:1}); }"); t.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    t.wait_for_timeout(3000); print('TV 캠핑장 단추:',txt(t,'#campBar')); c.snap(t,'/tmp/d0.png')
    ok('첫 번째 누름은 물어봄',hit(t,'#campBar button','캠핑장 닫기') and '한 번 더' in txt(t,'#campBar')); hit(t,'#campBar button','한 번 더'); a.wait_for_timeout(900); print('패드:',txt(a,'#shout')); c.snap(a,'/tmp/d1.png'); c.snap(t,'/tmp/d1t.png')
    t.wait_for_function("window.__t && __t.ch!==16",timeout=60000); [g.wait_for_function("window.__t && __t.ch!==16",timeout=60000) for g in (a,b)]; [up(g) for g in c.G]; t.wait_for_timeout(2500)
    ok('셋 다 다음 이야기(3)에 모임: '+str([g.evaluate('__t.ch') for g in c.G]),all(g.evaluate('__t.ch')==3 for g in c.G)); ok('TV 는 바로 모이는 화면: '+txt(t,'#hKeys'),vis(t,'#host')); print('패드:',txt(a,'#pick')); t.screenshot(path='/tmp/d2t.png'); a.screenshot(path='/tmp/d2.png'); t.wait_for_timeout(6000); ok('저절로 시작하지 않음',not any(g.evaluate('__t.G.playing') for g in c.G))
    # 패드만 남으면
    t.close(); t0=time.time(); a.wait_for_function("/닫혀/.test(document.querySelector('#pickSub').innerText)",timeout=90000); print('TV 를 끄고',round(time.time()-t0),'초 뒤:',txt(a,'#pick')); a.screenshot(path='/tmp/d3.png'); ok('출발·이야기 고르기 단추가 없음',not vis(a,'#pickGo') and not vis(a,'#pickBook'))
    a.reload(); up(a); a.wait_for_timeout(16000); print('새로 들어온 패드:',txt(a,'#pick')); ok('새로 들어와도 시작 못 함',not vis(a,'#pickGo') or txt(a,'#pickGo')=='준비 끝!')
    # 혼자 하기
    ok('혼자 하기로',hit(a,'#pickSolo button','혼자 하기')); a.wait_for_timeout(1500); up(a); a.wait_for_timeout(1500); print('혼자 하기 화면:',txt(a,'#home')); a.screenshot(path='/tmp/d4.png'); ok('캠핑장 단추가 잠김',a.evaluate("[...document.querySelectorAll('#home .big_ button')].find(b=>/캠핑장/.test(b.textContent)).disabled")); hit(a,'#home .big_ button','이야기 고르기'); a.wait_for_timeout(500); ok('이야기 지도에서도 잠김: '+txt(a,'#atlas .mp'),a.evaluate("document.querySelector('#atlas .mp').disabled")); a.screenshot(path='/tmp/d5.png'); a.evaluate("[...document.querySelectorAll('#atlas button')].at(-1).click()")
    # 선생님 화면
    s=c.b.new_context(viewport={'width':420,'height':900}).new_page(); s.on('pageerror',lambda e:print('!! 선생님',str(e)[:400])); s.goto(f'http://127.0.0.1:5500/co/teacher.html?{B}&r={room}'); s.wait_for_selector('.gate input',timeout=30000); s.fill('.gate input','4321'); s.click('.gate button'); s.wait_for_selector('.grid',timeout=20000); s.wait_for_timeout(1200)
    sc=lambda: s.evaluate("[...document.querySelectorAll('section.card')].filter(c=>/^(캠핑장|혼자 하기)/.test(c.innerText)).map(c=>c.innerText.replace(/\\s+/g,' '))"); print('선생님 화면:',sc()); s.evaluate("[...document.querySelectorAll('section.card')].find(c=>/^캠핑장/.test(c.innerText)).scrollIntoView()"); s.screenshot(path='/tmp/d6.png')
    ok('선생님 화면에서 열기',hit(s,'button','캠핑장 열기')); a.wait_for_timeout(2500); ok('혼자 하기의 캠핑장 단추가 풀림: '+txt(a,'#home'),not a.evaluate("[...document.querySelectorAll('#home .big_ button')].find(b=>/캠핑장/.test(b.textContent)).disabled")); hit(a,'#home .big_ button','노을 캠핑장'); a.wait_for_timeout(1500); up(a,True); ok('혼자 캠핑장에 들어감',a.evaluate('__t.ch')==16); a.wait_for_timeout(2500)
    s.wait_for_timeout(500); hit(s,'button','캠핑장 닫기'); hit(s,'button','한 번 더'); a.wait_for_timeout(1500); print('혼자 하던 패드:',txt(a,'#shout')); c.snap(a,'/tmp/d7.png'); a.wait_for_timeout(5000); up(a); a.wait_for_timeout(1200); ok('혼자 하기 첫 화면으로 나옴: '+str(txt(a,'#home')),vis(a,'#home') and not a.evaluate('__t.G.playing'))
    ok('혼자 하기 닫기',hit(s,'button','혼자 하기 닫기')); a.wait_for_timeout(6500); up(a); a.wait_for_timeout(2500); print('패드:',txt(a,'#pick')); ok('다 함께 하는 화면, 혼자 하기 단추 없음',vis(a,'#pick') and '혼자 하기' not in txt(a,'#pick')); a.screenshot(path='/tmp/d8.png'); print('선생님 화면:',sc())
    # TV 를 다시 켬
    t=c.page('tv',(1600,900),c.G[0].url0); up(t); t.wait_for_timeout(3500); [hit(g,'#pickList button',n) and g.wait_for_timeout(200) for g,n in ((a,'삼색이'),(b,'턱시도')) if vis(g,'#pickList')]; a.wait_for_timeout(300); [g.evaluate("document.querySelector('#pickGo').click()") for g in (a,b) if vis(g,'#pickGo')]; t.wait_for_timeout(1500); print('TV:',t.evaluate('__t.ch'),txt(t,'#hKeys')); t.evaluate("document.querySelector('#hCamp').click()"); t.wait_for_timeout(2500); [up(g,True) for g in (t,a,b)]; ok('캠핑장 열고 가기 → '+str([g.evaluate('__t.ch') for g in (t,a,b)]),all(g.evaluate('__t.ch')==16 for g in (t,a,b))); t.wait_for_timeout(2500); print('TV 캠핑장 단추:',txt(t,'#campBar'))
    # 게임 끝내기 → 함께 닫힘
    ok('게임 끝내기',hit(s,'button','게임 끝내기') and hit(s,'button','한 번 더')); a.wait_for_timeout(6000); print([a.url.split('/')[-1][:20],b.url.split('/')[-1][:20]],txt(t,'#bye')[:40]); s.wait_for_timeout(3000); print('선생님 화면:',sc()[0][:40]); ok('캠핑장도 닫힘',t.evaluate("__v0.V.sets.shut.v")==1); t.evaluate("[...document.querySelectorAll('#bye button')][0].click()"); t.wait_for_timeout(1500); up(t); t.wait_for_timeout(1500); ok('TV 처음 화면은 다음 이야기: '+str(t.evaluate('__t.ch')),t.evaluate('__t.ch')==3); print('오류',[e for e in c.err if 'ERR' in e[1]]); c.close()
