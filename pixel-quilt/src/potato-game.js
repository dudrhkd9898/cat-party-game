// 개인전 미니게임 "뜨거운 군고구마" 화면 (2026-12-06 첫 판)
// 규칙은 game/potato-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! / 휴대폰 휘두르기 / 키보드) + 컴퓨터 고양이.
// runPotatoGame()은 말판(board-game.js) 개인전 룰렛에서도 불러 씀: 끝나면 등수(늦게 탈락한 순 고양이 이름)를 돌려줌.
// 그림은 첫 판: 코드로 그린 흙 마당 + 나무 울타리, 가운데 모닥불, 장작더미, 김이 나는 군고구마.
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { createPotato, potatoBot, POTATO, OBSTACLES } from './game/potato-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const HOT = '#ff7a3b';
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);

/** 흙 마당 그림: 흙 + 풀 가장자리 + 자갈 점 (64칸 = 1m) */
function yardTexture() {
  const PX = 64, w = Math.round(POTATO.W * PX), h = Math.round(POTATO.H * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#b48a5a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#a97f50' : '#bd9464'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 16, 3 + rnd() * 8, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = ['#8f6a40', '#cfae80', '#9b9488'][i % 3]; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
  // 가장자리 풀
  for (let i = 0; i < 900; i++) {
    const e = rnd() * 4 | 0, t = rnd(), d = Math.pow(rnd(), 2) * 14;
    const [x, y] = e === 0 ? [t * w, d] : e === 1 ? [t * w, h - d] : e === 2 ? [d, t * h] : [w - d, t * h];
    g.fillStyle = ['#7fae4f', '#6f9d45', '#93c25e'][i % 3]; g.fillRect(x | 0, y | 0, 1, 2);
  }
  // 모닥불 둘레 그을음
  const [fx, fy] = [(POTATO.FIRE.x + POTATO.W / 2) * PX, (POTATO.H / 2 - POTATO.FIRE.y) * PX];
  const gr = g.createRadialGradient(fx, fy, 4, fx, fy, 40); gr.addColorStop(0, 'rgba(40,25,15,.6)'); gr.addColorStop(1, 'rgba(40,25,15,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function makeFence() {
  const g = new THREE.Group(), hw = POTATO.W / 2 + 0.05, hh = POTATO.H / 2 + 0.05;
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5d38', roughness: 1, flatShading: true }), wood2 = new THREE.MeshStandardMaterial({ color: '#a06f46', roughness: 1, flatShading: true });
  const rail = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 0.35);
    for (let i = 0; i <= n; i++) { const t = i / n, p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), wood); p.position.copy(W(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.11)); g.add(p); }
    for (const hgt of [0.08, 0.17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.025), wood2); r.position.copy(W((x0 + x1) / 2, (y0 + y1) / 2, hgt)); r.rotation.y = -Math.atan2(y1 - y0, x1 - x0); g.add(r); }
  };
  rail(-hw, -hh, hw, -hh); rail(-hw, hh, hw, hh); rail(-hw, -hh, -hw, hh); rail(hw, -hh, hw, hh);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 모닥불: 돌 고리 + 장작 + 흔들리는 불꽃 + 빛 */
function makeFire(o) {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 1, flatShading: true });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), stone); m.position.set(Math.cos(a) * o.r * 0.9, 0.04, Math.sin(a) * o.r * 0.9); m.scale.y = 0.7; g.add(m); }
  const wood = new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 1, flatShading: true });
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, o.r * 1.4, 5), wood); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.y = 0.05; g.add(l); }
  const flames = [];
  const fcols = ['#ffd04a', '#ff9a3b', '#ff5a2b'];
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05 + (i % 2) * 0.02, 0.18 + (i % 3) * 0.05, 5), new THREE.MeshBasicMaterial({ color: fcols[i % 3] })); f.position.set((i - 2) * 0.03, 0.15, ((i * 7) % 5 - 2) * 0.02); g.add(f); flames.push(f); }
  const light = new THREE.PointLight('#ff9a4a', 1.2, 2.2, 1.5); light.position.y = 0.35; g.add(light);
  g.position.copy(W(o.x, o.y, 0));
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.userData = { flames, light };
  return g;
}
function makeLogs(o) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#7a5029', roughness: 1, flatShading: true }), end = new THREE.MeshStandardMaterial({ color: '#d9b07a', roughness: 1 });
  [[0, 0.035, 0], [0.07, 0.035, 0.02], [-0.07, 0.035, -0.02], [0.035, 0.1, 0.01], [-0.035, 0.1, 0]].forEach(([x, y, z]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, o.r * 2, 6), [wood, end, end]); l.rotation.x = Math.PI / 2; l.position.set(x, y, z); g.add(l);
  });
  g.position.copy(W(o.x, o.y, 0)); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 군고구마: 자줏빛 껍질 + 갈라진 노란 속 (빨갛게 달아오르게 emissive) */
function makePotato() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#8a3f52', roughness: 1, flatShading: true, emissive: '#000000' });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 1), skin); body.scale.set(1.6, 0.85, 0.9); g.add(body);
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: '#ffd04a', roughness: 1, emissive: '#5a3a00' })); inner.position.set(0.02, 0.045, 0); inner.scale.set(1.8, 0.6, 1); g.add(inner);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.userData.skin = skin;
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, kinds(고양이 이름들), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<string[]>} 등수(늦게 탈락한 순) 고양이 이름
 */
export async function runPotatoGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff }) {
  const G = createPotato(kinds, { seed });
  const P = (k) => G.S.players.find((p) => p.kind === k);
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#5e7f3c;z-index:5';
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
  scene.background = new THREE.Color('#5e7f3c');
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshStandardMaterial({ color: '#6f9d45', roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.01; grass.receiveShadow = true; scene.add(grass);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(POTATO.W, POTATO.H), new THREE.MeshStandardMaterial({ map: yardTexture(), roughness: 1 }));
  yard.rotation.x = -Math.PI / 2; yard.receiveShadow = true; scene.add(yard);
  scene.add(makeFence());
  const fire = makeFire(OBSTACLES[0]); scene.add(fire);
  for (const o of OBSTACLES) if (o.kind === 'logs') scene.add(makeLogs(o));
  scene.add(new THREE.HemisphereLight('#fff3e0', '#4a5a30', 0.9));
  const sun = new THREE.DirectionalLight('#ffe2b8', 1.4); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
  scene.add(sun);
  const potObj = makePotato(); potObj.visible = false; scene.add(potObj);
  // 고구마 그림자 점(날아갈 때 어디 떨어질지 보이게)
  const potShadow = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false }));
  potShadow.rotation.x = -Math.PI / 2; potShadow.visible = false; scene.add(potShadow);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(2.75, (POTATO.W + 0.5) / asp);
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH)), n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.05, 0.16 + Math.sin(n / 17) * shake * 0.05, 0.05);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 20), new THREE.MeshBasicMaterial({ color: COLOR[k], transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    cats[k] = { ...c, ring, mark, outFrom: null, seat: null };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  // 탈락한 고양이가 앉을 자리: 울타리 뒤쪽 바깥
  const SEATS = [[-1.2, POTATO.H / 2 + 0.35], [-0.4, POTATO.H / 2 + 0.35], [0.4, POTATO.H / 2 + 0.35], [1.2, POTATO.H / 2 + 0.35]];
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4, up = 0.8) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.8 + Math.random() * 0.8);
      fx.push({ mesh: m, t0: G.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  /** 김(하얀 뭉게): 위로 올라가며 커지고 사라짐 */
  function steam(x, y, h, size = 0.03) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, depthWrite: false })); scene.add(m);
    const dx = (Math.random() - 0.5) * 0.1, dy = (Math.random() - 0.5) * 0.1;
    fx.push({ mesh: m, t0: G.S.t, dur: 0.8, update: (q, tt) => { m.position.copy(W(x + dx * tt, y + dy * tt, h + 0.35 * tt)); m.scale.setScalar(1 + q * 1.5); m.material.opacity = 0.75 * (1 - q); } });
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.013)); scene.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  let shakeT = -9, popText = null, flash = -9;
  const pop = (text, color = '#fff') => { popText = { text, color, at: performance.now() }; };
  // ---------- 조작 ----------
  // 냥! = 들고 있으면 던지기(받은 뒤 1.5초부터), 안 들고 있으면 피하기. 휴대폰을 휘둘러도 던지기
  const input = { act: false, swing: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if ((k === 'k' || k === 'j' || k === ' ' || k === 'enter') && down) { input.act = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cpush ppush" style="background:${COLOR[human]}">돌진<small style="color:#fff">앞으로 휙</small><i></i></button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · 🍠 들고 있으면 냥!(또는 휘두르기)으로 던지기, 받고 ${POTATO.HOLD_MIN}초 뒤부터 · 안 들고 있으면 냥! = 앞으로 돌진(부딪히면 밀침) · 키보드: 방향키, K</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 군고구마를 돌려요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), btn = pad.querySelector('.ppush');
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
    btn.addEventListener('pointerdown', (e) => { input.act = true; e.preventDefault(); });
  }
  // 휴대폰 휘두르기 → 던지기 (세게 휘두를 때만, 0.6초에 한 번)
  let lastSwing = 0;
  const onMotion = (ev) => { const a = ev.acceleration; if (!a) return; const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0); const n = performance.now(); if (mag > 16 && n - lastSwing > 600) { lastSwing = n; input.swing = true; } };
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, steamAcc = 0;
  const hudHTML = () => {
    const nowMs = performance.now(), pot = G.S.pot;
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && G.S.t < 0.9 ? `<div class="cbig">뜨거워! 넘겨!</div>`
      : popText && nowMs - popText.at < 1200 ? `<div class="cbig" style="font-size:26px;color:${popText.color}">${popText.text}</div>` : '';
    const list = `<span style="border-color:${HOT}">${kinds.map((k) => { const p = P(k), has = pot && pot.state === 'held' && pot.holder === k; return `<i style="background:${COLOR[k]}"></i><b style="${p.alive ? '' : 'text-decoration:line-through;opacity:.5'}">${NAMES[k]}${k === human ? '(나)' : ''}</b>${has ? '🍠' : ''}`; }).join(' ')}</span>`;
    let end = '';
    if (phase === 'end') end = `<div class="cend"><div style="color:${HOT}">결과</div>${G.ranking().map((k, i) => { const p = P(k); return `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]} ${p.alive ? '끝까지 버팀!' : '펑!'} · 던짐 ${p.throws} · 받음 ${p.catches}</div>`; }).join('')}</div>`;
    const alive = G.S.players.filter((p) => p.alive).length;
    return `<div class="ctop"><b>뜨거운 군고구마</b><span class="ctime">남은 ${alive}마리</span></div><div class="ccats hteams">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      const me = human && P(human), pot = G.S.pot;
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
              inputs[k] = { x, y, act: input.act, throw: input.swing };
              input.act = input.swing = false;
            } else inputs[k] = potatoBot(G, k, mem[k]);
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) {
            const p = e.who && P(e.who);
            if (e.type === 'spawn') { const f = POTATO.FIRE; burst(f.x, f.y, 0.25, '#ffd04a', 12, 0.025, 0.4, 1.4); burst(f.x, f.y, 0.25, '#ff5a2b', 8, 0.02, 0.3, 1.2); pop('🔥 모닥불에서 펑!', HOT); }
            if (e.type === 'give') { pop(`🍠 ${NAMES[e.who]} 머리 위에 군고구마!`, HOT); ringFx(p.x, p.y, 0.05, 0.4, HOT, 0.5); burst(p.x, p.y, 0.5, '#f4f1ea', 6, 0.02, 0.25); }
            if (e.type === 'throw') ringFx(e.x, e.y, 0.03, 0.2, '#ffffff', 0.25);
            if (e.type === 'catch') { burst(e.x, e.y, 0.3, '#f4f1ea', 5, 0.02, 0.2); if (e.who === human) pop('앗 뜨거!', HOT); }
            if (e.type === 'tooHot' && e.who === human) pop(`아직! ${POTATO.HOLD_MIN}초는 들고 있어야 해`, '#ffe27a');
            if (e.type === 'dash') burst(e.x - Math.cos(e.face) * 0.1, e.y - Math.sin(e.face) * 0.1, 0.03, '#cfae80', 6, 0.02, 0.2, 0.4);
            if (e.type === 'dashHit') { burst(e.x, e.y, 0.2, '#ffffff', 8, 0.025, 0.35); ringFx(e.x, e.y, 0.05, 0.3, '#ffffff', 0.25); shakeT = G.S.t; if (e.target === human) pop('으앗, 밀렸다!', '#fff'); }
            if (e.type === 'land') burst(e.x, e.y, 0.05, '#cfae80', 5, 0.018, 0.25);
            if (e.type === 'roll') { const th = G.S.pot && G.S.pot.thrower; pop(th ? `🍠 데굴데굴… ${NAMES[th]}에게 돌아간다!` : '🍠 데굴데굴…', '#ffe27a'); }
            if (e.type === 'bounce') burst(e.x, e.y, 0.08, '#f4f1ea', 3, 0.015, 0.15);
            if (e.type === 'boom') {
              burst(e.x, e.y, 0.2, '#ffd04a', 14, 0.035, 0.7, 1.2); burst(e.x, e.y, 0.2, '#ff5a2b', 10, 0.03, 0.6, 1.0); burst(e.x, e.y, 0.2, '#3a2a20', 12, 0.03, 0.5, 0.8);
              ringFx(e.x, e.y, 0.1, 0.9, HOT, 0.5); shakeT = G.S.t; flash = nowMs;
              const c = cats[e.who]; c.outFrom = { x: p.x, y: p.y, t: G.S.t }; c.seat = SEATS[G.S.outOrder.length - 1];
              pop(`펑!! ${NAMES[e.who]} 탈락`, HOT);
            }
          }
          G.S.events.length = 0;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 군고구마: 들고 있으면 머리 위, 날아가면 포물선, 굴러가면 빙글. 시간이 갈수록 김 많이, 막판엔 빨갛게 깜빡
      const pt = G.S.pot;
      potObj.visible = !!pt; potShadow.visible = !!pt && pt.state === 'fly';
      if (pt) {
        const heat = pt.state === 'spawn' ? 0 : clamp01((G.S.t - pt.born) / pt.fuse);
        let h = 0.05;
        if (pt.state === 'spawn') { const q = clamp01((G.S.t - pt.spawnT) / POTATO.SPAWN_T); h = 0.2 + (0.46 - 0.2) * q + 4 * 0.9 * q * (1 - q); }   // 모닥불에서 높이 포물선 → 머리 위
        else if (pt.state === 'held') h = 0.46 + Math.abs(Math.sin(nowMs / 90)) * 0.04;
        else if (pt.state === 'fly') { const q = clamp01(pt.flown / POTATO.THROW_RANGE); h = 0.3 + 0.5 * q * (1 - q) * 2 - q * 0.25; potShadow.position.copy(W(pt.x, pt.y, 0.012)); }
        potObj.position.copy(W(pt.x, pt.y, h));
        if (pt.state === 'roll' || pt.state === 'fly' || pt.state === 'spawn') potObj.rotation.z -= dt * 12; else potObj.rotation.set(0, nowMs / 400, Math.sin(nowMs / 70) * 0.15);
        const blink = heat > 0.82 ? (Math.sin(nowMs / (heat > 0.93 ? 40 : 90)) > 0 ? 1 : 0.2) : heat * 0.3;
        potObj.userData.skin.emissive.setRGB(blink * 0.9, blink * 0.15, 0);
        potObj.scale.setScalar(1 + (heat > 0.82 ? 0.08 * Math.sin(nowMs / 50) : 0));
        steamAcc += dt * (2 + heat * 14);
        while (steamAcc >= 1) { steamAcc -= 1; steam(pt.x, pt.y, h + 0.05, 0.02 + heat * 0.02); }
      }
      // 모닥불 흔들림
      fire.userData.flames.forEach((f, i) => { f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(nowMs / (90 + i * 23) + i)); f.rotation.z = Math.sin(nowMs / 130 + i) * 0.15; });
      fire.userData.light.intensity = 1.0 + 0.3 * Math.sin(nowMs / 70);
      // 고양이
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object;
        const holding = pt && pt.state === 'held' && pt.holder === p.kind;
        const tt = G.S.t + kinds.indexOf(p.kind) * 0.3;
        if (!p.alive) {
          // 탈락: 펑! 하고 울타리 밖 자리로 날아가 앉음(검댕 묻은 채로 구경)
          const q = clamp01((G.S.t - c.outFrom.t) / 0.9), [sx2, sy2] = c.seat;
          const x = c.outFrom.x + (sx2 - c.outFrom.x) * q, y = c.outFrom.y + (sy2 - c.outFrom.y) * q;
          o.position.copy(W(x, y, 4 * 0.9 * q * (1 - q)));
          o.rotation.set(0, q < 1 ? q * 12 : 0, 0);
          o.scale.setScalar(S * 0.9);
          c.poseMix([[q < 1 ? 'Hit_Knockback' : 'Idle_Loop', q < 1 ? 0.3 : Math.floor(tt * 12) / 12, 1]]);
          c.ring.visible = false;
          if (c.mark) c.mark.position.copy(W(x, y, 0.5));
          continue;
        }
        const dash = clamp01((G.S.t - p.dashT) / POTATO.DASH_T);
        const hop = holding ? Math.abs(Math.sin(nowMs / 110)) * 0.04 : 0;   // 뜨거워서 동동
        o.position.copy(W(p.x, p.y, hop));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        if (dash < 1) o.rotateX(0.35);   // 돌진: 앞으로 숙임
        o.scale.setScalar(S);
        const sp = Math.hypot(p.vx, p.vy);
        const justThrew = pt && pt.thrower === p.kind && G.S.t - pt.throwT < 0.3;
        let mix;
        if (justThrew) mix = [['Punch_Jab', (G.S.t - pt.throwT) * 1.8, 1]];
        else if (p.stun > 0.05) mix = [['Hit_Knockback', 0.15 + (POTATO.PUSH_STUN - p.stun) * 0.8, 1]];
        else if (dash < 1) mix = [['Jog_Fwd_Loop', tt * 2.5, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt * (holding ? 3 : 1), 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(G.S.t, 1);
        c.ring.position.copy(W(p.x, p.y, 0.006)); c.ring.material.opacity = holding ? 1 : 0.6;
        if (c.mark) c.mark.position.copy(W(p.x, p.y, 0.5 + 0.02 * Math.sin(nowMs / 150)));
      }
      // 휴대폰 버튼: 들고 있으면 던지기(1.5초 차오르는 막대), 아니면 피하기(다시 쓸 때까지 막대)
      if (btn) {
        const holding = me && pt && pt.state === 'held' && pt.holder === human;
        let mode, fill;
        if (!me.alive) { mode = 'out'; fill = 0; }
        else if (holding) { const q = clamp01((G.S.t - me.holdT) / POTATO.HOLD_MIN); mode = q >= 1 ? 'throw' : 'wait'; fill = q; }
        else { mode = 'dash'; fill = 1 - clamp01(me.dashCd / POTATO.DASH_CD); }
        if (btn.dataset.mode !== mode) {
          btn.dataset.mode = mode;
          btn.innerHTML = { throw: '던지기!<small style="color:#fff">냥! 또는 휘두르기</small>', wait: '앗 뜨거!<small style="color:#fff">조금만 들고 있어</small>', dash: '돌진<small style="color:#fff">앞으로 휙 · 부딪히면 밀침</small>', out: '탈락<small style="color:#fff">구경 중</small>' }[mode] + '<i></i>';
          btn.classList.toggle('hot', mode === 'throw');
        }
        const bar = btn.querySelector('i'); if (bar) bar.style.width = `${Math.round(fill * 100)}%`;
      }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (G.S.t - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, G.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (G.S.t - shakeT) / 0.5));
      renderer.render(scene, cam);
      // 펑! 순간 화면 번쩍(아주 짧게, 1초에 1번 넘지 않음)
      wrap.style.filter = nowMs - flash < 90 ? 'brightness(1.8)' : '';
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) { cleanup(); resolve(G.ranking()); return; }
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
    window.__potato = { G, cats, input };
  });
}

/** 군고구마 전용 모양 (CAVE_CSS 위에 덧붙임) */
export const POTATO_CSS = `
#pad .cave-pad .cbtns .ppush{position:relative;overflow:hidden}
#pad .cave-pad .cbtns .ppush i{position:absolute;left:0;bottom:0;height:6px;background:#ffe27a}
#pad .cave-pad .cbtns .ppush.hot{outline:4px solid #ff7a3b;animation:pot .25s infinite alternate}
@keyframes pot{to{transform:scale(1.06)}}
`;
