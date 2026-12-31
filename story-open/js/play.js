// 노을 캠핑장(챕터 16): 이야기 사이에 모이는 곳. 모닥불(불 쬐기), 텐트 셋(꾸미기, 놀러 가기: tent.js), 못에서 낚시(수학), 꽃밭(국어), 맷돌(아무 낱말), 섬지기의 오늘의 부탁(약한 배움), 상점, 이야기 떠나기. 끝이 없고, 혼자서도 셋이서도 함
import { D16 } from './lines16.js';
import { tale, line, prop, solid, sheet, talk, glad, A, G, X, mesh, sfx, music, shot, wait, tween, E, stars, puff, cats, live, kids, has, fact, put, my, TV, roam, each, until, dist, at, height, lerp, goal, tip, put1, walk, THREE, group, slab, drop, boom, S, key } from './tale.js';
import { treats, drop1, IDEA } from './story.js';
import { LAND } from './lands.js';
import { LAND as LAND_ } from './world.js';
import { item, weak, nextKind, open_, MATHS, KORS } from './bank.js';
import { solve } from './solve.js';
import { eased } from './ease.js';
import { study } from './report.js';
import { V, add, setting, watch } from './vault.js';
import { kid } from './who.js';
import { ask, el, talkState } from './talk.js';
import { writeWord } from './write.js';
import { inkOut } from './store.js';
import { THING } from './mill.js';
import { FLOWER, flowerMesh } from './goods.js';
import { POND, RIM, REC, fish as angle, rods, gots, record, look as seeRec, kingPanel } from './angler.js';
import { closet, album, coin, refund } from './room.js';
import { live as isles } from './isles.js';
import { bowl, bowlNews, spot as laneAt } from './bowl.js';
import { roast, roastNews } from './roast.js';
import { isOpen } from './isles.js';
import { dig, digNews, spot as mapAt } from './dig.js';
import { link, linkNews, spot as skyAt } from './link.js';
import { nextGift, giveGift, giftNews } from './gift.js';
import { dressTeam, ready } from './dress.js';
import { fineMesh, fineField, pitch, SPOT, doorOf, enter, leave, knock, inn, look_, setBar, restSpot, rest, pose, poses, getUp } from './tent.js';
import { nameOf, toy, toys } from './fun.js';
import { cast, tab } from './net.js';
import { quitable } from './quit.js';
import { tvOn } from './co.js';
import { TENT, tentOf } from './gear.js';
import { rod } from './goods.js';
import { jo } from './ko.js';
const SHOP = [5.35, 1.75], BED = [6.35, -1.0], FIRE = [-.1, -.1], GD = [1.62, .98], MILL = [-3.1, -2.1], MOOR = [4.02, -2.08], BOARD = [5.55, -2.15], $ = (i) => document.getElementById(i); let P;
const day = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
let turn = Math.floor(Math.random() * 3), count = 0;
/** 다음에 낼 배움: 세 번에 한 번은 약한 것, 나머지는 골고루 */
function skill(L0) { const L = open_(L0), R = study(kid()).S.filter((s) => s.lv < 2 && s.L.length && L.includes(s.sk)).map((s) => s.sk), _ = turn++; return R.length && turn % 3 === 1 ? R[Math.floor(turn / 3) % R.length] : nextKind(L); }
/** 요즘 풀었던 문제가 곧바로 또 나오지 않게, 여러 번 뽑아 보고 안 나왔던 것(다 나왔으면 가장 오래된 것)을 냄 */
const mark_ = (o) => { const t = [o.title, o.text, o.eq, o.w, o.line, o.items, o.h, o.m, o.it?.text, o.target].map((v) => (v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v))).join('|'); let h = 7; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
function newItem(sk) { const K = 'np-seen-' + kid(); let L = []; try { L = JSON.parse(localStorage.getItem(K)) || []; } catch { /* 처음 */ } let best = null, at = 1e9; for (let i = 0; i < 60 && at >= 0; i++) { const it = item(sk, Math.floor(Math.random() * 1e6) + 1), n = L.lastIndexOf(mark_(it)); if (n < at) { at = n; best = it; } } L.push(mark_(best)); try { localStorage.setItem(K, JSON.stringify(L.slice(-900))); } catch { /* 저장을 못 쓰는 곳 */ } return best; }
/** 풀다가 그만두려 할 때 알려 줄 말 */
const BYE = { '얕은 곳 문제': '물고기는 물속으로 돌아가요.', '깊은 곳 문제': '물고기는 물속으로 돌아가요.', '꽃밭 문제': '꽃은 다음에 이어서 가꿀 수 있어요.', '오늘의 부탁': '푼 문제는 남아 있어요. 다음에 이어서 해요.', '볼링 점수': '이번 점수는 적히지 않아요.' };
/** 문제 하나. 다 풀면 참(도중에 쉬운 문제로 바꾸었으면 'easy'), 나가기를 눌러 그만두면 거짓. force = 아이의 단계 대신 쓸 단계 */
async function quiz(sk, q, force = null, given = null) { const it = given || newItem(sk), h = new AbortController(), id = 'pl' + my() + '.' + ++count, off = quitable(() => h.abort(), BYE[q]); if (window.__play) __play.it = it; let v = null; try { v = await eased(id, h.signal, (easy, halt) => solve(it, easy, halt, q), sk, force); } finally { off(); } if (v == null) return false; G.me?.feel('joy', 1.6, true); return has(`ez.${id}.${my()}`) ? 'easy' : true; }
const pickR = (L, r) => { const w = [[0], [.88, .12, 0], [.42, .52, .06], [0, .60, .40]][r]; let k = Math.random(), t = 0; for (const [i, p] of w.entries()) { k -= p; if (k < 0) { t = i + 1; break; } } const own = V.own[kid()] || {}, C = L.filter((q) => q.r === (t || 1)), N = C.filter((q) => !own[q.id]); return N.length && Math.random() < .72 ? N[Math.floor(Math.random() * N.length)] : C[Math.floor(Math.random() * C.length)]; };
/** 받은 것을 크게 보여 줌 */
const prize = (q, fresh, verb) => new Promise((ok) => { const m = $('prize'), c = el('div', 'card'), i = new Image(), b = el('button', 'go', '좋아요!'); i.src = `img/g-${q.id}.webp`; i.alt = ''; c.append(el('p', 'new', fresh ? '처음 만났어요!' : `${'★'.repeat(q.r)}`), i, el('h2', '', q.n), el('p', '', q.t || verb)); if (fresh) c.append(coin('+2')); c.append(b); c.classList.add('r' + q.r); m.replaceChildren(c); m.hidden = false; sfx(q.r > 2 ? 'crown' : 'get'); sfx('fanfare', { v: q.r > 1 ? .8 : .5 }); const end = () => { m.hidden = true; ok(); }; b.onclick = end; if (talkState.quick) setTimeout(end, 300); });
function gain(q) { const k = kid(), fresh = !V.own[k]?.[q.id]; if (fresh) { add('own', { k, w: q.id }); add('coin', { k, u: 'new.' + q.id, v: 2 }); } put('got.' + my(), { id: q.id, n: ++count }); return fresh; }
const fish = () => angle(quiz, skill, MATHS), bloom = (q, m) => { const o = flowerMesh(G.W, q); G.scene.add(o); stars(m.x, m.y, 1, 14, q.r > 2 ? '#ffd65a' : '#fff3c0'); tween(2.6, (u) => { const k = Math.min(1, u * 4); o.position.copy(at(m.x, m.y, (m.h || 0) + .55 + .45 * E.back(k))); o.rotation.y = u * 6; o.scale.setScalar(1.4 * Math.min(1, k * 1.4) * (u > .88 ? (1 - u) / .12 : 1) + .001); }).then(() => drop(o)); m.feel('wow', 2, true); };
// ───────── 꽃밭 ─────────
/** 씨앗은 심었고 물 주기만 남았는지(도중에 나갔으면 다음에 물부터 줌) */ let seeded = false;
async function plant() {
  const m = G.me; m.want = Math.atan2(BED[0] - m.x, -(BED[1] - m.y)); shot({ x: BED[0] - .3, y: BED[1] - .5, h: .3, w: 4.4, pit: 28 }); if (seeded) goal('심어 둔 씨앗이 있어요! 물을 주면 꽃이 피어요'); else { goal('문제를 풀어서 씨앗을 심어요'); await wait(.8); goal(null); if (!await quiz(skill(KORS), '꽃밭 문제')) return; seeded = true; sfx('hole'); puff(BED[0], BED[1] - .3, .05, 6, .8, '#d9ab78'); goal('하나 더! 물을 주면 꽃이 피어요'); } await wait(1.2); goal(null); if (!await quiz(skill(KORS), '꽃밭 문제')) return; seeded = false; sfx('splash', { v: .4 }); const f = pickR(FLOWER, 1 + Math.floor(Math.random() * 1.6)), fresh = gain(f); garden(); await wait(1.2); await prize(f, fresh, '꽃밭에 또 피었어요.');
}
/** 여기 있는 아이들이 피운 꽃을 꽃밭에 심어 둠. 한 아이가 한 줄, 열두 송이까지(귀한 꽃과 새로 피운 꽃부터) */
const beds = new Map(); function garden() {
  kids().forEach((s) => {
    const k = X.get('slot' + s)?.kid, own = V.own[k] || {}, L = FLOWER.filter((f) => own[f.id]).sort((a, b) => b.r - a.r || own[b.id] - own[a.id]).slice(0, 12).sort((a, b) => FLOWER.indexOf(a) - FLOWER.indexOf(b)), y0 = BED[1] + .36 - s * .38;
    for (const [id, o] of beds) if (id.startsWith(s + 'b') && !L.some((f) => s + f.id === id)) { G.scene.remove(o); beds.delete(id); }
    L.forEach((f, i) => {
      const id = s + f.id, x = BED[0] + (i - (L.length - 1) / 2) * .19, y = y0 + (i % 2) * .07, old = beds.get(id); if (old) { const a = old.position.clone(), b = at(x, y, height(x, y)); if (a.distanceTo(b) > .01) { if (G.rush) old.position.copy(b); else tween(.5, (u) => old.position.lerpVectors(a, b, E.out(u))); } return; }
      const o = flowerMesh(G.W, f); prop(o, x, y, { s: .84 }); beds.set(id, o); if (!G.rush) { o.scale.setScalar(.01); tween(.7, (u) => o.scale.setScalar(Math.max(.01, .84 * E.back(u)))); }
    });
  });
}
// ───────── 맷돌, 부탁, 상점, 집 ─────────
async function mill() {
  const m = G.me, k = kid(); m.want = Math.PI; for (let i = 0; i < 40; i++) { const mine = V.words[k] || {}, pic = IDEA.filter((w) => !mine[w]).sort(() => Math.random() - .5).slice(0, 3), r = await writeWord({ n: 3, pic, title: pic.length ? '이런 것도 나와요! 무엇이든 써 봐요' : '무엇이든 써 봐요', stop: '그만하기' }); if (r.stop) return; if (THING[r.word]) { const fresh = !mine[r.word]; add('word', { k, w: r.word, ink: inkOut(r.S) }); if (fresh && Object.keys(V.coins[k] || {}).filter((u) => u.startsWith(`mill.${day()}.`)).length < 5) add('coin', { k, u: `mill.${day()}.${r.word}`, v: 1 }); } await drop1(r); await wait(.6); }
}
async function errand() {
  const k = kid(), id = 'day.' + day(); if (V.own[k]?.[id]) { await tip('eb3', 400); return; } A.gd.want = null; /* 도중에 나갔으면 풀던 것부터 이어서 */ let W = null; try { W = JSON.parse(tab.get('np-errand')); } catch { /* 처음 */ } if (W?.k !== k || W.id !== id) W = { k, id, L: weak(study(k), 3, +day() % 9973), n: 0 }; await tip('eb1', 600); if (!talkState.quick && !await ask([[W.n ? `이어서 할게요! (${W.L.length - W.n}문제)` : '좋아요!', 1], ['다음에 할게요', 0]])) return; for (; W.n < W.L.length; W.n++) { tab.set('np-errand', JSON.stringify(W)); if (!await quiz(W.L[W.n], '오늘의 부탁')) return; } tab.set('np-errand', ''); add('own', { k, w: id }); add('coin', { k, u: id, v: 5 }); sfx('crown'); boom(GD[0], GD[1] - .2, 1); G.me?.feel('wow', 3, true); await tip('eb2', 700);
}
/** 놓은 물건. 옷장·상점에서 가까이 볼 때 앞을 가리면 잠깐 감춤 */
const THINGS = [], thing = (...a) => { const o = prop(...a); THINGS.push(o); return o; };
const near_ = async (f) => { const m = G.me, veil = [...THINGS, ...beds.values()].filter((o) => { const d = m.y + o.position.z; return d > .30 && d < 5 && Math.abs(o.position.x - m.x) < 1.7; }); m.want = 0; const port = innerHeight > innerWidth; shot({ x: m.x, y: m.y, h: port ? .30 : .27, w: port ? 1.62 : 1.50, pit: 10 }); A.ch.hide(true); for (const o of veil) o.visible = false; await wait(.4); try { await f(); } finally { A.ch.hide(false); for (const o of veil) o.visible = true; } };
async function shop() { if (!setting('shop')) { await tip('ec2', 500); return; } await tip('ec1', 200); await near_(() => closet(true)); }
/** 이야기 하러 가기: TV 가 있으면 선생님이 고르고, 없으면 여기서 고름 */
async function sail() { if (tvOn()) { cast({ k: 'c', s: my(), w: 'story' }); await tip('xs1', 700); } else await G.atlas?.(); }
// ───────── 모닥불 ─────────
/** 앉는 자리: [각도, 거리, 앉는 높이, 물건] */
const SEAT = [[-2.66, 1.06, .19], [-1.57, .98, .19], [-.48, 1.06, .19]], LOG = [FIRE[0] - .84, FIRE[1] + .60, .88], RACK = [FIRE[0] + 1.02, FIRE[1] + .50], seatAt = ([a, r]) => [FIRE[0] + Math.cos(a) * r, FIRE[1] + Math.sin(a) * r * .92];
const onLog = (d) => [LOG[0] + Math.cos(LOG[2]) * d, LOG[1] + Math.sin(LOG[2]) * d], SITS = [...SEAT.map((q) => [...seatAt(q), q[2]]), [...onLog(-.22), .245], [...onLog(.22), .245]];
/** 모닥불 앞: 마시멜로가 열렸으면 무엇을 할지 고름 */
async function fireside() { const v = isOpen('mallow') ? await ask([['마시멜로 굽기', 2], ['불 쬐기', 1], ['그만하기', 0]]) : 1; if (v) await warm(v === 2 ? roast : null); }
async function warm(act) {
  const m = G.me, x0 = m.x, y0 = m.y, taken = (x, y) => G.team.some((c) => c && c !== m && c.g.visible && dist(c, x, y) < .24), near_s = () => SITS.filter(([x, y], i) => !(act && i === 1) && !taken(x, y)) /* 구울 때는 불 바로 앞자리에 앉지 않음(등에 가려서 마시멜로가 안 보임) */ .sort((a, b) => dist(m, a[0], a[1]) - dist(m, b[0], b[1]))[0];
  const hop = async () => { const q = near_s(); if (!q) return false; const [x, y, h] = q, a = m.x, b = m.y, l = m.lift || 0; sfx('jump', { v: .5 }); await tween(.34, (u) => { m.x = lerp(a, x, u); m.y = lerp(b, y, u); m.lift = Math.sin(u * Math.PI) * .16 + lerp(l, h - .10, u); }); m.face = Math.atan2(FIRE[0] - m.x, -(FIRE[1] - m.y)); m.want = null; return true; };
  if (!await hop()) return; pose({ c: 'Sitting_Idle_Loop' }); m.feel('joy', 4, true); shot({ x: FIRE[0], y: FIRE[1] + .05, h: .32, w: 3.3, min: 2.6, pit: 24 }, { speed: 2 });
  /* 둘이 한꺼번에 같은 자리에 앉았으면, 자리 번호가 큰 아이가 옆자리로 옮김 */ let t = 1, c = .8, moving = false; const off = each((dt) => { c -= dt; if (c < 0) { c = .6; if (!moving && G.team.some((q) => q && q !== m && q.slot < m.slot && dist(q, m.x, m.y) < .2)) { moving = true; hop().then(() => { moving = false; }); } } t -= dt; if (t > 0) return; t = 2.6 + Math.random() * 2; stars(m.x, m.y, .72, 3, '#ffb06a'); if (Math.random() < .5) m.feel('joy', 2.4, true); }); if (act) { A.ch.hide(true); /* 이 패드에서만: 앞에 서 있으면 불이 가림 */ try { await act(m); } finally { A.ch.hide(false); } } else await getUp('일어나기'); off(); pose(0); m.lift = 0; m.x = x0; m.y = y0; m.px = x0; m.py = y0; sfx('land', { v: .4 });
}
/** 모닥불: 돌과 장작, 흔들리는 불꽃, 땅에 비친 불빛, 반딧불 같은 불티 */
function fire() {
  thing(fineMesh('FirePit'), ...FIRE, { solid: .42 }); const g = new THREE.Group(), add_ = (c, r, h, y, o) => { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14).translate(0, .72, 0), new THREE.MeshBasicMaterial({ color: c, fog: false })), P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const v = Math.max(0, (P.getY(i) - .72) / 1); P.setX(i, P.getX(i) * (1 - v * .92)); P.setZ(i, P.getZ(i) * (1 - v * .92)); P.setY(i, P.getY(i) + v * .75); } q.scale.set(r, h, r); q.position.set(...o, y); q.position.set(o[0], y, o[1]); q.userData = { r, h, k: Math.random() * 9 }; g.add(q); return q; };
  const F = [add_('#ff7a35', .150, .150, .09, [0, 0]), add_('#ff7a35', .095, .110, .08, [.11, .03]), add_('#ff7a35', .095, .105, .08, [-.10, .05]), add_('#ffb23e', .105, .110, .10, [0, .055]), add_('#ffe37a', .062, .070, .11, [.005, .105])]; thing(g, ...FIRE, {});
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,170,80,.95)'); q.addColorStop(.35, 'rgba(255,140,60,.42)'); q.addColorStop(1, 'rgba(255,120,50,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = () => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), gl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.2).rotateX(-Math.PI / 2), mt()), ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .5 })); gl.position.copy(at(...FIRE, height(...FIRE) + .035)); gl.renderOrder = 2; ha.position.copy(at(FIRE[0], FIRE[1], .34)); ha.scale.setScalar(1.5); G.scene.add(gl, ha);
  let s = 0; each((dt) => { const T = G.t; for (const f of F) { const u = f.userData, w = Math.sin(T * 7.3 + u.k) * .10 + Math.sin(T * 12.1 + u.k * 2) * .06; f.scale.set(u.r * (1 - w * .5), u.h * (1 + w), u.r * (1 - w * .5)); f.rotation.z = Math.sin(T * 4.1 + u.k) * .10; } const w = .80 + Math.sin(T * 8.1) * .05 + Math.sin(T * 13.7) * .04; gl.material.opacity = w * .62; ha.material.opacity = w * .42; s -= dt; if (s < 0 && !G.rush && !G.dark) { s = .35 + Math.random() * .5; stars(FIRE[0] + (Math.random() - .5) * .2, FIRE[1], .55 + Math.random() * .3, 1, '#ffb45a'); } });
  for (const [a, r] of SEAT) { const [sx, sy] = seatAt([a, r]); thing(fineMesh('Stump0'), sx, sy, { r: a, solid: .12 }); } thing(fineMesh('LogBench'), LOG[0], LOG[1], { r: LOG[2] }); G.blocks.push({ x: LOG[0], y: LOG[1], r: .10, seg: [...onLog(-.38), ...onLog(.38)] }); thing(fineMesh('LogRack'), ...RACK, { r: -.35, solid: .26 });
}
/** 나무 사이에 걸린 알전구 줄 */
function strings() {
  const T_ = G.W.info.yard.filter((q) => q[0] === 'Palm').map(([, x, y, s, r]) => at(x, y, height(x, y)).add(new THREE.Vector3(-.03, 1.42, .06).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), r))), po = G.W.info.yard.find((q) => q[0] === 'PoleL'), PO = at(po[1], po[2], height(po[1], po[2]) + 1.33), C_ = ['#ffe08a', '#ffc09a', '#fff3cf', '#ffd2e4'], L = [];
  for (const [i, [a, b]] of [[T_[0], PO], [T_[1], T_[2]], [T_[2], T_[3]]].entries()) { const n = i ? 8 : 6, Q = [];for (let k = 0; k <= n; k++) { const u = k / n, v = a.clone().lerp(b, u); v.y -= Math.sin(u * Math.PI) * (i ? .26 : .20); Q.push(v); if (k && k < n) L.push([v, C_[(k + i) % 4]]); } const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q), 30, .006, 5), new THREE.MeshBasicMaterial({ color: '#7a5242' })); G.scene.add(w); }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.036, 12, 9), new THREE.MeshBasicMaterial({ fog: false }), L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([v, h], i) => { o.position.copy(v); o.position.y -= .045; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(h)); }); G.scene.add(im);
}
const mine = () => my(), tents = () => kids().filter((s) => s !== mine()).map((s) => ['똑똑 두드리기', () => doorOf(s), .62, () => knock(s, tip)]);
const SPOTS = [['낚시하기', () => (G.me ? near1(G.me) : POND), .74, fish], ['꽃 가꾸기', () => clampBox(G.me, BED, 1.10, .50), .52, plant], ['맷돌 돌리기', () => MILL, 1.55, mill], ['오늘의 부탁', () => GD, .72, errand], ['상점 가기', () => [SHOP[0], SHOP[1] - 1.05], .85, shop], ['내 텐트 들어가기', () => (mine() >= 0 ? doorOf(mine()) : [99, 99]), .62, () => enter(mine())], ['불 쬐기', () => ringAt(G.me), .42, fireside], ['이야기 하러 가기', () => BOARD, 1.0, sail], ['기록 보기', () => [REC[0], REC[1] - .50], .55, seeRec], ['볼링 하기', laneAt, .52, () => bowl((it, q) => quiz(it.sk, q, null, it))], ['보물찾기', mapAt, .50, async () => { while (await dig()); }], ['별 잇기', skyAt, .52, async () => { while (await link()); }]];
/** 모닥불 둘레에서 가장 가까운 앉을 자리 */
const ringAt = (m) => { if (!m) return FIRE; const d = Math.hypot(m.x - FIRE[0], m.y - FIRE[1]) || 1, r = Math.min(d, 1.02); return [FIRE[0] + (m.x - FIRE[0]) / d * r, FIRE[1] + (m.y - FIRE[1]) / d * r]; };
/** 연못가에서 가장 가까운 물가 */
const near1 = (m) => { const a = Math.atan2((m.y - POND[1]) / RIM[1], (m.x - POND[0]) / RIM[0]); return [POND[0] + RIM[0] * .92 * Math.cos(a), POND[1] + RIM[1] * .92 * Math.sin(a)]; }, clampBox = (m, [x, y], a, b) => (m ? [Math.max(x - a, Math.min(x + a, m.x)), Math.max(y - b, Math.min(y + b, m.y))] : [x, y]);
const name = (t, w, c) => sheet(w, .3, (g, W, H) => { g.fillStyle = c; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 40); g.fill(); g.fillStyle = '#fff6e0'; g.font = '92px Jua, sans-serif'; g.fillText(t, W / 2, H / 2 + 6); }, { two: false });

/** 나무 팻말. 글씨는 널빤지에 바로 씀 */
const board = (t, x, y, o = {}) => { const g = new THREE.Group(), q = sheet(.56, .36, (c, w, h) => { c.fillStyle = '#4a2a18'; let z = 170; c.font = `${z}px Jua, sans-serif`; while (c.measureText(t).width > w * .96) c.font = `${z -= 6}px Jua, sans-serif`; c.fillText(t, w / 2, h / 2 + 8); }, { two: false }); g.add(fineMesh(o.arrow ? 'SignA' : 'SignB')); q.position.set(o.arrow ? -.06 : 0, o.arrow ? .45 : .43, .0625); g.add(q); return thing(g, x, y, { s: 1.0, solid: .10, ...o }); };
export default tale({
  n: 16, place: LAND.camp, who: '섬주', all: '주책', text: D16, end: { title: '노을 캠핑장', words: [] }, pics: ['w-gull'],
  set(p) {
    const W = G.W, w = W.water.material.uniforms; w.uA.value.set('#dccfb4'); w.uB.value.set('#a9b9ae'); w.uD.value.set('#8fb0ae'); { const q = W.pond.material.uniforms; q.uA.value.set('#a9d2c6'); q.uB.value.set('#5fa3a4'); q.uD.value.set('#4a8f9c'); } W.sun.intensity = 2.3; W.hemi.intensity = 1.5;
    { const h = thing(fineMesh('Shop'), ...SHOP), q = name('냥냥 상점', .76, '#c2703d'); q.position.set(0, 1.425, .20); h.add(q); p.open = name('장사 중', .42, '#e0605a'); p.shut = name('준비 중', .42, '#8c779f'); p.veil = fineMesh('ShopShut'); h.add(p.veil); for (const o of [p.open, p.shut]) { o.position.set(0, .245, .436); h.add(o); } solid(...SHOP, .86); }
    board('낚시터', -3.26, 1.24, { r: .10 }); record(prop); board('꽃밭', 7.15, -.06, { r: -.12 }); board('이야기', ...BOARD, { arrow: true, r: -.05, s: 1.08 });
    p.sea = fineMesh('Raft'); prop(p.sea, MOOR[0] + .62 + .40, MOOR[1] - 1.80 - .27, { r: -.62 }); p.sea.position.y = -.655; thing(fineMesh('Moor'), ...MOOR, { solid: .10 }); thing(fineMesh('Pier'), -3.70, .67); for (const [x, y] of [[-4.19, .335], [-3.21, .335], [-4.19, 1.005], [-3.21, 1.005]]) solid(x, y, .07); thing(fineMesh('Bed'), ...BED); thing(fineMesh('Plaza'), ...MILL, { r: .2 }); if (p.plat) p.plat.visible = false;
    { const Y = W.info.yard, soft = fineField(Y); soft.layers.set(LAND_); G.scene.add(soft); for (const [n, x, y, s] of Y) if (n !== 'Pebble') solid(x, y, ({ Palm: .17, PoleL: .07, Fern2: .16, Rock4: .07 }[n] || (n[0] === 'B' ? .25 : .19)) * s); }
    fire(); strings(); return {};
  },
  state(i, p) { P = p; },
  scenes: [['play', '캠핑장', [0, -1.7], async () => {
    music('fun'); ready(); const st = { gd: [...GD, .1], shop: [SHOP[0] + 1.0, SHOP[1] - 1.05, -.2] }; put1(A.gd, ...st.gd); put1(A.shop, ...st.shop); kids().forEach((s, i) => { if (!G.join) put1(G.team[s], -.9 + i * .7, -1.75, 0); }); put1(A.ch, 1.3, -1.8, 0); dressTeam(); pitch(); garden(); poses(); const offV = watch((t) => { if (t === 'own' || t === 'file') garden(); }), stopT = treats([MILL[0] + 1.75, MILL[1] + .30]); rods(mesh); toys(); gots(bloom); kingPanel(); A.ch.tag = { who: G.mid, gap: .9 }; roam(true); each(() => { P.open.visible = !!setting('shop'); P.shut.visible = P.veil.visible = !P.open.visible; }); let busy = false, nk = 0, take = () => false; each((dt) => { nk -= dt; if (nk < 0) { nk = 1; pitch(); } }); const b = $('act');
    if (my() >= 0) {
      setBar([['옷장', () => go_(() => near_(() => closet(false)))], ['도감', () => go_(() => album(G.again ? { jump: G.again } : {}))]]);
      const go_ = async (f) => { if (busy) return; busy = true; b.hidden = true; G.on = false; if (G.me) G.me.path = null; goal(null); try { await f(); } finally { busy = false; if (G.me && !G.deco) { G.on = !!G.roam; G.me.want = null; } goal(null); if (inn) look_(); else shot('follow'); } };
      take = (f) => { if (busy || !G.on || G.deco || inn) return false; go_(f); return true; }; /* 도감을 채웠으면 선물 */ let gt = 2.5; each((dt) => { gt -= dt; if (gt > 0 || my() < 0) return; gt = 1; const n = !busy && nextGift(); if (n) take(() => giveGift(n)); }); let cur = null; const go = async () => { if (!cur) return; const f = cur; cur = null; sfx('tap'); await go_(f); }; const press = () => { if (!b.hidden && !busy) go(); }; const kd = (e) => { if (e.code === 'Space' && !e.repeat && !b.hidden && !busy) { e.preventDefault(); go(); } }; addEventListener('keydown', kd);
      each(() => { if (busy || !G.on || !G.me || G.deco) { if (!busy && !b.hidden) b.hidden = true; return; } let best = null, d = 1; if (inn) { const q = restSpot(G.me); if (q) best = [nameOf(q.g), () => (q.g.fun && !q.g.sit ? toy(q) : rest(q))]; } else for (const [t, p, r, f] of [...SPOTS, ...tents()]) { const q = p(), k = dist(G.me, q[0], q[1]) / r; if (k < d) { d = k; best = [t, f]; } } cur = best?.[1] || null; if (b.hidden !== !best) b.hidden = !best; if (best && b.textContent !== best[0]) b.textContent = best[0]; if (b.onclick !== press) b.onclick = press; });
      window.__play = { go: (n) => { cur = SPOTS[n][3]; return go(); }, quiz: (sk, q = '꽃밭 문제') => go_(async () => { window.__play.got = await quiz(sk, q); }), get busy() { return busy; }, enter, leave, rest, get inn() { return inn; } }; if (!tab_()) { await wait(.8); await tip('ea1', 500); await tip('ea2', 900); } { const n = refund(); if (n) { sfx('get'); goal(`상점 값이 내려서 코인 ${n}개를 돌려받았어요!`); await wait(4.5); if (!busy) goal(null); } }
    }
    isles((f) => take(f)); bowlNews(); roastNews(); digNews(); linkNews(); giftNews(); await until('quit', () => has('stop')); offV(); stopT(); roam(false);
  }]],
});
const tab_ = () => { try { if (localStorage.getItem('np-play-hi') || talkState.quick) return true; localStorage.setItem('np-play-hi', '1'); } catch { return true; } return false; };
void line; void talk; void glad; void cats; void live; void TV; void lerp; void walk; void group; void slab; void S; void key; void SPOT; void TENT; void tentOf; void jo;
