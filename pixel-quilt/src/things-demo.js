// 레버와 상자만 휴대폰에서 만져 보는 페이지(TV 없음): 상자 → 레버 → 상자 … 를 되풀이. ?k=lever|box 로 하나만
import { startSfx } from './sfx.js';
startSfx('pad');
import { createPadScreen } from './pad-screen.js';
import { CATS } from './title-cats.js';
import { BRIDGE, BRIDGE_NAME, BRIDGE_SAY, ITEMS } from './game/island-rules.js';
const only = new URLSearchParams(location.search).get('k'), names = Object.keys(ITEMS), wait = (s) => new Promise((r) => setTimeout(r, s * 1000)); let id = 0, done = null, now = 'cross', turn = 0;
const S = createPadScreen(document.body, (m) => { (window.__sent ??= []).push(m); if (m.t === 'act') done?.(m.v); });
const full = () => { const E = document.documentElement; for (const M of [window.DeviceMotionEvent]) M?.requestPermission?.().catch(() => {}); if (!document.fullscreenElement && E.requestFullscreen && matchMedia('(pointer: coarse)').matches) E.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }; addEventListener('click', full);
(async () => {
  for (;;) {
    const c = CATS[turn % 4], base = { slot: turn % 4, name: c[1], color: c[2], stam: 7, crowns: '1/3' }, ask = (v) => new Promise((r) => { done = r; S.show({ ...base, id: ++id, ...v }); });
    if (only !== 'lever') { await ask({ box: { need: 10 }, opts: [{ v: 'open' }] }); const it = ITEMS[names[Math.floor(Math.random() * names.length)]]; await wait(0.05); S.show({ ...base, id: 0, head: it.name, sub: it.desc, got: true }); await wait(3); }
    if (only !== 'box') { now = await ask({ lever: { now, opts: BRIDGE.map((s) => ({ v: s, b: BRIDGE_NAME[s] })) }, opts: BRIDGE.map((s) => ({ v: s })) }); await wait(0.05); S.show({ ...base, id: 0, head: `돌다리 ${BRIDGE_NAME[now]}`, sub: BRIDGE_SAY[now], got: true }); await wait(3); }
    turn++;
  }
})();
window.__S = S;
