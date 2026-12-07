// 개인전 미니게임 "레이저 포인터 쟁탈" 화면 (2026-12-06 첫 판)
// 규칙은 game/laser-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! / 키보드) + 컴퓨터 고양이.
// runLaserGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 등수(점수 높은 순 고양이 이름)를 돌려줌.
// 그림은 첫 판: 코드로 그린 거실(마루 + 러그, 쿠션, 낮은 탁자), 빨간 점과 레이저 빛줄기, 생쥐.
import * as THREE from 'three';
import { createMotion } from './game/motion.js';
import { makeFeltDoll } from './felt-doll.js';
import { createLaser, laserBot, LASER, OBSTACLES } from './game/laser-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const RED = '#ff3b3b';
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);

/** 러그 그림: 테두리 무늬 + 가운데 마름모 + 털 결 점 (64칸 = 1m) */
function rugTexture() {
  const PX = 64, w = Math.round(LASER.W * PX), h = Math.round(LASER.H * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#d9c7a3'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8f5d4a'; g.fillRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#e8d8b6'; g.fillRect(9, 9, w - 18, h - 18);
  g.fillStyle = '#c96b55'; g.fillRect(12, 12, w - 24, h - 24);
  g.fillStyle = '#e9d6ae'; g.fillRect(18, 18, w - 36, h - 36);
  // 테두리 안쪽 작은 마름모 줄
  g.fillStyle = '#8f5d4a';
  for (let x = 26; x < w - 26; x += 10) for (const y of [22, h - 23]) { g.fillRect(x, y, 2, 2); g.fillRect(x - 1, y + 1, 4, 1); }
  // 가운데 큰 마름모
  const cx = w / 2, cy = h / 2;
  for (let r = 0; r < 3; r++) {
    g.fillStyle = ['#7d9e8c', '#e9d6ae', '#c96b55'][r];
    const R = 44 - r * 12;
    g.beginPath(); g.moveTo(cx, cy - R * 0.62); g.lineTo(cx + R, cy); g.lineTo(cx, cy + R * 0.62); g.lineTo(cx - R, cy); g.closePath(); g.fill();
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${i % 2 ? '255,250,235' : '90,60,40'},0.12)`; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
/** 마루: 나무 판 줄 */
function floorTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 16; i++) { g.fillStyle = ['#9b6b43', '#a5744a', '#93643d', '#a06f46'][i % 4]; g.fillRect(0, i * 16, 256, 16); g.fillStyle = '#6e4a2c'; g.fillRect(0, i * 16, 256, 1); g.fillRect(((i * 97) % 256), i * 16, 1, 16); }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 3);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function makeCushion(o) {
  const g = new THREE.Group();
  const cols = ['#6f8fc9', '#e3b04b', '#8fbf7a'];
  const c = new THREE.Mesh(new THREE.SphereGeometry(o.r * 1.15, 10, 6), new THREE.MeshStandardMaterial({ color: cols[Math.abs(Math.round(o.x * 10)) % 3], roughness: 1, flatShading: true }));
  c.scale.set(1, 0.42, 1); c.position.y = o.r * 0.42; g.add(c);
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshStandardMaterial({ color: '#fffdf6' })); btn.position.y = o.r * 0.86; g.add(btn);
  g.position.copy(W(o.x, o.y, 0));
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 낮은 탁자: 다리 두 개 + 상판(고양이가 밑으로 지나감) */
function makeTable(legs) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#6e4a2c', roughness: 1, flatShading: true });
  for (const o of legs) { const l = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, 0.5, 6), wood); l.position.copy(W(o.x, o.y, 0.25)); g.add(l); }
  const x0 = Math.min(...legs.map((o) => o.x)) - 0.12, x1 = Math.max(...legs.map((o) => o.x)) + 0.12, y = legs[0].y;
  const top = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.04, 0.32), new THREE.MeshStandardMaterial({ color: '#8a5d38', roughness: 1, flatShading: true }));
  top.position.copy(W((x0 + x1) / 2, y + 0.1, 0.52)); g.add(top);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 8), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 1 })); mug.position.copy(W(x0 + 0.25, y + 0.12, 0.58)); g.add(mug);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
/** 생쥐: 회색 몸 + 분홍 귀 + 꼬리 */
function makeMouse() {
  const g = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: '#9a9aa3', roughness: 1, flatShading: true });
  const pink = new THREE.MeshStandardMaterial({ color: '#f2a7b8', roughness: 1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), grey); body.scale.set(1.5, 0.8, 0.9); body.position.y = 0.04; g.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 6), grey); head.rotation.z = -Math.PI / 2; head.position.set(0.085, 0.045, 0); g.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), pink); e.position.set(0.06, 0.085, s * 0.025); e.rotation.y = Math.PI / 2; g.add(e); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.12, 4), pink); tail.rotation.z = Math.PI / 2 - 0.3; tail.position.set(-0.12, 0.03, 0); g.add(tail);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, kinds(고양이 이름들), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<string[]>} 점수 높은 순 고양이 이름
 */
export async function runLaserGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const L = createLaser(kinds, { seed, dur: quick ? 25 : LASER.DUR });
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#3a2a20;z-index:5';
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
  scene.background = new THREE.Color('#3a2a20');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(LASER.W, LASER.H), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true; scene.add(rug);
  for (const o of OBSTACLES) if (o.kind === 'cushion') scene.add(makeCushion(o));
  scene.add(makeTable(OBSTACLES.filter((o) => o.kind === 'leg')));
  scene.add(new THREE.HemisphereLight('#fff3e0', '#5a4030', 0.95));
  const sun = new THREE.DirectionalLight('#ffe7c4', 1.5); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
  scene.add(sun);
  // 빨간 점 + 번짐 고리 + 레이저 빛줄기
  const dot = new THREE.Group(); scene.add(dot);
  const dotCore = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: RED })); dotCore.rotation.x = -Math.PI / 2; dotCore.position.y = 0.012; dot.add(dotCore);
  const dotGlow = new THREE.Mesh(new THREE.CircleGeometry(LASER.DOT_R, 20), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.35, depthWrite: false })); dotGlow.rotation.x = -Math.PI / 2; dotGlow.position.y = 0.01; dot.add(dotGlow);
  const dotRing = new THREE.Mesh(new THREE.RingGeometry(LASER.DOT_R - 0.018, LASER.DOT_R, 24), new THREE.MeshBasicMaterial({ color: '#ffb0a0', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false })); dotRing.rotation.x = -Math.PI / 2; dotRing.position.y = 0.011; dotRing.renderOrder = 5; dot.add(dotRing);   // 고양이에 가려도 테두리는 보이게
  const beamGeo = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
  const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.35 })); scene.add(beam);
  const BEAM_FROM = V(-3.2, 3.2, -2.6);
  const mouseObj = makeMouse(); mouseObj.visible = false; scene.add(mouseObj);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(2.6, 4.1 / asp);
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH));
    const n = performance.now();
    const tgt = V(Math.sin(n / 23) * shake * 0.04, 0.14 + Math.sin(n / 17) * shake * 0.04, 0);
    cam.position.copy(tgt).addScaledVector(dir, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 20), new THREE.MeshBasicMaterial({ color: COLOR[k], transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    // 게이지(생쥐 덮치기): 바닥에 차오르는 고리
    const gauge = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.19, 24, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    gauge.rotation.x = -Math.PI / 2; gauge.visible = false; scene.add(gauge);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    cats[k] = { ...c, ring, gauge, mark, lastG: -1 };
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
      fx.push({ mesh: m, t0: L.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.013)); scene.add(m);
    fx.push({ mesh: m, t0: L.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  let shakeT = -9, popText = null;
  const pop = (text) => { popText = { text, at: performance.now() }; };
  // ---------- 조작 ----------
  // 냥! = 밀치기. 생쥐에 닿아 멈춘 동안은 냥! 연타(또는 휴대폰 흔들기)로 게이지 채우기
  const input = { fire: false, shake: 0 };
  const keys = new Set();
  const press = () => { input.fire = true; };
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if ((k === 'k' || k === 'j' || k === ' ' || k === 'enter') && down) { press(); e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cpush" style="background:${COLOR[human]}">냥!<small style="color:#fff">밀치기</small></button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${RED}">빨간 점</b> 위에 서기 · 생쥐에 닿으면 냥! 연타(또는 흔들기) · 키보드: 방향키, K</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), btn = pad.querySelector('.cpush');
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
    btn.addEventListener('pointerdown', (e) => { press(); e.preventDefault(); });
  }
  // 휴대폰 흔들기 → 게이지 (센서가 되는 기기에서만, 감도는 pad.js 흔들기와 같은 식)
  const mo = createMotion();
  const onMotion = (ev) => { const r = mo.read(ev); if (!r) return; const mag = r.mag; input.shake = clamp01((mag - 2) / 18); };
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = L.S.t, left = Math.max(0, L.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">빨간 점을 잡아라!</div>`
      : popText && performance.now() - popText.at < 1100 ? `<div class="cbig" style="font-size:26px">${popText.text}</div>` : '';
    const order = L.ranking();
    const list = `<span style="border-color:${RED}">${order.map((k) => { const p = L.S.players.find((q) => q.kind === k); return `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''} <b style="${p.onDot ? `color:${RED}` : ''}">${Math.floor(p.score)}</b>`; }).join(' ')}</span>`;
    let end = '';
    if (phase === 'end') end = `<div class="cend"><div style="color:${RED}">결과</div>${order.map((k, i) => { const p = L.S.players.find((q) => q.kind === k); return `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]} ${Math.floor(p.score)}점${p.catches ? ` · 🐭${p.catches}` : ''}</div>`; }).join('')}</div>`;
    return `<div class="ctop"><b>레이저 포인터 쟁탈</b><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); let dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      const me = human && L.S.players.find((q) => q.kind === human);
      const hot = !!(me && me.hunt);
      if (btn && btn.dataset.hot !== String(hot)) { btn.dataset.hot = String(hot); btn.innerHTML = hot ? '연타!<small style="color:#fff">흔들어도 돼요</small>' : '냥!<small style="color:#fff">밀치기</small>'; btn.classList.toggle('hot', hot); }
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
              const hunting = !!me.hunt;
              inputs[k] = { x, y, push: input.fire && !hunting, tap: input.fire && hunting, shake: hunting ? input.shake : 0 };
              input.fire = false;
            } else inputs[k] = laserBot(L, k, mem[k]);
          }
          L.step(1 / 60, inputs);
          for (const e of L.S.events) {
            const p = e.who && L.S.players.find((q) => q.kind === e.who);
            if (e.type === 'push') ringFx(p.x, p.y, 0.05, 0.3, '#ffffff', 0.25);
            if (e.type === 'pushHit') { const q = L.S.players.find((z) => z.kind === e.target); burst(q.x, q.y, 0.25, '#ffffff', 5, 0.02, 0.25); }
            if (e.type === 'jump') ringFx(e.x, e.y, 0.05, 0.4, RED, 0.4);
            if (e.type === 'mouse') { pop('🐭 생쥐다!'); burst(e.x, e.y, 0.05, '#e8e2c8', 5, 0.02, 0.2); }
            if (e.type === 'hunt') { if (e.who === human) pop('연타! 연타!'); }
            if (e.type === 'catch') { burst(e.x, e.y, 0.15, '#ffe27a', 14, 0.025, 0.5); ringFx(e.x, e.y, 0.1, 0.6, '#ffe27a', 0.5); shakeT = L.S.t; pop(`🐭 ${NAMES[e.who]} +${LASER.MOUSE_PTS}`); }
            if (e.type === 'miss') { burst(p.x, p.y, 0.05, '#e8e2c8', 6, 0.02, 0.3); if (e.who === human) pop('놓쳤다…'); }
            if (e.type === 'mouseGone') burst(e.x, e.y, 0.05, '#e8e2c8', 5, 0.02, 0.2);
          }
          L.S.events.length = 0;
          if (L.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 빨간 점 + 빛줄기
      const d = L.S.dot, pulse = 1 + 0.12 * Math.sin(nowMs / 90);
      dot.position.copy(W(d.x, d.y, 0)); dotGlow.scale.setScalar(pulse);
      dotRing.material.color.set(L.S.owner ? COLOR[L.S.owner] : '#ffb0a0');
      beamGeo.setFromPoints([BEAM_FROM, W(d.x, d.y, 0.012)]);
      // 생쥐
      const m = L.S.mouse;
      mouseObj.visible = !!m;
      if (m) { mouseObj.position.copy(W(m.x, m.y, 0)); if (Math.hypot(m.vx, m.vy) > 0.05) mouseObj.rotation.y = Math.atan2(m.vy, m.vx); mouseObj.position.y = Math.abs(Math.sin(nowMs / 60)) * 0.015 * (Math.hypot(m.vx, m.vy) > 0.1 ? 1 : 0); }
      // 고양이
      for (const p of L.S.players) {
        const c = cats[p.kind], o = c.object;
        const pq = clamp01((L.S.t - p.pounceT) / LASER.POUNCE_T);
        const lift = pq < 1 ? 4 * 0.14 * pq * (1 - pq) : 0;
        o.position.copy(W(p.x, p.y, lift));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        const crouch = p.hunt ? 0.6 + 0.4 * Math.sin(nowMs / 50) * 0.3 : 0;
        o.scale.set(S * (1 + crouch * 0.1), S * (1 - crouch * 0.2), S * (1 + crouch * 0.1));
        const sp = Math.hypot(p.vx, p.vy), tt = L.S.t + kinds.indexOf(p.kind) * 0.3;
        let mix;
        if (pq < 1) mix = [['Jump_Loop', tt, 1]];
        else if (p.stun > 0.05) mix = [['Hit_Knockback', 0.15 + (LASER.STUN - p.stun) * 0.8, 1]];
        else if (L.S.t - p.pushT < 0.3) mix = [['Punch_Jab', (L.S.t - p.pushT) * 1.8, 1]];
        else if (p.hunt) mix = [['Idle_Loop', tt * 3, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(L.S.t, 1);
        c.ring.position.copy(W(p.x, p.y, 0.006));
        c.ring.material.opacity = p.onDot ? 1 : 0.6;
        c.gauge.visible = !!p.hunt;
        if (p.hunt) {
          const g = Math.round(clamp01(p.hunt.g) * 24) / 24;
          if (g !== c.lastG) { c.gauge.geometry.dispose(); c.gauge.geometry = new THREE.RingGeometry(0.15, 0.19, 24, 1, Math.PI / 2, -Math.max(0.001, g * Math.PI * 2)); c.lastG = g; }
          c.gauge.position.copy(W(p.x, p.y, 0.014));
        } else c.lastG = -1;
        if (c.mark) c.mark.position.copy(W(p.x, p.y, lift + 0.5 + 0.02 * Math.sin(nowMs / 150)));
      }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (L.S.t - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, L.S.t - f.t0); }
      placeCam(Math.max(0, 1 - (L.S.t - shakeT) / 0.4));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3200) {
        cleanup();
        resolve(L.ranking());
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
    window.__laser = { L, cats, input };
  });
}

/** 레이저 전용 추가 모양 (CAVE_CSS 위에 덧붙임) */
export const LASER_CSS = `
#pad .cave-pad .cbtns .cpush.hot{outline:4px solid #ffe27a;animation:lzr .25s infinite alternate}
@keyframes lzr{to{transform:scale(1.06)}}
`;
