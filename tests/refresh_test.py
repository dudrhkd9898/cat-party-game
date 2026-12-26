"""TV 를 새로고침해도 하던 판을 이어 가는지(2026-12-26). 실행(저장소 맨 위): python3 tests/refresh_test.py   (먼저 pixel-quilt/tools/build-tv.sh)
말판: 미니게임 하는 중 → 새로고침 → 같은 게임 · 차례 하는 중 → 새로고침 → 같은 차례, 같은 상태 · 처음 화면으로 → 새로고침 → 타이틀. 미니게임만: 한 게임 뒤 새로고침 → 둘째 게임, 점수 그대로"""
import asyncio
from playwright.async_api import async_playwright
from title_join_test import OUT, Q, serve
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); errs = []; bad = []
        def check(name, got, want): print(("통과" if got == want else "실패"), name, got if len(str(got)) < 300 else "…", flush=True); bad.extend([] if got == want else [name])
        async def begin(length, more):
            tv = await (await b.new_context(viewport={"width": 640, "height": 360})).new_page(); tv.on("pageerror", lambda e: errs.append("TV " + str(e))); tv.on("console", lambda m: print("   ·", m.text[:200]) if m.type == "error" and "ERR_" not in m.text else None)
            await tv.goto(f"http://127.0.0.1:8080/game/title.html?{Q}&q=1&seed=5&speed=2{more}"); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000)
            url = f"http://127.0.0.1:8080/game/join.html?room={await tv.evaluate('window.__room.code')}&{Q}"; ph = []
            for _ in range(2):
                g = await (await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)).new_page(); g.on("pageerror", lambda e: errs.append("폰 " + str(e))); await g.goto(url); await g.wait_for_function("window.__join.state === 'in'", timeout=60000); ph.append(g)
            await ph[1].click("#next"); await ph[1].wait_for_timeout(800)
            for g in ph: await g.click("#ready")
            await tv.wait_for_function("document.getElementById('tv').classList.contains('len')", timeout=60000); await tv.wait_for_timeout(2500)
            if length != 20: await ph[0].click(f"#l{length}"); await ph[0].wait_for_timeout(400)
            await ph[0].click("#start"); await tv.wait_for_function("window.__board", timeout=120000); return tv, ph
        async def refresh(tv, ph):
            code = await tv.evaluate("window.__room.code"); await tv.reload(); await tv.wait_for_function("window.__board", timeout=120000); check("같은 방", await tv.evaluate("window.__room.code"), code)
            for g in ph: await g.wait_for_function("window.__join.state === 'in'", timeout=60000)
        cats = "window.__board.X.C.map((c) => c.doll.kind).join()"; J = "JSON.stringify(window.__board.g.dump())"
        async def skip(ph):
            for g in ph: await g.wait_for_function("document.querySelector('.mn .ok')?.offsetParent && !document.querySelector('.mn .ok').disabled", timeout=90000)
            for g in ph: await g.evaluate("document.querySelector('.mn .ok').click()")
        tv, ph = await begin(20, "&lay=0&mini=dog&intro=0"); who = await tv.evaluate(cats)
        await tv.wait_for_function("window.__mini", timeout=120000); await skip(ph); await tv.wait_for_function("window.__mini?.phase === 'go'", timeout=120000)
        await refresh(tv, ph); check("고른 고양이 그대로", await tv.evaluate(cats), who); await tv.wait_for_timeout(1200); await tv.screenshot(path=str(OUT / "refresh_0.png"))
        await tv.wait_for_function("window.__mini", timeout=120000); check("미니게임 하던 중이면 그 게임부터", await tv.evaluate("[window.__board.g.S.round, window.__board.mini.team.game]"), [1, "dog"])
        await skip(ph); await tv.wait_for_function("window.__mini?.phase === 'go'", timeout=120000); await tv.evaluate("window.__mini.end()")
        await tv.wait_for_function("window.__board.g.S.phase === 'turnStart' || window.__board.g.S.phase === 'items' || window.__board.g.S.phase === 'choose'", timeout=180000)
        # 첫 차례를 끝까지 두고, 둘째 차례에서 새로고침
        TURN = "(() => { const S = window.__board.g.S; return [S.round, S.turn, S.order[S.turn]].join(); })()"
        async def play(i):      # 그 휴대폰에서 주사위와 칸을 고름(시험용으로 TV 에 바로 답)
            await tv.wait_for_function("window.__board.pending", timeout=120000)
            await tv.evaluate("(() => { const q = window.__board.pending; q?.ok(q.auto()); })()")
        for _ in range(12):
            if (await tv.evaluate(TURN)).startswith("1,1"): break
            try: await tv.wait_for_function(f"window.__board.pending || {TURN}.startsWith('1,1')", timeout=60000)
            except Exception: pass
            if await tv.evaluate("!!window.__board.pending") and not (await tv.evaluate(TURN)).startswith("1,1"): await play(0)
        await tv.wait_for_function(f"{TURN}.startsWith('1,1') && window.__board.pending", timeout=120000)
        kept = await tv.evaluate("JSON.stringify(JSON.parse(sessionStorage.getItem('catparty-title-match')).board.g)"); turn = await tv.evaluate(TURN); pos = await tv.evaluate("window.__board.X.C.map((c) => c.node).join()")
        await tv.screenshot(path=str(OUT / "refresh_1.png")); await refresh(tv, ph); check("적어 둔 차례로 되살아남", await tv.evaluate(TURN), turn); check("칸과 체력과 왕관 그대로", await tv.evaluate("((a, b) => a.players.every((p, i) => p.pos === b[i].pos && p.crowns === b[i].crowns && p.items.join() === b[i].items.join()))(JSON.parse(" + repr(kept) + "), window.__board.g.S.players)"), True); check("화면의 고양이 자리", await tv.evaluate("window.__board.X.C.map((c) => c.node).join()"), pos)
        await tv.wait_for_function("window.__board.pending", timeout=120000); k = int(turn[-1]); await ph[k].wait_for_function("document.querySelector('#pad canvas')?.offsetParent || document.querySelector('#pad button')?.offsetParent", timeout=60000); check("차례인 휴대폰에 고르는 화면", True, True)
        await tv.wait_for_timeout(1500); await tv.screenshot(path=str(OUT / "refresh_2.png")); await ph[k].screenshot(path=str(OUT / "refresh_pad.png")); 
        for _ in range(8):
            if await tv.evaluate(TURN) != turn: break
            await play(k); await tv.wait_for_timeout(1500); await tv.wait_for_function(f"window.__board.pending || {TURN} !== '{turn}'", timeout=120000)
        check("이어서 다음 차례로 넘어감", await tv.evaluate(TURN) != turn, True)
        # 한참 진행된 판: 고양이들이 위에 있고, 왕관 둘이 없어지고, 밧줄과 다리가 나와 있고, 구름이 걷힘
        await tv.evaluate("""(() => { const K = 'catparty-title-match', m = JSON.parse(sessionStorage.getItem(K)), b = m.board, R = window.__board.route, H = window.__board.g.S.how; delete b.what; delete b.after; Object.assign(b.g, { phase: 'turnStart', round: 4, turn: 0, order: ['p0', 'p1'], bridge: 2 }); b.g.players.forEach((p, i) => Object.assign(p, { pos: R.main[i ? 'R' : 'L'][i ? 8 : 11], trail: [], stam: 9, crowns: i + 1, rank: i + 1, items: ['churu'] })); b.g.crownsLeft = b.g.crownsLeft.slice(2); b.g.fog = b.g.fog.slice(6); b.gifts = R.edges.filter((e) => H[e.i] === 'gift').map((e) => String(e.to)); sessionStorage.setItem(K, JSON.stringify(m)); })()""")
        far = await tv.evaluate("((b) => [b.g.players.map((p) => p.pos).join(), b.gifts.length > 0, b.g.crownsLeft.length])(JSON.parse(sessionStorage.getItem('catparty-title-match')).board)")
        await refresh(tv, ph); check("한참 진행된 판의 칸·밧줄과 다리·왕관", await tv.evaluate("[window.__board.X.C.map((c) => c.node).join(), Object.keys(window.__board.X.set.gifts).length > 0, window.__board.g.S.crownsLeft.size]"), far); check("라운드와 가진 왕관", await tv.evaluate("[window.__board.g.S.round, window.__board.g.S.players.map((p) => p.crowns).join()]"), [4, "1,2"])
        await tv.wait_for_function("window.__board.pending", timeout=120000); await tv.wait_for_timeout(2500); await tv.screenshot(path=str(OUT / "refresh_3.png"))
        await tv.evaluate("window.__menu.quit?.() ?? window.__title.end(() => window.__room.back())"); await tv.wait_for_function("!document.getElementById('tv').classList.contains('board')", timeout=60000); check("그만두면 지움", await tv.evaluate("sessionStorage.getItem('catparty-title-match')"), None)
        await tv.reload(); await tv.wait_for_function("window.__ready && !document.getElementById('join').hidden", timeout=90000); await tv.wait_for_timeout(3000); check("그 뒤 새로고침은 타이틀", await tv.evaluate("[!!window.__board, document.getElementById('tv').className.includes('picked')]"), [False, False])
        for g in ph: await g.context.close()
        await tv.context.close()
        # 미니게임만
        tv, ph = await begin(5, "&mini=dog"); await tv.wait_for_function("window.__mini", timeout=120000); await skip(ph); await tv.wait_for_function("window.__mini?.phase === 'go'", timeout=120000); await tv.evaluate("window.__mini.end()")
        await tv.wait_for_function("window.__board.g.S.round === 2 && document.querySelector('#mini').firstChild", timeout=180000); pts = await tv.evaluate("window.__board.g.S.players.map((p) => p.stam).join()"); await refresh(tv, ph); check("둘째 게임부터", await tv.evaluate("document.getElementById('bround').textContent.trim() || document.getElementById('bround').innerHTML.includes('2/5') || window.__board.g.S.round") and await tv.evaluate("window.__board.g.S.round"), 2); check("점수 그대로", await tv.evaluate("window.__board.g.S.players.map((p) => p.stam).join()"), pts)
        await tv.wait_for_function("window.__mini", timeout=120000); check("고르던 게임이 다시 열림", await tv.evaluate("window.__board.mini.team.game"), "dog")
        check("오류 없음", errs, []); await b.close(); print("실패: " + ", ".join(bad) if bad else "모두 통과", flush=True); return not bad
if __name__ == "__main__": serve(main)
