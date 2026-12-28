# 원하는 순간마다 크게 찍기. {"step":"chart","size":[[1280,800],…],"bots":[…],"at":[{"who":0(패드 차례)|"tv","when":"조건 식","wait":밀리초,"more":장면 수,"name":"이름","of":["tv",0]}…]}
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
o=json.loads(sys.argv[1]); CATS=['삼색이','턱시도','하양이']; D='/home/claude/ch1/shots/'+o.get('shots','sn'); os.makedirs(D,exist_ok=True); [os.remove(f) for f in glob.glob(D+'/*')]
with sync_playwright() as p:
    pads=tuple(tuple(q) for q in o.get('size',((1280,800),(1280,800),(800,1280))))[:o.get('pads',3)]; c=Class(p,'S'+str(int(time.time())%1000000),tv=tuple(o.get('tvsize',(1280,720))) if o.get('tv',True) else None,pads=pads,step=o.get('step'),ch=o.get('ch',1)); t0=time.time()
    for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%o.get('ch',1),timeout=170000); g.evaluate("__t.G.blind=true")
    P=[g for g,n in zip(c.G,c.names) if n!='tv']; P[0].wait_for_timeout(2200)
    for g in P: g.wait_for_function('__t.my()>=0',timeout=20000); g.click(f'#pickList button[data-n="{CATS[g.evaluate("__t.my()")]}"]'); g.wait_for_timeout(100); g.click('#pickGo')
    P[0].wait_for_timeout(800); (c['tv'] if 'tv' in c.names else P[0]).evaluate("document.querySelector('#hGo').click()" if 'tv' in c.names else "document.querySelector('#pickGo').click()")
    for g in c.G: g.wait_for_function('__t.G.playing',timeout=60000)
    for g in c.G: g.evaluate("async()=>{ await import('./bot.js'); bot.gap=4; bot.n=2; }")
    P.sort(key=lambda g:g.evaluate('__t.my()')); who=lambda w:c['tv'] if w=='tv' else P[w]
    for g,b in zip(P,o.get('bots',[{},{},{}])): g.evaluate('b=>Object.assign(bot,b)',b)
    for k,a in enumerate(o['at']):
        g=who(a.get('who',0)); t1=time.time(); ok=False
        if 'talk' in a: [q.evaluate('v=>{__t.talkState.quick=!v}',a['talk']) for q in c.G]
        if a.get('stop'):
            if not k: g.evaluate('v=>{bot.stopAt=v}',a['stop'])
            a['when']=f"bot.hitAt==='{a['stop']}'"
        while time.time()-t1<a.get('lim',30):
            if g.evaluate(a['when']): ok=True; break
            P[0].wait_for_timeout(15)
        if a.get('wait'): P[0].wait_for_timeout(a['wait'])
        for q in c.G: q.evaluate('bot.on=false')
        P[0].wait_for_timeout(a.get('rest',500))
        for i,w in enumerate(a.get('of',['tv',0] if 'tv' in c.names else [0])):
            q=who(w); q.evaluate('for(let i=0;i<%d;i++) __t.frame(1/30)'%a.get('more',14)); a.get('bare') and q.add_style_tag(content='body>*:not(#gl){display:none!important}'); c.snap(q,f"{D}/{k:02d}_{a.get('name','')}_{w}.png")
        print(k,a.get('name',''),'찍음' if ok else '못 만남',g.evaluate('JSON.stringify([bot.state().s,bot.state().open,bot.state().msg])')[:200],flush=True)
        nx=o['at'][k+1] if k+1<len(o['at']) else {}
        if nx.get('stop'): who(nx.get('who',0)).evaluate('v=>{bot.stopAt=v; bot.hitAt=null}',nx['stop'])
        for q in c.G: q.evaluate('h=>{bot.on=true; if(h) bot.hold=(bot.hold||[]).filter(x=>!h.includes(x));}',a.get('go'))
    c.close()
# 한 장에 모으기
L=sorted(glob.glob(D+'/*.png')); H=o.get('h',420); R=[]; W=0; row=[]; x=0
for f in L:
    im=Image.open(f).convert('RGB'); im=im.resize((int(im.width*H/im.height),H),Image.LANCZOS)
    if x+im.width>o.get('w',1720) and row: R.append(row); row=[]; x=0
    row.append(im); x+=im.width+6
if row: R.append(row)
W=max(sum(i.width+6 for i in r) for r in R); S=Image.new('RGB',(W,(H+6)*len(R)),'#222'); y=0
for r in R:
    x=0
    for i in r: S.paste(i,(x,y)); x+=i.width+6
    y+=H+6
S.save(D+'/all.jpg',quality=86)
