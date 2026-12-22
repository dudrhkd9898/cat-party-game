// 말판을 하는 동안의 휴대폰 화면: TV가 보낸 view 를 그대로 그린다(join.js, 연결 없이 해 보는 title.html?mock=1 이 함께 씀)
// view = {id, slot, name, color, stam, crowns, head, sub, opts:[{v, b, s, bad}], pick(고르고 나서 확인), go(확인 단추 글), sel}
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
.pad button.go:disabled { opacity: .45; }
.pad button:active { transform: translateY(3px); }
.pad button:focus-visible { outline: 3px solid #5a3427; outline-offset: 3px; }`;
export function drawPad(el, v, send) {
  el.className = 'pad'; el.style.setProperty('--me', v.color); let sel = v.sel ?? null;
  const opts = v.opts || [], many = v.pick && opts.length > 2;
  el.innerHTML = `<div class="top"><span class="who">${mix(`${v.slot + 1}P`)} ${mix(v.name)}</span><span><span class="stat">체력 ${mix(v.stam)}</span><span class="stat">왕관 ${mix(v.crowns)}</span></span></div><h2>${mix(v.head || '')}</h2>${v.sub ? `<p>${mix(v.sub)}</p>` : ''}`;
  const box = document.createElement('div'); box.className = 'opts' + (many ? ' two' : ''); let go = null;
  for (const o of opts) {
    const b = document.createElement('button'); b.dataset.v = o.v;
    if (!v.pick) { b.className = 'go'; b.style.marginTop = '0'; } else { b.classList.toggle('on', o.v === sel); b.setAttribute('aria-pressed', o.v === sel); }
    if (o.bad) b.classList.add('bad'); b.innerHTML = mix(o.b) + (o.s ? `<small>${mix(o.s)}</small>` : '');
    b.onclick = () => { if (!v.pick) { send({ t: 'act', id: v.id, v: o.v }); return; } sel = o.v; for (const q of box.children) { const on = q.dataset.v === String(sel); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); } go.disabled = false; send({ t: 'sel', id: v.id, v: sel }); };
    box.append(b);
  }
  if (opts.length) el.append(box);
  if (v.pick) { go = document.createElement('button'); go.className = 'go'; go.textContent = v.go; go.disabled = sel == null; go.onclick = () => send({ t: 'act', id: v.id, v: sel }); el.append(go); }
}
