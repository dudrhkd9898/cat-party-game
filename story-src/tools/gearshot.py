import sys, io, base64, json; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
def shoot(f,names,out,**o):
    with sync_playwright() as p:
        b,g=open_page(p,f'http://127.0.0.1:5500/tools/gear.html?f={f}',600,600); g.wait_for_function('window.__ready',timeout=60000); u=g.evaluate('([n,o])=>see(n,o)',[names,o]); Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').save(out,quality=92); b.close()
if __name__=='__main__': shoot(sys.argv[1],sys.argv[2].split(','),sys.argv[3],**(json.loads(sys.argv[4]) if len(sys.argv)>4 else {}))
