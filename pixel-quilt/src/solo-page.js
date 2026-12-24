// 새 미니게임의 단독 페이지(2026-12-25): 휴대폰이나 컴퓨터 하나로 나 1마리 + 컴퓨터 3마리, 또는 구경하기. ?watch=1 바로 구경, ?still=1 한 장씩 찍기(__mini.skip(초)), ?seed=&dur=
// 고양이는 새 고양이(?cat=half: 주소에 없으면 페이지가 붙임)
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { soloTeam, watching } from './solo-team.js';
import { CATS } from './title-cats.js';
import { mix } from './pad-view.js';
const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const CSS = `
html, body { margin: 0; height: 100%; background: #2a2348; overflow: hidden; -webkit-user-select: none; user-select: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
#wrap { position: fixed; inset: 0; display: flex; flex-direction: column; } #view { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; }
#pad { flex: 0 0 auto; height: min(40vh, 320px); box-sizing: border-box; overflow: hidden auto; background: #3c3264; padding: 14px 16px calc(14px + env(safe-area-inset-bottom)); }
@media (min-aspect-ratio: 4/3) { #wrap { flex-direction: row; } #pad { width: clamp(230px, 27vw, 320px); height: auto; } }
#pad .menu { display: grid; gap: 10px; align-content: center; min-height: 100%; font: 17px/1.45 'Jua', sans-serif; color: #fff4da; word-break: keep-all; } #pad .menu p { margin: 0; } #pad .menu .res { color: #ffd44c; font-size: 19px; }
#pad .menu button { font: 19px/1.2 'Kedu', 'Jua', sans-serif; border: 0; border-radius: 16px; min-height: 50px; color: #fff; cursor: pointer; box-shadow: inset 0 .16em .2em #fff6, 0 .22em 0 #0005; } #pad .menu button:active { transform: translateY(3px); box-shadow: inset 0 .1em .2em #fff4, 0 .06em 0 #0005; }
/* 가로로 든 휴대폰: 게임을 화면 가득, 조이스틱과 버튼은 양쪽 아래에 겹쳐서 */
@media (orientation: landscape) and (max-height: 520px) {
  #pad:has(.kpad) { position: absolute; left: 0; right: 0; bottom: 0; width: auto; height: 64vh; padding: 0 max(18px, env(safe-area-inset-right)) 14px max(18px, env(safe-area-inset-left)); background: none; pointer-events: none; overflow: visible; } #pad .kpad, #pad .kpad.lanes, #pad .kpad.lanes.lr { min-height: 0; grid-template-columns: 1fr 1fr; align-items: end; opacity: .82; } #pad .kpad .stick, #pad .kpad button { pointer-events: auto; }
  #pad .kpad .stick { justify-self: start; width: 42vh; max-height: none; } #pad .kpad .bs { height: auto; justify-self: end; gap: 2.5vh; } #pad .kpad .bs.two { display: flex; flex-direction: column-reverse; } #pad .kpad.lanes .bs.two { flex-direction: row; align-items: end; } #pad .kpad .bs button { width: 27vh; } #pad .kpad .bs.two button:nth-child(2) { margin: 0; } #pad .kpad .ud { justify-self: start; grid-template-columns: none; gap: 2vh; } #pad .kpad.lr .ud { grid-auto-flow: column; } #pad .kpad .ud button { width: 24vh; }
}
#pad .menu .g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } #pad .menu .sub { background: #5d5390; }
#loading { position: fixed; inset: 0; display: grid; place-items: center; background: #2a2348; color: #fff4da; font: 20px 'Jua', sans-serif; z-index: 10; }`;
document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
/** o = {game INFO 이름, run 게임 함수, how 짧은 안내 [글…], keys 컴퓨터 조작 글, roles 고양이 대신 맡을 역할을 고르는 게임 [{v, b, c}], king 왕 사냥} */
export async function soloPage({ game, run, how, keys, roles = null, king = false }) {
  const K = CATS.slice(0, 4), kinds = K.map((c) => c[0]), pad = $('pad'), fabrics = createFabrics(), rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true, kinds }); $('loading').remove(); window.__ready = true;
  const team = () => soloTeam(game, { kinds, king: king ? kinds[0] : null }), base = { host: $('view'), pad, kinds, rig, fabrics, seed: Q.has('seed') ? +Q.get('seed') : undefined, dur: Q.has('dur') ? +Q.get('dur') : undefined, manual: Q.has('still') };
  if (Q.has('watch') || Q.has('still')) { if (!Q.has('pad')) watching(true); for (;;) await run({ ...base, human: Q.get('me') ? kinds[+Q.get('me')] : null, team: team() }); }
  const touch = navigator.maxTouchPoints > 0; let last = '';
  for (;;) {
    const back = team(); (async () => { for (;;) await run({ ...base, human: null, pad: null, attract: true, team: back }); })();      // 고르는 동안 뒤에서 저절로 도는 판(소리 없음)
    pad.innerHTML = `<div class="menu">${last ? `<p class="res">${last}</p>` : ''}<div class="g">${(roles || K.map(([k, b, c]) => ({ v: k, b, c }))).map((r) => `<button data-a="${r.v}" style="background:${r.c}">${r.b}</button>`).join('')}</div><button data-a="watch" class="sub">구경하기</button>${how.map((h) => `<p>${mix(h)}</p>`).join('')}${touch ? '' : `<p>${keys}</p>`}</div>`;
    const a = await new Promise((ok) => { pad.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { pad.onclick = null; ok(b.dataset.a); } }; }); try { window.DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch { /* 센서 없음 */ }
    back.stop = true; await new Promise((ok) => setTimeout(ok, 60)); watching(a === 'watch'); const me = a === 'watch' ? null : roles ? kinds[roles.find((r) => r.v === a).i] : a, r = await run({ ...base, human: me, team: team() }); watching(false);
    last = Array.isArray(r) ? (me ? `${r.indexOf(me) + 1}등이에요` : '') : r?.text || '';
  }
}
