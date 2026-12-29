# 드릴 그림: 숲 어귀 장면 셋과 곰(받은 그림 옆에 게임 속 모델) → out/show/
from PIL import Image, ImageDraw, ImageFont
import os,glob
if not os.path.exists('/tmp/Jua.ttf'):
    from fontTools.ttLib import TTFont
    f=TTFont(glob.glob('/home/claude/ch1/co/**/Jua.woff2',recursive=True)[0]); f.flavor=None; f.save('/tmp/Jua.ttf')
F=ImageFont.truetype('/tmp/Jua.ttf',34)
def sc(p): return Image.open(p).convert('RGB').resize((900,540),Image.LANCZOS)
W=Image.new('RGB',(1800,1080),'#fbf6ea')
W.paste(sc('/tmp/scene_2_enter_1.png'),(0,0)); W.paste(sc('/tmp/scene_3_come_1.png'),(900,0)); W.paste(sc('/tmp/scene_2_night_1.png'),(0,540))
o=Image.open('/home/claude/ch1/shots/bear_over.jpg').convert('RGB'); a=o.crop((0,0,700,970)); b=o.crop((0,970,700,1940)); h=486; w=int(700*h/970)
W.paste(a.resize((w,h),Image.LANCZOS),(900+(450-w)//2,540+54)); W.paste(b.resize((w,h),Image.LANCZOS),(1350+(450-w)//2,540+54))
d=ImageDraw.Draw(W)
for x,t in ((900,'받은 그림'),(1350,'게임 속 곰')): q=d.textlength(t,font=F); d.text((x+(450-q)/2,540+10),t,font=F,fill='#4b2f3f')
W.save('/home/claude/ch1/out/show/2_3챕터_숲어귀와_곰.jpg',quality=88); W.resize((1100,660)).save('/tmp/sh2.jpg',quality=82)
