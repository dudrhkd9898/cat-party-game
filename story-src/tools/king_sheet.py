# 대왕 갈매기 견준 그림 한 장 → out/대왕 갈매기 새로 만든 것.jpg (king_over.py, scene.py 12 tell 을 돌린 뒤)
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image, ImageDraw, ImageFont; import numpy as np
BG=(248,244,232); WW=2100; Z=840; ref=Image.open('/home/claude/ch1/ref2/13.png').convert('RGB')
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/king.html',Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:600])); g.wait_for_function('window.__ready',timeout=170000)
    def v(js='',**o):
        if js: g.evaluate("(s)=>{(0,eval)(s)}",js)
        return Image.open(io.BytesIO(base64.b64decode(g.evaluate("(o)=>view(o)",o).split(',')[1]))).convert('RGB')
    calm="king.blink=9;king.talk=0;king.mood=null;king.md=0;king.flap=0;king.wing=0;king.gl=9;king.tx=king.ty=0;king.low=0;king.fly=0;king.fat=0;"; f=dict(h=.585,w=1.62)
    def cut(js='',**o):      # 배경 색 둘로 찍어 모양만 오려 냄
        v(js,**o); g.evaluate("()=>G.scene.background.set('#ffffff')"); a=np.array(v('',dt=1e-5,**o)).astype(float); g.evaluate("()=>G.scene.background.set('#000000')"); b_=np.array(v('',dt=1e-5,**o)).astype(float); g.evaluate("()=>G.scene.background.set('#f8f4e8')")
        al=1-np.clip((a-b_).mean(2)/(a-b_).mean(2).max(),0,1); al[al<.02]=0; c=np.where(al[...,None]>.02,b_/np.maximum(al[...,None],.02),0); return Image.fromarray(np.dstack([c.clip(0,255),al*255]).astype('u1'),'RGBA')
    g.evaluate("()=>{ const W=G.W; window.__c=[W.sun.color.getHex(),W.hemi.color.getHex(),W.hemi.groundColor.getHex()]; W.sun.color.set('#ffffff'); W.hemi.color.set('#ffffff'); W.hemi.groundColor.set('#d8d6d2'); }")
    A=[cut(calm+"run(.6)",face=0,**f),cut(calm,face=-1.5708,**f),cut(calm,face=3.1416,**f),cut(calm,face=0,h=.5,w=1.6,pit=54),cut(calm+"king.flap=2;king.beat=0;run(.3);king.beat=-.2",face=0,h=.60,w=2.0)]
    g.evaluate("()=>{ const W=G.W,c=window.__c; W.sun.color.setHex(c[0]); W.hemi.color.setHex(c[1]); W.hemi.groundColor.setHex(c[2]); }")
    mood=lambda m,**o:v(calm+f"king.feel('{m}',3);king.flap=0;run(.8);king.blink=9;",h=.80,w=.95,**o)
    B=[mood('joy',face=.25),mood('wow',face=-.3),mood('sad',face=.25),mood('glare',face=-.2),v(calm+"run(.8);king.talk=1;run(.34);king.blink=9;",face=.45,dt=.001,h=.80,w=.95),v(calm+"king.talk=0;run(.6);king.blink=-.05;",face=0,dt=.001,h=.80,w=.95)]
    C=[v(calm+"run(.6)",face=0,h=.885,w=.50),v(calm,face=-.75,x=-.10,h=.885,w=.50),v(calm,face=-1.3,x=-.19,h=.885,w=.50)]
    b.close()
def same(L,boxes,h):      # 받은 그림과 같은 자리, 같은 키로 놓음
    o=Image.new('RGB',(WW,h),BG); k=WW/1430
    for m,(x0,y0,x1,y1) in zip(L,boxes): q=m.crop(m.getchannel('A').point(lambda a:255*(a>40)).getbbox()); t=(y1-y0)*k/q.height; q=q.resize((round(q.width*t),round(q.height*t)),1); o.paste(q,(round(((x0+x1)/2-55)*k-q.width/2),round((y0-192)*k)),q)
    return o
def row(L,h,box=None):
    n=len(L); w=WW//n; o=Image.new('RGB',(WW,h),BG)
    for i,m in enumerate(L):
        k=max(w/m.width,h/m.height); q=m.resize((round(m.width*k),round(m.height*k)),1); x=(q.width-w)//2; y=(q.height-h)//2; o.paste(q.crop((x,y,x+w,y+h)),(i*w,0))
    return o
r=ref.crop((55,192,1485,562)); O=Image.open('/home/claude/ch1/shots/king_over.jpg'); k=O.height//3; fit=lambda i:i.resize((WW,round(i.height*WW/i.width)),1); s=Image.open('/tmp/scene_12_sub_1.png').convert('RGB'); s2=Image.open('/tmp/scene_14_come_1.png').convert('RGB'); s=row([s.crop((60,0,1140,560)),s2.crop((60,0,1140,560))],545)
F=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',34)
R=[('받은 그림 (13번)',fit(r)),('새 대왕 갈매기 (그림처럼 흰 빛에서)',same(A,[(70,205,290,550),(319,205,595,555),(615,205,834,550),(866,265,1083,528),(1083,205,1471,552)],543)),('표정: 기쁨, 놀람, 슬픔, 노려봄, 말하기, 눈 깜빡임',row(B,350)),('눈: 얼굴에 판 눈구멍 안에 들어 있음',row(C,470)),('게임 안에서 (12챕터, 14챕터)',s),('겹쳐 본 선: 빨강은 그림, 파랑은 새 모델',fit(O.crop((0,2*k,O.width,3*k))))]
T=Image.new('RGB',(WW,sum(q.height+58 for _,q in R)),BG); d=ImageDraw.Draw(T); y=0
for n,q in R: T.paste(q,(0,y+58)); d.text((24,y+8),n,font=F,fill=(70,55,45)); y+=q.height+58
T.save('/home/claude/ch1/out/대왕 갈매기 새로 만든 것.jpg',quality=90); print(T.size)
