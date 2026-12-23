// 말판을 하는 동안의 휴대폰 화면: TV가 보낸 view 를 그대로 그린다(join.js, 연결 없이 해 보는 title.html?mock=1 이 함께 씀)
// 주사위·칸 고르기·이동(view.step, view.jump)은 pad-step.js 가 그림: 둘을 갈아 끼우는 곳 = pad-screen.js
// view = {id, slot, name, color, stam, crowns, head, sub, opts:[{v, b, s, bad}], pick(고르고 나서 확인), go(확인 단추 글), sel}   opts 의 main = 주된 단추, off = 못 누름
// 레버(view.lever)와 상자(view.box)는 pad-things.js
// 흔들기 화면 = {…, shake: 단추 글, need(이만큼 흔들면 끝, 없으면 시간이 끝날 때까지)}: 흔들거나 누른 횟수를 {t:'shk', id, n} 으로 보냄
// 가로 화면(2026-12-23): 왼쪽 = 무슨 일인지, 오른쪽 = 단추. land.js 의 틀 안에 그림
import { en } from './en-glyph.js';
import { svg, HEART, CROWN } from './hp-bar.js';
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
.pad .opts { display: grid; gap: 10px; }
.pad .opts.two { grid-template-columns: 1fr 1fr; }
.pad button { min-height: 64px; padding: 10px 12px 8px; border: 0; border-radius: 24px; background: #ead9b4; color: #5a3427; font: 25px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pad button small { display: block; margin-top: 3px; font: 16px/1.25 'Jua', sans-serif; }
.pad button.bad small { color: #b0362b; }
.pad button.on { background: #ef8f35; color: #fff; box-shadow: 0 5px 0 #b9611b; }
.pad button.on small { color: #fff; }
.pad button.go { width: 100%; margin-top: 12px; min-height: 66px; border-radius: 34px; background: #fff4da; box-shadow: 0 5px 0 #0003; font-size: 27px; }
.pad button:disabled { opacity: .45; }
.pad button.shake { position: relative; overflow: hidden; width: 100%; height: min(230px, 100%); min-height: 170px; border-radius: 34px; background: #fff4da; box-shadow: 0 5px 0 #0003; font-size: 30px; }
.pad button.shake i { position: absolute; inset: auto 0 0; height: 0; background: #ef8f3588; transition: height .12s; }
.pad button.shake span { position: relative; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }`;
// 흔들기 세기: 말판 혼자 시험(board-game.js)과 같은 문턱. 한 번 세게 흔들 때마다 1
let onShake = [], lastHit = 0;
if (typeof addEventListener === 'function') addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !onShake.length) return; const n = performance.now();
  if (Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8) > 9 && n - lastHit > 90) { lastHit = n; const L = onShake; onShake = []; onShake.push(...L.filter((f) => f())); }
});
function drawShake(el, v, send) {
  const b = document.createElement('button'), bar = document.createElement('i'), txt = document.createElement('span'); let n = 0, sent = 0, timer = 0;
  b.className = 'shake'; txt.innerHTML = mix(v.shake); b.append(bar, txt); el.append(b);
  const flush = () => { timer = 0; if (n !== sent) { sent = n; send({ t: 'shk', id: v.id, n }); } };
  const hit = () => { if (!b.isConnected) return false; n++; if (v.need) bar.style.height = `${Math.min(100, n / v.need * 100)}%`; navigator.vibrate?.(15); if (!timer) timer = setTimeout(flush, 80); return true; };
  shakes(hit); b.onpointerdown = (e) => { e.preventDefault(); hit(); }; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) hit(); };
}
/** 화면 위쪽: 누구인지, 체력, 왕관 */
export function headHTML(v) { const [won, all] = String(v.crowns).split('/').map(Number); return `<div class="who">${mix(`${v.slot + 1}P`)} ${mix(v.name)}</div><div class="stat" role="img" aria-label="체력 ${v.stam}, 왕관 ${all || 3}개 중 ${won || 0}개">${svg(HEART, 'h')}<b>${mix(v.stam)}</b>${[0, 1, 2].map((i) => svg(CROWN, i < won ? 'c on' : 'c')).join('')}</div>`; }
/** 세게 흔들 때마다 f() 를 부름. false 를 돌려주면 그만 */
export const shakes = (f) => { onShake.push(() => f()); };
export function drawPad(el, v, send) {
  const opts = v.opts || [], many = opts.length > 2; el.className = `pad${opts.length || v.shake ? ' duo' : ''}`; el.style.setProperty('--me', v.color); let sel = v.sel ?? null;
  el.innerHTML = `${headHTML(v)}<div><h2>${mix(v.head || '')}</h2>${v.sub ? `<p>${mix(v.sub)}</p>` : ''}</div>`; const side = document.createElement('div');
  if (v.shake) { drawShake(el, v, send); return; }
  if (opts.length) el.append(side);
  const box = document.createElement('div'); box.className = 'opts' + (many ? ' two' : ''); let go = null;
  for (const o of opts) {
    const b = document.createElement('button'); b.dataset.v = o.v;
    if (!v.pick) { if (o.main || opts.length === 1) { b.className = 'go'; b.style.marginTop = '0'; } } else { b.classList.toggle('on', o.v === sel); b.setAttribute('aria-pressed', o.v === sel); }
    b.disabled = !!o.off; if (o.bad) b.classList.add('bad'); b.innerHTML = mix(o.b) + (o.s ? `<small>${mix(o.s)}</small>` : '');
    b.onclick = () => { if (!v.pick) { send({ t: 'act', id: v.id, v: o.v }); return; } sel = o.v; for (const q of box.children) { const on = q.dataset.v === String(sel); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); } go.disabled = false; send({ t: 'sel', id: v.id, v: sel }); };
    box.append(b);
  }
  side.append(box);
  if (v.pick) { go = document.createElement('button'); go.className = 'go'; go.textContent = v.go; go.disabled = sel == null; go.onclick = () => send({ t: 'act', id: v.id, v: sel }); side.append(go); }
}
