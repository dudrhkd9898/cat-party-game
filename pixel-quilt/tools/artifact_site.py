# claude.ai artifact 로 올릴 묶음 만들기: 빌드한 페이지 하나 + 그 페이지가 쓰는 JS·CSS + 딸린 파일.
# (그곳은 glb 파일을 그대로 둘 수 없어서 {"glb": "base64…"} 모양의 .json 으로 바꿔 넣는다: src/load-glb.js 가 그 모양을 읽음)
# 실행: python3 tools/artifact_site.py <빌드 폴더> <페이지.html> <결과 폴더> [glb:<경로>:<창 변수>] [copy:<경로>] [cdn:three@<버전>] …
#   예: python3 tools/artifact_site.py /tmp/dist island-slice.html /tmp/site glb:island/island-slice.glb:ISLAND_GLB copy:island/island-slice.json
#   glb:  빌드 폴더의 <경로>를 <결과>/<경로>.json 으로 바꿔 넣고, 페이지에 window.<창 변수> = "./<경로>.json" 을 심는다
#   copy: 빌드 폴더의 <경로>를 그대로 복사
#   cdn:  three 를 묶지 않은 빌드(tools/vite.artifact.mjs)일 때, 페이지에 importmap 을 심어 jsdelivr 에서 불러오게 함
import base64, json, os, re, shutil, sys
dist, page, out = sys.argv[1:4]
shutil.rmtree(out, ignore_errors=True); os.makedirs(os.path.join(out, 'assets'))
src = open(os.path.join(dist, page), encoding='utf-8').read()
inject = []; importmap = ''
for a in sys.argv[4:]:
    kind, path, *rest = a.split(':')
    if kind == 'cdn':
        base = 'https://cdn.jsdelivr.net/npm/' + path
        importmap = '<script type="importmap">' + json.dumps({'imports': {'three': base + '/build/three.module.js', 'three/addons/': base + '/examples/jsm/'}}) + '</script>\n    '
        continue
    dst = os.path.join(out, path); os.makedirs(os.path.dirname(dst), exist_ok=True)
    if kind == 'glb':
        json.dump({'glb': base64.b64encode(open(os.path.join(dist, path), 'rb').read()).decode()}, open(dst + '.json', 'w'))
        inject.append('window.%s = "./%s.json";' % (rest[0], path))
    else:
        shutil.copyfile(os.path.join(dist, path), dst)
if inject or importmap: src = src.replace('<head>', '<head>\n    ' + importmap + '<script>' + ' '.join(inject) + '</script>', 1)
if not any(x.startswith('copy:fonts/') for x in sys.argv[4:]): src = re.sub(r'@font-face\s*\{[^}]*\}', '', src)     # 글꼴 파일을 안 넣으면 글꼴 선언도 뺌(기기 글꼴로 보임)
src = src.replace('"/assets/', '"./assets/')
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(src)
seen = set(); todo = re.findall(r'assets/([\w.-]+\.(?:js|css))', src)
while todo:
    f = todo.pop()
    if f in seen: continue
    seen.add(f); t = open(os.path.join(dist, 'assets', f), encoding='utf-8').read().replace('"/assets/', '"./assets/')
    open(os.path.join(out, 'assets', f), 'w', encoding='utf-8').write(t)
    todo += [x for x in re.findall(r'["\'/]((?:[\w.-]+)\.js)["\']', t) if os.path.exists(os.path.join(dist, 'assets', x))]
total = 0
for root, _, files in os.walk(out):
    for f in files:
        p = os.path.join(root, f); total += os.path.getsize(p); print('%8d KB  %s' % (os.path.getsize(p) // 1024, os.path.relpath(p, out)))
print('모두', total // 1024, 'KB')
