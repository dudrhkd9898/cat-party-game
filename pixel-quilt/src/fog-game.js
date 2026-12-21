// 2대2 미니게임 "안개 미로"(가제) 화면 — 첫 판 (2026-12-21, 회색 기본 도형 시험판: 재미·밸런스가 맞으면 비주얼을 입힘)
// 규칙은 game/fog-rules.js. 여기서는 그리기(TV 좌우 분할: 왼쪽 = 탈출 팀, 오른쪽 = 괴물 팀, 낮은 어깨너머 원근 카메라) + 휴대폰 조작 + 컴퓨터 고양이.
// - 탈출 팀 화면: 밤 안개 + 손전등(시점이 보는 쪽을 비춤, 켜면 8m · 끄면 둘레 1.5m만).
// - 괴물 팀 화면: 더 높은 어깨너머, 둘레 3m만 어슴푸레(밤눈) + 벽 너머로 번지는 손전등 빛 + 발소리 파문.
// - 움직이기: 조이스틱(시점이 보는 쪽 기준, 살짝 = 살금살금, 끝까지 = 달리기). 키보드 방향키·WASD, Shift = 살금살금.
// - 시점: 조작판을 좌우로 끌거나 휴대폰을 돌려(기울기 켜면) 화면 방향을 돌림, 가운데 = 짝이 보는 쪽. 탈출 팀 시점은 손전등 켜고 끄기. 키보드 Q·E, F = 손전등.
// runFogGame()은 끝나면 결과(이긴 팀·진 팀, MVP, 주운 물건·잡힌 횟수)를 돌려줌(말판 2대2 룰렛에 붙일 때 그대로 씀).
import * as THREE from 'three';
import { createFog, fogBot, FOG, FOG_ROLE, dirOf, yawOf } from './game/fog-rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const FOG_TEAM = [{ name: '탈출 팀', color: '#e8c25a' }, { name: '괴물 팀', color: '#8a5fd0' }];
const W = (x, y, h = 0) => V(x, h, -y);
const gray = (v, e = 0) => new THREE.MeshLambertMaterial({ color: new THREE.Color(v, v, v), emissive: new THREE.Color(e, e, e), flatShading: true });
const NIGHT = '#0b0e16';
const ITEM_ICON = { cap: '🧢', box: '📦', band: '➰' };
const ITEM_NAME = { cap: '병뚜껑', box: '상자', band: '고무줄' };

function makeCat(kind) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: COLOR[kind] });
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 4, 10), m); cap.position.y = 0.2; g.add(cap);
  for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), m); e.position.set(x * 0.06, 0.41, 0); g.add(e); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.03), gray(0.3)); nose.position.set(0, 0.28, -0.11); g.add(nose);
  return g;
}
function makeMonster() {
  const g = new THREE.Group(), m = gray(0.16); m.transparent = true;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.42, 4, 12), m); body.position.y = 0.52; g.add(body);
  for (const x of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); e.position.set(x * 0.11, 0.8, -0.27); g.add(e);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), m); h.position.set(x * 0.17, 1.02, 0); h.rotation.z = -x * 0.35; g.add(h);
  }
  return g;
}
function makeItem(kind) {
  const m = gray(0.95, 0.12);
  if (kind === 'cap') { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14), m); return o; }
  if (kind === 'box') { const o = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.13), m); return o; }
  const o = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 18), m); o.rotation.x = Math.PI / 2; return o;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[탈출 고양이, 시점], [괴물, 괴물 시점]]), human(내 고양이, null이면 관전), role(내 역할), seed, still(초: 그때까지 컴퓨터로 돌리고 멈춤, 사진용)
 */
export async function runFogGame({ host, pad, teams, human = null, role = null, seed = Date.now() & 0xffffff, still = null, top = false }) {
  const padOld = pad.innerHTML;
  const G = createFog(teams, { seed, roles: human && role ? { [human]: role } : {} });
  const S = G.S, F = G.F;
  const kinds = S.players.map((p) => p.kind);
  const me = human ? S.players.find((p) => p.kind === human) : null;
  const myTeam = me ? me.team : -1;
  const roleOf = (team, r) => S.players.find((p) => p.team === team && p.role === r);
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = `position:absolute;inset:0;overflow:hidden;background:${NIGHT};z-index:5`;
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const LOWH = 360;
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setPixelRatio(Math.min(1, LOWH / Math.max(1, h))); renderer.setSize(w, h); };
  fit();
  renderer.setScissorTest(true);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud boat-hud fog-hud'; wrap.appendChild(hud);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  const fogCat = new THREE.FogExp2(NIGHT, 0.16), fogMon = new THREE.FogExp2('#10141e', 0.5);
  const hemi = new THREE.HemisphereLight('#6d7ea8', '#1a1a1a', 0.35); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#8ea0c8', 0.18); moon.position.set(-3, 10, 4); scene.add(moon);

  // ---------- 미로 ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S.W + 8, S.H + 8), gray(0.3)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const hedgeM = gray(0.42), postM = gray(0.36);
  const walls = G.rects.filter((r) => !r.gate);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(box, hedgeM, walls.length);
  const mtx = new THREE.Matrix4();
  walls.forEach((r, k) => {
    const h = F.WALL_H * (r.post ? 1.04 : 0.96 + ((r.i * 7 + r.j * 13) % 5) * 0.02);
    mtx.compose(W((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, h / 2), new THREE.Quaternion(), V(r.x1 - r.x0 + (r.post ? 0.02 : 0), h, r.y1 - r.y0 + (r.post ? 0.02 : 0)));
    inst.setMatrixAt(k, mtx);
  });
  scene.add(inst);
  // 출구 문(물건 3개를 모으면 열림)
  const gates = G.rects.filter((r) => r.gate).map((r) => {
    const g = new THREE.Group(); g.position.copy(W((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2));
    for (let k = -2; k <= 2; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), gray(0.6)); b.position.set(k * 0.24, 0.7, 0); g.add(b); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.06), gray(0.6)); top.position.y = 1.4; g.add(top);
    scene.add(g);
    // 열린 뒤 바깥의 밝은 빛(새벽빛)
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0, depthWrite: false }));
    glow.position.copy(W((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 + r.gate.side * 0.4, 1.1)); scene.add(glow);
    return { g, glow };
  });
  // 빈터의 표지물: 석상(상자 쌓기) · 가로등(따뜻한 빛)
  for (const c of S.maze.clear) {
    const x = G.cx(c.i) + F.PITCH / 2, y = G.cy(c.j) + F.PITCH / 2;
    if (c.kind === 'statue') {
      const g = new THREE.Group(); g.position.copy(W(x, y));
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), gray(0.62)); base.position.y = 0.15; g.add(base);
      const bod = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.3, 4, 10), gray(0.7)); bod.position.y = 0.55; g.add(bod);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), gray(0.7)); e.position.set(s * 0.09, 0.9, 0); g.add(e); }
      scene.add(g);
    } else {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6), gray(0.25)); pole.position.copy(W(x, y, 0.9)); scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd98a' })); bulb.position.copy(W(x, y, 1.85)); scene.add(bulb);
      const l = new THREE.PointLight('#ffc874', 2.2, 4.5, 1.6); l.position.copy(W(x, y, 1.7)); scene.add(l);
    }
  }
  // 물건
  const items = S.items.map((it) => { const o = makeItem(it.kind); scene.add(o); return o; });

  // ---------- 고양이·괴물 ----------
  const catRun = roleOf(0, 'run'), catLook = roleOf(0, 'look'), monRun = roleOf(1, 'mon'), monLook = roleOf(1, 'mlook');
  const catG = makeCat(catRun.kind); scene.add(catG);
  const monG = makeMonster(); scene.add(monG);
  // 손전등(시점이 보는 쪽), 꺼지면 둘레만 어슴푸레
  const torch = new THREE.SpotLight('#fff3d6', 5, F.LIGHT_ON + 1, F.LIGHT_CONE, 0.85, 1.4); scene.add(torch); scene.add(torch.target);
  const dim = new THREE.PointLight('#9fb0d8', 0.7, F.LIGHT_OFF + 0.6, 1.5); scene.add(dim);
  // 괴물 밤눈(괴물 화면에서만)
  const nightEye = new THREE.PointLight('#a8b4d0', 1.0, F.MON_SEE + 1, 1.4); scene.add(nightEye);
  // 괴물 화면 표시: 손전등 빛 번짐(벽 너머) · 발소리 파문
  const glowSp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffe8a8', transparent: true, opacity: 0.25, depthTest: false, depthWrite: false, fog: false }));
  glowSp.renderOrder = 8; scene.add(glowSp);
  const ripples = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 9; scene.add(m); return m; });

  const cams = [new THREE.PerspectiveCamera(66, 1, 0.05, 60), new THREE.PerspectiveCamera(62, 1, 0.05, 60)];
  const camS = [null, null], pitchS = [0, 0];
  const myLookTeam = me && (me.role === 'look' || me.role === 'mlook') ? me.team : -1;
  /** 어깨너머 카메라. 벽에 가리면 몸 쪽으로 당김 */
  function placeCam(ti, snap) {
    const b = ti ? S.mon : S.cat, yaw = S.yaw[ti], [fx, fy] = dirOf(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
    const back = ti ? 2.3 : 1.2, side = ti ? 0.5 : 0.24, hgt = ti ? 1.7 : 0.7, lookH = ti ? 0.5 : 0.38, ahead = 3.2;
    let k = 1, sd = side;
    search: for (const sf of [1, 0]) for (const f of [1, 0.85, 0.7, 0.55, 0.4, 0.3]) { const px = b.x - fx * back * f + rx * side * sf, py = b.y - fy * back * f + ry * side * sf; k = f; sd = side * sf; if (G.clearLine(b.x, b.y, px, py, 0.06)) break search; }
    const want = { x: b.x - fx * back * k + rx * sd, y: b.y - fy * back * k + ry * sd, h: hgt - (1 - k) * (ti ? 0.6 : 0.15) };
    const c = camS[ti] || (camS[ti] = { ...want });
    const a = snap ? 1 : 0.35; c.x += (want.x - c.x) * a; c.y += (want.y - c.y) * a; c.h += (want.h - c.h) * a;
    cams[ti].position.copy(W(c.x, c.y, c.h));
    // 시점 담당이 휴대폰을 위아래로 든 만큼 고개를 듦(사람이 맡은 팀만, 규칙에는 영향 없음)
    pitchS[ti] += ((myLookTeam === ti ? input.pitch : 0) - pitchS[ti]) * (snap ? 1 : 0.3);
    cams[ti].lookAt(W(b.x + fx * ahead, b.y + fy * ahead, lookH + Math.tan(pitchS[ti]) * ahead));
  }

  // ---------- 효과 ----------
  const toasts = [], toast = (team, text, color = '#fff') => toasts.push({ team, text, color, at: S.t });
  let shakeT = [-9, -9];
  // ---------- 조작 ----------
  const input = { sx: 0, sy: 0, yawD: 0, center: false, light: null, gyro: null, pitch: 0 };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) keys.add(k); else keys.delete(k);
    if (down && !e.repeat) { if (k === 'c') input.center = true; if (k === 'f' && me?.role === 'look') input.light = !S.light; }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  let stickEl = null, knob = null, stickId = null, lightBtn = null, nearBar = null, gyBtn = null, sensEl = null;
  if (!human) pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 짝지어 미로를 헤매고 쫓아요</p>`;
  else if (me.role === 'run' || me.role === 'mon') {
    const run = me.role === 'run', tc = FOG_TEAM[me.team], mate = S.players.find((q) => q.team === me.team && q !== me);
    pad.innerHTML = `<div class="cave-pad fpad">
      <div class="mrole" style="border-color:${tc.color}"><b>${run ? '🐾' : '👹'}</b><span>너는 <b>${FOG_ROLE[me.role]}</b> · ${tc.name}<br><small>${NAMES[mate.kind]}(컴퓨터)가 시점을 돌려요 · 조이스틱은 화면이 보는 쪽 기준</small></span></div>
      <div class="stick"><div class="knob"></div></div>
      <div class="cbtns">${run ? '<div class="fnear" title="괴물이 가까움"><div></div><span>괴물</span></div>' : ''}<p class="chint" style="max-width:120px">${run ? '살짝 밀면 살금살금(조용) · 끝까지 밀면 달리기(발소리!)' : '빛·발소리 파문을 쫓아 0.5m 안에 닿으면 잡아요'}</p></div>
      <p class="chint">키보드: 방향키·WASD${run ? ', Shift = 살금살금' : ''}</p></div>`;
    stickEl = pad.querySelector('.stick'); knob = pad.querySelector('.knob'); nearBar = pad.querySelector('.fnear div');
    const move = (e) => {
      const r = stickEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
      let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      input.sx = dx; input.sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
    };
    stickEl.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch {} move(e); e.preventDefault(); });
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) move(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; input.sx = input.sy = 0; knob.style.transform = ''; } };
    stickEl.addEventListener('pointerup', end); stickEl.addEventListener('pointercancel', end);
  } else {
    const cat = me.role === 'look', tc = FOG_TEAM[me.team], mate = S.players.find((q) => q.team === me.team && q !== me);
    pad.innerHTML = `<div class="bpad gun fpad">
      <div class="mrole" style="border-color:${tc.color}"><b>${cat ? '🔦' : '👁'}</b><span>너는 <b>${FOG_ROLE[me.role]}</b> · ${tc.name}<br><small>${NAMES[mate.kind]}(컴퓨터)가 움직여요 · 짝은 내가 보는 쪽 기준으로 걸어요</small></span></div>
      <div class="aimpad"><span>📱 휴대폰을 가로로 세워 들고<br>보고 싶은 쪽으로 돌리기(위·아래도)<br><small>여기를 누르면 센서가 켜져요 · 끌어서 돌려도 돼요</small></span></div>
      <div class="gside">${cat ? `<button class="fire flight" style="background:#e8c25a">🔦 손전등<small>켜짐</small></button>${'<div class="fnear" title="괴물이 가까움"><div></div><span>괴물</span></div>'}` : ''}
        <button class="sub gc">⊙ 짝이 보는 쪽</button><button class="sub gy">📱 센서 켜기</button><div class="fsens">센서 꺼짐</div></div>
      <p class="chint">키보드: Q·E(←→) = 돌리기, C = 짝이 보는 쪽${cat ? ', F = 손전등' : ''}</p></div>`;
    const ap = pad.querySelector('.aimpad'); let aid = null, lx = 0;
    ap.addEventListener('pointerdown', (e) => { aid = e.pointerId; lx = e.clientX; try { ap.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); if (!input.gyro) sensorOn(); });
    ap.addEventListener('pointermove', (e) => { if (e.pointerId !== aid) return; input.yawD += (e.clientX - lx) * 0.012; lx = e.clientX; });
    const aend = (e) => { if (e.pointerId === aid) aid = null; }; ap.addEventListener('pointerup', aend); ap.addEventListener('pointercancel', aend);
    pad.querySelector('.gc').addEventListener('click', () => { input.center = true; if (input.gyro) input.gyro.prev = null; });
    lightBtn = pad.querySelector('.flight'); nearBar = pad.querySelector('.fnear div');
    if (lightBtn) lightBtn.addEventListener('click', () => { input.light = !S.light; });
    gyBtn = pad.querySelector('.gy'); sensEl = pad.querySelector('.fsens');
    gyBtn.addEventListener('click', () => { if (input.gyro) { input.gyro = null; input.pitch = 0; gyBtn.textContent = '📱 센서 켜기'; gyBtn.classList.remove('on'); } else sensorOn(); });
  }
  // ---------- 휴대폰 = VR 창 (2026-12-21 사용자: 가로로 세워 들고 보고 싶은 쪽으로 돌리면 화면도 그쪽) ----------
  // 휴대폰 뒷면이 향하는 방향(지구 기준)을 매번 계산해서, 좌우로 돈 만큼 시점을 돌리고 위아래로 든 만큼 고개를 듦.
  // 방위 값(alpha·beta·gamma)을 하나씩 쓰지 않고 셋을 합친 방향을 써서, 세워 들어도 눕혀 들어도 같게 돎.
  async function sensorOn() {
    // 아이폰은 허락을 물어야 센서가 옴. 허락이 '아니오'로 와도 안드로이드는 그냥 오는 경우가 있어서 듣기는 켜 둠
    let asked = 'none';
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) asked = await DeviceOrientationEvent.requestPermission(); } catch { asked = 'error'; }
    input.gyro = { prev: null, n: 0, at: performance.now(), asked };
    if (gyBtn) { gyBtn.textContent = '📱 센서 끄기'; gyBtn.classList.add('on'); }
  }
  /** 휴대폰 뒷면 방향 → [방위(오른쪽으로 돌면 +, 라디안), 고개(위 +, 라디안)] */
  function backDir(a, b, g) {
    const ra = a * Math.PI / 180, rb = b * Math.PI / 180, rg = g * Math.PI / 180;
    const cA = Math.cos(ra), sA = Math.sin(ra), cB = Math.cos(rb), sB = Math.sin(rb), cG = Math.cos(rg), sG = Math.sin(rg);
    // R = Rz(alpha)·Rx(beta)·Ry(gamma) 의 세 번째 열(휴대폰 z축)을 뒤집은 것 = 뒷면 방향(동·북·위)
    const zx = cA * sG + sA * sB * cG, zy = sA * sG - cA * sB * cG, zz = cB * cG;
    const vx = -zx, vy = -zy, vz = -zz;
    return [Math.atan2(vx, vy), Math.asin(Math.max(-1, Math.min(1, vz)))];
  }
  const onOrient = (ev) => {
    const Gy = input.gyro; if (!Gy || ev.alpha == null || ev.beta == null || ev.gamma == null) return;
    const [hd, el] = backDir(ev.alpha, ev.beta, ev.gamma);
    Gy.n++;
    if (Gy.prev != null && Math.cos(el) > 0.15) { let d = hd - Gy.prev; d = Math.atan2(Math.sin(d), Math.cos(d)); input.yawD += d; }   // 똑바로 위·아래를 볼 때는 방위가 흔들려서 안 씀
    Gy.prev = hd; input.pitch = Math.max(-1.0, Math.min(0.9, el));
  };
  addEventListener('deviceorientation', onOrient);
  function humanInput() {
    if (me.role === 'run' || me.role === 'mon') {
      let sx = input.sx, sy = input.sy;
      const kx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
      const ky = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
      if (kx || ky) { const n = Math.hypot(kx, ky), m = keys.has('shift') ? 0.5 : 1; sx = kx / n * m; sy = ky / n * m; }
      return { sx, sy };
    }
    const kq = (keys.has('q') || keys.has('arrowleft') ? 1 : 0) - (keys.has('e') || keys.has('arrowright') ? 1 : 0);
    const o = { yawD: -input.yawD + kq * 2.4 / 60, center: input.center };
    if (input.light != null) o.light = input.light;
    input.yawD = 0; input.center = false; input.light = null;
    return o;
  }

  // ---------- 진행 ----------
  const tm = [{}, {}], mem = Object.fromEntries(S.players.map((p) => [p.kind, tm[p.team]]));
  let phase = still != null ? 'go' : 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, lastBuzz = 0;
  const lastNoise = [];
  function stepOnce() {
    const inputs = {};
    for (const k of kinds) inputs[k] = k === human ? humanInput() : fogBot(G, k, mem[k]);
    G.step(1 / 60, inputs);
    for (const e of S.events) {
      if (e.type === 'step' || (e.type === 'pick' && S.noise.length && S.noise.at(-1).big)) lastNoise.push({ x: e.x ?? S.cat.x, y: e.y ?? S.cat.y, t: S.t, big: e.type === 'pick' });
      switch (e.type) {
        case 'pick': toast(0, `${ITEM_ICON[S.items[e.item].kind]} ${ITEM_NAME[S.items[e.item].kind]}! ${e.have}/${F.NEED}`, '#ffe27a'); toast(1, '딸랑! 뭔가 주웠다', '#ffe27a'); break;
        case 'open': toast(0, '🚪 출구가 열렸어요! (위·아래)', '#9ff7e0'); toast(1, '🚪 출구가 열렸다! 막아라', '#ff9a8a'); break;
        case 'catch': shakeT = [S.t, S.t]; toast(0, `잡혔다! (${e.n}/${F.CATCHES})${e.drop != null ? ' 물건 하나 떨어뜨림' : ''}`, '#ff9a8a'); toast(1, `잡았다! (${e.n}/${F.CATCHES})`, '#ffe27a'); break;
        default:
      }
    }
    while (lastNoise.length && S.t - lastNoise[0].t > 1.2) lastNoise.shift();
  }
  if (still != null) { while (S.t < still && !S.over) stepOnce(); }

  const half = (ti) => {
    const cr = S.players.filter((p) => p.team === ti).map((p) => `<i style="background:${COLOR[p.kind]}"></i>${NAMES[p.kind]}${p.kind === human ? '(나)' : ''} ${FOG_ROLE[p.role]}`).join(' · ');
    const tl = toasts.filter((o) => o.team === ti && S.t - o.at < 1.6).slice(-3).map((o, i) => `<div class="mtoast" style="left:50%;top:${28 + i * 8 - ((S.t - o.at) / 1.6) * 5}%;color:${o.color}">${o.text}</div>`).join('');
    let info = '';
    if (ti === 0) {
      const bag = S.items.filter((it) => it.taken).map((it) => ITEM_ICON[it.kind]).join('') || '—';
      info = `<div class="finfo"><span>모은 것 ${bag} <b>${S.cat.have}/${F.NEED}</b></span><span>${'❤'.repeat(F.CATCHES - S.cat.caught)}${'♡'.repeat(S.cat.caught)}</span><span>${S.light ? '🔦 켜짐' : '🌑 꺼짐'}</span>${S.cat.safeT > 0 ? '<span>✨ 안 잡힘</span>' : ''}${S.open ? '<span class="fopen">🚪 출구 열림</span>' : ''}</div>`;
      if (S.near > 0) info += `<div class="fvig" style="opacity:${(S.near * 0.8).toFixed(2)}"></div>`;
    } else {
      info = `<div class="finfo"><span>잡은 횟수 <b>${S.cat.caught}/${F.CATCHES}</b></span>${S.glow ? '<span>🔦 빛이 보인다</span>' : ''}${lastNoise.some((n) => S.t - n.t < 0.6) ? '<span>👂 발소리!</span>' : ''}${S.open ? '<span class="fopen">🚪 출구가 열렸다</span>' : ''}</div>`;
    }
    return `<div class="bhalf" style="left:${ti * 50}%;border-color:${FOG_TEAM[ti].color}"><div class="bteam" style="background:${FOG_TEAM[ti].color}">${FOG_TEAM[ti].name}<small>${cr}</small></div>${info}${tl}</div>`;
  };
  const hudHTML = () => {
    const nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>` : '';
    let end = '';
    if (phase === 'end') {
      const r = G.result(), why = { escape: '탈출 성공!', catch: '두 번 잡았다!', time: '시간 끝! 아직 미로 안' }[r.why];
      end = `<div class="cend"><div style="color:${FOG_TEAM[r.winnerTeam].color}">${FOG_TEAM[r.winnerTeam].name} 승리 · ${why}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${FOG_ROLE[r.role[k]]}${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}<div style="font-size:13px;color:#d8d3c4">주운 물건 ${r.picks} · 잡힌 횟수 ${r.caught} · ${r.time.toFixed(0)}초</div></div>`;
    }
    return `${half(0)}${half(1)}<div class="btop"><span class="ctime">${phase === 'count' ? '' : `${Math.max(0, Math.ceil(S.dur - S.t))}초`}</span></div>${big}${end}`;
  };

  function draw(dt, snap = false) {
    const nowMs = performance.now();
    // 고양이·괴물
    const c = S.cat, mo = S.mon;
    catG.position.copy(W(c.x, c.y, Math.abs(Math.sin(S.t * (c.running ? 16 : 9))) * Math.min(0.05, Math.hypot(c.vx, c.vy) * 0.03)));
    catG.rotation.y = c.face; catG.visible = c.safeT <= 0 || Math.floor(nowMs / 120) % 2 === 0;
    monG.position.copy(W(mo.x, mo.y, Math.abs(Math.sin(S.t * 7)) * Math.min(0.06, Math.hypot(mo.vx, mo.vy) * 0.03)));
    monG.rotation.y = mo.face;
    // 손전등: 시점이 보는 쪽
    const [fx, fy] = dirOf(S.yaw[0]);
    torch.position.copy(W(c.x, c.y, 0.45)); torch.target.position.copy(W(c.x + fx * 4, c.y + fy * 4, 0.15 + Math.tan(pitchS[0]) * 4));
    torch.intensity = S.light ? 5 : 0; dim.position.copy(W(c.x, c.y, 0.5)); dim.intensity = S.light ? 0.25 : 0.7;
    nightEye.position.copy(W(mo.x, mo.y, 1.1));
    // 물건·문
    S.items.forEach((it, k) => { const o = items[k]; o.visible = !it.taken; o.position.copy(W(it.x, it.y, 0.12 + Math.sin(nowMs / 400 + k) * 0.03)); if (it.kind !== 'band') o.rotation.y = nowMs / 900 + k; else o.rotation.z = nowMs / 900 + k; });
    gates.forEach((gt) => { gt.g.visible = !S.open; gt.glow.material.opacity = S.open ? 0.55 + Math.sin(nowMs / 300) * 0.15 : 0; });
    // 좌우 반쪽 그리기
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), hw2 = Math.floor(w / 2);
    for (const ti of [0, 1]) {
      placeCam(ti, snap);
      if (S.t - shakeT[ti] < 0.4) { const k = (1 - (S.t - shakeT[ti]) / 0.4) * 0.06; cams[ti].position.x += Math.sin(nowMs / 23) * k; cams[ti].position.y += Math.sin(nowMs / 17) * k; }
      const monPass = ti === 1;
      scene.fog = monPass ? fogMon : fogCat;
      hemi.intensity = monPass ? 0.12 : 0.35; moon.intensity = monPass ? 0.05 : 0.18;
      nightEye.visible = monPass;
      monG.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = monPass ? 0.4 : 1; } });   // 괴물 화면에서는 제 몸이 길을 가리지 않게 반투명
      glowSp.visible = monPass && S.glow; glowSp.position.copy(W(c.x, c.y, 1.0)); glowSp.material.opacity = 0.18 + 0.08 * Math.sin(nowMs / 200);
      ripples.forEach((m, k) => { const n = lastNoise[lastNoise.length - 1 - k]; m.visible = monPass && !!n; if (n) { const q = (S.t - n.t) / 1.2; m.position.copy(W(n.x + Math.sin(n.t * 13) * 0.6, n.y + Math.cos(n.t * 11) * 0.6, 0.05)); m.scale.setScalar((n.big ? 1.2 : 0.4) + q * (n.big ? 2.2 : 1.0)); m.material.opacity = (1 - q) * 0.7; } });
      cams[ti].aspect = hw2 / h; cams[ti].updateProjectionMatrix();
      renderer.setViewport(ti * hw2, 0, hw2, h); renderer.setScissor(ti * hw2, 0, hw2, h);
      if (top && ti === 1) { scene.fog = null; hemi.intensity = 1.2; const tc = new THREE.OrthographicCamera(-S.W / 2 - 0.5, S.W / 2 + 0.5, (S.W + 1) / 2 * h / hw2, -(S.W + 1) / 2 * h / hw2, 0.1, 50); tc.position.set(0, 20, 0); tc.lookAt(0, 0, 0); renderer.render(scene, tc); continue; }
      renderer.render(scene, cams[ti]);
    }
    // 휴대폰: 괴물 가까움 막대 + 진동(탈출 팀)
    if (nearBar) nearBar.style.width = `${Math.round(S.near * 100)}%`;
    if (sensEl && input.gyro) sensEl.textContent = input.gyro.n ? `센서 받는 중 · 고개 ${Math.round(input.pitch * 57)}°` : (nowMs - input.gyro.at > 1500 ? `센서 신호 없음${input.gyro.asked === 'denied' || input.gyro.asked === 'error' ? '(허락 안 됨)' : '(이 화면에서 막혔을 수 있어요)'}` : '센서 기다리는 중…');
    if (lightBtn) { lightBtn.classList.toggle('off', !S.light); lightBtn.querySelector('small').textContent = S.light ? '켜짐' : '꺼짐'; }
    if (myTeam === 0 && S.near > 0 && nowMs - lastBuzz > 900 - S.near * 600) { lastBuzz = nowMs; navigator.vibrate?.(40 + S.near * 60); }
    hud.innerHTML = hudHTML();
  }

  return new Promise((resolve) => {
    let raf = 0;
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      if (phase === 'go') {
        acc += dt;
        while (acc >= 1 / 60) { acc -= 1 / 60; stepOnce(); if (S.over) { phase = 'end'; endAt = nowMs; break; } }
      }
      draw(dt);
      if (phase === 'end' && nowMs - endAt > 3500) { cleanup(); resolve(G.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__fog = { G, input, cams, draw: (snap = true) => draw(0.016, snap), skip: (sec) => { const t1 = S.t + sec; while (S.t < t1 && !S.over) stepOnce(); draw(0.016, true); } };
    if (still != null) { draw(0.016, true); draw(0.016, true); resolve(null); return; }
    raf = requestAnimationFrame(frame);
  });
}

/** 안개 미로 전용 모양 (CAVE_CSS + MAZE_CSS + BOAT_CSS 위에 덧붙임) */
export const FOG_CSS = `
.fog-hud .btop{top:6px;bottom:auto}
.fog-hud .finfo{position:absolute;left:6px;bottom:8px;display:flex;flex-wrap:wrap;gap:4px;font-size:12px;max-width:calc(100% - 12px)}
.fog-hud .finfo span{background:rgba(10,12,20,.75);padding:2px 6px;border:2px solid rgba(255,255,255,.35)}
.fog-hud .finfo .fopen{border-color:#9ff7e0;color:#9ff7e0}
.fog-hud .fvig{position:absolute;inset:0;box-shadow:inset 0 0 60px 20px #b8433a;pointer-events:none}
.fpad .fsens{font-size:10px;color:#b9b4c6;max-width:124px}
.fpad .fnear{position:relative;height:14px;background:#11131a;border:2px solid #fff;width:110px}
.fpad .fnear div{position:absolute;left:0;top:0;bottom:0;width:0;background:#e0584f}
.fpad .fnear span{position:absolute;left:4px;top:-1px;font-size:10px}
.cave-pad.fpad{grid-template-rows:auto 1fr auto}
.cave-pad.fpad .mrole{grid-column:1/3}
#pad .fpad .flight.off{background:#4a4b55 !important}
`;
