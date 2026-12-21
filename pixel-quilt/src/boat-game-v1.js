// 2대2 미니게임 "종이배 개울 경주" 화면 (2026-12-06 첫 판)
// 규칙은 game/boat-rules.js. 여기서는 그리기(굽이치는 개울, 카메라가 배를 따라감) + 조작(젓기 버튼 / 휴대폰 앞뒤 기울기 / 키보드) + 컴퓨터 고양이.
// runBoatGame()은 말판(board-game.js) 2대2 룰렛에서도 불러 씀: 끝나면 결과(이긴 팀·진 팀, 간 거리 %, 젓기 수, MVP)를 돌려줌.
// 그림은 첫 판: 코드로 만든 개울·둑·풀숲·바위·연잎·소용돌이·생선, 종이배 두 척.
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { createBoat, boatBot, BOAT, creekX, creekHW } from './game/boat-rules-v1.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const BOAT_TEAM = [{ name: '파랑 팀', color: '#4f8fe0', paper: '#d6e4fb' }, { name: '빨강 팀', color: '#e0584f', paper: '#fbdcd6' }];
const SIDE = { L: '왼쪽 노', R: '오른쪽 노' };
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);
const nearest = (t) => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };

function canvasTex(w, h, draw, repeat = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = nearest(new THREE.CanvasTexture(cv)); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const rndOf = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

/** 물: 옅은 물색 + 물결 줄 (반복 그림, 흐름 따라 흘려 보냄) */
const waterTex = () => canvasTex(64, 64, (g, w, h) => {
  const r = rndOf(5); g.fillStyle = '#5fb7d3'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#6cc3dc' : '#4fa5c4'; g.fillRect(r() * w | 0, r() * h | 0, 3 + (r() * 6 | 0), 1); }
  for (let i = 0; i < 14; i++) { g.fillStyle = '#bfeaf4'; g.fillRect(r() * w | 0, r() * h | 0, 2 + (r() * 3 | 0), 1); }
}, true);
const grassTex = () => canvasTex(64, 64, (g, w, h) => {
  const r = rndOf(9); g.fillStyle = '#7fae4f'; g.fillRect(0, 0, w, h);
  const c = ['#6f9d45', '#93c25e', '#a3cc68', '#628f3e']; for (let i = 0; i < 260; i++) { g.fillStyle = c[i % 4]; g.fillRect(r() * w | 0, r() * h | 0, 1, 2); }
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f0d8' : '#f6c84b'; g.fillRect(r() * w | 0, r() * h | 0, 1, 1); }
}, true);
const spiralTex = () => canvasTex(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(230,250,255,.9)'; g.lineWidth = 2;
  for (let k = 0; k < 3; k++) { g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr = 2 + a * 3.2, t = a + (k * Math.PI * 2) / 3; g.lineTo(32 + Math.cos(t) * rr, 32 + Math.sin(t) * rr); } g.stroke(); }
});

/** 개울 띠(물·모래 둑): y를 따라 개울 가운데 ± 폭으로 만든 띠 모양 */
function ribbon(y0, y1, inner, outer, mat, h) {
  const pos = [], uv = [], idx = [];
  const n = Math.ceil((y1 - y0) / 0.2);
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n, cx = creekX(y), hw = creekHW(y);
    const a = cx + inner(hw), b = cx + outer(hw);
    pos.push(a, h, -y, b, h, -y); uv.push(a / 1.5, y / 1.5, b / 1.5, y / 1.5);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

/** 종이배: 접은 종이처럼 각진 배 + 뒤에 팀 깃발 */
export function makePaperBoat(team) {
  const g = new THREE.Group();
  const L1 = 0.42, L0 = 0.25, X1 = 0.2, X0 = 0.13, H = 0.13;
  const v = (x, y, z) => [x, y, z];
  const T = [ // 바닥, 양옆, 앞뒤 (삼각형 목록)
    [v(-X0, 0, -L0), v(X0, 0, -L0), v(X0, 0, L0)], [v(-X0, 0, -L0), v(X0, 0, L0), v(-X0, 0, L0)],
    [v(-X0, 0, -L0), v(-X0, 0, L0), v(-X1, H, L1 * 0.8)], [v(-X0, 0, -L0), v(-X1, H, L1 * 0.8), v(-X1, H, -L1 * 0.8)],
    [v(X0, 0, L0), v(X0, 0, -L0), v(X1, H, -L1 * 0.8)], [v(X0, 0, L0), v(X1, H, -L1 * 0.8), v(X1, H, L1 * 0.8)],
    [v(X0, 0, -L0), v(-X0, 0, -L0), v(0, H * 1.25, -L1)], [v(-X0, 0, -L0), v(-X1, H, -L1 * 0.8), v(0, H * 1.25, -L1)], [v(X1, H, -L1 * 0.8), v(X0, 0, -L0), v(0, H * 1.25, -L1)],
    [v(-X0, 0, L0), v(X0, 0, L0), v(0, H * 1.25, L1)], [v(-X1, H, L1 * 0.8), v(-X0, 0, L0), v(0, H * 1.25, L1)], [v(X0, 0, L0), v(X1, H, L1 * 0.8), v(0, H * 1.25, L1)],
  ];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(2), 3)); geo.computeVertexNormals();
  const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: BOAT_TEAM[team].paper, roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  hull.position.y = -0.03; g.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(X1 * 2 + 0.01, 0.025, 0.06), new THREE.MeshStandardMaterial({ color: BOAT_TEAM[team].color, roughness: 1 }));
  stripe.position.set(0, H - 0.04, -0.3); g.add(stripe);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), new THREE.MeshStandardMaterial({ color: '#fffdf6' })); pole.position.set(0, 0.22, 0.34); g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshStandardMaterial({ color: BOAT_TEAM[team].color, side: THREE.DoubleSide })); flag.position.set(0.05, 0.33, 0.34); g.add(flag);
  g.userData.flag = flag;
  // 노 두 개(왼쪽, 오른쪽): 손잡이 쪽을 축으로 돌림
  g.userData.oars = {};
  for (const s of ['L', 'R']) {
    const sx = s === 'L' ? -1 : 1, pivot = new THREE.Group(); pivot.position.set(sx * 0.17, 0.12, -0.02);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4), new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 1 }));
    shaft.rotation.z = sx * 1.15; shaft.position.set(sx * 0.15, -0.07, 0); pivot.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.09), new THREE.MeshStandardMaterial({ color: '#c99a5e', roughness: 1 }));
    blade.position.set(sx * 0.31, -0.14, 0); pivot.add(blade);
    g.add(pivot); g.userData.oars[s] = pivot;
  }
  return g;
}

function makeFish() {
  const f = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#f29a52', roughness: 1, flatShading: true, emissive: '#5a2a00' });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), m); body.scale.set(1.6, 0.6, 0.9); f.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 4), m); tail.rotation.z = Math.PI / 2; tail.position.x = -0.12; f.add(tail);
  return f;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[a,b],[c,d]]), human(내 고양이, null이면 관전), rig·fabrics, seed
 */
export async function runBoatGame({ host, pad, teams, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const B = createBoat(teams, { seed, dur: quick ? 40 : BOAT.DUR });
  const kinds = B.S.players.map((p) => p.kind);
  const P = Object.fromEntries(B.S.players.map((p) => [p.kind, p]));
  const me = human ? P[human] : null, mate = me ? B.S.players.find((q) => q.team === me.team && q !== me) : null;
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#6d9a48;z-index:5';
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const LOWH = 300;
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setPixelRatio(Math.min(1, LOWH / Math.max(1, h))); renderer.setSize(w, h); };
  fit();
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#6d9a48');
  const LEN = BOAT.LEN, Y0 = -4, Y1 = LEN + 8;
  // 풀밭 바닥
  const gt = grassTex(); gt.repeat.set(30 / 1.5, (Y1 - Y0) / 1.5);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, Y1 - Y0), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -(Y0 + Y1) / 2); ground.receiveShadow = true; scene.add(ground);
  // 모래 둑 + 물
  const sand = new THREE.MeshStandardMaterial({ color: '#d8c38c', roughness: 1 });
  scene.add(ribbon(Y0, Y1, (hw) => -hw - 0.18, (hw) => -hw + 0.02, sand, -0.005), ribbon(Y0, Y1, (hw) => hw - 0.02, (hw) => hw + 0.18, sand, -0.005));
  const wt = waterTex();
  const water = ribbon(Y0, Y1, (hw) => -hw, (hw) => hw, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.6, transparent: true, opacity: 0.95 }), 0.0);
  scene.add(water);
  // 둑 꾸밈: 풀숲·갈대·나무·돌 (그림자 있음)
  const deco = new THREE.Group(); scene.add(deco);
  { const r = rndOf(seed % 1000 + 3);
    const bushM = new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 1, flatShading: true }), bush2 = new THREE.MeshStandardMaterial({ color: '#5f9c44', roughness: 1, flatShading: true });
    const trunkM = new THREE.MeshStandardMaterial({ color: '#7c5229', roughness: 1, flatShading: true }), reedM = new THREE.MeshStandardMaterial({ color: '#9bbf5a', roughness: 1 });
    const stoneM = new THREE.MeshStandardMaterial({ color: '#a7a39a', roughness: 1, flatShading: true });
    for (let y = Y0; y < Y1; y += 0.5 + r() * 0.7) for (const s of [-1, 1]) {
      const x = creekX(y) + s * (creekHW(y) + 0.3 + r() * 2.6), k = r();
      if (k < 0.35) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + r() * 0.18, 0), r() < 0.5 ? bushM : bush2); m.position.copy(W(x, y, 0.12)); m.scale.y = 0.75; deco.add(m); }
      else if (k < 0.5) { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.4, 5), trunkM); tr.position.y = 0.2; t.add(tr); const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + r() * 0.12, 0), bushM); top.position.y = 0.55; t.add(top); t.position.copy(W(x + s * 0.6, y, 0)); deco.add(t); }
      else if (k < 0.7) { for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.25 + r() * 0.15, 3), reedM); m.position.copy(W(creekX(y) + s * (creekHW(y) + 0.05 + r() * 0.15), y + r() * 0.3, 0.14)); m.rotation.z = (r() - 0.5) * 0.4; deco.add(m); } }
      else if (k < 0.8) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + r() * 0.08, 0), stoneM); m.position.copy(W(creekX(y) + s * (creekHW(y) + 0.1), y, 0.03)); deco.add(m); }
    }
    deco.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  // 출발선(밧줄)과 결승선(바둑판 띠 + 기둥 + 현수막)
  { const rope = new THREE.Mesh(new THREE.BoxGeometry(creekHW(0.6) * 2 + 0.4, 0.02, 0.03), new THREE.MeshStandardMaterial({ color: '#e9d8a6' })); rope.position.copy(W(creekX(0.6), 0.6, 0.02)); scene.add(rope);
    const ft = canvasTex(16, 2, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#2b2a33' : '#fffdf6'; g.fillRect(i, j, 1, 1); } });
    const hw = creekHW(LEN) + 0.2, cx = creekX(LEN);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, 0.16), new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0.9 })); line.rotation.x = -Math.PI / 2; line.position.copy(W(cx, LEN, 0.01)); scene.add(line);
    const poleM = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 1 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), poleM); p.position.copy(W(cx + s * hw, LEN, 0.45)); p.castShadow = true; scene.add(p); }
    const bt = canvasTex(96, 16, (g, w, h) => { g.fillStyle = '#f6c84b'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2a33'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('🐟 결승 🐟', w / 2, 12); });
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, 0.22), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); ban.position.copy(W(cx, LEN, 0.82)); scene.add(ban);
  }
  // 바위·연잎·소용돌이·생선
  const rockM = new THREE.MeshStandardMaterial({ color: '#8e8a83', roughness: 1, flatShading: true });
  for (const r of B.S.rocks) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r.r, 0), rockM); m.position.copy(W(r.x, r.y, r.r * 0.25)); m.scale.y = 0.7; m.rotation.y = r.x * 5; m.castShadow = m.receiveShadow = true; scene.add(m); }
  const padM = new THREE.MeshStandardMaterial({ color: '#5c9e44', roughness: 1, side: THREE.DoubleSide }), padM2 = new THREE.MeshStandardMaterial({ color: '#4a8a38', roughness: 1, side: THREE.DoubleSide });
  for (const pd of B.S.pads) for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + pd.x, rr = pd.r * (i ? 0.55 : 0.2), lr = 0.12 + (i % 2) * 0.05;
    const m = new THREE.Mesh(new THREE.CircleGeometry(lr, 12, 0.4, Math.PI * 2 - 0.5), i % 2 ? padM : padM2); m.rotation.x = -Math.PI / 2; m.rotation.z = a;
    m.position.copy(W(pd.x + Math.cos(a) * rr, pd.y + Math.sin(a) * rr, 0.008 + i * 0.001)); m.receiveShadow = true; scene.add(m);
    if (i === 2) { const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshStandardMaterial({ color: '#f2a6c6', flatShading: true })); fl.position.copy(W(pd.x + Math.cos(a) * rr, pd.y + Math.sin(a) * rr, 0.03)); scene.add(fl); }
  }
  const st = spiralTex(), whirls = B.S.whirls.map((wh) => { const m = new THREE.Mesh(new THREE.CircleGeometry(wh.r + 0.05, 20), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(W(wh.x, wh.y, 0.012)); scene.add(m); return m; });
  const fishObjs = B.S.fish.map((f) => { const o = makeFish(); o.position.copy(W(f.x, f.y, 0.03)); scene.add(o); return o; });
  scene.add(new THREE.HemisphereLight('#e6f6ff', '#4a6a30', 1.0));
  const sun = new THREE.DirectionalLight('#fff1d0', 1.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); sun.shadow.bias = -0.002;
  scene.add(sun, sun.target);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  const camS = { y: BOAT.START + 1, x: creekX(BOAT.START + 1), hh: 3 };
  function placeCam(dt, shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    // 두 배 가운데를 따라가고, 서로 멀어지면 조금 멀리서 봄
    const ys = B.S.boats.map((b) => b.y), sep = Math.abs(ys[0] - ys[1]);
    const ty = Math.min(LEN + 1.2, Math.max(1.5, (ys[0] + ys[1]) / 2 + 0.7)), tx = creekX(ty);
    const thh = Math.min(5.2, Math.max(2.7, 3.3 / asp, sep * 0.62 + 1.6));
    const k = Math.min(1, dt * 3);
    camS.y += (ty - camS.y) * k; camS.x += (tx - camS.x) * k * 0.6; camS.hh += (thh - camS.hh) * Math.min(1, dt * 1.5);
    const Hh = camS.hh;
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH)), n = performance.now();
    const tgt = W(camS.x + Math.sin(n / 23) * shake * 0.04, camS.y, Math.sin(n / 17) * shake * 0.04);
    cam.position.copy(tgt).addScaledVector(dir, -20); cam.up.copy(up); cam.lookAt(tgt);
    sun.target.position.copy(tgt); sun.position.copy(tgt).add(V(-2, 6, 3));
  }
  // ---------- 배와 고양이 ----------
  const boats = [0, 1].map((t) => { const g = makePaperBoat(t); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; });
  const cats = {};
  for (const k of kinds) {
    const p = P[k], c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    boats[p.team].add(c.object);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; boats[p.team].add(mark); }
    cats[k] = { ...c, mark };
  }
  let S = 1;
  { const c = cats[kinds[0]]; const par = c.object.parent; scene.add(c.object); c.object.position.set(0, 0, 0); c.object.rotation.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.34 / h; par.add(c.object); }
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4, up = 0.9) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.8 + Math.random() * 0.6);
      fx.push({ mesh: m, t0: B.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ring(x, y, r0, r1, color, dur = 0.6) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 20), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.015)); scene.add(m);
    fx.push({ mesh: m, t0: B.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 0.8 * (1 - q); } });
  }
  /** 물 튀기기: 뱃머리 앞으로 물방울 부채꼴 */
  function spray(x, y, h) {
    const mat = new THREE.MeshStandardMaterial({ color: '#cdeefa', roughness: 0.5, flatShading: true });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.025, 0), mat); scene.add(m);
      const a = h + (Math.random() - 0.5) * BOAT.SPLASH_CONE * 1.6, v = 1.2 + Math.random() * 0.8, vy = 1 + Math.random() * 0.6;
      fx.push({ mesh: m, t0: B.S.t, dur: 0.6, update: (q, tt) => { m.position.copy(W(x - Math.sin(a) * v * tt, y + Math.cos(a) * v * tt, 0.15 + vy * tt - 3 * tt * tt)); m.scale.setScalar(1 - q * 0.7); } });
    }
  }
  const toasts = [];
  const toast = (team, text, color = '#fff') => toasts.push({ team, text, color, at: performance.now() });
  let shakeT = -9; const strokeAt = {};
  // ---------- 조작 ----------
  // 젓기 = 버튼 한 번 / ↑·W / 휴대폰 앞으로 넘겼다 뒤로 당기기. 냥! = 물 튀기기(K·스페이스)
  const input = { stroke: false, splash: false, tilt: null, beta0: null };
  const onKey = (e) => {
    if (e.repeat) return; const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w' || k === 'arrowdown' || k === 's') { input.stroke = true; e.preventDefault(); }
    if (k === 'k' || k === ' ' || k === 'j' || k === 'enter') { input.splash = true; e.preventDefault(); }
  };
  addEventListener('keydown', onKey);
  const padOld = pad.innerHTML;
  if (human) {
    const tc = BOAT_TEAM[me.team];
    pad.innerHTML = `<div class="boat-pad">
      <div class="mrole" style="border-color:${tc.color}"><b>${me.side === 'L' ? '⬅🚣' : '🚣➡'}</b><span>너는 <b>${SIDE[me.side]}</b><br><small>${NAMES[mate.kind]}(컴퓨터)가 ${SIDE[mate.side]} · 같이 저으면 영차!</small></span></div>
      <button class="bstroke" style="background:${COLOR[human]}">젓기<small>한 번 누르면 한 번</small></button>
      <div class="bside">
        <button class="bsplash">💦 냥!<small>물 튀기기</small><i></i></button>
        <button class="sub mtilt">📱 기울기로 젓기</button>
      </div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${tc.color}">${tc.name}</b> · ${me.side === 'L' ? '왼쪽 노만 저으면 오른쪽으로' : '오른쪽 노만 저으면 왼쪽으로'} 돌아요 · 기울기: 휴대폰을 앞으로 넘겼다가 뒤로 당기기 · 키보드: ↑ 젓기, K 물 튀기기</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 노를 저어요</p>`;
  const sb = pad.querySelector('.bstroke'), spb = pad.querySelector('.bsplash'), spbar = pad.querySelector('.bsplash i');
  if (sb) {
    sb.addEventListener('pointerdown', (e) => { input.stroke = true; e.preventDefault(); });
    spb.addEventListener('pointerdown', (e) => { input.splash = true; e.preventDefault(); });
    const tb = pad.querySelector('.mtilt');
    tb.addEventListener('click', async () => {
      if (input.tilt !== null) { input.tilt = null; input.beta0 = null; tb.textContent = '📱 기울기로 젓기'; tb.classList.remove('on'); return; }
      try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0; } } catch { tb.textContent = '기울기를 못 켰어요'; return; }
      input.tilt = 0; tb.textContent = '📱 기울기 켜짐 (끄기)'; tb.classList.add('on');
    });
  }
  const onOrient = (ev) => { if (input.tilt === null || ev.beta == null) return; if (input.beta0 === null) input.beta0 = ev.beta; input.tilt = Math.max(-1, Math.min(1, -(ev.beta - input.beta0) / 22)); };
  addEventListener('deviceorientation', onOrient);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = B.S.t, left = Math.max(0, B.S.dur - t), nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>` : phase === 'go' && t < 0.8 ? `<div class="cbig">출발!</div>` : '';
    const track = `<span class="btrack">${B.S.boats.map((b) => `<em style="left:${clamp01(b.y / LEN) * 100}%;background:${BOAT_TEAM[b.team].color}"></em>`).join('')}<u>🏁</u></span>`;
    const list = [0, 1].map((ti) => `<span style="border-color:${BOAT_TEAM[ti].color}">${teams[ti].map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''} <b>${P[k].side === 'L' ? '좌' : '우'}</b>`).join(' ')}</span>`).join('');
    let end = '';
    if (phase === 'end') {
      const r = B.result();
      end = `<div class="cend"><div style="color:${BOAT_TEAM[r.winnerTeam].color}">${BOAT_TEAM[r.winnerTeam].name} 승리! ${r.finished[r.winnerTeam] ? '결승선 먼저 도착' : `${r.score[0]}% : ${r.score[1]}%`}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${SIDE[r.side[k]]} · 젓기 ${r.goals[k]}번 · 영차 ${r.sync[k]}${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}</div>`;
    }
    const tl = toasts.filter((o) => nowMs - o.at < 1000).map((o) => {
      const b = B.S.boats[o.team], v = W(b.x, b.y, 0.55).project(cam);
      return `<div class="mtoast" style="left:${(v.x * 0.5 + 0.5) * 100}%;top:${Math.min(92, Math.max(16, (0.5 - v.y * 0.5) * 100)) - ((nowMs - o.at) / 1000) * 6}%;color:${o.color}">${o.text}</div>`;
    }).join('');
    return `<div class="ctop"><b>종이배 개울 경주</b>${track}<span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${tl}${big}${end}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      if (phase === 'go') {
        acc += dt;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) {
            if (k === human) { inputs[k] = { stroke: input.stroke, splash: input.splash }; if (input.tilt !== null) inputs[k].t = input.tilt; input.stroke = input.splash = false; }
            else inputs[k] = boatBot(B, k, mem[k]);
          }
          B.step(1 / 60, inputs);
          for (const e of B.S.events) {
            const b = B.S.boats[e.team ?? 0];
            if (e.type === 'stroke') {
              strokeAt[e.who] = nowMs;
              const sx = e.side === 'L' ? -1 : 1, ox = b.x + Math.cos(b.h) * sx * 0.32, oy = b.y + Math.sin(b.h) * sx * 0.32;
              ring(ox, oy, 0.03, 0.18, '#e6f8ff', 0.5);
              if (e.sync) { toast(e.team, '영차!', '#ffe27a'); ring(b.x, b.y - 0.35, 0.1, 0.45, '#ffffff', 0.6); }
            }
            if (e.type === 'splash') spray(e.x, e.y, e.h);
            if (e.type === 'soaked') { burst(b.x, b.y, 0.3, '#9fdcf0', 10, 0.02, 0.2, 0.3); toast(e.team, '흠뻑!', '#9fdcf0'); if (me && e.team === me.team) shakeT = B.S.t; }
            if (e.type === 'rock') { burst(b.x, b.y, 0.1, '#e6f8ff', 6, 0.02, 0.3); toast(e.team, '쿵!'); if (me && e.team === me.team) shakeT = B.S.t; }
            if (e.type === 'bank') burst(b.x, b.y, 0.05, '#d8c38c', 4, 0.018, 0.2);
            if (e.type === 'whirl') toast(e.team, '빙글빙글~', '#bfeaf4');
            if (e.type === 'fish') { fishObjs[B.S.fish.findIndex((f) => f.x === e.x && f.y === e.y)].visible = false; burst(e.x, e.y, 0.1, '#ffe27a', 10, 0.02, 0.3); toast(e.team, '생선! 쭉~', '#ffe27a'); }
            if (e.type === 'bump') burst(e.x, e.y, 0.15, '#ffffff', 6, 0.02, 0.25);
            if (e.type === 'finish') { const cx = creekX(LEN); burst(cx, LEN, 0.5, BOAT_TEAM[e.team].color, 18, 0.03, 0.8); burst(cx, LEN, 0.5, '#ffe27a', 12, 0.025, 0.7); toast(e.team, '도착!', '#ffe27a'); shakeT = B.S.t; }
          }
          B.S.events.length = 0;
          if (B.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 물 흐름, 소용돌이 돌기, 생선 둥실
      wt.offset.y = -B.S.t * 0.2 / 1.5;
      whirls.forEach((m) => (m.rotation.z = B.S.t * 3));
      fishObjs.forEach((o, i) => { o.position.y = 0.03 + Math.sin(nowMs / 300 + i) * 0.015; o.rotation.y = Math.sin(nowMs / 500 + i) * 0.6; });
      // 배: 위치·방향·출렁임, 노 젓는 모양, 뒤 물결
      for (const b of B.S.boats) {
        const g = boats[b.team];
        g.position.copy(W(b.x, b.y, 0.02 + Math.sin(nowMs / 400 + b.team) * 0.01));
        g.rotation.set(Math.sin(nowMs / 520 + b.team) * 0.04, b.h, Math.sin(nowMs / 610 + b.team * 2) * 0.05 + b.w * 0.05);
        g.userData.flag.rotation.y = Math.sin(nowMs / 160) * 0.4;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0.4 && Math.random() < dt * 6) ring(b.x + Math.sin(b.h) * 0.4, b.y - Math.cos(b.h) * 0.4, 0.05, 0.3, '#d8f3fb', 0.8);
      }
      for (const p of B.S.players) {
        const c = cats[p.kind], o = c.object, sx = p.side === 'L' ? -1 : 1;
        o.position.set(sx * 0.085, 0.0, 0.02);
        o.rotation.set(0, Math.PI, 0);
        o.scale.setScalar(S);
        const st = (nowMs - (strokeAt[p.kind] ?? -1e9)) / 1000;
        const oar = boats[p.team].userData.oars[p.side];
        // 노: 저은 직후 뒤로 쓸고 천천히 앞으로 돌아옴 (평소엔 살짝 들고 있음)
        const sw = st < 0.25 ? -0.9 * Math.sin((st / 0.25) * Math.PI / 2) : st < 0.7 ? -0.9 * (1 - (st - 0.25) / 0.45) : 0;
        oar.rotation.set(0, sx * sw, st < 0.25 ? 0 : sx * 0.15);
        const tt = B.S.t + kinds.indexOf(p.kind) * 0.3;
        const mix = st < 0.3 ? [['Punch_Jab', st * 1.8, 1]] : [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(B.S.t, 1);
        if (c.mark) c.mark.position.set(sx * 0.085, 0.48 + 0.02 * Math.sin(nowMs / 150), 0.02);
      }
      // 휴대폰 화면: 동료가 막 저었으면 젓기 버튼 반짝(지금 저으면 영차!), 물 튀기기 다시 쓸 때까지 막대
      if (sb) {
        sb.classList.toggle('flash', B.S.t - mate.last < BOAT.SYNC_WIN && B.S.t - me.last > 0.3);
        spbar.style.width = `${Math.round(clamp01((B.S.t - me.splashT) / BOAT.SPLASH_CD) * 100)}%`;
      }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (B.S.t - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, B.S.t - f.t0); }
      placeCam(dt, Math.max(0, 1 - (B.S.t - shakeT) / 0.35));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) { cleanup(); resolve(B.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__boat = { B, cats, input };
  });
}

/** 종이배 전용 모양 (CAVE_CSS + MAZE_CSS 위에 덧붙임: .mrole·.mtoast·.mtilt는 미로와 같이 씀) */
export const BOAT_CSS = `
.cave-hud .btrack{position:relative;display:inline-block;width:42%;height:12px;background:rgba(0,0,0,.5);border:2px solid #fff}
.cave-hud .btrack em{position:absolute;top:-4px;width:10px;height:16px;margin-left:-5px;border:2px solid #fff}
.cave-hud .btrack u{position:absolute;right:-14px;top:-6px;text-decoration:none;font-size:14px}
.boat-pad{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto 1fr auto;gap:8px;height:100%;min-height:210px}
.boat-pad .mrole{grid-column:1/3;display:flex;align-items:center;gap:10px;border:3px solid;background:#1d1c24;padding:4px 10px;font-size:15px}
.boat-pad .mrole>b{font-size:24px}
.boat-pad .mrole small{color:#b9b4c6;font-size:11px}
#pad .boat-pad .bstroke{color:#fff;font-size:28px;font-weight:700;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33;touch-action:none;min-height:120px}
#pad .boat-pad .bstroke small{font-size:11px;color:#fff}
#pad .boat-pad .bstroke.flash{outline:5px solid #ffe27a}
.boat-pad .bside{display:grid;gap:6px;align-content:center;width:120px}
#pad .boat-pad .bsplash{position:relative;font-size:18px;font-weight:700;min-height:74px;touch-action:none;overflow:hidden}
#pad .boat-pad .bsplash i{position:absolute;left:0;bottom:0;height:5px;background:#5fb7d3}
#pad .boat-pad .mtilt{font-size:11px;min-height:34px;padding:4px}
.boat-pad .chint{grid-column:1/3;margin:0;font-size:11px;color:#8f8a9c}
`;
