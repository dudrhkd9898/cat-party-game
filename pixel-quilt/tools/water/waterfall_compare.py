# 폭포 부품을 블렌더 기준 그림과 견줌.
# 실행(개발 서버 5413 켜고): python3 waterfall_compare.py <기준 그림 폴더> [프레임 …]
#   기준 그림 = 원본 .blend 를 Cycles 정면 평행 카메라(크기 5.2, 520×520, 카메라 높이 -0.3)로 찍은 ref_std_<프레임>.png(색 처리 Standard)·ref_<프레임>.png(AgX)
import sys, asyncio, io
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
ref_dir = sys.argv[1]; frames = [int(a) for a in sys.argv[2:]] or [1]
async def shot(pg, q):
    await pg.goto('http://127.0.0.1:5413/waterfall-demo.html?' + q)
    await pg.wait_for_function('window.__ready === true', timeout=120000)
    data = await pg.evaluate("document.querySelector('canvas').toDataURL('image/png')")
    import base64; return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 2100, 'height': 2100}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        for f in frames:
            for name, q in (('std', 'agx=0'), ('agx', 'agx=1')):
                import os
                rp = f"{ref_dir}/ref_{'std_' if name == 'std' else ''}{f:03d}.png"
                if not os.path.exists(rp): continue
                # 가는 줄이 한 점보다 가늘어서, 블렌더(점마다 여러 번 찍어 평균)와 견주려면 4배로 그려 선형 빛으로 평균해 줄임
                big = await shot(pg, f"cam=ref&px=2080&frame={f}&foam=0&hash=new&{q}")
                lin = (np.asarray(big) / 255.0) ** 2.2; lin = lin.reshape(520, 4, 520, 4, 3).mean((1, 3))
                im = Image.fromarray((lin ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)); im.save(f"{ref_dir}/port_{name}_{f:03d}.png")
                a = np.asarray(im).astype(int)[34:330, 164:356]; r = np.asarray(Image.open(rp).convert('RGB')).astype(int)[34:330, 164:356]   # 폭포 판 안쪽(물보라 위)
                d = np.abs(a - r)
                print(f"frame {f} {name}: 평균 차이 {d.mean():.2f}/255, 5 넘는 점 {100 * (d.max(2) > 5).mean():.1f}%, 최대 {d.max()}")
        print('errors', errs); await b.close()
asyncio.run(main())
