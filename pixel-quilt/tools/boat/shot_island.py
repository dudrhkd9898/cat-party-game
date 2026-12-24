# 종이배 하늘 끝에 보이는 냥봉섬 그림: 타이틀 섬 모형을 투명 바탕으로 찍음 → public/boat/isle.webp. 개발 서버(5413)를 켜고 실행: python3 tools/boat/shot_island.py
import re, os, io, base64
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'boat', 'isle.webp'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']); pg = b.new_page(viewport={'width': 640, 'height': 480})
    def r(route):
        x = route.fetch(); t = x.text(); t, n = re.subn(r'const scene = new THREE\.Scene\(\), cam =', 'const scene = window.__scene = new THREE.Scene(), cam = window.__cam =', t); assert n == 1; t = t.replace('scene.add(gltf.scene);', 'scene.add(gltf.scene); window.__isle = gltf.scene; window.__T3 = THREE; window.__sun = sun;'); route.fulfill(response=x, body=t)
    pg.route('**/src/title.js*', r); pg.goto('http://127.0.0.1:5413/title.html?still=1&ui=0&n=0'); pg.wait_for_function('!!window.__isle', timeout=120000); pg.wait_for_timeout(3000)
    d = pg.evaluate('''() => { const T = window.__T3, S = window.__scene, I = window.__isle; for (const o of S.children) if (!o.isLight && o !== I && o !== window.__sun.target) o.visible = false; S.background = null; S.fog = null;
      const c = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setClearColor(0, 0); R.setSize(1024, 768, false); R.shadowMap.enabled = true; const bb = new T.Box3().setFromObject(I), m = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3());
      const cam = new T.PerspectiveCamera(20, 1024 / 768, 0.1, 200); cam.position.set(m.x, m.y + 0.35, m.z + 17); cam.lookAt(m.x, m.y, m.z); R.render(S, cam); return [c.toDataURL('image/png'), [m.toArray(), s.toArray()]]; }''')
    print(d[1]); b.close()
im = Image.open(io.BytesIO(base64.b64decode(d[0].split(',')[1]))).convert('RGBA'); im = im.crop(im.getbbox()); im = im.resize((512, round(512 * im.height / im.width)), Image.LANCZOS); im.save(OUT, quality=88); print(im.size, os.path.getsize(OUT))
bg = Image.new('RGBA', im.size, '#cfe2ee'); bg.alpha_composite(im); bg.convert('RGB').save('/tmp/five/isle.png')
