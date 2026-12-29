# 닭 견준 그림 한 장 → out/닭 다시 만든 것.jpg (hen_over.py, hen_shot.py 를 돌린 뒤)
from PIL import Image, ImageDraw, ImageFont
O=Image.open('/home/claude/ch1/shots/hen_over.jpg'); H=Image.open('/home/claude/ch1/shots/hen.jpg'); W=H.width; Z=W//5; h0=H.height-2*Z; BG=(248,244,232)
F=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',34); k=O.height//3; fit=lambda i:i.resize((2100,round(i.height*2100/i.width)),1); N=round(Z*2100/W)
def row(r):      # 칸마다 닭 둘레만 잘라 키움
    o=Image.new('RGB',(2100,590),BG)
    for i in range(5): c=r.crop((i*Z,0,(i+1)*Z,Z)).resize((610,610),1); o.paste(c.crop((95,10,515,600)),(i*420,0))
    return o
R=[('받은 그림',fit(H.crop((0,60,W,h0)))),('새 닭 (게임 화면 빛)',row(H.crop((0,h0,W,h0+Z)))),('표정과 걷기',row(H.crop((0,h0+Z,W,h0+2*Z)))),('겹쳐 본 선: 빨강은 그림, 파랑은 새 닭',fit(O.crop((0,2*k,O.width,3*k))))]
T=Image.new('RGB',(2100,sum(r.height+56 for _,r in R)),BG); d=ImageDraw.Draw(T); y=0
for n,r in R: T.paste(r,(0,y+56)); d.text((24,y+8),n,font=F,fill=(70,55,45)); y+=r.height+56
T.save('/home/claude/ch1/out/닭 다시 만든 것.jpg',quality=90); print(T.size)
