# 옷 입혀 찍기: python3 wear_shot.py 나갈이름 'hat:straw,hat:witch' [orange,fold_white,sand] [앞각,옆각…] [너비 w] → shots/wear_<이름>.jpg
import sys,io,base64; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *; from PIL import Image
n=sys.argv[1]; L=[q.split(':') for q in sys.argv[2].split(',')]; K=(sys.argv[3] if len(sys.argv)>3 else 'orange,fold_white,sand').split(','); Y=[float(v) for v in (sys.argv[4] if len(sys.argv)>4 else '0,.9').split(',')]; w=float(sys.argv[5]) if len(sys.argv)>5 else .62; h=float(sys.argv[6]) if len(sys.argv)>6 else .42; Z=int(sys.argv[7]) if len(sys.argv)>7 else 300
with sync_playwright() as p:
    b,g=open_page(p,'http://127.0.0.1:5500/tools/wear.html?k='+','.join(K),Z,Z); g.on('pageerror',lambda e:print('!!',str(e)[:500])); g.wait_for_function('window.__ready',timeout=170000); R=[]
    for s,i in L:
        row=[]
        for k in K:
            g.evaluate("([k,s,i])=>put(k,{[s]:i})",[k,s,i]); g.evaluate("(k)=>run(k,null,.2)",k)
            for y in Y: row.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("([k,o])=>view(k,o)",[k,dict(face=y,w=w,h=h,pit=6)]).split(',')[1]))).convert('RGB'))
        R.append(row)
    b.close()
W=Image.new('RGB',(len(R[0])*Z,len(R)*Z)); [W.paste(i.resize((Z,Z)),(c*Z,r*Z)) for r,row in enumerate(R) for c,i in enumerate(row)]; W.save(f'/home/claude/ch1/shots/wear_{n}.jpg',quality=90); print(W.size)
