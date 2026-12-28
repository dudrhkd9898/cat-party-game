# 새 문제에 쓰는 그림(투명 바탕): 닭, 흙, 빗 묶음, 깃발, 생선 상자, 생선
import sys, base64, io; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
OUT='/home/claude/ch1/co/img/'
def save(u,name,n=200,pad=.04):
    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); im=im.crop(b); s=int(max(im.size)*(1+pad*2)); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(im,((s-im.width)//2,(s-im.height)//2)); c.resize((n,n),Image.LANCZOS).save(OUT+name+'.webp',quality=88); return c.resize((300,300),Image.LANCZOS)
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/icons3.html',560,560); g.wait_for_function('window.__ready',timeout=120000); L=[]
    for n,m,o,q in [('w-hen','Hen+HenEye',{'yaw':-.5,'pit':.18},320),('w-soil','Soil',{'yaw':-.3,'pit':.3},320),('bundle','Bundle',{'yaw':-.38,'pit':.80},260),('flag','Flag',{'yaw':.05,'pit':.1},160),('fish','Fish0',{'yaw':.15,'pit':.35},140),('box','Crate@0,0,0,1.15,.62,1.0,0,0,0+Fish0@-.09,.16,.06,1,1,1,0,.5,1.1+Fish1@.02,.15,.07,1,1,1,0,-.2,1.3+Fish2@.10,.185,.0,1,1,1,0,.7,1.15+Fish1@-.04,.17,-.05,1,1,1,0,.3,1.4+Fish0@.07,.17,-.06,1,1,1,0,2.4,1.2',{'yaw':.42,'pit':.42},240),('w-moon','Moon*.5+MoonFace',{'yaw':.05,'pit':.05},200),('oar','Oar',{'yaw':0,'pit':1.35},200)]: L.append(save(g.evaluate('([a,b])=>thing(a,b)',[m,o]),n,q))
    b.close()
W=Image.new('RGB',(len(L)*310,310),'#ffe9cf'); [W.paste(i,(j*310,5),i) for j,i in enumerate(L)]; W.save('/home/claude/ch1/shots/icons4.png')
