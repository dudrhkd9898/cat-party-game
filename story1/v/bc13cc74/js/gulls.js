// 줄 선 갈매기 아홉 마리. ① 저마다 다른 주문을 혼자 해결(몇째에게 몇 마리, 여러 마리에게 하나씩, 하나 더·하나 덜)
// ② 힘을 합치기: 줄 전체는 TV 에만 보이고, 저마다 가진 생선이 모자라서 셋이 던진 수를 모아야 함. 틀리면 갈매기가 재채기 → 비눗방울에 갇힌 친구를 톡톡 구해 줌
import * as THREE from 'three';
import { G, shot, tween, wait, E, height, tapSpot, screen, route, shake, walk, goal as cam } from './stage.js';
import { at } from './world.js';
import { PLACE } from './set.js';
import { Gull } from './actors.js';
import { sfx, voice, hush } from './sound.js';
import { say, tip, tipOff, el, goal } from './talk.js';
import { L } from './lines.js';
import { note } from './store.js';
import { stars, puff } from './mill.js';
import { progress, guide } from './guide.js';
import { clay } from './look.js';
import { lead } from './net.js';
import { TV, asPad, my, has, fact, facts, share, until, done, each, hands, roam, kids, live, big, SHAPE, mark, call, cats } from './co.js';
const $ = (i) => document.getElementById(i), N = 9, HB = .245, LANE = 1.24, [PX, PY] = PLACE.perch, GX = (i) => PX - .12 + (i - 4) * .375, T9 = () => Array(N).fill(0);
const PAIL = [GX(0) - .02, .74], STAND = [[0, 0], [-.09, -.16], [.09, -.16]];      // 생선 통 자리, 같은 갈매기 앞에 셋이 설 때 저마다의 자리
const O = (side, n, k, all = false) => ({ side, n, k, all });
export const ORD = { oa1: O('왼', 3, 4), oa2: O('오른', 3, 1, true), oa3: O('왼', 6, 6), ob1: O('오른', 2, 5), ob2: O('왼', 4, 1, true), ob3: O('오른', 6, 6), oc1: O('왼', 5, 4), oc2: O('왼', 3, 1, true), oc3: O('오른', 7, 5), od1: O('오른', 4, 2), od2: O('왼', 8, 3), od3: O('오른', 5, 2), o6: O('왼', 6, 8), o5: O('왼', 9, 0), o7: O('오른', 3, 7) };
for (const k in ORD) ORD[k].id = k;
export const DECK = [['oa1', 'oa2', 'oa3'], ['ob1', 'ob2', 'ob3'], ['oc1', 'oc2', 'oc3']], MORE = ['od1', 'od2', 'od3'], TEAM = ['o6', 'o5', 'o7'];
const seat = (o, n) => (o.side === '왼' ? n - 1 : N - n), goals = (o) => (o.all ? Array.from({ length: o.n }, (_, i) => seat(o, i + 1)) : [seat(o, o.n)]);
/** 갈매기들이 날아와 통나무에 앉음 */
export async function arrive(P, now = false) {
  P.gulls = []; const L0 = []; for (let i = 0; i < N; i++) { const g = new Gull(G.W, G.scene, { x: GX(i), y: PY, face: 0, s: .37 }); g.h = HB; g.i = i; P.gulls.push(g); G.actors.push(g); if (now) continue; const x0 = GX(i) + 5 + i * .3, y0 = 4.5; g.fly = 1; g.x = x0; g.y = y0; g.h = 4; g.face = -.8; L0.push((async () => { await wait(.25 + (i * 5 % N) * .17); if (i % 3 === 0) sfx('gull', { v: .6, r: .95 + i * .02 }); await tween(1.15, (u) => { const e = E.out(u); g.x = x0 + (GX(i) - x0) * e; g.y = y0 + (PY - y0) * e; g.h = 4 + (HB - 4) * E.io(u); g.face = -.8 * (1 - u); }); g.fly = 0; g.sq = .3; sfx('land', { v: .4 }); puff(g.x, g.y, HB, 2, .5); })()); } await Promise.all(L0);
}
const fishOf = (i) => G.W.mesh(['Fish0', 'Fish1', 'Fish2'][i % 3]);
export const feedState = { order: null, team: false, cur: -1, left: 0 };      // 시험할 때 보는 것
export async function feed(P, ch, gd) {
  const B = P.gulls, row = B.map((_, i) => i), by = (s) => B[row[s]], me = my(), F = feedState; let gave = T9(), fly = 0, lock = true, bones = [], cur = -1, order = null, team = false, left = 0, onDone = null, tellAs = null;
  const pail = P.pail = G.W.mesh('Pail'); pail.position.copy(at(PAIL[0], PAIL[1], 0)); pail.scale.setScalar(1.1); for (let i = 0; i < 6; i++) { const f = fishOf(i); f.scale.setScalar(.8); f.position.set(Math.sin(i * 1.1) * .06, .15 + i * .012, Math.cos(i * 1.1) * .06); f.rotation.set(.4 * Math.sin(i), i, 1.0); pail.add(f); } G.scene.add(pail); const wall = { x: PAIL[0], y: PAIL[1], r: .13 }; G.blocks.push(wall);
  const line = () => { G.stay = true; kids().forEach((s) => { const c = G.team[s], a = G.away(s); Object.assign(c, a ? { x: [1.10, .82, .46][s], y: [.70, .60, .74][s], want: 1.6, path: null, go: null } : { x: GX(2 + s * 2), y: LANE, want: Math.PI, path: null, go: null }); }); /* 자리를 비운 아이의 고양이는 치즈 옆에 */ ch.tag = gd.tag = null; ch.x = 1.22; ch.y = 1.42; gd.x = .74; gd.y = 1.0; ch.want = 1.7; gd.want = .75; }; line();
  const wide = () => shot({ x: PX - .05, y: 1.42, w: 5.05, pit: 38, h: .22, min: 3.75 }); wide(); const box = $('feed'), bub = $('order'), bThrow = $('bThrow'), bDone = $('bDone'), fish = $('fish');
  // 저마다 앞에 선 갈매기 표시(색과 모양은 아이마다)
  const cone = [0, 1, 2].map((s) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.ConeGeometry(.085, .15, [20, 3, 4][s]).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: SHAPE[s].c })), b = new THREE.Mesh(new THREE.ConeGeometry(.108, .19, [20, 3, 4][s]).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide })); g.add(b, a); g.visible = false; G.scene.add(g); return g; });
  const front = (c) => { const s = Math.round((c.x - GX(0)) / .375); return s >= 0 && s < N && Math.abs(c.x - GX(s)) < .2 && c.y > .85 && c.y < 1.62 ? s : -1; };
  const off = each(() => { const up = {}; for (const s of [0, 1, 2]) { const c = G.team[s], q = c && G.roam ? front(c) : -1, o = cone[s]; if (c === G.me && c) { cur = lock ? -1 : q; F.cur = cur; if (q >= 0 && !c.path && Math.hypot(c.x - (c.ax ?? 9), c.y - (c.ay ?? 9)) < .001) c.turn(Math.PI, G.dt, 10); c.ax = c.x; c.ay = c.y; } o.visible = q >= 0 && !(c === G.me && lock); if (q >= 0) { const g = by(q), n = up[q] = (up[q] ?? -1) + 1; o.position.copy(at(g.x + n * .12, g.y, g.h + .54 + g.fat * .05 + Math.sin(G.t * 7 + s) * .02)); o.rotation.y = G.t * 2; } } bThrow.classList.toggle('off', cur < 0 || (team && left <= 0)); if (team && asPad() && G.me && G.roam) { cam.x = G.me.x; cam.y = 1.42; } for (const g of B) if (g.beg) g.hop = Math.abs(Math.sin(G.t * 6)) * .10; });
  tapSpot.f = (sx, sy) => { const m = G.me; if (!G.on || !m) return false; let b = null, bd = 70; for (let s = 0; s < N; s++) { const g = by(s), [x, y] = screen(g.x, g.y, g.h + .2), d = Math.hypot(sx - x, (sy - y) * .7); if (d < bd) { bd = d; b = s; } } if (b == null) return false; const q = [GX(b) + STAND[me][0], LANE + STAND[me][1]]; m.path = route(m, ...q); if (!m.path.length) m.path = [q]; else m.path[m.path.length - 1] = q; return true; };
  const key_ = (e) => { if (e.repeat || lock || me < 0) return; if (e.code === 'Space') { e.preventDefault(); toss(); } else if (e.code === 'Enter') { e.preventDefault(); onDone?.(); } }; addEventListener('keydown', key_); bThrow.onclick = () => toss(); bDone.onclick = () => onDone?.();
  /** 생선 한 마리가 고양이에게서 갈매기에게 날아감 */
  async function arc(c, s, n, quiet) { const g = by(s), f = fishOf(n + s); G.scene.add(f); f.position.copy(at(c.x, c.y, .45)); const a = f.position.clone(), b = at(g.x, g.y - .12, g.h + .34); sfx('swish', { v: quiet ? .3 : .5 }); c.d.hit?.({ k: .18, lines: false }); await tween(.34, (u) => { f.position.lerpVectors(a, b, u); f.position.y += Math.sin(u * Math.PI) * .34; f.rotation.set(u * 7, 0, u * 5); f.scale.setScalar(.95 - .35 * u); }); G.scene.remove(f); g.sq = .28; g.fat = Math.min(1.5, g.fat + .13); sfx('chew', { v: quiet ? .3 : .55, r: 1.1 + Math.min(.5, n * .04) }); g.nod = -.35; tween(.25, (u) => { g.nod = -.35 * (1 - u); }); }
  async function toss() { if (lock || cur < 0) { if (!lock) sfx('tap', { v: .3 }); return; } if (team && left <= 0) { tip('h12'); return; } progress(); const s = cur; gave[s]++; if (team) { left--; F.left = left; fishes(); } tellAs?.(); fly++; await arc(G.me, s, gave[s]); fly--; if (!team && G.taught === 1 && gave[s] >= 4) { G.taught = 2; tip('h12'); } }
  const fishes = () => { fish.replaceChildren(...Array.from({ length: left }, () => el('i'))); };
  function bone(s, n) { sweep(); if (n) { const k = TV() ? 1.7 : 1, w = .30 * k, r = Math.ceil(n / 5), h = (.08 * r + .06) * k, sh = new THREE.Shape(); for (let a = 0; a < 48; a++) { const q = a / 48 * Math.PI * 2, c = Math.cos(q), z = Math.sin(q); sh[a ? 'lineTo' : 'moveTo'](w * Math.sign(c) * Math.abs(c) ** .55, h * Math.sign(z) * Math.abs(z) ** .55); } /* 뼈가 잘 보이게 나뭇잎 접시를 깖 */ const l = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5f8f4c' })); l.receiveShadow = true; l.position.copy(at(GX(s), LANE - .42 - (r - 1) * .08 * k, .012)); G.scene.add(l); bones.push(l); tween(.25, (u) => l.scale.setScalar(E.back(u))); } for (let i = 0; i < n; i++) { const o = G.W.mesh('Bone'), k = TV() ? 1.7 : 1, x = GX(s) + (i % 5 - 2) * .10 * k, y = LANE - .42 - Math.floor(i / 5) * .16 * k; o.scale.setScalar(.01); o.rotation.y = Math.PI / 2; G.scene.add(o); bones.push(o); const a = at(GX(s), PY - .1, HB + .3), b = at(x, y, .02); tween(.3 + i * .09, (u) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * .3; o.scale.setScalar(.95 * k * u); }).then(() => sfx('tap', { v: .4, r: .8 + i * .06 })); } }
  function sweep() { for (const o of bones) G.scene.remove(o); bones = []; }
  /** 잘못 준 생선을 도로 뱉음 */
  async function spit(Ls, n) { sfx('repel', { v: .6 }); await Promise.all(Ls.map(async (s) => { const g = by(s); g.sq = .4; tween(.4, (u) => { g.fat = Math.max(0, g.fat * (1 - u)); }); for (let i = 0; i < Math.min(n[s], 9); i++) { const f = fishOf(i + s); G.scene.add(f); const a = at(g.x, g.y - .1, g.h + .34), b = at(pail.position.x, -pail.position.z, .2); tween(.45 + i * .06, (u) => { f.position.lerpVectors(a, b, u); f.position.y += Math.sin(u * Math.PI) * .5; f.rotation.set(u * 9, 0, u * 5); f.scale.setScalar(.7); }).then(() => G.scene.remove(f)); } })); await wait(.75); }
  /** 그쪽부터 하나씩 짚으며 첫째, 둘째, … */
  async function point(o, loud = true) { const T = $('nth'); T.hidden = false; for (let n = 1; n <= o.n; n++) { const s = seat(o, n), g = by(s); T.textContent = L['t' + n][1]; T.dataset.s = s; G.nth = g; sfx('bell-score' + Math.min(8, n), { v: .45 }); tween(.3, (u) => { g.hop = Math.sin(u * Math.PI) * .12; }); if (loud) voice('t' + n); await wait(.62); } await wait(.5); T.hidden = true; G.nth = null; }
  const card = (o, dots, on) => { $('orderText').textContent = L[o.id][1].replace(/ (?=마리)/g, '\u00a0'); $('orderNo').replaceChildren(...Array.from({ length: dots }, (_, i) => el('i', i < on ? 'ok' : i === on ? 'on' : ''))); bub.hidden = false; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); bub.onclick = () => voice(o.id, true); };

  // ───────── ① 저마다 다른 주문 ─────────
  if (!has('solo')) await say('u5'); const seen = {};
  /** 친구가 던진 것도 보임(세 기기의 수를 견주어 늘어난 만큼) */
  const others = (K) => { for (const s of kids()) { if (s === me) continue; const v = fact(`${K}.${s}`); if (!v) continue; const o = seen[K + s] ||= T9(); v.g.forEach((n, i) => { if (n > o[i] && !G.rush) for (let k = o[i]; k < n; k++) arc(G.team[s], i, k, true); o[i] = n; }); } };
  if (!has('solo')) {
    G.gap = .16; roam(true); line(); wide(); const stop = new AbortController(), tally = $('tally'); if (TV()) tally.hidden = false; let sig = ''; const o1 = each(() => { others('gv'); if (TV()) { const q = kids().map((s) => mark(s) + '<span>' + [0, 1, 2].map((i) => `<i class="${(fact('gd.' + s) || 0) > i ? 'on' : ''}"></i>`).join('') + '</span>').join(''); if (q !== sig) { sig = q; tally.innerHTML = q; } } for (const s of kids()) { const n = fact('gd.' + s) || 0; if (n > (seen['d' + s] || 0)) { seen['d' + s] = n; if (!G.rush) { const c = G.team[s]; stars(c.x, c.y, .7, 10, SHAPE[s].c); c.feel('joy', 1.6, true); if (s !== me) sfx('get', { v: .5 }); } } } });
    const mine = me < 0 ? null : (async () => {
      box.hidden = false; box.classList.remove('team'); fish.hidden = true; guide({ id: '갈매기 먹이', say: () => (cur >= 0 ? 'h12' : 'h11'), el: bThrow }); for (let q = fact('gd.' + me) || 0; !stop.signal.aborted; q++) { await serve(ORD[DECK[me][q] || MORE[(q + me) % 3]], q, stop.signal); if (stop.signal.aborted) break; share('gd', q + 1); await wait(.3); } guide(null); lock = true; bub.hidden = box.hidden = true; hush(); tipOff();
    })();
    await until('solo', () => done('gd', (v) => v >= 3)); stop.abort(); onDone = null; await mine; o1(); tally.hidden = true; roam(false); sfx('fanfare', { v: .5 }); for (const c of cats()) c.feel('joy', 2, true);
  }
  /** 내 주문 하나(이 패드에서만 틀린 곳을 알려 줌) */
  function serve(o, q, halt) {
    return new Promise((ok) => {
      order = F.order = o; o.tries = 0; gave = T9(); team = F.team = false; tellAs = () => share('gv', { g: gave.slice(), q }); tellAs(); card(o, 3, q); const v = voice(o.id, true); let shut = false; const end = () => { if (shut) return; shut = true; halt.removeEventListener('abort', end); lock = true; bub.hidden = true; sweep(); ok(); }; halt.addEventListener('abort', end); lock = false; if (!q && !G.taught) { G.taught = 1; v.then(() => wait(.6)).then(() => { if (!lock && order === o && !gave.some(Boolean)) tip('h11'); }); }
      onDone = async () => {
        if (lock || fly || shut) return; progress(); const T = goals(o), fed = gave.map((n, i) => (n ? i : -1)).filter((i) => i >= 0), bad = fed.filter((s) => !T.includes(s)), right = T.every((s) => gave[s] === o.k) && !bad.length; if (!fed.length) { tip('x8'); return; } lock = true; G.on = false; if (G.me) G.me.path = null; note({ kind: '갈매기', target: L[o.id][1], gave: gave.join(''), ok: right, tries: ++o.tries }); hush(); tipOff();
        if (right) { sfx('get', { own: true }); sfx('fanfare', { v: .4, d: .15 }); sweep(); for (const s of T) stars(GX(s), PY, HB + .5, 10); G.me.feel('joy', 2, true); await tip('y' + (1 + (q + me) % 4), 200); tipOff(); if (!halt.aborted) G.on = true; end(); return; } sfx('cloud', { v: .5 });
        if (bad.length) { const run = !o.all && fed.length > 1 && T.every((s) => gave[s]), only = o.all && fed.length === 1; await tip(only ? 'x5' : run ? 'x6' : o.side === '왼' ? 'x1' : 'x2', 200); await spit(bad, gave); for (const s of bad) gave[s] = 0; tellAs(); await point(o); } else if (o.all && T.some((s) => !gave[s])) { await tip('x5', 200); await point(o); } else { const s = T.find((x) => gave[x] !== o.k); bone(s, gave[s]); if (gave[s] < o.k) await tip('x3', 300); else { await tip('x4', 200); await spit([s], gave); gave[s] = 0; tellAs(); sweep(); } }
        tipOff(); if (shut) return; lock = false; G.on = true;
      };
    });
  }

  // ───────── 자리 바꾸기: 자리가 바뀌면 몇째도 바뀜 ─────────
  async function shuffle(q) { for (const [a, b] of [[[2, 7], [4, 8]], [[1, 5], [3, 6]], [[0, 4], [2, 7]]][q % 3]) { const A = by(a), D = by(b); [row[a], row[b]] = [row[b], row[a]]; sfx('gull', { v: .35, r: 1.1 }); sfx('swish'); A.fly = D.fly = 1; const xa = A.x, xb = D.x; await tween(.62, (u) => { const e = E.io(u); A.x = xa + (GX(b) - xa) * e; D.x = xb + (GX(a) - xb) * e; A.h = HB + Math.sin(u * Math.PI) * .85; D.h = HB + Math.sin(u * Math.PI) * .45; A.face = Math.sin(u * Math.PI) * 1.3; D.face = -Math.sin(u * Math.PI) * 1.3; }); A.fly = D.fly = 0; A.sq = D.sq = .25; sfx('land', { v: .4 }); } tween(.8, (u) => { for (const g of B) g.fat *= 1 - u * .12; }); }

  // ───────── ② 힘을 합치기 ─────────
  let popped = false; wide(); await shuffle(0); const { v: big_ } = await until('tv', () => ({ v: TV() })); await say('u6', ...(big_ ? ['u7'] : [])); const { n: cap } = await until('cap', () => ({ n: Math.ceil(9 / Math.max(1, live().length)) }));
  for (const [q, id] of TEAM.entries()) {
    const o = ORD[id]; order = F.order = o; let base = T9();
    for (let t = 0; ; t++) {
      const K = `cv.${q}.${t}`, D = `cd.${q}.${t}`, R = `cr.${q}.${t}`, sum = () => { const n = base.slice(); for (const v of facts(K)) v?.g.forEach((x, i) => { n[i] += x; }); return n; };
      if (!has(R)) {
        G.gap = .16; roam(true); line(); if (asPad()) shot({ x: G.me?.x ?? PX, y: 1.42, w: 1.62, pit: 36, h: .36 }, { speed: 5 }); else wide(); gave = T9(); left = F.left = cap; team = F.team = true; tellAs = () => share(K, { g: gave.slice() }); by(8).beg = o.k === 0; if (!asPad()) { card(o, TEAM.length, q); } else goal('TV에서 몇째 갈매기인지 세어 봐요'); if (t === 0) tipVoice(o.id); let gullT = G.t + 1.5;
        if (me >= 0) { lock = false; box.hidden = false; box.classList.add('team'); fish.hidden = false; fishes(); bDone.classList.remove('on'); bDone.textContent = '다 줬어요'; onDone = () => { if (fly) return; const v = fact(`${D}.${me}`) ? 0 : 1; share(D, v); lock = !!v; bDone.textContent = v ? '아직이에요' : '다 줬어요'; bDone.classList.toggle('on', !!v); sfx('tap'); goal(v ? '친구들도 다 줬는지 기다려요' : asPad() ? 'TV에서 몇째 갈매기인지 세어 봐요' : null); }; }
        let quiet = G.t, was = ''; const o2 = each(() => { others(K); const now_ = JSON.stringify([facts(K), facts(D)]); if (now_ !== was) { was = now_; quiet = G.t; } if (lead() && G.t - quiet > 28) { quiet = G.t; voice(o.id); } if (o.k === 0 && G.t > gullT) { gullT = G.t + 2.2; sfx('gull', { v: .5, r: 1.15 }); } });
        await until(R, () => { if (!done(D, (v) => v === 1)) return null; const n = sum(), T = goals(o), bad = n.some((v, i) => v && !T.includes(i)), s = T[0]; return { n, r: o.k === 0 ? (n.some(Boolean) ? 'zero' : 'ok') : bad ? 'seat' : n[s] === o.k ? 'ok' : n[s] < o.k ? 'less' : 'more' }; }); o2(); lock = true; onDone = null; box.hidden = true; goal(null); roam(false); for (const g of B) { g.beg = false; g.hop = 0; } wide();
      }
      const { r, n } = fact(R) || { r: 'ok', n: T9() }, T = goals(o), s0 = T[0]; note({ kind: '함께 갈매기', target: L[o.id][1], gave: n.join(''), ok: r === 'ok', tries: t + 1 }); { const x = Math.min(GX(7), Math.max(GX(1), GX(s0))); cats().forEach((c) => { if (!G.away(c.slot)) walk(c, x + [-.44, .02, .46][c.slot], LANE + [.02, -.02, .02][c.slot], { v: 1.8, direct: true, face: Math.PI }); }); } /* 한곳에 겹쳐 선 고양이들을 벌려 세움 */ await wait(.5);
      if (r === 'ok') { bub.hidden = true; sfx('get'); sfx('fanfare', { v: .6, d: .15 }); sweep(); stars(GX(s0), PY, HB + .5, 16); for (const c of [ch, ...cats()]) c.feel('joy', 2.4, true); B.forEach((g, i) => tween(.5 + i * .03, (u) => { g.hop = Math.abs(Math.sin(u * Math.PI * 2)) * .10; })); await say(o.k === 0 ? 'y5' : ['y2', 'y5', 'y4'][q]); if (o.k > 0 && !popped) { popped = true; await bubble(q * 10 + t, s0, 'v2'); } break; }
      if (r === 'less') { bone(s0, n[s0]); await say(n[s0] ? 'x3' : 'x8'); await wait(.4); base = n; continue; }
      if (r === 'more') bone(s0, n[s0]); await say(r === 'zero' ? 'x7' : r === 'more' ? 'x4' : o.side === '왼' ? 'x1' : 'x2'); const fed = n.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); await spit(fed, n); sweep(); popped = true; await bubble(q * 10 + t, fed[0] ?? 4, 'v1'); if (r === 'seat') await point(o, !asPad()); base = T9();
    }
    if (q < TEAM.length - 1) await shuffle(q + 1);
  }
  function tipVoice(id) { if (lead() && !G.rush) voice(id); }
  /** 갈매기가 에취! → 고양이 하나가 비눗방울에 갇혀 떠오름 → 친구들이 톡톡 쳐서 구함 */
  async function bubble(n, s, line) {
    const K = 'bub.' + n, { c: who } = await until(K + '.who', () => { const A = live(); return A.length ? { c: A[n % A.length] } : null; }), c = G.team[who], g = by(s); if (!c) return; if (has(K)) { await until(K); return; } bub.hidden = true;
    await tween(.7, (u) => { g.nod = -.5 * u; g.sq = -.1 * Math.sin(u * 20) * u; }); g.nod = .5; g.sq = .5; sfx('repel', { r: .8 }); sfx('gull', { v: .6, r: .8 }); shake(1); puff(g.x, g.y - .4, HB + .3, 14, 1.8, '#dff3f6'); tween(.5, (u) => { g.nod = .5 * (1 - u); });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.42, 28, 20), clay('prop', { opacity: .36, tint: '#bfe9f5' })); { const m = ball.geometry, k = new Float32Array(m.attributes.position.count * 4).fill(1); m.setAttribute('color', new THREE.BufferAttribute(k, 4)); } ball.renderOrder = 6; G.scene.add(ball); const x0 = c.x, y0 = c.y, x1 = PX - .1, y1 = .62; c.path = c.go = c.want = null; c.feel('wow', 9, true); let up = 1; const float = each(() => { ball.position.copy(at(c.x, c.y, height(c.x, c.y) + c.lift + .27)); ball.scale.setScalar(up * (1 + Math.sin(G.t * 5) * .03)); if (up === 1) { c.lift = c.lift0 + Math.sin(G.t * 1.8) * .06; c.face = Math.sin(G.t * .9) * .8; } });
    c.lift0 = 0; c.clip = ['Jump_Loop']; await tween(1.0, (u) => { const e = E.out(u); c.x = x0 + (x1 - x0) * e; c.y = y0 + (y1 - y0) * e; c.lift0 = .75 * E.back(u); }); c.lift0 = .75; shot({ x: x1, y: y1 + .3, h: .55, w: 3.6, pit: 26 }); cats().filter((q) => q !== c && !G.away(q.slot)).forEach((q, i) => walk(q, x1 + [-.80, .80][i % 2], y1 + .12, { v: 2, direct: true, face: [1.5, -1.5][i % 2] })); await say(line, 'v3');
    hands(true); const own = me === who, press = () => { const v = (fact(`${K}.${me}`) || 0) + 1; share(K, v); sfx('bell-score' + Math.min(8, v), { v: .6, own: true }); navigator.vibrate?.(25); }, hit = {}, need = (A) => (A.length ? A.length * 3 : 5); let shut = null; if (me >= 0) shut = own && live().length > 1 ? big('도와줘!', () => { sfx('jump', { own: true }); c.d.hit?.({ k: .4, lines: false }); call(); }) : big('톡!', press);
    const o3 = each(() => { for (const x of kids()) { const v = fact(`${K}.${x}`) || 0; if (v > (hit[x] || 0)) { hit[x] = v; tween(.25, (u) => { ball.scale.setScalar(1 - Math.sin(u * Math.PI) * .18); }); if (x !== me) sfx('bell-score' + Math.min(8, v), { v: .4 }); stars(c.x + .2 * (x - 1), c.y - .3, c.lift + .5, 4, SHAPE[x].c); } } });
    let wait0 = null; await until(K, () => { const A = live().filter((x) => x !== who), t = [0, 1, 2].filter((x) => x !== who || !A.length).reduce((a, x) => a + (fact(`${K}.${x}`) || 0), 0); wait0 ??= G.t; return t >= need(A) || (!A.length && G.t - wait0 > 12); }); o3(); shut?.(); hands(false);
    up = 1.25; sfx('appear-up'); stars(c.x, c.y, c.lift + .4, 18, '#dff6ff'); puff(c.x, c.y, c.lift + .3, 10, 1.4, '#e8fbff'); float(); G.scene.remove(ball); const h0 = c.lift; await tween(.4, (u) => { c.lift = h0 * (1 - u * u); }); c.lift = 0; c.clip = null; sfx('land'); puff(c.x, c.y, 0, 6, .8); for (const x of cats()) x.feel('joy', 2, true); if (line === 'v1') await say('v4'); else await wait(.5);
  }
  G.gap = .34; G.stay = false; removeEventListener('keydown', key_); tapSpot.f = null; box.hidden = true; bub.hidden = true; off(); G.scene.remove(pail, ...cone); G.blocks.splice(G.blocks.indexOf(wall), 1); sweep(); F.order = null; F.team = false;
}
/** 고마워서 통나무를 들어 치워 줌 */
export async function carryLog(P) { const B = P.gulls, o = P.perch, x0 = o.position.x, z0 = o.position.z; sfx('gull', { v: .7 }); for (const g of B) g.fly = 1; await tween(.7, (u) => { B.forEach((g, i) => { g.h = HB + .22 * E.out(u) + Math.sin(G.t * 9 + i) * .02; }); }); sfx('stretch', { v: .6 }); shake(.6); P.perchWall.off = true; const off = B.map((g) => [g.x - PX, g.h]); await tween(3.0, (u) => { const e = E.in(u) * 6.5, k = E.io(Math.min(1, u * 1.6)); o.position.set(x0 + e * .75, k * 1.0 + e * .55, z0 - e * .25); o.rotation.z = Math.sin(G.t * 5) * .03; B.forEach((g, i) => { g.x = PX + off[i][0] + e * .75; g.y = PY + e * .25; g.h = off[i][1] + k * 1.0 + e * .55 + Math.sin(G.t * 9 + i) * .02; }); }); o.visible = false; for (const g of B) { g.g.visible = false; G.actors.splice(G.actors.indexOf(g), 1); } }
