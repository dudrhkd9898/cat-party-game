# co/ 에서 올릴 것만 pub3/ 로. 코드(js, nb, 작은 lib, style.css)는 v/<표식>/ 아래에 두어, 새로 올리면 옛 파일과 섞이지 않게 함. 큰 파일은 제자리에 두고 주소 뒤에 표식을 붙임
import os, re, shutil, hashlib, json, glob, subprocess
for f in ('slim','lod'): subprocess.run(['node',f'/home/claude/ch1/tools/lod/{f}.mjs'],check=True,stdout=subprocess.DEVNULL)      # 새로 구운 묶음의 쓸데없는 세모를 덜고, 그림자용 가벼운 모양을 넣음
A='/home/claude/ch1/co'; P='/home/claude/ch1/pub3'; shutil.rmtree(P,ignore_errors=True); os.makedirs(P)
H=lambda f: hashlib.md5(open(f,'rb').read()).hexdigest()[:8]
code=sorted([f for f in glob.glob(A+'/js/*.js') if not f.endswith('/lab.js')]+glob.glob(A+'/nb/**/*.*',recursive=True)+[A+'/lib/qrcode.mjs',A+'/style.css',A+'/teacher.css']); ver=hashlib.md5(b''.join(open(f,'rb').read() for f in code)).hexdigest()[:8]; V=f'{P}/v/{ver}'
for f in code: t=V+f[len(A):]; os.makedirs(os.path.dirname(t),exist_ok=True); shutil.copy(f,t)
for n in ('style.css','teacher.css'): s=open(f'{V}/{n}',encoding='utf-8').read(); s=re.sub(r'url\((["\']?)(?!data:|#|https?:)([^)"\']+)\1\)',lambda m:f'url(../../{m[2]})',s); open(f'{V}/{n}','w',encoding='utf-8').write(s)
OLD={'have','new','more','two','kit3','play'}      # 이제 안 쓰는 옛 모양 묶음
drop=lambda f: (f.endswith('.json') and os.path.basename(f)[:-5] in OLD) or f.endswith('-pic.json') or f.endswith('drawn.json') or f.endswith('rapier.js') or f.endswith('qrcode.mjs')
big=[f for d in ('data','audio','fonts','img','lib') for f in glob.glob(f'{A}/{d}/**/*.*',recursive=True) if os.path.isfile(f) and not drop(f)]
for f in big: t=P+f[len(A):]; os.makedirs(os.path.dirname(t),exist_ok=True); shutil.copy(f,t)
tab={os.path.relpath(f,A):H(f) for f in big if re.match(r'(data|audio)/(?!say/)',os.path.relpath(f,A))}      # audio/say 는 이름이 곧 표식(문장이 바뀌면 이름도 바뀜)
h=open(A+'/index.html',encoding='utf-8').read()
for a,b in ((' href="style.css"',f' href="v/{ver}/style.css"'),('<script type="module" src="js/main.js"></script>',f'<script>window.__v={json.dumps(tab,separators=(",",":"))}</script>\n<script type="module" src="v/{ver}/js/main.js"></script>')): assert h.count(a)==1,a; h=h.replace(a,b)
open(P+'/index.html','w',encoding='utf-8').write(h); h=open(A+'/teacher.html',encoding='utf-8').read()
for a,b in ((' href="teacher.css"',f' href="v/{ver}/teacher.css"'),(' src="js/teacher.js"',f' src="v/{ver}/js/teacher.js"')): assert h.count(a)==1,a; h=h.replace(a,b)
open(P+'/teacher.html','w',encoding='utf-8').write(h); shutil.copy(A+'/bye.html',P+'/bye.html'); subprocess.run(['chmod','-R','a+rX',P]); n=sum(len(f) for _,_,f in os.walk(P)); print('표식',ver,'파일',n,'개',subprocess.run(['du','-sh',P],capture_output=True,text=True).stdout.split()[0])
