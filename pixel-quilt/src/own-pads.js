// 미니게임마다의 조작판(2026-12-25): 혼자 하는 화면의 #pad 와, 말판에서 하는 휴대폰(pad-mini.js 의 ctl 'own')이 같은 것을 씀. 게임 규칙이나 three 는 부르지 않아 가벼움.
// PADS[이름](칸, 색, V) → {take() 지금까지의 조작(누른 것은 한 번만), show(상태), close()}. V = {touch 손가락으로 쓰는 기기인지}
// 상태는 게임 쪽 own.state(고양이, S, LOOK)가 만듦: 혼자면 그대로, 말판이면 TV 가 휴대폰으로 보냄(team.own).
import { performance } from './pause.js';
import { icon } from './mini-icons.js';
import { mix as num } from './pad-view.js';
import { createMotion } from './game/motion.js';
import { createMic } from './mic.js';
import { setBlow, sense } from './senses.js';
import { inside } from './land.js';
import { createPole } from './pole-button.js';
import { addCss } from './ui-look.js';
import { PAINT } from './game/dye-rules.js';
import { YARN } from './game/yarn-rules.js';
import { clamp, clamp01, TAU } from './game/mini-util.js';
import SHAPE from './dye-cloth.json';

/** 휴대폰이 보내는 조작: set 지금 값(바뀔 때만) · add 모은 수 · or 한 번 누름. TV 쪽은 board-mini.js feed */
export const OWN = { pour: 'set', blow: 'set', hold: 'set', hold2: 'set', run: 'set', stir: 'add', spin: 'add', shakes: 'add', done: 'or', fling: 'or', act: 'or', act2: 'or', water: 'or', take: 'or', up: 'or', down: 'or' };

// ───────── 조이스틱과 버튼, 또는 줄 옮기기(mini-kit.js 게임들) ─────────
const KIT = `
.kpad { position: relative; height: 100%; min-height: 150px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: center; }
.kpad .stick { position: relative; aspect-ratio: 1; width: min(100%, 190px); max-height: 100%; justify-self: center; border-radius: 50%; touch-action: none; background: radial-gradient(95% 95% at 50% 60%, color-mix(in srgb, var(--me) 74%, #fff) 0, color-mix(in srgb, var(--me) 82%, #000) 100%); box-shadow: inset 0 8px 14px #0006, inset 0 -3px 5px #fff5; }
.kpad .knob { position: absolute; left: 50%; top: 50%; width: 42%; height: 42%; margin: -21% 0 0 -21%; border-radius: 50%; }
.kpad .knob, #pad .kpad button { border: 0; background: radial-gradient(58% 42% at 34% 20%, #fff 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, #fff0cf 46%, #e3bf8c 100%); box-shadow: inset 0 -.3em .5em #c98f5a99, inset 0 .2em .3em #fffc, 0 .26em 0 #c98f5a, 0 .5em .7em #0003; }
.kpad .bs { display: grid; gap: 12px; justify-items: center; align-content: center; height: 100%; }
.kpad .bs.two { grid-template-columns: 1fr 1fr; align-items: center; } #pad .kpad .bs.two button:nth-child(2) { margin-bottom: 34%; }
#pad .kpad button { position: relative; font-size: 24px; aspect-ratio: 1; width: min(100%, 150px); height: auto; min-height: 0; padding: 0; border-radius: 50%; color: #5a3427; touch-action: none; overflow: hidden; }
#pad .kpad button:active { transform: translateY(4px) scale(1.04, .94); } #pad .kpad button.hot { color: #fff; background: radial-gradient(58% 42% at 34% 20%, #fff 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, #ff9d43 46%, #d8641d 100%); }
.kpad button .tx { position: relative; z-index: 1; display: block; padding: 0 .3em; font: max(17px, 1em)/1.15 'Kedu', 'Jua', sans-serif; word-break: keep-all; } .kpad button .ic { width: 50%; height: 50%; stroke-width: 0; position: relative; z-index: 1; } .kpad button::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#0000 calc((1 - var(--p, 0)) * 360deg), #5a34277a 0); } .kpad button[hidden] { display: none; }
.kpad .ud { grid-template-columns: 1fr 1fr; display: grid; gap: 14px; justify-items: center; } #pad .kpad .ud button { width: min(100%, 112px); }`;
/** 내가 누르는 것: 화면 조이스틱·버튼, 키보드(방향키·WASD, 스페이스·K = 첫 버튼, L·쉬프트 = 둘째 버튼), 휴대폰 흔들기 */
function createInput(pad, kind, color) {
  addCss('kitpad', KIT);
  const lanes = kind === 'lanes', st = { act: false, act2: false, up: false, down: false, hold: false, hold2: false, shakes: 0, tap: 0 }, keys = new Set(), off = []; let sx = 0, sy = 0, id = null, peak = 0, peakT = -9, last = 0, was = 0;
  const on = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); }, key = (e) => ({ arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', ' ': 'act', k: 'act', enter: 'act', l: 'act2', shift: 'act2' })[e.key?.toLowerCase()];
  on(window, 'keydown', (e) => { const k = key(e); if (!k) return; if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === 'act') { st.act = st.hold = true; st.shakes++; } if (k === 'act2') { st.act2 = st.hold2 = true; st.shakes++; } if (lanes && k === 'l') st.up = true; if (lanes && k === 'r') st.down = true; });
  on(window, 'keyup', (e) => { const k = key(e); keys.delete(k); if (k === 'act') st.hold = false; if (k === 'act2') st.hold2 = false; });
  // 흔들기: 세기는 0.22초 동안의 가장 큰 값, 번 수는 세게 꺾일 때마다
  const M = createMotion(); on(window, 'devicemotion', (e) => { const r = M.read(e); if (!r) return; const v = clamp01((r.mag - 2) / 18), n = performance.now() / 1000; if (v >= peak || n - peakT > 0.22) { peak = v; peakT = n; } if (r.mag > 9 && was <= 9 && n - last > 0.09) { last = n; st.shakes++; } was = r.mag; });
  const old = pad?.innerHTML, poles = []; let el = null, B = [];
  if (pad) {
    pad.innerHTML = lanes ? `<div class="kpad lanes"><div class="ud"><button data-b="up" aria-label="왼쪽 줄로">${icon('left')}</button><button data-b="down" aria-label="오른쪽 줄로">${icon('right')}</button></div><div class="bs two"><button data-b="act"></button><button data-b="act2" class="by-shake"></button></div></div>` : `<div class="kpad"><div class="stick"><div class="knob"></div></div><div class="bs"><button data-b="act"></button><button data-b="act2" hidden></button></div></div>`; el = pad.firstChild; el.style.setProperty('--me', color); B = [...el.querySelectorAll('.bs button')];
    const s = el.querySelector('.stick'), knob = el.querySelector('.knob'); if (s) {
      const mv = (e) => { const [px, py, w] = inside(s, e.clientX, e.clientY), R = w / 2; let x = (px - R) / R / 0.72, y = (py - R) / R / 0.72; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } sx = x; sy = -y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; }, up = (e) => { if (e.pointerId === id) { id = null; sx = sy = 0; knob.style.transform = ''; } };
      on(s, 'pointerdown', (e) => { id = e.pointerId; try { s.setPointerCapture(id); } catch { /* 시험 */ } mv(e); e.preventDefault(); }); on(s, 'pointermove', (e) => { if (e.pointerId === id) mv(e); }); on(s, 'pointerup', up); on(s, 'pointercancel', up); }
    for (const b of el.querySelectorAll('button')) { const n = b.dataset.b, h = { act: 'hold', act2: 'hold2' }[n], up = () => { if (h) st[h] = false; }; on(b, 'pointerdown', (e) => { st[n] = true; if (h) st[h] = true; if (n === 'act' || n === 'act2') st.shakes++; if (lanes && n === 'act2') st.tap = Math.min(1, st.tap + 0.42); try { b.setPointerCapture(e.pointerId); } catch { /* 시험 */ } e.preventDefault(); }); for (const q of ['pointerup', 'pointercancel']) on(b, q, up); }
  }
  let t0 = performance.now();
  return {
    /** 규칙에 넘길 입력 하나(누른 것은 한 번만) */
    take() {
      const n = performance.now(), dt = Math.min(0.1, (n - t0) / 1000); t0 = n; st.tap = Math.max(0, st.tap - dt * 1.7); let x = sx, y = sy; if (keys.has('l')) x = -1; if (keys.has('r')) x = 1; if (keys.has('u')) y = 1; if (keys.has('d')) y = -1;
      const run = Math.max(n / 1000 - peakT < 0.24 ? peak : 0, st.tap, lanes && keys.has('u') ? 0.9 : 0), q = { x, y, act: st.act, act2: st.act2, up: st.up, down: st.down, hold: st.hold, hold2: st.hold2, shakes: st.shakes, run: run > 0.08 ? run : 0 }; st.act = st.act2 = st.up = st.down = false; st.shakes = 0; return q;
    },
    /** 버튼 글자(2026-12-25 사용자: 버튼은 글자로. 자석의 극과 줄 옮기기 화살표만 그림)와 다시 쓸 때까지 남은 만큼. side = 화면이 돌아가 줄이 좌우로 놓였는지 */
    show(L = []) { B.forEach((b, i) => { const q = L[i]; b.hidden = !q; if (!q) return; if (b.dataset.m !== q.mode) { b.dataset.m = q.mode; b.setAttribute('aria-label', q.t || ''); poles[i] = null; if (q.pole) poles[i] = createPole(b); else b.innerHTML = b.classList.contains('by-shake') ? sense(q.t) : `<span class="tx">${q.t}</span>`; } poles[i]?.set(q.pole); b.classList.toggle('hot', !!q.hot); b.style.setProperty('--p', q.left > 0.02 ? (q.left / (q.of || 1)).toFixed(3) : 0); }); if (!lanes && B.length) B[0].parentNode.classList.toggle('two', L.length > 1); },
    close() { off.forEach((f) => f()); if (pad) pad.innerHTML = old; },
  };
}


// ───────── 어부 옷 염색하기 ─────────
let uid = 0;
/** fill 한 색, 또는 [왼쪽 색, 오른쪽 색] */
export function clothSvg(k, fill) {
  const s = SHAPE[k], two = Array.isArray(fill), id = `dc${uid++}`, strap = (c, w) => (s.straps || []).map((d, i) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${(i ? 4 : 7) + w}" stroke-linecap="round"/>`).join(''), body = (c) => `<g fill="${c}">${strap(c, 0)}${s.back ? `<path d="${s.back}"/>` : ''}<path d="${s.main}"/></g>`, dark = '#3c1e4626';
  return `<svg class="cl" viewBox="-4 -4 108 108" aria-hidden="true">${strap('#5a3427', 7)}<path d="${s.main}" fill="none" stroke="#5a3427" stroke-width="7" stroke-linejoin="round"/>${s.back ? `<path d="${s.back}" fill="none" stroke="#5a3427" stroke-width="7" stroke-linejoin="round"/>` : ''}${two ? `<clipPath id="${id}"><rect x="-4" y="-4" width="54" height="108"/></clipPath>${body(fill[1])}<g clip-path="url(#${id})">${body(fill[0])}</g>` : body(fill)}${[s.back, s.dark].filter(Boolean).map((d) => `<path d="${d}" fill="${dark}"/>`).join('')}<g fill="none" stroke="#3c1e463c" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${[...s.parts, ...s.lines].map((d) => `<path d="${d}"/>`).join('')}${(s.dots || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}</g>${two ? '<path d="M50 -2V102" stroke="#fff" stroke-width="2.4" stroke-dasharray="6 5"/>' : ''}</svg>`;
}
const DYE = `
/* 조작판: 물감 넷(누르고 있기) · 주걱 · 옷 담그기 / 끝낸 뒤에는 던질 고양이 셋 */
.dpad { height: 100%; min-height: 0; display: grid; grid-template-rows: auto auto; align-content: center; justify-items: center; gap: 16px; } .dpad .pt, .dpad .rt, .dpad .fl { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 280px; } .dpad [hidden] { display: none !important; }
#pad .dpad button { position: relative; aspect-ratio: 1; width: 100%; min-height: 0; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; touch-action: none; color: #5a3427; --k: #ffe9c2; --d: #c98f5a; background: radial-gradient(58% 42% at 34% 20%, #fffc 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, color-mix(in srgb, var(--k) 78%, #fff) 30%, var(--k) 100%); box-shadow: inset 0 -.3em .5em color-mix(in srgb, var(--d) 50%, #0000), inset 0 .2em .3em #fffa, 0 5px 0 var(--d), 0 9px 12px #0003; font: 24px/1 'Kedu', 'Jua', sans-serif; }
#pad .dpad button.dn, #pad .dpad button:active { transform: translateY(4px) scale(1.05, .93); box-shadow: inset 0 -.2em .4em color-mix(in srgb, var(--d) 50%, #0000), 0 1px 0 var(--d); } #pad .dpad button[disabled] { opacity: .4; } .dpad button .ic { width: 52%; height: 52%; stroke-width: 0; } .dpad .pt .ic { color: #fffd; } .dpad .pt [data-i="3"] .ic { color: #58b4dd; } .dpad .tx { display: block; line-height: 1.1; word-break: keep-all; } #pad .dpad .fl button { color: #fff; } #pad .dpad .fl .tx { font-size: 15px; } body.phone #pad .dpad .dip { font-size: 18px; }
.dpad .fl { grid-template-columns: repeat(3, 1fr); } #pad .dpad .fl button { align-content: center; gap: 3px; }
body.phone #view:has(~ #pad .dpad) { margin: 0 20cqw; } body.phone #pad:has(.dpad) { position: absolute; inset: 0; width: auto; padding: 0; background: none; pointer-events: none; overflow: visible; }
body.phone #pad .dpad { display: block; } body.phone #pad .dpad .pt, body.phone #pad .dpad .rt, body.phone #pad .dpad .fl { position: absolute; bottom: 6cqh; width: 17.4cqw; max-width: none; gap: 1.2cqw; pointer-events: auto; } body.phone #pad .dpad .pt { left: calc(1.2cqw + env(safe-area-inset-left)); } body.phone #pad .dpad .rt, body.phone #pad .dpad .fl { right: calc(1.2cqw + env(safe-area-inset-right)); } body.phone #pad .dpad .rt { grid-template-columns: 1fr; justify-items: center; } body.phone #pad .dpad .rt .dip { width: 62%; order: -1; } body.phone #pad .dpad .rt .stir { width: 94%; } body.phone #pad .dpad .fl { grid-template-columns: 1fr; justify-items: center; } body.phone #pad .dpad .fl button { width: 25cqh; } #view:has(.mk.intro) ~ #pad .dpad { visibility: hidden; }
body.phone #wrap:has(.dpad)::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #6b5aa8, #8a78c4 20%, #8a78c4 80%, #6b5aa8); }`;
/** 이 게임만의 조작판 */
function dyePad(pad) {
  addCss('dypad', DYE); let A = { done: false, dip: false, fl: null }, flk = ''; const st = { pour: -1, stir: 0, done: false, fling: null }, off = [], on = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); }, old = pad?.innerHTML; let el = null, was = '';
  if (pad) {
    pad.innerHTML = `<div class="dpad"><div class="pt">${PAINT.map((c, i) => `<button data-i="${i}" style="--k:${c};--d:color-mix(in srgb, ${c} 62%, #5a2a50)" aria-label="${['빨강', '노랑', '파랑', '물'][i]}">${icon('drop')}</button>`).join('')}</div><div class="rt"><button class="stir by-shake" aria-label="젓기">${sense('젓기')}</button><button class="dip" aria-label="옷 담그기" style="--k:#ffc94d;--d:#c07a1e"><span class="tx">담그기</span></button></div><div class="fl" hidden></div></div>`; el = pad.firstChild;
    const bind = (b, dn, up) => { on(b, 'pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 시험 */ } b.classList.add('dn'); dn(); }); for (const n of ['pointerup', 'pointercancel']) on(b, n, () => { b.classList.remove('dn'); up?.(); }); };
    for (const b of el.querySelectorAll('[data-i]')) bind(b, () => { st.pour = +b.dataset.i; }, () => { if (st.pour === +b.dataset.i) st.pour = -1; }); bind(el.querySelector('.stir'), () => { st.stir++; }); bind(el.querySelector('.dip'), () => { st.done = true; }); on(el.querySelector('.fl'), 'pointerdown', (e) => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) { e.preventDefault(); st.fling = b.dataset.k; } });
  }
  on(window, 'keydown', (e) => { const n = +e.key; if (n >= 1 && n <= 4) { if (A.done) { if (!e.repeat && A.fl?.[n - 1]) st.fling = A.fl[n - 1][0]; } else st.pour = n - 1; } else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) st.stir++; } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) st.done = true; } }); on(window, 'keyup', (e) => { if (+e.key - 1 === st.pour) st.pour = -1; });
  // 흔들면 저어짐: 세게 꺾일 때마다 한 번
  const M = createMotion(); let last = 0, hi = false; on(window, 'devicemotion', (e) => { const r = M.read(e); if (!r) return; const n = performance.now(); if (r.mag > 9 && !hi && n - last > 90) { last = n; st.stir++; } hi = r.mag > 9; });
  return {
    take() { const q = { pour: st.pour, stir: st.stir, done: st.done, fling: st.fling }; st.stir = 0; st.done = false; st.fling = null; return q; },
    /** {done 담갔는지, dip 담글 수 있는지, fl 던질 수 있는 고양이 [[이름, 색, 자리, 못 던짐]] 또는 null} */
    show(a) {
      A = a; if (!el) return; const key = `${a.done}${!!a.fl}`, F = el.querySelector('.fl');
      if (key !== was) { was = key; el.querySelector('.rt').hidden = a.done; el.querySelector('.pt').style.opacity = a.done ? 0.35 : 1; F.hidden = !a.fl; } el.querySelector('.dip').disabled = !a.dip;
      const f = JSON.stringify(a.fl); if (f !== flk) { flk = f; F.innerHTML = (a.fl || []).map(([k, c, s, off]) => `<button data-k="${k}"${off ? ' disabled' : ''} style="--k:${c};--d:color-mix(in srgb, ${c} 60%, #3a1a50)"><span>${s == null ? icon('paw') : num(`${s + 1}P`)}</span><span class="tx">던지기</span></button>`).join(''); }
    },
    close() { off.forEach((f) => f()); if (pad) pad.innerHTML = old; },
  };
}


// ───────── 생선 꼬치 굽기 ─────────
const GRILL = `
/* 조작판: 부는 쪽 = 큰 불기 버튼(누르고 있기, 또는 마이크) + 물 / 돌리는 쪽 = 위아래로 문지르는 굴림대 + 올리기. 갈매기가 오면 큰 흔들기 버튼 */
.gpad { height: 100%; min-height: 0; display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px; align-items: center; justify-items: center; } .gpad [hidden] { display: none !important; }
#pad .gpad button { position: relative; aspect-ratio: 1; width: 100%; max-width: 170px; min-height: 0; height: auto; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; touch-action: none; overflow: hidden; color: #5a3427; --k: #ffe0ad; --d: #c98f5a; background: radial-gradient(58% 42% at 34% 20%, #fffc 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, color-mix(in srgb, var(--k) 70%, #fff) 30%, var(--k) 100%); box-shadow: inset 0 -.3em .5em color-mix(in srgb, var(--d) 50%, #0000), inset 0 .2em .3em #fffa, 0 5px 0 var(--d), 0 9px 12px #0003; font: 24px/1 'Kedu', 'Jua', sans-serif; }
#pad .gpad button.dn, #pad .gpad button:active { transform: translateY(4px) scale(1.05, .93); box-shadow: inset 0 -.2em .4em color-mix(in srgb, var(--d) 50%, #0000), 0 1px 0 var(--d); } .gpad button .tx { position: relative; z-index: 1; display: block; line-height: 1.12; word-break: keep-all; } #pad .gpad .mc { font-size: 14px; } #pad .gpad .wt { font-size: 20px; } .gpad button .ic { width: 52%; height: 52%; stroke-width: 0; position: relative; z-index: 1; }
#pad .gpad .bl::after, #pad .gpad .wt::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#0000 calc(var(--p, 1) * 360deg), #5a342766 0); } #pad .gpad .wt { max-width: 120px; } #pad .gpad .shk { grid-column: 1 / -1; max-width: 210px; color: #fff; --k: #ff9d43; --d: #b8501a; animation: gshk .16s infinite alternate; } @keyframes gshk { from { rotate: -5deg; } to { rotate: 5deg; } }
#pad .gpad .mc { position: absolute; right: 10px; top: 10px; width: 58px; opacity: .85; } #pad .gpad .mc.on { --k: #8fe0a0; --d: #3f9a58; } .gpad .two { display: contents; }
.gpad .rl { position: relative; width: 100%; max-width: 190px; height: min(100%, 250px); border-radius: 32px; touch-action: none; overflow: hidden; background: color-mix(in srgb, var(--me) 45%, #3a2a50); box-shadow: inset 0 0 0 5px #fff, 0 6px 0 color-mix(in srgb, var(--me) 45%, #3a1a50), 0 11px 14px #0003; cursor: grab; }
.gpad .rl i { position: absolute; left: 14px; right: 14px; height: 22%; margin-top: -11%; border-radius: 14px; background: linear-gradient(#fff9, #fff0 45%), color-mix(in srgb, var(--me) 72%, #fff); box-shadow: 0 4px 0 color-mix(in srgb, var(--me) 55%, #3a1a50); } .gpad .rl::after { content: ''; position: absolute; inset: 0; border-radius: 32px; background: linear-gradient(#2a1a40b0, #2a1a4000 32%, #2a1a4000 68%, #2a1a40b0); } .gpad .rl .ic { position: absolute; z-index: 1; left: 50%; width: 34px; height: 34px; margin-left: -17px; color: #fff; stroke-width: 0; } .gpad .rl .ic:nth-of-type(1) { top: 9px; } .gpad .rl .ic:nth-of-type(2) { bottom: 9px; }
body.phone #view:has(~ #pad .gpad) { margin: 0 17cqw; } body.phone #pad:has(.gpad) { position: absolute; inset: 0; width: auto; padding: 0; background: none; pointer-events: none; overflow: visible; } body.phone #wrap:has(.gpad)::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #b0607a, #e59a7a 22%, #e59a7a 78%, #b0607a); }
body.phone #pad .gpad { display: block; } body.phone #pad .gpad > *, body.phone #pad .gpad .two > * { position: absolute; margin: 0; pointer-events: auto; max-width: none; max-height: none; }
body.phone #pad .gpad .lft { left: calc(1cqw + env(safe-area-inset-left)); bottom: 7cqh; width: 15cqw; } body.phone #pad .gpad .rgt { right: calc(1cqw + env(safe-area-inset-right)); bottom: 9cqh; width: 15cqw; } body.phone #pad .gpad .rl { width: 14.6cqw; height: 80cqh; bottom: 9cqh; } body.phone #pad .gpad .wt { width: 12.5cqw; left: calc(2.2cqw + env(safe-area-inset-left)); } body.phone #pad .gpad .mc { left: calc(1.4cqw + env(safe-area-inset-left)); right: auto; top: 6cqh; width: 7.5cqw; } body.phone #pad .gpad .shk { right: calc(1cqw + env(safe-area-inset-right)); bottom: 9cqh; width: 15cqw; }`;
/** 이 게임만의 조작판. 불기: 누르고 있기 또는 마이크 · 돌리기: 위아래로 문지르기 · 갈매기: 흔들기(버튼을 톡톡 쳐도 됨) · 물: 버튼 또는 휴대폰 기울이기 */
function grillPad(pad, color, V = {}) {
  addCss('grpad', GRILL); let A = { role: 'blow', shake: false, swap: false, air: 1, wt: 1 }; const st = { blow: false, water: false, take: false, shakes: 0, spin: 0 }, keys = new Set(), off = [], on = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); }, old = pad?.innerHTML, mic = createMic(); let el = null, was = '', bars = [], roll = 0, drag = null, dead = false, t0 = performance.now();
  if (pad) {
    pad.innerHTML = `<div class="gpad" style="--me:${color}"><div class="two" data-r="blow"><button class="wt lft" aria-label="물 붓기" style="--k:#a9dcf2;--d:#4f8fb5"><span class="tx">물 붓기</span></button><button class="bl rgt by-blow" aria-label="불기" style="--k:#ffc27a;--d:#c06a2a">${sense('불기', 'wind')}</button><button class="mc" aria-label="마이크로 불기"><span class="tx">마이크</span></button></div><div class="two" data-r="turn"><div class="rl lft" role="slider" aria-label="문질러 돌리기">${'<i></i>'.repeat(5)}${icon('up')}${icon('down')}</div><button class="tk rgt" aria-label="올리기" style="--k:#ffd45e;--d:#c07a1e"><span class="tx">올리기</span></button></div><button class="shk by-shake" aria-label="흔들기" hidden>${sense('흔들기')}</button></div>`; el = pad.firstChild; bars = [...el.querySelectorAll('.rl i')];
    const bind = (c, dn, up) => { const b = el.querySelector(c); on(b, 'pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 시험 */ } b.classList.add('dn'); dn(); }); for (const n of ['pointerup', 'pointercancel']) on(b, n, () => { b.classList.remove('dn'); up?.(); }); };
    bind('.bl', () => { st.blow = true; }, () => { st.blow = false; }); bind('.wt', () => { st.water = true; }); bind('.tk', () => { st.take = true; }); bind('.shk', () => { st.shakes++; });
    const mc = el.querySelector('.mc'); const ask = async () => { const ok = await mic.start(); if (dead) { mic.stop(); return; } if (ok) st.blow = false; mc.classList.toggle('on', ok); was = ''; setBlow(ok && V.touch); }; on(mc, 'click', () => { if (mic.on) { mic.stop(); mc.classList.remove('on'); setBlow(false); } else ask(); }); if (V.touch) ask();      // 휴대폰: 마이크를 켤 수 있으면 진짜로 불고, 못 켜는 폰에서만 버튼을 누름
    const rl = el.querySelector('.rl'); on(rl, 'pointerdown', (e) => { drag = [e.pointerId, inside(rl, e.clientX, e.clientY)[1]]; try { rl.setPointerCapture(e.pointerId); } catch { /* 시험 */ } e.preventDefault(); }); on(rl, 'pointermove', (e) => { if (drag?.[0] !== e.pointerId) return; const [, y, , h] = inside(rl, e.clientX, e.clientY), d = (y - drag[1]) / (h || rl.clientHeight) * 2.6; drag[1] = y; st.spin += d; }); for (const n of ['pointerup', 'pointercancel']) on(rl, n, () => { drag = null; });
  }
  const key = (e) => ({ ' ': 'act', enter: 'take', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', f: 'shake', shift: 'shake', e: 'water', q: 'water' })[e.key?.toLowerCase()];
  on(window, 'keydown', (e) => { const k = key(e); if (!k) return; e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === 'act' && A.role === 'turn') st.take = true; if (k === 'take') st.take = true; if (k === 'water') st.water = true; if (k === 'shake') st.shakes++; }); on(window, 'keyup', (e) => keys.delete(key(e)));
  // 흔들기는 세게 꺾일 때마다 한 번, 물은 휴대폰을 50도 넘게 기울였을 때
  const M = createMotion(); let hi = false, last = 0, g = null, base = null, poured = false;
  on(window, 'devicemotion', (e) => { const r = M.read(e); if (!r) return; const n = performance.now(); if (r.mag > 9 && !hi && n - last > 90) { last = n; st.shakes++; } hi = r.mag > 9; const a = e.accelerationIncludingGravity; if (a?.x == null) return; g = g ? g.map((v, i) => v * 0.8 + [a.x, a.y, a.z][i] * 0.2) : [a.x, a.y, a.z]; const L = Math.hypot(...g); if (L < 4 || r.mag > 6) return; const u = g.map((v) => v / L); if (!base) { base = u; return; } const c = Math.acos(clamp(u[0] * base[0] + u[1] * base[1] + u[2] * base[2], -1, 1)); if (c < 0.35) { poured = false; base = base.map((v, i) => v * 0.98 + u[i] * 0.02); } else if (c > 0.87 && !poured) { poured = true; st.water = true; } });
  return {
    take() { const n = performance.now(), dt = Math.min(0.1, (n - t0) / 1000); t0 = n; if (A.role === 'turn') { if (keys.has('d')) st.spin += 2.6 * dt; if (keys.has('u')) st.spin -= 2.6 * dt; } const q = { blow: Math.max(st.blow || (keys.has('act') && A.role === 'blow') ? 0.9 : 0, mic.on ? clamp01((mic.level - 0.42) / 0.4) : 0), water: st.water, take: st.take, spin: st.spin, shakes: A.shake ? st.shakes : 0 }; roll += st.spin; Object.assign(st, { water: false, take: false, spin: 0, shakes: 0 }); return q; },
    /** {role 'blow' | 'turn', shake 갈매기를 쫓을 때, swap 자리를 바꾸는 중, air 남은 숨 0~1, wt 물을 다시 쓸 수 있는 만큼 0~1, a 생선이 돈 각(없으면 문지른 만큼)} */
    show(a) { A = a; if (!el) return; const k = `${a.role}${a.shake}${a.swap}`; if (k !== was) { if (!was.startsWith(a.role)) { base = null; st.blow = false; drag = null; } was = k; for (const q of el.querySelectorAll('[data-r]')) for (const c of q.children) c.hidden = q.dataset.r !== a.role || (a.shake && c.matches('.bl, .tk')) || (c.matches('.mc') && (!navigator.mediaDevices?.getUserMedia || (V.touch && mic.on))); el.querySelector('.shk').hidden = !a.shake; el.style.opacity = a.swap ? 0.35 : 1; }
      el.querySelector('.bl').style.setProperty('--p', a.air); el.querySelector('.wt').style.setProperty('--p', a.wt); if (a.role === 'turn') { const r = (a.a ?? roll) / TAU * 4; bars.forEach((b, i) => { const u = (((i + r) % 5) + 5) % 5; b.style.top = `${(50 + 50 * Math.sin((u - 2.5) / 5 * Math.PI)).toFixed(1)}%`; b.style.transform = `scaleY(${Math.max(0.15, Math.cos((u - 2.5) / 5 * Math.PI)).toFixed(2)})`; }); } },
    close() { dead = true; off.forEach((f) => f()); mic.stop(); setBlow(false); if (pad) pad.innerHTML = old; },
  };
}


// ───────── 털실 한 줄 등반 ─────────
const YARNS = `
/* 조작판: 점프 버튼 하나. 내 차례면 색이 켜지고 누르는 동안 둘레가 차오름 */
.ypad { height: 100%; display: grid; place-items: center; } #pad .ypad button { position: relative; aspect-ratio: 1; width: min(100%, 250px); height: auto; min-height: 0; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; touch-action: none; overflow: hidden; color: #fff; --k: #8f86a8; --d: #5c5375; background: radial-gradient(58% 42% at 34% 20%, #fff9 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, color-mix(in srgb, var(--k) 75%, #fff) 20%, var(--k) 90%); box-shadow: inset 0 -.3em .5em color-mix(in srgb, var(--d) 50%, #0000), 0 7px 0 var(--d), 0 12px 14px #0003; opacity: .62; font: 24px/1 'Kedu', 'Jua', sans-serif; }
#pad .ypad button.on { --k: var(--me); --d: color-mix(in srgb, var(--me) 55%, #3a1a50); opacity: 1; animation: yon .5s infinite alternate cubic-bezier(.4, 0, .4, 1); } @keyframes yon { to { scale: 1.05; } } #pad .ypad button.dn { transform: translateY(6px) scale(1.06, .92); animation: none; box-shadow: inset 0 -.2em .4em color-mix(in srgb, var(--d) 50%, #0000), 0 1px 0 var(--d); }
.ypad button .tx { position: relative; z-index: 2; font-size: 1.35em; } .ypad button .ic { width: 46%; height: 46%; stroke-width: 0; position: relative; z-index: 2; } .ypad button::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#ffe27a calc(var(--p, 0) * 360deg), #0000 0); -webkit-mask: radial-gradient(#0000 60%, #000 61%); mask: radial-gradient(#0000 60%, #000 61%); }
body.phone #pad:has(.ypad) { position: absolute; inset: 0; width: auto; padding: 0; background: none; pointer-events: none; overflow: visible; } body.phone #view:has(~ #pad .ypad) { margin-right: 23cqw; } body.phone #wrap:has(.ypad)::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #8a6fb8 70%, #6d5394); } body.phone #pad .ypad { display: block; } body.phone #pad .ypad button { position: absolute; right: calc(1.6cqw + env(safe-area-inset-right)); top: 50%; translate: 0 -38%; width: 19.5cqw; pointer-events: auto; } body.phone #pad .ypad button.on { opacity: .92; }`;
/** 이 게임만의 조작판: 점프 하나(화면 버튼, 스페이스, 마우스 왼쪽) */
function yarnPad(pad, color) {
  addCss('ynpad', YARNS); let can = false, from = 0; const st = { act: false, hold: false }, off = [], on = (t, n, f) => { t.addEventListener(n, f); off.push(() => t.removeEventListener(n, f)); }, old = pad?.innerHTML; let b = null; const dn = () => { st.act = st.hold = true; from = performance.now(); b?.classList.add('dn'); }, up = () => { st.hold = false; b?.classList.remove('dn'); };
  if (pad) { pad.innerHTML = `<div class="ypad" style="--me:${color}"><button aria-label="점프"><span class="tx">점프</span></button></div>`; b = pad.querySelector('button'); on(b, 'pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 시험 */ } dn(); }); for (const n of ['pointerup', 'pointercancel']) on(b, n, up); }
  const key = (e) => [' ', 'enter', 'arrowup', 'arrowright', 'k'].includes(e.key?.toLowerCase()); on(window, 'keydown', (e) => { if (!key(e)) return; e.preventDefault(); if (!e.repeat) dn(); }); on(window, 'keyup', (e) => { if (key(e)) up(); }); on(window, 'blur', up);
  return { take() { const q = { ...st }; st.act = false; return q; }, /** {on 내가 뛸 차례인지}. 둘레가 차는 것은 여기서 셈 */ show(a) { if (a.on && !can) from = performance.now(); can = a.on; if (!b) return; b.classList.toggle('on', can); b.style.setProperty('--p', can && st.hold ? clamp01((performance.now() - from) / 1000 / YARN.CHARGE).toFixed(3) : 0); }, close() { off.forEach((f) => f()); if (pad) pad.innerHTML = old; } };
}

export const PADS = { stick: (p, c) => createInput(p, 'stick', c), lanes: (p, c) => createInput(p, 'lanes', c), dye: dyePad, grill: grillPad, yarn: yarnPad };
