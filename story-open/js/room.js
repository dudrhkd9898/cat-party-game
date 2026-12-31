// 상점, 옷장, 도감(물고기·꽃·낱말·도장). 상점과 옷장은 아래쪽에 열려서, 위에서 내 고양이가 바로 입어 봄
import * as THREE from 'three';
import { G } from './stage.js';
import { el } from './talk.js';
import { sfx, wake } from './sound.js';
import { V, add, coinsOf } from './vault.js';
import { WEAR, EMO, FISH, FLOWER, SLOT, TREASURE, STARS } from './goods.js';
import { strip } from './gift.js';
import { worn, dressTeam, ready } from './dress.js';
import { show, owns } from './emote.js';
import { kid, nick } from './who.js';
import { my } from './co.js';
import { whirl } from './whirl.js';
import { GEAR, TENT, KINDS, tentOf } from './gear.js';
import { gearMesh, gearReady } from './tent.js';
import { puff } from './mill.js';
import { inkCanvas } from './write.js';
import { inkIn } from './store.js';
import { BOOK } from './book.js';
import { stamps, paw, PAWN } from './stamp.js';
const $ = (i) => document.getElementById(i), btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => { wake(); f(b); }; return b; }, img = (n) => { const i = new Image(); i.src = `img/g-${n}.webp`; i.alt = ''; i.draggable = false; return i; };
export const coin = (n) => { const s = el('span', 'coin'); s.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#e8a52c"/><circle cx="20" cy="20" r="14" fill="#ffd65a"/><path d="M12 25l1-11 5 4h4l5-4 1 11q-8 6-16 0z" fill="#c98a1c"/></svg><b>${n}</b>`; return s; };
const has = (id, k = kid()) => !!V.own[k]?.[id] || [...EMO, ...GEAR, ...TENT].find((q) => q.id === id)?.v === 0;
/** 값이 내린 물건을 전에 비싸게 샀으면 그만큼 돌려줌(물건마다 한 번). → 돌려준 코인 */
export function refund(k = kid()) { let n = 0; const C = V.coins[k] || {}; for (const u of Object.keys(C)) { if (!u.startsWith('buy.')) continue; const id = u.slice(4), q = [...WEAR, ...EMO, ...GEAR, ...TENT].find((x) => x.id === id), d = -C[u][0] - (q?.v ?? 1e9); if (d > 0 && !C['back.' + id]) { add('coin', { k, u: 'back.' + id, v: d }); n += d; } } return n; }
/** 상점(shop = true) 또는 옷장. 상점은 '옷'과 '텐트 물건' 두 칸. 왼쪽에서 내 고양이가 입어 보거나, 고른 물건이 크게 보임. 닫으면 끝남 */
export function closet(shop) {
  ready();
  return new Promise((done) => {
    const P = $('shop'), k = kid(), WT = [...Object.entries(SLOT), ...(shop ? [['emo', '감정 표현']] : [])], GT = [['tent', '텐트'], ...Object.entries(KINDS)]; let part = 'wear', tab = 'hat', sel = null, view = null; const me = () => G.team[my()], T = () => (part === 'wear' ? WT : GT), change = (f) => { const c = me(); if (c?.g.visible) whirl(c, f); else f(); };
    /** 고른 물건을 고양이 자리에 크게 보여 주고 천천히 돌림 */
    const spin = (dt) => { if (!view) return; if (!inside) view.rotation.y += dt * .7; else { swing += dt; view.rotation.y = -.10 + .42 * Math.sin(swing * .8); } }; let swing = 0; G.every.push(spin); let seeing = null, inside = false; const see = (q, room = false) => { const c = me(); seeing = q; inside = room; if (view) { G.scene.remove(view); view = null; } if (!c) return; c.hide(!!q); if (!q) return; gearReady(q).then(() => { if (seeing !== q || inside !== room || view) return; const o = gearMesh(q, room), b = new THREE.Box3().setFromObject(o), z = b.getSize(new THREE.Vector3()), s = room ? .46 / z.x : Math.min(.52 / Math.max(z.x, z.z), .58 / z.y), g = new THREE.Group(); o.scale.setScalar(s); o.position.y = -b.min.y * s; if (room) { o.rotation.x = .55; o.position.y += .16; swing = 0; } g.add(o); g.position.copy(c.g.position); g.position.y += .02; g.rotation.y = room ? -.35 : -.5; G.scene.add(view = g); puff(c.x, c.y, .2, 8, .7); }).catch(() => {}); };
    const close = () => { const c = me(); see(null); G.every.splice(G.every.indexOf(spin), 1); c?.whirling?.(); if (c) c.trying = null; dressTeam(); P.hidden = true; P.replaceChildren(); document.body.classList.remove('shop_'); done(); };
    const list = () => (part === 'gear' ? (tab === 'tent' ? TENT : GEAR.filter((q) => q.kind === tab)) : tab === 'emo' ? EMO.filter((q) => q.v) : WEAR.filter((q) => q.slot === tab)).filter((q) => (shop && !q.gift) || has(q.id)).sort((a, b) => a.v - b.v);
    const paint = () => {
      const h = el('header'), t = el('nav'), g = el('div', 'goods'), f = el('footer'), on = worn(k), money = coinsOf(k), using = tentOf(k).id; h.append(el('h2', '', shop ? '냥냥 상점' : '내 옷장'), coin(money), btn('닫기', () => { sfx('tap'); close(); }, 'x_')); const undress = () => { const c = me(); if (c) c.trying = null; see(null); dressTeam(); };
      if (shop) { const w = el('div', 'part_'); for (const [id, n] of [['wear', '옷'], ['gear', '텐트 물건']]) w.append(btn(n, () => { if (part === id) return; sfx('turn'); part = id; tab = T()[0][0]; sel = null; undress(); paint(); }, id === part ? 'on' : '')); h.querySelector('h2').after(w); } for (const [id, n] of T()) t.append(btn(n, () => { sfx('tap'); tab = id; sel = null; undress(); paint(); }, id === tab ? 'on' : ''));
      const L = list(); for (const q of L) { const b = el('button', 'gd' + (sel === q.id ? ' on' : '') + (has(q.id) ? ' have' : '')); if (tab === 'emo') b.insertAdjacentHTML('beforeend', q.icon); else b.append(img(q.id)); b.append(el('span', '', q.n)); if (q.slot === 'tent' ? using === q.id : on[q.slot] === q.id) b.append(el('em', '', q.slot === 'tent' ? '쓰는 중' : '입는 중')); else if (has(q.id)) b.append(el('em', '', '있어요')); else b.append(coin(q.v)); b.dataset.id = q.id; b.onclick = () => { wake(); sfx('bell-pick', { v: .6 }); sel = q.id; const c = me(); if (part === 'gear') see(q); else if (tab === 'emo') show(my(), q.id); else if (c && c.on?.[q.slot] !== q.id) change(() => { c.trying = { [q.slot]: q.id }; dressTeam(); }); const y = g.scrollTop; paint(); P.querySelector('.goods').scrollTop = y; }; g.append(b); } if (!L.length) g.append(el('p', 'none', '아직 없어요. 상점에서 살 수 있어요.'));
      const q = L.find((x) => x.id === sel); if (!q) f.append(el('p', '', L.length ? (part === 'gear' ? '마음에 드는 것을 눌러 봐요.' : shop ? '마음에 드는 것을 눌러 봐요. 바로 입어 볼 수 있어요.' : '입고 싶은 것을 눌러요.') : '')); else if (!has(q.id)) f.append(money >= q.v ? btn(`${q.n} 사기`, () => { if (has(q.id) || coinsOf(k) < q.v) return; add('own', { k, w: q.id }); add('coin', { k, u: 'buy.' + q.id, v: -q.v }); if (q.slot) add('wear', { k, s: q.slot, w: q.id }); sfx('get'); sfx('fanfare', { v: .6 }); me()?.feel('wow', 2.4, true); paint(); }, 'go') : el('p', 'need', `코인이 ${q.v - money}개 더 있어야 해요.`)); else if (q.slot === 'tent') f.append(using === q.id ? el('p', '', `지금 쓰는 텐트예요. 안에 ${q.w * q.d}칸이 있어요.`) : btn('이 텐트로 바꾸기', () => { sfx('get'); add('wear', { k, s: 'tent', w: q.id }); paint(); }, 'go')); else if (part === 'gear') f.append(el('p', '', '내 텐트에서 ‘꾸미기’를 누르면 놓을 수 있어요.')); else if (tab === 'emo') f.append(el('p', '', '놀 때 얼굴 단추를 누르면 쓸 수 있어요.')); else f.append(on[q.slot] === q.id ? btn('벗기', () => { sel = null; change(() => { const c = me(); if (c) c.trying = null; add('wear', { k, s: q.slot, w: null }); dressTeam(); }); setTimeout(paint, 520); }) : btn('입기', () => { sfx('get'); add('wear', { k, s: q.slot, w: q.id }); me()?.feel('joy', 2, true); paint(); }, 'go'));
      if (q?.slot === 'tent') { if (!has(q.id)) f.prepend(el('p', 'size', `안에 가로 ${q.w}칸, 세로 ${q.d}칸`)); f.append(btn(inside ? '겉 보기' : '안 보기', () => { sfx('turn'); see(q, !inside); paint(); }, 'in_')); } P.replaceChildren(h, t, g, f);
    }; document.body.classList.add('shop_'); P.hidden = false; paint();
  });
}
/** 도감. o.jump(챕터, 장면) 이 있으면 도장을 눌러 그 문제를 다시 풀 수 있음 */
export function album(o = {}, tab = 'fish') {
  return new Promise((done) => {
    const m = $('album'), box = m.firstElementChild, k = kid(), own = V.own[k] || {}, close = () => { m.hidden = true; done(); }; m.onclick = (e) => { if (e.target === m) close(); };
    const cell = (q) => { const h = own[q.id], d = el('div', 'it' + (h ? ' r' + q.r : ' no')); d.append(img(q.id), el('b', '', h ? q.n : '?')); if (h && q.t) d.append(el('small', '', q.t)); return d; };
    const best = V.fish[k]?.best || {}, fishCell = (q) => { const d = cell(q), b = best[q.id]; d.querySelector('small')?.remove(); if (b) { d.append(el('i', 'cm', b.cm + 'cm')); d.title = q.t; } else if (own[q.id]) d.append(el('small', '', q.t)); return d; };
    const PAGE = { fish: ['물고기', () => { const g = el('div', 'kinds'), n = (L) => L.filter((q) => own[q.id]).length; for (const [t, L] of [['평범한 물고기', FISH.filter((q) => q.r === 1)], ['희귀한 물고기', FISH.filter((q) => q.r > 1)]]) { const i = el('div', 'its'); i.append(...L.map(fishCell)); g.append(el('h3', '', `${t} ${n(L)}/${L.length}`), i); } const top = Object.values(best).sort((a, b) => b.cm - a.cm)[0]; return [top ? `내가 잡은 가장 큰 물고기는 ${FISH.find((q) => q.id === top.id)?.n} ${top.cm}cm!` : '물고기마다 내가 잡은 가장 큰 크기가 적혀요.', g]; }], flower: ['꽃', () => { const g = el('div', 'its'); g.append(...FLOWER.map(cell)); return [`${FLOWER.filter((q) => own[q.id]).length}송이를 피웠어요. 모두 ${FLOWER.length}송이예요.`, g]; }],
      gem: ['보물', () => { const g = el('div', 'its'), n = TREASURE.filter((q) => own[q.id]).length; g.append(...TREASURE.map(cell)); return [n ? `보물 ${n}가지를 찾았어요. 모두 ${TREASURE.length}가지예요.` : '보물섬에서 쪽지를 읽고 땅을 파면 보물이 나와요. 이야기 아홉 개를 끝내면 섬이 솟아올라요!', g]; }],
      sky: ['별자리', () => { const g = el('div', 'its night'), n = STARS.filter((q) => own[q.id]).length; g.append(...STARS.map(cell)); return [n ? `별자리 ${n}가지를 이었어요. 모두 ${STARS.length}가지예요.` : '별섬에서 망원경으로 밤하늘을 보고 별을 이으면 별자리가 나타나요. 이야기 열두 개를 끝내면 섬이 솟아올라요!', g]; }],
      word: ['내가 쓴 낱말', () => { const W = Object.entries(V.words[k] || {}).sort((a, b) => b[1].t - a[1].t), g = el('div', 'its words'); for (const [w, q] of W.slice(0, 120)) { const d = el('div', 'it'); if (q.ink) { const c = inkCanvas(inkIn(q.ink), 90); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `내가 쓴 ${w}`); d.append(c); } d.append(el('b', '', w)); g.append(d); } return [W.length ? `낱말 ${W.length}개를 바르게 썼어요!` : '아직 없어요. 이야기나 맷돌에서 낱말을 쓰면 내 글씨가 여기에 모여요.', g]; }],
      stamp: ['도장', () => { const S = stamps(k), g = el('div', 'stamps'); for (const b of BOOK.slice(1)) { const r = el('div', 'row'), i = el('div', 'ps'); r.append(el('b', '', `${b.n}. ${b.title}`), i); for (const p of b.P) { const v = S[`${b.n}|${p[0]}`] || 0, x = el('button'); x.innerHTML = paw(v); x.setAttribute('aria-label', `${p[1]}: ${PAWN[v]}`); x.onclick = () => { sfx('tap'); const f = el('div', 'ask'); f.append(el('h3', '', `${b.n}챕터 ${p[1]}`), el('p', '', v === 3 ? '한 번에 다 맞힌 금 도장이에요!' : v ? `${PAWN[v]} 다시 풀어서 한 번에 다 맞히면 금 도장으로 바뀌어요.` : '아직 풀지 않은 문제예요.')); const K = el('div', 'keys'); if (o.jump) K.append(btn('이 문제 다시 풀기', () => { sfx('go'); o.jump(b.n, p[0]); }, 'go')); K.append(btn('닫기', () => f.remove())); f.append(K); box.querySelector('.ask')?.remove(); box.append(f); }; i.append(x); } g.append(r); } const n = Object.values(S).filter((v) => v === 3).length; return [`금 도장 ${n}개! 틀리지 않고 한 번에 맞히면 금 도장과 코인 2개를 받아요.`, g]; }] };
    const paint = () => { const [, f] = PAGE[tab], [t, g] = f(), nav = el('nav'); for (const id in PAGE) nav.append(btn(PAGE[id][0], () => { sfx('turn', { v: .6 }); tab = id; paint(); }, id === tab ? 'on' : '')); const h = el('header'); h.append(el('h2', '', `${nick()}의 도감`), coin(coinsOf(k)), btn('닫기', () => { sfx('tap'); close(); }, 'x_')); const gs = strip(tab); box.replaceChildren(h, nav, el('p', 'sub', t), ...(gs ? [gs] : []), g); box.scrollTop = 0; }; m.hidden = false; paint();
  });
}
void owns;
