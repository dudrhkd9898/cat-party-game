// 1대3 미니게임 "왕을 잡아라" 화면 (2026-12-06 첫 판)
// 규칙은 game/king-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! / 키보드) + 컴퓨터 고양이.
// 왕: 냥!을 꾹 눌렀다 떼면 돌진(오래 누를수록, 흔들수록 세게). 사냥꾼: 냥!을 누르면 웅크렸다가 덮침.
// runKingGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 결과(왕 승리 여부, 사냥꾼 터치 순)를 돌려줌.
import * as THREE from 'three';
import { makeFeltDoll } from './felt-doll.js';
import { createKing, kingBot, KING, OBSTACLES } from './game/king-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const GOLD = '#f6c84b', HUNT = '#7fd0c8';
const PITCH = THREE.MathUtils.degToRad(40);
const W = (x, y, h = 0) => V(x, h, -y);

/** 마당 바닥: 풀 + 흙길 얼룩 + 꽃 (64칸 = 1m) */
function yardTexture() {
  const PX = 64, w = Math.round(KING.W * PX), h = Math.round(KING.H * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#86b257'; g.fillRect(0, 0, w, h);
  // 큰 색 무리
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#7aa64e' : '#93be62'; const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 18; g.beginPath(); for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); g.lineTo(Math.round(x + Math.cos(t) * rr), Math.round(y + Math.sin(t) * rr)); } g.fill(); }
  // 흙길(가운데 둘레)
  g.fillStyle = '#c4a46e';
  for (let a = 0; a < 260; a++) { const t = (a / 260) * Math.PI * 2; g.fillRect(Math.round(w / 2 + Math.cos(t) * w * 0.33 + (rnd() - 0.5) * 3), Math.round(h / 2 + Math.sin(t) * h * 0.33 + (rnd() - 0.5) * 3), 3, 3); }
  const cols = ['#6f9d45', '#a3cc68', '#628f3e'];
  for (let i = 0; i < 900; i++) { g.fillStyle = cols[i % 3]; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 2); }
  for (let i = 0; i < 50; i++) { g.fillStyle = i % 3 ? '#f4f0d8' : '#e58fa8'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeObstacle(o) {
  const g = new THREE.Group();
  if (o.kind === 'box') {
    const s = o.r * 1.6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.85, s), new THREE.MeshStandardMaterial({ color: '#c99a5e', roughness: 1, flatShading: true }));
    b.position.y = s * 0.425; b.rotation.y = o.x * 0.7; g.add(b);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(s * 1.01, 0.01, s * 0.18), new THREE.MeshStandardMaterial({ color: '#e8d7a8' }));
    tape.position.y = s * 0.855; tape.rotation.y = o.x * 0.7; g.add(tape);
  } else {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.95, o.r * 0.7, o.r * 1.4, 10), new THREE.MeshStandardMaterial({ color: '#c0613f', roughness: 1, flatShading: true }));
    pot.position.y = o.r * 0.7; g.add(pot);
    const leaf = new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: 1, flatShading: true });
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(o.r * 0.55, 0), leaf); const a = (i / 5) * Math.PI * 2; l.position.set(Math.cos(a) * o.r * 0.4, o.r * 1.7 + (i % 2) * o.r * 0.3, Math.sin(a) * o.r * 0.4); g.add(l); }
  }
  g.position.copy(W(o.x, o.y, 0));
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

function makeFence() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 1, flatShading: true });
  const post = new THREE.MeshStandardMaterial({ color: '#7c5229', roughness: 1, flatShading: true });
  const hw = KING.W / 2, hh = KING.H / 2, H = 0.1, T = 0.05;
  const plank = (len, x, y, rotY) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, H, T), wood); m.position.copy(W(x, y, H / 2)); m.rotation.y = rotY; g.add(m); };
  plank(KING.W + T * 2, 0, hh + T / 2, 0); plank(KING.W + T * 2, 0, -hh - T / 2, 0);
  plank(KING.H, -hw - T / 2, 0, Math.PI / 2); plank(KING.H, hw + T / 2, 0, Math.PI / 2);
  for (let i = 0; i <= 8; i++) for (const sy of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, H * 1.5, 0.06), post); m.position.copy(W(-hw + (i / 8) * KING.W, sy * (hh + T / 2), H * 0.75)); g.add(m); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

/** 왕관: 금색 고리 + 뾰족 5개 */
function makeCrown() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.5, metalness: 0.3, flatShading: true });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10, 1, true), gold); g.add(band);
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), gold); const a = (i / 5) * Math.PI * 2; sp.position.set(Math.cos(a) * 0.065, 0.04, Math.sin(a) * 0.065); g.add(sp); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015), new THREE.MeshStandardMaterial({ color: '#e0584f' })); gem.position.set(0, 0, 0.072); g.add(gem);
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, king(왕 고양이), hunters(사냥꾼 3마리), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<{kingWin, king, hunters, tags, total}>}
 */
export async function runKingGame({ host, pad, king, hunters, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false }) {
  const G = createKing(king, hunters, { seed, dur: quick ? 25 : KING.DUR });
  const kinds = G.S.players.map((p) => p.kind);
  const isKing = (k) => k === king;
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
  const field = new THREE.Mesh(new THREE.PlaneGeometry(KING.W, KING.H), new THREE.MeshStandardMaterial({ map: yardTexture(), roughness: 1 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  scene.add(makeFence());
  for (const o of OBSTACLES) scene.add(makeObstacle(o));
  scene.add(new THREE.HemisphereLight('#dff2ff', '#4a6a30', 1.0));
  const sun = new THREE.DirectionalLight('#fff1d0', 1.6); sun.position.set(-2, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    const Hh = Math.max(2.35, 3.7 / asp);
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
    const ring = new THREE.Mesh(new THREE.RingGeometry(isKing(k) ? 0.16 : 0.1, isKing(k) ? 0.2 : 0.135, 20), new THREE.MeshBasicMaterial({ color: isKing(k) ? GOLD : HUNT, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    const crown = isKing(k) ? makeCrown() : null;
    if (crown) scene.add(crown);
    cats[k] = { ...c, ring, mark, crown };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  const KSCALE = KING.KING_R / KING.R;   // 왕 몸 1.5배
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
  function ring(x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.01)); scene.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  let shakeT = -9, tagBanner = null;
  // ---------- 조작 ----------
  // 왕: 꾹 눌렀다 떼면 돌진 / 사냥꾼: 누르는 순간 덮치기
  const input = { holding: false, holdT: 0, shake: 0, fire: false, charge: 0 };
  const keys = new Set();
  const amKing = human && isKing(human);
  const press = () => { if (input.holding) return; input.holding = true; input.holdT = 0; if (!amKing) input.fire = true; };
  const release = () => { if (!input.holding) return; input.holding = false; if (amKing) { input.fire = true; input.charge = Math.min(1, input.holdT / 0.8 + input.shake); input.shake = 0; } };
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
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cpush" style="background:${COLOR[human]}">냥!<small style="color:#fff">${amKing ? '꾹→떼면 돌진' : '눌러서 덮치기'}</small></button>${amKing ? '<div class="hcharge"><div></div></div>' : ''}</div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · <b style="color:${amKing ? GOLD : HUNT}">${amKing ? '👑 왕: 60초 버티기' : '사냥꾼: 셋이 3번 터치'}</b> · 키보드: 방향키, K</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), chargeBar = pad.querySelector('.hcharge div');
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
    const btn = pad.querySelector('.cpush');
    btn.addEventListener('pointerdown', (e) => { try { btn.setPointerCapture(e.pointerId); } catch {} press(); e.preventDefault(); });
    btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
  }
  const onMotion = (ev) => { const a = ev.acceleration; if (!a || !amKing) return; const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0); if (mag > 2) input.shake = Math.min(1, input.shake + ((mag - 2) / 18) * 0.05); };
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = G.S.t, left = Math.max(0, G.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">왕을 잡아라!</div>`
      : tagBanner && performance.now() - tagBanner.at < 1200 ? `<div class="cbig" style="color:${HUNT}">터치! ${tagBanner.n}/${KING.NEED}<div style="font-size:18px">${NAMES[tagBanner.who]}</div></div>` : '';
    const marks = Array.from({ length: KING.NEED }, (_, i) => `<b style="color:${i < G.S.tags ? HUNT : '#4a4b55'}">●</b>`).join('');
    const list = `<span style="border-color:${GOLD}">👑 <i style="background:${COLOR[king]}"></i>${NAMES[king]}${king === human ? '(나)' : ''}</span><span style="border-color:${HUNT}">${hunters.map((k) => `<i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''}`).join(' ')}</span>`;
    let end = '';
    if (phase === 'end') {
      const r = G.result();
      end = `<div class="cend"><div style="color:${r.kingWin ? GOLD : HUNT}">${r.kingWin ? `👑 ${NAMES[king]} 왕 승리!` : '사냥꾼 승리!'} 터치 ${r.total}/${KING.NEED}</div>${r.hunters.map((k) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} 터치 ${r.tags[k]}</div>`).join('')}</div>`;
    }
    return `<div class="ctop"><b>왕을 잡아라</b><span class="hscore">${marks}</span><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats hteams">${list}</div>${big}${end}`;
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
            } else inputs[k] = kingBot(G, k, mem[k]);
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) {
            const p = G.S.players.find((q) => q.kind === e.who);
            if (e.type === 'dash') ring(p.x, p.y, 0.1, 0.35, GOLD, 0.35);
            if (e.type === 'crouch') ring(p.x, p.y, 0.05, 0.16, '#ffffff', 0.35);
            if (e.type === 'pounce') burst(p.x, p.y, 0.03, '#e8e2c8', 4, 0.02, 0.2);
            if (e.type === 'bonk') { const q = G.S.players.find((z) => z.kind === e.target); burst(q.x, q.y, 0.25, '#ffffff', 6, 0.02, 0.3); shakeT = G.S.t - 0.2; }
            if (e.type === 'tag') {
              const k = G.S.players[0];
              burst(k.x, k.y, 0.35, '#ffe27a', 12, 0.025, 0.5); ring(k.x, k.y, 0.2, 0.75, '#ffffff', 0.5);
              shakeT = G.S.t; tagBanner = { who: e.who, n: e.n, at: nowMs };
            }
          }
          G.S.events.length = 0;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 고양이 그리기
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object;
        o.position.copy(W(p.x, p.y, 0));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        const crouch = p.windT >= 0 ? clamp01((G.S.t - p.windT) / KING.WIND) : 0;
        const base = S * (p.king ? KSCALE : 1);
        o.scale.set(base * (1 + crouch * 0.12), base * (1 - crouch * 0.22), base * (1 + crouch * 0.12));
        // 터치당한 뒤 안 잡히는 동안 깜빡임
        o.visible = !(p.king && p.safe > 0 && Math.floor(nowMs / 90) % 2 === 0);
        const sp = Math.hypot(p.vx, p.vy), tt = G.S.t + kinds.indexOf(p.kind) * 0.3;
        const actDur = p.king ? KING.DASH_T : KING.POUNCE_T;
        let mix;
        if (p.stun > 0.05) mix = [['Hit_Knockback', 0.15 + (0.5 - p.stun) * 0.6, 1]];
        else if (G.S.t - p.actT < actDur + 0.1) mix = [[p.king ? 'Jog_Fwd_Loop' : 'Punch_Jab', (G.S.t - p.actT) * 1.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(G.S.t, 1);
        c.ring.position.copy(W(p.x, p.y, 0.006));
        if (c.crown) { c.crown.visible = o.visible; c.crown.position.copy(W(p.x, p.y, 0.4 * KSCALE * (1 - crouch * 0.22) + 0.01)); c.crown.rotation.y = nowMs / 900; }
        if (c.mark) c.mark.position.copy(W(p.x, p.y, (p.king ? 0.4 * KSCALE + 0.12 : 0.5) + 0.02 * Math.sin(nowMs / 150)));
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
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('devicemotion', onMotion);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__king = { G, cats, input };
  });
}
