// 문제를 풀다가 나가는 단추(#quit, 왼쪽 위). 문제 화면(#desk, #write)이 떠 있는 동안에는 메뉴 단추가 가려져서 나갈 길이 없었음(2026-12-31 에 넣음)
//  · 캠핑장의 문제: 풀던 문제만 그만두고 캠핑장에 남음. play.js 의 quiz 가 quitable(멈추는 함수, 할 말)로 알려 줌
//  · 이야기의 문제: 이야기에서 나옴. main.js 가 onLeave({ok, h, p, f})로 알려 줌(혼자 하기는 첫 화면으로, 함께 하기는 이 패드만 나와서 쉼)
//  · 실수로 나가지 않게 한 번 더 물어봄. 물어보는 사이에 문제가 끝나면 묻는 것도 닫힘
import { el } from './talk.js';
import { sfx } from './sound.js';
const $ = (i) => document.getElementById(i), b = $('quit'), Q = $('quitQ'); let one = null, all = null;
const now_ = () => one || (all?.ok() ? all : null);
/** 문제 화면이 떠 있는지. 스스로 '그만하기'가 있는 글씨판(맷돌)에는 겹쳐 두지 않음 */
const open = () => !$('desk').hidden || (!$('write').hidden && !$('write').classList.contains('stops'));
function draw() { const v = !!now_() && open(); if (b.hidden === v) { b.hidden = !v; document.body.classList.toggle('quit_', v); } if (!v && Q.dataset.from === 'desk') shut(); }
const shut = () => { Q.hidden = true; delete Q.dataset.from; };
/** 나갈지 물어봄. w = {h 큰 글, p 작은 글, stay 남는 단추, go 나가는 단추, f 나가기} */
export function askOut(w, from = '') {
  if (!w) return; const c = el('div', 'card'), stay = el('button', 'go', w.stay || '계속 하기'), go = el('button', '', w.go || '나가기'), k = el('div', 'keys'); stay.onclick = () => { sfx('tap', { own: true }); shut(); }; go.onclick = () => { sfx('turn', { own: true }); shut(); w.f(); };
  k.append(stay, go); c.append(el('h2', '', w.h), el('p', '', w.p), k); Q.replaceChildren(c); if (from) Q.dataset.from = from; Q.onclick = (e) => { if (e.target === Q) shut(); }; Q.hidden = false;
}
/** 캠핑장의 문제 하나를 그만둘 수 있게 함 → 끝났을 때 부를 함수 */
export function quitable(f, p = '다음에 다시 할 수 있어요.') { const w = { h: '그만할까요?', p, stay: '계속 풀기', go: '그만하기', f }; one = w; draw(); return () => { if (one === w) { one = null; draw(); } }; }
export const onLeave = (w) => { all = w; draw(); };
{ const see = new MutationObserver(draw); for (const i of ['desk', 'write']) see.observe($(i), { attributes: true, attributeFilter: ['hidden', 'class'] }); }
b.onclick = () => { sfx('tap', { own: true }); askOut(now_(), 'desk'); };
