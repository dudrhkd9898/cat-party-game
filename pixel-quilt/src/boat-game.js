// 2대2 미니게임 "종이배 개울 경주" 화면 2판 (2026-12-21, 그림은 2026-12-23부터 boat-scene.js 의 둥근 소품)
// 규칙은 game/boat-rules.js. 여기서는 그리기(좌우 분할 화면 + 배 뒤 낮은 원근 카메라, 위쪽 작은 코스 지도) + 휴대폰 조작 + 컴퓨터 고양이.
// - 운전: 휴대폰 화면 왼쪽·오른쪽을 엄지로 아래로 쓸면 그쪽 노를 저음(같이 쓸면 영차). 키보드 A·D(←→), W = 둘 다.
// - 사수: 조준판을 끌거나 휴대폰을 돌려(기울기 켜면) 조준점을 움직이고 발사 버튼을 누르는 동안 워터볼을 연달아 날림. 가운데 버튼. 키보드 방향키·스페이스·C.
// - 2판 손질(2026-12-21): 평지 없는 래프팅·코스 2배·속도 2배, 물줄기 → 워터볼(맞으면 경직), 폭포에서 진짜로 날아 떨어짐.
// - 3판 손질(2026-12-21): 속도 2.5배·코스 2배, 조준점은 물길 방향 기준(배를 돌려도 안 움직임), 큰 동굴, 나무 줄기 세 토막,
//   넓은 간헐천, 물 = 층 폭포 물길(water/layerfall.js `createLayerStream`, 색·무늬 그대로),
//   4판: 물 띠 모양 = 규칙의 C.surf(울퉁불퉁·계단 낙차), 비스듬한 둑, 낮은 턱, 배 높이 = 규칙의 hz(통통 튐), 카메라는 빠를수록 가깝게 + 코너 시점 보정.
//   배 무게감(보이는 것만, 규칙은 그대로 2D): 물길 기울기·노 젓기·방향 전환·부딪힘·폭포 낙하를 스프링으로 한 박자 늦게 따라감.
// - 쏠 수 있는 것 위에는 노란 물방울 표식, 조준점이 그 위에 가면 커지고 노래짐, 맞을 때마다 흔들리고 어두워짐(금).
// runBoatGame()은 말판(board-game.js) 2대2 룰렛에서도 불러 씀: 끝나면 결과(이긴 팀·진 팀, 간 거리 %, 활약 점수, MVP)를 돌려줌.
import { miniSfx, miniLoop, createFlow } from './mini-sfx.js';
import { icon, row } from './mini-icons.js';
import { createScenes, frac } from './mini-scenes.js';
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { buildBoatScene } from './boat-scene.js';
import { createBoat, boatBot, BOAT } from './game/boat-rules.js';
import { createLayerStream } from './water/layerfall.js';
import { SPOTS } from './pointing.js';
import { createMiniHud, INFO, tidy } from './mini-hud.js';
import { createPace } from './mini-pace.js';
import { mix as num } from './pad-view.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR0 = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const BOAT_TEAM = [{ name: '파랑 팀', color: '#4f8fe0', paper: '#d6e4fb' }, { name: '빨강 팀', color: '#e0584f', paper: '#fbdcd6' }];
export const ROLE = { drive: '운전', gun: '사수' };
const W = (x, y, h = 0) => V(x, h, -y);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dirOf = (h) => [-Math.sin(h), Math.cos(h)];
const SKY = '#cfe6ec';

/** 길 따라 띠: 점마다 [가로 위치, 높이] 두 줄 → 삼각형 */
function strip(pts, a, b, mat, extra) {
  const pos = [], idx = [], uv = [];
  pts.forEach((q, i) => {
    for (const f of [a, b]) { const [lat, z] = f(q, i); pos.push(q.x - q.ty * lat, z, -(q.y + q.tx * lat)); uv.push(lat, q.s); }
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (extra) extra(g);
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; return m;
}

/** 노란 물방울 표식(그늘에서도 잘 보이게 조금 스스로 밝음) */
let dropM = null;
function makeDrop(LK) { const g = new THREE.Group(); if (!dropM || dropM.userData.LK !== LK) { dropM = LK.own(); dropM.emissive.set('#a07010'); dropM.userData.LK = LK; } const m = LK.prop('Drop', dropM); m.castShadow = false; g.add(m); return g; }

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[a,b],[c,d]]), human(내 고양이, null이면 관전), role('drive'|'gun', 없으면 시작할 때 물음), rig·fabrics, seed, still(초: 그때까지 컴퓨터로 돌리고 멈춤, 사진용)
 */
// team = 여러 명이 휴대폰으로 할 때(board-mini.js 가 줌). 시연 → 역할을 정하면 again 으로 한 번 더 불러 진짜 판
export async function runBoatGame(o) {
  const flow = createFlow('boat', !o.team);
  const { host, pad, teams, human = null, rig, fabrics, seed = Date.now() & 0xffffff, still = null, team = null, again = false } = o, DEMO = team?.demo && !again, LOOK = team?.look, K = teams.flat();
  const NAMES = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].slot != null ? team.who(k) : '컴퓨터'])) : NAMES0, COLOR = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].color])) : COLOR0;
  let { role = null } = o;
  const padOld = pad?.innerHTML;
  // 역할 고르기(시작할 때)
  if (human && !role && still == null) {
    const mate = teams.flat().find((k, i, a) => teams.find((t) => t.includes(human)).includes(k) && k !== human);
    pad.innerHTML = `<h3>🚣 무엇을 맡을까요?</h3><p>${NAMES[mate]}(컴퓨터)가 다른 쪽을 맡아요</p>
      <div class="grid"><button class="big" data-r="drive">🚣 운전<small>엄지로 아래로 쓸어 노 젓기</small></button><button class="big" data-r="gun">💦 사수<small>조준하고 물대포 쏘기</small></button></div>`;
    role = await new Promise((res) => pad.onclick = (e) => { const b = e.target.closest('button[data-r]'); if (b) { pad.onclick = null; res(b.dataset.r); } });
  }
  const B = createBoat(teams, { seed, roles: o.roles || (human && role ? { [human]: role } : {}) });
  const S = B.S, C = B.C;
  const kinds = S.players.map((p) => p.kind);
  const P = Object.fromEntries(S.players.map((p) => [p.kind, p]));
  const me = human ? P[human] : null, mate = me ? S.players.find((q) => q.team === me.team && q !== me) : null;
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = `position:absolute;inset:0;overflow:hidden;background:${SKY};z-index:5`;
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pace = createPace(() => fit());
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setPixelRatio(Math.min(1.5, devicePixelRatio) * pace.k); renderer.setSize(w, h); };
  fit();
  renderer.setScissorTest(true);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud boat-hud'; wrap.appendChild(hud);
  const mh = team ? createMiniHud(wrap, team, kinds, { pins: false, names: false, demo: DEMO, zoom: 1 }) : null; if (mh) fit(); if (mh) hud.className = 'tg';
  const scene = new THREE.Scene();

  // ---------- 코스 ----------
  const LK = await buildBoatScene(scene, C, [[S.wheel.x, S.wheel.y, 4.6], [S.bear.x, S.bear.y, 1.3], [S.dam.q.x, S.dam.q.y, S.dam.q.hw + 0.9]]);   // 둑·들판·동굴·바다·나무·빛
  const streams = [];   // 물: 길마다 층 폭포 물길 한 띠
  for (const path of C.paths) {
    const pts = path.pts;
    // 물
    // 물: 층 폭포 물길(만들어 둔 것 그대로, 내리막을 따라 눕힘). 무늬가 흘러가는 빠르기 = 그 길의 평균 물살
    { const pi = C.paths.indexOf(path), DSs = pts[1].s - pts[0].s, len = pts.at(-1).s;
      const at = (t) => { const f = Math.min(pts.length - 1.001, Math.max(0, t / DSs)), i = Math.floor(f), k = f - i, a = pts[i], b = pts[i + 1]; return [a.x + (b.x - a.x) * k, -(a.y + (b.y - a.y) * k), a.z + (b.z - a.z) * k, a.hw + (b.hw - a.hw) * k]; };
      const flow = pts.reduce((v, q) => v + q.flow, 0) / pts.length, before = [0, C.LA, C.LA, C.LA + C.BR][pi], after = [C.BR + C.LB, C.LB, C.LB, 0][pi];
      const st = createLayerStream({ path: at, len, halfWidth: (t) => at(t)[3], unit: 2 * 2 * (2.5 / 1.6), step: DSs, cols: 16, speed: flow, t0: before, tail: after, y: 0.03 });
      // 4판: 물 띠를 규칙과 같은 물 위 높이(C.surf: 울퉁불퉁·계단 낙차)로 올리고 내림. 무늬·색은 그대로
      { const g = st.mesh.geometry, P = g.getAttribute('position'), cols = 16, rows = P.count / (cols + 1);
        for (let r = 0; r < rows; r++) { const t = (r / (rows - 1)) * len, hw = at(t)[3] * 1.4;
          for (let j = 0; j <= cols; j++) { const lat = -((j / cols) * 2 - 1) * hw, k = r * (cols + 1) + j; P.setY(k, P.getY(k) + C.surf(pi, t, Math.max(-hw / 1.4, Math.min(hw / 1.4, lat)))); } }
        // 갈림길·합류: 겹치는 두 물 띠를 두 물길의 한가운데 선에서 자름(무늬는 그대로, 겹쳐서 어긋나 보이지 않게)
        if (pi === 1 || pi === 2) { const uv = g.getAttribute('uv'), O = C.paths[3 - pi].pts, far = (x, y) => { let d = 1e9; for (const q of O) { const e = Math.hypot(x - q.x, y - q.y); if (e < d) d = e; } return d; };
          for (const end of [0, 1]) {   // 처음(갈라짐)과 끝(합쳐짐)
            const row = (r) => { const t = (r / (rows - 1)) * len, [x0, z0, y0, h0] = at(t), [xa, za] = at(Math.max(0, t - 0.05)), [xb, zb] = at(Math.min(len, t + 0.05)), l = Math.hypot(xb - xa, zb - za) || 1; return { t, x0, z0, y0, h0, hw: h0 * 1.4, dx: (xb - xa) / l, dz: (zb - za) / l }; };
            const list = []; for (let r = 0; r < rows; r++) { const t = (r / (rows - 1)) * len; if (end ? t > len - 14 : t < 14) list.push(r); } if (!end) list.reverse();   // 넓게 벌어진 쪽에서 겹치는 쪽으로
            const w = row(list[Math.floor(list.length * 0.5)]), sg = far(w.x0 - w.dz * 0.5, -(w.z0 + w.dx * 0.5)) < far(w.x0 + w.dz * 0.5, -(w.z0 - w.dx * 0.5)) ? 1 : -1; let cap = 9;
            for (const r of list) { const { t, x0, z0, y0, h0, hw, dx, dz } = row(r), pt = (m) => [x0 - dz * sg * m, z0 + dx * sg * m], ok = (m) => { const [x, z] = pt(m); return far(x, -z) >= m - 0.03; };
              let m0 = hw; if (!ok(hw)) { let a = 0, b = hw; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; ok(m) ? (a = m) : (b = m); } m0 = a; } cap = Math.min(cap, m0); if (cap >= hw) continue;
              for (let j = 0; j <= cols; j++) { const s = ((j / cols) * 2 - 1) * hw; if (s * sg <= cap) continue; const k = r * (cols + 1) + j, [x, z] = pt(cap); P.setXYZ(k, x, y0 + 0.03 + C.surf(pi, t, -sg * Math.min(cap, h0)), z); uv.setX(k, (sg * cap / hw + 1) / 2); } } }
          uv.needsUpdate = true; }
        P.needsUpdate = true; g.computeBoundingSphere(); }
      scene.add(st.mesh); streams.push(st);
      // 물 밑 바닥(물이 비치는 가장자리로 보임)
      scene.add(strip(pts, (q) => [q.hw + 0.05, q.z - 0.3], (q) => [-q.hw - 0.05, q.z - 0.3], new THREE.MeshLambertMaterial({ color: '#8fa9a4' }))); }
  }
  // 동굴: 짧은 길 동굴 구간 위 높은 둥근 지붕(너비의 1.1배 + 0.5m)
  const caveTop = (q) => (q.hw + 0.3) * 1.1 + 0.5;
  // 계단 급류: 짧은 길 급류에 흰 턱
  // 4판: 낮은 계단 낙차(규칙 C.steps)마다 턱 끝에 흰 물거품 줄
  const foamM = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8fa6ac', emissiveIntensity: 0.5 }), puffG = new THREE.SphereGeometry(1, 14, 10);
  /** 몽글몽글한 물거품 줄(길 가로) */
  const foamRow = (q, h, r, w = q.hw * 2, seed = 0) => { const n = Math.round(w / (r * 1.15)), im = new THREE.InstancedMesh(puffG, foamM, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const lat = -w / 2 + (w * (i + 0.5)) / n, k = r * (0.75 + 0.5 * Math.abs(Math.sin(i * 2.3 + seed))), fw = 0.10 * Math.sin(i * 1.7 + seed); im.setMatrixAt(i, m4.makeScale(k, k * 0.55, k).setPosition(q.x - q.ty * lat + q.tx * fw, h, -(q.y + q.tx * lat + q.ty * fw))); } im.receiveShadow = true; scene.add(im); };
  C.steps.forEach((list, pid) => { for (const s0 of list) { const q = C.at(pid, s0 - 0.12), q2 = C.at(pid, s0 + 0.35); foamRow(q, q.z + C.surf(pid, s0 - 0.12, 0) + 0.01, 0.075, q.hw * 1.9, s0); foamRow(q2, q2.z + C.surf(pid, s0 + 0.35, 0) + 0.01, 0.105, q2.hw * 1.8, s0 + 2); } });
  // 긴 길 계단 웅덩이의 턱(낮은 바위 줄)
  for (const f of [0.54, 0.97]) { const n = C.paths[2].len, q = C.at(2, C.JF + (n - C.JF - C.JM) * f); foamRow(q, q.z + 0.05, 0.13, q.hw * 1.9, f); }
  // 폭포 아래 물보라 덩어리
  { const [, s1] = C.secRange(3, 'fall'); for (const [d, r] of [[0.5, 0.30], [0.95, 0.22], [1.5, 0.14]]) { const q = C.at(3, s1 + d); foamRow(q, q.z + 0.05, r, q.hw * 1.8, d * 5); } }
  // 출발 선착장
  { const q = C.at(0, 0.5), d = LK.prop('Dock'); d.position.copy(W(q.x, q.y - 0.2, q.z + 0.02)); scene.add(d); }
  // 결승선
  { const q = C.at(3, C.FIN), hw = q.hw + 0.3, rot = Math.atan2(-q.tx, q.ty);
    const ft = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 16; c.height = 2; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#5a4c74' : '#fff6e8'; g.fillRect(i, j, 1, 1); } return c; })());
    ft.magFilter = THREE.NearestFilter; ft.colorSpace = THREE.SRGBColorSpace;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, 0.3), new THREE.MeshLambertMaterial({ map: ft })); line.rotation.set(-Math.PI / 2, 0, rot); line.position.copy(W(q.x, q.y, q.z + 0.09)); scene.add(line);
    const fg = new THREE.PlaneGeometry(hw * 2, 0.42, 40, 2); { const P = fg.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / hw; P.setY(i, P.getY(i) - 0.22 * (1 - u * u)); } fg.computeVertexNormals(); }   // 가운데가 늘어진 천
    const ban = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: ft, side: THREE.DoubleSide })); ban.rotation.y = rot; ban.position.copy(W(q.x, q.y, q.z + 1.68)); ban.castShadow = true; scene.add(ban);
    for (const s of [-1, 1]) { const p = LK.prop('GoalPost'); p.position.copy(W(q.x - q.ty * s * hw, q.y + q.tx * s * hw, q.z)); scene.add(p); }
  }

  // ---------- 장애물·표적 ----------
  const tObj = new Map();   // 표적 id → {g(흔들 묶음), body(어둡게 할 재질), drop(표식), base(색)}
  const addTarget = (t, g, mats, dropH) => { const drop = makeDrop(LK); drop.position.y = dropH; g.add(drop); tObj.set(t.id, { g, mats, drop, base: mats.map((m) => m.color.clone()), jit: 0 }); };
  const zAt = (x, y) => C.locate(x, y).q.z;
  /** 길 높이를 표본 사이에서 고르게 이음 */
  const zI = (path, s) => { const P = C.paths[path].pts, DSs = P[1].s - P[0].s, f = Math.max(0, Math.min(P.length - 1.001, s / DSs)), i = Math.floor(f); return P[i].z + (P[i + 1].z - P[i].z) * (f - i); };
  /** 물 위 높이(길 높이 + 울퉁불퉁 + 둑 비탈) */
  const hAt = (path, s, lat) => { const q = C.at(path, s), out = Math.abs(lat) - (q.hw - BOAT.BANK_IN); return zI(path, s) + C.surf(path, s, lat) + (out > 0 ? out * BOAT.BANK_K : 0); };
  // 4판: 낮고 넓은 턱(납작한 바위). 높이 = 규칙 LEDGE_H, 빠르면 타고 넘음
  for (const r of S.rocks) { const L = C.locate(r.x, r.y, r.path), w = new THREE.Group(), n = Math.max(2, Math.round((r.hl * 2 + 0.3) / 0.34)); for (let i = 0; i < n; i++) { const e = LK.plant('Edge' + 'ABC'[i % 3]), sc = 1.25; e.scale.set((r.hl * 2 + 0.3) / n / 0.30, sc, sc); e.position.set(0, BOAT.LEDGE_H - 0.19 * sc + 0.02 * Math.sin(i * 2.1), -(r.hl + 0.15) + ((r.hl * 2 + 0.3) * (i + 0.5)) / n); e.rotation.y = Math.PI / 2 + 0.1 * Math.sin(i * 3); w.add(e); }
    w.position.copy(W(r.x, r.y, L.q.z + C.surf(L.path, L.q.s, L.lat))); w.rotation.y = Math.atan2(-(r.by - r.ay), r.bx - r.ax) + Math.PI / 2; scene.add(w); }
  const string = (h) => { const m = LK.mesh(new THREE.CylinderGeometry(0.008, 0.008, h, 6), '#fff3e0'); m.position.y = h / 2; return m; };
  S.balloons.forEach((t, i) => {
    const g = new THREE.Group(), m = LK.own(), b = LK.prop('Balloon' + (i % 3), m), f = LK.prop('LilyA'); g.position.copy(W(t.x, t.y, zAt(t.x, t.y))); b.position.y = t.h - 0.27; f.position.y = 0.05; g.add(b, f, string(t.h - 0.27)); scene.add(g); addTarget(t, g, [m], t.h + 0.42);
  });
  // 물레방아
  const wheel = new THREE.Group(), WH = S.wheel;
  { const wz = zAt(WH.x, WH.y), rot = Math.atan2(-WH.tx, WH.ty);
    const frame = new THREE.Group(); frame.position.copy(W(WH.x, WH.y, wz)); frame.rotation.y = rot; scene.add(frame);
    for (const s of [-1, 1]) { const p = LK.prop('WheelPost'); p.position.set(s * 1.5, WH.hub - 1.5, 0.42); frame.add(p); }
    const bar = LK.mesh(new THREE.CapsuleGeometry(0.095, 3.0, 6, 14).rotateZ(Math.PI / 2), LK.WOOD); bar.position.set(0, WH.hub, 0.42); frame.add(bar);
    const axle = LK.mesh(new THREE.CapsuleGeometry(0.09, 0.4, 6, 14).rotateX(Math.PI / 2), '#a9aec4'); axle.position.set(0, WH.hub, 0.15); frame.add(axle);
    wheel.position.set(0, WH.hub, 0); frame.add(wheel); const wp = LK.prop('Wheel'); wp.scale.set(WH.R / 1.7, WH.R / 1.7, 0.8); wheel.add(wp);
    { const q = C.locate(WH.x, WH.y).q, sd = 1, lat = sd * (q.hw + 1.75), ml = LK.prop('Mill'); ml.position.copy(W(q.x - q.ty * lat, q.y + q.tx * lat, q.z + 0.5)); ml.rotation.y = rot - sd * Math.PI / 2; scene.add(ml); }
  }
  // 통나무
  for (const lg of S.logs) { const g = new THREE.Group(), m = LK.own(), c = LK.prop('Log', m); c.position.y = 0.06; g.add(c); scene.add(g); addTarget(lg, g, [m], 0.5); }
  // 쓰러지는 나무: 밑동을 축으로 둑 쪽 → 개울 쪽으로 넘어감. 줄기는 세 토막(따로 부술 수 있음) + 끝의 가지 뭉치
  const trees = S.trees.map((tr) => {
    const z = tr.q.z + 0.45, pivot = new THREE.Group(); pivot.position.copy(W(tr.base.x, tr.base.y, z));
    // 넘어가는 방향(개울 가로질러)을 바라보게
    const across = Math.atan2(-tr.side * tr.q.ty, -tr.side * tr.q.tx);
    pivot.rotation.y = across; scene.add(pivot);
    const tilt = new THREE.Group(); pivot.add(tilt);
    const stump = LK.prop('Stump'); pivot.add(stump);
    const stem = tr.len - 0.9, NP = tr.parts.length;
    const segs = tr.parts.map((pt, i) => {
      const d0 = 0.15 + ((stem - 0.15) * i) / NP, d1 = 0.15 + ((stem - 0.15) * (i + 1)) / NP, m = LK.own();
      const mesh = LK.prop('Trunk' + (i % 3), m); mesh.scale.y = (d1 - d0) / 0.95; mesh.position.y = (d0 + d1) / 2; tilt.add(mesh);
      const g = new THREE.Group(); g.position.copy(W(pt.x, pt.y, tr.q.z)); scene.add(g); addTarget(pt, g, [m], 0.6);
      return { pt, mesh, y: (d0 + d1) / 2 };
    });
    const crown = new THREE.Group(); crown.position.y = tr.len - 0.45; tilt.add(crown);
    const cm = LK.own(), cb = LK.prop('Crown', cm); crown.add(cb);
    const g = new THREE.Group(); scene.add(g); addTarget(tr.crown, g, [cm], 0.0);
    tObj.get(tr.crown.id).drop.position.y = 0;
    return { tr, pivot, tilt, segs, crown, g };
  });
  // 카메라 바로 앞을 가리는 큰 물건(물레방아·나무): 그 화면에서만 숨김
  const near = [];
  { const f = wheel.parent; near.push({ obj: f, x: f.position.x, z: f.position.z, r: 1.6, show: () => true }); }
  for (const T of trees) near.push({ obj: T.pivot, x: T.pivot.position.x, z: T.pivot.position.z, r: 1.2, show: () => true });
  // 비버 댐
  const damGate = new THREE.Group(), beaver = new THREE.Group();
  { const D = S.dam, q = D.q, z = q.z, rot = Math.atan2(-q.tx, q.ty), hw = q.hw + 0.3, f = new THREE.Group(); f.position.copy(W(q.x, q.y, z)); f.rotation.y = rot; scene.add(f);
    const g0 = D.gate - D.gw / 2, g1 = D.gate + D.gw / 2;
    for (const [a, b] of [[-hw, g0], [g1, hw]]) { const n = Math.max(1, Math.round(b - a)); for (let i = 0; i < n; i++) { const m = LK.prop('DamA'); m.scale.x = (b - a) / n; m.position.set(-(a + ((b - a) * (i + 0.5)) / n), -0.02, 0); f.add(m); } }
    const gm = LK.prop('DamGate'); gm.scale.x = D.gw / 0.74; damGate.add(gm); damGate.position.set(-D.gate, 0.15, 0); f.add(damGate);
    beaver.add(LK.prop('Beaver')); beaver.position.set(-(g1 + 0.35), 0.35, 0); f.add(beaver);
  }
  // 벌집
  { const t = S.hive, g = new THREE.Group(), z = zAt(t.x, t.y), m = LK.own(), b = LK.prop('Hive', m); g.position.copy(W(t.x, t.y, z)); b.position.y = t.h - 0.3; g.add(b); scene.add(g); addTarget(t, g, [m], t.h + 0.62);
    const L = C.locate(t.x, t.y), H = caveTop(L.q) - t.h - 0.2, r = LK.mesh(new THREE.CylinderGeometry(0.022, 0.022, H, 8), '#e9c79c'); r.position.copy(W(t.x, t.y, z + t.h + 0.4 + H / 2)); scene.add(r); }   // 동굴 천장에서 내려온 줄에 매달림
  const beeFx = [];
  // 종유석: 천장에 매달림 → 빨갛게 깜빡 → 떨어짐 → 물에 박힘
  const stals = [];
  for (const row of S.rows) for (const st of row.stals) {
    const q = row.q, R = q.hw + 0.3, ceil = Math.sqrt(Math.max(0.05, 1 - (st.lat / R) ** 2)) * (caveTop(q) + 0.3) - 0.3;
    const g = new THREE.Group(); g.position.copy(W(st.x, st.y, q.z)); scene.add(g);
    const m = LK.own(), c = new THREE.Group(), sp = LK.prop('Stal', m); sp.position.y = -0.27; sp.scale.y = 1.15; c.add(sp); g.add(c);
    addTarget(st, g, [m], 0.85);
    stals.push({ st, row, g, c, m, ceil });
  }
  // 곰(보기만)
  { const bp = S.bear, g = LK.prop('Bear'), L = C.locate(bp.x, bp.y); g.position.copy(W(bp.x, bp.y, L.q.z + 0.5)); g.rotation.y = Math.atan2(L.q.x - bp.x, -(L.q.y - bp.y)); scene.add(g); const r = LK.plant('RockB'); r.scale.set(1.1, 0.7, 1.1); r.position.copy(W(bp.x, bp.y, L.q.z - 0.04)); scene.add(r); }
  const fishes = S.fish.map((_, i) => { const g = new THREE.Group(), m = LK.fish(i); m.position.y = -0.05; m.scale.setScalar(1.25); g.add(m); scene.add(g); return g; });
  const ducks = S.ducks.map((d, i) => { const g = new THREE.Group(), m = LK.prop(i % 4 ? 'Duckling' : 'Duck'); m.scale.setScalar(d.r / (i % 4 ? 0.10 : 0.16)); m.rotation.y = Math.PI; m.position.y = -0.04; g.add(m); scene.add(g); return g; });
  // 소용돌이: 어두운 원 + 돌아가는 나선
  const spiral = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr = 2 + a * 3.2, t = a + (k * Math.PI * 2) / 3; g.lineTo(32 + Math.cos(t) * rr, 32 + Math.sin(t) * rr); } g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const whirls = S.whirls.map((wh) => { const g = new THREE.Group(), z = zAt(wh.x, wh.y); g.position.copy(W(wh.x, wh.y, z + 0.08));
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color: '#2f7f8a', transparent: true, opacity: 0.6, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.renderOrder = 3; g.add(d);
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ map: spiral, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.005; s.renderOrder = 4; g.add(s);
    scene.add(g); return { g, s }; });
  // 간헐천(넓게: 반지름 = 규칙의 GEY_R)
  const GR = BOAT.GEY_R;
  const geysers = S.geysers.map((gy) => { const g = new THREE.Group(), z = zAt(gy.x, gy.y); g.position.copy(W(gy.x, gy.y, z));
    const ring = LK.prop('Geyser', LK.own()); ring.scale.setScalar(GR / 0.95); ring.position.y = 0.02; g.add(ring);
    const bubbles = []; for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 9), foamM); g.add(b); bubbles.push(b); }
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(GR * 0.5, GR * 0.85, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); col1.position.y = 0.5; col1.renderOrder = 3; g.add(col1);
    scene.add(g); return { g, ring, bubbles, col: col1 }; });

  // ---------- 배와 고양이 ----------
  const boats = [0, 1].map((t) => {
    const g = new THREE.Group(), T = t ? 'Red' : 'Blue', hull = LK.prop('Boat' + T), fl = new THREE.Group(), fp = LK.prop('Flag' + T); scene.add(g); hull.rotation.y = Math.PI; hull.position.y = -0.03; g.add(hull); fl.position.set(0, 0.17, 0.36); fl.add(fp); g.add(fl);
    g.userData.flag = fl; g.userData.oars = {};
    for (const s of ['L', 'R']) { const sx = s === 'L' ? -1 : 1, pivot = new THREE.Group(), oar = LK.prop('Oar'); pivot.position.set(sx * 0.16, 0.16, -0.02); oar.scale.setScalar(0.9); oar.rotation.set(0, sx > 0 ? 0 : Math.PI, -0.42); oar.rotation.order = 'YXZ'; oar.position.x = -sx * 0.06; pivot.add(oar); g.add(pivot); g.userData.oars[s] = pivot; }
    const cannon = new THREE.Group(), cp = LK.prop('Cannon' + T); cannon.position.set(0, 0.17, -0.3); cp.rotation.y = Math.PI; cannon.add(cp); g.add(cannon);
    g.userData.cannon = cannon;
    return g;
  });
  const cats = {};
  for (const k of kinds) {
    const p = P[k], c = makeFeltDoll(fabrics, rig, LOOK ? LOOK[k].kind : k);
    c.object.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); boats[p.team].add(c.object);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; boats[p.team].add(mark); }
    cats[k] = { ...c, mark };
  }
  let CS = 1;
  { const c = cats[kinds[0]], par = c.object.parent; scene.add(c.object); c.object.position.set(0, 0, 0); c.object.rotation.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; CS = 0.32 / h; par.add(c.object); }
  // 워터볼: 규칙의 S.balls 를 그대로 그림(맑은 물방울 공 + 흰 테)
  const ballM = new THREE.MeshLambertMaterial({ color: '#bfe8f6', emissive: '#3a7a90', transparent: true, opacity: 0.92 });
  const ballPool = [];
  const ballMesh = (i) => { while (ballPool.length <= i) { const m = new THREE.Mesh(new THREE.SphereGeometry(BOAT.BALL_R, 12, 9), ballM); const r = new THREE.Mesh(new THREE.SphereGeometry(BOAT.BALL_R * 1.18, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide })); m.add(r); scene.add(m); ballPool.push(m); } return ballPool[i]; };

  // ---------- 카메라(팀마다 배 뒤, 낮게) ----------
  const cams = [0, 1].map(() => new THREE.PerspectiveCamera(68, 1, 0.08, 78));
  const camS = [0, 1].map(() => ({ pos: null, look: null, up: 0, back: 2.0 }));
  const lastBr = [1, 1];
  /** 길 따라 뒤로 d 만큼(갈림길에서는 그 배가 온 길) */
  const backPos = (b, d) => {
    let path = b.path, s = b.s - d;
    if (path === 3 && s < 0) { path = lastBr[b.team]; s += C.paths[path].len; }
    if ((path === 1 || path === 2) && s < 0) { path = 0; s += C.LA; }
    return { path, s: Math.max(0, s) };
  };
  // 폭포 연출 층: zoom(1 = 그대로) · off(m, 시선을 아래로) 를 짧은 보간 목록으로 움직임(Godot Tween 대신)
  const EASE = { cubicOut: (t) => 1 - (1 - t) ** 3, quintOut: (t) => 1 - (1 - t) ** 5, sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2, backOut: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; } };
  const fxS = [0, 1].map(() => ({ zoom: 1, off: 0, cw: 1, tw: [], lip: false, recover: false }));
  /** 하던 보간은 버리고(_reset_tween) 새로: [속성, 목표, 걸리는 초, 이징, 기다릴 초] */
  const fxPlay = (ti, list) => { const f = fxS[ti]; f.tw = list.map(([prop, to, dur, ease, wait = 0]) => ({ prop, to, dur, ease, t0: S.t + wait, from: null })); };
  const fxUpdate = (ti) => { const f = fxS[ti]; f.tw = f.tw.filter((w) => { if (S.t < w.t0) return true; if (w.from == null) w.from = f[w.prop]; const k = Math.min(1, (S.t - w.t0) / w.dur); f[w.prop] = w.from + (w.to - w.from) * EASE[w.ease](k); return k < 1; }); };
  function placeCam(ti, dt, snap = false) {
    const b = S.boats[ti], cs = camS[ti], cam = cams[ti];
    if (b.path === 1 || b.path === 2) lastBr[ti] = b.path;
    // 4판 카메라(2026-12-21 사용자: 빨라질수록 오히려 가깝게, 내리막일 땐 조금 덜 + 코너 시점 보정 정리 문서)
    // ① 기본: 빠를수록 배 뒤 거리를 줄임(내리막에서는 덜 줄임)
    const sp = Math.hypot(b.vx, b.vy), slope = Math.max(0, (zI(b.path, Math.max(0, b.s - 3)) - zI(b.path, b.s + 3)) / 6), down = clamp01(slope / 0.14);
    const baseBack = 2.05 - 0.6 * clamp01((sp - 4) / 6) * (1 - 0.5 * down);
    // ② 코너 층: 진행 거리 기준으로 앞의 굽이(8·12·16·20m 앞 물길 방향 차이)를 읽음 → 진입부터 살짝 넓게 + 나가는 쪽으로 시선을 당김
    //    S자 연속 코너는 넓힌 정도를 이어 붙잡고(빨리 오르고 천천히 내림), 좌우가 바뀔 때는 더 천천히 넘어감. 당기는 양은 물길 폭의 22%까지
    const h0 = (() => { const q = C.at(b.path, b.s); return Math.atan2(-q.tx, q.ty); })();
    let turn = 0, amt = 0;
    for (const d of [8, 12, 16, 20]) { const w = C.walk(b.path, b.s, d + sp * 0.3, lastBr[ti]), q = C.at(w.path, w.s), dH = wrapA(Math.atan2(-q.tx, q.ty) - h0); amt = Math.max(amt, Math.abs(dH)); if (d === 12) turn = dH; }
    const hwNow = C.at(b.path, b.s).hw, offT = Math.max(-0.44 * hwNow, Math.min(0.44 * hwNow, turn * 1.1 * hwNow));
    const envT = clamp01(amt / 0.9); cs.env = (cs.env ?? 0) + (envT - (cs.env ?? 0)) * (1 - Math.exp(-(envT > (cs.env ?? 0) ? 4 : 1.2) * dt));
    const flip = offT * (cs.off ?? 0) < 0; cs.off = (cs.off ?? 0) + (offT - (cs.off ?? 0)) * (1 - Math.exp(-(flip ? 2.5 : 5) * dt));
    if (snap) { cs.env = envT; cs.off = offT; }
    const tgtBack = baseBack * (1 + 0.18 * cs.env), back = cs.back = snap ? tgtBack : cs.back + (tgtBack - cs.back) * (1 - Math.exp(-2.5 * dt));
    const inCave = C.at(b.path, b.s).sec === 'cave';
    const hi = C.at(b.path, b.s).high, camH = (inCave ? 0.85 : hi ? 1.2 : 1.0) * (1 + 0.12 * cs.env);
    let pos, look;
    // ④ 폭포 연출 층(사용자가 준 WaterfallCamera 를 3D 로 옮김): 절벽 끝 → 낙하 → 착수. 폭포 근처에서는 코너 층의 영향을 0.15배로 줄임
    const fx = fxS[ti]; fxUpdate(ti);
    { const [f0] = C.secRange(3, 'fall'), toEdge = f0 - (b.sc ?? b.s);
      if (b.path === 3 && !b.fly && !b.fell && toEdge > 0 && toEdge < 6 && !fx.lip) { fx.lip = true; fxPlay(ti, [['zoom', 0.92, 0.25, 'cubicOut'], ['off', 1.0, 0.25, 'cubicOut']]); }
      if (b.fly && !fx.recover) { const water = C.locate(b.x, b.y, 3).q.z; if (b.z - water < 1.8) { fx.recover = true; fxPlay(ti, [['zoom', 1.0, 0.4, 'sineInOut'], ['off', 0.35, 0.4, 'sineInOut']]); } }
      const near = fx.lip && !b.fell ? 1 : b.fly || S.t - (b.splashT ?? -9) < 0.8 ? 1 : 0;
      fx.cw += ((near ? 0.15 : 1) - fx.cw) * (1 - Math.exp(-(near ? 8 : 2) * dt)); if (snap) fx.cw = near ? 0.15 : 1; }
    const offC = cs.off * fx.cw;
    const falling = b.fly || S.t - (b.splashT ?? -9) < 0.5;
    if (falling) {
      // ③ 폭포: 카메라가 배를 따라 같이 내려감(배 뒤 조금 위), 땅속으로는 안 들어감
      const vl = Math.hypot(b.vx, b.vy), [hx, hy] = dirOf(b.h), fdx = vl > 0.5 ? b.vx / vl : hx, fy = vl > 0.5 ? b.vy / vl : hy;   // 날아가는 방향 뒤에서
      const bz = b.fly ? b.z : zI(b.path, b.s) + b.hz;
      // 뒤가 폭포 위(절벽)면 카메라를 배 가까이 당겨 절벽 앞에 둠
      let back2 = 2.0 / fx.zoom, cx = b.x - fdx * back2, cy = b.y - fy * back2, Lc = C.locate(cx, cy);
      while (back2 > 1.1 && Lc.q.z > bz + 0.4 && Lc.inside > -0.2) { back2 -= 0.25; cx = b.x - fdx * back2; cy = b.y - fy * back2; Lc = C.locate(cx, cy); }
      const ground = Lc.q.z;
      pos = W(cx, cy, Math.max(bz + 0.9 + fx.off * 0.3, ground + (Lc.inside > -0.2 ? 0.35 : 1.4))); look = W(b.x + fdx * 3, b.y + fy * 3, bz - 0.35 - fx.off);
    } else {
      const bp = backPos(b, back / fx.zoom), bq = C.pos(bp.path, bp.s, b.lat * 0.9 + offC * 0.35);
      const ahead = C.walk(b.path, b.s, 4 + sp * 0.45, lastBr[ti]), aq = C.pos(ahead.path, ahead.s, b.lat * 0.6 + offC);
      const bz = zI(b.path, b.s) + Math.min(0.3, b.hz);
      pos = W(bq.x, bq.y, Math.max(zI(bp.path, bp.s), bz) + camH + fx.off * 0.3);
      look = W(aq.x * 0.85 + b.x * 0.15, aq.y * 0.85 + b.y * 0.15, Math.max(bz - 1.1, Math.min(zI(ahead.path, ahead.s), bz)) + 0.3 - fx.off);   // 폭포 끝 너머를 볼 때 너무 숙이지 않게   // 배가 화면 아래쪽에 오게 조금 앞을 봄
    }
    if (!cs.pos || snap) { cs.pos = pos.clone(); cs.look = look.clone(); }
    const k = Math.min(1, dt * (falling ? 10 : 7));
    cs.pos.lerp(pos, k); cs.look.lerp(look, Math.min(1, dt * (falling ? 10 : 8)));
    cam.fov = (2 * Math.atan(Math.tan((56 * Math.PI) / 360) / fx.zoom) * 180) / Math.PI;   // 폭포 연출의 줌(1보다 크면 당겨 봄)
    const shake = Math.max(0, 1 - (S.t - (shakeT[ti] ?? -9)) / 0.35) * (shakeK[ti] ?? 1) + (S.t - b.beeT < 2.5 ? 0.6 : 0) + (S.t - b.stunT < BOAT.STUN ? 0.5 : 0), n = performance.now();
    cam.position.copy(cs.pos).add(V(Math.sin(n / 23) * shake * 0.05, Math.sin(n / 17) * shake * 0.05, 0));
    cam.lookAt(cs.look);
  }

  // ---------- 배 무게감(보이는 것만: 규칙의 배는 그대로 2D, 물은 건드리지 않음) ----------
  // 높이·앞뒤 기울기·좌우 기울기를 스프링에 달아, 물길 기울기·방향 전환·노 젓기·부딪힘·낙하를 한 박자 늦게 따라가고 넘치게 내려앉음
  const bobS = [0, 1].map(() => ({ y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, init: false, dunk: -9, slam: -9 }));
  const FL = { KH: 110, CH: 17, KP: 48, CP: 9.5, KR: 38, CR: 8.5, LEN: 0.42, KICK: 0.5 };   // 2026-12-23 사용자: 무게감. 느리게 따라가고 한 번만 살짝 넘침(전에는 두세 번 출렁임)
  const bobKick = (ti, { y = 0, p = 0, r = 0, dunk = false } = {}) => { const o = bobS[ti]; o.vy += y * FL.KICK; o.vp += p * FL.KICK; o.vr += r * FL.KICK; if (dunk) o.dunk = S.t; };
  function floatBoat(b, dt) {
    const o = bobS[b.team]; let ty = 0, tp = 0, tr = 0;
    if (b.fly) { tp = Math.max(-0.95, Math.min(0.25, Math.atan2(b.vz, Math.hypot(b.vx, b.vy) + 0.01))); }
    else {
      // 뱃머리·꽁무니 자리의 물 높이 차 = 물길 기울기(내리막에서 앞으로 숙임), 돌 때는 도는 쪽으로 기욺
      // 4판: 뱃머리·꽁무니·양옆 자리의 물 위 높이(울퉁불퉁·둑 비탈 포함)로 기울기. 떠 있으면 날아가는 방향으로 숙임
      const q = C.at(b.path, b.s), along = Math.cos(b.h - Math.atan2(-q.tx, q.ty)), sp = Math.hypot(b.vx, b.vy);
      if (b.up) tp = Math.max(-0.7, Math.min(0.5, Math.atan2(b.hv, sp + 0.5) + Math.atan2(zI(b.path, b.s + 1) - zI(b.path, b.s - 1), 2)));
      else tp = Math.atan2((hAt(b.path, b.s + FL.LEN, b.lat) - hAt(b.path, b.s - FL.LEN, b.lat)) * along, FL.LEN * 2);
      tr = Math.max(-0.45, Math.min(0.45, b.w * 0.07 + Math.atan2(hAt(b.path, b.s, b.lat - 0.2) - hAt(b.path, b.s, b.lat + 0.2), 0.4) * along * 0.5));
    }
    if (!o.init) { o.init = true; o.y = ty; o.p = tp; o.r = tr; }
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      o.vy += (FL.KH * (ty - o.y) - FL.CH * o.vy) * h; o.y += o.vy * h;
      o.vp += (FL.KP * (tp - o.p) - FL.CP * o.vp) * h; o.p += o.vp * h;
      o.vr += (FL.KR * (tr - o.r) - FL.CR * o.vr) * h; o.r += o.vr * h;
    }
    if (!b.fly) {
      // 물 밑으로는 조금만(첨벙 직후에는 더 깊이), 물 위로는 14cm 까지 뜸. 세게 내려앉으면 철썩
      const lo = ty - (S.t - o.dunk < 0.5 ? 0.2 : 0.07), hi = ty + 0.03;
      if (o.y < lo) { if (o.vy < -0.7 && S.t - o.slam > 0.35 && b.air < S.t) { o.slam = S.t; ring(b.x - Math.sin(b.h) * 0.3, b.y + Math.cos(b.h) * 0.3, b.z, 0.12, 0.6, '#ffffff', 0.45); o.vp -= 0.8; } o.y = lo; o.vy = Math.max(0, o.vy); }
      if (o.y > hi) { o.y = hi; o.vy = Math.min(0, o.vy); }
    } else o.y *= 0.8;
    o.p = Math.max(-1.0, Math.min(0.6, o.p)); o.r = Math.max(-0.6, Math.min(0.6, o.r));
    return o;
  }

  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, z, color, n = 8, size = 0.04, spread = 0.6, up = 1.4) {
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(puffG, mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.7 + Math.random() * 0.6);
      fx.push({ mesh: m, t0: clock(), dur: 0.8, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, z + vy * tt - 3 * tt * tt)); m.scale.setScalar(size * 1.1 * (1 - q * 0.8)); } });
    }
  }
  function ring(x, y, z, r0, r1, color = '#ffffff', dur = 0.6) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, z + 0.09)); m.renderOrder = 3; scene.add(m);
    fx.push({ mesh: m, t0: clock(), dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 0.85 * (1 - q); } });
  }
  const clock = () => S.t - Math.max(0, S.pre);
  const toasts = [];
  const toast = (team, text, color = '#fff') => { toasts.push({ team, text, color, at: clock() }); if (toasts.length > 30) toasts.shift(); };
  const shakeT = [-9, -9], shakeK = [1, 1], strokeAt = {};
  const kick = (t, k = 1) => { shakeT[t] = S.t; shakeK[t] = k; };

  // ---------- 조작 ----------
  const input = { L: 0, R: 0, fire: false, center: false, aimD: [0, 0], gyro: null };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) keys.add(k); else keys.delete(k);
    if (down && !e.repeat) {
      if (k === 'a' || k === 'arrowleft') { if (me?.role === 'drive') input.L = 0.9; }
      if (k === 'd' || k === 'arrowright') { if (me?.role === 'drive') input.R = 0.9; }
      if (k === 'w' || k === 'arrowup' || k === 's' || k === 'arrowdown') { if (me?.role === 'drive') { input.L = 0.9; input.R = 0.9; } }
      if (k === 'c') input.center = true;
    }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  let gTank = null, swL = null, swR = null;
  if (team) { /* 조작은 휴대폰(team.read)에서 */ } else if (!human) pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 짝지어 노를 젓고 물대포를 쏴요</p>`;
  else if (me.role === 'drive') {
    const tc = BOAT_TEAM[me.team];
    pad.innerHTML = `<div class="bpad drive">
      <div class="mrole" style="border-color:${tc.color}"><b>🚣</b><span>너는 <b>운전</b> · ${tc.name}<br><small>${NAMES[mate.kind]}(컴퓨터)가 물대포 · 두 엄지로 같이 쓸면 영차!</small></span></div>
      <div class="swipe" data-s="L"><b>⬅</b>왼쪽 노<small>아래로 쓸기<br>→ 오른쪽으로 돎</small></div>
      <div class="swipe" data-s="R"><b>➡</b>오른쪽 노<small>아래로 쓸기<br>→ 왼쪽으로 돎</small></div>
      <p class="chint">키보드: A·D = 왼쪽·오른쪽 노, W = 둘 다</p></div>`;
    for (const el of pad.querySelectorAll('.swipe')) {
      const side = el.dataset.s, st = {};
      el.addEventListener('pointerdown', (e) => { st[e.pointerId] = { y: e.clientY, t: performance.now(), done: false }; try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
      el.addEventListener('pointermove', (e) => { const o = st[e.pointerId]; if (!o || o.done) return; const dy = e.clientY - o.y; if (dy > 26) { o.done = true; const sp = dy / Math.max(30, performance.now() - o.t); input[side] = Math.min(1, 0.6 + sp * 0.35); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 160); } });
      const end = (e) => { delete st[e.pointerId]; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
    swL = pad.querySelector('[data-s=L]'); swR = pad.querySelector('[data-s=R]');
  } else {
    const tc = BOAT_TEAM[me.team];
    pad.innerHTML = `<div class="bpad gun">
      <div class="mrole" style="border-color:${tc.color}"><b>💦</b><span>너는 <b>사수</b> · ${tc.name}<br><small>${NAMES[mate.kind]}(컴퓨터)가 운전 · 노란 물방울 = 쏠 수 있음</small></span></div>
      <div class="aimpad"><span>끌어서 조준<br><small>위 = 멀리 · 옆 = 좌우</small></span></div>
      <div class="gside"><div class="gtank"><i></i><span>수압</span></div>
        <button class="fire" style="background:${COLOR[human]}">💦 워터볼<small>누르는 동안 연달아</small></button>
        <button class="sub gc">⊙ 가운데</button><button class="sub gy">📱 기울기 조준</button></div>
      <p class="chint">키보드: 방향키 = 조준, 스페이스 = 발사, C = 가운데</p></div>`;
    const ap = pad.querySelector('.aimpad'); let aid = null, lx = 0, ly = 0;
    ap.addEventListener('pointerdown', (e) => { aid = e.pointerId; lx = e.clientX; ly = e.clientY; try { ap.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
    ap.addEventListener('pointermove', (e) => { if (e.pointerId !== aid) return; input.aimD[0] -= (e.clientX - lx) * 0.006; input.aimD[1] -= (e.clientY - ly) * 0.08; lx = e.clientX; ly = e.clientY; });
    const aend = (e) => { if (e.pointerId === aid) aid = null; }; ap.addEventListener('pointerup', aend); ap.addEventListener('pointercancel', aend);
    const fb = pad.querySelector('.fire');
    fb.addEventListener('pointerdown', (e) => { input.fire = true; try { fb.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
    const fend = () => (input.fire = false); fb.addEventListener('pointerup', fend); fb.addEventListener('pointercancel', fend);
    pad.querySelector('.gc').addEventListener('click', () => { input.center = true; if (input.gyro) input.gyro.base = null; });
    const gy = pad.querySelector('.gy');
    gy.addEventListener('click', async () => {
      if (input.gyro) { input.gyro = null; gy.textContent = '📱 기울기 조준'; gy.classList.remove('on'); return; }
      try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0; } } catch { gy.textContent = '기울기를 못 켰어요'; return; }
      input.gyro = { base: null }; gy.textContent = '📱 기울기 켜짐 (끄기)'; gy.classList.add('on');
    });
    gTank = pad.querySelector('.gtank i');
  }
  // 휴대폰 돌리기 조준: 마우스처럼 돌린 만큼 움직임(왼쪽으로 돌리면 왼쪽, 위로 들면 멀리)
  const onOrient = (ev) => {
    const G = input.gyro; if (!G || ev.alpha == null) return;
    if (!G.base) { G.base = { a: ev.alpha, b: ev.beta }; return; }
    let da = ev.alpha - G.base.a; da = ((da + 540) % 360) - 180;
    input.aimD[0] += (da * Math.PI / 180) * 1.1; input.aimD[1] += (ev.beta - G.base.b) * 0.28;
    G.base = { a: ev.alpha, b: ev.beta };
  };
  addEventListener('deviceorientation', onOrient);
  function humanInput() {
    if (me.role === 'drive') { const o = { strokeL: input.L, strokeR: input.R }; input.L = input.R = 0; return o; }
    const kx = (keys.has('arrowleft') || keys.has('j') ? 1 : 0) - (keys.has('arrowright') || keys.has('l') ? 1 : 0);
    const ky = (keys.has('arrowup') || keys.has('i') ? 1 : 0) - (keys.has('arrowdown') || keys.has('k') ? 1 : 0);
    const o = { aimD: [input.aimD[0] + kx * 1.4 / 60, input.aimD[1] + ky * 14 / 60], fire: input.fire || keys.has(' '), center: input.center };
    input.aimD = [0, 0]; input.center = false; return o;
  }

  // ---------- 작은 코스 지도 ----------
  const mapSvg = (() => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of C.paths) for (const q of p.pts) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    const sc = 110 / Math.max(x1 - x0, y1 - y0), w = (x1 - x0) * sc + 10, h = (y1 - y0) * sc + 10;
    const P2 = (x, y) => [((x - x0) * sc + 5).toFixed(1), ((y1 - y) * sc + 5).toFixed(1)];
    const lines = C.paths.map((p) => `<polyline points="${p.pts.filter((_, i) => i % 6 === 0).map((q) => P2(q.x, q.y).join(',')).join(' ')}" fill="none" stroke="#e9f2f4" stroke-width="4" stroke-linejoin="round"/>`).join('');
    return { w, h, P2, lines };
  })();

  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = still != null ? 'go' : DEMO ? 'demo' : team ? 'cal' : 'count', opened = false, t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const speed = team?.speed || 1;
  /** 휴대폰 → 규칙: 운전은 두 노, 사수는 겨눈 곳(센서가 없으면 끈 만큼) */
  // 사수의 겨누기(2026-12-23 사용자): 휴대폰 화면이 위로 가게 쥐고 TV 를 겨눈 곳이 조준점. 시작 전에 다섯 곳을 겨눠 맞추고, 두 번째부터는 가운데만
  const CAL_T = 30, cal = {}; let calAt = 0;
  const guns = () => (team && !DEMO ? kinds.filter((k) => P[k].role === 'gun' && LOOK[k].slot != null) : []);
  function calStart() { calAt = performance.now(); for (const k of guns()) { cal[k] = { i: 0, done: !team.live(k), drag: false, again: false }; if (!cal[k].done) team.calibrate(k, 0); }
    team.onCal = (k, m) => { const c = cal[k]; if (!c || c.done) return; calAt = performance.now(); if (m.none) { c.done = c.drag = true; return; } if (m.bad) { c.i = 0; c.again = true; } else if (m.has) c.i = 4; else if (m.i === c.i) { c.i++; c.hit = performance.now(); if (c.i > 4) { c.done = true; return; } } team.calibrate(k, c.i, c.again); }; }
  const calDone = () => { const now = performance.now(); for (const k of guns()) if (!team.live(k) || now - calAt > CAL_T * 1000 / speed) cal[k].done = true; return guns().every((k) => cal[k].done); };
  const calHTML = () => { const L = guns().filter((k) => cal[k] && !cal[k].done), again = L.some((k) => cal[k].again); return `<div class="cal"><div class="calm">물대포 겨누기 맞추기<small>${again ? '잘 안 맞아서 처음부터 다시 해요' : '휴대폰 화면이 위로 가게 들고 동그라미를 겨눈 다음 버튼을 눌러요'}</small></div>${L.map((k) => { const [u, v] = SPOTS[cal[k].i], both = L.some((q) => q !== k && cal[q].i === cal[k].i); return `<div class="calp${both && L[0] !== k ? ' b' : ''}" style="--c:${COLOR[k]};left:${(u + 1) * 50}%;top:${(1 - v) * 50}%"><i></i><span>${num(NAMES[k])}</span></div>`; }).join('')}</div>`; };
  const ray = new THREE.Vector3();
  /** TV 화면 자리(-1~1) → 조준 [좌우 각, 거리]: 그 자리로 보이는 물 위의 점. 하늘을 겨누면 그쪽으로 가장 멀리 */
  function aimAt(ti, u, v) {
    const b = S.boats[ti], cam = cams[ti], nx = Math.max(-0.98, Math.min(0.98, (u + 1) * 2 - 1 - ti * 2)), ny = Math.max(-0.98, Math.min(0.98, v)); ray.set(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); const o = cam.position; let px = 0, py = 0;
    for (let s = 0.6; s < 30; s += s < 8 ? 0.3 : 0.7) { px = o.x + ray.x * s; py = -(o.z + ray.z * s); if (Math.hypot(px - b.x, py - b.y) > BOAT.AIM_MAX || o.y + ray.y * s < C.locate(px, py, b.path).q.z + 0.05) break; }
    const dx = px - b.x, dy = py - b.y; return [Math.max(-BOAT.YAW_MAX, Math.min(BOAT.YAW_MAX, wrapA(Math.atan2(-dx, dy) - b.ah))), Math.max(BOAT.AIM_MIN, Math.min(BOAT.AIM_MAX, Math.hypot(dx, dy)))];
  }
  const fromPad = (k) => { const r = phase === 'go' && team ? team.read(k) : null; return r && (P[k].role === 'drive' ? { strokeL: r.sL, strokeR: r.sR } : r.u != null ? { aimSet: aimAt(P[k].team, r.u, r.v), fire: r.hold } : { aimD: [-r.ax * 1.1, r.ay * 16], fire: r.hold, center: r.act2 }); };
  const padOf = (k) => { const p = P[k]; if (p.role === 'drive') team.button(k, [], { ctl: 'oars', role: '운전' }); else team.button(k, [{ mode: p.dry ? 'dry' : 'fire', hold: true, hot: p.lock !== -1 && !p.dry }, { mode: 'center' }], { ctl: cal[k]?.drag ? 'aim' : 'gun', role: '사수' }); };
  let SC = null;
  function stepOnce() {
    const inputs = {};
    for (const k of kinds) { inputs[k] = fromPad(k) || (k === human && still == null ? humanInput() : boatBot(B, k, mem[k])); if (SC) inputs[k] = SC.input(k, inputs[k]); }
    B.step(1 / 60, inputs);
    for (const e of S.events) { handle(e); SC?.on(e); }
    S.events.length = 0;
  }
  const BUZZ = { soaked: [80, 40, 80], splashdown: [120, 40, 60], rock: 70, trunk: 80, dam: 70, stal: 90, crown: 60, log: 60, wheel: 90, bank: 30, bees: [40, 40, 40, 40, 40], lift: 120, finish: 200 };
  function handle(e) {
    miniSfx('boat', e, S);
    if (team && !DEMO) { if (e.type === 'bump') K.forEach((k) => team.buzz(k, 70)); else if (BUZZ[e.type] && e.team != null) teams[e.team].forEach((k) => team.buzz(k, BUZZ[e.type])); }
    const b = e.team != null ? S.boats[e.team] : null;
    const zb = b ? b.z : 0;
    switch (e.type) {
      case 'stroke': { strokeAt[e.who] = performance.now(); bobKick(e.team, e.sync ? { p: 1.4, y: 0.7 } : { r: e.side === 'L' ? 0.9 : -0.9, p: 0.6, y: 0.35 }); const sx = e.side === 'L' ? 1 : -1, ox = b.x - Math.cos(b.h) * sx * 0.34, oy = b.y - Math.sin(b.h) * sx * 0.34; ring(ox, oy, zb, 0.04, 0.22, '#ffffff', 0.5); if (e.sync) { toast(e.team, '영차!', '#ffe27a'); ring(b.x, b.y, zb, 0.15, 0.6, '#ffffff', 0.5); } break; }
      case 'break': { const z = zAt(e.x, e.y); const c = { balloon: '#ffe27a', log: '#8a7a66', branch: '#bfc4b8', trunk: '#8a7a66', hive: '#d9b25a', stal: '#a8aaad' }[e.kind] || '#fff'; burst(e.x, e.y, z + (e.kind === 'balloon' ? 0.6 : e.kind === 'hive' ? 1.1 : 0.2), c, 14, 0.05, 0.9); toast(e.team, { balloon: '펑!', log: '통나무 부숨!', branch: '가지 부숨!', trunk: '줄기 부숨!', hive: '벌집 떨어짐!', stal: '종유석 부숨!' }[e.kind], '#ffe27a'); const o = tObj.get(e.id); if (o) o.g.visible = false; if (e.kind === 'branch') { const t = trees.find((x) => x.tr.crown.id === e.id); if (t) t.crown.visible = false; } break; }
      case 'swept': burst(e.x, e.y, zAt(e.x, e.y) + 0.15, e.kind === 'branch' ? '#bfc4b8' : '#8a7a66', 8, 0.05, 0.8, 1.0); break;
      case 'soaked': bobKick(e.team, { r: Math.random() < 0.5 ? 2.2 : -2.2, y: -0.6 }); toast(e.team, '철썩! 얼얼…', '#9fdcf0'); burst(e.x, e.y, e.z, '#dff4fb', 14, 0.05, 0.9, 1.3); ring(b.x, b.y, zb, 0.2, 1.1, '#ffffff', 0.6); kick(e.team, 1.6); break;
      case 'ballhit': burst(e.x, e.y, e.z, '#dff4fb', 8, 0.04, 0.6, 1.0); break;
      case 'plop': ring(e.x, e.y, e.z, 0.08, 0.5, '#ffffff', 0.5); burst(e.x, e.y, e.z, '#e8f6fb', 4, 0.03, 0.3, 1.0); break;
      case 'splashdown': { const k = e.k ?? 0.6; S.boats[e.team].splashT = S.t; { const f = fxS[e.team]; f.lip = false; f.recover = true; kick(e.team, 1.8); fxPlay(e.team, [['zoom', 1.0, 0.2, 'backOut'], ['off', 0, 0.28, 'backOut']]); } bobKick(e.team, { y: -1.6 - k * 1.6, p: 4, dunk: true }); for (let i = 0; i < 3; i++) ring(e.x, e.y, e.z, 0.3 + i * 0.2, 2.2 + i * 0.8, '#ffffff', 0.6 + i * 0.2); burst(e.x, e.y, e.z + 0.1, '#ffffff', 26, 0.06, 1.6, 3.2); toast(e.team, '첨벙!!', '#ffffff'); kick(e.team, 1 + k * 1.5); break; }
      case 'dry': toast(e.team, '수압 바닥!', '#ff9a8a'); break;
      case 'treefall': for (const t of [0, 1]) if (Math.abs(S.boats[t].prog - e.s) < 36) toast(t, '나무가 쓰러져요!', '#ffe27a'); break;
      case 'treedown': ring(e.x, e.y, zAt(e.x, e.y), 0.3, 2.6, '#ffffff', 0.8); for (const t of [0, 1]) if (Math.hypot(S.boats[t].x - e.x, S.boats[t].y - e.y) < 8) kick(t, 1.3); break;
      case 'wave': bobKick(e.team, { y: 1.2, r: Math.random() < 0.5 ? 1.6 : -1.6 }); toast(e.team, '출렁!', '#ffffff'); break;
      case 'stalwarn': for (const t of [0, 1]) if (S.boats[t].path === 1) toast(t, '위를 봐!', '#ff8a7a'); break;
      case 'stalstuck': { const row = S.rows.find((r) => r.s === e.s); for (const st of row.stals) ring(st.x, st.y, row.q.z, 0.1, 0.7, '#ffffff', 0.5); break; }
      case 'bees': toast(e.team, '벌떼다!', '#ffd23f'); break;
      case 'fall': { b.fallT = S.t; const f = fxS[e.team], air = Math.sqrt((2 * 10) / BOAT.G), dropIn = Math.min(0.22, air * 0.25); f.recover = false;
        fxPlay(e.team, [['zoom', 1.18, dropIn, 'quintOut'], ['off', 1.5, dropIn, 'cubicOut']]); } toast(e.team, '으아아 폭포다!', '#ffffff'); break;
      case 'whirl': toast(e.team, '빙글빙글~', '#bfeaf4'); break;
      case 'whirlend': toast(e.team, '휴, 빠져나왔다', '#ffffff'); break;
      case 'lift': bobKick(e.team, { y: 1, p: 1.5 }); toast(e.team, '펑! 하늘로', '#ffffff'); kick(e.team); break;
      case 'land': bobKick(e.team, { y: -1.8, p: -1.5, dunk: true }); ring(e.x, e.y, zb, 0.2, 1.0, '#ffffff', 0.6); break;
      case 'geyser': { const g = S.geysers.find((x) => x.x === e.x); burst(e.x, e.y, zAt(e.x, e.y) + 0.3, '#f3f7f8', 8, 0.05, 0.4, 2.2); void g; break; }
      case 'wheel': bobKick(e.team, { y: -1.2, r: Math.random() < 0.5 ? 2 : -2, dunk: true }); toast(e.team, '철퍼덕!', '#ffffff'); kick(e.team, 1.3); break;
      case 'rock': case 'trunk': case 'dam': case 'stal': case 'crown': case 'log': bobKick(e.team, { p: -2.2, y: 0.5, r: (Math.random() - 0.5) * 2.6 }); toast(e.team, ['쿵!', '우당탕!', '쾅!'][Math.floor(Math.random() * 3)]); kick(e.team, 1.2); burst(e.x, e.y, zb + 0.1, '#ffffff', 7, 0.04, 0.6); break;
      case 'hop': bobKick(e.team, { p: 1.8, y: 0.4 }); toast(e.team, ['통!', '훌쩍!', '붕!'][Math.floor(Math.random() * 3)]); burst(e.x, e.y, zb + 0.15, '#e8f1f3', 6, 0.04, 0.5); break;
      case 'thud': { const k = e.k ?? 0.5; bobKick(e.team, { y: -0.8 - k * 1.5, p: -1 - k * 2, r: (Math.random() - 0.5) * 2 * k, dunk: k > 0.4 }); if (k > 0.35) { kick(e.team, 0.3 + k * 0.5); ring(e.x, e.y, zb, 0.15, 0.9, '#ffffff', 0.5); burst(e.x, e.y, zb + 0.05, '#e8f1f3', 4 + Math.round(k * 6), 0.035, 0.5); } break; }
      case 'bank': bobKick(e.team, { r: (b.lat > 0 ? -1 : 1) * 1.1, p: -0.5 }); kick(e.team, 0.6); burst(e.x, e.y, zb + 0.05, '#e8f1f3', 5, 0.035, 0.4); break;
      case 'duck': toast(e.team, '꽥꽥!', '#ffffff'); break;
      case 'fishhit': toast(e.team, '파닥!', '#f2b07a'); break;
      case 'bump': burst(e.x, e.y, zAt(e.x, e.y) + 0.15, '#ffffff', 8, 0.04, 0.5); toast(0, '쾅!'); toast(1, '쾅!'); for (const t of [0, 1]) { kick(t, 1.2); bobKick(t, { r: t ? 1.6 : -1.6, y: 0.4 }); } break;
      case 'finish': toast(e.team, '도착!', '#ffe27a'); { const q = C.at(3, C.FIN); burst(q.x, q.y, q.z + 1.2, BOAT_TEAM[e.team].color, 20, 0.05, 1.2); } break;
      case 'go': toast(0, '출발!', '#ffe27a'); toast(1, '출발!', '#ffe27a'); break;
      default:
    }
  }
  if (still != null) { while (clock() < still && !S.over) stepOnce(); }

  const crewT = (ti) => S.players.filter((p) => p.team === ti).map((p) => `<span class="ks">${LOOK[p.kind].slot != null ? num(`${LOOK[p.kind].slot + 1}P`) : ''}${icon(p.role === 'drive' ? 'oar' : 'drop')}</span>`).join(' ');
  /** 화면 반쪽마다 글: 팀·수압·조준점·알림·벌떼 */
  const half = (ti, Wd, Hd) => {
    const b = S.boats[ti], gunP = S.players.find((p) => p.team === ti && p.role === 'gun'), cam = cams[ti], nowMs = performance.now();
    const [ax, ay] = dirOf(b.ah + gunP.aim.yaw), wx = b.x + ax * gunP.aim.dist, wy = b.y + ay * gunP.aim.dist;
    const v = W(wx, wy, C.locate(wx, wy, b.path).q.z + 0.05).project(cam);
    const lock = gunP.lock !== -1, cx = (v.x * 0.5 + 0.5) * 100, cy = (0.5 - v.y * 0.5) * 100;
    const cross = v.z < 1 ? `<div class="xh${lock ? ' lock' : ''}${gunP.firing ? ' shoot' : ''}" style="left:${cx}%;top:${cy}%"></div>` : '';
    const tank = `<div class="btank${gunP.dry ? ' dry' : ''}"><i style="width:${(gunP.tank / BOAT.TANK) * 100}%"></i><span>${icon('drop')}</span></div>`;
    const crew = S.players.filter((p) => p.team === ti).map((p) => `<i style="background:${COLOR[p.kind]}"></i>${NAMES[p.kind]}${p.kind === human ? '(나)' : ''} ${ROLE[p.role]}`).join(' · ');
    const tl = team ? '' : toasts.filter((o) => o.team === ti && clock() - o.at < 1.1).slice(-3).map((o, i) => `<div class="mtoast" style="left:50%;top:${30 + i * 7 - ((clock() - o.at) / 1.1) * 6}%;color:${o.color}">${o.text}</div>`).join('');
    const bees = S.t - b.beeT < 2.5 ? `<div class="bees">${Array.from({ length: 26 }, (_, i) => `<b style="left:${(i * 37 + Math.sin(nowMs / 90 + i) * 6) % 100}%;top:${(i * 53 + Math.cos(nowMs / 70 + i * 2) * 8) % 100}%"></b>`).join('')}</div>` : '';
    const warn = team && [...S.trees.filter((q) => q.state === 'fall' && Math.abs(b.prog - q.s) < 36), ...S.rows.filter((q) => q.state === 'warn' && b.path === 1 && q.s > b.s && q.s - b.s < 26)].length ? `<div class="warn">${icon('up')}</div>` : '';
    const bd = team && S.t - b.stunT < BOAT.STUN ? W(b.x, b.y, b.z + 0.95).project(cam) : null, dizzy = bd && bd.z < 1 ? `<div class="dizzy" style="left:${((bd.x * 0.5 + 0.5) * 100).toFixed(1)}%;top:${((0.5 - bd.y * 0.5) * 100).toFixed(1)}%">${[0, 1, 2].map((i) => `<svg class="ic" style="--d:${-i * 0.37}s" viewBox="0 0 24 24"><path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.500l6.300-.8Z"/></svg>`).join('')}</div>` : '';
    const done = team ? (b.done >= 0 ? `<div class="bdone">${icon('flag')}</div>` : warn + dizzy) : b.done >= 0 ? `<div class="bdone">${S.winner === ti ? '🏁 1등 도착!' : '🏁 도착'}</div>` : S.t - b.stunT < BOAT.STUN ? `<div class="bdone bstun">💫 얼얼… 노가 안 먹혀요</div>` : '';
    return `<div class="bhalf" style="left:${ti * 50}%;--c:${INFO.boat.tints[ti]};border-color:${BOAT_TEAM[ti].color}"><div class="bteam" style="${team ? '' : `background:${BOAT_TEAM[ti].color}`}">${BOAT_TEAM[ti].name}<small>${team ? crewT(ti) : crew}</small></div>${tank}${cross}${tl}${bees}${done}</div>`.replace(team ? BOAT_TEAM[ti].name : '\0', '');
  };
  const hudHTML = () => {
    const nowMs = performance.now(), Wd = wrap.clientWidth, Hd = wrap.clientHeight;
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : S.pre > 0 ? `<div class="cbig bpre">연습! 풍선을 쏴 보세요 <b>${Math.ceil(S.pre)}</b></div>` : '';
    const dots = S.boats.map((b) => { const [x, y] = mapSvg.P2(b.x, b.y); return `<circle cx="${x}" cy="${y}" r="4.5" fill="${BOAT_TEAM[b.team].color}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
    const map = `<svg class="bmap" viewBox="0 0 ${mapSvg.w.toFixed(0)} ${mapSvg.h.toFixed(0)}" width="${(mapSvg.w * 0.8).toFixed(0)}" height="${(mapSvg.h * 0.8).toFixed(0)}">${mapSvg.lines}${dots}</svg>`;
    let end = '';
    if (phase === 'end') {
      const r = B.result();
      end = `<div class="cend"><div style="color:${BOAT_TEAM[r.winnerTeam].color}">${BOAT_TEAM[r.winnerTeam].name} 승리! ${r.finished[r.winnerTeam] ? `${r.time[r.winnerTeam].toFixed(0)}초에 결승선` : `${r.score[0]}% : ${r.score[1]}%`}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${ROLE[r.role[k]]} · ${r.role[k] === 'drive' ? `젓기 ${r.strokes[k]} · 영차 ${r.sync[k]}` : `부순 것 ${r.broken[k]}`} · 활약 ${r.goals[k]}${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}</div>`;
    }
    if (team) return phase === 'end' ? '' : phase === 'cal' ? tidy(calHTML()) : tidy(`${half(0, Wd, Hd)}${half(1, Wd, Hd)}${DEMO ? '' : `<div class="btop"><span class="ctime">${S.pre > 0 ? '' : num(Math.floor(S.t))}</span>${map}</div>`}${phase === 'go' && S.pre > 0 ? `<div class="cbig">${icon('drop')} ${icon('balloon')} ${num(Math.ceil(S.pre))}</div>` : ''}`);
    return `${half(0, Wd, Hd)}${half(1, Wd, Hd)}<div class="btop"><span class="ctime">${S.pre > 0 ? '' : `${Math.floor(S.t)}초`}</span>${map}</div>${big}${end}`;
  };

  function draw(dt, snap = false) {
    const nowMs = performance.now(), t = clock();
    LK.update(Math.max(0, S.t)); for (const st of streams) st.update(Math.max(0, S.t));
    wheel.rotation.z = -WH.a;
    // 표적: 표식 출렁, 조준되면 움찔, 맞으면 흔들리고 어두워짐
    const locks = new Set(S.players.filter((p) => p.role === 'gun').map((p) => p.lock));
    for (const tg of S.targets) {
      const o = tObj.get(tg.id); if (!o) continue;
      const armed = tg.alive && (!['branch', 'trunk', 'stal'].includes(tg.kind) || tg.armed);
      o.drop.visible = armed; o.drop.position.x = 0; o.drop.rotation.y = nowMs / 600;
      const bob = Math.sin(nowMs / 260 + tg.id) * 0.04; o.drop.userData.y0 ??= o.drop.position.y; o.drop.position.y = o.drop.userData.y0 + bob;
      const hitRecent = S.t - tg.hitT < 0.15, lk = locks.has(tg.id);
      const dmg = 1 - Math.max(0, tg.hp) / tg.hpMax;
      o.mats.forEach((m, i) => m.color.copy(o.base[i]).multiplyScalar(1 - dmg * 0.55 + (hitRecent ? 0.25 : 0)));
      const j = (hitRecent ? 0.05 : 0) + (lk ? 0.015 : 0);
      o.g.userData.p0 ??= o.g.position.clone();
      if (tg.kind !== 'log' && tg.kind !== 'branch' && tg.kind !== 'trunk') o.g.position.copy(o.g.userData.p0).add(V((Math.random() - 0.5) * j, 0, (Math.random() - 0.5) * j));
    }
    for (const lg of S.logs) { const o = tObj.get(lg.id); o.g.visible = lg.alive; o.g.position.copy(W(lg.x, lg.y, zAt(lg.x, lg.y))); o.g.rotation.y = lg.ang + (S.t - lg.hitT < 0.15 ? (Math.random() - 0.5) * 0.2 : 0); }
    for (const T of trees) {
      const { tr } = T, f = tr.state === 'stand' ? 0 : tr.state === 'fall' ? Math.pow(clamp01(tr.t / tr.fallT), 2) : 1;
      T.tilt.rotation.x = -f * (Math.PI / 2 - 0.06) + (tr.state === 'stand' ? Math.sin(nowMs / 700 + tr.s) * 0.02 : 0);
      T.tilt.position.y = f > 0.95 ? -0.38 : 0;
      for (const sg of T.segs) { sg.mesh.visible = sg.pt.alive; sg.mesh.position.x = S.t - sg.pt.hitT < 0.15 ? (Math.random() - 0.5) * 0.06 : 0; }
      T.crown.visible = tr.crown.alive;
      const o = tObj.get(tr.crown.id), cp = new THREE.Vector3(); T.crown.getWorldPosition(cp); o.g.position.copy(cp).add(V(0, 0.8, 0)); o.g.userData.p0 = o.g.position.clone();
      if (S.t - tr.crown.hitT < 0.15) T.crown.position.x = (Math.random() - 0.5) * 0.08; else T.crown.position.x = 0;
      T.crown.children.forEach((c) => c.material.color.copy(o.base[0]).multiplyScalar(1 - (1 - Math.max(0, tr.crown.hp) / tr.crown.hpMax) * 0.5));
    }
    damGate.position.y = S.damOpen() ? -0.45 : 0.15;
    beaver.position.y = 0.35 + (S.damOpen() ? 0 : Math.abs(Math.sin(nowMs / 120)) * 0.05);
    for (const s of stals) {
      const { st, row } = s, q = row.q;
      let h = s.ceil - 0.55;
      if (row.state === 'fall') h = (s.ceil - 0.55) * (1 - Math.pow(clamp01(row.t / 0.45), 2)) + 0.2 * Math.pow(clamp01(row.t / 0.45), 2);
      if (row.state === 'stuck') h = 0.2;
      s.c.position.y = h; s.g.visible = st.alive;
      s.m.emissive.set(row.state === 'warn' && Math.floor(row.t * (6 + row.t * 6)) % 2 === 0 ? '#c0281c' : '#000000');
      const o = tObj.get(st.id); o.drop.userData.y0 = h + 0.85;
    }
    { const hv = S.hive, act = !hv.alive && S.t - hv.beesT < 7; if (act) { if (!beeFx.length) for (let i = 0; i < 18; i++) { const m = LK.prop('Bee'); m.scale.setScalar(1.7); m.castShadow = false; scene.add(m); beeFx.push(m); }
        beeFx.forEach((m, i) => m.position.copy(W(hv.x + Math.sin(nowMs / 140 + i * 1.7) * 1.2, hv.y + Math.cos(nowMs / 170 + i * 2.3) * 1.2, zAt(hv.x, hv.y) + 0.5 + Math.sin(nowMs / 90 + i) * 0.3))); }
      else if (beeFx.length) { beeFx.forEach((m) => scene.remove(m)); beeFx.length = 0; } }
    S.fish.forEach((f, i) => { fishes[i].visible = f.z >= 0; if (f.z >= 0) { fishes[i].position.copy(W(f.x, f.y, f.q.z + f.z)); fishes[i].rotation.y = Math.atan2(f.q.ty, -f.q.tx) + (f.dir > 0 ? 0 : Math.PI); fishes[i].rotation.z = (0.5 - (S.t - f.t) / f.dur) * 1.2 * f.dir; } });
    S.ducks.forEach((d, i) => { ducks[i].position.copy(W(d.x, d.y, d.q.z + 0.03 + (S.t - d.flee < 0.6 ? Math.abs(Math.sin(nowMs / 60)) * 0.08 : 0))); const sg = Math.cos(S.t * 0.22 - d.i * 0.35) > 0 ? 1 : -1; ducks[i].rotation.y = Math.atan2(d.q.ty * sg, d.q.tx * sg); });
    S.whirls.forEach((wh, i) => { const o = whirls[i], on = wh.on; o.g.visible = on || wh.t < 0.4; const sc = on ? (wh.cap ? 1 - clamp01((wh.t - BOAT.WHIRL_HOLD + 0.4) / 0.4) * 0.8 : 1) : 0.2; o.g.scale.setScalar(sc); o.s.rotation.z = nowMs / 220; });
    S.geysers.forEach((gy, i) => { const o = geysers[i]; o.bubbles.forEach((b, k) => { b.visible = gy.st === 'bubble'; const rr = GR * (0.25 + 0.5 * ((k * 7) % 5) / 5); b.position.set(Math.cos(k * 1.1 + nowMs / 200) * rr, 0.08 + Math.abs(Math.sin(nowMs / 90 + k)) * 0.12, Math.sin(k * 1.1 + nowMs / 200) * rr); });
      o.col.visible = gy.st === 'blow'; if (gy.st === 'blow') { const h = 2.4 * Math.sin(clamp01(gy.t / 1.0) * Math.PI) + 0.2; o.col.scale.set(1, h, 1); o.col.position.y = h / 2; } o.ring.material.color.set(gy.st === 'bubble' ? '#ffffff' : '#e6e2ea'); });
    // 배
    for (const b of S.boats) {
      const g = boats[b.team], air = b.air > S.t ? Math.sin(clamp01(1 - (b.air - S.t) / BOAT.AIR) * Math.PI) * 1.5 : 0;
      const fl = floatBoat(b, Math.min(0.05, dt));
      g.position.copy(W(b.x, b.y, (b.fly ? b.z : zI(b.path, b.s)) + (b.fly ? 0 : b.hz + (b.bk ?? 0)) + 0.03 + fl.y + air));
      const stun = S.t - b.stunT < BOAT.STUN;
      g.rotation.order = 'YXZ';   // 방향을 먼저 돌리고, 그 배 기준으로 앞뒤·좌우 기울임
      g.rotation.set(fl.p + (b.air > S.t ? Math.sin(nowMs / 90) * 0.2 : 0), b.h, fl.r + (stun ? Math.sin(nowMs / 40) * 0.18 : 0));
      g.userData.flag.rotation.y = Math.sin(nowMs / 160) * 0.4;
      const gp = S.players.find((p) => p.team === b.team && p.role === 'gun');
      g.userData.cannon.rotation.y = gp.aim.yaw + wrapA(b.ah - b.h);
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 0.6 && Math.random() < dt * (3 + sp * 3)) ring(b.x - Math.sin(b.h) * -0.4, b.y - Math.cos(b.h) * 0.4, b.z, 0.05, 0.35, '#e9f4f6', 0.7);
    }
    S.balls.forEach((w, i) => { const m = ballMesh(i); m.visible = true; m.position.copy(W(w.x, w.y, w.z)); m.scale.set(1, 1 + Math.min(0.4, Math.abs(w.vz) * 0.04), 1); });
    for (let i = S.balls.length; i < ballPool.length; i++) ballPool[i].visible = false;
    for (const p of S.players) {
      const c = cats[p.kind], o = c.object, drive = p.role === 'drive';
      o.position.set(0, 0, drive ? 0.13 : -0.15); o.rotation.set(0, Math.PI + (drive ? 0 : wrapA(p.aim.yaw + S.boats[p.team].ah - S.boats[p.team].h) * 0.6), 0); o.scale.setScalar(CS);
      const ts = (nowMs - (strokeAt[p.kind] ?? -1e9)) / 1000;
      if (drive) for (const sd of ['L', 'R']) {
        const age = S.t - (sd === 'L' ? p.lastL : p.lastR), oar = boats[p.team].userData.oars[sd], sx = sd === 'L' ? -1 : 1;
        const sw = age < 0.25 ? -0.9 * Math.sin((age / 0.25) * Math.PI / 2) : age < 0.7 ? -0.9 * (1 - (age - 0.25) / 0.45) : 0;
        oar.rotation.set(0, sx * sw, age < 0.25 ? 0 : sx * 0.15);
      }
      const tt = t + kinds.indexOf(p.kind) * 0.3;
      const thr = (S.ck || 0) - p.lastBall;
      const mix = drive ? (ts < 0.3 ? [['Punch_Jab', ts * 1.8, 1]] : [['Idle_Loop', tt, 1]]) : (thr < 0.25 ? [['Punch_Jab', thr * 1.8, 1]] : [['Idle_Loop', tt, 1]]);
      c.poseMix(mix.map(([n, tq, w]) => [n, Math.floor(tq * 12) / 12, w]));
      c.swish?.(Math.max(0, S.t), 1);
      if (c.mark) c.mark.position.set(0, 0.5 + 0.02 * Math.sin(nowMs / 150), drive ? 0.13 : -0.15);
    }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (clock() - f.t0) / f.dur; if (q >= 1 || q < 0) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, clock() - f.t0); }
    // 휴대폰 화면
    if (gTank && me) { gTank.style.width = `${(me.tank / BOAT.TANK) * 100}%`; gTank.parentElement.classList.toggle('dry', me.dry); pad.querySelector('.fire')?.classList.toggle('lock', me.lock !== -1); }
    // 좌우 반쪽 그리기
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), hw2 = Math.floor(w / 2);
    for (const ti of [0, 1]) {
      placeCam(ti, dt, snap);
      const cp = cams[ti].position;
      for (const o of near) o.obj.visible = o.show() && Math.hypot(cp.x - o.x, cp.z - o.z) > o.r;
      cams[ti].aspect = hw2 / h; cams[ti].updateProjectionMatrix();
      { const b = S.boats[ti], pr = renderer.getPixelRatio(), dv = cams[ti].getWorldDirection(V(0, 0, 0)); LK.size(w * pr, h * pr); LK.view(b.x + dv.x * 6, b.z ?? 0, -b.y + dv.z * 6); }
      renderer.setViewport(ti * hw2, 0, hw2, h); renderer.setScissor(ti * hw2, 0, hw2, h);
      renderer.render(scene, cams[ti]);
    }
    hud.innerHTML = hudHTML();
    flow(phase, { count: Math.max(1, 3 - Math.floor((nowMs - t0) * (team?.speed || 1) / 800)) });
    if (mh) { mh.draw({ phase, scene: SC?.view, t: S.t, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), ranking: phase === 'end' ? B.result() : null }); if (!opened) { opened = true; t0 = performance.now(); team.open(); if (phase === 'cal') calStart(); } }
  }

  // 시연 장면: 배를 그 자리에 놓고 시작
  const onB = (ti, x, y, z) => () => frac(W(x, y, z).project(cams[ti]), ti), onBoat = (ti, view = ti) => () => { const b = S.boats[ti]; return onB(view, b.x, b.y, b.z + 0.35)(); };
  const lay = (ti, path, s, lat = 0, u = 3) => { const b = S.boats[ti], p = B.S.C.pos(path, s, lat); Object.assign(b, { x: p.x, y: p.y, z: p.z, path, s, lat, h: Math.atan2(-p.q.tx, p.q.ty), ah: Math.atan2(-p.q.tx, p.q.ty), u, w: 0, vx: p.q.tx * u, vy: p.q.ty * u, hz: 0, hv: 0, fly: false, vz: 0, whirl: null, air: -9, stk: null, sl: null, done: -1 }); b.prog = B.S.C.prog({ path, q: p.q }); };
  SC = createScenes(DEMO ? team : null, [
    { s: '운전: 두 엄지로 쓸어 노를 저어요', input: (k, q) => (P[k].team === 0 && P[k].role === 'drive' && S.t % 0.8 < 1 / 60 ? { strokeL: 0.9, strokeR: 0.9 } : q), see: (e) => e.type === 'stroke' && e.team === 0 && e.sync && S.t > 1.4 && onBoat(0) },
    { s: '사수: 물방울이 뜬 것을 쏴요', set: () => { const lg = S.logs.find((q) => q.alive); if (lg) { lay(0, 0, Math.max(3, lg.s - 5)); lay(1, 0, Math.max(3, lg.s - 11), 0.4); } }, see: (e) => e.type === 'break' && onB(e.team, e.x, e.y, B.S.C.locate(e.x, e.y).q.z + 0.3), max: 7 },
    { s: '상대 배를 맞히면 멈춰요', set: () => { const b = S.boats[1]; lay(0, b.path, Math.max(1, b.s - 5), 0.2, 2); }, see: (e) => e.type === 'soaked' && onBoat(e.team), max: 7 },
    { s: '먼저 도착하면 이겨요', set: () => { lay(0, 3, B.S.C.FIN - 8, 0.4, 4); lay(1, 3, B.S.C.FIN - 13, -0.4, 4); }, see: (e) => e.type === 'finish' && onBoat(e.team), max: 7 },
  ]);
  if (DEMO) while (S.pre > 0) stepOnce();      // 시연은 연습을 건너뛰고 출발부터
  return new Promise((resolve) => {
    let raf = 0;
    function frame() {
      pace.tick(performance.now());
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'cal' && opened && calDone()) { phase = 'count'; t0 = nowMs; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || ((!SC || SC.done) && nowMs - t0 > team.demo * 1000 / speed)) { runBoatGame({ ...o, seed: seed + 1, again: true, roles: team.begin() }).then(resolve); cleanup(); return; } }
      if (team && !DEMO && phase !== 'end') for (const k of kinds) if (LOOK[k].slot != null) { if (phase === 'cal' && !(opened && (cal[k]?.done ?? true))) continue; padOf(k); if (phase !== 'go') team.read(k); }
      if (phase === 'go' || phase === 'demo') {
        acc += SC && !(S.over && !SC.done && (S.over = false)) ? SC.tick(dt) : dt;
        while (acc >= 1 / 60) { if (SC?.hold) { acc = 0; break; } acc -= 1 / 60; stepOnce(); if (S.over && DEMO) break; if (S.over) { phase = 'end'; endAt = nowMs; break; } }
      }
      draw(dt, !!SC?.cut());
      if (phase === 'end' && nowMs - endAt > (team ? 6500 / speed : 3500)) { cleanup(); resolve(B.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      miniLoop('boat', false);
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__boat = { scene, renderer, LK, get phase() { return phase; }, B, cats, input, bob: bobS, cams, boats, draw: (snap = true) => draw(0.016, snap), skip: (sec) => { const t1 = clock() + sec; while (clock() < t1 && !S.over) stepOnce(); draw(0.016, true); } };
    if (still != null) { for (const o of bobS) Object.assign(o, { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, init: false });   // 사진용: 건너뛴 동안 쌓인 흔들림은 버림
      draw(0.016, true); draw(0.016); resolve(null); return; }
    raf = requestAnimationFrame(frame);
  });
}

/** 종이배 2판 전용 모양 (CAVE_CSS + MAZE_CSS 위에 덧붙임) */
export const BOAT_CSS = `
.boat-hud .bhalf{position:absolute;top:0;bottom:0;width:50%;box-sizing:border-box;border-left:2px solid #11131a;border-top:4px solid}
.boat-hud .bhalf:first-child{border-left:0}
.boat-hud .bteam{position:absolute;left:6px;top:6px;padding:2px 7px;font-size:13px;font-weight:700;color:#fff;text-shadow:1px 1px #11131a;display:grid}
.boat-hud .bteam small{font-size:10px;font-weight:400}
.boat-hud .bteam i{width:8px;height:8px}
.boat-hud .btank{position:absolute;left:6px;bottom:8px;width:110px;height:14px;background:rgba(0,0,0,.55);border:2px solid #fff}
.boat-hud .btank i{position:absolute;left:0;top:0;bottom:0;margin:0;border:0;width:0;height:auto;background:#8fd8ef}
.boat-hud .btank.dry i{background:#e0584f}
.boat-hud .btank span{position:absolute;left:4px;top:-1px;font-size:10px;text-shadow:1px 1px #000}
.boat-hud .xh{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.5);transition:width .08s,height .08s,margin .08s}
.boat-hud .xh::after{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#fff;border-radius:50%}
.boat-hud .xh.lock{width:36px;height:36px;margin:-18px 0 0 -18px;border-color:#ffd23f}
.boat-hud .xh.lock::after{background:#ffd23f}
.boat-hud .xh.shoot{border-style:dashed}
.boat-hud .mtoast{position:absolute;transform:translate(-50%,-100%);font-size:20px;font-weight:700;white-space:nowrap;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33}
.boat-hud .bees{position:absolute;inset:0;background:rgba(255,210,63,.18)}
.boat-hud .bees b{position:absolute;width:12px;height:9px;background:#2b2a1e;border:2px solid #ffd23f;border-radius:50%}
.boat-hud .bdone.bstun{color:#9fdcf0;font-size:18px;top:62%}
.boat-hud .bdone{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:22px;font-weight:700;color:#ffe27a;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33}
.boat-hud .btop{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);display:grid;justify-items:center;gap:2px}
.boat-hud .btop .ctime{font-size:18px;text-shadow:2px 0 #000,-2px 0 #000,0 2px #000,0 -2px #000}
.boat-hud .bmap{background:rgba(30,40,46,.6);border:2px solid #fff}
.boat-hud .cbig.bpre{font-size:22px;white-space:nowrap}
.bpad{display:grid;gap:8px;height:100%;min-height:210px}
.bpad .mrole{display:flex;align-items:center;gap:10px;border:3px solid;background:#1d1c24;padding:4px 10px;font-size:14px}
.bpad .mrole>b{font-size:24px}
.bpad .mrole small{color:#b9b4c6;font-size:11px}
.bpad.drive{grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto}
.bpad.drive .mrole,.bpad .chint{grid-column:1/-1}
.bpad .swipe{display:grid;place-items:center;align-content:center;gap:4px;background:#1d1c24;border:3px solid #11131a;touch-action:none;font-size:16px;font-weight:700;min-height:120px;text-align:center}
.bpad .swipe b{font-size:30px}
.bpad .swipe small{font-size:11px;font-weight:400;color:#b9b4c6}
.bpad .swipe.hit{background:#3b4a63;border-color:#ffe27a}
.bpad.gun{grid-template-columns:1fr 124px;grid-template-rows:auto 1fr auto}
.bpad.gun .mrole{grid-column:1/-1}
.bpad .aimpad{background:#1d1c24;border:3px dashed #4a4b55;display:grid;place-items:center;text-align:center;font-size:14px;color:#b9b4c6;touch-action:none;min-height:120px}
.bpad .gside{display:grid;gap:6px;align-content:center}
.bpad .gtank{position:relative;height:16px;background:#11131a;border:2px solid #fff}
.bpad .gtank i{position:absolute;left:0;top:0;bottom:0;background:#8fd8ef}
.bpad .gtank.dry i{background:#e0584f}
.bpad .gtank span{position:absolute;left:4px;top:0;font-size:10px}
#pad .bpad .fire{min-height:70px;color:#fff;font-size:18px;font-weight:700;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33;touch-action:none}
#pad .bpad .fire small{font-size:10px;color:#fff}
#pad .bpad .fire.lock{outline:4px solid #ffd23f}
#pad .bpad .gc,#pad .bpad .gy{font-size:11px;min-height:32px;padding:3px}
.bpad .chint{margin:0;font-size:11px;color:#8f8a9c}
`;
