// 2대2 미니게임 "털뭉치 미로 쟁반" 화면 (2026-12-06 첫 판)
// 규칙은 game/maze-rules.js. 여기서는 그리기 + 조작(휴대폰 기울기 / 화면 막대 끌기 / 키보드) + 컴퓨터 고양이.
// runMazeGame()은 말판(board-game.js) 2대2 룰렛에서도 불러 씀: 끝나면 결과(이긴 팀·진 팀, 진행 %, 정확도, MVP)를 돌려줌.
// 그림은 첫 판: 코드로 만든 나무 쟁반 두 개(나란히) + 낮은 칸막이 + 구멍 + 생선 접시 + 털실 뭉치.
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { createMaze, mazeBot, MAZE, WALLS, HOLES, CHECKS, GOAL } from './game/maze-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const MAZE_TEAM = [{ name: '파랑 팀', color: '#4f8fe0' }, { name: '빨강 팀', color: '#e0584f' }];
const AXIS = { x: '←→ 좌우', y: '↑↓ 앞뒤' };
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);
const TRAY_X = [-0.98, 0.98], TRAY_H = 0.2, MAX_ANG = THREE.MathUtils.degToRad(7);

/** 쟁반 바닥 그림: 나무 판 + 결 + 확인 지점 발자국 + 출발 표시 (128칸 = 1m) */
function boardTexture(color) {
  const PX = 128, w = Math.round(MAZE.TW * PX), h = Math.round(MAZE.TH * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#e2c48f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#dcbb84' : '#e6ca98'; g.fillRect(0, Math.round(i * h / 6), w, Math.ceil(h / 6)); }
  g.fillStyle = '#c9a670'; for (let i = 1; i < 6; i++) g.fillRect(0, Math.round(i * h / 6), w, 1);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#d4b27b' : '#ecd2a4'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 2 + (rnd() * 6 | 0), 1); }
  const P = (x, y) => [Math.round((x + MAZE.TW / 2) * PX), Math.round((MAZE.TH / 2 - y) * PX)];
  // 팀 색 테두리 띠
  g.fillStyle = color; g.globalAlpha = 0.5; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.globalAlpha = 1;
  // 확인 지점: 발바닥 도장
  CHECKS.forEach((c, i) => {
    const [cx, cy] = P(c.x, c.y);
    g.fillStyle = i === 0 ? 'rgba(255,253,240,.85)' : 'rgba(246,200,75,.9)';
    g.beginPath(); g.ellipse(cx, cy + 2, 6, 5, 0, 0, Math.PI * 2); g.fill();
    for (const [dx, dy] of [[-7, -6], [-2, -9], [3, -9], [8, -6]]) { g.beginPath(); g.arc(cx + dx * 0.8, cy + dy * 0.8, 2.2, 0, Math.PI * 2); g.fill(); }
  });
  // 길 안내 점선(아주 옅게)
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBall() {
  const g = new THREE.Group(), r = MAZE.BALL_R;
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: '#d9534f', roughness: 1, flatShading: true })));
  const yarn = new THREE.MeshStandardMaterial({ color: '#f08a7e', roughness: 1 });
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 4, 14), yarn); t.rotation.set(i * 1.1, i * 0.7, i * 0.4); g.add(t); }
  return g;
}

/** 쟁반 하나: 바닥판 + 칸막이 + 구멍 + 생선 접시 (쟁반 가운데가 원점, 기울이면 이 묶음째 돌림) */
function makeTray(team) {
  const g = new THREE.Group();
  const T = 0.03;
  const base = new THREE.Mesh(new THREE.BoxGeometry(MAZE.TW + 0.08, T, MAZE.TH + 0.08), [
    ...Array(2).fill(new THREE.MeshStandardMaterial({ color: '#9a6b3a', roughness: 1 })),
    new THREE.MeshStandardMaterial({ map: boardTexture(MAZE_TEAM[team].color), roughness: 1 }),
    ...Array(3).fill(new THREE.MeshStandardMaterial({ color: '#9a6b3a', roughness: 1 })),
  ]);
  base.position.y = -T / 2; g.add(base);
  const wood = new THREE.MeshStandardMaterial({ color: '#b5814a', roughness: 1, flatShading: true });
  const rim = new THREE.MeshStandardMaterial({ color: MAZE_TEAM[team].color, roughness: 1, flatShading: true });
  WALLS.forEach((w, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w.hx * 2, 0.05, w.hy * 2), i < 4 ? rim : wood); m.position.copy(W(w.x, w.y, 0.025)); g.add(m); });
  const holeM = new THREE.MeshBasicMaterial({ color: '#1d1410' }), lipM = new THREE.MeshStandardMaterial({ color: '#7a5530', roughness: 1 });
  for (const h of HOLES) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(h.r, 18), holeM); d.rotation.x = -Math.PI / 2; d.position.copy(W(h.x, h.y, 0.002)); g.add(d);
    const l = new THREE.Mesh(new THREE.RingGeometry(h.r, h.r + 0.012, 18), lipM); l.rotation.x = -Math.PI / 2; l.position.copy(W(h.x, h.y, 0.003)); g.add(l);
  }
  // 생선 접시
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(MAZE.GOAL_R + 0.015, MAZE.GOAL_R, 0.012, 20), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.8 }));
  plate.position.copy(W(GOAL.x, GOAL.y, 0.006)); g.add(plate);
  const fish = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#f29a52', roughness: 1, flatShading: true })); body.scale.set(1.6, 0.6, 0.9); fish.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.035, 4), body.material); tail.rotation.z = Math.PI / 2; tail.position.x = -0.07; fish.add(tail);
  fish.position.copy(W(GOAL.x, GOAL.y, 0.03)); g.add(fish);
  g.userData.fish = fish;
  // 받침 기둥
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, TRAY_H, 6), new THREE.MeshStandardMaterial({ color: '#6e4a28', roughness: 1, flatShading: true }));
  const holder = new THREE.Group(); holder.add(g); g.position.y = TRAY_H;
  post.position.y = TRAY_H / 2; holder.add(post);
  holder.position.copy(W(TRAY_X[team], 0, 0));
  return { holder, tray: g };
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[a,b],[c,d]]), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<{winnerTeam, score, win, lose, mvp, goals, stat, unit}>}
 */
export async function runMazeGame({ host, pad, teams, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const M = createMaze(teams, { seed, dur: quick ? 30 : MAZE.DUR });
  const kinds = M.S.players.map((p) => p.kind);
  const P = Object.fromEntries(M.S.players.map((p) => [p.kind, p]));
  const me = human ? P[human] : null, mate = me ? M.S.players.find((q) => q.team === me.team && q !== me) : null;
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#5b6f4a;z-index:5';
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
  scene.background = new THREE.Color('#5b6f4a');
  // 마루 바닥 + 러그
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true; scene.add(rug);
  const trays = [0, 1].map((t) => { const o = makeTray(t); o.holder.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(o.holder); return o; });
  const balls = [0, 1].map((t) => { const b = makeBall(); b.traverse((m) => { if (m.isMesh) m.castShadow = true; }); trays[t].tray.add(b); return b; });
  scene.add(new THREE.HemisphereLight('#fff6e6', '#5a4630', 1.0));
  const sun = new THREE.DirectionalLight('#fff1d0', 1.5); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(1.75, 4.25 / asp);   // 쟁반 둘 + 옆 고양이가 다 들어오게
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH));
    const n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.03, 0.15 + Math.sin(n / 17) * shake * 0.03, -0.12);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이: 좌우 담당은 쟁반 바깥 옆, 앞뒤 담당은 쟁반 앞 ----------
  const cats = {};
  for (const k of kinds) {
    const p = P[k], c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(c.object);
    const side = p.team === 0 ? -1 : 1;
    const spot = p.axis === 'x' ? { x: TRAY_X[p.team] + side * (MAZE.TW / 2 + 0.2), y: 0.05, face: side < 0 ? 0 : Math.PI } : { x: TRAY_X[p.team], y: -MAZE.TH / 2 - 0.2, face: Math.PI / 2 };
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.135, 20), new THREE.MeshBasicMaterial({ color: MAZE_TEAM[p.team].color, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(W(spot.x, spot.y, 0.006)); scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    cats[k] = { ...c, ring, mark, spot };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  // ---------- 효과 (쟁반 안 좌표로 그림) ----------
  const fx = [];
  function burst(team, x, y, h, color, n = 8, size = 0.018, spread = 0.3) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); trays[team].tray.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = 0.6 + Math.random() * 0.7;
      fx.push({ mesh: m, parent: trays[team].tray, t0: M.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.2 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ring(team, x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.01)); trays[team].tray.add(m);
    fx.push({ mesh: m, parent: trays[team].tray, t0: M.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  const toasts = [];
  const toast = (team, text, color = '#fff') => toasts.push({ team, text, color, at: performance.now() });
  let shakeT = -9; const pressFx = {};
  // ---------- 조작 ----------
  // 내 축 값: 기울기 센서(켜면) / 화면 막대 끌기 / 키보드 방향키. 냥! = K·스페이스·버튼
  const input = { bar: 0, press: false, tilt: null, beta0: null };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down && (k === 'k' || k === ' ' || k === 'enter' || k === 'j')) { input.press = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  const vert = me?.axis === 'y';
  if (human) {
    const tc = MAZE_TEAM[me.team];
    pad.innerHTML = `<div class="maze-pad">
      <div class="mrole" style="border-color:${tc.color}"><b>${vert ? '↑↓' : '←→'}</b><span>너는 <b>${vert ? '앞뒤' : '좌우'}</b> 담당<br><small>${NAMES[mate.kind]}(컴퓨터)가 ${vert ? '좌우' : '앞뒤'} 담당</small></span></div>
      <div class="mbar ${vert ? 'v' : 'h'}"><div class="mknob"></div></div>
      <div class="mside">
        <div class="mgauge"><span>나</span><div><i class="me"></i></div><span>${NAMES[mate.kind]}</span><div><i class="mt"></i></div></div>
        <button class="cpush mpress" style="background:${COLOR[human]}">냥!<small style="color:#fff">같이 누르면 톡!</small></button>
        <button class="sub mtilt">📱 기울기로 하기</button>
      </div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${tc.color}">${tc.name}</b> · 막대를 끌거나 휴대폰을 세로로 들고 기울이기 · 키보드: ${vert ? '↑↓' : '←→'}, K = 냥!</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 짝지어 쟁반을 기울여요</p>`;
  const bar = pad.querySelector('.mbar'), knob = pad.querySelector('.mknob');
  const gMe = pad.querySelector('.mgauge .me'), gMt = pad.querySelector('.mgauge .mt');
  let barId = null;
  const barMove = (e) => {
    const r = bar.getBoundingClientRect();
    input.bar = vert ? -(((e.clientY - r.top) / r.height) * 2 - 1) : ((e.clientX - r.left) / r.width) * 2 - 1;
    input.bar = Math.max(-1, Math.min(1, input.bar));
  };
  if (bar) {
    bar.addEventListener('pointerdown', (e) => { barId = e.pointerId; try { bar.setPointerCapture(e.pointerId); } catch {} barMove(e); e.preventDefault(); });
    bar.addEventListener('pointermove', (e) => { if (e.pointerId === barId) barMove(e); });
    const end = (e) => { if (e.pointerId === barId) { barId = null; input.bar = 0; } };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    const btn = pad.querySelector('.mpress');
    btn.addEventListener('pointerdown', (e) => { input.press = true; e.preventDefault(); });
    // 기울기 센서: 아이폰은 허락 버튼이 필요해서 버튼을 눌러 켬. 켤 때의 앞뒤 각도를 0으로 삼음
    const tb = pad.querySelector('.mtilt');
    tb.addEventListener('click', async () => {
      if (input.tilt !== null) { input.tilt = null; input.beta0 = null; tb.textContent = '📱 기울기로 하기'; tb.classList.remove('on'); return; }
      try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0; } } catch { tb.textContent = '기울기를 못 켰어요'; return; }
      input.tilt = 0; tb.textContent = '📱 기울기 켜짐 (끄기)'; tb.classList.add('on');
    });
  }
  const onOrient = (ev) => {
    if (input.tilt === null || ev.beta == null) return;
    if (vert) { if (input.beta0 === null) input.beta0 = ev.beta; input.tilt = Math.max(-1, Math.min(1, -(ev.beta - input.beta0) / 22)); }
    else input.tilt = Math.max(-1, Math.min(1, (ev.gamma || 0) / 25));
  };
  addEventListener('deviceorientation', onOrient);
  const myAxis = () => {
    let v = input.tilt !== null ? input.tilt : input.bar;
    if (!vert) { if (keys.has('arrowleft') || keys.has('a')) v = -1; if (keys.has('arrowright') || keys.has('d')) v = 1; }
    else { if (keys.has('arrowdown') || keys.has('s')) v = -1; if (keys.has('arrowup') || keys.has('w')) v = 1; }
    return v;
  };
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, hopFlash = [-9, -9];
  const hudHTML = () => {
    const t = M.S.t, left = Math.max(0, M.S.dur - t), nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">기울여!</div>` : '';
    const bars = [0, 1].map((ti) => `<span class="mprog" style="border-color:${MAZE_TEAM[ti].color}"><em style="width:${M.result().score[ti]}%;background:${MAZE_TEAM[ti].color}"></em></span>`).join('');
    const list = [0, 1].map((ti) => `<span style="border-color:${MAZE_TEAM[ti].color}">${teams[ti].map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''} <b>${P[k].axis === 'x' ? '←→' : '↑↓'}</b>`).join(' ')}</span>`).join('');
    let end = '';
    if (phase === 'end') {
      const r = M.result();
      end = `<div class="cend"><div style="color:${MAZE_TEAM[r.winnerTeam].color}">${MAZE_TEAM[r.winnerTeam].name} 승리! ${r.finished[r.winnerTeam] ? '생선 도착' : `${r.score[0]}% : ${r.score[1]}%`}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${AXIS[r.axis[k]]} · 정확도 ${r.goals[k]}%${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}</div>`;
    }
    // 쟁반 위 짧은 글자(톡! 퐁당 등)
    const tl = toasts.filter((o) => nowMs - o.at < 1100).map((o) => {
      const v = W(TRAY_X[o.team], 0.62, 0.3).project(cam);
      return `<div class="mtoast" style="left:${(v.x * 0.5 + 0.5) * 100}%;top:${(0.5 - v.y * 0.5) * 100 - ((nowMs - o.at) / 1100) * 6}%;color:${o.color}">${o.text}</div>`;
    }).join('');
    return `<div class="ctop"><b>털뭉치 미로 쟁반</b><span class="mbars">${bars}</span><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${tl}${big}${end}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); let dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      if (phase === 'go') {
        acc += dt;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) inputs[k] = k === human ? { t: myAxis(), press: input.press } : mazeBot(M, k, mem[k]);
          input.press = false;
          M.step(1 / 60, inputs);
          for (const e of M.S.events) {
            const b = M.S.trays[e.team ?? 0].ball;
            if (e.type === 'press') pressFx[e.who] = nowMs;
            if (e.type === 'hop') { ring(e.team, b.x, b.y, 0.03, 0.16, '#fffdf6', 0.35); toast(e.team, '톡!'); hopFlash[e.team] = nowMs; }
            if (e.type === 'land') burst(e.team, e.x, e.y, 0.02, '#f4e6c8', 4, 0.012, 0.15);
            if (e.type === 'fall') { burst(e.team, e.x, e.y, 0.02, '#3a2a1e', 8, 0.015, 0.2); toast(e.team, '퐁당…', '#9ab4ff'); if (me && e.team === me.team) shakeT = M.S.t; }
            if (e.type === 'respawn') ring(e.team, e.x, e.y, 0.02, 0.12, '#ffe27a', 0.4);
            if (e.type === 'check') { const c = CHECKS[e.n]; burst(e.team, c.x, c.y, 0.03, '#f6c84b', 10, 0.015, 0.25); toast(e.team, '확인 지점!', '#ffe27a'); }
            if (e.type === 'bump') burst(e.team, b.x, b.y, 0.03, '#ffffff', 3, 0.01, 0.12);
            if (e.type === 'goal') { burst(e.team, GOAL.x, GOAL.y, 0.05, MAZE_TEAM[e.team].color, 16, 0.02, 0.4); burst(e.team, GOAL.x, GOAL.y, 0.05, '#ffe27a', 10, 0.018, 0.35); toast(e.team, '생선 도착!', '#ffe27a'); shakeT = M.S.t; }
          }
          M.S.events.length = 0;
          if (M.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 쟁반 기울기 + 털뭉치
      for (const tr of M.S.trays) {
        const o = trays[tr.team].tray, b = tr.ball, ball = balls[tr.team];
        o.rotation.set(-tr.ty * MAX_ANG, 0, -tr.tx * MAX_ANG);
        const hq = (M.S.t - tr.hopT) / MAZE.HOP_T;
        const lift = hq >= 0 && hq < 1 ? 4 * 0.09 * hq * (1 - hq) : 0;
        if (tr.fallT >= 0) {
          const q = clamp01((M.S.t - tr.fallT) / (MAZE.FALL_T * 0.45));
          ball.position.copy(W(b.hx, b.hy, MAZE.BALL_R * (1 - q * 1.6))); ball.scale.setScalar(1 - q * 0.6); ball.visible = q < 1;
        } else {
          ball.visible = true; ball.scale.setScalar(1);
          ball.position.copy(W(b.x, b.y, MAZE.BALL_R + lift));
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > 0.005) { ball.rotation.y = Math.atan2(b.vx, -b.vy) + Math.PI / 2; ball.rotateZ(-(ball.userData.spin = (ball.userData.spin || 0) + sp * dt / MAZE.BALL_R)); }
        }
        const f = o.userData.fish; f.rotation.y = Math.sin(nowMs / 300) * 0.3; f.position.y = 0.03 + (tr.done >= 0 ? 0.04 * Math.abs(Math.sin(nowMs / 120)) : 0);
        // 톡! 할 때 쟁반이 살짝 튐
        const hf = (nowMs - hopFlash[tr.team]) / 250; trays[tr.team].holder.position.y = hf >= 0 && hf < 1 ? 0.03 * Math.sin(hf * Math.PI) : 0;
      }
      // 고양이: 맡은 쪽으로 몸을 기울임
      for (const p of M.S.players) {
        const c = cats[p.kind], o = c.object, sp = c.spot;
        o.position.copy(W(sp.x, sp.y, 0));
        o.rotation.set(0, Math.atan2(Math.cos(sp.face), -Math.sin(sp.face)), 0);
        o.rotateZ(-p.inp * 0.18);
        o.scale.setScalar(S);
        const tt = M.S.t + kinds.indexOf(p.kind) * 0.3, pt = (nowMs - (pressFx[p.kind] ?? -1e9)) / 1000;
        const mix = pt < 0.3 ? [['Punch_Jab', pt * 1.8, 1]] : Math.abs(p.inp) > 0.3 ? [['Walk_Loop', tt * 0.9, 0.35], ['Idle_Loop', tt, 0.65]] : [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(M.S.t, 1);
        if (c.mark) c.mark.position.copy(W(sp.x, sp.y, 0.5 + 0.02 * Math.sin(nowMs / 150)));
      }
      // 휴대폰 화면: 내 막대·두 사람 기울기
      if (knob) { const v = myAxis(); knob.style[vert ? 'top' : 'left'] = `${(vert ? (1 - v) : (1 + v)) * 50}%`; }
      if (gMe) { const w = (v) => `left:${50 + Math.min(0, v) * 50}%;width:${Math.abs(v) * 50}%`; gMe.style.cssText = w(me.inp); gMt.style.cssText = w(mate.inp); }
      if (me && mate.press > 0 && M.S.t - mate.press < MAZE.HOP_WIN) pad.querySelector('.mpress')?.classList.add('flash'); else pad.querySelector('.mpress')?.classList.remove('flash');
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (M.S.t - f.t0) / f.dur; if (q >= 1) { f.parent.remove(f.mesh); fx.splice(i, 1); } else f.update(q, M.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (M.S.t - shakeT) / 0.35));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) { cleanup(); resolve(M.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__maze = { M, cats, input };
  });
}

/** 미로 쟁반 전용 모양 (CAVE_CSS 위에 덧붙임) */
export const MAZE_CSS = `
.cave-hud .mbars{display:flex;gap:6px}
.cave-hud .mprog{display:inline-block;width:70px;height:12px;border:2px solid;background:rgba(0,0,0,.5);position:relative}
.cave-hud .mprog em{position:absolute;left:0;top:0;bottom:0}
.cave-hud .hteams span{border:2px solid}
.cave-hud .mtoast{position:absolute;transform:translate(-50%,-100%);font-size:18px;font-weight:700;white-space:nowrap;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33}
.maze-pad{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto 1fr auto;gap:8px;height:100%;min-height:210px}
.maze-pad .mrole{grid-column:1/3;display:flex;align-items:center;gap:10px;border:3px solid;background:#1d1c24;padding:4px 10px;font-size:15px}
.maze-pad .mrole>b{font-size:30px}
.maze-pad .mrole small{color:#b9b4c6;font-size:11px}
.maze-pad .mbar{position:relative;background:#1d1c24;border:3px solid #11131a;touch-action:none;align-self:center;justify-self:center}
.maze-pad .mbar.h{width:100%;height:64px}
.maze-pad .mbar.v{width:64px;height:100%;min-height:130px}
.maze-pad .mbar::after{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#4a4b55}
.maze-pad .mknob{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px;background:#fffdf6;border:3px solid #11131a}
.maze-pad .mside{display:grid;gap:6px;align-content:center;width:120px}
.maze-pad .mgauge{display:grid;grid-template-columns:auto 1fr;gap:3px 5px;align-items:center;font-size:10px;color:#b9b4c6}
.maze-pad .mgauge div{height:8px;background:#11131a;position:relative}
.maze-pad .mgauge i{position:absolute;top:0;bottom:0;background:#ffe27a}
.maze-pad .mgauge i.mt{background:#9ab4ff}
#pad .maze-pad .mpress{height:74px;color:#fff;font-size:20px;font-weight:700;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33;touch-action:none}
#pad .maze-pad .mpress small{font-size:10px}
#pad .maze-pad .mpress.flash{outline:4px solid #ffe27a}
#pad .maze-pad .mtilt{font-size:11px;min-height:34px;padding:4px}
.maze-pad .chint{grid-column:1/3;margin:0;font-size:11px;color:#8f8a9c}
`;
