# 점 색 부품 보기: python3 pt.py cloud 'Boss+BossEyes,Dark|40' 파일.jpg '{"cols":4}'
import sys, io, base64, json; sys.path.insert(0,'/home/claude/ch1/tools'); from shot import *
from PIL import Image
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=open_page(p,f'http://127.0.0.1:5500/tools/pt.html?f={sys.argv[1]}',500,500); g.on('pageerror',lambda e:print('!!',str(e)[:400])); g.wait_for_function('window.__ready',timeout=60000); u=g.evaluate('([n,o])=>see(n,o)',[sys.argv[2].split(','),json.loads(sys.argv[4]) if len(sys.argv)>4 else {}]); Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).save(sys.argv[3],quality=92); b.close()
