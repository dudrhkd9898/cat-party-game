# 상점: 왼쪽에 고양이, 옷을 누르면 휘리릭. python3 co_shop.py 800x1165|1165x800 → shots/shop/
import sys; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
W0,H0=map(int,(A[0] if A else '800x1165').split('x')); src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+[str(W0),str(H0)]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/shop/'; os.makedirs(D,exist_ok=True)
with sync_playwright() as p:
    c=Class(p,'S'+str(int(time.time())%1000000),tv=None,pads=((W0,H0),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button','삼색이'); g.wait_for_timeout(2000); press(g,'#home button',A[1] if len(A)>1 else '놀이터'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(1500)
    g.evaluate("()=>{const k=sessionStorage.getItem('nb-kid');__v0.add('set',{s:'shop',v:1});__v0.add('coin',{k,u:'t',v:500});}"); g.evaluate("()=>{__play.shop?__play.shop():__play.go(4)}"); g.wait_for_selector('#shop .gd',timeout=20000); g.wait_for_timeout(1800); F=[]
    def snap(n): f=f'{D}{W0}_{n}.png'; c.snap(g,f); F.append(f)
    snap('0'); g.evaluate("__t.G.manual=true"); g.evaluate("document.querySelector('#shop .gd[data-id=straw]').click()")
    for i in range(12):
        g.evaluate("()=>{__t.frame(1/30);__t.frame(1/30);if(%d>8){for(let i=0;i<5;i++)__t.frame(1/30)}}"%i); 
        if i in (1,3,5,7,8,10): snap(f's{i}')
    g.evaluate("__t.G.manual=false"); g.wait_for_timeout(900); print(c.err[:3]); I=[Image.open(f).convert('RGB') for f in F]; I=[i.resize((int(i.width*520/i.height),520)) for i in I]; M=Image.new('RGB',(sum(i.width+6 for i in I),520)); x=0
    for i in I: M.paste(i,(x,0)); x+=i.width+6
    M.save(f'{D}all_{W0}.jpg',quality=86); c.close()
