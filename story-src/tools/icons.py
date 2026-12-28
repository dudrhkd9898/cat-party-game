import sys, base64, io; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
OUT='/home/claude/ch1/site/img/'
def save(u,name,n=320,pad=.04):
    im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); im=im.crop(b); s=int(max(im.size)*(1+pad*2)); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(im,((s-im.width)//2,(s-im.height)//2)); c.resize((n,n),Image.LANCZOS).save(OUT+name+'.webp',quality=88); return c.resize((n,n),Image.LANCZOS)
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/site/icons.html',560,560); g.wait_for_function('window.__ready',timeout=120000); L=[]
    T=[('나무','TreeA',{}),('노','Oar',{'yaw':0,'pit':1.25,'rot':[0,.95,0]}),('모자','Hat',{'yaw':.35,'pit':.42}),('바지','Pants',{'yaw':0,'pit':.05}),('치마','Skirt',{'yaw':.15,'pit':.12}),('t0','Crown0+Crown1+Crown2',{'yaw':0,'pit':.18}),('t1','Crown0+Crown1+Crown2',{'yaw':.5,'pit':.5}),('t2','Plat',{'yaw':0,'pit':.7})]
    MORE={'배':'Dinghy','오리':'Duck','비버':'Beaver','바구니':'Basket','조개':'ShellB','소라':'ShellA','게':'Crab','바나나':'Banana','포도':'Grapes','토마토':'Tomato','오이':'Cucumber','두부':'Tofu','우유':'Milk','고구마':'SweetPotato','피자':'Pizza','무':'Radish','구두':'Shoes','버스':'Bus','기차':'Train','토끼':'Rabbit','개구리':'Frog','거미':'Spider','소':'Cow','고래':'Whale','새':'Gull+GullEye+GullFoldL+GullFoldR+GullLegs','나비':'BflyBody+BflyWing'}
    YAW={'배':.7,'버스':.5,'기차':.5,'소':.5,'비버':.35,'피자':0}; PIT={'조개':1.1,'피자':1.0,'소라':.8,'거미':.7,'게':.4,'나비':1.0,'오이':.6,'고구마':.7}
    if '-m' in sys.argv: T=[(n,m,{'yaw':YAW.get(n,.4),'pit':PIT.get(n,.3)}) for n,m in MORE.items()]
    if '-c' not in sys.argv: CATS=()
    else: CATS=('calico','hood','fold_gray','fold_cream','fold_white','sand','tux','orange','manul')
    for n,m,o in T: L.append(save(g.evaluate('([a,b])=>thing(a,b)',[m,o]),n,200 if '-m' in sys.argv else 320).resize((320,320)))
    for k in CATS: L.append(save(g.evaluate('([a,b])=>cat(a,b)',[k,{}]),'cat-'+k,360,.02).resize((320,320)))
    b.close(); W=Image.new('RGB',(6*330,-(-len(L)//6)*330),'#ffe9cf'); [W.paste(i,(j%6*330,j//6*330),i) for j,i in enumerate(L)]; W.save('/home/claude/ch1/shots/icons.png')
