// 1대3 왕 사냥 미니게임 "덤불 숨바꼭질" 화면 (2026-12-06 첫 판)
// 규칙은 game/hide-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! / 키보드) + 컴퓨터 고양이.
// 왕(생쥐 옷, 작고 빠름)은 덤불 안에 들어가면 TV에서 사라짐. 사냥꾼은 냥!으로 앞을 뒤짐.
// 진짜 TV + 휴대폰에서는 왕 휴대폰에만 왕 위치가 보이고, 사냥꾼 휴대폰은 가까울수록 진동. 혼자 시험(한 화면)에서는
// 내가 왕이면 숨은 내 자리를 반투명 표시로 보여 주고, 내가 사냥꾼이면 가까움 막대 + 휴대폰 진동(되는 기기만)으로 알려 줌.
// runHideGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 결과(왕 승리 여부, 사냥꾼 찾은 순)를 돌려줌.
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { createHide, hideBot, HIDE, BUSHES, ROCKS } from './game/hide-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const GOLD = '#f6c84b', HUNT = '#7fd0c8', LEAF = ['#3f7a34', '#4f8f3c', '#5f9e45', '#356b2e'];
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);

/** 정원 바닥: 풀 + 디딤돌 길 + 꽃 */
function gardenTexture() {
  const PX = 64, w = Math.round(HIDE.W * PX), h = Math.round(HIDE.H * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 13; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#8ab45a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? '#7ea852' : '#97c066'; const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 16; g.beginPath(); for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); g.lineTo(Math.round(x + Math.cos(t) * rr), Math.round(y + Math.sin(t) * rr)); } g.fill(); }
  // 디딤돌 (8자 길)
  for (let a = 0; a < 26; a++) { const t = (a / 26) * Math.PI * 2; const x = w / 2 + Math.sin(t) * w * 0.3, y = h / 2 + Math.sin(t * 2) * h * 0.22; g.fillStyle = '#cfc6b0'; g.fillRect(Math.round(x) - 3, Math.round(y) - 2, 6, 4); g.fillStyle = '#a99f88'; g.fillRect(Math.round(x) - 3, Math.round(y) + 2, 6, 1); }
  const cols = ['#76a04a', '#a6cc70', '#6b9443'];
  for (let i = 0; i < 1000; i++) { g.fillStyle = cols[i % 3]; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 2); }
  for (let i = 0; i < 60; i++) { g.fillStyle = ['#f4f0d8', '#f6c84b', '#e58fa8'][i % 3]; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function makeFence() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 1, flatShading: true });
  const post = new THREE.MeshStandardMaterial({ color: '#7c5229', roughness: 1, flatShading: true });
  const hw = HIDE.W / 2, hh = HIDE.H / 2, H = 0.1, T = 0.05;
  const plank = (len, x, y, rotY) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, H, T), wood); m.position.copy(W(x, y, H / 2)); m.rotation.y = rotY; g.add(m); };
  plank(HIDE.W + T * 2, 0, hh + T / 2, 0); plank(HIDE.W + T * 2, 0, -hh - T / 2, 0);
  plank(HIDE.H, -hw - T / 2, 0, Math.PI / 2); plank(HIDE.H, hw + T / 2, 0, Math.PI / 2);
  for (let i = 0; i <= 8; i++) for (const sy of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, H * 1.5, 0.06), post); m.position.copy(W(-hw + (i / 8) * HIDE.W, sy * (hh + T / 2), H * 0.75)); g.add(m); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 덤불 하나(동그라미 하나): 잎 덩어리 여러 개 + 꽃 몇 송이. 바스락 때 흔들림 */
function makeBush(b, i) {
  const g = new THREE.Group();
  let s = 31 + i * 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = Math.round(5 + b.r * 14);
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * b.r * 0.7, sz = b.r * (0.35 + rnd() * 0.25);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(sz, 0), new THREE.MeshStandardMaterial({ color: LEAF[k % 4], roughness: 1, flatShading: true }));
    m.position.set(Math.cos(a) * rr, sz * 0.7 + rnd() * 0.12, Math.sin(a) * rr); m.rotation.set(rnd() * 3, rnd() * 3, 0);
    g.add(m);
  }
  for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.02, 0), new THREE.MeshBasicMaterial({ color: k % 2 ? '#f29bb8' : '#fffdf6' })); const a = rnd() * 6.28; f.position.set(Math.cos(a) * b.r * 0.55, b.r * 0.75, Math.sin(a) * b.r * 0.55); g.add(f); }
  g.position.copy(W(b.x, b.y, 0));
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function makeRock(o) {
  const g = new THREE.Group();
  if (o.kind === 'rock') { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(o.r * 1.05, 0), new THREE.MeshStandardMaterial({ color: '#9a978c', roughness: 1, flatShading: true })); m.scale.set(1, 0.7, 1); m.position.y = o.r * 0.6; g.add(m); }
  else {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.95, o.r * 0.7, o.r * 1.4, 10), new THREE.MeshStandardMaterial({ color: '#c0613f', roughness: 1, flatShading: true })); pot.position.y = o.r * 0.7; g.add(pot);
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(o.r * 0.6, 0), new THREE.MeshStandardMaterial({ color: '#e3b04b', roughness: 1, flatShading: true })); f.position.y = o.r * 1.6; g.add(f);
  }
  g.position.copy(W(o.x, o.y, 0));
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 생쥐 옷(임시): 큰 동그란 귀 둘 + 가는 꼬리. 사용자가 나중에 모델링한 옷으로 바꿀 자리 */
function makeMouseCostume() {
  const g = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: '#a7a7b0', roughness: 1, flatShading: true });
  const pink = new THREE.MeshStandardMaterial({ color: '#f2a7b8', roughness: 1, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 14), grey); ear.rotation.x = Math.PI / 2; ear.position.set(s * 0.085, 0.07, 0); g.add(ear);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), pink); inner.position.set(s * 0.085, 0.07, 0.009); g.add(inner);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 4, 10, Math.PI * 1.2), pink); tail.position.set(0, -0.28, -0.16); tail.rotation.set(0, Math.PI / 2, 0.4); g.add(tail);
  g.userData.tail = tail;
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, king(왕 고양이), hunters(사냥꾼 3마리), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<{kingWin, king, hunters, tags, total}>}
 */
export async function runHideGame({ host, pad, king, hunters, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const G = createHide(king, hunters, { seed, dur: quick ? 25 : HIDE.DUR });
  const kinds = G.S.players.map((p) => p.kind);
  const isKing = (k) => k === king;
  const amKing = human && isKing(human);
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
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ color: '#5c8a40', roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.01; outer.receiveShadow = true; scene.add(outer);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(HIDE.W, HIDE.H), new THREE.MeshStandardMaterial({ map: gardenTexture(), roughness: 1 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  scene.add(makeFence());
  const bushObjs = BUSHES.map((b, i) => { const g = makeBush(b, i); scene.add(g); return g; });
  for (const o of ROCKS) scene.add(makeRock(o));
  scene.add(new THREE.HemisphereLight('#dff2ff', '#4a6a30', 1.0));
  const sun = new THREE.DirectionalLight('#fff1d0', 1.6); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 0.5, far: 15 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002;
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(2.65, (HIDE.W + 0.35) / asp);   // 정원이 화면 가로에 꽉 차게
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH));
    const n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.04, 0.16 + Math.sin(n / 17) * shake * 0.04, 0);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(isKing(k) ? 0.07 : 0.1, isKing(k) ? 0.095 : 0.135, 20), new THREE.MeshBasicMaterial({ color: isKing(k) ? GOLD : HUNT, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    const costume = isKing(k) ? makeMouseCostume() : null;
    if (costume) scene.add(costume);
    cats[k] = { ...c, ring, mark, costume };
  }
  // 화들짝 느낌표
  const bang = new THREE.Group();
  { const m = new THREE.MeshBasicMaterial({ color: '#ffe27a' });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.035), m); bar.position.y = 0.09; bang.add(bar);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), m); bang.add(dot);
    bang.visible = false; scene.add(bang); }
  // 내가 왕일 때 숨은 내 자리 표시(반투명 생쥐 머리)
  const ghost = new THREE.Group();
  { const m = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.5, depthTest: false });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), m); ghost.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), m); e.position.set(s * 0.06, 0.06, 0); ghost.add(e); }
    ghost.renderOrder = 6; ghost.traverse((o) => { o.renderOrder = 6; }); ghost.visible = false; scene.add(ghost); }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  const KSCALE = HIDE.KING_R / HIDE.R;   // 왕은 작음
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = 0.8 + Math.random() * 0.8;
      fx.push({ mesh: m, t0: G.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5, op = 1) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.02)); scene.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = (1 - q) * op; } });
  }
  function smoke(x, y) {
    const mat = new THREE.MeshStandardMaterial({ color: '#e8e6df', roughness: 1, flatShading: true, transparent: true });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + Math.random() * 0.05, 0), mat.clone()); scene.add(m);
      const a = Math.random() * 6.28, r = Math.random() * 0.2;
      fx.push({ mesh: m, t0: G.S.t, dur: 1.2, update: (q) => { m.position.copy(W(x + Math.cos(a) * r * (1 + q), y + Math.sin(a) * r * (1 + q), 0.1 + q * 0.3)); m.scale.setScalar(1 + q * 1.5); m.material.opacity = 1 - q; } });
    }
  }
  const wobble = new Map();   // 덤불 번호 → 흔들림 시작 시각
  let shakeT = -9, popText = null;
  const pop = (text, ms = 1100) => { popText = { text, at: performance.now(), ms }; };
  // ---------- 조작 ----------
  const input = { fire: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if ((k === 'k' || k === 'j' || k === ' ' || k === 'enter') && down) { input.fire = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns">${amKing ? '<p class="chint" style="max-width:120px">🐭 덤불에 숨기! 10초마다 찍 소리가 나면 있는 덤불이 흔들려요</p>' : `<button class="cpush" style="background:${COLOR[human]}">냥!<small style="color:#fff">뒤지기</small></button><div class="hcharge" title="가까움"><div></div></div>`}</div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${amKing ? GOLD : HUNT}">${amKing ? '👑 생쥐 왕: 덤불에 숨기' : `사냥꾼: 왕을 ${HIDE.FINDS}번 찾기 · 막대가 찰수록 가까움`}</b> · 키보드: 방향키${amKing ? '' : ', K'}</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), btn = pad.querySelector('.cpush'), nearBar = pad.querySelector('.hcharge div');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch {} stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  }
  if (btn) btn.addEventListener('pointerdown', (e) => { input.fire = true; e.preventDefault(); });
  let lastBuzz = 0;
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = G.S.t, left = Math.max(0, G.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < HIDE.HEAD ? `<div class="cbig" style="font-size:26px">🐭 왕이 숨는 중… ${Math.ceil(HIDE.HEAD - t)}</div>`
      : popText && performance.now() - popText.at < popText.ms ? `<div class="cbig" style="font-size:26px">${popText.text}</div>` : '';
    const marks = Array.from({ length: HIDE.FINDS }, (_, i) => `<span style="opacity:${i < G.S.finds ? 1 : 0.25}">👀</span>`).join('');
    const list = `<span style="border-color:${GOLD}">👑🐭 <i style="background:${COLOR[king]}"></i>${NAMES[king]}${king === human ? '(나)' : ''}</span><span style="border-color:${HUNT}">${hunters.map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''}`).join(' ')}</span>`;
    let end = '';
    if (phase === 'end') {
      const r = G.result();
      end = `<div class="cend"><div style="color:${r.kingWin ? GOLD : HUNT}">${r.kingWin ? `👑 ${NAMES[king]} 왕 승리! ${r.total}번만 들킴` : `사냥꾼 승리! ${HIDE.FINDS}번 찾음`}</div>${r.hunters.map((k) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} 찾기 ${r.tags[k]}</div>`).join('')}</div>`;
    }
    return `<div class="ctop"><b>덤불 숨바꼭질</b><span class="hscore">${marks}</span><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${big}${end}`;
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
          for (const k of kinds) {
            if (k === human) {
              let x = sx, y = sy;
              if (keys.has('arrowleft') || keys.has('a')) x = -1; if (keys.has('arrowright') || keys.has('d')) x = 1;
              if (keys.has('arrowup') || keys.has('w')) y = 1; if (keys.has('arrowdown') || keys.has('s')) y = -1;
              inputs[k] = { x, y, push: input.fire }; input.fire = false;
            } else inputs[k] = hideBot(G, k, mem[k]);
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) {
            const p = e.who && G.S.players.find((q) => q.kind === e.who);
            if (e.type === 'search') { const fx0 = p.x + Math.cos(p.face) * 0.2, fy0 = p.y + Math.sin(p.face) * 0.2; ringFx(fx0, fy0, 0.05, HIDE.SEARCH_R, '#ffffff', 0.3, 0.8); }
            if (e.type === 'rustle') { wobble.set(e.bush, G.S.t); burst(e.x, e.y, 0.25, LEAF[1], 6, 0.025, 0.3); }
            if (e.type === 'meow') { ringFx(e.x, e.y, e.r * 0.3, e.r, GOLD, 1.2, 0.9); pop('🐭 찍~ (어디선가 바스락…)', 1300); }
            if (e.type === 'find') { burst(e.x, e.y, 0.2, '#ffe27a', 10, 0.025, 0.5); burst(e.x, e.y, 0.1, LEAF[1], 8, 0.025, 0.45); shakeT = G.S.t; pop(`👀 ${NAMES[e.who]} 찾았다! ${e.n}/${HIDE.FINDS}`, 1400); }
            if (e.type === 'land') smoke(e.x, e.y);
            if (e.type === 'show' && G.S.t > 0.1) burst(e.x, e.y, 0.05, LEAF[2], 4, 0.02, 0.2);
          }
          G.S.events.length = 0;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 덤불 흔들림
      bushObjs.forEach((g, i) => { const t = wobble.get(i); const q = t === undefined ? 1 : clamp01((G.S.t - t) / 0.6); g.rotation.z = (1 - q) * 0.12 * Math.sin(q * 30); g.rotation.x = (1 - q) * 0.08 * Math.cos(q * 26); });
      // 고양이
      const k = G.S.players[0];
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object;
        // 찾힌 왕: 화들짝 위로 튀어 오름(높이 0.55m, 늘어났다 찌그러짐)
        const jq = p.king ? (G.S.t - p.jumpT) / HIDE.JUMP_T : 9;
        const lift = jq >= 0 && jq < 1 ? 4 * 0.55 * jq * (1 - jq) : 0;
        const stretch = jq >= 0 && jq < 1 ? 1 + 0.35 * Math.sin(jq * Math.PI) * (jq < 0.5 ? 1 : -0.6) : 1;
        o.position.copy(W(p.x, p.y, lift));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        const base = S * (p.king ? KSCALE : 1);
        o.scale.set(base / Math.sqrt(stretch), base * stretch, base / Math.sqrt(stretch));
        if (p.king) { bang.visible = lift > 0; if (bang.visible) bang.position.copy(W(p.x, p.y, lift + 0.4 * KSCALE + 0.18)); }
        // 숨은 왕은 안 그림
        const show = !(p.king && p.hidden);
        o.visible = show; c.ring.visible = show;
        const sp = Math.hypot(p.vx, p.vy), tt = G.S.t + kinds.indexOf(p.kind) * 0.3;
        let mix;
        if (lift > 0) mix = [['Jump_Loop', jq, 1]];
        else if (p.daze > 0) mix = [['Hit_Knockback', 0.4, 1]];
        else if (G.S.t - p.searchT < HIDE.SEARCH_T) mix = [['Punch_Jab', (G.S.t - p.searchT) * 1.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.3, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(G.S.t, 1);
        c.ring.position.copy(W(p.x, p.y, 0.006));
        if (c.costume) {
          c.costume.visible = show;
          c.costume.position.copy(W(p.x, p.y, lift + 0.4 * KSCALE * 0.95 * stretch)); c.costume.rotation.y = Math.atan2(Math.cos(p.face), -Math.sin(p.face));
          c.costume.scale.setScalar(KSCALE * 1.2);
        }
        if (p.daze > 0 && Math.floor(nowMs / 120) % 3 === 0) burst(p.x, p.y, 0.45, '#ffe27a', 1, 0.015, 0.1);
        if (c.mark) c.mark.position.copy(W(p.x, p.y, lift + (p.king ? 0.4 * KSCALE + 0.15 : 0.55) + 0.02 * Math.sin(nowMs / 150)));
        if (c.mark) c.mark.visible = show || amKing;
      }
      // 내가 왕이면 숨은 내 자리를 반투명으로
      ghost.visible = !!(amKing && k.hidden);
      if (ghost.visible) ghost.position.copy(W(k.x, k.y, 0.25));
      // 내가 사냥꾼이면 가까움 막대 + 진동
      if (human && !amKing && nearBar) {
        const nv = G.near(human);
        nearBar.style.width = `${Math.round(nv * 100)}%`;
        nearBar.style.background = nv > 0.66 ? '#ff6b5b' : nv > 0.33 ? '#ffb35b' : '#ffe27a';
        const gap = nv > 0.66 ? 300 : nv > 0.33 ? 600 : nv > 0.05 ? 1100 : 0;
        if (phase === 'go' && gap && nowMs - lastBuzz > gap) { lastBuzz = nowMs; try { navigator.vibrate?.(20 + nv * 60); } catch {} }
      }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (G.S.t - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, G.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (G.S.t - shakeT) / 0.4));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) {
        cleanup();
        resolve(G.result());
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__hide = { G, cats, input };
  });
}
