# 이야기 지도와 끝 카드에 쓰는 그림: 그 장면을 틀어 놓고 글자 없이 찍음. bookpic.py 챕터 장면 '{카메라}' [기다릴 초] [더 부를 식]. 환경 OUT=파일 이름(없으면 book챕터)
import sys; sys.path.insert(0,'/home/claude/ch1/tools'); from co_open import *
from PIL import Image
CH=int(sys.argv[1]); step=sys.argv[2]; cam=sys.argv[3]; sec=float(sys.argv[4]) if len(sys.argv)>4 else 1; more=sys.argv[5] if len(sys.argv)>5 else ''
with sync_playwright() as p:
    c=Class(p,'B'+str(int(time.time())%1000000),tv=(1200,800),pads=((800,1165),),step=step,ch=CH)
    for k in (0,1):
        for g in c.G: g.wait_for_function("window.__t && __t.ch===%d && document.querySelector('#load').hidden"%CH,timeout=170000)
        c.G[0].wait_for_timeout(2500)
    [q.evaluate('__t.G.blind=true') for q in c.G]; g=c.G[1]; g.wait_for_function('__t.my()>=0'); g.click('#pickList button[data-n="삼색이"]'); g.wait_for_timeout(200); g.click('#pickGo'); g.wait_for_timeout(900); t=c.G[0]; t.evaluate("document.querySelector('#hGo').click()"); t.wait_for_function('__t.G.playing',timeout=60000); t.wait_for_timeout(int(sec*1000))
    t.add_style_tag(content='body>*:not(canvas):not(#gl){display:none!important}#gl{display:block!important}'); t.evaluate("async([cam,more])=>{ const S=await import('./js/stage.js'); window.__t.G.blind=false; if(more) await (new Function('S','G','return (async()=>{'+more+'})()'))(S,__t.G); S.shot(JSON.parse(cam),{now:true}); for (const c of __t.G.team) if (c) c.mark.material.opacity = 0; for(let i=0;i<4;i++){ S.shot(JSON.parse(cam),{now:true}); __t.frame(.02);} __t.G.manual=true; }",[cam,more])
    t.screenshot(path='/tmp/b.png'); c.close()
OUT=os.environ.get('OUT') or f'book{CH}'; W,H=Image.open(f'/home/claude/ch1/co/img/{OUT}.webp').size; im=Image.open('/tmp/b.png').convert('RGB'); k=max(W/im.width,H/im.height); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); x,y=(im.width-W)//2,(im.height-H)//2; im.crop((x,y,x+W,y+H)).save(f'/home/claude/ch1/co/img/{OUT}.webp',quality=88); im.resize((420,int(420*im.height/im.width))).save(f'/home/claude/ch1/shots/bk{OUT}.png')
