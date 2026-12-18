# 맵 시안 화면을 찍는다(개발 서버 http://127.0.0.1:5413 이 떠 있어야 함: npx vite --port 5413)
# 실행: python3 shot.py <결과.png> ["주소 옵션"] [가로] [세로] [배율]
import sys, asyncio
from playwright.async_api import async_playwright
out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else 'view=game'
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1344; H = int(sys.argv[4]) if len(sys.argv) > 4 else 756; SC = float(sys.argv[5]) if len(sys.argv) > 5 else 2
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=SC)
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: logs.append('pageerror: ' + str(e)))
        await pg.goto('http://127.0.0.1:5413/map-look.html?ui=0&still=1&t=2.4&' + q)
        try:
            await pg.wait_for_function('window.__ready === true', timeout=90000)
        except Exception as e:
            logs.append('timeout: ' + str(e)[:200])
        await pg.wait_for_timeout(300)
        await pg.evaluate('window.__look && window.__look.frame()')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=out)
        for l in logs[:12]: print(l[:300])
        await b.close()
asyncio.run(main())
