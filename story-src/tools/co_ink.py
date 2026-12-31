# 선생님 화면의 글씨 모음 시험. 먼저 co_soloall.py 로 푼 저장(/tmp/vault_ink[AB].json) → co_inkfake.py 로 세 아이의 저장(/tmp/vault_kids.json) → python3 co_ink.py [저장 파일] → shots/ink/
import sys, io; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
F=sys.argv[1] if len(sys.argv)>1 else '/tmp/vault_kids.json'; D='/home/claude/ch1/shots/ink/'; os.makedirs(D,exist_ok=True); bad=[]
def ok(t,v,*x): print('  ' if v else '!!',t,*x); (None if v else bad.append(t))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); room='K'+str(int(time.time())%1000000); U=f'http://127.0.0.1:5500/co/teacher.html?{B}&r={room}&free=1'; E=[]
    def page(w,h,k=1,**o):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=k,accept_downloads=True,**o); g=c.new_page(); g.on('pageerror',lambda e:(E.append(str(e)),print('!! 오류',str(e)[:400]))); g.on('console',lambda m:(E.append(m.text),print('!! 콘솔',m.text[:300])) if m.type in('error','warning') and 'favicon' not in m.text and '404' not in m.text else None); g.goto(U); g.wait_for_selector('#main h2',timeout=30000); g.wait_for_timeout(1500); return g
    s=page(1280,900); print('첫 화면',s.locator('h2').all_inner_texts()); ok('기록이 없을 때는 글씨 모음 단추가 없음',s.locator('button:has-text("글씨 모음")').count()==0)
    n=s.evaluate("async(u)=>{const t=await (await fetch(u)).text(); const V=await import('./js/vault.js'); return V.restore(t)}",'/x.json') if False else s.evaluate("(t)=>import('./js/vault.js').then(V=>V.restore(t))",open(F).read()); s.wait_for_timeout(1200); print('되살린 일',n)
    s.screenshot(path=D+'0_home.png',full_page=True); s.locator('button:has-text("글씨 모음")').first.click(); s.wait_for_timeout(1500); s.screenshot(path=D+'1_first.png'); print('안내',s.locator('.inkp .note').first.inner_text()); print('단추',s.locator('.inkp .bar button').all_inner_texts())
    print('쪽',s.locator('.sheets canvas').count(),'그려진 쪽',s.evaluate("[...document.querySelectorAll('.sheets canvas')].filter(c=>c.width>1).length"))
    P=s.evaluate("""async()=>{const I=await import('./js/ink_page.js'),{V}=await import('./js/vault.js'),o={}; for(const id in V.kids){const T=I.collect(id); o[V.kids[id].nick]={pages:I.pagesOf(id).length,T:T.map(q=>[q.ch,q.words.length,q.leaves.length])}} return o}"""); print(json.dumps(P,ensure_ascii=False))
    for i in range(min(4,s.locator('.sheets canvas').count())):
        c=s.locator('.sheets canvas').nth(i); c.scroll_into_view_if_needed(); s.wait_for_timeout(500); c.screenshot(path=D+f'p{i}.png')
    # 종이 밖으로 넘치는 것이 없는지: 쪽마다 맨 아래 여백과 양옆 여백이 흰지
    R=s.evaluate("""async()=>{const I=await import('./js/ink_page.js'),{V}=await import('./js/vault.js'); const out=[]; for(const id in V.kids){const P=I.pagesOf(id); for(const p of P){let y=0; for(const o of p.ops){const h=o.k==='head'?34:o.k==='story'?16:o.k==='more'?6:o.h; y=Math.max(y,o.y+h); if(o.k==='words') for(const w of o.L) if(w.x+w.c*w.W.length>180.1) out.push(['옆',p.nick,p.i,w.name]); } if(y>280.5) out.push(['아래',p.nick,p.i,y]); const l=p.ops.at(-1); if(l.k==='story'||l.k==='more'||l.k==='head') out.push(['제목만',p.nick,p.i,l.k]); }} return out}"""); ok('종이 밖으로 넘치거나 제목만 남은 쪽이 없음',not R,R[:6])
    # 고르기
    for t,f in (('틀린 글씨도','2_bad'),('여러 번 쓴 것도','3_every')):
        s.evaluate('scrollTo(0,0)'); s.click(f'.inkp button:has-text("{t}")'); s.wait_for_timeout(1200); ok(t+' 켜짐','on' in (s.locator(f'.inkp button:has-text("{t}")').get_attribute('class') or '')); print('   ',s.locator('.inkp .note').first.inner_text()); s.screenshot(path=D+f+'.png')
        c=s.locator('.sheets canvas').nth(0); c.scroll_into_view_if_needed(); s.wait_for_timeout(700); c.screenshot(path=D+f+'_p0.png')
    for t in ('틀린 글씨도','여러 번 쓴 것도'): s.evaluate('scrollTo(0,0)'); s.click(f'.inkp button:has-text("{t}")'); s.wait_for_timeout(400)
    s.click('.inkp .bar >> nth=1 >> button:has-text("오늘")'); s.wait_for_timeout(900); print('오늘',s.locator('.inkp').inner_text()[:200].replace('\n',' | ')); s.click('.inkp .bar >> nth=1 >> button:has-text("모든 날")'); s.wait_for_timeout(600)
    # 파일로
    with s.expect_download(timeout=90000) as d: s.click('button:has-text("PDF로 받기")')
    d.value.save_as(D+'a.pdf'); print('PDF',d.value.suggested_filename,round(os.path.getsize(D+'a.pdf')/1e6,2),'MB'); s.wait_for_timeout(500); ok('받은 파일 이름을 알려 줌','파일로 받았어요' in s.locator('.inkp .note').first.inner_text())
    got=[]; s.on('download',lambda q:got.append(q)); s.click('button:has-text("그림으로 받기")'); n=s.locator('.sheets canvas').count(); t0=time.time()
    while len(got)<n and time.time()-t0<60: s.wait_for_timeout(300)
    ok('그림이 쪽마다 하나씩',len(got)==n,len(got),n,[q.suggested_filename for q in got][:3]); got and got[0].save_as(D+'a.png')
    # 인쇄: print() 를 잡아 두고 그때의 모습을 PDF 로
    s.evaluate("()=>{window.print=()=>{window.__printed=(window.__printed||0)+1}}"); s.evaluate('scrollTo(0,0)'); s.click('button:has-text("인쇄하기")'); s.wait_for_function('window.__printed',timeout=60000); s.pdf(path=D+'print.pdf',prefer_css_page_size=True,print_background=True); ok('인쇄 창이 닫혀도 쪽 그림은 남음(폰이 다시 그릴 수 있게)',s.locator('.pgs img').count()==s.locator('.sheets canvas').count()); s.click('.inkp .bar >> nth=0 >> button:has-text("아이 모두")'); s.wait_for_timeout(700); ok('화면이 바뀌면 쪽 그림을 치움',s.locator('.pgs').count()==0 and not s.evaluate("document.body.classList.contains('inkprint')"))
    # 모두
    print('모두',s.locator('.inkp .note').first.inner_text())
    with s.expect_download(timeout=180000) as d: s.click('button:has-text("PDF로 받기")')
    d.value.save_as(D+'all.pdf'); print('PDF',d.value.suggested_filename,round(os.path.getsize(D+'all.pdf')/1e6,2),'MB'); s.wait_for_timeout(500)
    # 뒤로 갔다가 아이 화면에서 들어오면 그 아이의 것부터
    s.evaluate('scrollTo(0,0)'); s.click('.inkp button:has-text("뒤로")'); s.wait_for_timeout(500); ok('뒤로 → 첫 화면',s.locator('.kid').count()==3); s.locator('.kid').nth(1).click(); s.wait_for_timeout(900); s.click('button:has-text("글씨 모음")'); s.wait_for_timeout(900); print('아이 화면에서',s.locator('.inkp .bar >> nth=0 >> button.on').inner_text()); s.click('.inkp button:has-text("뒤로")'); s.wait_for_timeout(500); ok('뒤로 → 아이 화면',s.locator('.rep').count()>0)
    # 보고서 인쇄는 그대로인지
    s.pdf(path=D+'report.pdf',prefer_css_page_size=True,print_background=True)
    # 새 글씨가 오면 알림(화면은 그대로)
    s.click('button:has-text("글씨 모음")'); s.wait_for_timeout(700); s.evaluate("""async()=>{const V=await import('./js/vault.js'); const k=V.kidList()[1].id, o=V.V.notes[k].find(o=>o.s&&o.ok); const {t,...r}=o; V.add('note',{...r,k})}"""); s.wait_for_timeout(700); f=s.locator('.inkp .note >> nth=1'); ok('새 글씨가 오면 알림',f.is_visible(),f.inner_text()); f.locator('button').click(); s.wait_for_timeout(500); ok('누르면 알림이 사라짐',not s.locator('.inkp .note >> nth=1').is_visible())
    # 폰, 패드
    g=page(390,844,2,is_mobile=True,has_touch=True); g.evaluate("(t)=>import('./js/vault.js').then(V=>V.restore(t))",open(F).read()); g.wait_for_timeout(1200); g.locator('button:has-text("글씨 모음")').first.click(); g.wait_for_timeout(1500); g.screenshot(path=D+'m0.png'); ok('폰에서 옆으로 안 넘침',g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),g.evaluate('[document.documentElement.scrollWidth,innerWidth]')); g.mouse.wheel(0,900) if False else g.evaluate('scrollBy(0,700)'); g.wait_for_timeout(700); g.screenshot(path=D+'m1.png')
    g=page(800,1165); g.evaluate("(t)=>import('./js/vault.js').then(V=>V.restore(t))",open(F).read()); g.wait_for_timeout(1200); g.locator('button:has-text("글씨 모음")').first.click(); g.wait_for_timeout(1500); g.screenshot(path=D+'t0.png')
    ok('오류 없음',not E,E[:3]); print('안 된 것',bad); b.close()
