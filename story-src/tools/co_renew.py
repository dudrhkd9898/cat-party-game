# 새 판 시험: 모이는 화면에서 기다리는 동안 사이트에 새 판이 올라오면 TV와 패드가 저절로 새로 열리는지. ROOT=pubtest (pub3 를 베낀 것)
import sys, re, shutil; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
P0='/home/claude/ch1/pubtest'; t0=time.time(); say=lambda *a: print(round(time.time()-t0),*a,flush=True)
def ready(g): g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
def pin(g,v):
    for c in v: g.click(f'.pkeys button:text-is("{c}")'); g.wait_for_timeout(40)
    g.wait_for_timeout(420)
mark=lambda g: g.evaluate("document.querySelector('script[src*=\"/main.js\"]').src.match(/v\\/(\\w+)\\//)[1]")
with sync_playwright() as p:
    c=Class(p,'N'+str(int(time.time())%1000000),quick=False,pads=((800,1165),(800,1165)),ch=1); tv,a,b=c.G; [ready(g) for g in c.G]
    if tv.is_visible('#hOpen'): tv.click('#hOpen')
    a.wait_for_selector('#who .new',timeout=20000); a.click('#who .new'); a.fill('#who input','하늘'); a.click('#who .go'); a.wait_for_timeout(150); pin(a,'1234'); pin(a,'1234'); a.wait_for_function('__t.my()>=0',timeout=20000); a.click('#pickList button[data-n="삼색이"]'); a.wait_for_timeout(250); a.click('#pickGo')
    b.wait_for_selector('#who .new',timeout=20000); b.click('#who .new'); b.wait_for_timeout(500); print('묻는 창',b.evaluate("[...document.querySelectorAll('.sure button')].map(q=>q.textContent)")); b.evaluate("[...document.querySelectorAll('.sure button')].find(q=>/처음|새|네|응/.test(q.textContent))?.click()"); b.wait_for_timeout(400); b.fill('#who input','별님')
    tv.wait_for_timeout(1200); old=mark(tv); say('처음',[mark(g) for g in c.G],tv.inner_text('#hSeats').replace('\n',' '))
    for g in c.G: g.evaluate("window.__same=1")
    new='abc12345'; shutil.copytree(f'{P0}/v/{old}',f'{P0}/v/{new}'); h=open(P0+'/index.html',encoding='utf-8').read(); open(P0+'/index.html','w',encoding='utf-8').write(h.replace(f'v/{old}/',f'v/{new}/')); shutil.rmtree(f'{P0}/v/{old}'); say('새 판 올림')
    while time.time()-t0<150:
        tv.wait_for_timeout(2000)
        try: M=[mark(g) for g in c.G]
        except Exception: continue
        if M[0]==new and M[1]==new: break
    say('새로 열림',M); [ready(g) for g in (tv,a)]; tv.wait_for_timeout(3500); say('TV 첫 화면이 열려 있음',tv.is_visible('#host'),tv.is_visible('#hOpen'),'자리',tv.inner_text('#hSeats').replace('\n',' '),'패드',a.evaluate("[__t.my(),document.querySelector('#who').hidden,document.querySelector('#pickSub').innerText]")); say('별명 쓰던 패드는 그대로',b.evaluate("[window.__same,document.querySelector('#who input')?.value]")); tv.screenshot(path='/tmp/r_0.png'); a.screenshot(path='/tmp/r_1.png'); b.screenshot(path='/tmp/r_2.png')
    b.click('#who .go'); b.wait_for_timeout(150); pin(b,'1234'); pin(b,'1234'); b.wait_for_function('__t.my()>=0',timeout=20000); b.click('#pickList button[data-n="턱시도"]'); b.wait_for_timeout(250); b.click('#pickGo'); tv.wait_for_timeout(1500); tv.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=90000)
    say('시작함',[g.evaluate("__t.G.scene_") for g in c.G]); say('오류',str(c.err)[:500]); c.close()
