"""미니게임을 못 불러오거나 하다가 멎으면 제비뽑기로 넘어가는지. 실행: python3 tests/mini_crash_test.py (빌드한 뒤, 8080 에 정적 서버)"""
import asyncio, os
from playwright.async_api import async_playwright
URL = f"http://127.0.0.1:{os.environ.get('PORT', 8080)}/game/title.html?mock=1&n=4&board=1&bots=1&seed=1&q=1&intro=0&speed=4&mini=dog"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for name in ("불러오기 실패", "하다가 멎음"):
            g = await (await b.new_context(viewport={"width": 256, "height": 144})).new_page()
            if name == "불러오기 실패": await g.route("**/dog-game*.js", lambda r: r.abort())
            await g.goto(URL)
            if name == "하다가 멎음": await g.wait_for_function("window.__mini", timeout=120000); await g.evaluate("void (window.__mini.G.step = () => { throw new Error('시험'); })")
            await g.wait_for_function("window.__board && window.__board.g.S.phase !== 'rank' && !document.getElementById('mini').firstChild && window.__board.g.S.players.every((p) => p.rank)", timeout=120000); print("통과", name, flush=True); await g.close()
        await b.close()
asyncio.run(main())
