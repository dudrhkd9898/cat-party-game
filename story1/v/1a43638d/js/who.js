// 별명과 비밀번호(숫자 네 자리)로 들어가기. 누구인지 알아야 어느 패드로 들어와도 하던 것과 코인, 옷이 그대로 나옴
import { V, add, kidList, hashPin, newId, coinsOf, canon, caught } from './vault.js';
import { tab, kept, others } from './net.js';
import { sfx, chatter, wake } from './sound.js';
import { el } from './talk.js';
import { KIND } from './actors.js';
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), ms = (t) => new Promise((r) => setTimeout(r, t));
/** 지금 이 패드를 쓰는 아이의 이름표(없으면 빈 글자) */
export const kid = () => canon(tab.get('nb-kid') || '');
export const nick = (id = kid()) => V.kids[id]?.nick || '';
/** 문 앞(porch.js)에서 고르거나 쓴 별명: 들어온 뒤에 다시 고르지 않게 */
export const hint = { id: '', name: '' };
const enter = (id) => { tab.set('nb-kid', id); kept.set('nb-kid-last', id); add('in', { id }); return id; };
export const logout = () => { tab.set('nb-kid', ''); (window.__go = 1, location.reload()); };
const kindOf = (k) => KIND[k.cat] || null, face = (k) => { const s = kindOf(k); if (s) { const i = new Image(); i.src = `img/cat-${s}.webp`; i.alt = ''; return i; } return el('div', 'blank', [...(k.nick || '?')][0]); };
/** 숫자 네 개를 누름 → '1234' 또는 null(뒤로) */
function pinPad(box, title, sub = '') {
  return new Promise((ok) => {
    const h = el('h2', '', title), p = el('p', 'sub', sub), dots = el('div', 'dots'), K = el('div', 'pkeys'), back = el('button', 'quiet', '뒤로'); let v = ''; const show = () => { dots.replaceChildren(...[0, 1, 2, 3].map((i) => el('b', i < v.length ? 'on' : '', v[i] || ''))); };
    const key = (t, f, c) => { const b = el('button', c, t); b.onclick = () => { sfx('tap', { v: .5 }); wake(); f(); show(); }; return b; }; K.append(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => type(n))), key('지우기', () => { v = v.slice(0, -1); }, 'del'), key('0', () => type(0)));
    const type = (n) => { if (v.length < 4) v += n; if (v.length === 4) setTimeout(() => ok(v), 260); }; back.onclick = () => ok(null); box.replaceChildren(h, p, dots, K, back); show();
  });
}
export const clean = (t) => t.replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 6);
async function make(box) {
  const h = el('h2', '', '별명을 지어요'), p = el('p', 'sub', '진짜 이름 말고, 내가 좋아하는 말로 지어요. 여섯 글자까지예요.'), i = el('input'), go = el('button', 'go', '좋아요'), back = el('button', 'quiet', '뒤로'), msg = el('p', 'err'); i.maxLength = 6; i.value = hint.name; hint.name = ''; i.placeholder = '별명'; i.autocomplete = 'off'; i.setAttribute('aria-label', '별명'); box.replaceChildren(h, p, i, msg, go, back); setTimeout(() => i.focus(), 60);
  const name = await new Promise((ok) => { const f = () => { const t = clean(i.value); if (!t) { msg.textContent = '별명을 써 주세요.'; return; } if (kidList().some((k) => k.nick === t)) { msg.textContent = `‘${t}’은(는) 벌써 있어요. 내 별명이면 뒤로 가서 골라요. 아니면 다른 별명을 지어요.`; return; } ok(t); }; go.onclick = f; i.onkeydown = (e) => { if (e.key === 'Enter') f(); }; back.onclick = () => ok(null); }); if (!name) return null;
  for (let sub = '숫자 네 개를 정해요. 잊지 않을 수 있는 걸로요!'; ;) { const a = await pinPad(box, `${name}의 비밀번호`, sub); if (!a) return null; const b = await pinPad(box, '한 번 더 눌러요', '같은 숫자 네 개를 다시 눌러요.'); if (!b) return null; if (a === b) { const id = newId(); add('kid', { id, nick: name, pin: await hashPin(id, a) }); sfx('get'); return enter(id); } sfx('cloud'); sub = '두 번이 서로 달랐어요. 처음부터 다시 정해요.'; }
}
/** 들어가기 화면. 이미 들어와 있으면 바로 지나감 → 아이의 이름표 */
export async function login() {
  if (kid() && !V.kids[kid()] && !Q.has('quick')) { /* 들어와 있었는데 저장이 아직 안 보임: 친구 기기에서 건너올 때까지 기다림 */ const sec = $('who'), p = el('p', 'sub', '내 저장을 가져오는 중이에요. 잠깐만 기다려요.'); sec.firstElementChild.replaceChildren(el('h2', '', '다시 왔네요!'), p); sec.hidden = false; for (let i = 0; i < 75 && !V.kids[kid()]; i++) await ms(200); sec.hidden = true; }
  if (kid() && V.kids[kid()]) return kid(); if (Q.has('kid') || Q.has('quick')) { const n = Q.get('kid') || '시험' + Math.floor(Math.random() * 900 + 100), k = kidList().find((x) => x.nick === n); if (k) return enter(k.id); const id = newId(); add('kid', { id, nick: n, pin: await hashPin(id, '1111') }); return enter(id); }
  const sec = $('who'), box = sec.firstElementChild; sec.hidden = false; try {
    for (;;) {
      const got = await new Promise((ok) => {
        { const k = V.kids[canon(hint.id)]; hint.id = ''; if (k?.nick && !V.gone.has(k.id)) { ok(k); return; } } const h = el('h2', '', '누구예요?'), p = el('p', 'sub', ''), L = el('div', 'names'), n = el('button', 'new', '처음 왔어요'); let sig = null; const t0 = performance.now(); box.replaceChildren(h, p, L, n); n.onclick = () => { sfx('tap'); wake(); if (!kidList().length) { done('new'); return; } const q = el('div', 'sure'), y = el('button', '', '네, 처음이에요'), z = el('button', 'go', '별명이 있어요!'); q.append(el('b', '', '전에 별명을 만든 적이 없나요?'), el('p', '', '새로 만들면 코인이 0개부터 시작해요.'), y, z); y.onclick = () => { sfx('tap'); done('new'); }; z.onclick = () => { sfx('tap'); q.remove(); }; box.append(q); };
        const paint = () => { const last = kept.get('nb-kid-last'), A = kidList().sort((a, b) => (b.id === last) - (a.id === last)), age = performance.now() - t0, got = caught(), wait = got === true ? false : got === false ? age < 25000 : age < (others().length ? 12000 : 7000), s = A.map((k) => k.id + k.nick + k.cat).join() + wait; if (s === sig) return; sig = s; if (!wait && hint.name) { const k = A.find((q) => q.nick === hint.name); if (k) { hint.name = ''; setTimeout(() => done(k), 0); return; } } n.disabled = wait; n.textContent = wait ? '저장을 가져오는 중…' : '처음 왔어요'; p.textContent = wait ? '친구들의 저장을 가져오는 중이에요. 잠깐만 기다려요.' : A.length ? '내 별명을 눌러요. 코인과 옷이 그대로 있어요.' : '처음이면 아래 단추를 눌러요.'; L.replaceChildren(...A.map((k) => { const b = el('button'); b.append(face(k), el('span', '', k.nick)); b.dataset.id = k.id; b.onclick = () => { sfx('tap'); wake(); done(k); }; return b; })); }; paint(); const t = setInterval(paint, 500), done = (v) => { clearInterval(t); ok(v); };
      });
      if (got === 'new') { const id = await make(box); if (id) return id; continue; }
      for (let sub = '비밀번호 숫자 네 개를 눌러요.', miss = 0; ;) { const v = await pinPad(box, `${got.nick}, 반가워요!`, sub); if (!v) break; const k = V.kids[got.id]; if (!k.pin || await hashPin(k.id, v) === k.pin) { if (!k.pin) add('kid', { id: k.id, pin: await hashPin(k.id, v) }); sfx('get'); return enter(k.id); } sfx('cloud'); sub = ++miss > 2 ? '비밀번호가 달라요. 잊어버렸으면 선생님께 말해요.' : '비밀번호가 달라요. 다시 눌러 봐요.'; chatter(sub); }
    }
  } finally { sec.hidden = true; await ms(0); }
}
void coinsOf;
