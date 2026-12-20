# 개울 셰이더를 블렌더 기준 그림(EEVEE, EXR)과 견줌. 개발 서버(5413)를 켜고:
#   python3 creek_compare.py <기준 그림 폴더> [프레임]
# 기준 그림: creek_ref_render.py <Water.blend> <폴더> 가 만듦(p_<이름>_<프레임>.exr = 물 재질의 중간 값)
import sys, asyncio, io, base64, os
import numpy as np, bpy
from PIL import Image
from playwright.async_api import async_playwright
ref_dir = sys.argv[1]; frame = int(sys.argv[2]) if len(sys.argv) > 2 else 1
NAMES = ['fac', 'color', 'streak', 'speck', 'dots', 'edge', 'glint', 'blotg', 'colnoglint', 'deep']
def exr(p):
    im = bpy.data.images.load(p); w, h = im.size; a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]; bpy.data.images.remove(im); return a
def enc(a): a = np.clip(a, 0, 1); return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 600, 'height': 600}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)) if 'ref' != str(e) and 'Error: ref' not in str(e) else None); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ref' not in m.text[-6:] else None)
        for i, name in enumerate(NAMES):
            rp = f"{ref_dir}/p_{name}_{frame:03d}.exr"
            if not os.path.exists(rp): continue
            await pg.goto(f'http://127.0.0.1:5413/creek-demo.html?ref=1&px=480&frame={frame}&dbg={i + 1}')
            await pg.wait_for_function('window.__ready === true', timeout=180000)
            data = await pg.evaluate("document.querySelector('canvas').toDataURL('image/png')")
            mine = np.asarray(Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')).astype(float) / 255
            r = exr(rp); ref = enc(r[:, :, :3]); m = np.zeros(r.shape[:2], bool); m[:, 56:424] = True   # 물이 있는 세로 띠
            Image.fromarray((np.concatenate([ref, mine], 1) * 255).astype(np.uint8)).save(f"{ref_dir}/cmp_{name}_{frame:03d}.png")
            d = np.abs(ref - mine)[m] * 255
            print(f"{name:11s} 평균 차이 {d.mean():6.2f}/255   5 넘는 점 {100 * (d.max(1) > 5).mean():5.1f}%   기준 평균 {255 * ref[m].mean():6.1f}  내 평균 {255 * mine[m].mean():6.1f}")
        print('errors', errs); await b.close()
asyncio.run(main())
