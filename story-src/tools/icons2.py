import sys, base64, io; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT='/home/claude/ch1/co/img/'
def save(u,name,n=200,pad=.04):
    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); im=im.crop(b); s=int(max(im.size)*(1+pad*2)); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(im,((s-im.width)//2,(s-im.height)//2)); c.resize((n,n),Image.LANCZOS).save(OUT+name+'.webp',quality=88); return c.resize((300,300),Image.LANCZOS)
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/site/icons.html',560,560); g.wait_for_function('window.__ready',timeout=120000); L=[]
    for n,m,o in [('comb-a','CombA',{'yaw':0,'pit':1.35}),('comb-b','CombB',{'yaw':0,'pit':1.35}),('comb-c','CombC',{'yaw':0,'pit':1.35}),('w-pear','Pear',{'yaw':.4,'pit':.25}),('w-boat','Dinghy',{'yaw':.7,'pit':.35}),('mill','Mill',{'yaw':.3,'pit':.5})]: L.append(save(g.evaluate('([a,b])=>thing(a,b)',[m,o]),n))
    b.close()
c=Image.open(OUT+'cat-orange.webp').convert('RGBA'); a=c.getchannel('A'); s=Image.new('RGBA',c.size,(73,50,74,255)); s.putalpha(a); d=ImageDraw.Draw(s); f=ImageFont.truetype('/home/claude/ch1/tools/Jua.ttf',190); w=d.textlength('?',font=f); d.text(((c.width-w)/2,c.height*.12),'?',font=f,fill='#ffe08a'); s.save(OUT+'who.webp',quality=88); L.append(s.resize((300,300)))
W=Image.new('RGB',(len(L)*310,310),'#ffe9cf'); [W.paste(i,(j*310,5),i) for j,i in enumerate(L)]; W.save('/tmp/icons2.png')
