// 2대2 미니게임 "털뭉치 하키" 화면 (2026-12-06 첫 판)
// 규칙은 game/hockey-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! 꾹 눌렀다 떼기 / 키보드) + 컴퓨터 고양이.
// runHockeyGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 결과(이긴 팀·진 팀 고양이, 골, MVP)를 돌려줌.
// 그림은 첫 판: 코드로 만든 풀밭 경기장 + 낮은 나무 울타리 + 상자 골대 + 털실 뭉치, 낮은 해상도로 픽셀 느낌.
import * as THREE from 'three';
import { createMotion } from './game/motion.js';
import { makeFeltDoll } from './felt-doll.js';
import { createHockey, hockeyBot, HOCKEY } from './game/hockey-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const TEAM = [{ name: '파랑 팀', color: '#4f8fe0' }, { name: '빨강 팀', color: '#e0584f' }];
const PITCH = THREE.MathUtils.degToRad(40);
/** 경기장 좌표(x 오른쪽, y 뒤쪽) → 화면 3D 좌표 */
const W = (x, y, h = 0) => V(x, h, -y);

/** 풀밭 그림: 큰 색 무리 + 풀잎 점 + 가운데 선·원 (64칸 = 1m) */
function grassTexture() {
  const PX = 64, w = Math.round(HOCKEY.W * PX), h = Math.round(HOCKEY.H * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#7fae4f'; g.fillRect(0, 0, w, h);
  // 줄무늬 잔디(깎은 자국)
  for (let i = 0; i < 8; i++) if (i % 2) { g.fillStyle = '#87b655'; g.fillRect(Math.round(i * w / 8), 0, Math.ceil(w / 8), h); }
  const cols = ['#6f9d45', '#93c25e', '#a3cc68', '#628f3e'];
  for (let i = 0; i < 900; i++) { g.fillStyle = cols[i % 4]; const x = rnd() * w | 0, y = rnd() * h | 0; g.fillRect(x, y, 1, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? '#f4f0d8' : '#f6c84b'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }   // 작은 꽃
  g.fillStyle = 'rgba(255,253,240,.75)';
  g.fillRect(w / 2 - 1, 0, 2, h);
  const R = 0.32 * PX;
  for (let a = 0; a < 200; a++) { const t = (a / 200) * Math.PI * 2; g.fillRect(Math.round(w / 2 + Math.cos(t) * R), Math.round(h / 2 + Math.sin(t) * R), 2, 2); }
  // 골대 앞 반원
  for (const sx of [0, w]) for (let a = 0; a < 120; a++) { const t = (a / 120) * Math.PI - Math.PI / 2; g.fillRect(Math.round(sx + (sx ? -1 : 1) * Math.cos(t) * R * 1.3), Math.round(h / 2 + Math.sin(t) * R * 1.3), 2, 2); }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 털실 뭉치: 공 + 감긴 실 고리 몇 개 */
function makeBall() {
  const g = new THREE.Group();
  const r = HOCKEY.BALL_R;
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: '#d9534f', roughness: 1, flatShading: true })));
  const yarn = new THREE.MeshStandardMaterial({ color: '#f08a7e', roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.12, 4, 14), yarn);
    t.rotation.set(i * 1.1, i * 0.7, i * 0.4); g.add(t);
  }
  // 풀린 실 꼬리
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.1, r * 0.1, r * 1.6, 4), yarn);
  tail.position.set(r * 0.9, -r * 0.5, 0); tail.rotation.z = 1.2; g.add(tail);
  return g;
}

/** 상자 골대: 경기장 끝에 옆으로 누운 종이 상자(입구가 경기장 쪽) */
function makeGoal(side) {
  const g = new THREE.Group();
  const card = new THREE.MeshStandardMaterial({ color: '#c99a5e', roughness: 1, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: '#5a3f22', roughness: 1 });
  const D = 0.32, Wd = HOCKEY.GOAL_W + 0.06, Ht = 0.26, T = 0.02;
  const box = (w, h, d, x, y, z, m = card) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(D, T, Wd, side * D / 2, Ht, 0);                       // 뚜껑
  box(T, Ht, Wd, side * D, Ht / 2, 0);                      // 뒤판
  box(D, Ht, T, side * D / 2, Ht / 2, Wd / 2);              // 옆판
  box(D, Ht, T, side * D / 2, Ht / 2, -Wd / 2);
  box(D, 0.005, Wd, side * D / 2, 0.003, 0, dark);          // 상자 안 그늘
  // 열린 뚜껑 날개(위로 젖혀짐)
  const flap = box(0.12, T, Wd, 0, 0, 0); flap.position.set(-side * 0.0, Ht + 0.05, 0); flap.rotation.z = side * 0.9;
  g.position.copy(W(side * HOCKEY.W / 2, 0, 0));
  return g;
}

/** 낮은 나무 울타리(골대 입구 자리는 비움) */
function makeFence() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 1, flatShading: true });
  const post = new THREE.MeshStandardMaterial({ color: '#7c5229', roughness: 1, flatShading: true });
  const hw = HOCKEY.W / 2, hh = HOCKEY.H / 2, H = 0.1, T = 0.05;
  const plank = (len, x, y, rotY) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, H, T), wood); m.position.copy(W(x, y, H / 2)); m.rotation.y = rotY; g.add(m); };
  plank(HOCKEY.W + T * 2, 0, hh + T / 2, 0); plank(HOCKEY.W + T * 2, 0, -hh - T / 2, 0);
  const side = (hh - HOCKEY.GOAL_W / 2);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) plank(side, sx * (hw + T / 2), sy * (HOCKEY.GOAL_W / 2 + side / 2), Math.PI / 2);
  for (let i = 0; i <= 8; i++) for (const sy of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, H * 1.5, 0.06), post); m.position.copy(W(-hw + (i / 8) * HOCKEY.W, sy * (hh + T / 2), H * 0.75)); g.add(m); }
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[a,b],[c,d]] 고양이 이름), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<{winnerTeam, score, win, lose, mvp, goals}>}
 */
export async function runHockeyGame({ host, pad, teams, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const H = createHockey(teams, { seed, dur: quick ? 25 : HOCKEY.DUR });
  const kinds = H.S.players.map((p) => p.kind);
  const teamOf = Object.fromEntries(H.S.players.map((p) => [p.kind, p.team]));
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#4d7a3a;z-index:5';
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
  scene.background = new THREE.Color('#4d7a3a');
  // 경기장 밖 풀밭(어두운 색) + 경기장
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ color: '#5c8a40', roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.01; outer.receiveShadow = true; scene.add(outer);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(HOCKEY.W, HOCKEY.H), new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  const fence = makeFence(); fence.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(fence);
  const goals = [makeGoal(-1), makeGoal(1)];
  goals.forEach((gl, i) => { gl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(gl); });
  // 골대 앞 팀 색 깃발
  for (const side of [-1, 1]) {
    const team = side < 0 ? 0 : 1;   // 왼쪽 골대 = 팀 0이 지킴
    for (const sy of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4), new THREE.MeshStandardMaterial({ color: '#fffdf6' }));
      pole.position.copy(W(side * (HOCKEY.W / 2 + 0.02), sy * (HOCKEY.GOAL_W / 2 + 0.04), 0.17)); scene.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshStandardMaterial({ color: TEAM[team].color, side: THREE.DoubleSide }));
      fl.position.copy(W(side * (HOCKEY.W / 2 + 0.02) - side * 0.05, sy * (HOCKEY.GOAL_W / 2 + 0.04), 0.3)); scene.add(fl);
    }
  }
  scene.add(new THREE.HemisphereLight('#dff2ff', '#4a6a30', 1.0));
  const sun = new THREE.DirectionalLight('#fff1d0', 1.6); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
  scene.add(sun);
  const ballObj = makeBall(); ballObj.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(ballObj);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(2.35, 4.0 / asp);   // 경기장 가로(+골대)가 다 들어오게
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH));
    const n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.04, 0.12 + Math.sin(n / 17) * shake * 0.04, 0);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(c.object);
    // 발밑 팀 색 고리 + 내 고양이는 화살표
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.135, 20), new THREE.MeshBasicMaterial({ color: TEAM[teamOf[k]].color, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    // 힘 모으기 막대(내 고양이만)
    cats[k] = { ...c, ring, mark };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = 0.8 + Math.random() * 0.8;
      fx.push({ mesh: m, t0: H.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ring(x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.01)); scene.add(m);
    fx.push({ mesh: m, t0: H.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  let shakeT = -9, goalBanner = null, ballSpin = 0;
  // ---------- 조작 ----------
  // 냥! = 꾹 누르면 힘이 모이고(0.8초에 가득), 떼는 순간 슛/밀치기. 휴대폰을 흔들어도 힘이 모임
  const input = { x: 0, y: 0, holding: false, holdT: 0, shake: 0, fire: false, charge: 0 };
  const keys = new Set();
  const press = () => { if (!input.holding) { input.holding = true; input.holdT = 0; } };
  const release = () => { if (input.holding) { input.holding = false; input.fire = true; input.charge = Math.min(1, input.holdT / 0.8 + input.shake); input.shake = 0; } };
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (k === 'k' || k === 'j' || k === ' ' || k === 'enter') { down ? press() : release(); e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    const tc = TEAM[teamOf[human]];
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cpush" style="background:${COLOR[human]}">냥!<small style="color:#fff">꾹→떼기</small></button><div class="hcharge"><div></div></div></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${tc.color}">${tc.name}</b> (${teamOf[human] === 0 ? '오른쪽' : '왼쪽'} 상자에 넣기) · 키보드: 방향키, K 꾹 눌렀다 떼기</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), chargeBar = pad.querySelector('.hcharge div');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    const btn = pad.querySelector('.cpush');
    btn.addEventListener('pointerdown', (e) => { try { btn.setPointerCapture(e.pointerId); } catch {} press(); e.preventDefault(); });
    btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
  }
  // 휴대폰 흔들기 → 힘 모으기 (센서가 되는 기기에서만, 감도는 pad.js 흔들기와 같은 식)
  const mo = createMotion();
  const onMotion = (ev) => { const r = mo.read(ev); if (!r) return; const mag = r.mag; if (mag > 2) input.shake = Math.min(1, input.shake + ((mag - 2) / 18) * 0.05); };
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = H.S.t, left = H.S.ot ? Math.max(0, H.S.otEnd - t) : Math.max(0, H.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">시작!</div>`
      : goalBanner && performance.now() - goalBanner.at < 1500 ? `<div class="cbig" style="color:${TEAM[goalBanner.team].color}">골!${goalBanner.who ? `<div style="font-size:18px">${NAMES[goalBanner.who]}</div>` : ''}</div>`
      : H.S.ot && t - (H.S.otStart ?? t) < 1.5 ? `<div class="cbig">연장! 먼저 넣는 팀 승리</div>` : '';
    const score = `<span class="hscore"><b style="color:${TEAM[0].color}">${H.S.score[0]}</b> : <b style="color:${TEAM[1].color}">${H.S.score[1]}</b></span>`;
    const list = [0, 1].map((ti) => `<span style="border-color:${TEAM[ti].color}">${teams[ti].map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''}`).join(' ')}</span>`).join('');
    let end = '';
    if (phase === 'end') {
      const r = H.result();
      end = `<div class="cend"><div style="color:${TEAM[r.winnerTeam].color}">${TEAM[r.winnerTeam].name} 승리! ${r.score[0]} : ${r.score[1]}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · 골 ${r.goals[k]}${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}</div>`;
    }
    return `<div class="ctop"><b>털뭉치 하키</b>${score}<span class="ctime">${H.S.ot ? '연장 ' : ''}${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); let dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      if (input.holding) input.holdT += dt;
      if (chargeBar) chargeBar.style.width = `${Math.round(100 * Math.min(1, (input.holding ? input.holdT / 0.8 : 0) + input.shake))}%`;
      if (phase === 'go') {
        acc += dt;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) {
            if (k === human) {
              let x = sx, y = sy;
              if (keys.has('arrowleft') || keys.has('a')) x = -1; if (keys.has('arrowright') || keys.has('d')) x = 1;
              if (keys.has('arrowup') || keys.has('w')) y = 1; if (keys.has('arrowdown') || keys.has('s')) y = -1;
              inputs[k] = { x, y, push: input.fire, charge: input.charge }; input.fire = false;
            } else inputs[k] = hockeyBot(H, k, mem[k]);
          }
          const wasOT = H.S.ot;
          H.step(1 / 60, inputs);
          if (!wasOT && H.S.ot) H.S.otStart = H.S.t;
          const b = H.S.ball;
          for (const e of H.S.events) {
            if (e.type === 'shot') { ring(b.x, b.y, 0.05, 0.25 + 0.2 * e.power, '#fffdf6', 0.35); if (e.power > 0.6) shakeT = H.S.t - 0.25; }
            if (e.type === 'pushHit') { const p = H.S.players.find((q) => q.kind === e.target); burst(p.x, p.y, 0.25, '#ffffff', 6, 0.02, 0.25); }
            if (e.type === 'goal') {
              const gx = e.team === 0 ? HOCKEY.W / 2 : -HOCKEY.W / 2;
              burst(gx, 0, 0.2, TEAM[e.team].color, 16, 0.03, 0.6); burst(gx, 0, 0.2, '#ffe27a', 10, 0.025, 0.5);
              shakeT = H.S.t; goalBanner = { team: e.team, who: e.who, at: nowMs };
              goals[e.team === 0 ? 1 : 0].scale.set(1.08, 1.15, 1.08); goals[e.team === 0 ? 1 : 0].userData.pop = nowMs;
            }
            if (e.type === 'unstick' || e.type === 'scramble') burst(b.x, b.y, 0.05, '#e8e2c8', 5, 0.02, 0.2);
          }
          H.S.events.length = 0;
          if (H.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 골대 출렁임 되돌리기
      for (const gl of goals) if (gl.userData.pop) { const q = clamp01((nowMs - gl.userData.pop) / 400); const s = 1 + 0.12 * (1 - q) * Math.cos(q * 9); gl.scale.set(s, 2 - s, s); if (q >= 1) { gl.scale.set(1, 1, 1); gl.userData.pop = 0; } }
      // 고양이 그리기
      for (const p of H.S.players) {
        const c = cats[p.kind], o = c.object;
        o.position.copy(W(p.x, p.y, 0));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        o.scale.setScalar(S);
        const sp = Math.hypot(p.vx, p.vy), tt = H.S.t + kinds.indexOf(p.kind) * 0.3;
        let mix;
        if (p.stun > 0.05) mix = [['Hit_Knockback', 0.15 + (0.3 - p.stun) * 0.8, 1]];
        else if (H.S.t - p.kickT < 0.3) mix = [['Punch_Jab', (H.S.t - p.kickT) * 1.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(H.S.t, 1);
        c.ring.position.copy(W(p.x, p.y, 0.006));
        if (c.mark) c.mark.position.copy(W(p.x, p.y, 0.5 + 0.02 * Math.sin(nowMs / 150)));
      }
      // 털뭉치: 굴러간 거리만큼 회전
      const b = H.S.ball, bs = Math.hypot(b.vx, b.vy);
      ballSpin += bs * dt / HOCKEY.BALL_R;
      ballObj.position.copy(W(b.x, b.y, HOCKEY.BALL_R));
      if (bs > 0.01) ballObj.rotation.set(0, Math.atan2(b.vx, -b.vy) + Math.PI / 2, 0), ballObj.rotateZ(-ballSpin);
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (H.S.t - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, H.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (H.S.t - shakeT) / 0.4));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) {
        cleanup();
        resolve(H.result());
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('devicemotion', onMotion);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__hockey = { H, cats, input };
  });
}

/** 하키 전용 추가 모양 (CAVE_CSS 위에 덧붙임) */
export const HOCKEY_CSS = `
.cave-hud .hscore{font-size:24px;font-weight:700;background:rgba(0,0,0,.55);padding:0 10px;text-shadow:2px 0 #000,-2px 0 #000,0 2px #000,0 -2px #000}
.cave-hud .hteams span{border:2px solid}
.cave-pad .hcharge{height:12px;border:3px solid #11131a;background:#11131a}
.cave-pad .hcharge div{height:100%;width:0;background:#ffe27a}
#pad .cave-pad .cbtns .cpush{height:110px}
#pad .cave-pad .cbtns .cpush small{font-size:11px}
`;
