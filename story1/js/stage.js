// 화면·카메라·조작. 짧게 누르면 그곳으로 걸어가고, 누른 채 끌면 조이스틱. 방향키도 됨
import * as THREE from 'three';
import { buildWorld, at } from './world.js';
import { U } from './look.js';
import { sfx } from './sound.js';
const $ = (i) => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const G = { t: 0, dt: 0, actors: [], every: [], blocks: [], me: null, on: false, spots: [], manual: false };
let R, scene, cam, W, canvas; const ray = new THREE.Raycaster();
export const get = async (u, how = 'json') => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
export async function setup() {
  canvas = $('gl'); R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, .3, 220);
  W = await buildWorld(scene, (n) => get(`data/${n}.json`), { shadow: 1536 }); G.blocks = W.blocks.map(([x, y, r]) => ({ x, y, r })); fit(); addEventListener('resize', fit); input(); Object.assign(G, { W, scene, cam, R }); return G;
}
// ── 화면 크기와 화질: 느리면 저절로 점 수를 줄이고, 그래도 느리면 그림자를 줄임 ──
let q = 1, slow = 0, quick = 0; const TOP = 1.5e6;
export function fit() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(TOP / (w * h))) * q; R.setPixelRatio(Math.max(.6, pr)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
/** 지금 화질: 점 수 비율, 그림자 크기, 그리는 점 */
export const quality = () => ({ q, shadow: W?.sun.shadow.mapSize.x, w: canvas?.width, h: canvas?.height });
function pace(ms) { if (G.manual) return; if (ms > 34) slow++; else if (ms < 22) quick++; if (slow > 50) { slow = quick = 0; if (q > .55) { q *= .82; fit(); } else if (W.sun.shadow.mapSize.x > 800) { W.sun.shadow.mapSize.setScalar(768); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; } } else if (quick > 400) { slow = quick = 0; } }
// ── 카메라: 보는 곳(x, y, h), 보이는 너비 w(m), 세로 화면에서도 꼭 보여야 하는 너비 min, 내려보는 각 pit, 도는 각 yaw(도), 옆으로 밀기 px·py(돌판이 가린 만큼) ──
export const view = { x: 0, y: 0, h: .3, w: 5.6, pit: 41, yaw: 0, px: 0, py: 0, min: 0 }, goal = { ...view }; let k = 3.2, follow = true, shakeT = -9, shakeK = 0; const v3 = new THREE.Vector3();
/** 카메라를 정해진 곳으로. follow = 다시 고양이를 따라감. now = 바로 */
export function shot(o, { now = false, speed = 3.2 } = {}) { k = speed; if (o === 'follow') { follow = true; Object.assign(goal, { w: 5.6, pit: 41, yaw: 0, h: .3, min: 0 }); aim(); } else { follow = false; Object.assign(goal, { yaw: 0, pit: 41, h: .3, min: 0 }, o); } if (now) Object.assign(view, goal, { px: view.px, py: view.py }); }
const aim = () => { if (!G.me) return; const m = G.me; goal.x = clamp(m.x + (m.lead?.x || 0), -4.6, 8.2); goal.y = clamp(m.y + .15 + (m.lead?.y || 0), -4.4, 2.6); goal.h = .3 + Math.max(0, (m.h || 0) * .8); };
export const shake = (s = 1) => { shakeT = G.t; shakeK = s; };
function camera(dt) {
  const b = document.body.classList.contains('writing'), port = innerHeight > innerWidth; goal.px = b && !port ? .25 : 0; goal.py = b && port ? .24 : !b && (document.body.classList.contains('talking') || document.body.classList.contains('low')) ? .10 + clamp((cam.aspect - 1.6) * .17, 0, .08) : 0; if (follow) aim(); const e = 1 - Math.exp(-dt * k); for (const n in view) view[n] += (goal[n] - view[n]) * e;
  const A = cam.aspect, w = Math.max(view.min, view.w * Math.sqrt(A / 1.5)) * (1 + view.px * .9) * (1 + Math.max(0, view.py - .10) * 1.05), d = w / 2 / Math.tan(cam.fov * Math.PI / 360) / A, p = view.pit * Math.PI / 180, y = view.yaw * Math.PI / 180, s = G.t - shakeT, q = s < .6 ? (1 - s / .6) ** 2 * .05 * shakeK : 0; v3.copy(at(view.x, view.y, view.h)); v3.x += Math.sin(s * 71) * q; v3.y += Math.sin(s * 53) * q;
  cam.position.set(v3.x + Math.sin(y) * Math.cos(p) * d, v3.y + Math.sin(p) * d, v3.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(v3); const iw = innerWidth, ih = innerHeight; if (view.px > .003 || view.py > .003) cam.setViewOffset(iw, ih, view.px * iw, view.py * ih, iw, ih); else if (cam.view) cam.clearViewOffset(); W.focus(v3, clamp(view.w * .95, 4.2, 9));
}
/** 세계의 점 → 화면의 점 */
export function screen(x, y, h) { const p = at(x, y, h).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z < 1]; }
// ── 걸을 수 있는 곳 ──
/** 부두처럼 바다 위에 놓인 길: {a, b, w 반너비, h 높이} */
export const decks = [];
const deckAt = (x, y) => { for (const d of decks) { const vx = d.b[0] - d.a[0], vy = d.b[1] - d.a[1], L = Math.hypot(vx, vy), u = ((x - d.a[0]) * vx + (y - d.a[1]) * vy) / L, s = Math.abs((x - d.a[0]) * -vy + (y - d.a[1]) * vx) / L; if (u > -.05 && u < L + .05 && s < d.w + .05) return { d, f: Math.min(u + .3, L - u, d.w - s) }; } return null; };
export const room = (x, y) => { const f = W.free(x, y), d = deckAt(x, y); return d ? Math.max(f, d.f) : f; };
export const height = (x, y) => { const d = deckAt(x, y), g = W.hAt(x, y); return d ? Math.max(g, d.d.h) : g; };
/** 움직인 뒤 막힌 곳에서 밀어냄 */
function slide(m) {
  const r = m.r; for (let n = 0; n < 3; n++) { const f = room(m.x, m.y); if (f < r) { const e = .06, gx = room(m.x + e, m.y) - room(m.x - e, m.y), gy = room(m.x, m.y + e) - room(m.x, m.y - e), L = Math.hypot(gx, gy) || 1; m.x += gx / L * (r - f); m.y += gy / L * (r - f); } else break; }
  for (const b of G.blocks) { if (b.off) continue; if (b.seg) { const [x0, y0, x1, y1] = b.seg, vx = x1 - x0, vy = y1 - y0, u = clamp(((m.x - x0) * vx + (m.y - y0) * vy) / (vx * vx + vy * vy), 0, 1), dx = m.x - x0 - vx * u, dy = m.y - y0 - vy * u, d = Math.hypot(dx, dy), q = b.r + r; if (d < q && d > 1e-5) { m.x += dx / d * (q - d); m.y += dy / d * (q - d); } } else { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy), q = b.r + r; if (d < q && d > 1e-5) { m.x += dx / d * (q - d); m.y += dy / d * (q - d); } } }
}
const open = (x, y, r) => { if (room(x, y) < r) return false; for (const b of G.blocks) { if (b.off) continue; let d; if (b.seg) { const [x0, y0, x1, y1] = b.seg, vx = x1 - x0, vy = y1 - y0, u = clamp(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1); d = Math.hypot(x - x0 - vx * u, y - y0 - vy * u); } else d = Math.hypot(x - b.x, y - b.y); if (d < b.r + r) return false; } return true; };
/** 누른 곳까지의 길(칸 0.2m). 갈 수 없는 곳이면 가장 가까운 곳까지 */
const Q0 = .2, X0 = -7, Y0 = -5, NX = 80, NY = 52;
export function route(m, tx, ty) {
  const id = (i, j) => j * NX + i, ci = (x) => clamp(Math.round((x - X0) / Q0), 0, NX - 1), cj = (y) => clamp(Math.round((y - Y0) / Q0), 0, NY - 1), s = id(ci(m.x), cj(m.y)), g = [ci(tx), cj(ty)], from = new Int32Array(NX * NY).fill(-1), cost = new Float32Array(NX * NY).fill(1e9), heap = [[0, s]]; cost[s] = 0; from[s] = s; let best = s, bd = 1e9, ok = {};
  const free = (n) => (ok[n] ??= open(X0 + n % NX * Q0, Y0 + Math.floor(n / NX) * Q0, m.r * .95)), H = (n) => Math.hypot(n % NX - g[0], Math.floor(n / NX) - g[1]);
  while (heap.length) { let a = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[a][0]) a = i; const [, n] = heap.splice(a, 1)[0], h = H(n); if (h < bd) { bd = h; best = n; if (h < .5) break; } const i = n % NX, j = Math.floor(n / NX); for (const [di, dj, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]]) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= NX || y >= NY) continue; const p = id(x, y); if (!free(p)) continue; const v = cost[n] + c; if (v < cost[p]) { cost[p] = v; from[p] = n; heap.push([v + H(p), p]); } } if (heap.length > 900) break; }
  const P = []; for (let n = best; from[n] !== n; n = from[n]) P.unshift([X0 + n % NX * Q0, Y0 + Math.floor(n / NX) * Q0]); if (bd < .75 && open(tx, ty, m.r * .9)) P.push([tx, ty]);
  const out = []; let c = [m.x, m.y]; const see = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .1); for (let i = 1; i < n; i++) if (!open(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, m.r * .95)) return false; return true; }; for (let i = 0; i < P.length;) { let j = P.length - 1; while (j > i && !see(c, P[j])) j--; out.push(P[j]); c = P[j]; i = j + 1; } return out;
}
// ── 조작 ──
const stick = { x: 0, y: 0, id: null, sx: 0, sy: 0, far: false, t: 0 }, held = new Set();
export const tapSpot = { f: null };      // 눌러서 쓰는 것이 먼저 있으면 여기서 가로챔: (화면 x, y) => true
function input() {
  const base = $('stick'), knob = $('knob');
  canvas.addEventListener('pointerdown', (e) => { if (stick.id != null) return; stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.far = false; stick.t = performance.now(); try { canvas.setPointerCapture(e.pointerId); } catch { /* 괜찮음 */ } });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const dx = e.clientX - stick.sx, dy = e.clientY - stick.sy, L = Math.hypot(dx, dy), max = 58; if (!stick.far && L < 14) return; if (!stick.far) { stick.far = true; if (G.on) { base.style.left = stick.sx + 'px'; base.style.top = stick.sy + 'px'; base.classList.add('live'); } } const q = Math.min(1, L / max); stick.x = dx / (L || 1) * q; stick.y = -dy / (L || 1) * q; knob.style.transform = `translate(${stick.x * 44}px, ${-stick.y * 44}px)`; if (G.me) G.me.path = null; });
  const up = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; base.classList.remove('live'); base.style.left = base.style.top = ''; if (!stick.far && e.type === 'pointerup' && performance.now() - stick.t < 600) tap(e.clientX, e.clientY); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => { if (/^Arrow|^Key[WASD]$/.test(e.code)) { held.add(e.code); if (G.me) G.me.path = null; if (e.code.startsWith('Arrow')) e.preventDefault(); } }); addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => { held.clear(); stick.x = stick.y = 0; stick.id = null; });
}
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
export function pick(sx, sy, h = 0) { plane.constant = -h; ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), cam); return ray.ray.intersectPlane(plane, hitP) ? [hitP.x, -hitP.z] : null; }
function tap(sx, sy) { if (tapSpot.f?.(sx, sy)) return; if (!G.on || !G.me) return; const p = pick(sx, sy); if (!p) return; G.me.path = route(G.me, p[0], p[1]); if (G.me.path.length) { mark(...G.me.path[G.me.path.length - 1]); sfx('step', { v: .5 }); } }
let ring = null; function mark(x, y) { if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(.09, .125, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); ring.renderOrder = 3; scene.add(ring); } ring.position.copy(at(x, y, height(x, y) + .02)); ring.userData.t = G.t; ring.visible = true; }
const WALK = 1.9; let stepT = 0;
function move(dt) {
  const m = G.me; if (!m) return; let vx = 0, vy = 0; if (G.on) { vx = stick.x; vy = stick.y; const K = (a, b) => (held.has(a) || held.has(b) ? 1 : 0); vx += K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'); vy += K('ArrowUp', 'KeyW') - K('ArrowDown', 'KeyS'); const L = Math.hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; } if (L < .12) { vx = vy = 0; } }
  let sp = WALK; if (!vx && !vy && m.path?.length) { const [tx, ty] = m.path[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (d < .06 || (m.stuck = Math.hypot(m.x - (m.ox ?? 9), m.y - (m.oy ?? 9)) < sp * dt * .2 ? (m.stuck || 0) + 1 : 0) > 24) { m.path.shift(); m.stuck = 0; } else { vx = dx / d; vy = dy / d; if (m.path.length === 1) sp = Math.min(sp, .5 + d * 4); } }
  m.ox = m.x; m.oy = m.y; if (vx || vy) { m.x += vx * sp * dt; m.y += vy * sp * dt; slide(m); m.turn(Math.atan2(vx, -vy), dt, 11); if (G.t - stepT > .27) { stepT = G.t; sfx('step', { v: .28 }); } } if (!m.path?.length && m.path) { m.path = null; m.arrived?.(); }
}
/** 배우를 그 자리까지 걸어가게 함(이야기 장면에서). 막힌 곳은 스스로 피함 */
export function walk(m, x, y, { v = 1.5, face = null, direct = false } = {}) { return new Promise((ok) => { const P = direct ? [[x, y]] : route(m, x, y); m.go = { P, v, face, ok }; if (!P.length) { m.go = null; if (face != null) m.want = face; ok(); } }); }
function errands(dt) { for (const m of G.actors) { const g = m.go; if (g) { const [tx, ty] = g.P[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = g.v * dt; if (d <= s) { m.x = tx; m.y = ty; g.P.shift(); if (!g.P.length) { m.go = null; if (g.face != null) m.want = g.face; g.ok(); } } else { m.x += dx / d * s; m.y += dy / d * s; m.turn(Math.atan2(dx, -dy), dt, 10); m.want = null; } } else if (m.want != null) m.turn(m.want, dt, 7); } }
/** 곁에서 졸졸 따라다님 */
export function tag(m, who, gap = .75) { m.tag = who ? { who, gap } : null; }
function tags(dt) { for (const m of G.actors) if (m.tag && !m.go) { const w = m.tag.who, dx = w.x - m.x, dy = w.y - m.y, d = Math.hypot(dx, dy); if (d > m.tag.gap + .25 || (m.near && d > m.tag.gap)) { m.near = true; const s = Math.min(d > 1.7 ? 2.3 : 1.7, (d - m.tag.gap) * 5) * dt; m.x += dx / d * s; m.y += dy / d * s; slide(m); m.turn(Math.atan2(dx, -dy), dt, 9); m.want = null; if (d > 4) { m.x = w.x - .8; m.y = w.y - .4; } } else m.near = false; if (d < .40 && d > 1e-4 && !m.near) { const k = Math.min(1, dt * 9) * (.40 - d); m.x -= dx / d * k; m.y -= dy / d * k; slide(m); } } }
// ── 매 장면 ──
let last = null, raf = 0; export const wait = (s) => new Promise((ok) => { const end = G.t + s, f = () => { if (G.t >= end) { G.every.splice(G.every.indexOf(f), 1); ok(); } }; G.every.push(f); });
/** s 초 동안 f(0~1) */
export const tween = (s, f, ease = (u) => u) => new Promise((ok) => { const t0 = G.t, g = () => { const u = Math.min(1, (G.t - t0) / s); f(ease(u), u); if (u >= 1) { G.every.splice(G.every.indexOf(g), 1); ok(); } }; G.every.push(g); });
export const E = { io: (u) => u * u * (3 - 2 * u), out: (u) => 1 - (1 - u) ** 3, in: (u) => u ** 3, back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, bounce: (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + .75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + .9375; return n * (u -= 2.625 / d) * u + .984375; } };
export function frame(dt) {
  G.dt = dt; G.t += dt; window.__clock = G.t; for (const f of [...G.every]) f(dt); move(dt); errands(dt); tags(dt); for (const a of G.actors) a.tick(dt, G.t); if (ring?.visible) { const u = (G.t - ring.userData.t) / .5; ring.visible = u < 1; ring.scale.setScalar(1.3 - .5 * u); ring.material.opacity = 1 - u; } camera(dt); W.tick(G.t); G.late?.(dt); if (!G.blind) R.render(scene, cam);
}
export function run() { const loop = (n) => { raf = requestAnimationFrame(loop); if (G.manual || G.hold) { last = n; return; } const ms = last == null ? 16 : n - last; last = n; pace(ms); frame(Math.min(.05, ms / 1000)); }; raf = requestAnimationFrame(loop); }
