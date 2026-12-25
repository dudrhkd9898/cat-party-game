// 새 미니게임들이 같이 쓰는 뼈대(2026-12-25): 화면, 조작(조이스틱·버튼·흔들기·키보드), 진행(셋 둘 하나 → 시작 → 끝 → 등수), 고양이, 알갱이, 튀어나오는 숫자.
// 게임마다 규칙(game/<이름>-rules.js)과 그리기만 따로 둠: runMini(o, D)
//   attract = 고르는 화면 뒤에서 소리와 글 없이 저절로 도는 판(team.stop 으로 끔)
//   o = 페이지(나중에는 말판)가 주는 것 {host, pad, kinds, human 내가 움직일 고양이, rig, fabrics, seed, dur, manual 한 장씩 찍기, team, extra 규칙에 더 넘길 것}
//   D = {game INFO 이름, size 고양이 키 m, rules(kinds, 설정) → {S, step, rank}, bot(G, 고양이, 기억) → 입력, pad 'stick' | 'lanes', hud 화면 글상자 설정(mini-hud.js createMiniHud), buttons(p, S) → [{mode, i 그림, left, of, hot, pole 자석 버튼이면 지금 극}],
//        input(pad, 색, K) → {take, show, close} 이 게임만의 조작판(없으면 pad 방식),
//        build(K) → {draw(dt), on(사건), hud?(p) → {num, alive, hidden}, views?() → 화면을 나눠 그릴 때 [{cam, y 위에서부터 0~1, h, pre()}](바다가 있는 게임만, null = 한 화면), screen?(자리) 그때의 화면 자리, left?() 시계에 보일 남은 초(null = 비움), intro?(초) → 끝났나 = 맨 처음에 한 번 보여 주는 컷신(누르면 넘어감)}, result?(G) → 고양이 차례 [..], 왕 사냥 {kingWin, hunters}, 팀 게임 {winnerTeam, win, lose, mvp}}
// 좌표: 규칙의 (x, y) → three (x, 높이, -y)
import { performance, requestAnimationFrame, cancelAnimationFrame, setTimeout } from './pause.js';
import * as THREE from 'three';
import { makeUniforms } from './camp-scene.js';
import { dayColors, SEA_LOOK } from './raft-scene.js';
import { plainAO } from './hide-scene.js';
import { tinted } from './fish-scene.js';
import { propMaterial, prop } from './props.js';
import { createOcean } from './water/ocean.js';
import { createSplasher } from './water/splash.js';
import { miniCat } from './mini-cat.js';
import { createDizzy, headOf, headTop } from './dizzy.js';
import { createPace } from './mini-pace.js';
import { createMiniHud, INFO } from './mini-hud.js';
import { createFlow, miniSfx, miniLoop } from './mini-sfx.js';
import { icon, iconPath } from './mini-icons.js';
import { createScenes, frac } from './mini-scenes.js';
import { mix as num } from './pad-view.js';
import { en } from './en-glyph.js';
import { createMotion } from './game/motion.js';
import { inside } from './land.js';
import { createPole } from './pole-button.js';
import { fxOf, juiceLook, createStop, HIT } from './juice.js';
import './senses.js';

export const W = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
const clamp01 = (v) => Math.min(1, Math.max(0, v)), rad = THREE.MathUtils.degToRad;
const CSS = `
.mk .kgauge { white-space: nowrap; position: absolute; left: 50%; bottom: 2.6cqh; transform: translateX(-50%); display: flex; align-items: center; gap: .6cqw; font: max(17px, 2.3cqw)/1 'Kedu', 'Jua', sans-serif; color: #fff6df; } .mk .kgauge .ic { width: max(20px, 2.6cqw); height: max(20px, 2.6cqw); stroke-width: 0; filter: drop-shadow(0 .1em .1em #0006); }
.mk .kgauge b { display: block; position: relative; width: max(150px, 26cqw); height: max(14px, 1.8cqw); border-radius: 9cqw; background: #3a2448b0; box-shadow: 0 0 0 max(2px, .25cqw) #fff6df; overflow: hidden; } .mk .kgauge i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 9cqw; background: linear-gradient(#fff8, #fff0 55%), var(--g); } .mk .kgauge.hot { animation: kg .12s infinite alternate; } @keyframes kg { to { margin-left: .3cqw; } } .mk .kgauge span { filter: drop-shadow(.05em 0 0 #4a2a20) drop-shadow(-.05em 0 0 #4a2a20) drop-shadow(0 .05em 0 #4a2a20) drop-shadow(0 -.05em 0 #4a2a20); } .mk .kgauge span:empty { display: none; }
.mk { position: absolute; inset: 0; overflow: hidden; }
.mk.intro > .mh, .mk.intro > .kgauge { visibility: hidden; }
.mk canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.mk .kpop { position: absolute; display: flex; align-items: center; gap: .1em; transform: translate(-50%, -100%); font: max(17px, 3cqw)/1 'Kedu', 'Jua', sans-serif; color: var(--c, #fff); filter: drop-shadow(.06em 0 0 #4a2a20) drop-shadow(-.06em 0 0 #4a2a20) drop-shadow(0 .06em 0 #4a2a20) drop-shadow(0 -.06em 0 #4a2a20); pointer-events: none; animation: kpop .95s cubic-bezier(.3, 1.6, .5, 1) both; }
.mk .kpop .ic { width: 1em; height: 1em; stroke-width: 0; vertical-align: 0; }
@keyframes kpop { 0% { opacity: 0; scale: .3; } 18% { opacity: 1; scale: 1.25; } 32% { scale: 1; margin-top: 0; } 72% { opacity: 1; } 100% { opacity: 0; margin-top: -1.5em; } }
.kpad { position: relative; height: 100%; min-height: 150px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: center; }
.kpad .stick { position: relative; aspect-ratio: 1; width: min(100%, 190px); max-height: 100%; justify-self: center; border-radius: 50%; touch-action: none; background: radial-gradient(95% 95% at 50% 60%, color-mix(in srgb, var(--me) 74%, #fff) 0, color-mix(in srgb, var(--me) 82%, #000) 100%); box-shadow: inset 0 8px 14px #0006, inset 0 -3px 5px #fff5; }
.kpad .knob { position: absolute; left: 50%; top: 50%; width: 42%; height: 42%; margin: -21% 0 0 -21%; border-radius: 50%; }
.kpad .knob, #pad .kpad button { border: 0; background: radial-gradient(58% 42% at 34% 20%, #fff 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, #fff0cf 46%, #e3bf8c 100%); box-shadow: inset 0 -.3em .5em #c98f5a99, inset 0 .2em .3em #fffc, 0 .26em 0 #c98f5a, 0 .5em .7em #0003; }
.kpad .bs { display: grid; gap: 12px; justify-items: center; align-content: center; height: 100%; }
.kpad .bs.two { grid-template-columns: 1fr 1fr; align-items: center; } #pad .kpad .bs.two button:nth-child(2) { margin-bottom: 34%; }
#pad .kpad button { position: relative; font-size: 24px; aspect-ratio: 1; width: min(100%, 150px); height: auto; min-height: 0; padding: 0; border-radius: 50%; color: #5a3427; touch-action: none; overflow: hidden; }
#pad .kpad button:active { transform: translateY(4px) scale(1.04, .94); } #pad .kpad button.hot { color: #fff; background: radial-gradient(58% 42% at 34% 20%, #fff 0, #fff0 100%), radial-gradient(120% 105% at 40% 18%, #ff9d43 46%, #d8641d 100%); }
.kpad button .tx { position: relative; z-index: 1; display: block; padding: 0 .3em; font: max(17px, 1em)/1.15 'Kedu', 'Jua', sans-serif; word-break: keep-all; } .kpad button .ic { width: 50%; height: 50%; stroke-width: 0; position: relative; z-index: 1; } .kpad button::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#0000 calc((1 - var(--p, 0)) * 360deg), #5a34277a 0); } .kpad button[hidden] { display: none; }
.mk .mh .pin { font-size: max(11px, 1.35cqw); } .mk .mh .top span, .mk .mh .top b { font-size: max(12px, 1.5cqw); } .mk .mh .top em { font-size: max(14px, 1.9cqw); } .mk .mh .top em .ic { width: max(13px, 1.9cqw); height: max(13px, 1.9cqw); }
.kpad .ud { grid-template-columns: 1fr 1fr; display: grid; gap: 14px; justify-items: center; } #pad .kpad .ud button { width: min(100%, 112px); }`;

/** 내가 누르는 것: 화면 조이스틱·버튼, 키보드(방향키·WASD, 스페이스·K = 첫 버튼, L·쉬프트 = 둘째 버튼), 휴대폰 흔들기 */
function createInput(pad, kind, color) {
  const lanes = kind === 'lanes', st = { act: false, act2: false, up: false, down: false, hold: false, hold2: false, shakes: 0, tap: 0 }, keys = new Set(), off = []; let sx = 0, sy = 0, id = null, peak = 0, peakT = -9, last = 0, was = 0;
  const on = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); }, key = (e) => ({ arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', ' ': 'act', k: 'act', enter: 'act', l: 'act2', shift: 'act2' })[e.key?.toLowerCase()];
  on(window, 'keydown', (e) => { const k = key(e); if (!k) return; if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === 'act') { st.act = st.hold = true; st.shakes++; } if (k === 'act2') { st.act2 = st.hold2 = true; st.shakes++; } if (lanes && k === 'l') st.up = true; if (lanes && k === 'r') st.down = true; });
  on(window, 'keyup', (e) => { const k = key(e); keys.delete(k); if (k === 'act') st.hold = false; if (k === 'act2') st.hold2 = false; });
  // 흔들기: 세기는 0.22초 동안의 가장 큰 값, 번 수는 세게 꺾일 때마다
  const M = createMotion(); on(window, 'devicemotion', (e) => { const r = M.read(e); if (!r) return; const v = clamp01((r.mag - 2) / 18), n = performance.now() / 1000; if (v >= peak || n - peakT > 0.22) { peak = v; peakT = n; } if (r.mag > 9 && was <= 9 && n - last > 0.09) { last = n; st.shakes++; } was = r.mag; });
  const old = pad?.innerHTML, poles = []; let el = null, B = [];
  if (pad) {
    pad.innerHTML = lanes ? `<div class="kpad lanes"><div class="ud"><button data-b="up" aria-label="왼쪽 줄로">${icon('left')}</button><button data-b="down" aria-label="오른쪽 줄로">${icon('right')}</button></div><div class="bs two"><button data-b="act"></button><button data-b="act2" class="by-shake"></button></div></div>` : `<div class="kpad"><div class="stick"><div class="knob"></div></div><div class="bs"><button data-b="act"></button><button data-b="act2" hidden></button></div></div>`; el = pad.firstChild; el.style.setProperty('--me', color); B = [...el.querySelectorAll('.bs button')];
    const s = el.querySelector('.stick'), knob = el.querySelector('.knob'); if (s) {
      const mv = (e) => { const [px, py, w] = inside(s, e.clientX, e.clientY), R = w / 2; let x = (px - R) / R / 0.72, y = (py - R) / R / 0.72; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } sx = x; sy = -y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; }, up = (e) => { if (e.pointerId === id) { id = null; sx = sy = 0; knob.style.transform = ''; } };
      on(s, 'pointerdown', (e) => { id = e.pointerId; try { s.setPointerCapture(id); } catch { /* 시험 */ } mv(e); e.preventDefault(); }); on(s, 'pointermove', (e) => { if (e.pointerId === id) mv(e); }); on(s, 'pointerup', up); on(s, 'pointercancel', up); }
    for (const b of el.querySelectorAll('button')) { const n = b.dataset.b, h = { act: 'hold', act2: 'hold2' }[n], up = () => { if (h) st[h] = false; }; on(b, 'pointerdown', (e) => { st[n] = true; if (h) st[h] = true; if (n === 'act' || n === 'act2') st.shakes++; if (lanes && n === 'act2') st.tap = Math.min(1, st.tap + 0.42); try { b.setPointerCapture(e.pointerId); } catch { /* 시험 */ } e.preventDefault(); }); for (const q of ['pointerup', 'pointercancel']) on(b, q, up); }
  }
  let t0 = performance.now();
  return {
    /** 규칙에 넘길 입력 하나(누른 것은 한 번만) */
    take() {
      const n = performance.now(), dt = Math.min(0.1, (n - t0) / 1000); t0 = n; st.tap = Math.max(0, st.tap - dt * 1.7); let x = sx, y = sy; if (keys.has('l')) x = -1; if (keys.has('r')) x = 1; if (keys.has('u')) y = 1; if (keys.has('d')) y = -1;
      const run = Math.max(n / 1000 - peakT < 0.24 ? peak : 0, st.tap, lanes && keys.has('u') ? 0.9 : 0), q = { x, y, act: st.act, act2: st.act2, up: st.up, down: st.down, hold: st.hold, hold2: st.hold2, shakes: st.shakes, run: run > 0.08 ? run : 0 }; st.act = st.act2 = st.up = st.down = false; st.shakes = 0; return q;
    },
    /** 버튼 글자(2026-12-25 사용자: 버튼은 글자로. 자석의 극과 줄 옮기기 화살표만 그림)와 다시 쓸 때까지 남은 만큼. side = 화면이 돌아가 줄이 좌우로 놓였는지 */
    show(L) { B.forEach((b, i) => { const q = L[i]; b.hidden = !q; if (!q) return; if (b.dataset.m !== q.mode) { b.dataset.m = q.mode; b.setAttribute('aria-label', q.t || ''); poles[i] = null; if (q.pole) poles[i] = createPole(b); else b.innerHTML = `<span class="tx">${q.t}</span>`; } poles[i]?.set(q.pole); b.classList.toggle('hot', !!q.hot); b.style.setProperty('--p', q.left > 0.02 ? (q.left / (q.of || 1)).toFixed(3) : 0); }); if (!lanes && B.length) B[0].parentNode.classList.toggle('two', L.length > 1); },
    close() { off.forEach((f) => f()); if (pad) pad.innerHTML = old; },
  };
}

/** 먼 바다가 하늘 아래 색으로 녹아듦 */
const farFinish = (hex) => ({ uniforms: { uHaze: { value: new THREE.Color(hex) } }, head: 'uniform vec3 uHaze;', body: 'lit = mix(lit, uHaze, smoothstep(9.0, 70.0, distance(vWorld, cameraPosition)) * 0.94);' });

/** 작은 알갱이(먼지·물방울·별): 한꺼번에 그림 */
function createBits(scene, max = 240) {
  const G = [new THREE.IcosahedronGeometry(1, 1), new THREE.OctahedronGeometry(1)], M = [new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.22 }), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffe08a', emissiveIntensity: 0.5 })], I = G.map((g, i) => { const m = new THREE.InstancedMesh(g, M[i], max); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color()); scene.add(m); return m; }), L = [], o = new THREE.Object3D(), c = new THREE.Color();
  return {
    /** at = 세계 자리, n 개. o = {c 색, v 옆으로 빠르기, up 위로 빠르기, s 크기, d 초, g 아래로 당김, star, dir 퍼지는 방향(라디안), arc 퍼지는 폭} */
    add(at, n, { c: hex = '#ffffff', v = 0.9, up = 1.1, s = 0.035, d = 0.6, g = 3.2, star = false, dir = null, arc = 1 } = {}) { for (let i = 0; i < n && L.length < max; i++) { const a = dir == null ? (i + Math.random()) / n * 6.283 : dir + (Math.random() - 0.5) * arc, q = v * (0.45 + Math.random() * 0.75); L.push({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * q, vz: -Math.sin(a) * q, vy: up * (0.5 + Math.random() * 0.8), g, s: s * (0.6 + Math.random() * 0.7), d: d * (0.7 + Math.random() * 0.6), t: 0, k: star ? 1 : 0, hex, r: Math.random() * 6 }); } },
    update(dt) { const n = [0, 0]; for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t += dt; if (b.t >= b.d) { L.splice(i, 1); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vx *= 1 - 1.6 * dt; b.vz *= 1 - 1.6 * dt; const u = b.t / b.d; o.position.set(b.x, b.y, b.z); o.rotation.set(b.r + b.t * 5, b.r * 2 + b.t * 7, 0); o.scale.setScalar(b.s * Math.min(1, u * 8) * (1 - u * u)); o.updateMatrix(); const m = I[b.k], j = n[b.k]++; m.setMatrixAt(j, o.matrix); m.setColorAt(j, c.set(b.hex)); } I.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); },
  };
}

const c0 = (d) => !!d.touch;
const TOLD = new Set(), SEEN = new Set();      // 컷신은 게임마다 처음 한 번만
export async function runMini(o, D) {
  const { host, pad = null, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff, dur, manual = false, attract = false, team } = o, LOOK = team.look, info = INFO[D.game], DEMO = !!team.demo && !o.again && !attract;      // DEMO = 말판에서 할 때의 시연(다 보면 같은 게임을 again 으로 다시 부름)
  if (!document.getElementById('mkcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'mkcss', textContent: CSS }));
  const G = D.rules(kinds, { seed, dur, human, ...o.extra }), S = G.S, mem = {}, wrap = document.createElement('div'); wrap.className = 'mk'; host.append(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: manual }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; wrap.append(renderer.domElement);
  const scene = new THREE.Scene(), U = makeUniforms(), mat = propMaterial(U), pace = createPace(() => fit()), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120), lens = new THREE.PerspectiveCamera(46, 1, 0.1, 400), bits = createBits(scene), dizzy = createDizzy(scene, S.players.length), tmp = new THREE.Vector3(); plainAO(U); dayColors(U); U.uHorizon.value = 3;
  let cam = ortho, asp = 1, view = null, hint = null, ocean = null, sp = null, shakeT = -9, shakeK = 0, clock = 0; const unseen = [], stop = createStop();
  const fit = () => { const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight), pr = manual ? 1 : Math.min(2, devicePixelRatio || 1) * pace.k; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); asp = w / h; U.uRes.value.set(w * pr, h * pr); };
  fit();
  const K = {
    o, G, S, THREE, scene, renderer, U, mat, bits, human, LOOK, manual, wrap, W, unseen, get asp() { return asp; }, get touch() { return matchMedia('(pointer: coarse)').matches; }, /** 가로로 든 휴대폰: 조이스틱과 버튼이 화면 양쪽 아래를 가림 */ get cover() { return !!human && document.body.classList.contains('phone'); }, get cam() { return cam; }, get t() { return clock; }, get ocean() { return ocean; },
    /** 색 하나로 칠한 모양(소품과 같은 재질) */
    mesh(g, hex, ao = 1) { const m = new THREE.Mesh(tinted(g, hex, ao), mat); m.castShadow = m.receiveShadow = true; return m; },
    prop: (set, name) => prop(set, name, mat),
    put(set, name, x, y, { h = 0, r = 0, s = 1, to = scene } = {}) { const m = prop(set, name, mat); m.position.copy(W(x, y, h)); m.rotation.y = r; m.scale.setScalar(s); to.add(m); return m; },
    /** 해·하늘빛·보조빛. area = 그림자가 덮는 반쪽 m */
    light({ at = [-3.6, 8, 3.4], sun = 2.5, sky = 1.35, fill = 0.4, area = 5, warm = '#fff3d2' } = {}) { const L = new THREE.DirectionalLight(warm, sun), H = new THREE.HemisphereLight('#e9f1ff', '#f0d6b8', sky), F = new THREE.DirectionalLight('#cfe0f4', fill); L.position.set(...at); F.position.set(4, 5, 5); L.castShadow = true; L.shadow.mapSize.setScalar(navigator.maxTouchPoints > 0 ? 2048 : 4096); L.shadow.radius = 4; L.shadow.bias = -0.0005; L.shadow.normalBias = 0.014; Object.assign(L.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.5, far: 30 }); scene.add(L, L.target, H, F); return { sun: L, hemi: H, fill: F }; },
    /** 바다(바다 부품). y 물 높이, size [가로, 세로], center [x, z], far = 먼 바다가 녹아드는 색(원근 카메라에서 수평선까지 보일 때) */
    sea({ y = -0.2, size = [24, 20], center = [0, 0], step = 0.08, sun = [-3.6, 8, 3.4], waves, look = {}, far = null } = {}) {
      const FAR = [1e4, 2e4], sheet = new THREE.PlaneGeometry(size[0], size[1], Math.round(size[0] / step), Math.round(size[1] / step)); sheet.rotateX(-Math.PI / 2); if (far) { const q = sheet.attributes.position, wide = (v, h) => { const u = Math.max(0, Math.abs(v) - h * 0.72); return Math.sign(v) * (Math.abs(v) + u * u * 2.4); }; for (let i = 0; i < q.count; i++) q.setXYZ(i, wide(q.getX(i), size[0] / 2), 0, wide(q.getZ(i), size[1] / 2)); }      // 가장자리를 멀리 늘려 수평선까지
      ocean = createOcean({ geometry: sheet, center, y, scale: 0.125, sea: waves || [[30, 20, 0.3, 0.3], [75, 12, 0.17, 0.28], [-15, 7, 0.1, 0.24], [125, 4.5, 0.06, 0.18], [50, 3, 0.03, 0.12]], ...SEA_LOOK, finish: far && farFinish(far), scattered: 0, softFoam: 13, waveShading: 1, contactSize: 0.22, contactFlat: 0.2, shoreFoam: 0.45, shoreWash: 0.05, under: { color: new THREE.Color('#58c0c4'), hide: unseen }, detailFade: FAR, dark: FAR, scatterFade: FAR, sparkleDist: 1e4, marks: 16, ...look }); ocean.setMarks([]);
      ocean.setSun(new THREE.Vector3(...sun).normalize(), new THREE.Color('#fff3dc')); scene.add(ocean.mesh); scene.background = new THREE.Color('#4fb4ba'); sp = createSplasher(ocean, scene); return ocean;
    },
    splash(x, y, k = 0.6) { sp?.splash(x, -y, k); },
    /** 카메라가 돌아간 만큼 조이스틱도 돌림(위로 밀면 늘 화면 위로) */
    yaw: 0,
    /** 위에서 비스듬히 보는 평행 카메라. w = 적어도 보일 가로 m, h = 적어도 보일 세로(화면의 m) */
    frame({ w = 7.6, h = 0, cx = 0, cy = 0, z = 0, pitch = 40, yaw = 0 } = {}) {
      cam = ortho; K.yaw = yaw; const H = Math.max(h, w / asp), Wd = H * asp, a = rad(pitch), b = rad(yaw), s = clock - shakeT, k = s < 0.5 ? (1 - s / 0.5) ** 2 * 0.012 * H * shakeK : 0, tgt = new THREE.Vector3(cx + Math.sin(s * 70) * k, z + Math.sin(s * 53) * k, -cy), dir = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a));
      Object.assign(ortho, { left: -Wd / 2, right: Wd / 2, top: H / 2, bottom: -H / 2 }); ortho.updateProjectionMatrix(); ortho.position.copy(tgt).addScaledVector(dir, 40); ortho.up.set(0, 1, 0); ortho.lookAt(tgt); U.uOrtho.value = 1; U.uCamDir.value.copy(dir).negate(); return { W: Wd, H };
    },
    /** 뒤에서 앞을 보는 원근 카메라. eye·at = 세계 자리 [x, 높이, z], fov = 16:9 에서의 세로 시야각(화면이 좁으면 그만큼 넓힘) */
    chase({ eye, at, fov = 46 }) {
      cam = lens; const s = clock - shakeT, k = s < 0.5 ? (1 - s / 0.5) ** 2 * 0.05 * shakeK : 0; lens.fov = 2 / rad(1) * Math.atan(Math.tan(rad(fov) / 2) * Math.max(1, 1.6 / asp)); lens.aspect = asp; lens.updateProjectionMatrix(); lens.position.set(eye[0], eye[1] + Math.sin(s * 53) * k, eye[2] + Math.sin(s * 70) * k); lens.lookAt(at[0], at[1], at[2]); lens.updateMatrixWorld(true); U.uOrtho.value = 0; lens.getWorldDirection(U.uCamDir.value); return lens;
    },
    shake(k = 1) { shakeT = clock; shakeK = k; },
    /** 고양이마다 {g 묶음, doll, sp 빠르기} */
    cats: Object.fromEntries(S.players.map((p) => { const g = new THREE.Group(), c = miniCat(rig, fabrics, LOOK[p.kind].kind, { size: D.size ?? 0.5 }); g.add(c.root); scene.add(g); return [p.kind, { g, c, doll: c.doll, sp: 0, head: headOf(c.doll), i: p.i }]; })),
    /** 고양이를 그 자리에. mix 를 안 주면 빠르기로 서기·걷기·달리기 */
    pose(kind, x, y, h, face, dt, mix = null, fast = 1) {
      const c = K.cats[kind], v = dt > 0 && c.px != null ? Math.hypot(x - c.px, y - c.py) / dt : 0; c.sp += (Math.min(v, 4) - c.sp) * Math.min(1, dt * 14); c.px = x; c.py = y; const T = clock + c.i * 0.31; c.g.position.copy(W(x, y, h)); c.yaw = face; c.c.root.rotation.y = face;
      c.c.act(mix || (c.sp > 0.95 * fast ? [['Jog_Fwd_Loop', T * 1.25, 1]] : c.sp > 0.1 ? [['Walk_Loop', T * 1.3, 1]] : [['Idle_Loop', T, 1]]), T); return c;
    },
    feel(kind, name, sec, over) { K.cats[kind].doll.feel?.(name, sec, over); },
    look(kind, at) { K.cats[kind].doll.look?.(at); },
    /** 손맛(juice.js): 돌진 {dir 규칙의 방향(라디안), k 세기, …}, 맞음 {dir 밀리는 쪽, k} */
    dash(kind, { dir = null, ...x } = {}) { K.cats[kind].doll.dash?.({ ...x, dir: dir == null ? null : W(Math.cos(dir), Math.sin(dir)) }); },
    hit(kind, { dir = null, k = 1 } = {}) { K.cats[kind].doll.hit?.({ k, dir: dir == null ? null : W(Math.cos(dir), Math.sin(dir)) }); },
    /** 맞는 순간 하나로 묶은 것: 세기 'weak' | 'mid' | 'strong', to 맞은 고양이, by 때린 고양이, dir 밀리는 쪽(규칙의 라디안), down 위에서 눌림 */
    impact(level, { to = null, by = null, dir = null, down = false } = {}) { const q = HIT[level]; stop.hit(q.stop); K.shake(q.shake); if (to) { K.cats[to].doll.hit?.({ k: q.k, hold: q.stop + 0.02, down, dir: dir == null ? null : W(Math.cos(dir), Math.sin(dir)) }); K.buzz(to, q.buzz); } if (by) K.buzz(by, 25); }, get stopped() { return stop.on; },
    get fx() { return fxOf(scene); }, juice: (x) => juiceLook(scene, x),
    /** 어질어질 별 */
    dizzy(kind, k) { const c = K.cats[kind]; dizzy.set(c.i, headTop(c.head, (D.size ?? 0.5) * 0.42, tmp), k, clock, cam, 0.17, 0.032); },
    /** 땅에 붙는 고리(고양이 이름표 색) */
    ring(r0, r1, hex, op = 0.85) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; scene.add(m); return m; },
    /** 캔버스에 그린 그림을 땅에 눕힘. draw(c, 크기) */
    decal(w, h, draw, px = 128) { const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px); draw(cv.getContext('2d'), cv.width, cv.height); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; scene.add(m); return m; },
    /** 아래 가운데의 막대(소음, 같이 모은 수). set(0~1, 색, {hot 떨림, dim 흐림, text 숫자}) */
    gauge(name) { const e = document.createElement('div'); e.className = 'kgauge'; e.innerHTML = `${icon(name)}<b><i></i></b><span></span>`; e.hidden = attract; if (attract) e.style.display = 'none'; wrap.append(e); const f = e.querySelector('i'), s = e.querySelector('span'); let was = ''; return { el: e, set(v, color, { hot = false, dim = false, text = '' } = {}) { f.style.width = `${(clamp01(v) * 100).toFixed(1)}%`; e.style.setProperty('--g', color); e.classList.toggle('hot', hot); e.style.opacity = dim ? 0.55 : 1; if (text !== was) { was = text; s.innerHTML = num(text); } } }; },
    /** 땅에 눕힌 그림을 보는 쪽으로 바로 세움(카메라가 돌아간 화면에서) */
    upright(L) { for (const m of L) m.rotation.z = rad(K.yaw); },
    /** 캔버스에 그림 문자(mini-icons) 하나: 가운데 (x, y), 크기 s */
    drawIcon(c, name, x, y, s, fill) { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.fillStyle = fill; c.fill(new Path2D(iconPath(name)), 'evenodd'); c.restore(); },
    /** 캔버스에 숫자: 가운데 (x, y), 높이 s */
    drawNum(c, n, x, y, s, fill, line) { const L = [...String(n)].map((ch) => { const g = en(ch); return [new Path2D(/ d="([^"]+)"/.exec(g)[1]), +/viewBox="0 0 ([\d.]+)/.exec(g)[1]]; }), k = s / 72, all = L.reduce((a, q) => a + q[1], 0); let at = x - all * k / 2; for (const [p, w] of L) { c.save(); c.translate(at, y - 46 * k); c.scale(k, k); if (line) { c.strokeStyle = line; c.lineWidth = 14; c.lineJoin = 'round'; c.stroke(p); } c.fillStyle = fill; c.fill(p); c.restore(); at += w * k; } },
    /** 세계의 자리에서 글(숫자와 그림)이 톡 튀어나와 사라짐 */
    pop(at, html, color = '#fff') { const v = K.screen(at), e = document.createElement('div'); e.className = 'kpop'; e.style.cssText = `left:${(v.x * 50 + 50).toFixed(1)}%;top:${(50 - v.y * 50).toFixed(1)}%;--c:${color}`; e.innerHTML = html; wrap.append(e); setTimeout(() => e.remove(), 950); },
    num, icon,
    /** 처음 나오는 것을 그림과 짧은 글로 알림(2026-12-25 사용자). 켜 둔 동안 한 가지에 한 번만, 저절로 도는 판과 시연에서는 안 나옴. key 이름, name 그림, color 그림 바탕색 */
    tip(key, name, text, color) { const k = `${D.game}.${key}`; if (attract || phase !== 'go' || TOLD.has(k)) return; TOLD.add(k); hint?.(name, text, color); },
    /** 세계의 자리 → 화면 자리(-1~1). 화면을 나눠 그리는 게임은 view.screen 이 정함 */
    screen(at) { return view?.screen ? view.screen(tmp.copy(at)) : tmp.copy(at).project(cam); },
    /** 물속을 비추는 그림에서 뺄 것(물에 안 닿는 것: 두 번 그리지 않게). 고양이는 g.userData.wet 이면 그대로 */
    dry(L) { unseen.length = 0; for (const c of Object.values(K.cats)) if (c.g.visible && !c.g.userData.wet) unseen.push(c.g); for (const x of L) if (x.visible) unseen.push(x); },
    /** 그 고양이의 휴대폰을 울림 */
    buzz(kind, z) { if (kind === human) { try { navigator.vibrate?.(z); } catch { /* 없음 */ } } else if (LOOK[kind].slot != null) team.buzz(kind, Array.isArray(z) ? z[0] : z); },
  };
  if (D.crowd && !new URLSearchParams(location.search).has('nocrowd')) { const list = Object.values(K.cats).map((c) => c.doll.object); for (const d of list) if (c0(d)) d.crowd = { list, k: D.crowd }; }      // 고양이끼리 닿으면 몸이 밀림(half/doll.js touch). 보이는 몸만
  view = await D.build(K); const mh = attract ? null : createMiniHud(wrap, team, kinds, { zoom: 1.5, ...D.hud, demo: DEMO }), SC = DEMO && view.scenes ? createScenes(team, view.scenes((at) => () => { const v = K.screen(typeof at === 'function' ? at() : at); return frac(v); })) : null; K.flash = (n) => mh?.flash(n); hint = mh?.tip; const flow = attract ? () => {} : createFlow(D.game, false), input = human ? (D.input || createInput)(pad, D.input ? LOOK[human].color : D.pad || 'stick', D.input ? K : LOOK[human].color) : null; if (!human && pad) pad.innerHTML = '';
  let phase = view.intro && !attract && !manual && !team.demo && !SEEN.has(D.game) ? 'intro' : DEMO ? 'demo' : 'count', introT = 0, skip = false; const off = [], cut = (e) => { if (phase === 'intro' && introT > 0.4) { skip = true; e.preventDefault?.(); } }; if (phase === 'intro') { SEEN.add(D.game); wrap.classList.add('intro'); for (const n of ['pointerdown', 'keydown']) { addEventListener(n, cut, true); off.push(() => removeEventListener(n, cut, true)); } } let now = performance.now(), t0 = now, last = now, acc = 0, endAt = 0, result = null, first = true;
  const rot = (q) => { if (!K.yaw || D.pad === 'lanes') return q; const b = rad(K.yaw), c = Math.cos(b), s = Math.sin(b), x = q.x; q.x = x * c - q.y * s; q.y = x * s + q.y * c; return q; };
  /** 휴대폰에서 온 조작(말판). 톡 누른 것은 눌렀다 뗀 것이 한꺼번에 와도 놓치지 않음(tap) */
  const phone = (k) => { const r = team.read(k); if (!r) return null; if (r.tap) r.act = true; r.shakes = +!!r.act + +!!r.swing; return rot(r); };
  const pads = () => { if (!team.demo || !D.buttons || phase === 'demo') return; for (const p of S.players) if (LOOK[p.kind].slot != null) { team.button(p.kind, D.buttons(p, S), { sneak: info.sneak }); if (phase === 'count') team.read(p.kind); } };
  const tick = (h) => { const q = {}; for (const p of S.players) { const k = p.kind; q[k] = k === human ? rot(input.take()) : (phase === 'go' && phone(k)) || D.bot(G, k, mem[k] ??= {}); if (SC && phase === 'demo') q[k] = SC.input(k, q[k]); } G.step(h, q); for (const e of S.events) { if (!attract) miniSfx(D.game, e, S); view.on?.(e); if (phase === 'demo') SC?.on(e); } S.events.length = 0; };
  const draw = (dt) => { clock += dt; U.uT.value = clock; if (phase === 'intro') { introT += dt; if (view.intro(introT, dt) || skip) { phase = 'count'; t0 = performance.now(); wrap.classList.remove('intro'); off.forEach((f) => f()); view.introEnd?.(); view.draw(0); } } else view.draw(dt); bits.update(dt); if (ocean) { ocean.update(dt, cam, cam === lens ? new THREE.Vector2(lens.position.x, lens.position.z) : new THREE.Vector2(0, 0)); sp.update(dt); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; const V = view.views?.(); if (V) { const w = wrap.clientWidth, h = wrap.clientHeight; for (const q of V) { q.pre?.(); ocean.render(renderer, scene, q.cam, { x: 0, y: Math.round((1 - q.y - q.h) * h), w, h: Math.round(q.h * h) }); } renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); } else ocean.render(renderer, scene, cam); } else renderer.render(scene, cam); };
  const hud = () => { if (attract || phase === 'intro') return; pads();
    const count = Math.max(1, 3 - Math.floor((now - t0) * team.speed / 800)), left = view.left ? view.left() : S.dur - S.t; flow(phase, { count, left });
    mh.draw({ phase, scene: SC?.view, t: S.t, left, count, note: view.note?.() || '', holder: view.holder?.() ?? null, ranking: result, players: S.players.map((p) => ({ kind: p.kind, alive: true, hidden: false, num: p.score, ...view.hud?.(p) })), at: (p) => { const c = K.cats[p.kind], g = c.g.position; return tmp.set(g.x, g.y + (D.size ?? 0.5) * 1.13 + (c.doll.lift?.() || 0) + (view.over?.(p.kind) || 0), g.z), view.screen ? view.screen(tmp) : tmp.project(cam); } });
    if (input) input.show(D.buttons(S.players.find((p) => p.kind === human), S).map((b) => ({ t: info.btn[b.mode], ...b })));
  };
  return new Promise((ok) => {
    let raf = 0; const close = () => { off.forEach((f) => f()); if (!attract) miniLoop(D.game, false); cancelAnimationFrame(raf); removeEventListener('resize', fit); size.disconnect(); input?.close(); view.close?.(); renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove(); };
    addEventListener('resize', fit); const size = new ResizeObserver(() => fit()); size.observe(wrap);
    function frame() {
      now = performance.now(); pace.tick(now); const dt = Math.min(0.1, (now - last) / 1000) * team.speed; last = now; if (team.stop) { close(); return; } if (first) { first = false; t0 = now; team.open?.(); }
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || S.over || ((!SC || SC.done) && now - t0 > team.demo * 1000 / team.speed)) { close(); ok(runMini({ ...o, seed: seed + 1, again: true, roles: team.begin() }, D)); return; } }
      if (phase === 'demo') { acc += stop.take(SC ? SC.tick(dt) : dt); while (acc >= 1 / 60) { if (SC?.hold) { acc = 0; break; } acc -= 1 / 60; tick(1 / 60); if (S.over) break; } }
      if (phase === 'count' && (attract || (now - t0) * team.speed > 2400)) { phase = 'go'; input?.take(); }
      if (phase === 'go') { acc += stop.take(dt); while (acc >= 1 / 60) { acc -= 1 / 60; tick(1 / 60); if (S.over) { phase = 'end'; endAt = now; acc = 0; result = D.result ? D.result(G) : G.rank(); const win = Array.isArray(result) ? result.slice(0, 1) : result.win ? result.win : result.kingWin ? [team.king] : result.hunters; for (const k of kinds) K.feel(k, win.includes(k) ? 'joy' : 'sad', 7, true); break; } } }
      draw(phase === 'demo' && SC?.hold ? 0 : dt); hud(); if (phase === 'end' && now - endAt > 7000 / team.speed) { close(); ok(result); return; } raf = requestAnimationFrame(frame);
    }
    // 한 장씩 찍기(시험용): skip(초) = 그만큼 돌리고 마지막 4초는 그리며 감
    window.__mini = { G, S, K, view, stop, get phase() { return phase; }, end() { S.t = S.dur - 0.01; }, skip(sec, show = 4) { phase = 'go'; const n = Math.round(sec * 60); for (let i = 0; i < n && !S.over; i++) { tick(1 / 60); if (n - i < show * 60 && i % 3 === 2) { if (window.__clock != null) window.__clock += 0.05; draw(0.05); } } hud(); }, step(dt = 0.05) { if (window.__clock != null) window.__clock += dt; tick(dt / 3); tick(dt / 3); tick(dt / 3); draw(dt); hud(); }, draw, hud, tick };
    if (manual) { window.__clock ??= 0; draw(0.001); hud(); } else raf = requestAnimationFrame(frame);
  });
}
