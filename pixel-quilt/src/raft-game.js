// 개인전 미니게임 "바다 뗏목" 화면 (2026-12-19 첫 판, 동굴 물웅덩이를 바다로 옮김 — 기획서 9장)
// 규칙은 game/raft-rules.js. 여기서는 그리기(찰흙 그림, raft-scene.js) + 조작(화면 조이스틱·점프·냥! / 휴대폰 위로 휘두르기 = 점프 / 키보드) + 컴퓨터 고양이.
// runRaftGame()은 말판(board-game.js) 개인전 룰렛에서도 불러 씀: 끝나면 등수(1등부터) 고양이 이름을 돌려줌.
import * as THREE from 'three';
import { createMotion } from './game/motion.js';
import { makeFeltDoll } from './felt-doll.js';
import { createRaft, raftBot, RAFT } from './game/raft-rules.js';
import { buildRaftScene, placeRaftCam } from './raft-scene.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const SEA = '#2f9fb0', FOAM = '#f2fbf6';
const W = (x, y, h = 0) => V(x, h, -y);
const SIDE_NAME = { R: '오른쪽', L: '왼쪽', B: '뒤쪽', F: '앞쪽' };

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, kinds(고양이 이름들), human(내 고양이, null이면 관전), rig·fabrics, seed
 * @returns {Promise<string[]>} 등수(1등부터) 고양이 이름
 */
export async function runRaftGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff }) {
  const G = createRaft(kinds, { seed });
  const P = (k) => G.S.players.find((p) => p.kind === k);
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#bfe4dc;z-index:5';
  host.appendChild(wrap);
  const TOUCH = navigator.maxTouchPoints > 0;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let U = null;
  const fit = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight, pr = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); if (U) U.uRes.value.set(w * pr, h * pr);
  };
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  hud.innerHTML = '<div class="cbig" style="font-size:22px">바다로 나가는 중…</div>';
  const scene = new THREE.Scene();
  const R = await buildRaftScene(scene, { touch: TOUCH }); U = R.U;
  const { raftG, info } = R, RI = info.raft, SEA_Z = info.sea_z;
  fit();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h, n = performance.now();
    const sh = [Math.sin(n / 23) * shake * 0.04, Math.sin(n / 17) * shake * 0.04];
    placeRaftCam(cam, U, asp, info, { w: asp >= 1.6 ? 4.8 : Math.max(4.0, 4.8 * asp / 1.78), cy: 0.45, shake: sh });
  }
  // ---------- 뗏목 조각 ----------
  const rng = Math.random;
  const jitF = R.planks.map(() => (rng() - 0.5) * 0.07), jitB = R.planks.map(() => (rng() - 0.5) * 0.07);   // 갉아먹힌 끝이 들쭉날쭉하게
  const plankLen = RI.rows * RI.cell, logLen = RI.cols * RI.cell + 0.14;
  const drift = [];   // 떨어져 나간 조각: 바다로 떠내려가며 가라앉음
  function detach(mesh, dx, dy, spin = 1) {
    // 조각 가운데를 받침점으로 묶어서 제자리에서 돌며 떠내려가게
    const c = mesh.clone(); c.position.copy(mesh.position); c.scale.copy(mesh.scale); c.rotation.set(0, 0, 0); c.updateMatrix();
    const bb = new THREE.Box3().setFromObject(c), ctr = bb.getCenter(V(0, 0, 0));
    const o = new THREE.Group(); o.position.copy(ctr); c.position.sub(ctr); o.add(c); raftG.add(o);
    drift.push({ o, t0: G.S.t, dx, dy, spin: (rng() - 0.5) * 1.4 * spin, base: o.position.clone() });
    return { o, c };
  }
  /** 남은 뗏목 모양대로 판자 길이·통나무 길이·밧줄을 맞춤 */
  function syncRaft() {
    const r = G.S.raft, b = G.box();
    for (let k = 0; k < R.planks.length; k++) {
      const m = R.planks[k]; if (!m) continue;
      m.visible = k >= r.c0 && k <= r.c1;
      if (!m.visible) continue;
      const ya = b.y0 + (r.r0 > 0 ? jitF[k] : 0), yb = b.y1 + (r.r1 < RI.rows - 1 ? jitB[k] : 0);
      m.scale.z = (yb - ya) / plankLen; m.position.z = -(ya + yb) / 2;
    }
    R.logs.forEach((m, i) => {
      const y = RI.log_y[i]; m.visible = y > b.y0 + 0.02 && y < b.y1 - 0.02;
      m.scale.x = (b.x1 - b.x0 + 0.14) / logLen; m.position.x = (b.x0 + b.x1) / 2;
    });
    for (const rp of R.ropes) rp.mesh.visible = rp.col >= r.c0 && rp.col <= r.c1 && R.logs[rp.log].visible;
    U.uRaft.value.set(b.x0, b.y0, b.x1, b.y1);
  }
  syncRaft();
  // 갉아먹힐 줄 표시(빨간 띠가 깜빡) + 그 줄 판자가 덜덜
  const warnBand = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: 0, depthWrite: false }));
  warnBand.rotation.x = -Math.PI / 2; warnBand.renderOrder = 2; raftG.add(warnBand);
  // ---------- 상어 ----------
  const shark = new THREE.Group(); const sharkBody = R.shark.clone(); shark.add(sharkBody); scene.add(shark);
  // 물속 상어 몸이 비치는 어두운 그림자
  const sharkShade = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: '#1d5a6a', transparent: true, opacity: 0.32, depthWrite: false }));
  sharkShade.geometry.scale(1.05, 0.26, 1); sharkShade.rotation.order = 'XYZ'; sharkShade.rotation.x = -Math.PI / 2; scene.add(sharkShade);
  let shX = 2.4, shY = 0, shHead = Math.PI / 2, shTheta = 0;
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    c.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    raftG.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 24), new THREE.MeshBasicMaterial({ color: COLOR[k], transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; raftG.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; raftG.add(mark); }
    cats[k] = { ...c, ring, mark, ghosted: false };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  function toGhost(c) {
    c.object.traverse((o) => {
      if (!o.isMesh) return;
      const ms = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        const n = m.clone(); n.transparent = true; n.opacity = 0.6; n.depthWrite = false;
        if (n.color) n.color.lerp(new THREE.Color('#dff6ff'), 0.55);
        if (n.emissive) n.emissive.set('#2f6f8a');
        return n;
      });
      o.material = Array.isArray(o.material) ? ms : ms[0]; o.castShadow = false;
    });
    c.ghosted = true;
  }
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4, up = 0.8) {
    const mat = new THREE.MeshLambertMaterial({ color });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), mat); raftG.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.8 + Math.random() * 0.8);
      fx.push({ mesh: m, t0: G.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function splash(x, y, h = SEA_Z, big = 1) {
    burst(x, y, h, FOAM, Math.round(10 * big), 0.028 * big, 0.45 * big, 1.1 * big);
    ringFx(x, y, 0.05, 0.45 * big, FOAM, 0.6, h + 0.004);
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5, h = 0.016) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, h)); raftG.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 0.9 * (1 - q); } });
  }
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#21424c', transparent: true, opacity: 0.32, depthWrite: false });
  const fishObjs = new Map();   // 규칙의 물고기 → {o, sh}
  function fishFor(f, big) {
    let e = fishObjs.get(f);
    if (!e) {
      const o = (big ? R.fishBig : R.fishSmall).clone(); raftG.add(o);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(big ? RAFT.BIG_R : RAFT.SMALL_R, 24), shadowMat); sh.rotation.x = -Math.PI / 2; raftG.add(sh);
      e = { o, sh, big }; fishObjs.set(f, e);
    }
    return e;
  }
  // 파도 띠, 파문 고리
  const waveObjs = new Map(), ripObjs = new Map();
  const waveMat = new THREE.MeshLambertMaterial({ color: '#c9f1ec', emissive: '#3c8c8c', transparent: true, opacity: 0.85 });
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false });
  function arrows(dx, dy, n = 3, color = null) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), color ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }) : arrowMat); a.rotation.set(0, 0, -Math.PI / 2); g.add(a); a.userData.i = i; }
    g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(dy, dx);
    raftG.add(g); return g;
  }
  let shakeT = -9, popText = null, swellArrows = null, sharkLunge = -9;
  const pop = (text, color = '#fff') => { popText = { text, color, at: performance.now() }; };
  // ---------- 조작 ----------
  const input = { jump: false, push: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) { if (k === ' ') input.jump = true; if (k === 'k' || k === 'j' || k === 'enter') input.push = true; }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cjump">점프</button><button class="cpush rpush" style="background:${COLOR[human]}">냥!<i></i></button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · 뗏목에서 끝까지 버티기! 점프(또는 휴대폰 위로 휘두르기)로 파도를 넘고, 냥!으로 앞 고양이를 밀어요. 상어가 갉아먹는 줄(빨간 띠)은 피하기 · 빠지면 물귀신이 되어 냥!으로 폴짝 = 파문</p></div>`;
  } else pad.innerHTML = '<h3>관전 중</h3><p>컴퓨터 고양이들이 뗏목에서 버텨요</p>';
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob'), btn = pad.querySelector('.rpush'), jbtn = pad.querySelector('.cjump');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, Rr = r.width / 2;
    let dx = (e.clientX - cx) / Rr, dy = (e.clientY - cy) / Rr; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * Rr * 0.6}px, ${dy * Rr * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch {} stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    jbtn.addEventListener('pointerdown', (e) => { input.jump = true; e.preventDefault(); });
    btn.addEventListener('pointerdown', (e) => { input.push = true; e.preventDefault(); });
  }
  const mo = createMotion({ onJump: () => { input.jump = true; } });
  const onMotion = (ev) => mo.read(ev);
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && G.S.t < 0.9 ? '<div class="cbig">버텨라!</div>'
      : popText && nowMs - popText.at < 1300 ? `<div class="cbig" style="font-size:24px;color:${popText.color}">${popText.text}</div>` : '';
    const list = kinds.map((k) => { const p = P(k), out = p.ghost || p.sinkT >= 0; return `<span class="${out ? 'out' : ''}"><i style="background:${COLOR[k]}"></i>${out ? '👻' : ''}${NAMES[k]}</span>`; }).join('');
    let end = '';
    if (phase === 'end') end = `<div class="cend"><div style="color:#7fe3e0">결과</div>${G.ranking().map((k, i) => { const p = P(k), out = p.ghost || p.sinkT >= 0; return `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]} ${out ? '풍덩' : '끝까지 버팀!'}</div>`; }).join('')}</div>`;
    return `<div class="ctop"><b>바다 뗏목</b><span class="ctime">${Math.max(0, Math.ceil(G.S.dur - G.S.t))}초</span></div><div class="ccats">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    function onEvent(e) {
      const p = e.who && P(e.who);
      if (e.type === 'biteWarn') pop(`🦈 상어가 ${SIDE_NAME[e.side]}을 노린다!`, '#ffb0a0');
      if (e.type === 'bite') {
        sharkLunge = G.S.t; shakeT = G.S.t;
        const [dx, dy] = { R: [1, 0], L: [-1, 0], B: [0, 1], F: [0, -1] }[e.side];
        if (e.col >= 0) { const m = R.planks[e.col]; if (m) detach(m, dx * 0.35, 0, 1); }
        else {   // 판자 끝을 한 칸씩 물어뜯음: 조각 몇 개가 떠내려감
          const r = e.raft, y = e.side === 'B' ? -(RI.y0 + (e.row + 0.5) * RI.cell) : -(RI.y0 + (e.row + 0.5) * RI.cell);
          for (let k = r.c0; k <= r.c1; k += 2 + Math.floor(rng() * 2)) {
            const m = R.planks[k]; if (!m) continue;
            const d = detach(m, (rng() - 0.5) * 0.15, dy * 0.3, 1.6); d.c.scale.z = RI.cell * 0.9 / plankLen; d.c.position.z = 0; d.o.position.z = y; d.o.position.y = -0.02; drift[drift.length - 1].base.copy(d.o.position);
          }
        }
        R.logs.forEach((m, i) => { const yl = RI.log_y[i]; const b = G.box(); if (m.visible && !(yl > b.y0 + 0.02 && yl < b.y1 - 0.02)) detach(m, 0, dy * 0.25, 0.4); });
        syncRaft();
        const b = G.box(), ex = e.side === 'R' ? b.x1 : e.side === 'L' ? b.x0 : (b.x0 + b.x1) / 2, ey = e.side === 'B' ? b.y1 : e.side === 'F' ? b.y0 : (b.y0 + b.y1) / 2;
        splash(ex + dx * 0.15, ey + dy * 0.15, SEA_Z, 1.4);
        pop('콰직!', '#ffb0a0');
      }
      if (e.type === 'big') { if (e.onRaft) { burst(e.x, e.y, 0.05, '#ffd6a8', 8, 0.025, 0.35); ringFx(e.x, e.y, 0.1, 0.4, '#ffffff', 0.4); shakeT = G.S.t; } else splash(e.x, e.y, SEA_Z, 1); }
      if (e.type === 'small' && !e.onRaft) splash(e.x, e.y, SEA_Z, 0.45);
      if (e.type === 'bigHit' && p) { burst(p.x, p.y, 0.3, '#ffe27a', 6, 0.02, 0.2); if (e.who === human) pop('퍽! 큰 물고기!', '#ffd6a8'); }
      if (e.type === 'smallHit' && p) burst(p.x, p.y, 0.3, '#dff2ff', 4, 0.015, 0.15);
      if (e.type === 'waveWarn') { const g = arrows(e.dx, e.dy); const b = G.box(); g.position.copy(W(e.dx ? (e.dx > 0 ? b.x0 - 0.3 : b.x1 + 0.3) : 0, e.dy ? (e.dy > 0 ? b.y0 - 0.3 : b.y1 + 0.3) : 0, 0.12)); fx.push({ mesh: g, t0: G.S.t, dur: RAFT.WAVE_WARN, update: (q) => { g.children.forEach((a, i) => { a.position.x = (i - 1) * 0.2 + q * 0.12; a.visible = Math.floor(q * 9) % 2 === 0 || q > 0.6; }); } }); pop('🌊 파도가 온다! 점프!', '#d8f6f2'); }
      if (e.type === 'swellWarn') { pop('🌊 큰 너울! 반대로 버텨!', '#ffffff'); swellArrows = arrows(e.dx, e.dy, 4, '#ffffff'); swellArrows.position.copy(W(0, 0, 0.2)); }
      if (e.type === 'splash') { splash(e.x, e.y, SEA_Z, 1.1); if (e.who === human) pop('풍덩!', '#bfeeff'); }
      if (e.type === 'ghost') { pop(`👻 ${NAMES[e.who]} 물귀신이 됐다`, '#dff6ff'); }
      if (e.type === 'hop') { splash(e.x, e.y, SEA_Z, 0.8); }
      if (e.type === 'pushHit') { const q = P(e.target); burst(q.x, q.y, 0.25, '#ffffff', 6, 0.02, 0.25); }
      if (e.type === 'bump') burst(e.x, e.y, 0.2, '#ffffff', 3, 0.015, 0.15, 0.4);
      if (e.type === 'jump' && p) { /* 소리 자리 */ }
    }
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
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
              inputs[k] = { x, y, jump: input.jump, push: input.push }; input.jump = input.push = false;
            } else inputs[k] = raftBot(G, k, mem[k]);
          }
          G.step(1 / 60, inputs);
          for (const e of G.S.events) onEvent(e);
          G.S.events.length = 0;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      const St = G.S.t, b = G.box();
      R.update(nowMs / 1000);
      // ---- 뗏목 흔들림 · 너울 기울기 ----
      const sw = G.S.swell;
      let tilt = 0;
      if (sw) { const q = St < sw.go ? clamp01((St - sw.warn) / (sw.go - sw.warn)) * 0.25 : St < sw.end ? 1 : clamp01(1 - (St - sw.end) / 0.6); tilt = 0.06 * q; }
      const sdx = sw ? sw.dx : 0, sdy = sw ? sw.dy : 0;
      raftG.position.y = 0.012 * Math.sin(nowMs / 900) - tilt * 0.3;
      raftG.rotation.set(0.012 * Math.sin(nowMs / 1100) - sdy * tilt, 0, 0.01 * Math.sin(nowMs / 1300) - sdx * tilt);
      if (swellArrows) {
        swellArrows.visible = sw && St < sw.end;
        swellArrows.children.forEach((a, i) => { a.position.x = (i - 1.5) * 0.28 + ((nowMs / 600) % 1) * 0.28; a.material.opacity = 0.85; });
      }
      // ---- 갉아먹힐 줄 ----
      const bite = G.S.bite;
      warnBand.material.opacity = 0;
      for (let k = 0; k < R.planks.length; k++) if (R.planks[k]) R.planks[k].rotation.set(0, 0, 0);
      if (bite) {
        const q = clamp01((St - bite.t0) / (bite.at - bite.t0)), c = RI.cell;
        const bx = bite.side === 'R' ? b.x1 - c / 2 : bite.side === 'L' ? b.x0 + c / 2 : (b.x0 + b.x1) / 2;
        const by = bite.side === 'B' ? b.y1 - c / 2 : bite.side === 'F' ? b.y0 + c / 2 : (b.y0 + b.y1) / 2;
        warnBand.position.copy(W(bx, by, 0.006));
        warnBand.scale.set(bite.side === 'R' || bite.side === 'L' ? c : b.x1 - b.x0, bite.side === 'R' || bite.side === 'L' ? b.y1 - b.y0 : c, 1);
        warnBand.material.opacity = (0.18 + 0.25 * q) * (Math.sin(nowMs / (q > 0.6 ? 60 : 130)) > 0 ? 1 : 0.45);
        const shake = 0.025 * q * Math.sin(nowMs / 25);
        if (bite.side === 'R' && R.planks[G.S.raft.c1]) R.planks[G.S.raft.c1].rotation.z = shake;
        if (bite.side === 'L' && R.planks[G.S.raft.c0]) R.planks[G.S.raft.c0].rotation.z = shake;
        if (bite.side === 'B' || bite.side === 'F') for (let k = G.S.raft.c0; k <= G.S.raft.c1; k++) if (R.planks[k]) R.planks[k].rotation.x = shake * 0.3 * (bite.side === 'B' ? 1 : -1);
      }
      // ---- 떠내려가는 조각 ----
      for (let i = drift.length - 1; i >= 0; i--) {
        const d = drift[i], tt = St - d.t0;
        if (tt > 4) { raftG.remove(d.o); drift.splice(i, 1); continue; }
        d.o.position.set(d.base.x + d.dx * tt, d.base.y - Math.min(0.22, tt * 0.09) + 0.015 * Math.sin(tt * 4), d.base.z - d.dy * tt);
        d.o.rotation.set(0.15 * Math.sin(tt * 2), d.spin * tt, 0.2 * Math.sin(tt * 1.7));
      }
      // ---- 상어 ----
      {
        const hx = (b.x1 - b.x0) / 2 + 0.62, hy = (b.y1 - b.y0) / 2 + 0.45, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        let tx, ty, fast = 1;
        const lungeQ = clamp01((St - sharkLunge) / 0.9);
        if (bite) {
          const [dx, dy] = { R: [1, 0], L: [-1, 0], B: [0, 1], F: [0, -1] }[bite.side];
          const q = clamp01((St - bite.t0) / (bite.at - bite.t0));
          const off0 = dy > 0 ? 0.42 : 0.55, off = q > 0.7 ? off0 - (q - 0.7) / 0.3 * (off0 - 0.2) : off0;
          tx = dx ? (dx > 0 ? b.x1 + off : b.x0 - off) : cx + Math.sin(St * 0.8) * 0.3; ty = dy ? (dy > 0 ? b.y1 + off : b.y0 - off) : cy + Math.sin(St * 0.8) * 0.25;
          fast = 2.2;
          shTheta = Math.atan2((ty - cy) / hy, (tx - cx) / hx);
        } else {
          shTheta += dt * 0.55;
          tx = cx + Math.cos(shTheta) * hx; ty = cy + Math.sin(shTheta) * hy;
        }
        const ddx = tx - shX, ddy = ty - shY, dd = Math.hypot(ddx, ddy), mv = Math.min(dd, dt * 1.6 * fast);
        if (dd > 1e-4) { shX += ddx / dd * mv; shY += ddy / dd * mv; }
        let want = dd > 0.05 ? Math.atan2(ddy, ddx) : shHead;
        if (bite && dd < 0.25) want = Math.atan2(cy - shY, cx - shX);   // 다 오면 뗏목을 봄
        let da = Math.atan2(Math.sin(want - shHead), Math.cos(want - shHead)); shHead += da * Math.min(1, dt * 5);
        const rise = lungeQ < 1 ? Math.sin(Math.PI * lungeQ) * 0.16 : 0;
        shark.position.set(shX, SEA_Z - 0.17 + rise + 0.01 * Math.sin(nowMs / 400), -shY);
        sharkShade.position.set(shX, SEA_Z + 0.003, -shY); sharkShade.rotation.z = shHead;
        shark.rotation.set(0, shHead, lungeQ < 1 ? Math.sin(Math.PI * lungeQ) * 0.35 : 0.04 * Math.sin(nowMs / 300));
        sharkBody.scale.set(1, 1 + (lungeQ < 1 ? 0.08 * Math.sin(lungeQ * 30) : 0), 1);
        // 등지느러미 둘레 물결 자국
        if (Math.random() < dt * 6) ringFx(shX, shY, 0.05, 0.3, FOAM, 0.7, SEA_Z + 0.004);
      }
      // ---- 물고기 ----
      for (const [f, big] of [...G.S.big.map((f) => [f, true]), ...G.S.small.map((f) => [f, false])]) {
        const tt = St - f.t0, dur = f.hit - f.t0, back = 0.55;
        if (tt > dur + back + 0.5) { const e = fishObjs.get(f); if (e) { raftG.remove(e.o); raftG.remove(e.sh); fishObjs.delete(f); } continue; }
        const e = fishFor(f, big);
        const onR = G.onRaft(f.x, f.y), floorH = onR ? 0.03 : SEA_Z;
        let x, y, h, pitch, head = Math.atan2(f.y - f.from[1], f.x - f.from[0]);
        if (tt < dur) {
          const q = tt / dur; x = f.from[0] + (f.x - f.from[0]) * q; y = f.from[1] + (f.y - f.from[1]) * q;
          const H = big ? 1.25 : 0.65; h = SEA_Z + (floorH - SEA_Z) * q + H * 4 * q * (1 - q);
          pitch = Math.atan2(H * 4 * (1 - 2 * q) / dur, Math.hypot(f.x - f.from[0], f.y - f.from[1]) / dur);
          e.sh.visible = onR || q > 0.3; e.sh.position.copy(W(f.x, f.y, onR ? 0.008 : SEA_Z + 0.003)); e.sh.scale.setScalar(0.35 + 0.65 * q); e.sh.material.opacity = 0.32;
        } else if (onR && tt < dur + back) {   // 뗏목 위에서 펄떡
          const q = (tt - dur) / back; x = f.x; y = f.y; h = 0.03 + Math.abs(Math.sin(q * Math.PI * 3)) * 0.06 * (1 - q); pitch = Math.sin(q * 40) * 0.6; e.sh.visible = false;
        } else {   // 다시 바다로 퐁
          const q = clamp01((tt - dur - (onR ? back : 0)) / 0.5); x = f.x + (f.from[0] - f.x) * q * 0.5; y = f.y + (f.from[1] - f.y) * q * 0.5;
          h = floorH + 0.35 * 4 * q * (1 - q) + (SEA_Z - 0.1 - floorH) * q * q; head += Math.PI; pitch = -0.4; e.sh.visible = false;
        }
        e.o.position.copy(W(x, y, h + (big ? 0.07 : 0.02)));
        e.o.rotation.set(0, head, pitch); e.o.rotation.order = 'YZX';
      }
      // ---- 파도 ----
      for (const w of G.S.waves) {
        let o = waveObjs.get(w);
        if (w.done || St < w.go) { if (o && w.done) { raftG.remove(o); waveObjs.delete(w); } continue; }
        if (!o) { const g = new THREE.CapsuleGeometry(0.07, 1, 6, 12); g.rotateZ(Math.PI / 2); g.scale(1, 0.8, 1.6); o = new THREE.Mesh(g, waveMat); raftG.add(o); waveObjs.set(w, o); o.rotation.y = w.dx ? Math.PI / 2 : 0; }
        const s = w.s ?? w.s0, len = (w.dx ? b.y1 - b.y0 : b.x1 - b.x0) + 0.5;
        o.scale.x = len;
        o.position.copy(w.dx ? W(w.dx * (s - RAFT.WAVE_BAND / 2), (b.y0 + b.y1) / 2, 0.04) : W((b.x0 + b.x1) / 2, w.dy * (s - RAFT.WAVE_BAND / 2), 0.04));
      }
      // ---- 파문 ----
      for (const r of G.S.ripples) {
        let o = ripObjs.get(r);
        if (r.done) { if (o) { raftG.remove(o); ripObjs.delete(r); } continue; }
        if (!o) { o = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 64), new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; raftG.add(o); ripObjs.set(r, o); }
        o.scale.setScalar(Math.max(0.01, r.r)); o.position.copy(W(r.x, r.y, 0.018)); o.material.opacity = 0.85 * (1 - r.r / RAFT.RIP_MAX);
      }
      // ---- 고양이 ----
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object, tt = St + kinds.indexOf(p.kind) * 0.3;
        o.scale.setScalar(S);
        if (p.ghost) {
          if (!c.ghosted) toGhost(c);
          const hop = clamp01((St - p.hopT) / 0.55), hz = hop < 1 ? 0.32 * 4 * hop * (1 - hop) : 0;
          o.position.copy(W(p.x, p.y, SEA_Z - 0.16 + 0.025 * Math.sin(nowMs / 320 + kinds.indexOf(p.kind)) + hz));
          o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
          c.poseMix([[hz > 0 ? 'Jump_Loop' : 'Swim_Idle_Loop', Math.floor(tt * 10) / 10, 1]]);
          c.ring.visible = false; if (c.mark) c.mark.position.copy(W(p.x, p.y, SEA_Z + 0.42 + hz));
          continue;
        }
        const sink = p.sinkT >= 0 ? clamp01(p.sinkT / RAFT.SINK_T) : 0;
        o.position.copy(W(p.x, p.y, p.z - sink * 0.42 + (sink > 0 ? SEA_Z * Math.min(1, sink * 3) : 0)));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);
        const sp = Math.hypot(p.vx, p.vy);
        let mix;
        if (sink > 0) mix = [['Swim_Idle_Loop', tt, 1]];
        else if (p.stun > 0.2) mix = [['Hit_Knockback', 0.15 + (1 - p.stun) * 0.3, 1]];
        else if (St - (p.pushT ?? -9) < 0.35) mix = [['Punch_Jab', (St - p.pushT) * 1.6, 1]];
        else if (p.z > 0.01) mix = [['Jump_Loop', tt * 0.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(St, 1);
        c.ring.visible = sink === 0; c.ring.position.copy(W(p.x, p.y, 0.008)); c.ring.scale.setScalar(1 - Math.min(0.5, p.z * 2));
        if (c.mark) c.mark.position.copy(W(p.x, p.y, p.z + 0.55 + 0.02 * Math.sin(nowMs / 150)));
      }
      // ---- 휴대폰 버튼 ----
      const me = human && P(human);
      if (btn && me) {
        let mode, fill;
        if (me.ghost) { mode = 'ghost'; fill = 1 - clamp01(me.ghostCd / RAFT.GHOST_CD); }
        else { mode = 'push'; fill = 1 - clamp01(me.pushCD / RAFT.PUSH_CD); }
        if (btn.dataset.mode !== mode) {
          btn.dataset.mode = mode;
          btn.innerHTML = (mode === 'ghost' ? '👻 폴짝<small style="color:#fff">파문</small>' : '냥!') + '<i></i>';
          btn.style.background = mode === 'ghost' ? '#3f8ea6' : COLOR[human];
          jbtn.style.visibility = mode === 'ghost' ? 'hidden' : '';
        }
        const bar = btn.querySelector('i'); if (bar) bar.style.width = `${Math.round(fill * 100)}%`;
      }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (St - f.t0) / f.dur; if (q >= 1) { raftG.remove(f.mesh); f.mesh.traverse?.((m) => m.geometry?.dispose()); fx.splice(i, 1); } else if (q >= 0) f.update(q, St - f.t0); }
      placeCam(Math.max(0, 1 - (St - shakeT) / 0.4));
      renderer.render(scene, cam);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 3000) { cleanup(); resolve(G.ranking()); return; }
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
    window.__raft = { G, cats, input, scene, R, cam };
  });
}

/** 바다 뗏목 전용 모양 (CAVE_CSS 위에 덧붙임) */
export const RAFT_CSS = `
#pad .cave-pad .cbtns .rpush{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}
#pad .cave-pad .cbtns .rpush i{position:absolute;left:0;bottom:0;height:6px;background:#ffe27a}
#pad .cave-pad .cbtns .rpush small{font-size:11px}
`;
