# 군고구마 게임 화면을 관전으로 돌리며 몇 장면 찍기(개발 서버 5413 필요)
# 실행: python3 play_shot.py <결과 앞이름> [초 목록 쉼표]
import sys, asyncio
from playwright.async_api import async_playwright
out = sys.argv[1]; times = [float(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '4,12,23,30').split(',')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 900})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:240]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'Clock' not in m.text else None)
        pg.on('pageerror', lambda e: logs.append('pageerror: ' + str(e)[:400]))
        await pg.goto('http://127.0.0.1:5413/potato-game.html')
        await pg.wait_for_function('window.__ready === true', timeout=120000)
        await pg.click('button[data-act="watch"]')
        await pg.wait_for_function('window.__potato && window.__potato.G', timeout=120000)
        for t in times:
            await pg.wait_for_function(f'window.__potato.G.S.t >= {t} || window.__potato.G.S.over', timeout=400000, polling=200)
            st = await pg.evaluate('({t: window.__potato.G.S.t, alive: window.__potato.G.S.players.filter(p=>p.alive).length, pot: window.__potato.G.S.pot && window.__potato.G.S.pot.state, sparks: window.__potato.G.S.sparks.filter(s=>s.state!=="gone").length})')
            print(t, st)
            await pg.screenshot(path=f'{out}_{int(t)}.png')
        for l in logs[:12]: print(l)
        await b.close()
asyncio.run(main())
