// 말판을 하는 동안의 휴대폰 화면: TV가 보낸 view 를 그대로 그린다(join.js, 연결 없이 해 보는 title.html?mock=1 이 함께 씀)
// 주사위·칸 고르기·이동(view.step, view.jump)은 pad-step.js 가 그림: 둘을 갈아 끼우는 곳 = pad-screen.js
// view = {id, slot, name, color, stam, crowns, head, sub, opts:[{v, b, s, bad}], pick(고르고 나서 확인), go(확인 단추 글), sel}   opts 의 main = 주된 단추, off = 못 누름
// 흔들기 화면 = {…, shake: 단추 글, need(이만큼 흔들면 끝, 없으면 시간이 끝날 때까지)}: 흔들거나 누른 횟수를 {t:'shk', id, n} 으로 보냄
// view.bar = {max}: 이동하는 동안 남은 체력 막대
import { en } from './en-glyph.js';
/** 숫자·영어는 OK Mallang 글자 그림으로, 나머지는 그대로 */
export const mix = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/(?<![&#])\b[0-9A-Z]+(?![a-z;])|[0-9]+/g, (m) => en(m));
export const PAD_CSS = `
.pad { --me: #2f6f86; text-align: center; word-break: keep-all; color: #5a3427; font: 18px/1.4 'Jua', sans-serif; }
.pad .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
.pad .who { padding: 7px 14px 6px; border-radius: 30px; background: var(--me); color: #fff; font: 19px/1.1 'Kedu', 'Jua', sans-serif; }
.pad .stat { font: 18px/1.2 'Kedu', 'Jua', sans-serif; white-space: nowrap; }
.pad .stat + .stat { margin-left: 12px; }
.pad h2 { margin: 0; font: 27px/1.25 'Kedu', 'Jua', sans-serif; text-wrap: balance; }
.pad p { margin: 6px 0 0; min-height: 0; }
.pad .opts { display: grid; gap: 10px; margin-top: 16px; }
.pad .opts.two { grid-template-columns: 1fr 1fr; }
.pad button { min-height: 64px; padding: 10px 12px 8px; border: 0; border-radius: 24px; background: #ead9b4; color: #5a3427; font: 25px/1.15 'Kedu', 'Jua', sans-serif; touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.pad button small { display: block; margin-top: 3px; font: 16px/1.25 'Jua', sans-serif; }
.pad button.bad small { color: #b0362b; }
.pad button.on { background: #ef8f35; color: #fff; box-shadow: 0 5px 0 #b9611b; }
.pad button.on small { color: #fff; }
.pad button.go { width: 100%; margin-top: 16px; min-height: 68px; border-radius: 34px; background: var(--me); color: #fff; box-shadow: 0 5px 0 #0003; font-size: 27px; }
.pad button:disabled { opacity: .45; }
.pad button.shake { position: relative; overflow: hidden; width: 100%; min-height: 190px; margin-top: 16px; border-radius: 34px; background: var(--me); color: #fff; box-shadow: 0 5px 0 #0003; font-size: 30px; }
.pad button.shake i { position: absolute; inset: auto 0 0; height: 0; background: #ffffff55; transition: height .12s; }
.pad button.shake span { position: relative; }
.pad .cells { display: flex; gap: 2px; height: 22px; }
.pad .cells i { flex: 1 1 0; border-radius: 4px; background: #2f7d6b; }
.pad .cells i.gone { background: #e4d6b4; }
.pad .run { margin-top: 18px; }
.pad .run .cells { height: 34px; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #5a3427; outline-offset: 3px; }`;
// 흔들기 세기: 말판 혼자 시험(board-game.js)과 같은 문턱. 한 번 세게 흔들 때마다 1
let onShake = [], lastHit = 0;
if (typeof addEventListener === 'function') addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !onShake.length) return; const n = performance.now();
  if (Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8) > 9 && n - lastHit > 90) { lastHit = n; onShake = onShake.filter((f) => f()); }
});
function drawShake(el, v, send) {
  const b = document.createElement('button'), bar = document.createElement('i'), txt = document.createElement('span'); let n = 0, sent = 0, timer = 0;
  b.className = 'shake'; txt.innerHTML = mix(v.shake); b.append(bar, txt); el.append(b);
  const flush = () => { timer = 0; if (n !== sent) { sent = n; send({ t: 'shk', id: v.id, n }); } };
  const hit = () => { if (!b.isConnected) return false; n++; if (v.need) bar.style.height = `${Math.min(100, n / v.need * 100)}%`; navigator.vibrate?.(15); if (!timer) timer = setTimeout(flush, 80); return true; };
  onShake.push(hit); b.onpointerdown = (e) => { e.preventDefault(); hit(); }; b.onkeydown = (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) hit(); };
}
export function drawPad(el, v, send) {
  el.className = 'pad'; el.style.setProperty('--me', v.color); let sel = v.sel ?? null;
  const opts = v.opts || [], many = v.pick && opts.length > 3;
  el.innerHTML = `<div class="top"><span class="who">${mix(`${v.slot + 1}P`)} ${mix(v.name)}</span><span><span class="stat">체력 ${mix(v.stam)}</span><span class="stat">왕관 ${mix(v.crowns)}</span></span></div><h2>${mix(v.head || '')}</h2>${v.sub ? `<p>${mix(v.sub)}</p>` : ''}`;
  if (v.shake) { drawShake(el, v, send); return; }
  if (v.bar) el.insertAdjacentHTML('beforeend', `<div class="run"><span class="cells" aria-hidden="true">${Array.from({ length: Math.max(v.bar.max, v.stam) }, (_, i) => `<i${i < v.stam ? '' : ' class="gone"'}></i>`).join('')}</span><p>남은 체력 ${mix(v.stam)}</p></div>`);
  const box = document.createElement('div'); box.className = 'opts' + (many ? ' two' : ''); let go = null;
  for (const o of opts) {
    const b = document.createElement('button'); b.dataset.v = o.v;
    if (!v.pick) { if (o.main || opts.length === 1) { b.className = 'go'; b.style.marginTop = '0'; } } else { b.classList.toggle('on', o.v === sel); b.setAttribute('aria-pressed', o.v === sel); }
    b.disabled = !!o.off; if (o.bad) b.classList.add('bad'); b.innerHTML = mix(o.b) + (o.s ? `<small>${mix(o.s)}</small>` : '');
    b.onclick = () => { if (!v.pick) { send({ t: 'act', id: v.id, v: o.v }); return; } sel = o.v; for (const q of box.children) { const on = q.dataset.v === String(sel); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); } go.disabled = false; send({ t: 'sel', id: v.id, v: sel }); };
    box.append(b);
  }
  if (opts.length) el.append(box);
  if (v.pick) { go = document.createElement('button'); go.className = 'go'; go.textContent = v.go; go.disabled = sel == null; go.onclick = () => send({ t: 'act', id: v.id, v: sel }); el.append(go); }
}
