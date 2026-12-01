"""TV 화면과 휴대폰 컨트롤러 연결 자동 테스트.

로컬 PeerJS 서버와 정적 서버를 띄운 뒤, 헤드리스 크롬으로 TV 1대 + 가상 휴대폰 여러 대를 접속시켜
참가, 이동, 흔들기, 점프, 냥펀치, 재접속, 5번째 참가 거절을 확인한다.

준비 (한 번만):
    pip install playwright && python -m playwright install chromium
    (Node.js가 있어야 npx로 PeerJS 서버를 띄울 수 있음)

실행 (저장소 맨 위 폴더에서):
    python tests/connection_test.py

환경 변수 CHROME_PATH 를 주면 그 크롬을 쓴다.
"""
import os, subprocess, time, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8080"
Q = "peerhost=127.0.0.1&peerport=9000"

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
        b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns"], **kw)
        tvc = await b.new_context(viewport={"width":1600,"height":900})
        tv = await tvc.new_page()
        logs=[]
        tv.on("console", lambda m: logs.append("TV: "+m.text))
        await tv.goto(f"{BASE}/index.html?{Q}")
        await tv.wait_for_function("window.__tv && window.__tv.roomCode && document.querySelector('#qr svg')", timeout=15000)
        code = await tv.evaluate("window.__tv.roomCode")
        url = await tv.evaluate("document.getElementById('joinUrl').textContent")
        print("room", code, url)

        pads=[]
        for i,name in enumerate(["영광","민지","도윤"]):
            c = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
            pg = await c.new_page()
            pg.on("console", lambda m, n=name: logs.append(f"{n}: "+m.text))
            await pg.goto(url)
            await pg.fill("#nameInput", name)
            await pg.click("#joinBtn")
            await pg.wait_for_function("window.__pad && window.__pad.joined", timeout=15000)
            pads.append(pg)
        print("joined", await tv.evaluate("window.__tv.players.filter(Boolean).map(p=>[p.slot,p.name,p.connected])"))

        # 이동: 키보드
        p0 = pads[0]
        start = await tv.evaluate("[window.__tv.players[0].x, window.__tv.players[0].y]")
        await p0.keyboard.down("ArrowRight"); await asyncio.sleep(0.8); await p0.keyboard.up("ArrowRight")
        end = await tv.evaluate("[window.__tv.players[0].x, window.__tv.players[0].y]")
        print("move", start, "->", end)

        # 흔들기: 가짜 동작 센서 이벤트
        shake_js = """async () => {
          for (let i=0;i<40;i++){
            const s = (i%2?1:-1)*15;
            window.dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x:s,y:0,z:0},accelerationIncludingGravity:{x:s,y:9.8,z:0},interval:16}));
            await new Promise(r=>setTimeout(r,16));
          }
          return window.__pad.motion.shake;
        }"""
        # 센서 리스너는 권한 처리 후 붙으므로 바로 사용 가능
        print("pad shake", await pads[1].evaluate(shake_js))
        await asyncio.sleep(0.1)
        print("tv shake p1", await tv.evaluate("window.__tv.players[1].shake"))

        # 위로 휘두르기: 휴대폰 세로로 든 상태(중력 y=+9.8), 위로 22 가속 후 감속
        jump_js = """async () => {
          const seq=[0,5,12,18,22,15,6,0,-8,-4,0];
          for (const up of seq){
            window.dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x:0,y:up,z:0},accelerationIncludingGravity:{x:0,y:9.8+up,z:0},interval:16}));
            await new Promise(r=>setTimeout(r,16));
          }
          return window.__pad.motion.jumpPower;
        }"""
        print("pad jump power", await pads[2].evaluate(jump_js))
        await asyncio.sleep(0.15)
        print("tv p2 z", await tv.evaluate("[window.__tv.players[2].z, window.__tv.players[2].jumpPower]"))

        # 냥펀치: p0 을 p1 옆으로 붙인 뒤 버튼
        await tv.evaluate("(()=>{const a=window.__tv.players[0], b=window.__tv.players[1]; a.x=b.x-70; a.y=b.y;})()")
        bx = await tv.evaluate("window.__tv.players[1].x")
        await pads[0].tap("#actBtn")
        await asyncio.sleep(0.3)
        print("punch p1 x", bx, "->", await tv.evaluate("[window.__tv.players[1].x, window.__tv.players[1].hitT]"))

        await asyncio.sleep(2.2)
        print("rtt", await tv.evaluate("window.__tv.players.filter(Boolean).map(p=>Math.round(p.rtt))"))

        # 재접속: p2 새로고침 후 같은 자리
        await pads[2].reload()
        await pads[2].click("#joinBtn")
        await pads[2].wait_for_function("window.__pad && window.__pad.joined", timeout=15000)
        print("after reload", await tv.evaluate("window.__tv.players.filter(Boolean).map(p=>[p.slot,p.name,p.connected])"))

        # 5번째 이상 확인: 4번째 참가 후 5번째
        c4 = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
        p4 = await c4.new_page(); await p4.goto(url); await p4.fill("#nameInput","넷째"); await p4.click("#joinBtn")
        await p4.wait_for_function("window.__pad.joined", timeout=15000)
        c5 = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
        p5 = await c5.new_page(); await p5.goto(url); await p5.fill("#nameInput","다섯"); await p5.click("#joinBtn")
        await asyncio.sleep(3)
        print("fifth status", await p5.evaluate("document.getElementById('status').textContent"))

        await pads[1].evaluate(shake_js)
        await asyncio.sleep(0.05)
        out = ROOT / "tests" / "out"; out.mkdir(exist_ok=True)
        await tv.screenshot(path=str(out / "tv.png"))
        await pads[0].screenshot(path=str(out / "pad.png"))
        errs=[l for l in logs if 'rror' in l]
        print("errors", errs[:10])
        await b.close()

if __name__ == "__main__":
    peer = subprocess.Popen(["npx", "-y", "-p", "peer", "peerjs", "--port", "9000", "--host", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    web = subprocess.Popen(["python3", "-m", "http.server", "8080", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(8)
        asyncio.run(main())
    finally:
        peer.terminate(); web.terminate()
