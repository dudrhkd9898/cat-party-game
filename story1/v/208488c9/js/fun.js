// 텐트 안에서 갖고 노는 가구: 그네, 고양이 피아노, 오르골, 팝콘 수레, 분수, 꼬마 기차, 지구본(gear.js 의 fun)
//  · 누르면 그 방에 있는 모든 기기에서 함께 움직이고 들림(cast 'fun', 피아노 소리는 'key')
//  · 피아노: 마음대로 치거나, 반짝이는 건반을 따라 한 곡을 침. 곡은 모두 오래된 노래(작은 별, 나비야, 비행기, 기쁨의 노래)
import * as THREE from 'three';
import { G, tween } from './stage.js';
import { cast, on } from './net.js';
import { my, each, put, fact } from './co.js';
import { sfx, ding } from './sound.js';
import { el } from './talk.js';
import { stars, puff } from './mill.js';
import { float1 } from './dress.js';
import { inn, spotOf, lights } from './tent.js';
import { rail, RAIL } from './gear.js';
import { STARS } from './goods.js';
const DO = { swing: '그네 타기', piano: '피아노 치기', music: '태엽 감기', corn: '팝콘 튀기기', fount: '물 뿜기', train: '기차 출발!', globe: '빙글 돌리기', sky: '별밤 켜기' };
export const nameOf = (g) => (g.fun === 'sky' && night > .5 ? '별밤 끄기' : DO[g.fun]) || (g.lie ? '눕기' : '앉기');
const HUE = ['#ef7f86', '#f4a567', '#f0c84e', '#8cc97c', '#6fb7e6', '#7f93e0', '#b48be0', '#ef8fc0'], NOTE = [60, 62, 64, 65, 67, 69, 71, 72], NAME = ['도', '레', '미', '파', '솔', '라', '시', '도'], v3 = new THREE.Vector3();
/** 오르골의 노래(브람스의 자장가): [몇째 음, 박자] */
const LULL = [[3, .5], [3, .5], [5, 2], [3, .5], [3, .5], [5, 2], [3, .5], [5, .5], [8, 1], [7, 1], [6, 1], [6, 1], [5, 1], [2, .5], [3, .5], [4, 1], [2, 1], [2, .5], [3, .5], [4, 2], [2, .5], [4, .5], [7, .5], [6, .5], [5, 1], [7, 1], [8, 2]], BEAT = .50;
/** 기차 셋을 길 위의 t(0~1)에 놓음 */
export function cars(part, t) { ['d15a', 'd15b', 'd15c'].forEach((n, i) => { const o = part?.[n]; if (!o) return; const [x, z, a] = rail(t - i * .097 / RAIL); o.position.x = x; o.position.z = z; o.rotation.y = a; }); }
const find = (id) => inn?.items.find((q) => q.g.id === id), state = (q) => q.o.userData.fun ??= {};
/** 이 기기에서 움직이기 시작함 */
function run(id, mine = false) {
  const q = find(id); if (!q) return; const S = state(q), [x, y] = spotOf(q), v = mine ? 1 : .6; if (q.g.fun === 'music') { S.t = 0; S.i = 0; S.next = .35; sfx('rope', { v: .3 * v }); } else if (q.g.fun === 'corn') { S.t = 0; S.next = 0; S.n = 0; sfx('lever', { v: .4 * v }); } else if (q.g.fun === 'train') { S.t = 0; S.puff = 0; S.beat = 0; sfx('bell-pick', { v: .5 * v }); } else if (q.g.fun === 'globe') { S.w = 15; sfx('swish', { v: .5 * v }); } else if (q.g.fun === 'fount') { S.t = 0; sfx('splash', { v: .5 * v }); stars(x, y, .62, 12, '#bfe6f7'); }
}
on('fun', (o) => { if (inn && inn.s === o.h && !G.rush) run(o.id); });
/** 단추를 눌러 갖고 놈 */
export async function toy(q) { const m = G.me, [x, y] = spotOf(q); m.want = Math.atan2(x - m.x, -(y - m.y)); m.feel('joy', 2, true); tween(.55, (u) => { m.tilt = .34 * Math.sin(u * Math.PI); }); if (q.g.fun === 'sky') put('sky.' + inn.s, fact('sky.' + inn.s) ? 0 : 1); else { run(q.g.id, true); cast({ k: 'fun', h: inn.s, id: q.g.id }); } await new Promise((r) => setTimeout(r, 650)); m.tilt = 0; if (q.g.fun === 'corn') setTimeout(() => { if (G.me === m) { sfx('chew', { v: .5 }); m.feel('joy', 1.6, true); } }, 2600); }

// ───────── 움직이는 모습 ─────────
let cornG = null, cornM = null, dropG = null, dropM = null;
function kernel() { if (!cornG) { cornG = new THREE.IcosahedronGeometry(.0175, 1); const P = cornG.attributes.position; for (let i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i); const k = 1 + .34 * Math.sin(v3.x * 330 + 1) * Math.sin(v3.y * 300) * Math.sin(v3.z * 310 + 2); P.setXYZ(i, v3.x * k, v3.y * k, v3.z * k); } cornG.computeVertexNormals(); cornM = new THREE.MeshLambertMaterial({ color: '#fff4d2' }); } const o = new THREE.Mesh(cornG, cornM); o.castShadow = true; return o; }
/** 별밤 램프: 방이 어두워지고 텐트 밖이 밤하늘로 바뀜. 별자리 열두 가지가 텐트 둘레를 천천히 돎. 켜고 끈 것은 'sky.자리'로 모두가 함께 앎(나중에 온 친구에게도 켜져 보임). night 0 낮 ~ 1 밤 */
let night = 0, lit = null; const TW = {}, tex1 = (id) => (TW[id] ??= (() => { const t = new THREE.TextureLoader().load(`img/g-${id}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const twinkle = () => (TW.star ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 30); for (const [a, b] of [[0, 'rgba(255,252,230,1)'], [.18, 'rgba(255,240,180,.9)'], [.5, 'rgba(190,200,255,.22)'], [1, 'rgba(190,200,255,0)']]) g.addColorStop(a, b); k.fillStyle = g; k.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const DAY = new THREE.Color('#ffffff'), NIGHT = new THREE.Color(.15, .25, .62), q3 = new THREE.Vector3(), glowOf = (o = {}) => new THREE.Sprite(new THREE.SpriteMaterial({ map: twinkle(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0, ...o }));
function dusk(n) { const W = G.W; if (!W?.sun) return; lit ??= { s: W.sun.intensity, h: W.hemi.intensity, c: W.hemi.color.clone(), n: new THREE.Color('#7f97f2') }; night = n; W.sun.intensity = lit.s * (1 - .88 * n); W.hemi.intensity = lit.h * (1 - .46 * n); W.hemi.color.copy(lit.c).lerp(lit.n, .85 * n); inn?.g.getObjectByName('dome')?.material.color.copy(DAY).lerp(NIGHT, n); if (n <= 0) { lit = null; lights(); } }
/** 밤하늘에 뜨는 것: far 먼 별(점), near 방 안에 떠다니는 별, ring 둘레를 도는 별자리, halo 램프의 빛 */
function heaven(q) {
  const g = new THREE.Group(), { w, d } = inn.hall, far = [0, 1, 2].map((k) => { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q3.set(Math.random() - .5, Math.random() - .62, Math.random() - .5).normalize().multiplyScalar(18.5).toArray(p, i * 3); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(p, 3)); const o = new THREE.Points(b, new THREE.PointsMaterial({ map: twinkle(), color: ['#fff3cf', '#cfe0ff', '#ffffff'][k], size: [15, 10, 22][k] * Math.min(2, devicePixelRatio), sizeAttenuation: false, fog: false, depthWrite: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })); if (k === 2) b.setDrawRange(0, 90); o.renderOrder = -7; o.frustumCulled = false; g.add(o); return o; });
  const near = Array.from({ length: 30 }, () => { const o = glowOf(); o.userData = { x: (Math.random() - .5) * w, y: .16 + Math.random() ** 1.3 * 1.05, z: (Math.random() - .5) * d, p: Math.random() * 6.3, r: .05 + Math.random() ** 2 * .09 }; o.renderOrder = 3; g.add(o); return o; });
  const ring = STARS.map((c, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex1(c.id), transparent: true, depthWrite: false, fog: false, opacity: 0 })); o.userData.a = i / STARS.length * 6.2832; o.renderOrder = -6; g.add(o); return o; }), halo = glowOf({ color: '#9db6ff', depthTest: false }); halo.position.set(q.o.position.x, q.h + .02, q.o.position.z); halo.scale.setScalar(1.15); halo.renderOrder = 4; g.add(halo); inn.g.add(g); return { g, far, near, ring, halo };
}
const TICK = {
  sky(q, S, dt) {
    const on_ = !!fact('sky.' + inn.s); if (S.on != null && S.on !== on_ && !G.rush) sfx(on_ ? 'appear-up' : 'swish', { v: .5, r: .8 }); S.on = on_; if (!on_ && !(S.k > 0)) return; S.k = Math.max(0, Math.min(1, (S.k || 0) + (on_ ? dt / 1.3 : -dt / .7))); const n = S.k * S.k * (3 - 2 * S.k), H = S.H ??= heaven(q), c = G.cam; S.t = (S.t || 0) + dt; dusk(n); H.g.visible = n > .01; H.halo.material.opacity = n * (.50 + .10 * Math.sin(S.t * 1.3));
    H.far.forEach((o, i) => { o.material.opacity = n * (.72 + .28 * Math.sin(S.t * (.9 + i * .5) + i * 2)); }); for (const o of H.near) { const u = o.userData, a = .55 + .45 * Math.sin(S.t * 1.7 + u.p); o.position.set(u.x + Math.sin(S.t * .16 + u.p) * .06, u.y + Math.sin(S.t * .23 + u.p * 2) * .04, u.z); o.material.opacity = n * a; o.scale.setScalar(u.r * (.8 + .35 * a)); }
    /* 카메라에서 13m 떨어진 곳에, 화면 가장자리를 따라 놓음(텐트에 가려졌다 나타남) */ const F = 13, hh = Math.tan(c.fov * Math.PI / 360) * F, ww = hh * c.aspect, s = Math.min(hh, ww) * (c.aspect < 1 ? .40 : .36); for (const o of H.ring) { const a = o.userData.a + S.t * .035; q3.set(Math.cos(a) * ww * .80, Math.sin(a) * hh * .80, -F).applyMatrix4(c.matrixWorld).sub(inn.g.position); o.position.copy(q3); o.scale.setScalar(s * (1 + .03 * Math.sin(S.t * .9 + a * 3))); o.material.opacity = n * .95; }
  },
  music(q, S, dt) { const p = q.o.userData.part?.d12m; if (S.i == null || !p) return; S.t += dt; S.v = Math.min(1, (S.v || 0) + dt * 2); p.rotation.y += dt * 2.0 * S.v; while (S.i < LULL.length && S.t >= S.next) { const [n, b] = LULL[S.i++]; ding('box', NOTE[n - 1] + 12, { v: .8 }); S.next += b * BEAT; const [x, y] = spotOf(q); float1('note', HUE[n - 1], x + (Math.random() - .5) * .22, y, q.h + .30, { w: .10, life: 1.5, up: .34 }); } if (S.i >= LULL.length && S.t > S.next + .5) { S.i = null; S.v = 0; } },
  corn(q, S, dt) {
    if (S.t == null) return; S.t += dt; S.P ??= []; S.next -= dt; if (S.t < 2.6 && S.next <= 0) { S.next = .10 + Math.random() * .09; let p = S.P.find((o) => !o.on); if (!p && S.P.length < 26) { p = { o: kernel() }; q.o.add(p.o); S.P.push(p); } if (p) { Object.assign(p, { on: true, t: 0, x: (Math.random() - .5) * .22, y: .40, z: .125, u: (Math.random() - .5) * .7, v: 1.0 + Math.random() * .75, w: .35 + Math.random() * .55 }); p.o.visible = true; p.o.scale.setScalar(1); if (S.n++ % 2 === 0) sfx('land', { v: .16, r: 2.1 + Math.random() * .7 }); } }
    let live = 0; for (const p of S.P) { if (!p.on) continue; live++; p.t += dt; if (p.y > .014 || p.v > 0) { p.v -= 4.6 * dt; p.x += p.u * dt; p.y += p.v * dt; p.z += p.w * dt; if (p.y < .014) { p.y = .014; if (p.v < -.6) { p.v *= -.32; p.u *= .5; p.w *= .5; } else p.v = 0; } } p.o.position.set(p.x, p.y, p.z); p.o.rotation.set(p.t * 5, p.t * 3, 0); if (p.t > 2.4) { const k = 1 - (p.t - 2.4) / .5; p.o.scale.setScalar(Math.max(.001, k)); if (k <= 0) { p.on = false; p.o.visible = false; } } } if (S.t > 2.6 && !live) S.t = null;
  },
  train(q, S, dt) {
    if (S.t == null) return; S.t += dt; const T = 13, v = .44 * Math.min(1, S.t / 1.1, Math.max(0, (T - S.t) / 1.4)); S.s = ((S.s ?? .22) + v * dt / RAIL) % 1; cars(q.o.userData.part, S.s); S.beat -= dt; if (S.beat <= 0 && v > .06) { S.beat = .085 / v; S.k ^= 1; sfx('tick', { v: S.k ? .16 : .10, r: S.k ? .75 : .95 }); }
    S.puff -= dt; if (S.puff <= 0 && v > .1) { S.puff = .34; const a = q.o.userData.part?.d15a; if (a) { v3.set(.030, .105, 0); a.localToWorld(v3); puff(v3.x, -v3.z, v3.y, 1, .34, '#ffffff'); } } if (S.t >= T) S.t = null;
  },
  globe(q, S, dt) { const p = q.o.userData.part?.d17m; if (!p || !(S.w > .02)) return; p.rotation.y += S.w * dt; S.w *= Math.exp(-.85 * dt); },
  fount(q, S, dt) {
    if (!q.o.userData.ready) return; if (!S.D) { dropG ??= new THREE.SphereGeometry(.0125, 8, 6); dropM ??= new THREE.MeshBasicMaterial({ color: '#c6e9f8', transparent: true, opacity: .92, fog: false }); S.D = Array.from({ length: 24 }, () => { const o = new THREE.Mesh(dropG, dropM); q.o.add(o); return o; }); S.c = 0; } S.c += dt; if (S.t != null) { S.t += dt; if (S.t > 3.2) S.t = null; } const big = S.t == null ? 0 : Math.min(1, S.t * 5, (3.2 - S.t) * 3); S.big = (S.big || 0) + (big - (S.big || 0)) * Math.min(1, dt * 8);
    S.D.forEach((o, i) => { const j = i % 3, n = i < 12 || S.big > .05, vy = 1.12 + .75 * S.big, sec = (vy + Math.sqrt(vy * vy + 4 * 2.6 * .325)) / 5.2, t = ((S.c / sec + (i < 12 ? i / 12 : i / 12 + .04)) % 1) * sec, a = i < 12 ? .12 : (j - 1) * 2.1 + .12, r = (i < 12 ? .27 : .30) * t; o.visible = n; o.position.set(.040 + Math.cos(a) * r, .455 + vy * t - 2.6 * t * t, Math.sin(a) * r); const k = (i < 12 ? 1 : S.big) * (1.15 - .45 * t / sec); o.scale.set(k, k * 1.25, k); });
  },
  swing(q, S, dt) { const p = q.o.userData.part?.c7s; if (!p) return; const [x, y] = spotOf(q), f = q.o.rotation.y; let a = null; for (const c of G.team) { if (!c?.g.visible || !((c.lift || 0) > .1) || Math.hypot(c.x - x, c.y - y) > .42) continue; a = Math.asin(Math.max(-.8, Math.min(.8, ((c.x - x) * Math.sin(f) - (c.y - y) * Math.cos(f)) / LEN))); } S.a = a ?? (S.a || 0) * Math.exp(-1.6 * dt) * (Math.abs(S.a || 0) > .004 ? 1 : 0); p.rotation.x = -S.a; },
};
const LEN = .43;
/** 그네에 앉은 동안 흔들림. 멈추는 함수를 돌려줌 */
export function sway(q, f, lift) { const m = G.me; let t = 0; const off = each((dt) => { t += dt; const a = .40 * Math.min(1, t / 2.2) * Math.sin(t * 2.75); m.x = q.x + Math.sin(f) * LEN * Math.sin(a); m.y = q.y - Math.cos(f) * LEN * Math.sin(a); m.px = m.x; m.py = m.y; m.lift = lift + LEN * (1 - Math.cos(a)); m.tilt = -a * .75; m.face = f; }); return () => { off(); m.tilt = 0; }; }
/** 놀이가 열릴 때 한 번: 방 안의 것들이 움직임 */
export function toys() { let g = 0; each((dt) => { if (!inn) { if (night > 0) dusk(0); return; } if (night > 0 && !inn.items.some((q) => q.g.fun === 'sky' && q.o.userData.fun?.k > 0)) dusk(0); g -= dt; for (const q of inn.items) { const f = q.g.fun; if (f) TICK[f]?.(q, state(q), dt); else if (q.g.glow && g <= 0) { const [x, y] = spotOf(q); stars(x + (Math.random() - .5) * .26, y - .05, .20 + Math.random() * .36, 1, HUE[Math.floor(Math.random() * 8)]); } } if (g <= 0) g = .55; }); }

// ───────── 피아노 ─────────
const SONG = [['작은 별', '1155665 4433221 5544332 5544332 1155665 4433221'], ['비행기', '3212333 222 355 3212333 22321'], ['나비야', '533 422 1234555 5333 422 1355333 2222234 3333345 533 422 1355333'], ['기쁨의 노래', '33455432 1123322 33455432 1123211']].map(([n, t]) => [n, t.replace(/ /g, '').split('').map((q) => +q - 1)]);
const chime = (n, x, y, v) => { ding('piano', NOTE[n], { v }); float1('note', HUE[n], x + (n - 3.5) * .055, y, .60, { w: .13, life: 1.3, up: .42 }); };
on('key', (o) => { if (!inn || inn.s !== o.h || G.rush) return; const q = inn.items.find((i) => i.g.fun === 'piano'); if (q) chime(o.n, ...spotOf(q), .6); });
/** 건반을 띄우고 '일어서기'를 누를 때까지 */
export function piano(q) {
  return new Promise((ok) => {
    const [x, y] = spotOf(q), m = G.me; let P = document.getElementById('piano'); if (!P) { P = el('section'); P.id = 'piano'; document.body.append(P); } const top = el('div', 'songs'), tell = el('p', 'tell_'), row = el('div', 'keys'); let song = null, i = 0, off = () => {};
    const keys = NAME.map((n, k) => { const b = el('button', '', n); b.style.setProperty('--c', HUE[k]); b.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(k); }); row.append(b); return b; }), light = () => { keys.forEach((b, k) => b.classList.toggle('next', !!song && song[1][i] === k)); };
    const say = () => { tell.textContent = song ? `${song[0]} · 반짝이는 건반을 눌러요 (${i}/${song[1].length})` : '마음대로 쳐 봐요'; }, chips = [['마음대로', null], ...SONG.map((s) => [s[0], s])].map(([n, s]) => { const b = el('button', '', n); b.onclick = () => { sfx('tap'); song = s; i = 0; pick(b); }; top.append(b); return b; }), pick = (b) => { chips.forEach((c) => c.classList.toggle('on', c === b)); light(); say(); };
    const hit = (k) => { const b = keys[k]; b.classList.remove('down'); void b.offsetWidth; b.classList.add('down'); chime(k, x, y, 1); cast({ k: 'key', h: inn.s, n: k }); m.feel('joy', 1.2, true); if (!song || song[1][i] !== k) return; i++; if (i >= song[1].length) { const n = song[0]; song = null; pick(chips[0]); tell.textContent = `${n}, 한 곡을 다 쳤어요!`; setTimeout(() => { sfx('win', { v: .6 }); stars(x, y, .8, 26, '#ffd65a'); m.feel('wow', 2.4, true); }, 420); return; } light(); say(); };
    const kd = (e) => { const k = '12345678'.indexOf(e.key); if (k >= 0 && !e.repeat) hit(k); }, up = el('button', 'quiet', '일어서기'); up.onclick = () => { sfx('tap'); off(); }; top.append(up); P.replaceChildren(top, tell, row); P.hidden = false; document.body.classList.add('piano_'); addEventListener('keydown', kd); pick(chips[0]);
    const watch = each(() => { if (!inn) off(); }); off = () => { watch(); removeEventListener('keydown', kd); P.hidden = true; document.body.classList.remove('piano_'); off = () => {}; ok(); };
  });
}
