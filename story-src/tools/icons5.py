# 2챕터 그림(투명 바탕): 곰, 벌, 솜, 공, 벽, 못, 톱, 몸, 목, 묵, 문, 감, 볼, 도장 물건 여섯
import sys, base64, io; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
OUT='/home/claude/ch1/co/img/'
def save(im,name,n=200,pad=.04):
    b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); im=im.crop(b); s=int(max(im.size)*(1+pad*2)); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(im,((s-im.width)//2,(s-im.height)//2)); c.resize((n,n),Image.LANCZOS).save(OUT+name+'.webp',quality=88); return c.resize((220,220),Image.LANCZOS)
T=[('w-bee','Bee+BeeWing@.02,.155,-.01,1,1,1,0,0,.5+BeeWing@-.02,.155,-.01,-1,1,1,0,0,-.5',{'yaw':.6,'pit':.25},200),('w-cotton','Cotton',{'yaw':.2,'pit':.25},200),('w-ball','Ball',{'yaw':.35,'pit':.3},200),('w-wall','Panel',{'yaw':.3,'pit':.15},200),('w-nail','Nail',{'yaw':.3,'pit':.45},180),('w-saw','Saw',{'yaw':.15,'pit':.1},200),('w-body','Body',{'yaw':.15,'pit':.12},200),('w-jelly','Jelly',{'yaw':.45,'pit':.4},200),('w-door','Door',{'yaw':.3,'pit':.1},200),('w-gam','Gam',{'yaw':.3,'pit':.3},200),
 ('m-tri','TriBlock',{'yaw':.35,'pit':.66},260),('m-barrel','Tong',{'yaw':.1,'pit':.55},260),('m-crate','Crate',{'yaw':.55,'pit':.55},260),('m-cheese','Cheese',{'yaw':.35,'pit':.62},260),('m-block','Block',{'yaw':.55,'pit':.55},260),('m-cup','Cup',{'yaw':.3,'pit':.5},260)]
CHEEK='''<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 200 200"><circle cx="100" cy="104" r="84" fill="#ffe0c2" stroke="#d99a6a" stroke-width="7"/><path d="M22 86C20 34 66 12 102 14c44 2 78 30 76 74-18-6-30-20-36-36-28 26-74 34-120 34z" fill="#7a4a34"/><circle cx="68" cy="104" r="8" fill="#3a2922"/><circle cx="132" cy="104" r="8" fill="#3a2922"/><path d="M84 142q16 14 32 0" fill="none" stroke="#a5553f" stroke-width="7" stroke-linecap="round"/><ellipse cx="44" cy="132" rx="21" ry="16" fill="#ff8d8d"/><ellipse cx="156" cy="132" rx="21" ry="16" fill="#ff8d8d"/></svg>'''
if __name__=='__main__':
  with sync_playwright() as p:
      b,g=open_page(p,'http://127.0.0.1:5500/tools/icons3.html',560,560); g.wait_for_function('window.__ready',timeout=120000); L=[]
      for n,m,o,q in T: L.append(save(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([a,b])=>thing(a,b)',[m,o]).split(',')[1]))).convert('RGBA'),n,q))
      g.set_content('<body style="margin:0;background:none">'+CHEEK); L.append(save(Image.open(io.BytesIO(g.screenshot(omit_background=True,clip={'x':0,'y':0,'width':400,'height':400}))).convert('RGBA'),'w-cheek')); b.close()
      # 곰: 손 흔드는 모습, 목이 늘어난 모습. 그리고 이야기 표지
      b,g=open_page(p,'http://127.0.0.1:5500/tools/lab.html?t=1',800,800); g.wait_for_function('window.__ready',timeout=120000)
      for n,js in (('w-bear',"bear.face=-.12;bear.clip=['Wave_Loop'];bear.feel(\'base\',0);step(40)"),('w-neck',"bear.clip=null;bear.face=-.1;bear.neck=.42;step(30)")):
          u=g.evaluate("js=>{eval(js); return only()}",js); L.append(save(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'),n,300 if n=='w-bear' else 200))
      b.close()
  W=Image.new('RGB',(10*224,-(-len(L)//10)*224),'#ffe9cf'); [W.paste(i,(j%10*224,j//10*224),i) for j,i in enumerate(L)]; W.save('/tmp/ic.jpg',quality=88)

