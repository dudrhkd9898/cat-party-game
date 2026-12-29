# 받은 그림의 한 자리를 크게 잘라 눈금(그림의 점)과 함께 보여 줌: python3 grid.py 13.png x0 y0 x1 y1 배 out.png [눈금 간격]
import sys; from PIL import Image, ImageDraw, ImageFont, ImageEnhance
f,x0,y0,x1,y1,k,o=sys.argv[1],*map(int,sys.argv[2:7]),sys.argv[7]; st=int(sys.argv[8]) if len(sys.argv)>8 else 10; im=Image.open('/home/claude/ch1/ref2/'+f).convert('RGB').crop((x0,y0,x1,y1)); im=im.resize(((x1-x0)*k,(y1-y0)*k),3); im=ImageEnhance.Contrast(im).enhance(1.5); d=ImageDraw.Draw(im,'RGBA'); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',max(11,k*2))
for x in range((x0+st-1)//st*st,x1,st): d.line([((x-x0)*k,0),((x-x0)*k,im.height)],fill=(255,0,0,150 if x%50==0 else 70)); d.text(((x-x0)*k+2,1),str(x),font=F,fill=(200,0,0,255))
for y in range((y0+st-1)//st*st,y1,st): d.line([(0,(y-y0)*k),(im.width,(y-y0)*k)],fill=(0,0,255,150 if y%50==0 else 70)); d.text((1,(y-y0)*k+1),str(y),font=F,fill=(0,0,200,255))
im.save(o); print(im.size)
