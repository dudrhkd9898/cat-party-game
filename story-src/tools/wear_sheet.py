# 옷 스물하나를 한 장에: 고양이를 바꿔 가며 → out/모자와 옷.jpg
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
H='sprout ribbon party beret straw garland wool fishhat cook chick witch crown'.split(); L=[({'hat':h},0,.40,.62) for h in H]+[({'face':'glasses'},.25,.36,.50),({'face':'shades'},.25,.36,.50),({'back':'scarf'},.3,.28,.66),({'back':'cape'},2.6,.27,.70),({'back':'bag'},2.6,.27,.70),({'back':'wings'},2.7,.27,.70),({'back':'balloon'},.3,.40,1.05),({'hat':'witch','back':'cape','face':'glasses'},.45,.32,.86),({'hat':'straw','back':'bag','face':'shades'},-.45,.32,.80)]
K=['calico','fold_white','orange','tux','sand','fold_gray','hood']; Z=360
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/wear.html?k='+','.join(K),Z,Z); g.wait_for_function('window.__ready',timeout=170000); R=[]
    for i,(w,y,h,ww) in enumerate(L):
        k=K[(i*3+i//7)%7]; g.evaluate("([k,w])=>{put(k,w); C[k].want=0;}",[k,w]); g.evaluate("([k,y])=>{C[k].want=y;C[k].face=y;run(k,null,1.2)}",[k,y]); R.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("([k,o])=>view(k,o)",[k,dict(face=y,w=ww,h=h,pit=7)]).split(',')[1]))).convert('RGB')); g.evaluate("(k)=>put(k,{})",k)
    b.close()
n=7; W=Image.new('RGB',(n*Z,3*Z),'#f6f1e5'); [W.paste(i,(j%n*Z,j//n*Z)) for j,i in enumerate(R)]; W.save('/home/claude/ch1/out/모자와 옷.jpg',quality=90); W.resize((1400,600)).save('/home/claude/ch1/shots/m.jpg',quality=90)
