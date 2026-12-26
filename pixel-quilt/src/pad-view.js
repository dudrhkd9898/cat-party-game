// 말판을 하는 동안의 휴대폰 화면: TV가 보낸 view 를 그대로 그린다(join.js, 연결 없이 해 보는 title.html?mock=1 이 함께 씀)
// 주사위·칸 고르기·이동(view.step, view.jump)은 pad-step.js 가 그림: 둘을 갈아 끼우는 곳 = pad-screen.js
// view = {id, slot, name, color, stam, crowns, head, sub, opts:[{v, b, s, bad}], pick(고르고 나서 확인), go(확인 단추 글), sel}   opts 의 main = 주된 단추, off = 못 누름
// 레버(view.lever)와 상자(view.box)는 pad-things.js
// 흔들기 화면 = {…, shake: 단추 글, need(이만큼 흔들면 끝, 없으면 시간이 끝날 때까지)}: 흔들거나 누른 횟수를 {t:'shk', id, n} 으로 보냄
// 고를 것이 없는 화면(남의 차례)에는 리액션 얼굴 넷: 누르면 {t:'re', v:0~3} → TV 내 고양이 위 말풍선(2026-12-24)
// 가로 화면(2026-12-23): 왼쪽 = 무슨 일인지, 오른쪽 = 단추. land.js 의 틀 안에 그림
import { sense } from './senses.js';
import { en } from './en-glyph.js';
import { svg, HEART, CROWN } from './hp-bar.js';
import { face } from './faces.js';
import { icon } from './mini-icons.js';
/** 숫자·영어는 OK Mallang 글자 그림으로, 나머지는 그대로 */
export const mix = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/(?<![&#])\b[0-9A-Z]+(?![a-z;])|[0-9]+/g, (m) => en(m));
export const PAD_CSS = `
.pad { --me: #2f6f86; position: absolute; inset: 0; box-sizing: border-box; padding: 64px 48px 22px; display: grid; grid-template-columns: 1fr; align-items: center; gap: 0 32px; text-align: center; word-break: keep-all; color: #fff; font: 20px/1.4 'Jua', sans-serif; user-select: none; -webkit-user-select: none;
  background: radial-gradient(120% 80% at 50% 62%, color-mix(in srgb, var(--me) 82%, #fff), var(--me) 70%); }
.pad.duo { grid-template-columns: 1fr minmax(300px, 1.15fr); }
.pad[hidden] { display: none; }
.pad .who { position: absolute; left: 52px; top: 16px; font: 24px/1 'Kedu', 'Jua', sans-serif; }
.pad .stat { position: absolute; right: 48px; top: 10px; display: flex; align-items: center; gap: 4px; font: 24px/1 'Kedu', 'Jua', sans-serif; }
.pad .stat svg.c, .pad .stat svg.h { width: 32px; height: 32px; fill: #0002; stroke: #fff8; stroke-width: 1.4; }
.pad .stat svg.on { fill: #ffd44c; stroke: #fff; } .pad .stat svg.h { fill: #ff8b9b; stroke: #fff; } .pad .stat b { margin: 0 14px 0 2px; font-weight: 400; }
.pad h2 { margin: 0; font: 34px/1.25 'Kedu', 'Jua', sans-serif; text-wrap: balance; }
.pad p { margin: 8px 0 0; }
.pad .opts { display: grid; gap: 10px; } .pad .opts .done:not(.on) { opacity: .5; }
.pad .opts.two { grid-template-columns: 1fr 1fr; } .pad .opts.two .go { grid-column: 1 / -1; } .pad button .ic { display: block; width: 38px; height: 38px; margin: 0 auto 2px; fill: #d9772a; stroke: #d9772a; stroke-width: .6; stroke-linejoin: round; } .pad button.on .ic { fill: #fff; stroke: #fff; }
.pad button { --k: #ead9b4; --d: #a8703f; min-height: 64px; padding: 10px 12px 8px; border: 0; border-radius: 26px; background: radial-gradient(70% 46% at 32% 14%, #fff9 0, #fff0 100%), var(--k); box-shadow: inset 0 -8px 11px color-mix(in srgb, var(--d) 50%, #0000), inset 0 5px 6px #fffa, 0 6px 0 color-mix(in srgb, var(--d) 85%, #3a1a10); transition: transform .32s cubic-bezier(.25, 2.3, .45, 1); color: #5a3427; font: 25px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pad button small { display: block; margin-top: 3px; font: 16px/1.25 'Jua', sans-serif; }
.pad button.bad small { color: #b0362b; }
.pad button.on { --k: #f59a3f; --d: #b2470f; color: #fff; }
.pad button.on small { color: #fff; }
.pad button.go { width: 100%; margin-top: 12px; min-height: 66px; border-radius: 34px; --k: #fff4da; font-size: 27px; }
.pad button:disabled { opacity: .45; }
/* 고를 것이 다섯이 넘으면(미니게임 고르기): 왼쪽 글 밑에 확인 단추, 오른쪽에 세 줄로 */
.pad.lots { grid-template-columns: minmax(170px, .5fr) 1fr; gap: 0 22px; padding: 58px 40px 16px; } .pad.lots h2 { font-size: 27px; } .pad.lots .opts { grid-template-columns: repeat(3, 1fr); gap: 12px 11px; } .pad.lots .opts button { min-height: 0; padding: 5px 5px 7px; border-radius: 17px; font-size: 17px; } .pad.lots .opts button img { display: block; width: 100%; height: min(20cqmin, 88px); object-fit: cover; margin-bottom: 5px; border-radius: 12px; } .pad.lots .opts small { font-size: 14px; margin-top: 1px; } .pad.lots .go { font-size: 24px; min-height: 56px; }
.pad.most { grid-template-columns: 158px 1fr; grid-template-rows: minmax(0, 1fr); gap: 0 14px; padding: 56px 22px 14px 34px; } .pad.most > div:last-child { align-self: stretch; } .pad.most h2 { font-size: 23px; }      /* 열 개 넘게 고를 때(미니게임 모두): 휴대폰을 돌려 그려서 밀어 내리기가 어려우니 한 화면에 다 넣음 */
.pad.most .opts { height: 100%; grid-template-columns: repeat(5, 1fr); grid-auto-rows: minmax(0, 1fr); gap: 9px 8px; } .pad.most .opts button { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px 4px 5px; font-size: 14.5px; line-height: 1.12; } .pad.most .opts button img { flex: 1; min-height: 0; height: 0; margin-bottom: 3px; border-radius: 10px; } .pad.most .opts small { display: none; }
.pad button.shake { position: relative; overflow: hidden; width: 100%; height: min(230px, 100%); min-height: 170px; border-radius: 34px; --k: #fff4da; font-size: 30px; }
.pad button.shake i { position: absolute; inset: auto 0 0; height: 0; background: #ef8f3588; transition: height .12s; }
.pad button.shake span { position: relative; }
.pad.idle { grid-template-rows: 1fr auto; padding-bottom: 26px; } .pad .re { display: flex; justify-content: center; gap: 22px; }
.pad .re button { width: min(108px, 27cqmin); height: min(108px, 27cqmin); min-height: 0; padding: 9px; border-radius: 50%; --k: #fff4da; } .pad .re svg { display: block; width: 100%; height: 100%; pointer-events: none; } .pad .re .hop { animation: rehop .42s cubic-bezier(.3, 0, .3, 1); }
@keyframes rehop { 0% { transform: scale(1.12, .74) translateY(8px); } 45% { transform: scale(.9, 1.16) translateY(-12px); } 72% { transform: scale(1.08, .92); } 100% { transform: none; } }
.pad button:active { transform: translateY(4px) scale(1.04, .9); transition: transform .06s; }
.pad button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }`;
// 흔들기 세기: 말판 혼자 시험(board-game.js)과 같은 문턱. 한 번 세게 흔들 때마다 1
let onShake = [], lastHit = 0;
if (typeof addEventListener === 'function') addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !onShake.length) return; const n = performance.now();
  if (Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8) > 9 && n - lastHit > 90) { lastHit = n; const L = onShake; onShake = []; onShake.push(...L.filter((f) => f())); }
});
function drawShake(el, v, send) {
  const b = document.createElement('button'), bar = document.createElement('i'), txt = document.createElement('span'); let n = 0, sent = 0, timer = 0;
  b.className = 'shake by-shake'; txt.innerHTML = sense(mix(v.shake)); b.append(bar, txt); el.append(b);
  const flush = () => { timer = 0; if (n !== sent) { sent = n; send({ t: 'shk', id: v.id, n }); } };
  const hit = () => { if (!b.isConnected) return false; n++; if (v.need) bar.style.height = `${Math.min(100, n / v.need * 100)}%`; navigator.vibrate?.(15); if (!timer) timer = setTimeout(flush, 80); return true; };
  shakes(hit); b.onpointerdown = (e) => { e.preventDefault(); hit(); }; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) hit(); };
}
/** 화면 위쪽: 누구인지, 체력, 왕관 */
export function headHTML(v) { if (v.pts != null) return `<div class="who">${mix(`${v.slot + 1}P`)} ${mix(v.name)}</div><div class="stat"><b>${mix(`${v.pts}점`)}</b></div>`; const [won, all] = String(v.crowns).split('/').map(Number); return `<div class="who">${mix(`${v.slot + 1}P`)} ${mix(v.name)}</div><div class="stat" role="img" aria-label="체력 ${v.stam}, 왕관 ${all || 3}개 중 ${won || 0}개">${svg(HEART, 'h')}<b>${mix(v.stam)}</b>${[0, 1, 2].map((i) => svg(CROWN, i < won ? 'c on' : 'c')).join('')}</div>`; }
/** 세게 흔들 때마다 f() 를 부름. false 를 돌려주면 그만 */
export const shakes = (f) => { onShake.push(() => f()); };
export function drawPad(el, v, send) {
  const opts = v.opts || [], many = opts.length > 2, lots = opts.length > 4; el.className = `pad${opts.length || v.shake ? ' duo' : ''}${lots ? ' lots' : ''}${opts.length > 9 ? ' most' : ''}`; el.style.setProperty('--me', v.color); let sel = v.sel ?? null;
  el.innerHTML = `${headHTML(v)}<div><h2>${mix(v.head || '')}</h2>${v.sub ? `<p>${mix(v.sub)}</p>` : ''}</div>`; const side = document.createElement('div');
  if (v.shake) { drawShake(el, v, send); return; }
  if (!opts.length) { el.classList.add('idle'); const r = document.createElement('div'); r.className = 're'; for (let i = 0; i < 4; i++) { const b = document.createElement('button'); b.innerHTML = face(i, v.color); b.onpointerdown = (e) => { e.preventDefault(); send({ t: 're', v: i }); navigator.vibrate?.(12); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) send({ t: 're', v: i }); }; r.append(b); } el.append(r); return; }
  el.append(side);
  const box = document.createElement('div'); box.className = 'opts' + (many ? ' two' : ''); let go = null;
  for (const o of opts) {
    const b = document.createElement('button'); b.dataset.v = o.v;
    if (!v.pick) { if (o.main || opts.length === 1) { b.className = 'go'; b.style.marginTop = '0'; } } else { b.classList.toggle('on', o.v === sel); b.setAttribute('aria-pressed', o.v === sel); }
    b.disabled = !!o.off; if (o.bad) b.classList.add('bad'); if (o.done) b.classList.add('done'); b.innerHTML = (o.i ? icon(o.i) : '') + (o.img ? `<img alt="" src="${o.img}">` : '') + mix(o.b) + (o.s ? `<small>${mix(o.s)}</small>` : '');
    b.onclick = () => { if (!v.pick) { send({ t: 'act', id: v.id, v: o.v }); return; } sel = o.v; for (const q of box.children) { const on = q.dataset.v === String(sel); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); } go.disabled = false; send({ t: 'sel', id: v.id, v: sel }); };
    box.append(b);
  }
  side.append(box);
  if (v.pick) { go = document.createElement('button'); go.className = 'go'; go.textContent = v.go; go.disabled = sel == null; go.onclick = () => send({ t: 'act', id: v.id, v: sel }); (lots ? el.children[2] : side).append(go); }
}
