"""연습 단계(2026-12-26): 시연 → 여러 번 연습 → 초상화로 준비 → 진짜 판. 실행(저장소 맨 위): python3 tests/practice_test.py [게임 …=potato dog boat]   (먼저 pixel-quilt/tools/build-tv.sh. 화면은 tests/out/practice_*.png)"""
import asyncio, sys
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
GAMES = sys.argv[1:] or ["potato", "dog", "boat"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got, flush=True); bad.extend([] if got == want else [name])
        for game in GAMES:
            tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append(str(e)))
            await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5&mini={game}&speed=3"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
            url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
            for _ in range(2):
                g = await (await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); ph.append(g)
            for g in ph: await g.click("#ready")
            await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(2500); await ph[0].click("#l5"); await ph[0].wait_for_timeout(400); await ph[0].click("#start")
            await tv.wait_for_function("window.__board?.mini?.team.game", timeout=120000); await tv.wait_for_function("document.querySelector('#mini .mready') || document.querySelector('#mini .rp')", timeout=120000); await tv.screenshot(path=str(OUT / f"practice_{game}_0.png"))
            press = "(() => { const b = document.querySelector('.mn .rdyb'); if (b && !b.hidden) { b.click(); return true; } return false; })()"
            for _ in range(400):      # 역할이 있는 게임: 왼쪽·오른쪽을 고르고 준비
                if await tv.evaluate("!!window.__board.mini.team.trial"): break
                for i, g in enumerate(ph): await g.evaluate(f"(() => {{ const rs = document.querySelectorAll('.mn .rs button'), ok = document.querySelector('.mn .ok'); if (rs.length && !document.querySelector('.mn .rs .on')) rs[{i % 2}].click(); else if (rs.length && !ok.disabled && ok.textContent === '준비') ok.click(); }})()")
                await tv.wait_for_timeout(400)
            check(f"{game}: 연습이 시작됨", await tv.evaluate("window.__board.mini.team.trial"), True)
            await tv.wait_for_function("!document.getElementById('mini').classList.contains('wait')", timeout=120000)
            for g in ph: await g.wait_for_function("document.querySelector('.mn .rdyb') && !document.querySelector('.mn .rdyb').hidden || document.querySelector('.mn .act')?.textContent === '여기'", timeout=60000)
            await tv.wait_for_timeout(2500); await tv.screenshot(path=str(OUT / f"practice_{game}_1.png")); await ph[0].screenshot(path=str(OUT / f"practice_{game}_pad.png"))
            await tv.evaluate("(document.querySelector('#mini canvas').dataset.old = 1, window.__board.mini.team.result({}))")      # 한 판이 끝난 것처럼
            await tv.wait_for_function("(() => { const c = document.querySelector('#mini canvas'); return c && !c.dataset.old && !document.getElementById('mini').classList.contains('wait'); })()", timeout=120000); check(f"{game}: 끝나면 다시 연습", await tv.evaluate("window.__board.mini.team.trial"), True)
            for g in ph: await g.wait_for_function("document.querySelector('.mn .rdyb') && !document.querySelector('.mn .rdyb').hidden || document.querySelector('.mn .act')?.textContent === '여기'", timeout=60000)
            for _ in range(60):
                if await ph[0].evaluate("window.__join.state === 'in'") and await ph[0].evaluate(press): break
                await tv.wait_for_timeout(500)
            print("   ", await ph[0].evaluate("window.__join.state"), await tv.evaluate("[window.__board.mini.team.trial, window.__board.mini.id, window.__board.mini.team.dots()]"), await ph[0].evaluate("document.querySelector('.mn .rdyb').textContent"), flush=True)
            await tv.wait_for_function("document.querySelectorAll('.mready .on').length === 1", timeout=60000); await tv.wait_for_timeout(500); await tv.screenshot(path=str(OUT / f"practice_{game}_2.png")); await ph[0].wait_for_function("document.querySelector('.mn .rdyb').textContent === '준비 취소'", timeout=20000); await ph[0].evaluate(press)
            await tv.wait_for_function("document.querySelectorAll('.mready .on').length === 0", timeout=20000); check(f"{game}: 준비하고 취소", True, True); await ph[0].wait_for_function("document.querySelector('.mn .rdyb').textContent === '준비'", timeout=20000)
            for g in ph:
                for _ in range(60):
                    if await g.evaluate(press): break
                    await tv.wait_for_timeout(500)
            await tv.wait_for_function("window.__board.mini && !window.__board.mini.team.trial && document.querySelector('#mini canvas') && !document.getElementById('tv').classList.contains('load')", timeout=120000)
            await tv.wait_for_timeout(2500); await tv.screenshot(path=str(OUT / f"practice_{game}_3.png")); check(f"{game}: 진짜 판은 화면 가득", await tv.evaluate("[document.querySelector('#mini').className.includes('demo'), !!document.querySelector('#mini .mready')]"), [False, False]); check(f"{game}: 휴대폰에 준비 버튼이 없음", await ph[0].evaluate("document.querySelector('.mn .rdyb').hidden"), True)
            for g in ph: await g.context.close()
            await tv.context.close()
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__":
    serve(main)
