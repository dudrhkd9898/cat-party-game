"""새 미니게임의 소리가 진짜 판에서 나는지: 저절로 도는 판(?watch=1)을 돌리며 튼 소리의 이름을 모음. 실행: python tests/mini_sfx_test.py (먼저 pixel-quilt/tools/build-tv.sh)"""
import asyncio
from playwright.async_api import async_playwright
from title_join_test import serve
WANT = {"mugung": ["mugung-chop1", "mugung-chop2", "mugung-turn"], "pull": ["pole", "repel"], "catnip": ["balloon1", "balloon2", "balloon3"], "dye": ["stir1", "stir2", "stir3"], "grill": ["gull"]}
async def one(b, game, want):
    pg = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); await pg.goto(f"http://127.0.0.1:8080/game/{game}-game.html?watch=1&seed=5"); await pg.mouse.click(5, 5); ok = True
    try: await pg.wait_for_function(f"window.__sfx?.ready && {want}.every((n) => window.__sfx.log.some((x) => x[1] === n))", timeout=170000)
    except Exception: ok = False
    loops = await pg.evaluate("window.__sfx.loops.join()"); ok = ok and not errs and (game != "grill" or loops == "loop-fire,loop-sizzle" or loops == "loop-sizzle,loop-fire"); print("통과" if ok else "실패", f"[{game}]", " ".join(want), "| 깔리는 소리:", loops or "없음", errs, flush=True); await pg.context.close(); return ok
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]); r = [await one(b, g, w) for g, w in WANT.items()]; await b.close(); return all(r)
if __name__ == "__main__": serve(main)
