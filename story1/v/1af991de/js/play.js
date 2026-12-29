// 놀이터(챕터 16): 연못에서 낚시(수학), 꽃밭(국어), 맷돌(아무 낱말), 섬지기의 오늘의 부탁(약한 배움), 상점과 내 집(옷장·도감). 끝이 없고, 혼자서도 셋이서도 함
import { D16 } from './lines16.js';
import { tale, line, prop, solid, signpost, sheet, talk, glad, A, G, X, mesh, sfx, music, shot, wait, tween, E, stars, puff, cats, live, kids, has, fact, put, my, TV, roam, each, until, dist, at, height, lerp, goal, tip, put1, walk, THREE, group, slab, drop, boom, S, key } from './tale.js';
import { treats, drop1, IDEA } from './story.js';
import { LAND } from './lands.js';
import { item, solve, weak, MATHS, KORS } from './bank.js';
import { eased } from './ease.js';
import { study } from './report.js';
import { V, add, setting, watch } from './vault.js';
import { kid } from './who.js';
import { ask, el, talkState } from './talk.js';
import { writeWord } from './write.js';
import { inkOut } from './store.js';
import { THING } from './mill.js';
import { FISH, FLOWER, fishMesh, flowerMesh, byId } from './goods.js';
import { closet, album, coin } from './room.js';
import { dressTeam } from './dress.js';
const POND = [-4.45, 1.25], SHOP = [4.2, 2.45], HOUSE = [-.75, 2.5], BED = [6.7, .55], GD = [.35, .35], MILL = [2.1, .1], $ = (i) => document.getElementById(i); let P;
const day = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
let turn = Math.floor(Math.random() * 3), count = 0;
/** 다음에 낼 배움: 두 번에 한 번은 약한 것, 나머지는 골고루 */
function skill(L) { const R = study(kid()).S.filter((s) => s.lv < 2 && s.L.length && L.includes(s.sk)).map((s) => s.sk), base = L.filter((k) => !['space', 'story'].includes(k)); turn++; return R.length && turn % 2 ? R[Math.floor(turn / 2) % R.length] : base[Math.floor(Math.random() * base.length)]; }
/** 요즘 풀었던 문제가 곧바로 또 나오지 않게, 여러 번 뽑아 보고 안 나왔던 것(다 나왔으면 가장 오래된 것)을 냄 */
const mark_ = (o) => [o.title, o.text, o.eq, o.w, o.line, o.items, o.h, o.m, o.it?.text].map((v) => (v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v))).join('|');
function newItem(sk) { const K = 'nb-seen-' + kid(); let L = []; try { L = JSON.parse(localStorage.getItem(K)) || []; } catch { /* 처음 */ } let best = null, at = 1e9; for (let i = 0; i < 24 && at >= 0; i++) { const it = item(sk, Math.floor(Math.random() * 1e6) + 1), n = L.lastIndexOf(mark_(it)); if (n < at) { at = n; best = it; } } L.push(mark_(best)); try { localStorage.setItem(K, JSON.stringify(L.slice(-80))); } catch { /* 저장을 못 쓰는 곳 */ } return best; }
/** 문제 하나. 다 풀면 참 */
async function quiz(sk, q) { const it = newItem(sk), h = new AbortController(), id = 'pl' + my() + '.' + ++count; if (window.__play) __play.it = it; const v = await eased(id, h.signal, (easy, halt) => solve(it, easy, halt, q)); G.me?.feel('joy', 1.6, true); return v != null; }
const pickR = (L, r) => { const w = [[0], [.88, .12, 0], [.42, .52, .06], [0, .60, .40]][r]; let k = Math.random(), t = 0; for (const [i, p] of w.entries()) { k -= p; if (k < 0) { t = i + 1; break; } } const own = V.own[kid()] || {}, C = L.filter((q) => q.r === (t || 1)), N = C.filter((q) => !own[q.id]); return N.length && Math.random() < .72 ? N[Math.floor(Math.random() * N.length)] : C[Math.floor(Math.random() * C.length)]; };
/** 받은 것을 크게 보여 줌 */
const prize = (q, fresh, verb) => new Promise((ok) => { const m = $('prize'), c = el('div', 'card'), i = new Image(), b = el('button', 'go', '좋아요!'); i.src = `img/g-${q.id}.webp`; i.alt = ''; c.append(el('p', 'new', fresh ? '처음 만났어요!' : `${'★'.repeat(q.r)}`), i, el('h2', '', q.n), el('p', '', q.t || verb)); if (fresh) c.append(coin('+2')); c.append(b); c.classList.add('r' + q.r); m.replaceChildren(c); m.hidden = false; sfx(q.r > 2 ? 'crown' : 'get'); sfx('fanfare', { v: q.r > 1 ? .8 : .5 }); const end = () => { m.hidden = true; ok(); }; b.onclick = end; if (talkState.quick) setTimeout(end, 300); });
function gain(q) { const k = kid(), fresh = !V.own[k]?.[q.id]; if (fresh) { add('own', { k, w: q.id }); add('coin', { k, u: 'new.' + q.id, v: 2 }); } put('got.' + my(), { id: q.id, n: ++count }); return fresh; }
// ───────── 낚시 ─────────
async function fish() {
  const n = await ask([['작은 그림자 (문제 1개)', 1], ['큰 그림자 (문제 2개)', 2], ['반짝이는 그림자 (문제 3개)', 3], ['그만하기', 0]]); if (!n) return; const m = G.me, a = Math.atan2(POND[0] - m.x, -(POND[1] - m.y)), L = Math.max(.6, dist(m, ...POND) - .35), to = [m.x + Math.sin(a) * Math.min(L, 1.25), m.y - Math.cos(a) * Math.min(L, 1.25)]; m.want = a; put('rod.' + my(), { x: to[0], y: to[1], n }); sfx('swish'); shot({ x: (m.x + to[0]) / 2, y: (m.y + to[1]) / 2, h: .4, w: 3.6, pit: 27 }); await wait(1.5); sfx('splash', { v: .5 }); goal('입질이 왔어요! 문제를 풀어서 끌어 올려요'); await wait(1.0); goal(null);
  for (let i = 0; i < n; i++) if (!await quiz(skill(MATHS), '낚시 문제')) { put('rod.' + my(), 0); return; } const f = pickR(FISH, n), fresh = gain(f); put('rod.' + my(), 0); await wait(1.2); await prize(f, fresh, '연못에 다시 놓아주었어요.');
}
/** 모든 기기에서: 저마다의 낚싯대와 찌 */
function rods() { const R = [null, null, null]; each(() => { for (const s of kids()) { const v = fact('rod.' + s), m = G.team[s]; if (!v || !m) { if (R[s]) { G.scene.remove(R[s].g); R[s] = null; } continue; } if (!R[s]) { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .015, 1, 8), new THREE.MeshLambertMaterial({ color: '#8a5a34' })), ln = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 1, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })), bob = mesh('BuoyRed'); bob.scale.setScalar(.30); g.add(pole, ln, bob); G.scene.add(g); R[s] = { g, pole, ln, bob, t: 0 }; } const r = R[s], T = G.t * 3; r.t = Math.min(1, r.t + G.dt / .7 || r.t + .03); const h0 = at(m.x, m.y, height(m.x, m.y) + .26), b = at(v.x, v.y, -.10 + Math.sin(T) * .015), tip_ = h0.clone().lerp(b, .55); tip_.y = h0.y + .52; const bp = h0.clone().lerp(b, E.out(r.t)); bp.y += Math.sin(r.t * Math.PI) * .5; stretch(r.pole, h0, tip_); stretch(r.ln, tip_, bp); r.bob.position.copy(bp); if (r.t >= 1 && Math.random() < .02) G.W.water.userData.ring?.(v.x, v.y, .5); } }); }
const UP = new THREE.Vector3(0, 1, 0), stretch = (o, a, b) => { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(UP, d.normalize()); };
/** 모든 기기에서: 누가 무엇을 얻으면 머리 위로 톡 */
function gots() { const seen = [0, 1, 2].map((s) => fact('got.' + s)?.n); each(() => { for (const s of kids()) { const v = fact('got.' + s), m = G.team[s]; if (!v || v.n === seen[s]) continue; seen[s] = v.n; const q = byId(v.id); if (!m || !q || G.rush) continue; const o = q.k ? flowerMesh(q) : fishMesh(G.W, q); G.scene.add(o); stars(m.x, m.y, 1, 14, q.r > 2 ? '#ffd65a' : '#fff3c0'); if (q.m) sfx('splash', { v: .4 }); tween(2.6, (u) => { const k = Math.min(1, u * 4); o.position.copy(at(m.x, m.y, (m.h || 0) + .55 + .45 * E.back(k))); o.rotation.y = u * 6; o.scale.setScalar((q.k ? 1.4 : 1.25) * Math.min(1, k * 1.4) * (u > .88 ? (1 - u) / .12 : 1) + .001); }).then(() => drop(o)); m.feel('wow', 2, true); } }); }
// ───────── 꽃밭 ─────────
async function plant() {
  const m = G.me; m.want = Math.atan2(BED[0] - m.x, -(BED[1] - m.y)); shot({ x: BED[0] - .3, y: BED[1] - .5, h: .3, w: 4.4, pit: 28 }); goal('문제를 풀어서 씨앗을 심어요'); await wait(.8); goal(null); if (!await quiz(skill(KORS), '꽃밭 문제')) return; sfx('hole'); puff(BED[0], BED[1] - .3, .05, 6, .8, '#d9ab78'); goal('하나 더! 물을 주면 꽃이 피어요'); await wait(1.2); goal(null); if (!await quiz(skill(KORS), '꽃밭 문제')) return; sfx('splash', { v: .4 }); const f = pickR(FLOWER, 1 + Math.floor(Math.random() * 1.6)), fresh = gain(f); garden(); await wait(1.2); await prize(f, fresh, '꽃밭에 또 피었어요.');
}
/** 여기 있는 아이들이 피운 꽃을 꽃밭에 심어 둠(한 아이가 한 줄) */
const beds = new Map(); function garden() { kids().forEach((s) => { const k = X.get('slot' + s)?.kid, own = V.own[k] || {}; FLOWER.forEach((f, i) => { const id = s + f.id; if (!own[f.id] || beds.has(id)) return; const x = BED[0] - 1.32 + i * .24, y = BED[1] + .42 - s * .42 + (i % 2) * .08, o = flowerMesh(f); prop(o, x, y, { s: 1.15 }); beds.set(id, o); if (!G.rush) { o.scale.setScalar(.01); tween(.7, (u) => o.scale.setScalar(Math.max(.01, 1.15 * E.back(u)))); } }); }); }
// ───────── 맷돌, 부탁, 상점, 집 ─────────
async function mill() {
  const m = G.me, k = kid(); m.want = Math.PI; for (let i = 0; i < 40; i++) { const mine = V.words[k] || {}, pic = IDEA.filter((w) => !mine[w]).sort(() => Math.random() - .5).slice(0, 3), r = await writeWord({ n: 3, pic, title: pic.length ? '이런 것도 나와요! 무엇이든 써 봐요' : '무엇이든 써 봐요', stop: '그만하기' }); if (r.stop) return; if (THING[r.word]) { const fresh = !mine[r.word]; add('word', { k, w: r.word, ink: inkOut(r.S) }); if (fresh && Object.keys(V.coins[k] || {}).filter((u) => u.startsWith(`mill.${day()}.`)).length < 5) add('coin', { k, u: `mill.${day()}.${r.word}`, v: 1 }); } await drop1(r); await wait(.6); }
}
async function errand() {
  const k = kid(), id = 'day.' + day(); if (V.own[k]?.[id]) { await tip('eb3', 400); return; } A.gd.want = null; await tip('eb1', 600); if (!talkState.quick && !await ask([['좋아요!', 1], ['다음에 할게요', 0]])) return; const L = weak(study(k), 3, +day() % 9973); for (const sk of L) if (!await quiz(sk, '오늘의 부탁')) return; add('own', { k, w: id }); add('coin', { k, u: id, v: 5 }); sfx('crown'); boom(GD[0], GD[1] - .2, 1); G.me?.feel('wow', 3, true); await tip('eb2', 700);
}
const near_ = async (f) => { const m = G.me; m.want = 0; const port = innerHeight > innerWidth; shot({ x: m.x, y: m.y, h: port ? .30 : .27, w: port ? 1.62 : 1.50, pit: 10 }); A.ch.hide(true); await wait(.4); try { await f(); } finally { A.ch.hide(false); } };
async function shop() { if (!setting('shop')) { await tip('ec2', 500); return; } await tip('ec1', 200); await near_(() => closet(true)); }
async function home() { const v = await ask([['옷장 열기', 1], ['도감 보기', 2], ['그만하기', 0]]); if (v === 1) await near_(() => closet(false)); else if (v === 2) await album(G.again ? { jump: G.again } : {}); }
const SPOTS = [['낚시하기', () => [G.me ? near1(G.me) : POND, 1.05][0], 1.0, fish], ['꽃 가꾸기', () => clampBox(G.me, BED, 1.5, .85), .75, plant], ['맷돌 돌리기', () => MILL, 1.55, mill], ['오늘의 부탁', () => GD, .85, errand], ['상점 가기', () => [SHOP[0], SHOP[1] - 1.05], .85, shop], ['내 집 가기', () => [HOUSE[0], HOUSE[1] - 1.0], .85, home]];
/** 연못가에서 가장 가까운 물가 */
const near1 = (m) => { const a = [-5.3, 2.2], b = [-3.9, .5], t = Math.max(0, Math.min(1, ((m.x - a[0]) * (b[0] - a[0]) + (m.y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, d = Math.hypot(m.x - x, m.y - y) || 1, r = Math.min(d, 1.35); return [x + (m.x - x) / d * r, y + (m.y - y) / d * r]; }, clampBox = (m, [x, y], a, b) => (m ? [Math.max(x - a, Math.min(x + a, m.x)), Math.max(y - b, Math.min(y + b, m.y))] : [x, y]);
const name = (t, w, c) => sheet(w, .3, (g, W, H) => { g.fillStyle = c; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 40); g.fill(); g.fillStyle = '#fff6e0'; g.font = '92px Jua, sans-serif'; g.fillText(t, W / 2, H / 2 + 6); }, { two: false });

export default tale({
  n: 16, place: LAND.play, who: '섬주', all: '주책', text: D16, end: { title: '놀이터', words: [] }, pics: ['w-gull'],
  set(p) {
    for (const [n, x, y, s, t, c] of [['HouseB', ...SHOP, 1.45, '냥냥 상점', '#c2703d'], ['HouseA', ...HOUSE, 1.3, '내 집', '#4f9a6a']]) { const h = prop(n, x, y, { s }), q = name(t, .82, c); q.position.set(0, .70, .60); h.add(q); if (n === 'HouseB') { p.open = name('열렸어요', .34, '#e0605a'); p.open.position.set(.40, .56, .56); p.open.rotation.set(0, .5, .08); h.add(p.open); } solid(x, y, .80 * s / 1.2); } signpost('낚시터', -2.75, 1.5, { s: 1.5, r: .2 }); signpost('꽃밭', 4.95, -.45, { s: 1.5, r: -.1 }); 
    const f = mesh('Fence'); prop(f, BED[0], BED[1] + 1.15, { s: .9 }); return {};
  },
  state(i, p) { P = p; },
  scenes: [['play', '놀이터', [0, -1.6], async () => {
    music('fun'); const st = { gd: [...GD, .1], shop: [SHOP[0] + 1.05, SHOP[1] - .95, -.2] }; put1(A.gd, ...st.gd); put1(A.shop, ...st.shop); kids().forEach((s, i) => { if (!G.join) put1(G.team[s], -.9 + i * .7, -1.7, 0); }); put1(A.ch, 1.3, -1.8, 0); dressTeam(); garden(); const offV = watch((t) => { if (t === 'own' || t === 'file') garden(); }), stopT = treats([MILL[0] - 1.5, MILL[1] - 1.9]); rods(); gots(); A.ch.tag = { who: G.mid, gap: .9 }; roam(true); each(() => { P.open.visible = !!setting('shop'); }); let busy = false; const b = $('act');
    if (my() >= 0) {
      let cur = null; const go = async () => { if (busy || !cur) return; busy = true; const f = cur; cur = null; b.hidden = true; G.on = false; if (G.me) G.me.path = null; goal(null); sfx('tap'); try { await f(); } finally { busy = false; G.on = !!G.roam; goal(null); if (G.me) G.me.want = null; shot('follow'); } }; b.onclick = go; const kd = (e) => { if (e.code === 'Space' && !e.repeat && !b.hidden) { e.preventDefault(); go(); } }; addEventListener('keydown', kd);
      each(() => { if (busy || !G.on || !G.me) { if (!busy && !b.hidden) b.hidden = true; return; } let best = null, d = 1; for (const [t, p, r, f] of SPOTS) { const q = p(), k = dist(G.me, q[0], q[1]) / r; if (k < d) { d = k; best = [t, f]; } } cur = best?.[1] || null; if (b.hidden !== !best) b.hidden = !best; if (best && b.textContent !== best[0]) b.textContent = best[0]; });
      window.__play = { go: (n) => { cur = SPOTS[n][3]; return go(); }, get busy() { return busy; } }; if (!tab_()) { await wait(.8); await tip('ea1', 500); await tip('ea2', 900); }
    }
    await until('quit', () => has('stop')); offV(); stopT(); roam(false);
  }]],
});
const tab_ = () => { try { if (localStorage.getItem('nb-play-hi') || talkState.quick) return true; localStorage.setItem('nb-play-hi', '1'); } catch { return true; } return false; };
void line; void talk; void glad; void cats; void live; void TV; void lerp; void walk; void group; void slab; void S; void key;
