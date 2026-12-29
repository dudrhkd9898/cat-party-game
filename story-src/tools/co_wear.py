# 옷 점검판: 고양이마다 옷마다 네 방향(앞, 옆, 뒤, 걷는 중 비스듬히). python3 co_wear.py 삼색이,턱시도 scarf,cape → shots/wear/<고양이>.jpg
import sys, io; A=sys.argv[1:]; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image, ImageDraw, ImageFont
src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+['800','1165']; exec(src[src.index('W,H='):src.index('with sync_playwright')]); D='/home/claude/ch1/shots/wear/'; os.makedirs(D,exist_ok=True)
CATS=A[0].split(',') if A else ['삼색이']; ONLY=A[1].split(',') if len(A)>1 else None; F=ImageFont.truetype('/home/claude/ch1/tools/Jua.ttf',18)
with sync_playwright() as p:
    c=Class(p,'W'+str(int(time.time())%1000000),tv=None,pads=((640,640),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button',CATS[0]); g.wait_for_timeout(2000); press(g,'#home button','놀이터'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(1500)
    g.add_style_tag(content='body>*:not(canvas):not(#gl){display:none!important}#gl{display:block!important}')
    I=g.evaluate("async()=>{ window.D=await import('./js/dress.js'); window.SG=await import('./js/stage.js'); window.AC=await import('./js/actors.js'); const W=(await import('./js/goods.js')).WEAR; __t.G.on=false; if(__t.G.me.mark) __t.G.me.mark.visible=false; return W.filter(w=>w.slot!=='step').map(w=>[w.id,w.slot,w.n]); }")
    if ONLY: I=[i for i in I if i[0] in ONLY]
    for cat in CATS:
        g.evaluate("""async(cat)=>{ const K=AC.KIND[cat]; await AC.loadHalf([K]); const G=__t.G; for(const a of G.actors) if(a!==window.__m&&a.g) a.g.visible=false; for(const c of G.scene.children) if(c.isSprite) c.visible=false; if(window.__m){ G.scene.remove(window.__m.g); G.actors.splice(G.actors.indexOf(window.__m),1); } const m=window.__m=new AC.Cat(G.W,G.scene,K,{x:0,y:-2.2}); G.actors.push(m); G.team[1]=m; }""",cat); L=[]
        for id,slot,n in I:
            for yaw,walk in ((0,0),(1.57,0),(3.14,0),(.7,1)):
                g.evaluate("([id,slot,yaw,walk])=>{ const m=__m; m.x=0;m.y=-2.2;m.want=null;if(window.__a){__a.hide(true)}m.face=yaw;m.clip=walk?['Jog_Fwd_Loop',.22]:['Idle_Loop',1.0]; D.outfit(m,{[slot]:id}); const gg=m.fit?.back; if(gg?.userData.hang){ gg.userData.on=false; } SG.shot({x:0,y:-2.15,h:.33,w:.96,pit:8},{now:true}); }",[id,slot,yaw,walk]); g.wait_for_timeout(230); c.snap(g,'/tmp/f.png'); im=Image.open('/tmp/f.png').convert('RGB').resize((210,210),Image.LANCZOS)
                if yaw==0: ImageDraw.Draw(im).text((6,4),n,font=F,fill='#402030')
                L.append(im)
        w=8; M=Image.new('RGB',(w*211,((len(L)+w-1)//w)*211)); [M.paste(i,(j%w*211,j//w*211)) for j,i in enumerate(L)]; M.save(D+cat+'.jpg',quality=88); print(cat,len(L),flush=True)
    c.close()
