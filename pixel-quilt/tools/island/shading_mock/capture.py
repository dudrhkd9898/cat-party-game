# 셰이딩 방식 시안(2026-12-13, 사용자: 셰이딩 각각 어떤 느낌일지 보고싶은데 일부화면만 해서 보여줄 수 있어?)
# 1단계: 시험 화면(island-slice.html, 원래 지형 + 텍스처)의 같은 자리를 재료별로 찍음
#   바탕색(uIslDebug 3)·햇빛만(하늘·땅 빛 0)·둘레 빛만(햇빛 0)·면 방향(세계 좌표)·카메라에서 거리 + 넓은 화면(공기감용)
# 실행: 개발 서버(cd pixel-quilt && npx vite --port 5413) 를 켠 뒤 OUT=/tmp/shading_mock/ python3 capture.py → python3 compose.py
# 게임 셰이더는 건드리지 않음(시험용 고리 __slice 와 재질 덮어쓰기만 씀)
import json, os, sys
from playwright.sync_api import sync_playwright
W, H = 1440, 810
D = os.environ.get('OUT', '/tmp/shading_mock/'); os.makedirs(D, exist_ok=True)
NV = '''varying vec3 vN; void main() { vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'''
NF = '''varying vec3 vN; void main() { gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0); }'''
DV = '''varying float vD; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }'''
DF = '''uniform vec2 uR; varying float vD; void main() { gl_FragColor = vec4(vec3(clamp((vD - uR.x) / uR.y, 0.0, 1.0)), 1.0); }'''
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
    pg.goto('http://127.0.0.1:5413/island-slice.html?ui=0&still=1&ground=tex&tag=0'); pg.wait_for_function('window.__slice && window.__slice.ready', timeout=300000)
    pg.evaluate('''() => { const s = window.__slice; let r = s.terrainTexS; while (r.parent) r = r.parent; window.__scene = r;
      const SM = s.look.fallMaterial().constructor; window.__SM = SM; }''')
    def shot(name, js='', wait=2600):
        pg.evaluate('() => { ' + js + '; __slice.redraw(); }'); pg.wait_for_timeout(wait)
        pg.screenshot(path=f'{D}{name}.png')
    def views(pre, d, x, y, z, full=True):
        shot(pre + 'base', f'__slice.set({{dist:{d}}}); __slice.go({x},{y},{z})', 3000)
        info = pg.evaluate('''() => { const c = __slice.cam, u = __slice.look.uniforms, s = __slice.sun;
          return { cam: Array.from(c.matrixWorld.elements), sunPos: [s.position.x, s.position.y, s.position.z], sunTgt: [s.target.position.x, s.target.position.y, s.target.position.z],
            smSun: u.uSmSun.value.toArray(), smSky: u.uSmSky.value.toArray(), smGnd: u.uSmGnd.value.toArray(), smP: u.uSmP.value.toArray(), ortho: c.isOrthographicCamera, top: c.top, near: c.near, far: c.far,
            dist: c.position.distanceTo(new c.position.constructor(0, 0, 0)) }; }''')
        if full:
            shot(pre + 'alb', '__slice.look.uniforms.uIslDebug.value = 3')
            shot(pre + 'sun', '__slice.look.uniforms.uIslDebug.value = 0; window.__k = [__slice.look.uniforms.uSmSky.value.clone(), __slice.look.uniforms.uSmGnd.value.clone()]; __slice.look.uniforms.uSmSky.value.set(0,0,0); __slice.look.uniforms.uSmGnd.value.set(0,0,0)')
            shot(pre + 'amb', '__slice.look.uniforms.uSmSky.value.copy(__k[0]); __slice.look.uniforms.uSmGnd.value.copy(__k[1]); window.__k2 = __slice.look.uniforms.uSmSun.value.clone(); __slice.look.uniforms.uSmSun.value.set(0,0,0)')
            shot(pre + 'nrm', '__slice.look.uniforms.uSmSun.value.copy(__k2); __scene.overrideMaterial = new __SM({ vertexShader: ' + json.dumps(NV) + ', fragmentShader: ' + json.dumps(NF) + ' })')
        # 거리: 카메라에서 앞쪽 거리(m). 범위는 화면에 보이는 것에 맞춰 넉넉히
        lo, rng = 105.0, 30.0      # 카메라는 겨냥한 곳에서 120m 쯤 떨어져 있음(평행 카메라)
        shot(pre + 'dep', f'__scene.overrideMaterial = new __SM({{ uniforms: {{ uR: {{ value: {{ x: {lo}, y: {rng} }} }} }}, vertexShader: ' + json.dumps(DV) + ', fragmentShader: ' + json.dumps(DF) + ' })')
        pg.evaluate('() => { __scene.overrideMaterial = null; __slice.redraw(); }'); pg.wait_for_timeout(1500)
        info['depthRange'] = [lo, rng]
        return info
    out = {'near': views('n_', 5, -3.5, 3.6, 1.6), 'far': views('f_', 20, -4.0, 6.0, 2.5, full=False)}
    json.dump(out, open(D + 'info.json', 'w'), indent=1)
    print('오류', errs[:3]); b.close()
