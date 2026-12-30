// 화면·카메라·조작. 짧게 누르면 그곳으로 걸어가고, 누른 채 끌면 조이스틱. 방향키도 됨
// 여럿이 함께: 내 고양이만 내가 움직이고, 친구 고양이는 그 패드가 알려 준 자리로 부드럽게 따라감. TV 는 모두가 보이게 비춤
import * as THREE from 'three';
import { buildWorld, at, LAND } from './world.js';
import { lite } from './look.js';
import { sfx } from './sound.js';
import { me, cast, on } from './net.js';
const $ = (i) => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** team = 세 자리의 고양이(없으면 null), mid = 그 한가운데, roam = 저마다 돌아다니는 동안의 이름(null 이면 이야기가 움직임), hands = 패드로 무언가 하는 동안, rush = 늦어서 빨리 따라잡는 중, dark = 화면을 그리지 않아도 됨, cover = 푸는 화면이 다 덮어서 그리지 않아도 됨 */
export const G = { t: 0, dt: 0, actors: [], every: [], blocks: [], me: null, on: false, spots: [], manual: false, team: [null, null, null], mid: { x: 0, y: 0 }, roam: null, hands: false, rush: false, dark: false, cover: false, gap: .34, away: () => false, stay: false };      // gap = 고양이끼리 떨어지는 거리, away(자리) = 그 아이가 지금 없음(co.js 가 채움), stay = 없는 아이의 고양이가 따라다니지 않고 서 있음
let R, scene, cam, W, canvas; const ray = new THREE.Raycaster();
/** 파일 받기. 올릴 때 tools/pack3.py 가 window.__v 에 파일마다 표식을 적어 두어, 파일이 바뀌면 옛것을 쓰지 않음 */
export const get = async (u, how = 'json') => { const h = window.__v?.[u], r = await fetch(h ? `${u}?${h}` : u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
export async function setup(place) {
  canvas = $('gl'); R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; { const S = R.shadowMap, draw = S.render; S.render = (l, s, c) => { if (!S.autoUpdate && !S.needsUpdate) return; const m = c.layers.mask, was = []; c.layers.enable(LAND); c.layers.enable(0); s.traverseVisible((o) => { const g = o.isMesh && o.castShadow && lite(o.geometry); if (g) { was.push(o, o.geometry); o.geometry = g; } }); try { draw.call(S, l, s, c); } finally { for (let i = 0; i < was.length; i += 2) was[i].geometry = was[i + 1]; c.layers.mask = m; } }; } /* 그림자는 늘 땅과 물건 모두의 것이고, 가벼운 모양으로 그림 */ scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, .3, 220);
  W = await buildWorld(scene, (n) => get(`data/${n}.json`), { shadow: 1536, ...(place ? { place } : {}) }); G.blocks = W.blocks.map(([x, y, r]) => ({ x, y, r })); W.detail(grade); fit(); addEventListener('resize', fit); input(); Object.assign(G, { W, scene, cam, R }); return G;
}
// ── 화면 크기와 화질. 아주 높음·높음·중간·낮음은 선생님이 고름(gfx.js) ──
// 높음은 고양이와 물건만 촘촘히 그리고 땅·나무·풀·바위·하늘(층 LAND)은 중간 값으로 그려 뒤에 깖. 아주 높음은 고른 그대로, 나머지는 느리면 저절로 점 수를 줄이고 그래도 느리면 그림자를 줄임
const GRADE = [{ top: .62e6, shade: 768, auto: true, low: .5, grass: .5 }, { top: 1.5e6, shade: 1536, auto: true, low: .6, grass: 1 }, { top: 3.4e6, back: 1.5e6, shade: 1536, auto: true, low: .6, grass: 1 }, { top: 3.4e6, shade: 2048, auto: false, low: 1, grass: 1 }];
let q = 1, slow = 0, quick = 0, grade = 1, beat = 0;
export function fit() { const w = innerWidth, h = innerHeight, g = GRADE[grade], pr = Math.min(grade > 1 ? 2 : devicePixelRatio || 1, 2, Math.sqrt(g.top / (w * h))) * q; R.setPixelRatio(Math.max(g.low, pr)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
const shade = (n) => { const s = W.sun.shadow; if (s.mapSize.x === n) return; s.mapSize.setScalar(n); s.map?.dispose(); s.map = null; };
/** 그래픽 단계 0 낮음 · 1 중간 · 2 높음 · 3 아주 높음. 놀이 중에도 바로 바뀜 */
export function graphics(n) { n = GRADE[n] ? +n : 1; if (!W || n === grade) return; grade = n; W.detail(n); q = 1; slow = quick = 0; const g = GRADE[n]; shade(g.shade); for (const m of W.grass) m.count = Math.ceil(m.userData.all * g.grass); R.shadowMap.autoUpdate = n > 0; R.shadowMap.needsUpdate = true; if (!g.back && back) { back.rt.dispose(); back.rt.depthTexture.dispose(); back.m.dispose(); back = null; } fit(); }
/** 뒤에 까는 배경 한 장(색과 깊이) */
let back = null, sees = 0;
function backdrop() {
  const g = GRADE[grade], k = Math.min(1, Math.sqrt(g.back / (innerWidth * innerHeight)) * q / R.getPixelRatio()), w = Math.max(2, Math.round(canvas.width * k)), h = Math.max(2, Math.round(canvas.height * k));
  if (!back) { const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); rt.texture.internalFormat = 'SRGB8_ALPHA8'; rt.texture.generateMipmaps = false; const m = new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, uniforms: { c: { value: rt.texture }, z: { value: rt.depthTexture } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D c, z; void main(){ gl_FragColor = vec4(texture2D(c, v).rgb, 1.0); gl_FragDepth = texture2D(z, v).r;\n#include <colorspace_fragment>\n}' }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); o.frustumCulled = false; o.layers.enable(LAND); s.add(o); back = { rt, m, s }; }
  if (back.rt.width !== w || back.rt.height !== h) back.rt.setSize(w, h); return back;
}
/** 한 장면을 그림 */
function paint() {
  if (!GRADE[grade].back) { cam.layers.enable(LAND); return R.render(scene, cam); }
  if (!(sees++ % 20)) scene.traverse((o) => { if (o.isLight) o.layers.enable(LAND); });
  const b = backdrop(), S = R.shadowMap; cam.layers.set(LAND); S.autoUpdate = false; S.needsUpdate = true; R.setRenderTarget(b.rt); R.render(scene, cam); R.setRenderTarget(null); R.autoClear = false; R.clear(); R.render(b.s, cam); cam.layers.set(0); R.render(scene, cam); R.autoClear = true; S.autoUpdate = true;
}
/** 지금 화질: 단계, 점 수 비율, 그림자 크기, 그리는 점 */
export const quality = () => ({ grade, q, shadow: W?.sun.shadow.mapSize.x, w: canvas?.width, h: canvas?.height });
function pace(ms) { if (G.manual || !GRADE[grade].auto) return; if (ms > 34) slow++; else if (ms < 22) quick++; if (slow > 50) { slow = quick = 0; if (q > .55) { q *= .82; fit(); } else shade(Math.min(768, W.sun.shadow.mapSize.x)); } else if (quick > 400) { slow = quick = 0; } }
// ── 카메라: 보는 곳(x, y, h), 보이는 너비 w(m), 세로 화면에서도 꼭 보여야 하는 너비 min, 내려보는 각 pit, 도는 각 yaw(도), 옆으로 밀기 px·py(돌판이 가린 만큼) ──
export const view = { x: 0, y: 0, h: .3, w: 5.6, pit: 41, yaw: 0, px: 0, py: 0, min: 0 }, goal = { ...view }; let k = 3.2, follow = true, shakeT = -9, shakeK = 0; const v3 = new THREE.Vector3();
/** 카메라를 정해진 곳으로. follow = 다시 고양이를 따라감. now = 바로 */
export function shot(o, { now = false, speed = 3.2 } = {}) { k = speed; if (o === 'follow') { follow = true; Object.assign(goal, { w: 5.6, pit: 41, yaw: 0, h: .3, min: 0 }); (me.role === 'tv' ? aimAll : aim)(); } else { follow = false; Object.assign(goal, { yaw: 0, pit: 41, h: .3, min: 0 }, o); } if (now) Object.assign(view, goal, { px: view.px, py: view.py }); }
const aim = () => { if (!G.me) return; const m = G.me; const [x0, x1, y0, y1] = W.place.bound; goal.x = clamp(m.x + (m.lead?.x || 0), x0, x1); goal.y = clamp(m.y + .15 + (m.lead?.y || 0), y0, y1); goal.h = .3 + Math.max(0, (m.h || 0) * .8); };
/** TV: 세 고양이가 다 보이게 */
function aimAll() { const L = G.team.filter((c) => c?.g.visible && c.x < 30); if (!L.length) return; const x = L.map((c) => c.x), y = L.map((c) => c.y), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); const [x0, x1, y0, y1] = W.place.bound; goal.x = clamp((a + b) / 2, x0 + 1.2, x1 - 1); goal.y = clamp((c + d) / 2 + .35, y0 + .4, y1 - .6); goal.w = clamp(Math.max(b - a + 3.2, (d - c + 2.4) * 1.55), 6.4, 13.5); goal.pit = 43; goal.h = .3; }
export const shake = (s = 1) => { shakeT = G.t; shakeK = s; };
function camera(dt) {
  const b = document.body.classList.contains('writing'), port = innerHeight > innerWidth; goal.px = document.body.classList.contains('shop_') ? (port ? .315 : .295) : document.body.classList.contains('deco_') && !port ? .19 : b && !port ? .25 : document.body.classList.contains('chart') && !port ? -.23 : 0; goal.py = document.body.classList.contains('deco_') ? (port ? .20 : 0) : b && port ? .32 : !b && (document.body.classList.contains('talking') || document.body.classList.contains('low')) ? (me.role === 'tv' ? .14 : .10) + clamp((cam.aspect - 1.6) * .17, 0, .08) : 0; if (follow) (me.role === 'tv' ? aimAll : aim)(); const e = 1 - Math.exp(-dt * k); for (const n in view) view[n] += (goal[n] - view[n]) * e;
  const A = cam.aspect, w = Math.max(view.min, view.w * Math.sqrt(A / 1.5)) * (1 + Math.abs(view.px) * .9) * (1 + Math.max(0, view.py - .10) * 1.05), d = w / 2 / Math.tan(cam.fov * Math.PI / 360) / A, p = view.pit * Math.PI / 180, y = view.yaw * Math.PI / 180, s = G.t - shakeT, q = s < .6 ? (1 - s / .6) ** 2 * .05 * shakeK : 0; v3.copy(at(view.x, view.y, view.h)); v3.x += Math.sin(s * 71) * q; v3.y += Math.sin(s * 53) * q;
  cam.position.set(v3.x + Math.sin(y) * Math.cos(p) * d, v3.y + Math.sin(p) * d, v3.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(v3); const iw = innerWidth, ih = innerHeight; if (Math.abs(view.px) > .003 || view.py > .003) cam.setViewOffset(iw, ih, view.px * iw, view.py * ih, iw, ih); else if (cam.view) cam.clearViewOffset(); W.focus(v3, clamp(view.w * .95, 4.2, 9));
}
/** 세계의 점 → 화면의 점 */
export function screen(x, y, h) { const p = at(x, y, h).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z < 1]; }
// ── 걸을 수 있는 곳 ──
/** 부두처럼 바다 위에 놓인 길: {a, b, w 반너비, h 높이, pad 양 끝이 땅에 닿은 다리면 땅 쪽으로 더 걸어 나갈 길이(높이는 그대로 땅)}. pad 가 없으면 b 쪽은 바다 */
export const decks = [];
const deckAt = (x, y) => { for (const d of decks) { const vx = d.b[0] - d.a[0], vy = d.b[1] - d.a[1], L = Math.hypot(vx, vy), u = ((x - d.a[0]) * vx + (y - d.a[1]) * vy) / L, s = Math.abs((x - d.a[0]) * -vy + (y - d.a[1]) * vx) / L, e = d.pad || 0; if (u > -.05 - e && u < L + .05 + e && s < d.w + .05) return { d, on: u > -.05 && u < L + .05, f: Math.min(u + .3 + e, e ? L - u + .3 + e : L - u, d.w - s) }; } return null; };
/** 바다에서 솟아오른 작은 섬 {x, y 가운데, hx, hy 반너비, p 모서리(클수록 네모), h 높이, on} */
export const isles = []; const isleAt = (x, y) => { let b = null; for (const q of isles) { if (!q.on) continue; const f = (1 - Math.pow(Math.pow(Math.abs(x - q.x) / q.hx, q.p) + Math.pow(Math.abs(y - q.y) / q.hy, q.p), 1 / q.p)) * Math.min(q.hx, q.hy); if (f > -.3 && (!b || f > b.f)) b = { q, f }; } return b; };
/** 텐트 안처럼 섬과 떨어져 있는 네모난 방 {x, y 가운데, w, d} */
export const halls = []; const hallAt = (x, y) => (x < 30 ? null : halls.find((h) => Math.abs(x - h.x) < h.w / 2 + 1.5 && Math.abs(y - h.y) < h.d / 2 + 1.5));
export const room = (x, y) => { if (x > 30) { const h = hallAt(x, y); return h ? Math.min(h.w / 2 - Math.abs(x - h.x), h.d / 2 - Math.abs(y - h.y)) + .05 : 1; } const f = W.free(x, y), d = deckAt(x, y), i = isles.length ? isleAt(x, y) : null, v = d ? Math.max(f, d.f) : f; return i ? Math.max(v, i.f - .14) : v; };
export const height = (x, y) => { if (x > 30) return 0; const d = deckAt(x, y), i = isles.length ? isleAt(x, y) : null, g = i && i.f > 0 ? Math.max(W.hAt(x, y), i.q.h) : W.hAt(x, y); return d?.on ? Math.max(g, d.d.h) : g; };
/** 움직인 뒤 막힌 곳에서 밀어냄 */
function slide(m) {
  const r = m.r; for (let n = 0; n < 3; n++) { const f = room(m.x, m.y); if (f < r) { const e = .06, gx = room(m.x + e, m.y) - room(m.x - e, m.y), gy = room(m.x, m.y + e) - room(m.x, m.y - e), L = Math.hypot(gx, gy) || 1; m.x += gx / L * (r - f); m.y += gy / L * (r - f); } else break; }
  for (const b of G.blocks) { if (b.off) continue; if (b.seg) { const [x0, y0, x1, y1] = b.seg, vx = x1 - x0, vy = y1 - y0, u = clamp(((m.x - x0) * vx + (m.y - y0) * vy) / (vx * vx + vy * vy), 0, 1), dx = m.x - x0 - vx * u, dy = m.y - y0 - vy * u, d = Math.hypot(dx, dy), q = b.r + r; if (d < q && d > 1e-5) { m.x += dx / d * (q - d); m.y += dy / d * (q - d); } } else { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy), q = b.r + r; if (d < q && d > 1e-5) { m.x += dx / d * (q - d); m.y += dy / d * (q - d); } } }
}
G.slide = slide;
const open = (x, y, r) => { if (room(x, y) < r) return false; for (const b of G.blocks) { if (b.off) continue; let d; if (b.seg) { const [x0, y0, x1, y1] = b.seg, vx = x1 - x0, vy = y1 - y0, u = clamp(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1); d = Math.hypot(x - x0 - vx * u, y - y0 - vy * u); } else d = Math.hypot(x - b.x, y - b.y); if (d < b.r + r) return false; } return true; };
/** 누른 곳까지의 길(칸 0.2m). 갈 수 없는 곳이면 가장 가까운 곳까지 */
const Q0 = .2; let NX = 80, NY = 52, RX = -7, RY = -5; /** 길을 찾는 범위(섬이 넓어지면 늘림): 왼쪽 아래 x, y 와 칸 수 */ export const mapSize = (x, y, w, h) => { RX = x; RY = y; NX = Math.round(w / Q0); NY = Math.round(h / Q0); };
export function route(m, tx, ty) {
  const H0 = hallAt(m.x, m.y), X0 = H0 ? H0.x - 8 : RX, Y0 = H0 ? H0.y - 5 : RY, id = (i, j) => j * NX + i, ci = (x) => clamp(Math.round((x - X0) / Q0), 0, NX - 1), cj = (y) => clamp(Math.round((y - Y0) / Q0), 0, NY - 1), s = id(ci(m.x), cj(m.y)), g = [ci(tx), cj(ty)], from = new Int32Array(NX * NY).fill(-1), cost = new Float32Array(NX * NY).fill(1e9), heap = [[0, s]]; cost[s] = 0; from[s] = s; let best = s, bd = 1e9, ok = {};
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
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const dx = e.clientX - stick.sx, dy = e.clientY - stick.sy, L = Math.hypot(dx, dy), max = 58; if (!stick.far && L < 14) return; if (!stick.far) { stick.far = true; if (G.on || G.carry) { base.style.left = stick.sx + 'px'; base.style.top = stick.sy + 'px'; base.classList.add('live'); } } const q = Math.min(1, L / max); stick.x = dx / (L || 1) * q; stick.y = -dy / (L || 1) * q; knob.style.transform = `translate(${stick.x * 44}px, ${-stick.y * 44}px)`; if (G.me) G.me.path = null; });
  const up = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; base.classList.remove('live'); base.style.left = base.style.top = ''; if (!stick.far && e.type === 'pointerup' && performance.now() - stick.t < 600) tap(e.clientX, e.clientY); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => { if (/^Arrow|^Key[WASD]$/.test(e.code)) { held.add(e.code); if (G.me) G.me.path = null; if (e.code.startsWith('Arrow')) e.preventDefault(); } }); addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => { held.clear(); stick.x = stick.y = 0; stick.id = null; });
}
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
export function pick(sx, sy, h = 0) { plane.constant = -h; ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), cam); return ray.ray.intersectPlane(plane, hitP) ? [hitP.x, -hitP.z] : null; }
function tap(sx, sy) { if (tapSpot.f?.(sx, sy)) return; if (!G.on || !G.me) return; const p = pick(sx, sy); if (!p) return; G.me.path = route(G.me, p[0], p[1]); if (G.me.path.length) { mark(...G.me.path[G.me.path.length - 1]); sfx('step', { v: .5 }); } }
let ring = null; function mark(x, y) { if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(.09, .125, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); ring.renderOrder = 3; scene.add(ring); } ring.position.copy(at(x, y, height(x, y) + .02)); ring.userData.t = G.t; ring.visible = true; }
const WALK = 1.9; let stepT = 0, bumpT = -9;
/** 친구 고양이와 겹치지 않게. 세게 부딪히면 콩 */
function jostle(m, vx, vy, sp) { for (const c of G.team) { if (!c || c === m || !c.g.visible || G.away(c.slot)) continue; const dx = m.x - c.x, dy = m.y - c.y, d = Math.hypot(dx, dy); if (d < G.gap && d > 1e-4) { const k = (G.gap - d) * .6, t = sp > .3 ? k * 1.5 : 0; m.x += dx / d * k - dy / d * t; m.y += dy / d * k + dx / d * t; /* 마주 오면 서로 비켜 돌아감 */ if (sp > 1.2 && -(vx * dx + vy * dy) / d > .6 && G.t - bumpT > .9) { bumpT = G.t; sfx('hit-soft', { v: .7 }); m.d.hit?.({ k: .35, lines: false }); c.d.hit?.({ k: .35, lines: false }); cast({ k: 'c', s: m.slot, w: 'bump', o: c.slot }); } } } }
function move(dt) {
  if (G.carry) { const K = (a, b) => (held.has(a) || held.has(b) ? 1 : 0); let x = stick.x + K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'), y = stick.y + K('ArrowUp', 'KeyW') - K('ArrowDown', 'KeyS'); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } G.carry[0] = L < .15 ? 0 : x; G.carry[1] = L < .15 ? 0 : y; return; }
  const m = G.me; if (!m) return; let vx = 0, vy = 0; if (G.on) { vx = stick.x; vy = stick.y; const K = (a, b) => (held.has(a) || held.has(b) ? 1 : 0); vx += K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'); vy += K('ArrowUp', 'KeyW') - K('ArrowDown', 'KeyS'); const L = Math.hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; } if (L < .12) { vx = vy = 0; } }
  let sp = WALK; if (!vx && !vy && m.path?.length) { const [tx, ty] = m.path[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (m.wp !== m.path[0] || d < m.wd - .03) { m.wp = m.path[0]; m.wd = d; m.wt = G.t; } /* 더 가까워지지 않으면(친구가 서 있는 자리 등) 그만 감 */ if (d < .06 || G.t - m.wt > .7) m.path.shift(); else { vx = dx / d; vy = dy / d; if (m.path.length === 1) sp = Math.min(sp, .5 + d * 4); } }
  if (vx || vy) { m.x += vx * sp * dt; m.y += vy * sp * dt; jostle(m, vx, vy, sp); slide(m); m.turn(Math.atan2(vx, -vy), dt, 11); if (G.t - stepT > .27) { stepT = G.t; sfx('step', { v: .28 }); } } if (!m.path?.length && m.path) { m.path = null; m.arrived?.(); }
}
/** 배우를 그 자리까지 걸어가게 함(이야기 장면에서). 막힌 곳은 스스로 피함 */
export function walk(m, x, y, { v = 1.5, face = null, direct = false } = {}) { return new Promise((ok) => { const P = direct ? [[x, y]] : route(m, x, y); m.go = { P, v, face, ok }; if (!P.length) { m.go = null; if (face != null) m.want = face; ok(); } }); }
function errands(dt) { for (const m of G.actors) { const g = m.go; if (g) { const [tx, ty] = g.P[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = g.v * dt; if (d <= s) { m.x = tx; m.y = ty; g.P.shift(); if (!g.P.length) { m.go = null; if (g.face != null) m.want = g.face; g.ok(); } } else { m.x += dx / d * s; m.y += dy / d * s; m.turn(Math.atan2(dx, -dy), dt, 10); m.want = null; } } else if (m.want != null) m.turn(m.want, dt, 7); } }
const NEAR = [[-.8, -.4], [-.7, .2], [-.4, .5], [.2, .6], [.6, .3], [.7, -.2], [0, -.6], [-.45, 0], [.45, 0], [-.3, .22], [.3, -.22], [0, 0]];
/** 곁에서 졸졸 따라다님 */
export function tag(m, who, gap = .75) { m.tag = who ? { who, gap } : null; }
function tags(dt) { for (const m of G.actors) if (m.tag && !m.go) { const w = m.tag.who, dx = w.x - m.x, dy = w.y - m.y, d = Math.hypot(dx, dy); if (d > m.tag.gap + .25 || (m.near && d > m.tag.gap)) { m.near = true; const s = Math.min(d > 1.7 ? 2.3 : 1.7, (d - m.tag.gap) * 5) * dt; m.x += dx / d * s; m.y += dy / d * s; slide(m); m.turn(Math.atan2(dx, -dy), dt, 9); m.want = null; if (d > 4) { const q = NEAR.find(([a, b]) => open(w.x + a, w.y + b, m.r)); /* 너무 멀어지면 곁의 걸을 수 있는 자리로 */ if (q) { m.x = w.x + q[0]; m.y = w.y + q[1]; } } } else m.near = false; if (d < .40 && d > 1e-4 && !m.near) { const k = Math.min(1, dt * 9) * (.40 - d); m.x -= dx / d * k; m.y -= dy / d * k; slide(m); } } }
// ── 함께 하는 기기와 자리 맞추기 ──
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let toldAt = 0, told = '';
/** 내 고양이의 자리를 알림(움직이면 1초에 12번, 가만히 있으면 가끔) */
function tell() { const m = G.me; if (!G.roam || !m || G.rush) return; const t = performance.now(), q = [m.x.toFixed(2), m.y.toFixed(2), wrapA(m.face).toFixed(1), (m.lift || 0).toFixed(2), m.fly ? 1 : 0], sig = q.join() + G.roam; if (t - toldAt < (sig === told ? 600 : 80)) return; toldAt = t; told = sig; cast({ k: 'p', g: G.roam, s: m.slot, q: q.map(Number) }, true); }
on('p', (o) => { const c = G.team[o.s]; if (c && c !== G.me) c.net = { g: o.g, q: o.q }; });
/** 친구 고양이를 그 패드가 알려 준 자리로. 멀면 조금 빨리. 자리를 비운 아이의 고양이는 치즈처럼 졸졸 따라감 */
function mirror(dt) { let n = 0, x = 0, y = 0; const all_ = G.team.every((c) => !c || G.away(c.slot)); for (const c of G.team) { if (!c) continue; const gone = c !== G.me && !all_ && G.away(c.slot), f0 = gone && !!G.roam && !G.stay; if (f0 !== !!c.tag?.auto) c.tag = f0 ? { who: G.mid, gap: .95 + c.slot * .12, auto: true } : null; if (!gone && c !== G.me && G.roam && c.net?.g === G.roam && !c.go) { const [nx, ny, f, l, b] = c.net.q, d = Math.hypot(nx - c.x, ny - c.y), e = d > 3 ? 1 : 1 - Math.exp(-dt * 9); c.x += (nx - c.x) * e; c.y += (ny - c.y) * e; c.lift += (l - c.lift) * (1 - Math.exp(-dt * 12)); c.fly = b; c.want = null; c.turn(f, dt, 10); } if (c.g.visible && !gone && c.x < 30) { n++; x += c.x; y += c.y; } } if (n) { G.mid.x = x / n; G.mid.y = y / n; } }
// ── 매 장면 ──
let last = null, raf = 0; export const wait = (s) => new Promise((ok) => { const end = G.t + s, f = () => { if (G.t >= end) { G.every.splice(G.every.indexOf(f), 1); ok(); } }; G.every.push(f); });
/** s 초 동안 f(0~1) */
export const tween = (s, f, ease = (u) => u) => new Promise((ok) => { const t0 = G.t, g = () => { const u = Math.min(1, (G.t - t0) / s); f(ease(u), u); if (u >= 1) { G.every.splice(G.every.indexOf(g), 1); ok(); } }; G.every.push(g); });
export const E = { io: (u) => u * u * (3 - 2 * u), out: (u) => 1 - (1 - u) ** 3, in: (u) => u ** 3, back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, bounce: (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + .75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + .9375; return n * (u -= 2.625 / d) * u + .984375; } };
export function frame(dt) {
  G.dt = dt; G.t += dt; window.__clock = G.t; for (const f of [...G.every]) f(dt); move(dt); mirror(dt); tell(); errands(dt); tags(dt); for (const a of G.actors) a.tick(dt, G.t); if (ring?.visible) { const u = (G.t - ring.userData.t) / .5; ring.visible = u < 1; ring.scale.setScalar(1.3 - .5 * u); ring.material.opacity = 1 - u; } camera(dt); W.tick(G.t); G.late?.(dt); if (!G.blind && !G.dark && !G.cover && !G.rush && !(half && (odd = !odd))) { if (!grade) R.shadowMap.needsUpdate = !(beat++ & 1); /* 낮음: 그림자는 두 장면에 한 번 */ paint(); }
}
let half = false, odd = false;
export function run() { const loop = (n) => { raf = requestAnimationFrame(loop); if (G.manual || G.hold) { last = n; return; } const ms = last == null ? 16 : n - last; last = n; half = document.body.classList.contains('writing'); if (!G.dark && !half) pace(ms); for (let k = 0; k < 9 && G.rush; k++) frame(.034); frame(Math.min(.05, ms / 1000)); }; raf = requestAnimationFrame(loop); }
