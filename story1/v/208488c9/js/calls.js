// 문을 두드리는 기기를 알리고 바로 대답하는 단추, 문을 여닫는 단추 셋. TV 와 선생님 화면이 함께 씀(3D 를 부르지 않음)
import { mode, guests, allow, refuse, setMode, keeper, onDoor, tvLock } from './gate.js';
import { linked, me } from './net.js';
import { kidList } from './vault.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => f(b); return b; };
/** 선생님이 'TV에서는 허락하지 못하게' 해 두었으면(선생님 화면에서 고름) TV 에는 알림만 뜨고 단추가 없음 */
const locked = () => me.role === 'tv' && tvLock();
export const GEAR = { pad: '패드', phone: '폰', pc: '컴퓨터', tv: 'TV' };
/** 한 번 더 눌러야 하는 단추 */
export const twice = (t, t2, f, c = '') => { const b = btn(t, () => { if (b.dataset.s) { delete b.dataset.s; b.textContent = t; f(b); return; } b.dataset.s = 1; b.textContent = t2; setTimeout(() => { if (b.dataset.s) { delete b.dataset.s; b.textContent = t; } }, 5000); }, c); return b; };
/** 물어보는 기기마다 한 줄(선생님 기기에만 보임). ring = 새로 온 기기가 있을 때 할 일(소리, 떨림), when = 보여 줄 때인지 */
export function callers(box, ring, when = () => true) {
  let sig = '[]', seen = new Set(); const draw = () => {
    const L = keeper() && when() ? guests() : [], lock = locked(), s = JSON.stringify(L.map((q) => [q.dv, q.n, q.old, lock])); if (s === sig) return; sig = s; const fresh = L.some((q) => !seen.has(q.dv)); seen = new Set(L.map((q) => q.dv)); box.hidden = !L.length; const twin = (q) => L.filter((x) => x.n === q.n).length > 1;
    box.replaceChildren(...L.map((q) => { const d = el('div', 'call'), p = el('p'), k = el('div', 'ks'), i = new Image(); i.src = `img/cat-${/^\w+$/.test(q.c || '') ? q.c : 'orange'}.webp`; i.alt = ''; p.append(el('b', '', q.n || '이름 없는 친구'), ' 친구가 들어오고 싶어 해요', el('small', twin(q) ? 'twin' : '', [`${q.no}번`, GEAR[q.d] || '기기', ...(twin(q) ? ['같은 별명이 또 있어요. 패드의 번호를 봐요'] : [q.old ? '전에 허락한 기기' : '처음 물어보는 기기', !kidList().some((x) => x.nick === q.n) ? '새 별명' : ''])].filter(Boolean).join(' · ')));
      if (lock) k.append(el('em', '', '선생님 화면에서 허락해요')); else k.append(btn('오늘만 허락', () => allow(q.dv, 'today', q), 'go'), btn('늘 허락', () => allow(q.dv, 'always', q)), btn('돌려보내기', () => refuse(q.dv, q), 'quiet')); d.append(i, p, k); return d; }));
    if (L.length > 1 && !lock && !L.some(twin)) box.append(btn(`${L.length}명 모두 오늘만 허락`, () => { for (const q of L) allow(q.dv, 'today', q); }, 'go all')); if (fresh && L.length) ring?.();
  }; setInterval(draw, 500); onDoor(draw); draw();
}
export const DOOR = { ask: ['허락 받기', '선생님이 허락한 기기만 들어와요.'], open: ['열어 두기', '링크가 있으면 누구나 들어와요.'], shut: ['닫아 두기', '아무도 들어오지 못해요.'] };
/** 문을 여닫는 단추 셋과 지금 모습 한 줄. say = 한 줄 대신 쓸 글 */
export function gateKeys(say = DOOR) {
  const d = el('div', 'gk'), row = el('div', 'keys'), p = el('p'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', '들어오는 문'); let was = null;
  const draw = () => { const m = mode(), lock = locked(); if (m + lock === was) return; was = m + lock; if (lock) { row.replaceChildren(el('em', '', DOOR[m][0])); p.textContent = `${DOOR[m][1]} 바꾸는 것은 선생님 화면에서 해요.`; return; } row.replaceChildren(...Object.entries(DOOR).map(([k, [t]]) => { const inside = () => linked().some((q) => q.role !== 'tv' && q.role !== 'sir'), b = btn(t, () => { if (k === mode()) return; if (k === 'shut' && inside() && !b.dataset.s) { b.dataset.s = 1; b.textContent = '한 번 더 누르면 모두 나가요'; setTimeout(() => { delete b.dataset.s; b.textContent = t; }, 5000); return; } setMode(k); }, k === m ? 'on' : ''); b.setAttribute('aria-pressed', k === m); b.dataset.k = k; return b; })); p.textContent = Array.isArray(say[m]) ? say[m][1] : say[m]; }; draw(); const off = onDoor(() => { if (d.isConnected) draw(); else if (d.dataset.in) off(); }); requestAnimationFrame(() => { d.dataset.in = 1; }); d.append(row, p); return d;
}
