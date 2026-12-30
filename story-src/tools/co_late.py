# 5챕터 '흉내 내는 말'을 여러 방법으로 시작해 봄: (가) 하던 곳부터 이어서 (나) 도중에 TV 새로고침 (다) 도중에 패드 새로고침
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
def up(g):
    for _ in range(6):
        try: g.wait_for_function("window.__t && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true"); return
        except Exception as e: g.wait_for_timeout(500)
txt=lambda g: g.evaluate("""()=>{const v=e=>e&&!e.hidden&&e.getClientRects().length>0; const o=[]; for(const e of document.querySelectorAll('body > *')) if(v(e)&&!['CANVAS','SCRIPT'].includes(e.tagName)&&e.innerText?.trim()&&!['purse','call','sndOn'].includes(e.id)) o.push('#'+e.id+': '+e.innerText.replace(/\\s+/g,' ').slice(0,60)); const G=__t.G; return [G.scene_,__t.S.step,'at'+__t.X.get('at'),'ep'+__t.X.ep,G.hold?'멈춤':'',G.rush?'따라잡는 중':'',__t.lead()?'앞장':'',G.roam||'',__t.live().join(''),o.join(' ')]}""")
MODE=sys.argv[1]
with sync_playwright() as p:
    c=Class(p,'B'+str(int(time.time())%1000000),tv=(1600,900),pads=((800,1165),(800,1165),(800,1165)),ch=5,step='mimic' if MODE!='start' else None); t,*P=c.G
    for k in (0,1):
        for g in c.G: up(g)
        t.wait_for_timeout(1500)
    for i,g in enumerate(P):
        try: g.wait_for_function('window.__t && __t.my()>=0',timeout=20000)
        except Exception: print('자리를 못 잡음',i,[(q.evaluate("[__t.ch,__t.my(),JSON.stringify(__t.X.dump()).slice(0,300),JSON.stringify(__t.status()).slice(0,400)]")) for q in c.G],g.inner_text('#pick')[:200]); g.wait_for_function('window.__t && __t.my()>=0',timeout=60000)
    for g,n in zip(P,('삼색이','턱시도','하양이')): g.click(f'#pickList button[data-n="{n}"]'); g.wait_for_timeout(200); g.click('#pickGo')
    t.wait_for_timeout(900); t.evaluate("document.querySelector('#hGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000); g.evaluate('__t.talkState.quick=false')
    if MODE=='tv': t.wait_for_timeout(3500); t.reload(); up(t); t.wait_for_timeout(1500); t.evaluate("(document.querySelector('#hOpen').hidden||document.querySelector('#hOpen').click(), document.querySelector('#hGo').click())"); t.wait_for_function('__t.G.playing',timeout=60000)
    if MODE=='pad': t.wait_for_timeout(3500); P[0].reload(); up(P[0]); P[0].wait_for_function('__t.G.playing',timeout=90000)
    t0=time.time(); last=None
    while time.time()-t0<60:
        s=[txt(g) for g in c.G]
        if s!=last: print(round(time.time()-t0),*(str(q)[:260] for q in s),sep='\n   ',flush=True); last=s
        if all('#write' in str(q) for q in s[1:]): break
        t.wait_for_timeout(1500)
    print(MODE,'→','쓰기가 시작됨' if all('#write' in str(q) for q in txt(P[0]) + [txt(P[1]),txt(P[2])] if isinstance(q,list)) else '안 됨!!'); print('오류',c.err); c.close()
