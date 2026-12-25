// 털실 한 줄 등반 화면(2026-12-25 첫 판). 규칙 game/yarn-rules.js, 뼈대 mini-kit.js. 소품 = props/yarn.glb(tools/props/make_yarn.py) + 말판 섬의 나무와 꽃(board.glb).
// 화면은 위아래 두 칸(위 = 첫 팀). 두 팀의 세상은 옆으로 GAP m 떨어져 있고, 움직이지 않는 것(still: 땅·나무·먼 섬)은 하나만 만들어 그릴 때마다 그 팀 자리로 옮김(pre).
// 규칙의 x → three x, h → y. 고양이가 뛰는 줄 = z 0. 화살표가 있는 고양이만 뛸 수 있음, 누르는 동안 날아갈 길이 점으로 보임.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { runMini } from './mini-kit.js';
import { only } from './mini-scenes.js';
import { createYarn, yarnBot, YARN as R } from './game/yarn-rules.js';
import { loadProps, propMaterial, prop } from './props.js';
import { createBoatSky } from './boat-sky.js';
import { softRock } from './mini-land.js';
import { tinted } from './fish-scene.js';
import { icon } from './mini-icons.js';
import { INFO } from './mini-hud.js';
import { addCss } from './ui-look.js';
import { clamp, clamp01, lerp, smooth, TAU, rng } from './game/mini-util.js';

const SIZE = 0.62, GAP = 240, HAZE = '#f6e3da', WAIST = 0.21, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), LANE = [0.13, -0.13], VIEW = { H: 2.95, y: 0.86, eye: 2.0, z: 11.5 };
const CSS = `
.yn { position: absolute; inset: 0; pointer-events: none; } .yn .bar { position: absolute; left: 0; right: 0; top: 50%; height: .7cqw; margin-top: -.35cqw; background: #fff6df; box-shadow: 0 0 0 max(1px, .13cqw) #8a6aa8; }
.yn .trk { position: absolute; left: 14cqw; right: 14cqw; top: 50%; height: 2.3cqw; margin-top: -1.15cqw; border: .36cqw solid #fff; border-radius: 9cqw; background: linear-gradient(#fff5, #fff0 60%), #8a6fb8; box-shadow: 0 0 0 .18cqw #5b3f86, 0 .45cqw 0 .18cqw #5b3f86; box-sizing: border-box; }
.yn .trk s { position: absolute; top: 50%; width: .9cqw; height: .9cqw; margin: -.45cqw; border-radius: 50%; background: #fff9; } .yn .trk .end { position: absolute; right: -1.7cqw; top: 50%; width: 4cqw; height: 4cqw; margin-top: -2cqw; display: grid; place-items: center; border: .32cqw solid #fff; border-radius: 50%; background: linear-gradient(#fff7, #fff0 60%), #ffb52e; box-shadow: 0 0 0 .18cqw #8a4a12, 0 .4cqw 0 .18cqw #8a4a12; color: #fff; box-sizing: border-box; } .yn .end .ic { width: 2.2cqw; height: 2.2cqw; stroke-width: 0; }
.yn .me { position: absolute; top: 50%; width: 3.3cqw; height: 3.3cqw; margin: -1.65cqw 0 0 -1.65cqw; display: grid; place-items: center; border: .32cqw solid #fff; border-radius: 50%; background: linear-gradient(#fff6, #fff0 60%), var(--c); box-shadow: 0 0 0 .18cqw color-mix(in srgb, var(--c) 55%, #3a1a50); color: #fff; box-sizing: border-box; } .yn .me .ic { width: 2cqw; height: 2cqw; stroke-width: 0; } .yn .me:nth-of-type(1) { translate: 0 -1.5cqw; } .yn .me:nth-of-type(2) { translate: 0 1.5cqw; }
.mk.yns .mh .top { top: 3cqh; }`;

const can = (S, p) => { const g = S.teams[p.team]; return g.turn === p.n && p.st !== 'swim' && !g.wash && !g.done; };

/** 땅 옆면의 지층 줄: 말판 섬처럼 휘어진 가는 줄과 띠마다 조금 다른 밝기, 아래로 갈수록 분홍 */
function rockMat(U) {
  const m = propMaterial(U, { rim: 0.2 }), old = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => { old(sh); sh.fragmentShader = sh.fragmentShader.replace('float clayAO = 1.0;', 'float clayAO = 1.0; float yN(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.0) * 91.7) * 4375.5), f); }')
    .replace('clayAO = vColor.a;', `clayAO = vColor.a; { vec3 q = vClayWp; q.x = mod(q.x, ${GAP}.0); float z = q.y + 0.055 * sin(q.x * 1.7 + 0.6) + 0.03 * sin(q.x * 4.1 + q.z * 2.0) + 0.02 * yN(q.x * 3.0); float k = z / 0.205 + 20.0, i = floor(k), f = fract(k), w = fwidth(k); float side = 1.0 - smoothstep(0.55, 0.85, vClayWn.y);
      float l = 1.0 - smoothstep(0.055, 0.055 + max(0.05, w * 1.4), abs(f - 0.35 - 0.3 * yN(i * 3.1))); vec3 c = mix(diffuseColor.rgb, vec3(0.80, 0.47, 0.50), smoothstep(0.35, -0.6, q.y) * 0.45); c *= 1.0 + side * (yN(i * 1.7 + 9.0) - 0.5) * 0.13; diffuseColor.rgb = mix(c, c * vec3(0.66, 0.60, 0.80), l * side * 0.55 * step(0.25, yN(i * 7.7))); }`); };
  m.customProgramCacheKey = () => 'yarnrock'; return m;
}
/** 털실: 두 고양이 허리를 잇는 관. 꼬인 줄무늬는 점 색 */
function makeRope(mat, hex) {
  const N = 40, M = 7, g = new THREE.BufferGeometry(), p = new Float32Array((N + 1) * M * 3), n = new Float32Array((N + 1) * M * 3), c = new Float32Array((N + 1) * M * 4), idx = [], a = C(hex), k = C('#fff'); for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const s = 0.5 + 0.5 * Math.sin((i * 1.35 + j / M) * TAU); k.copy(a).multiplyScalar(0.72 + 0.42 * s); c.set([k.r, k.g, k.b, 1], (i * M + j) * 4); if (i < N) { const q = i * M + j, r = i * M + (j + 1) % M; idx.push(q, r, q + M, r, r + M, q + M); } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; const T = V(0, 0, 0), S = V(0, 0, 0), U = V(0, 0, 0);
  return { m, N, set(P, r) { for (let i = 0; i <= N; i++) { T.copy(P[Math.min(N, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); S.set(-T.y, T.x, 0).normalize(); if (!Number.isFinite(S.x) || S.lengthSq() < 0.1) S.set(0, 1, 0); U.crossVectors(T, S); for (let j = 0; j < M; j++) { const w = j / M * TAU, x = Math.cos(w), y = Math.sin(w), q = (i * M + j) * 3; for (let d = 0; d < 3; d++) { const v = S.getComponent(d) * x + U.getComponent(d) * y; n[q + d] = v; p[q + d] = P[i].getComponent(d) + v * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}

async function build(K) {
  addCss('yncss', CSS); const { S, G, scene, cats, mat, U } = K, course = G.C.steps, [P, B, sky] = await Promise.all([loadProps('yarn'), loadProps('board'), createBoatSky(0, 1, 1.4, { isle: false, pal: { low: HAZE, mid: '#ffdccb', top: '#b9cdf2', peach: '#ffd0c0' } })]), rand = rng(S.seed + 5), tint = INFO.yarn.tints, OX = [0, GAP]; scene.add(sky.group);
  const lit = K.light({ at: [-3.4, 7.2, 5.6], area: 6.6, sun: 2.45, sky: 1.32, fill: 0.42 }), sunAt = lit.sun.position.clone();
  K.sea({ y: 0, size: [36, 30], center: [0, -9.5], step: 0.12, sun: [-3.4, 7.2, 5.6], far: HAZE, waves: [[80, 16, 0.10, 0.22], [100, 8, 0.06, 0.2], [60, 5, 0.045, 0.18], [115, 3, 0.03, 0.12]], look: { glint: 0.18, sparkle: 0.3 } }); const ocean = K.ocean, seaX = ocean.mesh.position.x;
  const rmat = rockMat(U), red = propMaterial(U, {}); red.color.set('#ffb09a'); const still = new THREE.Group(), deco = new THREE.Group(), far = new THREE.Group(); still.add(deco, far); scene.add(still); const into = (g, src, n, x, y, z, s = 1, r = 0, m = mat) => { const o = prop(src, n, m); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; g.add(o); return o; };
  // ───────── 땅과 그 위의 나무 ─────────
  const TREE = ['TreeMint', 'TreeRose', 'TreeLemon', 'PineMint', 'PineTeal'], BUSH = ['BushLime', 'BushMint', 'BushRose']; let tk = 0; const flags = [];
  for (const s of course) {
    if (s.type === 'land') {
      const k = s.w < 3 ? 'A' : s.w < 4.2 ? 'B' : s.w < 5 ? 'C' : 'D', flip = s.i % 2 ? -1 : 1; for (const [n, m] of [[`Rock${k}`, rmat], [`Lid${k}`, mat]]) { const o = into(still, P, n, s.x, s.h, 0, 1, 0, m); o.scale.x = 1; }
      const spots = Math.round(s.w / 1.15); for (let i = 0; i < spots; i++) { const x = s.x - s.w / 2 + 0.42 + (s.w - 0.84) * (i + 0.5 + (rand() - 0.5) * 0.4) / spots, tree = (i + tk) % 2 === 0; if (tree) into(deco, B, TREE[(tk * 2 + i) % 5], x, s.h - 0.03, -1.02 - rand() * 0.2, 0.9 + rand() * 0.25, rand() * 6); else into(deco, B, BUSH[(tk + i) % 3], x, s.h - 0.03, -0.80 - rand() * 0.2, 0.75 + rand() * 0.25, rand() * 6); }
      for (let i = 0; i < s.w * 1.7; i++) { const n = ['TuftS1', 'TuftS2', 'FlowerS1', 'TuftS1', 'FlowerS2', 'FlowerS3'][Math.floor(rand() * 6)], front = rand() < 0.5; into(deco, B, n, s.x - s.w / 2 + 0.25 + rand() * (s.w - 0.5), s.h - 0.02, front ? 0.42 + rand() * 0.16 : -0.42 - rand() * 0.2, 0.75 + rand() * 0.35, rand() * 6); }
      if (s.rest && !s.start && !s.goal) flags.push({ i: s.i, x: s.x - s.w / 2 + 0.36, h: s.h }); tk++;
    }
  }
  // 바다에 선 작은 바위와 먼 섬
  for (let x = -5; x < G.C.len + 8; x += 3.1) if (rand() < 0.8) into(still, B, rand() < 0.5 ? 'RockCream' : 'RockSmall', x + rand() * 1.6, -0.06, -2.3 - rand() * 2.2, 0.5 + rand() * 0.45, rand() * 6);
  const hz = C(HAZE), fade = (g, u) => { const q = g.index ? g.toNonIndexed() : g.clone(), c = q.attributes.color, k = C('#fff'), out = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) { k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(hz, u); out.set([k.r, k.g, k.b, c.getW(i)], i * 4); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(q.attributes.position.array), 3)); r.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: c.count * 3 }, (_, i) => q.attributes.normal.array[i] / (q.attributes.normal.array instanceof Float32Array ? 1 : 127)), 3)); r.setAttribute('color', new THREE.BufferAttribute(out, 4)); return r; };
  for (let j = 0, x = -10; x < G.C.len + 16; j++, x += 5.4) {
    const z = -(11 + (j % 3) * 5 + rand() * 2), u = clamp(0.30 + (-z - 11) * 0.028, 0.3, 0.62), k = 1 + (-z - 11) * 0.045, L = []; const rocks = [[0, 0, 3.6, 0.55 + rand() * 0.25, 2.4], [(rand() < 0.5 ? -1 : 1) * 0.9, -0.5, 1.9, 1.0 + rand() * 0.45, 1.7]], cx = x + rand() * 2;
    for (const [rx, rz, w, h, d] of rocks) { L.push(fade(softRock({ x: rx * k, z: rz, w: w * k, h: h * k + 0.5, d: d * k, p: 3, lid: 0.26, wob: 0.09, seed: j * 3 + w, top: '#bfe08c', side: '#cdaed8', low: '#c99ab4' }), u)); for (let i = 0; i < 2; i++) { const g = B[TREE[(j + i * 2 + Math.round(w)) % 5]], s = 1.15 * k * (0.8 + rand() * 0.4); L.push(fade(g, u).scale(s, s, s).translate((rx + (i - 0.5) * w * 0.42) * k, h * k + 0.44, rz)); } }
    const o = new THREE.Mesh(mergeGeometries(L), mat); o.position.set(cx, -0.5, z); far.add(o);
  }
  // 결승: 깃대 둘 사이에 걸린 깃발
  const clothMat = (hex) => new THREE.MeshLambertMaterial({ color: hex, side: THREE.DoubleSide, vertexColors: true }), cloth = (w, h, hex, pts) => { const g = new THREE.PlaneGeometry(w, h, 14, 8).translate(w / 2, 0, 0), p = g.attributes.position, c = new Float32Array(p.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const base = p.array.slice(); if (pts) for (let i = 0; i < p.count; i++) { const u = base[i * 3] / w; base[i * 3 + 1] *= 1 - u * pts; } const m = new THREE.Mesh(g, clothMat(hex)); m.castShadow = true; m.userData.wave = (t, k = 1) => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], u = x / w; p.setXYZ(i, x, base[i * 3 + 1] - 0.03 * u * u, 0.055 * k * u * Math.sin(u * 5.5 - t * 6)); } p.needsUpdate = true; g.computeVertexNormals(); }; return m; };
  const last = course[G.C.goal], gx = last.x - 0.35, goalG = new THREE.Group(); goalG.position.set(gx, last.h - 0.02, -0.42); goalG.scale.setScalar(0.74); still.add(goalG); into(goalG, P, 'GoalPole', 0, 0, 0); const goalF = cloth(0.86, 0.56, '#ffffff', 0); goalF.position.set(0.03, 1.40, 0); { const c = goalF.geometry.attributes.color, p = goalF.geometry.attributes.position, a = C('#ff8f6e'), b = C('#fff6e4'); for (let i = 0; i < c.count; i++) { const k = (Math.floor(p.getX(i) / 0.215 + 1e-3) + Math.floor((p.getY(i) + 0.28) / 0.14 + 1e-3)) % 2 ? a : b; c.setXYZ(i, k.r, k.g, k.b); } } goalG.add(goalF);
  { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#ffcf4a'; c.fillRect(0, 0, 384, 256); c.strokeStyle = '#fff6df'; c.lineWidth = 26; c.strokeRect(0, 0, 384, 256); K.drawIcon(c, 'paw', 192, 128, 176, '#ffffff'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; goalF.material.map = t; goalF.geometry.attributes.color.array.fill(1); goalF.material.needsUpdate = true; }

  // ───────── 팀마다: 거북, 돌판, 쉼터 깃발, 털실, 화살표, 날아갈 길 ─────────
  const belts = [], loop = (R0, half) => { const L = 4 * half + TAU * R0; return { L, at(s) { s = ((s % L) + L) % L; if (s < 2 * half) return [s - half, 0, 0]; s -= 2 * half; if (s < Math.PI * R0) { const a = s / R0; return [half + Math.sin(a) * R0, -R0 + Math.cos(a) * R0, -a]; } s -= Math.PI * R0; if (s < 2 * half) return [half - s, -2 * R0, Math.PI]; s -= 2 * half; const a = s / R0; return [-half - Math.sin(a) * R0, -R0 - Math.cos(a) * R0, Math.PI - a]; } }; };
  for (const s of course) if (s.type === 'belt') { const g = new THREE.Group(); g.position.set(s.x, s.h, 0); still.add(g); into(g, P, 'Belt', 0, 0, 0); const half = s.w / 2 - 0.17, lp = loop(0.135, half), n = Math.round(lp.L / 0.212), rolls = [-half, 0, half].map((x) => into(g, P, 'Roller', x, -0.135, 0)), pads = Array.from({ length: n }, () => into(g, P, 'Pad', 0, 0, 0)); belts.push({ s, lp, pads, rolls }); }
  const urch = course.filter((s) => s.urchin).map((s) => ({ s, m: into(still, P, 'Urchin', s.x, s.h - 0.01, 0.02, 1.02), px: 0, r: 0 }));
  const arrowT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 192; const c = cv.getContext('2d'), go = () => { c.beginPath(); c.moveTo(30, 62); c.quadraticCurveTo(96, 40, 162, 62); c.quadraticCurveTo(178, 70, 166, 88); c.lineTo(110, 156); c.quadraticCurveTo(96, 170, 82, 156); c.lineTo(26, 88); c.quadraticCurveTo(14, 70, 30, 62); c.closePath(); }; c.lineJoin = 'round'; go(); c.strokeStyle = '#7a3a14'; c.lineWidth = 28; c.stroke(); go(); c.strokeStyle = '#fff'; c.lineWidth = 16; c.stroke(); const g = c.createLinearGradient(0, 45, 0, 165); g.addColorStop(0, '#ffe56a'); g.addColorStop(1, '#ff9d2e'); go(); c.fillStyle = g; c.fill(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const T = S.teams.map((g, i) => {
    const o = new THREE.Group(); o.position.x = OX[i]; scene.add(o); const items = {};
    for (const s of course) {
      if (s.type === 'turtle') { const q = new THREE.Group(), neck = new THREE.Group(); into(q, P, 'Shell', 0, 0, 0); const calm = into(neck, P, 'Head', 0, 0, 0), mad = into(neck, P, 'HeadMad', 0, 0, 0); neck.position.set(0.50, 0.02, 0.02); neck.rotation.y = -0.62; q.add(neck); const fins = [[0.34, 0.36, 'FinF', -1.0, 1], [0.34, -0.36, 'FinF', 1.0, -1], [-0.40, 0.30, 'FinB', -2.3, 1], [-0.40, -0.30, 'FinB', 2.3, -1]].map(([x, z, n, r, side]) => { const f = into(q, P, n, x, 0.0, z, 1, r); if (side > 0) f.scale.z = -1; return { f, r, side }; }); o.add(q); items[s.i] = { q, neck, calm, mad, fins, dip: 0, dv: 0, huff: 0 }; }
      else if (s.type === 'slab') { const q = new THREE.Group(), whole = into(q, P, 'Slab', 0, 0, 0), bits = [0, 1, 2].map((k) => into(q, P, `Slab${k}`, 0, 0, 0)); o.add(q); items[s.i] = { q, whole, bits, dip: 0, dv: 0 }; }
    }
    const pens = flags.map((f) => { const q = new THREE.Group(); q.position.set(f.x, f.h - 0.02, -0.50); const pole = into(q, P, 'RestPole', 0, 0, 0), c = cloth(0.36, 0.24, tint[i], 0.85); c.position.set(0.02, 0.56, 0); q.add(c); o.add(q); return { q, c, pole, i: f.i, k: 0, at: null }; });
    const ball = into(o, P, i ? 'BallRed' : 'BallBlue', 0.52, 0.56, -0.36, 0.95, 0.4), rope = makeRope(mat, i ? '#f08a76' : '#6ea6ea'); scene.add(rope.m); const bands = g.kinds.map((k) => { const m = K.mesh(new THREE.TorusGeometry(0.128, 0.021, 10, 28).rotateX(Math.PI / 2), i ? '#f08a76' : '#6ea6ea'); m.position.y = WAIST; cats[k].c.root.add(m); return m; });
    const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowT, depthTest: false, transparent: true })); arrow.renderOrder = 30; scene.add(arrow); const dots = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false })); m.renderOrder = 20; m.visible = false; scene.add(m); return m; }), mark = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.185, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.95, depthTest: false })); mark.renderOrder = 19; mark.visible = false; scene.add(mark);
    return { o, items, pens, ball, rope, bands, arrow, dots, mark, cx: 0, shake: -9, sk: 0, az: null, who: 0, flip: -9, sag: 0.3, sv: 0, tug: -9, pts: Array.from({ length: 41 }, () => V(0, 0, 0)) };
  });
  const dry = [sky.group, deco, far, goalG, ...belts.flatMap((b) => b.pads), ...urch.map((u) => u.m), ...T.flatMap((t) => [t.ball, t.arrow, t.mark, ...t.dots, ...t.pens.map((p) => p.q), ...Object.values(t.items).filter((x) => x.whole).map((x) => x.q)])];

  // ───────── 글상자 ─────────
  const el = document.createElement('div'); el.className = 'yn'; el.hidden = !!K.o.attract; const goalX = last.x - 1; el.innerHTML = `<div class="bar"></div><div class="trk">${flags.map((f) => `<s style="left:${(f.x / goalX * 100).toFixed(1)}%"></s>`).join('')}<div class="end">${icon('flag')}</div>${S.teams.map((g, i) => `<b class="me" style="--c:${tint[i]}">${icon('paw')}</b>`).join('')}</div>`; K.wrap.append(el); K.wrap.classList.add('yns'); const pins = [...el.querySelectorAll('.me')];
  const lens = [0, 1].map(() => new THREE.PerspectiveCamera(20, 1, 0.5, 400)), tmp = V(0, 0, 0), shift = [0, 0]; let phase0 = true;
  const floor = (g, x) => { let y = 0.03; for (const s of course) { if (Math.abs(s.x - x) > s.w / 2 + 0.5) continue; const a = G.at(g, s.i); if (Math.abs(x - a.x) < a.w / 2 && a.h > y) y = a.h; } return y; };
  const press = (t, i, v) => { const q = t.items[i]; if (q) q.dv -= v; }, spring = (q, dt) => { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let k = 0; k < n; k++) { q.dv += (-q.dip * 170 - q.dv * 11) * dt / n; q.dip += q.dv * dt / n; } };

  function draw(dt) {
    const now = K.t, t = S.t; sky.put(now); goalF.userData.wave(now); goalG.children[1].material.color.set('#fff');
    for (const b of belts) { const d = b.s.v * t; b.pads.forEach((m, k) => { const [x, y, r] = b.lp.at(k * b.lp.L / b.pads.length + d); m.position.set(x, y, 0); m.rotation.set(0, 0, r); m.scale.x = b.s.v < 0 ? -1 : 1; }); b.rolls.forEach((m) => { m.rotation.z = -d / 0.135; }); }
    for (const u of urch) { const x = G.urchin(u.s), dx = x - u.px; if (Math.abs(dx) < 0.2) u.r -= dx / 0.17; u.px = x; u.m.position.x = x; u.m.rotation.z = 0.20 * Math.sin(u.r * 2.2); u.m.position.y = u.s.h - 0.012 + 0.018 * Math.abs(Math.sin(u.r * 2.2)); }
    S.teams.forEach((g, i) => {
      const s = T[i], pair = G.pair[i];
      for (const k in s.items) {
        const st = course[k], q = s.items[k], a = G.at(g, +k), m = g.st[k]; spring(q, dt); 
        if (st.type === 'turtle') {
          const mad = m.mode === 'up' ? clamp01((m.load - R.TURTLE.MAD) / (R.TURTLE.DIVE - R.TURTLE.MAD)) : 0, angry = m.load >= R.TURTLE.MAD || m.mode === 'dive', under = m.mode === 'under', back = m.mode === 'up' ? smooth((t - m.t) / 0.6) : 1; q.q.visible = !under; q.q.position.set(a.x + 0.012 * mad * Math.sin(now * 38), a.h - R.TURTLE.H + q.dip * 0.6 - (1 - back) * 0.7, 0); const u = m.mode === 'dive' ? clamp01((t - m.t) / R.TURTLE.SINK) : 0; q.q.rotation.set(0.03 * Math.sin(now * 1.3 + +k), 0, 0.03 * Math.sin(now * 1.7 + +k) - 0.55 * u); q.calm.visible = !angry; q.mad.visible = angry; q.neck.rotation.z = 0.06 * Math.sin(now * 2 + +k) + q.dip * 1.4 + 0.22 * mad; q.neck.scale.setScalar(1 + 0.16 * mad + 0.03 * mad * Math.sin(now * 24)); const swim = st.amp ? 1 : 0.55; q.fins.forEach((f, n) => { f.f.rotation.y = f.r + f.side * 0.34 * swim * Math.sin(now * (angry ? 9 : 2.6) + n * 1.4 + +k); f.f.rotation.z = 0.20 * Math.sin(now * 2.6 + n * 1.4 + 1); }); q.huff += dt * mad * 7; if (dt && q.huff > 1) { q.huff = 0; K.bits.add(V(OX[i] + a.x + 0.72, a.h + 0.10, 0.2), 1, { c: '#ffffff', v: 0.5, up: 0.7, s: 0.045, d: 0.45, g: -0.4 }); }
        } else {
          const cr = m.mode === 'crack' ? clamp01((t - m.t) / R.SLAB.LIFE) : 0, gone = m.mode === 'gone', u = gone ? t - m.t : 0, pop = m.mode === 'up' && m.t ? clamp01((t - m.t) / 0.35) : 1; q.whole.visible = m.mode === 'up'; q.q.position.set(a.x, a.h + q.dip * 0.5 + 0.012 * Math.sin(now * 1.5 + +k), 0); q.whole.scale.setScalar(pop < 1 ? pop * (1 + 0.35 * Math.sin(pop * Math.PI)) : 1);
          q.bits.forEach((b, n) => { b.visible = m.mode === 'crack' || (gone && u < 1.0); const j = cr * cr, sx = n - 1; b.position.set(sx * (0.018 * cr + u * 0.35) + 0.014 * j * Math.sin(now * 47 + n * 2), gone ? -5.5 * u * u + 0.5 * u : -0.012 * j * Math.abs(Math.sin(now * 31 + n)), 0); b.rotation.set(gone ? u * (1.5 + n) : 0, 0, -sx * (0.05 * j + u * 2.2)); }); if (dt && cr > 0.45 && Math.random() < dt * 14 * cr) K.bits.add(V(OX[i] + a.x + (Math.random() - 0.5) * 0.8, a.h - 0.2, (Math.random() - 0.5) * 0.5), 1, { c: '#cdbfd8', v: 0.15, up: -0.2, s: 0.026, d: 0.5, g: 5 });
        }
      }
      for (const f of s.pens) { if (g.cp >= f.i && f.at == null) f.at = now; f.k = f.at == null ? 0 : clamp01((now - f.at) / 0.45); const e = f.k < 1 ? f.k * (1 + 0.5 * Math.sin(f.k * Math.PI)) : 1; f.c.visible = f.k > 0; f.c.scale.set(Math.max(0.01, e), Math.max(0.01, e), 1); f.c.position.y = lerp(0.2, 0.56, Math.min(1, e)); if (f.k > 0) f.c.userData.wave(now + f.i, 0.7); }
      // ───────── 고양이 ─────────
      pair.forEach((p, n) => {
        const m = pair[1 - n], u = t - p.t0, c = cats[p.kind]; let mix = null, h = p.h, f = -0.42, lane = LANE[n]; const boost = s.items[p.on]?.dip || 0; c.g.userData.wet = p.st === 'swim'; if (p.st === 'swim') { const hit = course.find((q) => q.type === 'land' && Math.abs(q.x - p.x) < q.w / 2 + 0.35); shift[n] = 0; c.lz = lerp(c.lz ?? lane, hit ? 1.25 : 0.2 + n * 0.25, Math.min(1, dt * 6)); } else c.lz = lerp(c.lz ?? lane, lane, Math.min(1, dt * 9));
        if (g.wash > 0) { h = -0.24 + 0.03 * Math.sin(now * 3 + n * 2) - 0.6 * smooth((0.5 - g.wash) / 0.4); mix = [['Swim_Idle_Loop', now * 1.6, 1]]; }
        else if (p.st === 'swim') { h = -0.24 + 0.03 * Math.sin(now * 3 + n * 2) - 0.22 * Math.exp(-u * 4); mix = [['Swim_Idle_Loop', now * 1.8, 1]]; f = -0.8; }
        else if (p.st === 'fling') mix = [['Hit_Knockback', 0.3, 1]]; else if (p.st === 'air') mix = p.stun > 0 ? [['Hit_Knockback', 0.3, 1]] : [['Jump_Loop', now, 1]];
        else { h += boost * 0.55; if (p.charge > 0.02 || p.press) mix = [['Jump_Start', 0.3 + 0.15 * clamp01(0.35 + p.charge), 1]]; else if (u < 0.22 && t > 1) mix = [['Jump_Land', u, 1]]; else if (p.stun > 0) mix = [['Wobble', now, 1]]; else if (Math.abs(p.off) > G.at(g, p.on).w / 2 - 0.16 && course[p.on].type !== 'land') mix = [['Wobble', now, 0.75], ['Idle_Loop', now + n, 0.25]]; }
        if (S.over) mix = S.first === i || (S.first == null && G.result().winnerTeam === i) ? [['Dance_Loop', now * 1.3 + n * 0.3, 1]] : mix; K.pose(p.kind, OX[i] + p.x, -c.lz, h, f, dt, mix); if (p.charge > 0.02) { const k = p.charge, j = k > 0.98 ? 0.012 * Math.sin(now * 50) : 0; c.g.position.x += j - 0.05 * k; } if (dt && p.st === 'stand') K.look(p.kind, V(OX[i] + (g.turn === n ? p.x + 2 : m.x), g.turn === n ? p.h + 0.4 : m.h + 0.4, 0.8)); K.dizzy(p.kind, p.stun > 0.05 && p.st === 'stand' && t > 1 ? 0.8 : 0);
      });
      // ───────── 털실 ─────────
      const [a, b] = pair.map((p) => { const c = cats[p.kind].g.position; return V(c.x, c.y + WAIST, c.z + 0.02); }), d = a.distanceTo(b), slack = Math.sqrt(Math.max(0, 1 - (d / R.ROPE) ** 2)), want = 0.62 * slack; { const k = Math.max(1, Math.ceil(dt / 0.02)); for (let q = 0; q < k; q++) { s.sv += ((want - s.sag) * 120 - s.sv * 9) * dt / k; s.sag += s.sv * dt / k; } } const N = s.rope.N, tw = now - s.tug, buzz = tw < 0.7 ? 0.07 * (1 - tw / 0.7) * Math.sin(tw * 55) : 0; for (let k = 0; k <= N; k++) { const u = k / N, q = s.pts[k]; q.lerpVectors(a, b, u); const e = 4 * u * (1 - u); q.y -= s.sag * e; q.y += buzz * e; q.z += 0.05 * Math.sin(u * 9 + now * 1.5) * e * slack; const fl = floor(g, q.x - OX[i]) + 0.028; if (q.y < fl) { q.z += (fl - q.y) * 0.5 * Math.sin(u * 21 + i); q.y = fl; } } s.rope.set(s.pts, 0.029 * (1 - 0.25 * (1 - slack)));
      // ───────── 화살표와 날아갈 길 ─────────
      const p = pair[g.turn], show = !g.wash && !g.done && !S.over && p.st !== 'swim'; if (s.who !== g.turn) { s.who = g.turn; s.flip = now; s.from = s.arrow.position.clone(); } const fu = clamp01((now - s.flip) / 0.2), pc = cats[p.kind].g.position, ready = p.st === 'stand' && !p.stun; tmp.set(pc.x, pc.y + SIZE + 0.29 + 0.045 * Math.abs(Math.sin(now * 5)), pc.z + 0.1); if (s.from && fu < 1) { tmp.lerpVectors(s.from, tmp, smooth(fu)); tmp.y += 0.25 * Math.sin(fu * Math.PI); } s.arrow.position.copy(tmp); s.arrow.visible = show; const as = 0.36 * (1 + 0.5 * Math.sin(Math.PI * clamp01((now - s.flip) / 0.35))) * (ready ? 1 : 0.8); s.arrow.scale.set(as, as * (p.press ? 0.8 : 1), 1); s.arrow.material.opacity = ready ? 1 : 0.6;
      const aim = show && p.press ? G.predict(p, p.charge) : null; s.dots.forEach((m, k) => { const q = aim?.path[k]; m.visible = !!q; if (q) { m.position.set(OX[i] + q[0], q[1] + 0.12, 0.05); m.scale.setScalar(1.15 - k * 0.045); } }); s.mark.visible = !!aim; if (aim) { s.mark.position.set(OX[i] + aim.x, Math.max(0.05, aim.h) + 0.02, 0); const k = 1 + 0.08 * Math.sin(now * 14); s.mark.scale.set(k, 1, k); s.mark.material.opacity = aim.on < 0 ? 0.4 : 0.95; }
      // 카메라
      const mid = (pair[0].x + pair[1].x) / 2, end = last.x + 0.2, go = clamp(mid + 1.35, 2.3, end); s.cx = phase0 ? go : s.cx + (go - s.cx) * (1 - Math.exp(-dt * 3.2)); pins[i].style.left = `${(clamp01(G.prog(g)) * 97).toFixed(2)}%`;
    });
    phase0 = false; aimCam(); K.dry(dry); if (S.first != null && dt && Math.random() < dt * 9) K.bits.add(V(OX[S.first] + last.x + (Math.random() - 0.5) * 4, 2.3, (Math.random() - 0.5)), 1, { c: ['#ffd23f', '#ff9db0', '#8fd8ef', '#b9e08a'][Math.floor(Math.random() * 4)], v: 0.4, up: 0.1, s: 0.05, d: 1.6, g: 0.9 });
  }
  function aimCam() {
    lens.forEach((c, i) => { const s = T[i], a = K.asp * 2, H = Math.max(VIEW.H, 8.4 / a), k = K.t - s.shake, j = k < 0.45 ? (1 - k / 0.45) ** 2 * 0.05 * s.sk : 0, x = OX[i] + s.cx, yc = VIEW.y + (H - VIEW.H) * 0.2, D = VIEW.z, n = 0.5, h = H / 2 / D * n; c.position.set(x, VIEW.eye + Math.sin(k * 61) * j, D); c.quaternion.identity(); const oy = (yc - VIEW.eye) / D * n; c.projectionMatrix.makePerspective(-h * a, h * a, oy + h, oy - h, n, 400); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true); });
    K.chase({ eye: lens[0].position.toArray(), at: [lens[0].position.x, VIEW.eye, 0], fov: 20 });
  }
  const views = () => lens.map((cam, i) => ({ cam, y: i / 2, h: 0.5, pre() { const x = cam.position.x; still.position.x = OX[i]; still.updateMatrixWorld(true); sky.follow(cam); K.U.uCamDir.value.set(0, 0, -1); K.U.uOrtho.value = 0; lit.sun.position.set(sunAt.x + x, sunAt.y, sunAt.z); lit.sun.target.position.set(x, 0, 0); lit.sun.target.updateMatrixWorld(); lit.sun.updateMatrixWorld(); K.renderer.shadowMap.needsUpdate = true; ocean.mesh.position.x = seaX + Math.round(x / 0.12) * 0.12; ocean.mesh.updateMatrixWorld(true); ocean.uniforms.uEye.value.set(x, 0); } }));
  function screen(v) { const i = v.x > GAP / 2 ? 1 : 0; v.project(lens[i]); v.y = Math.min(v.y / 2 + (i ? -0.5 : 0.5), i ? -0.16 : 0.92); return v; }

  const at = (kind) => cats[kind].g.position, shake = (i, k) => { T[i].shake = K.t; T[i].sk = k; };
  function on(e) {
    const p = e.who && S.players.find((q) => q.kind === e.who), s = T[e.team], ox = OX[e.team] || 0; if (e.type === 'splash') { K.splash(ox + p.x, -0.2, 0.7); K.bits.add(V(ox + p.x, 0.05, 0.2), 16, { c: '#e6fbff', v: 1.1, up: 2.3, s: 0.045, d: 0.7 }); K.feel(e.who, 'fluster', 9); K.buzz(e.who, 160); shake(e.team, 0.5); const m = G.mate(p); if (m.st !== 'swim') K.feel(m.kind, 'wow', 0.9); }
    else if (e.type === 'jump') { if (e.k > 0.55) K.dash(e.who, { dir: 0.4, k: 0.5 + 0.4 * e.k, wind: 0 }); press(s, p.on, 1.6); }
    else if (e.type === 'land') { press(s, e.on, 2.6); K.feel(e.who, 'none', 0); if (e.step === 'turtle') K.bits.add(V(ox + p.x, 0.08, 0.35), 5, { c: '#e6fbff', v: 0.8, up: 0.9, s: 0.03, d: 0.45 }); K.buzz(e.who, 25); }
    else if (e.type === 'fling') { s.tug = K.t; s.sag = 0; s.sv = 0; K.splash(ox + p.x, -0.2, 0.9); K.fx.pop(V(ox + p.x, 0.15, 0.2), 14, 1.2, { c: ['#ffffff', '#c9f1f7'], s: 0.045, up: 3 }); K.feel(e.who, 'wow', 0.8, true); K.feel(e.by, 'smug', 1.2); K.dash(e.by, { k: 0.4, wind: 0.05, lines: false, dust: false }); shake(e.team, 0.9); K.buzz(e.who, 80); K.buzz(e.by, 80); }
    else if (e.type === 'taut') { s.tug = K.t; s.sag = 0; s.sv = 0; K.feel(e.who, 'fluster', 0.9); K.hit(e.who, { dir: Math.PI, k: 0.6 }); shake(e.team, 0.4); }
    else if (e.type === 'ouch') { K.impact('mid', { to: e.who, dir: e.dir < 0 ? Math.PI : 0 }); K.feel(e.who, 'hurt', 1.1, true); K.bits.add(at(e.who).clone().add(V(0, 0.2, 0.1)), 8, { c: '#ffe27a', v: 1, up: 1.5, s: 0.04, d: 0.5, star: true }); shake(e.team, 0.8); }
    else if (e.type === 'dive') { const a = G.at(S.teams[e.team], e.on); K.splash(ox + a.x, 0, 0.6); K.bits.add(V(ox + a.x + 0.4, 0.05, 0.3), 9, { c: '#e6fbff', v: 0.7, up: 1.3, s: 0.04, d: 0.6 }); } else if (e.type === 'rise') { const a = G.at(S.teams[e.team], e.on); K.splash(ox + a.x, 0, 0.35); }
    else if (e.type === 'break') { const a = G.at(S.teams[e.team], e.on); K.bits.add(V(ox + a.x, a.h - 0.1, 0.1), 12, { c: '#d8cfdc', v: 0.8, up: 0.8, s: 0.05, d: 0.7, g: 5 }); }
    else if (e.type === 'rest') { const f = s.pens.find((q) => q.i === e.on); if (f) K.bits.add(V(ox + f.q.position.x + 0.1, f.q.position.y + 0.7, -0.4), 9, { c: '#ffe27a', v: 0.6, up: 1.2, s: 0.035, d: 0.7, star: true }); }
    else if (e.type === 'back') for (const k of S.teams[e.team].kinds) { K.feel(k, 'none', 0); K.fx.pop(V(ox + S.players.find((q) => q.kind === k).x, G.at(S.teams[e.team], S.teams[e.team].cp).h + 0.2, 0.1), 9, 0.8, { c: ['#ffffff', '#ffe9b0'], s: 0.04, up: 1.2 }); }
    else if (e.type === 'finish') { for (const k of S.teams[e.team].kinds) K.feel(k, 'joy', 6, true); K.fx.pop(V(ox + gx, last.h + 1.6, -0.2), 26, 1.6, { c: ['#ffd23f', '#ff9db0', '#8fd8ef', '#b9e08a'], s: 0.05, up: 2.4 }); for (const k of S.teams[e.team].kinds) K.buzz(k, 250); }
  }
  // 말판의 시연 장면(mini-scenes.js): 첫 팀(위 화면)의 둘이 주인공. a = 뒤, b = 앞
  const g0 = S.teams[0], [pa, pb] = G.pair[0], put = (p, i, off) => { const a = G.at(g0, i); Object.assign(p, { st: 'stand', on: i, off, x: a.x + off, h: a.h, vx: 0, vh: 0, charge: 0, press: false, stun: 0, safe: 9, t0: S.t - 1 }); }; let t0 = 0;
  const stage = (i, j, turn) => { S.t = 20; t0 = S.t; Object.assign(g0, { turn, wash: 0, done: 0, cp: 0 }); g0.st.forEach((q) => { q.load = 0; q.mode = 'up'; q.t = 0; }); put(pa, i, i === j ? -0.3 : 0); put(pb, j, i === j ? 0.3 : 0); phase0 = true; }, hop = (p, i) => { let best = 0, m = 9; for (let c = 0; c <= 1; c += 0.05) { const f = G.predict(p, c, c * R.CHARGE), d = f.on === i ? Math.abs(f.x - G.at(g0, i).x) : 9; if (d < m) { m = d; best = c; } } return best; }; let pow = 0;
  const jump = (at = 0.6) => () => { const u = S.t - t0 - at; return { hold: u > 0 && u < pow * R.CHARGE, act: u >= pow * R.CHARGE && u < pow * R.CHARGE + 0.05 }; }, on0 = (p) => () => V(OX[0] + p.x, p.h + 0.4, 0);
  const scenes = (at) => [
    { s: '화살표가 있는 고양이만 뛸 수 있어요', set: () => { stage(1, 2, 0); pow = hop(pa, 2); }, see: (e) => e.type === 'land' && e.who === pa.kind && at(() => T[0].arrow.position), input: only(pa.kind, jump()) },
    { s: '꾹 누를수록 멀리 뛰어요', set: () => { stage(1, 2, 0); pow = 1; }, now: () => pa.charge > 0.93 && at(on0(pa)), input: only(pa.kind, jump()) },
    { s: '짝이 빠지면 한 번 뛰어서 끌어올려요', set: () => { stage(2, 2, 1); Object.assign(pa, { st: 'swim', x: pb.x - 1.6, h: 0 }); pow = hop(pb, 3); }, see: (e) => e.type === 'fling' && at(on0(pa)), input: only(pb.kind, jump(0.9)) },
    { s: '거북이는 오래 타면 화나서 잠수해요', set: () => { stage(2, 3, 0); g0.st[3].load = R.TURTLE.MAD - 0.2; }, see: (e) => e.type === 'dive' && at(on0(pb)), input: () => ({}) },
    { s: '둘 다 깃발에 먼저 닿는 팀이 이겨요', set: () => { const n = G.C.goal; stage(n - 1, n, 0); put(pb, n, -1.2); pow = hop(pa, n); let c = 1; for (; c > 0; c -= 0.05) if (G.predict(pa, c, c * R.CHARGE).on === n) break; pow = Math.max(0.1, c); }, see: (e) => e.type === 'finish' && at(V(OX[0] + gx, last.h + 1.2, 0)), input: only(pa.kind, jump()) },
  ];
  return { scenes, draw, on, views, screen, left: () => (S.dur - S.t < 20 && S.first == null ? S.dur - S.t : null), over: (kind) => { const p = S.players.find((q) => q.kind === kind); return S.teams[p.team].turn === p.n ? 0.44 : 0; }, close() { sky.group.clear(); } };
}

export const runYarnGame = (o) => runMini(o, { game: 'yarn', size: SIZE, rules: (kinds, c) => createYarn(kinds, c), bot: yarnBot, own: { name: 'yarn', state: (p, S) => ({ on: can(S, p) }) }, hud: { names: false }, result: (G) => G.result(), build });
