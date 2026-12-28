# 3챕터부터의 그림(투명 바탕): 집 넷, 갈매기, 불독, 대왕 갈매기 등 → co/img
import sys, base64, io; sys.path.insert(0,'/home/claude/ch1/tools'); from icons5 import save, OUT
from shot import *
from PIL import Image
GULL='Gull+GullEye+GullFoldL+GullFoldR+GullLegs'
T=[('housea','HouseA',{'yaw':.3,'pit':.12},220),('houseb','HouseB',{'yaw':.3,'pit':.12},220),('housec','HouseC',{'yaw':.3,'pit':.12},220),('housed','HouseD',{'yaw':.3,'pit':.12},220),('w-gull',GULL,{'yaw':.35,'pit':.08},200),('w-king',GULL+'+Crown0@0,.86,.02,.55,.55,.55+Crown1@0,.86,.02,.55,.55,.55+Crown2@0,.86,.02,.55,.55,.55',{'yaw':.35,'pit':.08},200),('w-dog','DogBody+DogHead',{'yaw':.35,'pit':.08},200),
 ('i-bowl','Bowl',{'yaw':.3,'pit':.4},200),('i-diary','Diary',{'yaw':.25,'pit':1.0},220),('i-lantern','Lantern',{'yaw':.3,'pit':.12},200),('i-crown','Crown0+Crown1+Crown2',{'yaw':.2,'pit':.3},220),('i-crown0','Crown0',{'yaw':.2,'pit':.3},220),('i-crown1','Crown1',{'yaw':.2,'pit':.3},220),('i-crown2','Crown2',{'yaw':.2,'pit':.3},220),('i-comb','CombA',{'yaw':.1,'pit':.9},200),('i-tower','Tower',{'yaw':.3,'pit':.1},240),('i-bone','Bone',{'yaw':.3,'pit':.5},200),('i-throne','Throne',{'yaw':.3,'pit':.15},200),('i-lamp','LampBody+LampGlow*1',{'yaw':.4,'pit':.2},200)]
if __name__=='__main__':
    only=sys.argv[1].split(',') if len(sys.argv)>1 else None; L=[]
    with sync_playwright() as p:
        b,g=open_page(p,'http://127.0.0.1:5500/tools/icons3.html',640,640); g.wait_for_function('window.__ready',timeout=120000)
        for n,t,o,s in T:
            if only and n not in only: continue
            L.append(save(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([a,b])=>thing(a,b)',[t,o]).split(',')[1]))).convert('RGBA'),n,s))
        b.close()
    W=Image.new('RGB',(5*224,((len(L)+4)//5)*224),'#ffe9cf'); [W.paste(i,(j%5*224,j//5*224),i) for j,i in enumerate(L)]; W.save('/home/claude/ch1/shots/icons6.png')
