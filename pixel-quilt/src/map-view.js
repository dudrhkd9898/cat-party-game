// 맵 데이터(game/map-data.js)를 3D 장면으로 그림 (2026-12-06). 맵 편집기와 미니게임 화면이 같이 씀.
// 바닥(바탕 + 칠한 칸 + 가장자리 풀), 바깥 울타리, 벽, 물건(기본 물건은 따로 만든 모양, 새 물건은 상자·원기둥·공·원뿔), 빛(낮·노을·밤).
import * as THREE from 'three';
import { GROUNDS, WALL_MATS, CELL, cols, rows, defOf } from './game/map-data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const W = (x, y, h = 0) => V(x, h, -y);
const nearest = (t) => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const shadowy = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; };

/** 바닥 그림: 64칸 = 1m. 칸마다 바닥 종류 색 + 잔점, 물은 물결, 가장자리 풀, 모닥불 둘레 그을음 */
export function groundCanvas(m) {
  const PX = 64, w = Math.round(m.w * PX), h = Math.round(m.h * PX), C = cols(m), R = rows(m), cp = PX * CELL;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const t = m.tiles[r * C + c], G = GROUNDS[t === '.' ? m.env.ground : t] || GROUNDS.d;
    g.fillStyle = G.color; g.fillRect(Math.floor(c * cp), Math.floor(r * cp), Math.ceil(cp) + 1, Math.ceil(cp) + 1);
  }
  // 칸마다 잔점(바닥 종류 색), 물은 가로 물결
  for (let i = 0; i < w * h * 0.06; i++) {
    const x = rnd() * w | 0, y = rnd() * h | 0, c = Math.floor(x / cp), r = Math.floor(y / cp), t = m.tiles[r * C + c];
    const G = GROUNDS[t === '.' ? m.env.ground : t] || GROUNDS.d;
    g.fillStyle = G.dots[i % 3];
    if (G.block) g.fillRect(x, y, 2 + (rnd() * 4 | 0), 1); else g.fillRect(x, y, 1, 1 + (G === GROUNDS.g ? 1 : 0));
  }
  // 물 가장자리: 밝은 테두리 1칸
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const t = m.tiles[r * C + c], G = GROUNDS[t === '.' ? m.env.ground : t]; if (!G || !G.block) continue;
    const isW = (rr, cc) => { if (rr < 0 || cc < 0 || rr >= R || cc >= C) return true; const tt = m.tiles[rr * C + cc]; return !!(GROUNDS[tt === '.' ? m.env.ground : tt] || {}).block; };
    g.fillStyle = '#d8f3fb';
    if (!isW(r - 1, c)) g.fillRect(c * cp, r * cp, cp, 1);
    if (!isW(r + 1, c)) g.fillRect(c * cp, (r + 1) * cp - 1, cp, 1);
    if (!isW(r, c - 1)) g.fillRect(c * cp, r * cp, 1, cp);
    if (!isW(r, c + 1)) g.fillRect((c + 1) * cp - 1, r * cp, 1, cp);
  }
  if (m.env.grassEdge) for (let i = 0; i < (w + h) * 2.2; i++) {
    const e = rnd() * 4 | 0, t = rnd(), d = Math.pow(rnd(), 2) * 14;
    const [x, y] = e === 0 ? [t * w, d] : e === 1 ? [t * w, h - d] : e === 2 ? [d, t * h] : [w - d, t * h];
    g.fillStyle = ['#7fae4f', '#6f9d45', '#93c25e'][i % 3]; g.fillRect(x | 0, y | 0, 1, 2);
  }
  for (const o of m.objects) if (o.def === 'fire') {
    const fx = (o.x + m.w / 2) * PX, fy = (m.h / 2 - o.y) * PX;
    const gr = g.createRadialGradient(fx, fy, 4, fx, fy, 40); gr.addColorStop(0, 'rgba(40,25,15,.6)'); gr.addColorStop(1, 'rgba(40,25,15,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  return cv;
}

function makeFence(m) {
  const g = new THREE.Group(), hw = m.w / 2 + 0.05, hh = m.h / 2 + 0.05;
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5d38', roughness: 1, flatShading: true }), wood2 = new THREE.MeshStandardMaterial({ color: '#a06f46', roughness: 1, flatShading: true });
  const rail = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 0.35));
    for (let i = 0; i <= n; i++) { const t = i / n, p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), wood); p.position.copy(W(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.11)); g.add(p); }
    for (const hgt of [0.08, 0.17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.025), wood2); r.position.copy(W((x0 + x1) / 2, (y0 + y1) / 2, hgt)); r.rotation.y = Math.atan2(y1 - y0, x1 - x0); g.add(r); }
  };
  rail(-hw, -hh, hw, -hh); rail(-hw, hh, hw, hh); rail(-hw, -hh, -hw, hh); rail(hw, -hh, hw, hh);
  return shadowy(g);
}

/** 벽: 재질마다 모양을 조금씩 다르게(나무 = 판자 + 기둥, 돌담 = 울퉁불퉁 돌, 산울타리 = 둥근 잎 덩어리, 벽돌 = 줄눈) */
export function makeWall(w) {
  const g = new THREE.Group(), L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), mat = WALL_MATS[w.mat] || WALL_MATS.wood;
  const col = new THREE.MeshStandardMaterial({ color: mat.color, roughness: 1, flatShading: true });
  if (w.mat === 'hedge') {
    const n = Math.max(1, Math.round(L / 0.16));
    for (let i = 0; i <= n; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(Math.max(w.t, 0.08) * 0.9, 0), col); b.position.set(-L / 2 + (L * i) / n, w.h * 0.55, 0); b.scale.set(1, w.h / Math.max(w.t, 0.08) * 0.6, 1); g.add(b); }
  } else if (w.mat === 'stone') {
    const n = Math.max(1, Math.round(L / 0.12));
    for (let i = 0; i <= n; i++) for (let k = 0; k < Math.max(1, Math.round(w.h / 0.1)); k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(w.t * 0.6, 0), col); b.position.set(-L / 2 + (L * i) / n + (k % 2) * 0.05, 0.05 + k * 0.09, 0); b.scale.set(1.4, 0.8, 1); g.add(b); }
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, w.h, w.t), col); body.position.y = w.h / 2; g.add(body);
    if (w.mat === 'wood') {
      const post = new THREE.MeshStandardMaterial({ color: '#6e4a2c', roughness: 1, flatShading: true });
      const n = Math.max(1, Math.round(L / 0.35));
      for (let i = 0; i <= n; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, w.h + 0.04, w.t + 0.02), post); p.position.set(-L / 2 + (L * i) / n, (w.h + 0.04) / 2, 0); g.add(p); }
    } else {
      const line = new THREE.MeshStandardMaterial({ color: '#d9c7a8', roughness: 1 });
      for (let y = 0.07; y < w.h; y += 0.07) { const l = new THREE.Mesh(new THREE.BoxGeometry(L + 0.002, 0.008, w.t + 0.004), line); l.position.y = y; g.add(l); }
    }
  }
  g.position.copy(W((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, 0));
  g.rotation.y = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
  return shadowy(g);
}

/** 모닥불: 돌 고리 + 장작 + 흔들리는 불꽃 + 빛 */
function makeFire(r) {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 1, flatShading: true });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), stone); m.position.set(Math.cos(a) * r * 0.9, 0.04, Math.sin(a) * r * 0.9); m.scale.y = 0.7; g.add(m); }
  const wood = new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 1, flatShading: true });
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, r * 1.4, 5), wood); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.y = 0.05; g.add(l); }
  const flames = [], fcols = ['#ffd04a', '#ff9a3b', '#ff5a2b'];
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05 + (i % 2) * 0.02, 0.18 + (i % 3) * 0.05, 5), new THREE.MeshBasicMaterial({ color: fcols[i % 3] })); f.position.set((i - 2) * 0.03, 0.15, ((i * 7) % 5 - 2) * 0.02); g.add(f); flames.push(f); }
  const light = new THREE.PointLight('#ff9a4a', 1.2, 2.2, 1.5); light.position.y = 0.35; g.add(light);
  g.userData.flames = flames; g.userData.light = light;
  return g;
}
function makeLogs(r) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#7a5029', roughness: 1, flatShading: true }), end = new THREE.MeshStandardMaterial({ color: '#d9b07a', roughness: 1 });
  [[0, 0.035, 0], [0.07, 0.035, 0.02], [-0.07, 0.035, -0.02], [0.035, 0.1, 0.01], [-0.035, 0.1, 0]].forEach(([x, y, z]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, r * 2, 6), [wood, end, end]); l.rotation.x = Math.PI / 2; l.position.set(x, y, z); g.add(l);
  });
  return g;
}
function makeTree(d) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, d.h * 0.45, 6), new THREE.MeshStandardMaterial({ color: '#7c5229', roughness: 1, flatShading: true })); tr.position.y = d.h * 0.22; g.add(tr);
  const leaf = new THREE.MeshStandardMaterial({ color: d.color, roughness: 1, flatShading: true }), leaf2 = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.color).multiplyScalar(1.15), roughness: 1, flatShading: true });
  [[0, 0.62, 0, 0.26], [0.1, 0.72, 0.05, 0.18], [-0.09, 0.7, -0.04, 0.17], [0, 0.85, 0, 0.15]].forEach(([x, y, z, r], i) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r * d.w * 2, 0), i % 2 ? leaf2 : leaf); b.position.set(x, y * d.h, z); g.add(b); });
  return g;
}
function makeFlowers(d) {
  const g = new THREE.Group(), stem = new THREE.MeshStandardMaterial({ color: '#6f9d45', roughness: 1 });
  const cols2 = [d.color, '#ffe27a', '#fffdf6', '#9ab4ff'];
  for (let i = 0; i < 9; i++) {
    const x = (Math.sin(i * 2.3) * 0.5) * d.w, z = (Math.cos(i * 1.7) * 0.5) * d.d;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, d.h, 3), stem); s.position.set(x, d.h / 2, z); g.add(s);
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 0), new THREE.MeshStandardMaterial({ color: cols2[i % 4], flatShading: true })); f.position.set(x, d.h, z); g.add(f);
  }
  return g;
}

/** 물건 하나: 모양별로 만들고 크기 배율·방향 적용 */
export function makeObject(m, o) {
  const d = defOf(m, o.def), s = o.s || 1;
  let inner;
  const mat = new THREE.MeshStandardMaterial({ color: d.color, roughness: 1, flatShading: true });
  if (d.id === 'fire') inner = makeFire(d.w / 2);
  else if (d.id === 'logs') inner = makeLogs(d.w / 2);
  else if (d.id === 'tree') inner = makeTree(d);
  else if (d.id === 'flower') inner = makeFlowers(d);
  else if (d.shape === 'box') { inner = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.d), mat); b.position.y = d.h / 2; inner.add(b); }
  else if (d.shape === 'cyl') { inner = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(d.w / 2, d.w / 2, d.h, 10), mat); b.scale.z = d.d / d.w; b.position.y = d.h / 2; inner.add(b); }
  else if (d.shape === 'cone') { inner = new THREE.Group(); const b = new THREE.Mesh(new THREE.ConeGeometry(d.w / 2, d.h, 8), mat); b.scale.z = d.d / d.w; b.position.y = d.h / 2; inner.add(b); }
  else { inner = new THREE.Group(); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), mat); b.scale.set(d.w, d.h, d.d); b.position.y = d.h * 0.42; inner.add(b); }
  const g = new THREE.Group(); g.add(inner);
  g.position.copy(W(o.x, o.y, 0)); g.rotation.y = o.rot || 0; g.scale.setScalar(s);
  g.userData = { id: o.id, def: d.id, flames: inner.userData.flames, light: inner.userData.light };
  return shadowy(g);
}

/** 빛 설정: 낮 / 노을 / 밤 */
export function applyLight(preset, hemi, sun, scene, bg) {
  const P = { day: ['#fff3e0', '#4a5a30', 0.9, '#ffe2b8', 1.4], dusk: ['#ffd2b0', '#4a3a40', 0.7, '#ff9a5a', 1.1], night: ['#8a9ad0', '#20283a', 0.45, '#b0c4ff', 0.45] }[preset] || null;
  if (!P) return;
  hemi.color.set(P[0]); hemi.groundColor.set(P[1]); hemi.intensity = P[2]; sun.color.set(P[3]); sun.intensity = P[4];
  const c = new THREE.Color(bg); if (preset === 'dusk') c.lerp(new THREE.Color('#c87a5a'), 0.3); if (preset === 'night') c.multiplyScalar(0.45);
  scene.background = c;
}

/**
 * 맵 전체를 그림. 반환: { group, objs(Map id→물건), update(ms), dispose() }
 * 다시 그릴 때는 dispose 후 새로 부름(편집기에서 바닥·크기를 바꿀 때).
 */
export function buildMap(m) {
  const group = new THREE.Group();
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(m.w + 8, m.h + 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(m.env.bg).multiplyScalar(1.12), roughness: 1 }));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.012; outside.receiveShadow = true; group.add(outside);
  const tex = nearest(new THREE.CanvasTexture(groundCanvas(m)));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.ground = true; group.add(ground);
  if (m.env.fence) group.add(makeFence(m));
  const walls = new THREE.Group(); group.add(walls);
  m.walls.forEach((w, i) => { const o = makeWall(w); o.userData.wall = i; walls.add(o); });
  const objs = new Map();
  for (const o of m.objects) { const g = makeObject(m, o); group.add(g); objs.set(o.id, g); }
  return {
    group, objs, ground, walls,
    update(nowMs) {
      for (const g of objs.values()) if (g.userData.flames) {
        g.userData.flames.forEach((f, i) => { f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(nowMs / (90 + i * 23) + i)); f.rotation.z = Math.sin(nowMs / 130 + i) * 0.15; });
        g.userData.light.intensity = 1.0 + 0.3 * Math.sin(nowMs / 70);
      }
    },
    dispose() { group.traverse((o) => { o.geometry?.dispose?.(); }); tex.dispose(); group.removeFromParent(); },
  };
}
