// 종이배 개울 경주 장면(2026-12-23): 규칙의 물길(C)과 물(층 폭포 물길)은 그대로 두고 둑·들판·절벽·동굴·나무를 둥근 소품(props/boat.glb, plants.glb)으로 꾸밈.
// 기준: 파스텔 구름 섬 영상(부푼 덩어리, 지층 줄이 있는 보라 절벽, 부드럽게 번지는 색), 배치는 art/reference/minigame-maps/boat-creek-v2-a-2026-12-21.png
import * as THREE from 'three';
import { makeUniforms } from './camp-scene.js';
import { dayColors } from './raft-scene.js';
import { clayMaterial, makeSea } from './clay-look.js';
import { loadProps, propMaterial, prop } from './props.js';
import { rand, blotch, plainAO } from './hide-scene.js';
import { tinted } from './fish-scene.js';
import { createBoatSky, HAZE } from './boat-sky.js';
const K = (h) => new THREE.Color(h), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mixC = (a, b, t) => a.clone().lerp(b, t);
const G1 = K('#a9c878'), G2 = K('#86b272'), LIP = K('#c3d98c'), SOIL = K('#b98a6c'), ROCK = K('#a08aa6'), ROCK2 = K('#8a7596'), CREAM = K('#f6e6cd'), SAND = K('#efd3a2'), SAND2 = K('#e2bf8c');
const BEACH = new Set(['geyser', 'mouth']);
// 구간마다 다른 강가(2026-12-25 사용자): 꽃 들판 → 높은 절벽 협곡 → 깊은 숲 → 연꽃 늪 → 산호빛 협곡 → 야자수 해변. 물길·물·장애물은 그대로
const ZONES = ['bloom', 'gorge', 'wood', 'marsh', 'coral', 'beach'], ZONE_OF = { pond: 0, down: 0, wheel: 0, slide: 1, trees: 2, dam: 2, cave: 1, pool1: 2, pool2: 3, merge: 3, fall: 3, whirl: 3, pin1: 4, pin2: 4, geyser: 5, mouth: 5 };
const TONE = [      // 풀 밝은 쪽, 풀 짙은 쪽, 물가 풀, 흙, 바위, 바위 줄, 바위 덮개
  ['#c2da7e', '#9ecb78', '#e3eb9e', '#c99a78', '#a08aa6', '#8a7596', '#f6e6cd'], ['#c8cfa6', '#a5bb96', '#f3e6d2', '#a98aa0', '#ab90c6', '#8b72b2', '#fbeedd'], ['#6db08a', '#4b8f7b', '#a4d08f', '#8d7176', '#8f84ac', '#786c98', '#cfe0b8'],
  ['#a2d9b8', '#76c2a9', '#d0f0c6', '#93958f', '#9a94bc', '#8078a4', '#e6f3dc'], ['#ead09a', '#d9bb88', '#f9eabf', '#cf9a86', '#e0a09a', '#c78495', '#fff1da'], ['#cfe08f', '#a9cf86', '#eaf0b0', '#d9ab84', '#c9a0a4', '#b08898', '#fbe9cc'],
].map((a) => a.map((h) => new THREE.Color(h)));
/** 구간마다 심는 것: small 작은 풀·꽃 [확률, 이름들], reed 부들, bush 덤불, near 가까운 나무 [확률, 이름들, 크기, 더], far 먼 나무, spire 높은 바위 기둥 */
const GROW = [
  { small: [0.95, ['FlowerS1', 'FlowerS2', 'FlowerS3', 'FlowerS1', 'FlowerS3', 'TuftS1']], twice: 0.7, reed: 0.05, bush: [0.16, ['BushRose', 'GrainPink', 'GrainBlue', 'BushLime', 'FlowerB']], near: [0.06, ['TreeRose', 'TreeLemon', 'TreeRose'], 1.05, 0.4], far: [0.13, ['TreeRose', 'TreeB', 'TreeLemon', 'TreeC'], 1.5, 0.9], spire: 0 },
  { small: [0.35, ['TuftS1', 'TuftS2', 'FlowerS2']], reed: 0, bush: [0.13, ['PineMint', 'GrainBlue', 'BushMint', 'GorgeRock']], near: [0.06, ['PineTeal', 'PineTeal', 'PineMint'], 0.9, 0.5], far: [0.12, ['PineTeal', 'PineMint', 'PineTeal'], 1.3, 0.8], spire: 0.11, rock: 'GorgeRock' },
  { small: [0.62, ['TuftS2', 'TuftS3', 'FernS', 'TuftS2', 'FlowerS2']], reed: 0.04, bush: [0.20, ['FernS', 'BushB', 'BushC', 'Snail', 'GrainBlue']], near: [0.14, ['PineTeal', 'PineA', 'PineTeal', 'TreeC'], 1.7, 0.9], far: [0.25, ['PineTeal', 'PineA', 'PineTeal', 'TreeA'], 2.3, 1.4], spire: 0 },
  { small: [0.70, ['TuftS1', 'TuftS3', 'FlowerS2', 'TuftS2']], reed: 0.24, bush: [0.13, ['BushMint', 'GrainBlue', 'GrainPink', 'BushMint']], near: [0.05, ['TreeMint', 'TreeMint', 'TreeRose'], 1.1, 0.5], far: [0.13, ['TreeMint', 'TreeA', 'TreeMint'], 1.6, 0.8], spire: 0 },
  { small: [0.30, ['TuftS1', 'TuftS3', 'FlowerS3']], reed: 0, bush: [0.12, ['CoralRock', 'GrainPink', 'BushLime']], near: [0.05, ['PalmAS', 'TreeLemon', 'PalmBS'], 1.0, 0.4], far: [0.11, ['TreeLemon', 'PalmAS', 'TreeRose'], 1.4, 0.8], spire: 0.12, rock: 'CoralRock' },
  { small: [0.55, ['RockC', 'TuftS1', 'TuftS3']], reed: 0, bush: [0.13, ['RockA', 'Snail', 'RockC', 'GrainPink']], near: [0.11, ['PalmAS', 'PalmBS'], 1.3, 0.6], far: [0.08, ['PalmAS', 'PalmBS'], 1.7, 0.9], spire: 0 },
];
export async function buildBoatScene(scene, C, avoid = []) {
  const U = makeUniforms(), R = rand(23), [B, P0, F, LO, BD, SK, LT] = await Promise.all([loadProps('boat'), loadProps('plants'), loadProps('fish'), loadProps('far'), loadProps('board'), createBoatSky(), loadProps('boatfar')]), P = { ...BD, ...P0, ...LO, ...LT };
  for (const [n, k] of [['GorgeRock', 1], ['CoralRock', 4]]) { const g = P.RockB.clone(), c = g.attributes.color.clone(), a = K('#a597a8'), b = TONE[k][4]; for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * b.r / a.r), Math.min(1, c.getY(i) * b.g / a.g), Math.min(1, c.getZ(i) * b.b / a.b)); g.setAttribute('color', c); P[n] = g; } plainAO(U); dayColors(U); U.uOrtho.value = 0; U.uHorizon.value = 0.75; U.uShore.value = U.uAoMap.value;
  const mat = propMaterial(U), land = clayMaterial('plain', U), sky = HAZE; scene.background = K(sky); scene.fog = new THREE.Fog(sky, 26, 78); scene.add(SK.group);
  // 절벽의 지층 줄: 보라 바위 자리(점 색의 파랑이 초록보다 큰 곳)에만 높이를 따라 부드러운 띠
  { const before = land.onBeforeCompile; land.onBeforeCompile = (sh) => { before(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCliff; varying vec3 uCliff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nuCliff = aCliff;'); sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vClayWp;', 'varying vec3 vClayWp; varying vec3 uCliff;').replace('clayAO = vColor.a; diffuseColor.a = 1.0;', `clayAO = vColor.a; diffuseColor.a = 1.0;
  { float steep = smoothstep(0.52, 0.34, vClayWn.y) * smoothstep(-0.2, 0.0, vClayWn.y); vec3 rc = diffuseColor.rgb; diffuseColor.rgb = mix(rc, uCliff, steep);
    float rk = max(steep, smoothstep(0.02, 0.10, vColor.b - vColor.g)) * smoothstep(0.92, 0.7, abs(vClayWn.y)); vec3 w = vClayWp; float y = w.y + 0.16 * sin(w.x * 0.8 + w.z * 0.5) + 0.09 * sin(w.z * 1.7 - w.x * 1.1) + 0.02 * sin(w.x * 5.0 + w.z * 4.0);
    float b1 = smoothstep(0.30, 0.42, abs(fract(y * 1.15) - 0.5)), b2 = smoothstep(0.36, 0.44, abs(fract(y * 0.53 + 0.3) - 0.5)); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.0), vec3(0.80, 0.76, 0.84), max(b1, b2 * 0.7)), rk); }`); }; land.customProgramCacheKey = () => 'boat-land'; }
  const mesh = (g, hex, m = mat, ao = 1) => { const o = new THREE.Mesh(tinted(g, hex, ao), m); o.castShadow = o.receiveShadow = true; return o; };
  const xz = (q, lat) => [q.x - q.ty * lat, q.y + q.tx * lat], bankH = (q) => (q.high ? 1.3 : BEACH.has(q.sec) ? 0.42 : 0.6);
  // 심을 소품: 24m 네모마다 묶어서 한 번에 그림
  const slots = new Map(), plant = (set, n, x, y, h, s, r = R() * 6.283, sq = 1) => { if (avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) return; const k = `${n}|${Math.floor(x / 24)}|${Math.floor(y / 24)}`; if (!slots.has(k)) slots.set(k, { g: set[n], list: [] }); slots.get(k).list.push([x, y, h, s, r, sq]); };
  // ---------- 둑과 들판 ----------
  const T = [0, 0.33, 0.55, 0.72, 0.84, 0.93], W = T.length + 7;
  // 2026-12-23: 물길이 갈라지고 합쳐지는 곳에서 땅이 겹치거나 벽처럼 서지 않게, 둑 바깥 땅의 높이는 어느 물길의 둑인지와 상관없이 자리(x, y)로만 정한다(가까운 물길 둑 높이를 거리로 섞음)
  const bhs = C.paths.map(({ pts }) => pts.map((_, i) => { let v = 0, n = 0; for (let k = Math.max(0, i - 12); k <= Math.min(pts.length - 1, i + 12); k++) { v += bankH(pts[k]); n++; } return v / n; }));
  const grid = new Map(), CELL = 4; C.paths.forEach((p, pi) => p.pts.forEach((q, i) => { if (i % 2) return; const k = Math.floor(q.x / CELL) * 9973 + Math.floor(q.y / CELL); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([pi, q, bhs[pi][i]]); }));
  /** (x, y) 둘레의 물길: h 땅 높이, own 내 물길 물가까지 m, other 다른 물길(또는 같은 물길의 먼 굽이) 물가까지 m */
  const around = (x, y, pi, s0, R1 = 15) => { let W0 = 0, H0 = 0, own = 99, other = 99; const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL), n = Math.ceil(R1 / CELL); for (let a = ci - n; a <= ci + n; a++) for (let b = cj - n; b <= cj + n; b++) for (const [p, q, h] of grid.get(a * 9973 + b) || []) { const d = Math.hypot(x - q.x, y - q.y) - q.hw; if (d > R1) continue; const w = 1 / Math.max(0.12, d) ** 5; W0 += w; H0 += w * (q.z + h); if (p === pi && Math.abs(q.s - s0) < 26) own = Math.min(own, d); else other = Math.min(other, d); } return { h: W0 ? H0 / W0 : 0, own, other }; };
  /** 이 물길의 물가 자리가 다른 물길의 물속에 얼마나 들어가 있는지. pair = 갈라진 두 길(1·2)끼리, 아니면 이어지는 길과 */
  const inOther = (x, y, pi, pair) => { let m = -9; const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL); for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) for (const [p, q] of grid.get(a * 9973 + b) || []) { if (p === pi || pair !== (p === 3 - pi)) continue; if (Math.abs((x - q.x) * q.tx + (y - q.y) * q.ty) > 0.27) continue; m = Math.max(m, q.hw - Math.abs(-(x - q.x) * q.ty + (y - q.y) * q.tx)); } return m; };
  const tips = [];      // 두 물길의 둑이 만나는 뾰족한 끝(바위를 놓아 마무리)
  for (const path of C.paths) {
    // 구간의 몫: 앞뒤 8m 에 걸쳐 섞음. 갈라진 두 길의 양 끝은 이어지는 길(숲·늪)과 같게
    const wz = (() => { const n = path.pts.length, ix = path.pts.map((q, i) => (path.id === 1 || path.id === 2 ? (i < 44 ? 2 : i > n - 44 ? 3 : ZONE_OF[q.sec] ?? 1) : ZONE_OF[q.sec] ?? 0)), H = 32; return path.pts.map((_, i) => { const w = [0, 0, 0, 0, 0, 0]; let s = 0; for (let k = -H; k <= H; k += 4) { const v = 1 - Math.abs(k) / (H + 4); w[ix[Math.min(n - 1, Math.max(0, i + k))]] += v; s += v; } return w.map((v) => v / s); }); })();
    const toneAt = (w) => TONE[0].map((_, k) => { const c = new THREE.Color(0, 0, 0); w.forEach((v, z) => { if (v) { c.r += TONE[z][k].r * v; c.g += TONE[z][k].g * v; c.b += TONE[z][k].b * v; } }); return c; }), pick = (w) => { let r = R(); for (let z = 0; z < 6; z++) if ((r -= w[z]) < 0) return z; return 5; };
    const pi = C.paths.indexOf(path), pts = path.pts, bh = bhs[pi], hi = pts.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 12); k <= Math.min(pts.length - 1, i + 12); k++) { s += pts[k].high ? 1 : 0; n++; } return s / n; });
    const rows = []; for (let i = 0; i < pts.length; i += 2) rows.push(i); if (rows.at(-1) !== pts.length - 1) rows.push(pts.length - 1);
    for (const sd of [1, -1]) {
      // cut = 이 줄의 물가가 다른 물길의 물속이라 둑이 없는 곳
      const cut = rows.map((i) => { const [x, y] = xz(pts[i], sd * pts[i].hw); return inOther(x, y, pi, true) > 0.02 ? 2 : inOther(x, y, pi, false) > 0.15 ? 1 : 0; });
      rows.forEach((i, j) => { if (j && (cut[j] === 2) !== (cut[j - 1] === 2) && rows.length - j > 3 && j > 3) { const [x, y] = xz(pts[i], sd * pts[i].hw); tips.push([x, y, pts[i].z]); } });
      let ext = rows.map((i, j) => { if (cut[j]) return 0.3; const q = pts[i]; let d = 0.3; while (d < 13) { const [x, y] = xz(q, sd * (q.hw + d)), a = around(x, y, pi, q.s, d + 1.5); if (a.other < a.own - 0.4 || a.other < 0.1) break; d += d < 3 ? 0.3 : 0.7; } return d; });
      const raw = ext; ext = ext.map((_, j) => { const a = raw.slice(Math.max(0, j - 2), j + 3).filter((v, k) => !cut[Math.max(0, j - 2) + k]); return cut[j] || !a.length ? 0.3 : Math.min(a.reduce((s, v) => s + v, 0) / a.length, raw[j] + 0.5); });
      const tops = new Map(), topAt = (j, d) => { const i = rows[j], q = pts[i], [x, y] = xz(q, sd * (q.hw + d)), key = `${j}|${d.toFixed(2)}`; if (tops.has(key)) return tops.get(key); const a = around(x, y, pi, q.s), far = Math.min(a.own, a.other), k = smooth(0.25, 0.7, d);
        const v = (q.z + bh[i]) * (1 - k) + a.h * k + 0.05 * smooth(0.3, 0.9, d) + (blotch(x * 0.6, y * 0.6, 3) - 0.45) * 0.35 * smooth(0.8, 3, far) + 3.4 * smooth(3.4, 11, far) * (BEACH.has(q.sec) ? 0.3 : 1); tops.set(key, v); return v; };
      for (let c0 = 0; c0 < rows.length - 1; c0 += 48) {
        const c1 = Math.min(rows.length - 1, c0 + 48), pos = [], col = [], idx = [], clf = [];
        for (let j = c0; j <= c1; j++) {
          const i = rows[j], q = pts[i], sandy = BEACH.has(q.sec) ? 1 : 0, H = bh[i], [G1, G2, LIP, SOIL, ROCK, ROCK2, CREAM] = toneAt(wz[i]);
          for (let w = 0; w < W; w++) {
            let d, z, c; const under = w < T.length;
            if (under) { d = -0.6 + 0.9 * T[w]; z = q.z - 0.3 + (H + 0.3) * T[w]; } else { const f = [0.02, 0.09, 0.2, 0.36, 0.55, 0.77, 1][w - T.length]; d = 0.3 + 0.03 + (ext[j] - 0.3) * f; z = topAt(j, d); }
            const [x, y] = xz(q, sd * (q.hw + d)), n1 = blotch(x * 0.9, y * 0.9, 7), n2 = blotch(x * 0.35, y * 0.35, 1);
            const g = mixC(G1, G2, smooth(0.25, 0.8, n2)).lerp(LIP, smooth(1.1, 0.2, d) * 0.55), st = Math.sin((z + n1 * 0.12) * 17) > 0.35 ? 1 : 0, rock = mixC(ROCK, ROCK2, st * 0.7), wall = mixC(mixC(SOIL, rock, 0.25 + 0.75 * hi[i]), CREAM, hi[i] * smooth(0.78, 0.9, under ? T[w] : 1));
            c = mixC(wall, hi[i] > 0.5 && d < 0.7 ? CREAM : g, under ? smooth(0.5, 0.75, T[w] + (n1 - 0.5) * 0.25) * (1 - hi[i]) : 1); if (sandy) c.lerp(mixC(SAND, SAND2, n1), under ? 1 : smooth(4.6, 2.6, d + n1)); if (q.sec === 'cave') c.lerp(mixC(SOIL, ROCK, 0.45 + 0.4 * n1), smooth(3.4, 2.4, d)); if (w < 2) c.multiplyScalar(0.92);
            pos.push(x, z, -y); col.push(c.r, c.g, c.b, under ? 0.72 + 0.28 * T[w] : 1); clf.push(ROCK.r, ROCK.g, ROCK.b);
          }
          if (j > c0 && !cut[j] && !cut[j - 1]) for (let w = 0; w < W - 1; w++) { const a = (j - c0 - 1) * W + w, b = a + W; sd > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('aCliff', new THREE.Float32BufferAttribute(clf, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, land); m.castShadow = m.receiveShadow = true; scene.add(m);
      }
      // 심기: 물가(부들·연잎·돌) → 가까운 풀 → 덤불 → 먼 나무
      const near = (i) => (path.pts === C.paths[0].pts && i < 40);
      for (let j = 1; j < rows.length - 1; j++) {
        const i = rows[j], q = pts[i], e = ext[j], cave = q.sec === 'cave'; if (q.fall || cut[j]) continue; const put = (set, n, d, s, o = {}) => { if (d > e - 0.05) return; const [x, y] = xz(q, sd * (q.hw + d)); plant(set, n, x, y, (d > 0.3 ? topAt(j, d) : q.z - 0.3 + (bh[i] + 0.3) * (d + 0.6) / 0.9) + (o.h || 0), s, o.r, o.sq); };
        if (cave) { if (j % 7 === 0 && e > 3.2) put(P, 'TreeB', 3 + R() * (e - 3), 1.5 + R() * 0.5); continue; }
        if (R() < 0.09) put(P, wz[i][4] > 0.5 ? 'CoralRock' : wz[i][1] > 0.5 ? 'GorgeRock' : R() < 0.5 ? 'RockB' : 'RockA', 0.10 + R() * 0.15, 0.34 + R() * 0.28, { h: -0.10 });
        const Z = GROW[pick(wz[i])], one = (a) => a[Math.floor(R() * a.length)];
        if (R() < (q.fast ? Z.reed * 0.4 : Z.reed)) { put(P, 'CattailS', -0.10 + R() * 0.35, 0.55 + R() * 0.35); if (Z.reed > 0.2) put(P, 'CattailS', 0.05 + R() * 0.5, 0.5 + R() * 0.3); }
        for (let k = 0; k < (R() < (Z.twice || 0) ? 2 : 1); k++) if (R() < Z.small[0]) put(P, one(Z.small[1]), 0.45 + R() * (Z.twice ? 3.0 : 1.7), 1.0 + R() * 0.7);
        if (R() < Z.bush[0]) put(P, one(Z.bush[1]), 0.95 + R() * 1.1, 0.9 + R() * 0.6);
        if (!near(i) && R() < Z.near[0] && e > 2.4) put(P, one(Z.near[1]), 1.9 + R() * Math.min(1.6, e - 2.2), Z.near[2] + R() * Z.near[3]);
        if (e > 5 && R() < Z.far[0]) put(P, one(Z.far[1]), 4.2 + R() * (e - 4.4), Z.far[2] + R() * Z.far[3]);
        if (e > 3 && R() < Z.spire) { const k = 1.3 + R() * 1.1, d = 1.9 + R() * Math.min(4, e - 2.6), sq = 1.7 + R() * 1.5; put(P, Z.rock, d, k, { h: -0.3, sq }); if (R() < 0.7) put(P, Z.rock, d + 0.6, k * 0.62, { h: -0.2, sq: sq * 0.75 }); }
        if (q.high && R() < 0.14) put(P, Z.rock || 'RockB', 0.75 + R() * 0.7, 0.8 + R() * 0.8, { h: -0.15 });
      }
    }
  }
  // 두 물길 사이 뾰족한 땅끝: 둥근 바위 몇 개로 마무리
  { const done = []; for (const [x, y, z] of tips) { if (done.some(([a, b]) => Math.hypot(a - x, b - y) < 2.6)) continue; const same = tips.filter(([a, b]) => Math.hypot(a - x, b - y) < 2.6), cx = same.reduce((v, q) => v + q[0], 0) / same.length, cy = same.reduce((v, q) => v + q[1], 0) / same.length; done.push([x, y]); const J = Math.hypot(x - C.paths[1].pts[0].x, y - C.paths[1].pts[0].y) < 12 ? C.paths[1].pts[0] : C.paths[1].pts.at(-1), jl = Math.hypot(x - J.x, y - J.y) || 1, lx = (x - J.x) / jl * 0.5, ly = (y - J.y) / jl * 0.5;      // 땅 안쪽으로 반 m: 배가 바위에 겹치지 않게
    for (const [ox, oy, k, h] of [[0, 0, 1.5, -0.12], [0.55, 0.3, 0.95, -0.12], [-0.5, 0.35, 1.05, -0.12], [0.1, -0.55, 0.8, -0.16], [-0.35, -0.4, 0.6, -0.16]]) { const r = prop(P, k > 1.2 ? 'RockB' : R() < 0.5 ? 'RockA' : 'RockB', mat); r.position.set(cx + lx + ox, z + h, -(cy + ly + oy)); r.scale.setScalar(k); r.rotation.y = R() * 6; r.name = 'Tip'; scene.add(r); } } }
  // 연잎: 물살이 느린 곳 물가
  const lilies = []; for (const [pi, a, b] of [[0, 3, 11], [0, C.secRange(0, 'dam')[0] + 2, C.secRange(0, 'dam')[0] + 14], [2, 8, C.paths[2].len * 0.44], [3, C.secRange(3, 'whirl')[0] + 14, C.secRange(3, 'whirl')[1] - 4]]) for (let s = a; s < b; s += pi === 3 ? 0.6 + R() * 0.8 : 1.3 + R() * 1.6) { const q = C.at(pi, s), sd = R() < 0.5 ? 1 : -1, lat = sd * (q.hw - 0.42), [x, y] = xz(q, lat), m = prop(B, R() < 0.4 ? 'LilyB' : 'LilyA', mat); m.scale.setScalar(0.8 + R() * 0.5); m.position.set(x, q.z + C.surf(pi, s, lat) + 0.045, -y); m.rotation.y = R() * 6; m.castShadow = false; scene.add(m); lilies.push(m); }
  const small = [], m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); for (const { g, list } of slots.values()) { if (!g.boundingBox) g.computeBoundingBox(); const im = new THREE.InstancedMesh(g, mat, list.length); list.forEach(([x, y, h, s, r, sq], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h, -y), qt.setFromAxisAngle(up, r), new THREE.Vector3(s, s * sq, s)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); const tall = g.boundingBox.max.y * Math.max(...list.map((q) => q[3] * (q[5] ?? 1))); im.castShadow = tall > 0.3; small.push({ im, c: im.boundingSphere.center, far: im.boundingSphere.radius + tall * 200 }); }
  // ---------- 동굴: 안쪽은 지층 줄 바위, 바깥은 풀 덮인 둥근 언덕 ----------
  { const cave = C.paths[1].pts.filter((q) => q.sec === 'cave'), N = 20; for (const out of [0, 1]) { const pos = [], col = [], idx = []; cave.forEach((q, i) => { const t = Math.min(i, cave.length - 1 - i) * 0.25, Rr = q.hw + 0.3 + out * (0.5 + 0.4 * smooth(0, 3, t)), top = (q.hw + 0.3) * 1.1 + 0.8 + out * (0.4 + 0.5 * smooth(0, 3, t)); for (let k = 0; k <= N; k++) { const a = Math.PI * k / N, lump = (blotch(q.s * 0.9 + k * 0.4, k * 0.8, out) - 0.5) * (out ? 0.35 : 0.28), lat = Math.cos(a) * (Rr + lump), h = Math.sin(a) * (top + lump), [x, y] = xz(q, lat), z = q.z - 0.3 + h; pos.push(x, z, -y); const st = Math.sin((z + lump) * 13) > 0.4 ? 1 : 0, c = mixC(ROCK, ROCK2, st * 0.7); if (out) c.lerp(mixC(G1, G2, blotch(x, y, 4)), smooth(0.35, 0.6, h / top)); else c.multiplyScalar(0.9); col.push(c.r, c.g, c.b, out ? 1 : 0.7); } if (i) for (let k = 0; k < N; k++) { const a = (i - 1) * (N + 1) + k, b = a + N + 1; out ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('aCliff', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [ROCK.r, ROCK.g, ROCK.b]).flat(), 3)); const m = new THREE.Mesh(g, land); m.castShadow = !!out; m.receiveShadow = true; scene.add(m); }
    // 입구 테: 울퉁불퉁한 둥근 바위 아치(위는 크림색으로 덮임) + 발치의 바위
    for (const [q, sg] of [[cave[0], 1], [cave.at(-1), -1]]) { const Rr = q.hw + 0.62, top = (q.hw + 0.3) * 1.1 + 1.02, nu = 72, nv = 18, pos = [], col = [], idx = [], fx = q.tx * sg, fy = q.ty * sg;
      for (let u = 0; u <= nu; u++) { const a = -0.12 + (Math.PI + 0.24) * u / nu, r = 0.62 + 0.13 * Math.abs(Math.sin(a * 4.5 + 0.6)) + 0.06 * Math.sin(a * 11 + 2), ca = Math.cos(a), sa = Math.sin(a); for (let v = 0; v <= nv; v++) { const b = v / nv * Math.PI * 2, o = Math.cos(b) * r, f = Math.sin(b) * r * 1.25, lat = ca * (Rr + o), h = sa * (top + o), [x0, y0] = xz(q, lat), x = x0 + fx * (f + 0.3), y = y0 + fy * (f + 0.3), z = q.z - 0.3 + h; pos.push(x, z, -y); const c = mixC(ROCK, CREAM, smooth(0.62, 0.74, sa * Math.max(0, Math.cos(b)) + 0.10 * Math.sin(u * 0.8 + v))); col.push(c.r, c.g, c.b, 1); } if (u) for (let v = 0; v < nv; v++) { const A = (u - 1) * (nv + 1) + v, B2 = A + nv + 1; sg > 0 ? idx.push(A, B2, A + 1, B2, B2 + 1, A + 1) : idx.push(A, A + 1, B2, B2, A + 1, B2 + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'CaveLip'; scene.add(m);
      for (const s2 of [-1, 1]) for (const [d, f, k] of [[1.5, -0.7, 1.5], [2.5, -0.3, 1.1], [1.9, -1.6, 0.8]]) { const lat = s2 * (q.hw + d), [x, y] = xz(q, lat), r = prop(P, 'RockB', mat); r.position.set(x + fx * f, q.z + 0.30, -(y + fy * f)); r.scale.setScalar(k); r.rotation.y = R() * 6; scene.add(r); } } }
  // ---------- 바다 ----------
  const end = C.paths[3].pts.at(-1), sea = makeSea(U, end.z - 0.02); sea.position.x = end.x + end.tx * 60; sea.position.z = -(end.y + end.ty * 60); scene.add(sea);
  // ---------- 빛: 해는 보고 있는 배를 따라다님 ----------
  const sun = new THREE.DirectionalLight('#fff1cf', 2.5), hemi = new THREE.HemisphereLight('#e6eeff', '#e8d6b4', 1.35), fill = new THREE.DirectionalLight('#cfe0f4', 0.35); fill.position.set(4, 5, -5); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(sun, sun.target, hemi, fill); const D = new THREE.Vector3(-0.42, 0.80, 0.42).normalize(), step = 26 / 2048 * 8;
  return { /** 화면에서 키가 4점도 안 되게 먼 풀과 꽃은 이번 그림에서 뺌 */ thin(cam) { for (const q of small) q.im.visible = q.c.distanceTo(cam.position) < q.far; }, U, B, P, F, mat, mesh, own: () => propMaterial(U), prop: (n, m = mat) => prop(B, n, m), plant: (n, m = mat) => prop(P, n, m), fish: (k) => prop(F, 'Fish' + (k % 3), mat), ROCK: '#a08aa6', WOOD: '#c08a60',
    view(x, y, z) { const q = (v) => Math.round(v / step) * step; sun.target.position.set(q(x), q(y), q(z)); sun.position.copy(sun.target.position).addScaledVector(D, 24); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }, sky(cam, t) { SK.put(t); SK.follow(cam); }, update(t) { U.uT.value = t; }, size(w, h) { U.uRes.value.set(w, h); } };
}
