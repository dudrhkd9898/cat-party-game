"""미니게임 고르기에 쓰는 장면 사진: 바로 보기 화면(<게임>-game.html?watch=1)을 찍어 public/mini/<게임>.webp 로.
고양이 모형이나 게임 그림이 바뀌면 다시 돌림. 먼저 npx vite --port 5413 --host 127.0.0.1
python3 tools/ui/shots.py [게임 …]   (찍는 때 = AT 초, 한 게임에 WANT 장씩 /tmp/shots 에 남으니 마음에 드는 장을 골라 PICK 에 적음)"""
import base64, io, pathlib, sys, time
from PIL import Image, ImageEnhance
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'mini'; TMP = pathlib.Path('/tmp/shots'); TMP.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
GAMES = ['potato', 'raft', 'bell', 'fish', 'boat', 'fog', 'hide', 'dog', 'pull', 'mugung', 'dye', 'catnip', 'grill', 'yarn']; PICK = {'fish': 0, 'boat': 0, 'fog': 2, 'hide': 3, 'potato': 0, 'mugung': 1, 'dye': 0, 'catnip': 1, 'grill': 3, 'yarn': 3}
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
# 방울 훔치기는 소리가 나야 보이는 게임이라 그냥 찍으면 까맣다: 14초쯤 굴린 판에서 첫째 고양이가 대포를 쏘게 하고, 빛이 배 끝까지 닿은 0.9초 뒤를 찍음
CANNON = """() => { const B = __bell, S = B.G.S, q = {}, p = S.players[0]; B.skip(14); Object.assign(p, { x: 0.42, y: 2, net: null, stun: 0, hole: 0, meowT: -9 }); for (const o of S.players) q[o.kind] = { x: 0, y: 0, act: o === p }; B.G.step(1 / 60, q); for (let i = 0; i < 54; i++) { B.tick(1 / 60); if (i % 3 === 0) B.draw(1 / 20); } B.draw(1 / 60); }"""
def bell(b):
    pg = b.new_page(viewport={'width': 960, 'height': 540}); pg.goto('http://127.0.0.1:5413/bell-game.html?watch=1&still=1&seed=7'); pg.wait_for_function('window.__bell', timeout=90000, polling=300); pg.evaluate(CANNON)
    im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("document.querySelector('#view canvas').toDataURL('image/png').split(',')[1]")))).convert('RGB'); w, h = im.size
    im = im.crop([round(v) for v in (w * 0.215, h * 0.155, w * 0.785, h * 0.725)]).resize((480, 270), Image.LANCZOS); im = ImageEnhance.Brightness(im).enhance(1.4)   # 룰렛 창이 작아서 고양이 셋과 유령이 있는 곳만 크게, 조금 밝게
    im.save(TMP / 'bell.png'); im.save(OUT / 'bell.webp', quality=88); print('bell', flush=True); pg.close()
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for g in sys.argv[1:] or GAMES:
        if g == 'bell': bell(b); continue
        pg = b.new_page(viewport={'width': 800, 'height': 450}); pg.goto(f'http://127.0.0.1:5413/{g}-game.html?watch=1&seed=7')
        pg.wait_for_function("document.querySelector('.mh, .tg') || document.querySelector('canvas')", timeout=90000, polling=300); pg.add_style_tag(content='#view :not(canvas):not(:has(canvas)) { opacity: 0 !important; }')
        for i in range(4):
            time.sleep(9 if i == 0 else 6); im = Image.open(io.BytesIO(pg.screenshot(timeout=90000))).convert('RGB').crop(pg.evaluate("(() => { const r = document.querySelector('#view canvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })()")); h = min(im.height, im.width * 9 // 16); im = im.crop((0, (im.height - h) // 2, im.width, (im.height + h) // 2)).resize((480, 270), Image.LANCZOS); im.save(TMP / f'{g}{i}.png')
            if i == PICK.get(g, 2): im.save(OUT / f'{g}.webp', quality=82)
        print(g, flush=True); pg.close()
    b.close()
print('done')
