# 새 화면마다 네 기기를 한꺼번에 찍어 한 장에 모음. python3 co_tour.py '{"step":"wake","until":"raft","shots":"t1","max":30}'
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image, ImageDraw, ImageFont
o=json.loads(sys.argv[1]); CATS=['삼색이','턱시도','하양이']; N=[]; D='/home/claude/ch1/shots/'+o['shots']; os.makedirs(D,exist_ok=True); [os.remove(f) for f in glob.glob(D+'/*')]
f=ImageFont.truetype('/home/claude/ch1/tools/Jua.ttf',20); H=o.get('h',330)
with sync_playwright() as p:
    pads=tuple(tuple(q) for q in o.get('size',((800,1165),(1165,800),(800,1165))))[:o.get('pads',3)]; c=Class(p,'V'+str(int(time.time())%1000000),tv=tuple(o.get('tvsize',(1280,720))) if o.get('tv',True) else None,pads=pads,step=o.get('step'),extra=o.get('extra','')); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%int(os.environ.get('CH','1')),timeout=170000)
    c.G[0].wait_for_timeout(3500)
    for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%int(os.environ.get('CH','1')),timeout=170000); g.evaluate("__t.G.blind=true")
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(800); (c['tv'] if 'tv' in c.names else P[0]).evaluate("document.querySelector('#hGo').click()" if 'tv' in c.names else "document.querySelector('#pickGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    N[:]=[q[0] for q in c.G[0].evaluate('__t.SCENES')]
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); bot.gap=6; bot.n=2; bot.tour=true; }")
    P.sort(key=lambda g:g.evaluate('__t.my()')); order=([c['tv']] if 'tv' in c.names else [])+P
    for g,b in zip(P,o.get('bots',[{},{},{}])): g.evaluate('b=>Object.assign(bot,b)',b)
    R=[]; quiet=time.time(); end=o.get('until')
    while time.time()-t0<o.get('lim',270) and len(R)<o.get('max',40):
        order[0].wait_for_timeout(40); hits=[g.evaluate('bot.hit') for g in order]
        if any(hits):
            quiet=time.time(); order[0].wait_for_timeout(o.get('settle',120))
            for g in order: g.evaluate('bot.on=false')
            for g in order: g.evaluate('for(let i=0;i<%d;i++) __t.frame(1/30)'%o.get('more',6))
            V=[]
            for i,g in enumerate(order): c.snap(g,f'{D}/a.png'); V.append(Image.open(f'{D}/a.png').convert('RGB').copy())
            R.append((V,[h.split('|') if h else None for h in hits],order[0].evaluate('[__t.G.scene_, bot.t.toFixed(0)]')))
            for g in order: g.evaluate('bot.hit=null; bot.on=true')
        s=order[0].evaluate('__t.S.step')
        if end and s>N.index(end): break
        if time.time()-quiet>22: print('멈춤',[json.dumps(g.evaluate('bot.state()'),ensure_ascii=False) for g in order]); break
        if any('ERR' in e[1] for e in c.err): break
    print(len(R),'장',round(time.time()-t0),'초', '마지막 장면',order[0].evaluate('__t.G.scene_')); c.close()
os.path.exists(D+'/a.png') and os.remove(D+'/a.png')
if o.get('only')=='tv':      # TV 화면만 바둑판으로
    C=o.get('cols',4); T=[]
    for V,h,m in R: v=V[0].resize((420,int(V[0].height*420/V[0].width)),Image.LANCZOS); im=Image.new('RGB',(424,v.height+22),'#222'); im.paste(v,(0,22)); ImageDraw.Draw(im).text((4,1),f"{m[0]} {' '.join(z for z in (h[0] or [])[1:] if z)[:34]}",fill='#fff',font=f); T.append(im)
    for s in range(0,len(T),C*6): P_=T[s:s+C*6]; im=Image.new('RGB',(424*C,T[0].height*((len(P_)+C-1)//C)),'#222'); [im.paste(t,(424*(i%C),T[0].height*(i//C))) for i,t in enumerate(P_)]; im.save(f'{D}/tv{s//(C*6):02d}.jpg',quality=84)
    sys.exit()
K=o.get('per',5)
for s in range(0,len(R),K):
    rows=[]
    for V,h,m in R[s:s+K]: L=[v.resize((int(v.width*H/v.height),H),Image.LANCZOS) for v in V]; W=sum(i.width+6 for i in L); im=Image.new('RGB',(W,H+26),'#222'); x=0; [(im.paste(i,(x2,26))) for i,x2 in zip(L,[sum(q.width+6 for q in L[:k]) for k in range(len(L))])]; d=ImageDraw.Draw(im); d.text((6,2),f"{m[0]} {m[1]}  "+'  /  '.join(('·' if not q else ' '.join(z for z in q[1:] if z)[:46]) for q in h),fill='#fff',font=f); rows.append(im)
    W=max(r.width for r in rows); im=Image.new('RGB',(W,sum(r.height for r in rows)),'#222'); y=0
    for r in rows: im.paste(r,(0,y)); y+=r.height
    im.save(f'{D}/s{s//K:02d}.jpg',quality=84)
