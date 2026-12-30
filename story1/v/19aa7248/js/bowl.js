// 솔방울 볼링(볼링 섬): 저마다 제 레인에서 솔방울을 두 번 굴림. 쓰러뜨린 핀을 더해서 적으면 점수(20점 만점). 가장 좋은 점수는 저장에 남고 섬의 팻말에 1등이 나옴
//  · 핀은 원반으로 셈함(정해진 걸음 1/240초). 던진 값(자리, 각도, 빠르기)만 나누므로 모든 기기에서 똑같이 쓰러짐. 끝난 뒤의 핀은 던진 패드가 알려 줌
import * as THREE from 'three';
import { G, shot, wait, tween, E, height, decks } from './stage.js';
import { at } from './world.js';
import { add, topRec, dayOf, V } from './vault.js';
import { X } from './net.js';
import { my, kids, each, fact, put, SHAPE } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, ask, el, talkState } from './talk.js';
import { stars, puff } from './mill.js';
import { fineMesh } from './tent.js';
import { furnish, isOpen, signOf, LANDC } from './isles.js';
import { news, shout } from './news.js';
import { frame20 } from './art.js';
import { jo } from './ko.js';
const $ = (i) => document.getElementById(i), [CX, CY] = LANDC.A, LX = [-.92, 0, .92], OY = -.12, RB = .098, RP = .047, MB = 3.2, FR = 3.6, FM = .074, E1 = .36, E2 = .46, HW = .37, DT = 1 / 240, Z0 = 1.10, FULL = 1023;
/** 핀의 자리(레인 가운데에서 x, 앞이 +z) */
const PINS = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) PINS.push([(i - r / 2) * .193, -.55 - r * .168]);
const bits = (n) => { let c = 0; for (let i = 0; i < 10; i++) c += n >> i & 1; return c; };
// ───────── 셈 ─────────
function make(up, a, p) { return { t: 0, b: { x: 0, z: Z0, vx: Math.sin(a) * p, vz: -Math.cos(a) * p, on: true }, P: PINS.map(([x, z], i) => ({ i, x, z, vx: 0, vz: 0, up: !!(up >> i & 1), gone: !(up >> i & 1), hit: 0 })), n: 0, hits: [] }; }
function step(S) {
  S.t += DT; const b = S.b; if (b.on) { b.x += b.vx * DT; b.z += b.vz * DT; const f = 1 - .10 * DT; b.vx *= f; b.vz *= f; if (Math.abs(b.x) > HW - RB) { b.x = Math.sign(b.x) * (HW - RB); b.vx *= -.55; S.wall = true; } if (b.z < -1.42) b.on = false; }
  for (const p of S.P) { if (p.gone || p.up) continue; p.x += p.vx * DT; p.z += p.vz * DT; const v = Math.hypot(p.vx, p.vz), d = Math.max(0, v - FR * DT) / (v || 1); p.vx *= d; p.vz *= d; p.hit += DT; if (Math.abs(p.x) > HW - .04) { p.x = Math.sign(p.x) * (HW - .04); p.vx *= -.5; } if (p.z < -1.40) { p.z = -1.40; p.vz *= -.3; } }
  const hit = (p, vx, vz) => { if (p.up) { p.up = false; S.n++; S.hits.push(p.i); } p.vx += vx; p.vz += vz; };
  if (b.on) for (const p of S.P) { if (p.gone) continue; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), r = RB + (p.up ? RP : RP * .75); if (d < r && d > 1e-6) { const nx = dx / d, nz = dz / d, v = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz; if (v > 0) { const j = (1 + E1) * v / (1 / MB + 1); hit(p, j * nx, j * nz); b.vx -= j / MB * nx; b.vz -= j / MB * nz; } p.x = b.x + nx * r; p.z = b.z + nz * r; } }
  for (let i = 0; i < 10; i++) for (let k = i + 1; k < 10; k++) { const p = S.P[i], q = S.P[k]; if (p.gone || q.gone || (p.up && q.up)) continue; const fl = (o) => (o.up ? RP : Math.min(FM, RP + o.hit * .22)), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), r = p.up || q.up ? fl(p) + fl(q) : RP * 1.2; if (d < r && d > 1e-6) { const nx = dx / d, nz = dz / d, v = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (v > .10) { const j = (1 + E2) * v / 2; hit(p, -j * nx, -j * nz); hit(q, j * nx, j * nz); } } }
}
const END = 3.0, after = (up, a, p) => { const S = make(up, a, p); while (S.t < END) step(S); return S.P.reduce((m, q) => m | (q.up ? 1 << q.i : 0), 0); };
// ───────── 레인 셋 ─────────
/** 레인마다: 핀 열, 솔방울, 지금 굴러가는 셈 */
const lane = [null, null, null], Zw = (z) => CY + OY - z, UP = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), qt = new THREE.Quaternion();
furnish('bowl', (q) => {
  LX.forEach((x, s) => {
    q.set(fineMesh('Lane'), x, OY); decks.push({ a: [CX + x, Zw(1.62)], b: [CX + x, Zw(-1.48)], w: HW + .05, h: .028 }); const m = new THREE.Mesh(new THREE.CircleGeometry(.085, 30).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: SHAPE[s].c })); q.set(m, x, OY - 1.47, { h: .0295 }); m.receiveShadow = true;
    const g = new THREE.Group(), pins = PINS.map(([px, pz]) => { const o = new THREE.Group(), b = fineMesh('Pin'); o.add(b); o.position.set(px, .028, pz); g.add(o); return o; }), ball = new THREE.Group(), cone = fineMesh('Cone'); ball.add(cone); ball.position.set(0, .028 + RB, Z0); g.add(ball); q.set(g, x, OY); lane[s] = { g, pins, ball, cone, up: FULL, S: null, seen: 0, end: 0 };
  });
  q.set(fineMesh('BackS'), 0, OY + 1.62); q.block(0, 0, .05, { seg: [-1.32, OY + 1.62, 1.32, OY + 1.62] }); q.block(0, 0, .30, { seg: [-1.1, OY + .82, 1.1, OY + .82] });
  const top = signOf('볼링 1등을\n기다려요', 1.12); q.set(top, .92, OY + 1.70, { r: 0, s: 1.25, h: .13 }); q.block(.92, OY + 1.70, .04); let t = 0; each((dt) => { t -= dt; if (t > 0) return; t = 1; const r = topRec('bowl'); top.userData.say(r ? `볼링 1등\n${V.kids[r.k]?.nick} ${r.v}점` : '볼링 1등을\n기다려요'); });
  watchAll();
});
const stand = (L, up) => { L.up = up; L.pins.forEach((o, i) => { const on = !!(up >> i & 1); o.visible = on; o.position.set(PINS[i][0], .028, PINS[i][1]); o.quaternion.identity(); o.scale.setScalar(1); }); };
/** 핀을 다시 세움: 위에서 톡톡 */
function reset(L) { L.S = null; stand(L, FULL); L.pins.forEach((o, i) => { o.scale.setScalar(.001); setTimeout(() => tween(.34, (u) => { if (L.S) return; o.scale.setScalar(Math.max(.001, E.back(u))); o.position.y = .028 + .16 * (1 - E.out(u)); }), i * 45); }); L.ball.visible = true; L.ball.position.set(0, .028 + RB, Z0); L.cone.quaternion.identity(); }
/** 모든 기기에서: 던진 것을 굴리고, 핀을 쓰러뜨림 */
let on = false; function watchAll() {
  if (on) return; on = true; for (const s of [0, 1, 2]) lane[s].seen = fact('bw.' + s)?.n || 0; let last = 0; each((dt) => {
    for (const s of [0, 1, 2]) {
      const L = lane[s], v = fact('bw.' + s); if (v && v.n !== L.seen) { L.seen = v.n; if (v.reset) reset(L); else if (!G.rush) { stand(L, v.up); L.S = make(v.up, v.a, v.p); L.acc = 0; L.out = v.out; L.ball.visible = true; if (s !== my()) sfx('swish', { v: .4 }); } }
      const S = L.S; if (!S) continue; L.acc += Math.min(dt, .1); while (L.acc > DT && S.t < END) { step(S); L.acc -= DT; if (S.hits.length) { const p = S.P[S.hits.pop()]; S.hits.length = 0; if (G.t - last > .035) { last = G.t; sfx('hit-soft', { v: .55, r: 1.15 + Math.random() * .5 }); if (S.n % 3 === 1) stars(CX + LX[s] + p.x, Zw(p.z), .25, 3, '#fff3c0'); } } }
      const b = S.b, d = Math.hypot(b.x - (L.px ?? b.x), b.z - (L.pz ?? b.z)); ax.set(-(b.z - (L.pz ?? b.z)), 0, b.x - (L.px ?? b.x)).multiplyScalar(-1); if (d > 1e-5 && d < .5) { ax.normalize(); qt.setFromAxisAngle(ax, d / RB); L.cone.quaternion.premultiply(qt); } L.px = b.x; L.pz = b.z; const drop = b.on ? 0 : Math.min(1, (S.t - (L.gone ??= S.t)) / .3); if (b.on) L.gone = null; L.ball.position.set(b.x, .028 + RB + Math.abs(Math.sin(b.z * 13)) * .008, b.z); L.ball.scale.setScalar(Math.max(.001, 1 - drop)); L.ball.visible = drop < 1;
      for (const p of S.P) { if (p.gone || p.up) continue; const o = L.pins[p.i], h = p.hit, u = Math.min(1, h / .26), v = Math.hypot(p.vx, p.vz); if (h < .02 || !p.d) p.d = v > .05 ? [p.vx / v, p.vz / v] : p.d || [0, -1]; ax.set(p.d[1], 0, -p.d[0]); const tilt = Math.PI / 2 * Math.min(1, u * u * 1.05 - (u >= 1 ? Math.max(0, .05 - (h - .26) * .3) * Math.cos((h - .26) * 26) : 0)); o.quaternion.setFromAxisAngle(ax, tilt); o.position.set(p.x - p.d[0] * .02 * u, .028 + .045 * Math.sin(Math.min(1, h / .30) * Math.PI) + .036 * u, p.z - p.d[1] * .02 * u); const f = Math.max(0, S.t - 2.35) / .5; o.scale.setScalar(Math.max(.001, 1 - Math.min(1, f))); o.visible = f < 1; }
      if (S.t >= END) { L.S = null; L.px = L.pz = undefined; stand(L, L.out); L.ball.visible = false; L.ball.scale.setScalar(1); }
    }
  });
}
// ───────── 한 판 ─────────
/** 내 레인의 서는 자리(안 열렸으면 먼 곳) */
export const spot = () => (isOpen('bowl') && my() >= 0 ? [CX + LX[my()] - .20, CY + OY - 1.56] : [99, 99]);
/** 밀어서 굴리기 → {a 각도, p 빠르기} 또는 null(그만하기). 끄는 동안 레인에 점선이 보임 */
function aim(L) {
  const box = $('throw'), D = L.dots ??= (() => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fffdf0', transparent: true, opacity: .92, depthWrite: false }); for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(new THREE.CircleGeometry(.030 - i * .0022, 20).rotateX(-Math.PI / 2), m); g.add(o); } L.g.add(g); return g; })(); D.visible = false; box.hidden = false;
  return new Promise((ok) => {
    let id = null, x0 = 0, y0 = 0, t0 = 0, cur = null; const end = (v) => { D.visible = false; box.hidden = true; box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = null; ok(v); }, calc = (x, y) => { const dx = x - x0, dy = Math.max(1, y0 - y), l = Math.hypot(dx, dy), k = Math.min(1, l / (Math.min(innerHeight, 1100) * .30)); return { a: Math.max(-.21, Math.min(.21, Math.atan2(dx, dy) * .42)), p: 1.75 + 1.30 * k, k, far: y0 - y }; }, draw = () => { D.visible = !!cur && cur.far > 14; if (!D.visible) return; const n = 1.55 * (.35 + .65 * cur.k); D.children.forEach((o, i) => { const d = .18 + n * (i + (G.t * 2.2 % 1)) / 7; o.position.set(Math.sin(cur.a) * d, .034, Z0 - Math.cos(cur.a) * d); o.visible = Math.abs(o.position.x) < HW; }); }, off = each(draw);
    box.onpointerdown = (e) => { if (id != null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); cur = null; try { box.setPointerCapture(id); } catch { /* 괜찮음 */ } }; box.onpointermove = (e) => { if (e.pointerId === id) { cur = calc(e.clientX, e.clientY); L.ball.position.z = Z0 + .06 * cur.k; } };
    box.onpointerup = box.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; const v = cur, fast = performance.now() - t0 < 260; cur = null; L.ball.position.z = Z0; if (!v || v.far < 34) { goal('위로 쭉 밀어요!'); return; } off(); end({ a: +v.a.toFixed(4), p: +Math.min(3.05, v.p + (fast ? .25 : 0)).toFixed(3) }); };
    const q = $('throwX'); q.hidden = false; q.onclick = () => { sfx('tap'); off(); end(null); }; if (talkState.quick) setTimeout(() => { off(); end({ a: (Math.random() - .5) * .16, p: 2.4 }); }, 250);
  });
}
/** quizIt(문제, 이름) → 풀었으면 참 */
export async function bowl(quizIt) {
  const s = my(), m = G.me, L = lane[s], k = kid(), id = 'bw.' + s; let n = Math.floor(Math.random() * 1e6) * 10; if (!L) return; const send = (o) => put(id, { n: ++n, ...o }), port = innerHeight > innerWidth, view = () => shot({ x: CX + LX[s], y: CY + OY - .10, h: .10, w: port ? 1.86 : 3.6, pit: 32 }, { speed: 4 });
  const [px, py] = spot(), B = document.body.classList, mz = m.mark?.scale.x; B.add('bowl_'); m.mark?.scale.setScalar(.0001); await tween(.3, ((x, y) => (u) => { m.x = x + (px - x) * u; m.y = y + (py - y) * u; })(m.x, m.y)); m.want = Math.PI; m.path = null; try { await match(); } finally { B.remove('bowl_'); if (mz) m.mark.scale.setScalar(mz); $('throw').hidden = true; m.want = null; }
  async function match() {
  for (;;) {
    const T = []; for (let r = 0; r < 2; r++) {
      m.want = Math.PI; send({ reset: 1 }); view(); await wait(.75); goal(r ? '한 번 더! 솔방울을 위로 밀어요' : '솔방울을 위로 밀어서 굴려요'); const v = await aim(L); goal(null); if (!v) { shot('follow'); return; } const out = after(FULL, v.a, v.p), c = 10 - bits(out); m.feel('wow', 1.6, true); sfx('swish'); send({ up: FULL, a: v.a, p: v.p, out }); shot({ x: CX + LX[s], y: CY + OY + .42, h: .12, w: port ? 1.45 : 3.1, pit: 27 }, { speed: 1.8 }); await wait(2.5); T.push(c); m.want = 0;
      if (c === 10) { sfx('crown'); sfx('fanfare', { v: .7 }); stars(CX + LX[s], Zw(-.8), .4, 34, '#ffd65a'); m.feel('joy', 3, true); await shout('스트라이크!', '열 개를 모두 쓰러뜨렸어요', 2.2, 'gold'); } else { sfx(c > 6 ? 'get' : 'count'); m.feel(c > 3 ? 'joy' : 'sad', 1.8, true); await shout(`${c}개!`, c ? `10개 가운데 ${10 - c}개가 남았어요` : '하나도 안 쓰러졌어요', 1.9); }
    }
    const [a, b] = T, sum = a + b, big = Math.max(a, b), sm = Math.min(a, b), over = sum > 10 && big < 10, need = 10 - big; view();
    const it = { t: 'nums', sk: over ? 'add10' : 'ten', title: '두 번 쓰러뜨린 핀은 모두 몇 개일까요?', eq: `${a} + ${b} = □`, ans: [sum], hint: over ? `${jo(sm, '을', '를')} ${jo(need, '과', '와')} ${jo(sm - need, '으로', '로')} 갈라 봐요.` : '첫 번째와 두 번째를 더해요.', why: () => (over ? `${big}에 ${jo(need, '을', '를')} 더하면 10이에요. 남은 ${jo(sm - need, '을', '를')} 더 더해요.` : `${a}에서 ${b}만큼 더 세어 봐요.`), e: over ? { eq: `${big} + ${need} = □\n10 + ${sm - need} = □`, ans: [10, sum], vis: frame20(big, sm) } : { vis: frame20(a, b) } };
    if (!await quizIt(it, '볼링 점수')) { shot('follow'); return; }
    const old = V.rec[k]?.bowl?.best?.v ?? -1, top = topRec('bowl'), day = topRec('bowl', dayOf()); add('rec', { k, g: 'bowl', v: sum }); const isle = sum > (top?.v ?? -1), nick = V.kids[k]?.nick || '친구'; view(); if (isle) { put('bwt', { n: ++n, s, v: sum }); sfx('crown'); sfx('fanfare', { v: .8 }); } else sfx('get'); m.feel('joy', 3, true);
    await shout(`${sum}점!`, isle ? '볼링 1등이에요!' : sum > old ? '내 기록을 깼어요!' : sum > (day?.v ?? -1) ? '오늘 1등이에요!' : top ? `1등 ${V.kids[top.k]?.nick} ${top.v}점` : '', 2.4, isle ? 'gold' : ''); void nick;
    shot({ x: CX + LX[s], y: CY - .9, h: .25, w: port ? 1.9 : 3.8, pit: 24 }); if (await ask([['한 판 더!', 1], ['그만하기', 0]]) !== 1) { shot('follow'); return; } m.want = Math.PI;
  }
  }
}
/** 볼링 1등이 바뀐 소식 */
export function bowlNews() { let seen = fact('bwt')?.n; each(() => { const v = fact('bwt'); if (!v || v.n === seen) return; seen = v.n; if (G.rush || v.s === my()) return; news([`${V.kids[X.get('slot' + v.s)?.kid]?.nick || '친구'}, 볼링 ${v.v}점! 새로운 1등이에요`]); }); }
void el; void puff; void height; void kids; void UP;
