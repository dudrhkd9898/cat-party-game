"""미니게임 고르기에 쓰는 장면 사진: 바로 보기 화면(<게임>-game.html?watch=1)을 찍어 public/mini/<게임>.webp 로.
고양이 모형이나 게임 그림이 바뀌면 다시 돌림. 먼저 npx vite --port 5413 --host 127.0.0.1
python3 tools/ui/shots.py [게임 …]   (찍는 때 = AT 초, 한 게임에 WANT 장씩 /tmp/shots 에 남으니 마음에 드는 장을 골라 PICK 에 적음)"""
import io, pathlib, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'mini'; TMP = pathlib.Path('/tmp/shots'); TMP.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
GAMES = ['potato', 'raft', 'bell', 'fish', 'boat', 'fog', 'hide']; PICK = {'fish': 0, 'boat': 0, 'fog': 2, 'hide': 3, 'potato': 0}
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for g in sys.argv[1:] or GAMES:
        pg = b.new_page(viewport={'width': 800, 'height': 1100 if g == 'potato' else 450}); pg.goto(f'http://127.0.0.1:5413/{g}-game.html?watch=1&seed=7')
        if g == 'potato': pg.wait_for_selector('[data-act=watch]', timeout=60000); pg.click('[data-act=watch]')      # 이 화면만 바로 보기 주소가 없음
        pg.wait_for_function("document.querySelector('.mh, .tg') || document.querySelector('canvas')", timeout=90000, polling=300); pg.add_style_tag(content='#view :not(canvas):not(:has(canvas)) { opacity: 0 !important; }')
        for i in range(4):
            time.sleep(9 if i == 0 else 6); im = Image.open(io.BytesIO(pg.screenshot(timeout=90000))).convert('RGB').crop(pg.evaluate("(() => { const r = document.querySelector('#view canvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })()")); h = min(im.height, im.width * 9 // 16); im = im.crop((0, (im.height - h) // 2, im.width, (im.height + h) // 2)).resize((480, 270), Image.LANCZOS); im.save(TMP / f'{g}{i}.png')
            if i == PICK.get(g, 2): im.save(OUT / f'{g}.webp', quality=82)
        print(g, flush=True); pg.close()
    b.close()
print('done')
