# 문제 아홉 개의 화면(TV + 패드)을 찍어 이름표를 붙여 한 장에 모음 → out/N챕터 문제 화면.jpg  (2챕터)
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image, ImageDraw, ImageFont
CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/nine'; os.makedirs(D,exist_ok=True)
N=[('stuff','① 가운데 낱말 찾기','국어 · 혼자 · 주관식',0),('walls','② 벽 그림 세기','수학 · 혼자 · 주관식',0),('wind','③ 뚫린 담 메우기','수학 · 함께 · 객관식',0),('chain','④ 공에서 문까지','국어 · 함께 · 주관식',1),('dict','⑤ 받아쓰기','국어 · 혼자 · 주관식',0),('marks','⑥ 도둑이 남긴 자국','수학 · 혼자 · 객관식',0),('notes','⑦ 곰이 쓴 쪽지','국어 · 혼자 · 주관식',0),('window','⑧ 도둑이 들어온 창문','수학 · 함께 · 객관식',0),('fill','⑨ 빈 창고 채우기','국어 · 함께 · 주관식',0)]
only=sys.argv[1].split(',') if len(sys.argv)>1 else [n[0] for n in N]
with sync_playwright() as p:
    for st,_,_,w in N:
        if st not in only: continue
        c=Class(p,'Z'+str(int(time.time())%1000000),step=st,ch=2,pads=((800,1165),)*3)
        for g in c.G: g.wait_for_function("window.__t && __t.ch===2 && document.querySelector('#load').hidden",timeout=170000); g.evaluate("__t.G.blind=true")
        tv=c['tv']; P=c.G[1:]; tv.wait_for_timeout(2200)
        for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
        tv.wait_for_timeout(800); tv.evaluate("document.querySelector('#hGo').click()")
        for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
        for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); bot.gap=4; bot.n=2; const f=()=>{ if((bot.state().open||[]).some(q=>q==='write'||q==='desk')) bot.on=false; }; if(__t.my()>=0) for(const i of ['write','desk']) new MutationObserver(f).observe(document.getElementById(i),{attributes:true}); }")
        P.sort(key=lambda g:g.evaluate('__t.my()')); t1=time.time()
        while time.time()-t1<60 and not all(g.evaluate("(bot.state().open||[]).some(q=>q==='write'||q==='desk')") for g in P): tv.wait_for_timeout(60)
        tv.wait_for_timeout(1200); [g.evaluate('bot.on=false') for g in c.G]; tv.wait_for_timeout(300)
        for g in (tv,P[w]): g.evaluate('for(let i=0;i<40;i++) __t.frame(1/30)')
        tv.wait_for_timeout(500); c.snap(tv,f'{D}/{st}_tv.png'); c.snap(P[w],f'{D}/{st}_p.png'); print(st,[g.evaluate('bot.state().open') for g in P],flush=True); c.close()
F=lambda n: ImageFont.truetype('/home/claude/ch1/tools/Jua.ttf',n); H=400; tw=int(H*1280/720); pw=int(H*800/1165); cw=tw+pw+14; pad=26; top=62; W=Image.new('RGB',(pad+(cw+pad)*2,110+(H+top+pad)*5),'#fff7e8'); d=ImageDraw.Draw(W); d.text((pad,30),"2챕터 '곰이 나왔다' 문제 아홉 개",font=F(46),fill='#49324a'); d.text((W.width-pad,48),'왼쪽은 TV, 오른쪽은 패드',font=F(26),fill='#8c779f',anchor='ra')
for k,(st,a,b,_) in enumerate(N):
    x=pad+(k%2)*(cw+pad); y=110+(k//2)*(H+top+pad); d.ellipse((x,y+6,x+40,y+46),fill='#7a5f8a'); d.text((x+20,y+26),str(k+1),font=F(28),fill='#fff',anchor='mm'); d.text((x+52,y+26),a[2:],font=F(34),fill='#49324a',anchor='lm'); r=x+cw
    for t in reversed(b.split(' · ')):
        w=int(d.textlength(t,font=F(23)))+26; d.rounded_rectangle((r-w,y+8,r,y+44),18,fill={'국어':'#f9c9c0','수학':'#bfe0f7','혼자':'#fff0c2','함께':'#d3efd6'}.get(t,'#e6dcf0')); d.text((r-w/2,y+26),t,font=F(23),fill='#49324a',anchor='mm'); r-=w+8
    for f,xx,ww in ((f'{D}/{st}_tv.png',x,tw),(f'{D}/{st}_p.png',x+tw+14,pw)):
        i=Image.open(f).convert('RGB').resize((ww,H),Image.LANCZOS); m=Image.new('L',i.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,ww-1,H-1),18,fill=255); W.paste(i,(xx,y+top-6),m)
W.save('/home/claude/ch1/out/2챕터 문제 화면.jpg',quality=88); print(W.size)
