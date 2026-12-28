# 옷이 고양이에게 맞는지: 옷마다 앞모습과 옆모습을 찍어 한 장으로 → shots/fit.jpg. co_fit.py [고양이]
import sys, io; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
src=open('/home/claude/ch1/tools/co_solo.py').read(); sys.argv=sys.argv[:1]+['800','1165']+sys.argv[1:]; exec(src[src.index('W,H='):src.index('with sync_playwright')]); CAT=sys.argv[3] if len(sys.argv)>3 else '삼색이'
with sync_playwright() as p:
    c=Class(p,'F'+str(int(time.time())%1000000),tv=None,pads=((900,900),),quick=True); g=c.G[0]; ready(g); g.wait_for_timeout(1500); press(g,'#pickSolo button','혼자 하기'); g.wait_for_timeout(1500); ready(g); g.wait_for_timeout(1000); press(g,'#home button',CAT); g.wait_for_timeout(2000); press(g,'#home button','놀이터'); g.wait_for_timeout(1500); ready(g); g.wait_for_function('window.__play',timeout=60000); g.wait_for_timeout(1500)
    g.add_style_tag(content='body>*:not(canvas):not(#gl){display:none!important}#gl{display:block!important}'); I=g.evaluate("async()=>{ window.D=await import('./js/dress.js'); window.SG=await import('./js/stage.js'); const W=(await import('./js/goods.js')).WEAR; __t.G.on=false; __t.G.me.mark.visible=false; return W.filter(w=>w.slot!=='step').map(w=>[w.id,w.slot]); }"); L=[]
    for id,slot in I:
        for yaw in ((0,.9) if slot!='back' else (.6,2.6)):
            g.evaluate("([id,slot,yaw])=>{ const m=__t.G.me; m.x=0;m.y=-2.2;m.want=null;m.face=yaw;m.sp=0; D.outfit(m,{[slot]:id}); SG.shot({x:0,y:-2.15,h:.32,w:.95,pit:6},{now:true}); }",[id,slot,yaw]); g.wait_for_timeout(260); g.evaluate("__t.G.me.mark.material.opacity=0"); c.snap(g,'/tmp/f.png'); L.append(Image.open('/tmp/f.png').convert('RGB').resize((230,230),Image.LANCZOS))
    c.close()
n=8; M=Image.new('RGB',(n*232,((len(L)+n-1)//n)*232)); [M.paste(i,(j%n*232,j//n*232)) for j,i in enumerate(L)]; M.save(T+'fit.jpg',quality=86); print(len(L))
