// 2대2 미니게임 "안개 미로"(가제) 화면 — 3판: 격자 미로 (2026-12-22, 2판 원형 들판은 2026-12-21, 회색 기본 도형 시험판: 재미·밸런스가 맞으면 비주얼을 입힘)
// 규칙은 game/fog-rules.js. 여기서는 그리기(TV 좌우 분할: 왼쪽 = 탈출 팀, 오른쪽 = 괴물 팀, 낮은 어깨너머 원근 카메라) + 휴대폰 조작 + 컴퓨터 고양이.
// - 탈출 팀 화면: 초록 손전등(시점이 보는 쪽). 찾을 물건(노랑·파랑)은 비춰야만 보임: 찾는 순간 외곽선 반짝, 빛이 떠나면 스르륵 사라짐(글자 없음).
//   고양이가 움직일 때만 둘레가 보이고, 멈추면 화면 바깥부터 어두워져 고양이만 보임(괴물 팀이 훔쳐보기 방지).
// - 괴물 팀 화면: 색이 빠진 밤눈. 나무·돌·덤불이 모두 같은 어두운 실루엣(표지물 색은 탈출 팀 화면에만), 둘레 몇 m 만.
//   단서 = 초록 빛줄기와 나무·돌에 닿은 빛(나무에 가리면 안 보임: 벽 통과 없음), 가까이에서 움직이는 고양이.
//   괴물 시점을 고양이 쪽으로 돌리면 그 자리에 잡기 표시가 켜지고, 괴물 시점 담당이 누르면 잡힘.
// - 움직이기: 조이스틱(시점이 보는 쪽 기준). 키보드 방향키·WASD.
// - 시점: 휴대폰을 가로로 세워 들고 돌리기(VR 창: 좌우 + 위아래) 또는 조작판 끌기, 가운데 = 짝이 보는 쪽. 키보드 Q·E, C, F = 손전등, 스페이스 = 잡기.
// runFogGame()은 끝나면 결과(이긴 팀·진 팀, MVP, 주운 물건·잡힌 횟수)를 돌려줌(말판 2대2 룰렛에 붙일 때 그대로 씀).
import * as THREE from 'three';
import { createFog, fogBot, FOG_ROLE, dirOf } from './game/fog-rules.js';
import { loadProps } from './props.js';
import { createMiniHud, INFO, tidy } from './mini-hud.js';
import { mix as num } from './pad-view.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NAMES0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR0 = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
export const FOG_TEAM = [{ name: '탈출 팀', color: '#7fd08a' }, { name: '괴물 팀', color: '#8a5fd0' }];
const W = (x, y, h = 0) => V(x, h, -y);
const NIGHT = '#080b10', MON_NIGHT = '#0d0f12';
const GREEN = '#86ff9e';
const ITEM_COL = { yellow: '#ffd84a', blue: '#4aa8ff' };
const MARK_COL = { big: '#d8c9a8', red: '#c8524a', violet: '#8a62c8', orange: '#d98a3a' };
const SIL = '#565a60';   // 괴물 화면의 실루엣 색(모두 같음)

function makeCat(color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color });
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 4, 10), m); cap.position.y = 0.2; g.add(cap);
  for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), m); e.position.set(x * 0.06, 0.41, 0); g.add(e); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.03), new THREE.MeshLambertMaterial({ color: '#444' })); nose.position.set(0, 0.28, -0.11); g.add(nose);
  return g;
}
// 유령(2026-12-23 사용자 그림대로, tools/creatures/make_ghost.py): 앞 = -Z, 키 0.91m. 불러오는 동안은 빈 묶음이라 게임이 기다리지 않음
function makeMonster() {
  const g = new THREE.Group();
  loadProps('ghost').then(({ Ghost: q }) => {
    const c = q.attributes.color, a = new Float32Array(c.count * 3);      // 색의 알파 = 둘레 가림 → 색에 곱해 둠(이 화면은 찰흙 재질을 안 씀)
    for (let i = 0; i < c.count; i++) { const k = 0.45 + 0.55 * (c.itemSize > 3 ? c.getW(i) : 1); a[i * 3] = c.getX(i) * k; a[i * 3 + 1] = c.getY(i) * k; a[i * 3 + 2] = c.getZ(i) * k; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.add(new THREE.Mesh(q.rotateY(Math.PI), new THREE.MeshLambertMaterial({ vertexColors: true })));
  });
  return g;
}

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, teams([[탈출 고양이, 시점], [괴물, 괴물 시점]]), human(내 고양이, null이면 관전), role(내 역할), seed, still(초: 그때까지 컴퓨터로 돌리고 멈춤, 사진용), top(오른쪽에 들판 전체)
 */
// remote = 휴대폰에 우리 팀 화면을 그릴 때(2026-12-23 사용자: 안개 미로는 폰에도 화면이 나와야 함, 괴물 팀도): {team, on(받기 함수)} — 규칙은 돌리지 않고 TV 가 1초에 30번 보내는 상태(pack)를 받아 같은 그림을 그 팀 것만 꽉 차게 그림. 반환 {turn(좌우), pitch(고개), stop()}
// team = 여러 명이 휴대폰으로 할 때(board-mini.js 가 줌, teams[0] = 탈출 팀). 시연 → 역할을 정하면 again 으로 한 번 더 불러 진짜 판
export async function runFogGame(o) {
  const { host, pad, teams, human = null, role = null, seed = Date.now() & 0xffffff, still = null, top = false, team = null, again = false, remote: RM = null } = o, DEMO = team?.demo && !again, LOOK = o.look || team?.look, K = teams.flat();
  const NAMES = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].slot != null && team ? team.who(k) : '컴퓨터'])) : NAMES0, COLOR = LOOK ? Object.fromEntries(K.map((k) => [k, LOOK[k].color])) : COLOR0;
  const padOld = pad?.innerHTML;
  const G = createFog(teams, { seed, roles: o.roles || (human && role ? { [human]: role } : {}) });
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
  const LOWH = RM ? 460 : 360;
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setPixelRatio(Math.min(1, LOWH / Math.max(1, h))); renderer.setSize(w, h); };
  fit();
  renderer.setScissorTest(true);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud boat-hud fog-hud'; wrap.appendChild(hud);
  const mh = team ? createMiniHud(wrap, team, kinds, { pins: false, names: false }) : null; if (mh || RM) hud.className = 'tg';
  const scene = new THREE.Scene();
  const bgCat = new THREE.Color(NIGHT), bgMon = new THREE.Color(MON_NIGHT);
  const fogCat = new THREE.FogExp2(NIGHT, 0.17), fogMon = new THREE.FogExp2(MON_NIGHT, 0.035);   // 괴물 = 탑 뷰라 카메라가 멀어서 옅게(2026-12-22)   // 2026-12-21 사용자: 시야 좁히기
  const hemi = new THREE.HemisphereLight('#7f93b8', '#20242a', 0.5); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#9fb0d0', 0.25); moon.position.set(-3, 10, 4); scene.add(moon);

  // ---------- 들판 ----------
  // 물체마다 두 가지 색: 탈출 팀 화면(제 색, 표지물은 눈에 띄게) / 괴물 화면(모두 같은 실루엣)
  const tints = [];
  const mat = (catCol, monCol = SIL) => { const m = new THREE.MeshLambertMaterial({ color: catCol, flatShading: true }); tints.push({ m, cat: new THREE.Color(catCol), mon: new THREE.Color(monCol) }); return m; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(F.R * 2 + 18, F.R * 2 + 18), mat('#4b5148', '#24272b')); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const blockers = [];   // 나무·돌: 카메라와 몸 사이에 끼면 반쯤 비치게(빽빽한 들판에서 화면이 막히지 않게)
  const bushes = [];   // 고양이가 든 덤불은 탈출 팀 화면에서 반쯤 비쳐 보이게
  for (const o of S.obs) {
    const g = new THREE.Group(); g.position.copy(W(o.x, o.y));
    if (o.kind === 'wall') {   // 3판: 키보다 높은 생울타리 덩어리
      const w = new THREE.Mesh(new THREE.BoxGeometry(o.hw * 2, F.WALL_H, o.hh * 2), mat('#3f5541')); w.position.y = F.WALL_H / 2; g.add(w);
    } else if (o.kind === 'tree') {
      const k = o.r / 0.32;   // 나무 크기는 줄기 굵기에 맞춰 키움(1.5배 들판)
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.7, o.r * 0.95, 2.2 * k, 7), mat('#5a5148')); trunk.position.y = 1.1 * k; g.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.0 * k, 1.9 * k, 7), mat('#48584a')); crown.position.y = 2.95 * k; g.add(crown);
    } else if (o.kind === 'rock') {
      const r = new THREE.Mesh(new THREE.IcosahedronGeometry(o.r * 1.08, 0), mat(o.mark ? MARK_COL[o.mark] : '#6b6d70')); r.scale.y = o.mark ? 1.5 : 0.85; r.position.y = o.r * (o.mark ? 0.9 : 0.5); r.rotation.y = o.x * 3; g.add(r);
    } else {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(o.r, 1), mat(o.mark ? MARK_COL[o.mark] : '#4f6650')); b.scale.y = 0.62; b.position.y = o.r * 0.42; g.add(b);
      b.material.transparent = true; bushes.push({ o, m: b.material });
    }
    scene.add(g);
    if (o.solid && o.kind !== 'wall') { const ms = []; g.traverse((m) => { if (m.isMesh) { m.material.transparent = true; ms.push(m.material); } }); blockers.push({ o, ms }); }
  }
  // 바깥 테두리 생울타리(출구 자리만 비움) + 출구 문
  { const T = 0.3, L = F.R * 2 + T * 2, en = [Math.round(Math.cos(S.exitA)), Math.round(Math.sin(S.exitA))], [ex0, ey0] = G.exitPt(F.R);
    const wall = (cx, cy, lx, ly) => { if (lx < 0.01 || ly < 0.01) return; const m = new THREE.Mesh(new THREE.BoxGeometry(lx, F.WALL_H, ly), mat('#3a4d3c')); m.position.copy(W(cx, cy, F.WALL_H / 2)); scene.add(m); };
    for (const [nx, ny] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const cx = nx * (F.R + T / 2), cy = ny * (F.R + T / 2), along = nx ? 'y' : 'x';
      if (nx === en[0] && ny === en[1]) {   // 출구가 있는 변: 두 토막
        const g0 = along === 'y' ? ey0 : ex0, a0 = -L / 2, a1 = g0 - F.ROAD / 2, b0 = g0 + F.ROAD / 2, b1 = L / 2;
        for (const [p, q] of [[a0, a1], [b0, b1]]) along === 'y' ? wall(cx, (p + q) / 2, T, q - p) : wall((p + q) / 2, cy, q - p, T);
      } else along === 'y' ? wall(cx, cy, T, L) : wall(cx, cy, L, T);
    } }
  const [ex, ey] = G.exitPt(F.R + 0.15);
  const gate = new THREE.Group(); gate.position.copy(W(ex, ey)); gate.rotation.y = S.exitA + Math.PI / 2; gate.scale.set(F.ROAD / 2.4, 1, 1);
  for (let k = -3; k <= 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), mat('#8a8f98')); b.position.set(k * 0.38, 0.6, 0); gate.add(b); }
  { const t = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.07, 0.07), mat('#8a8f98')); t.position.y = 1.2; gate.add(t); }
  scene.add(gate);
  const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  { const [gx, gy] = G.exitPt(F.R + 0.6); exitGlow.position.copy(W(gx, gy, 1.3)); exitGlow.rotation.y = S.exitA + Math.PI / 2; exitGlow.scale.x = F.ROAD / 2.4; } scene.add(exitGlow);

  // 찾을 물건: 손전등에 비춰져야 보임(탈출 팀 화면에만)
  const items = S.items.map((it) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: ITEM_COL[it.color], transparent: true, opacity: 0 })); g.add(body);
    const line = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.BackSide, fog: false })); g.add(line);
    scene.add(g); return { g, body, line, a: 0, flashT: -9 };
  });

  // ---------- 고양이·괴물·손전등 ----------
  const catRun = roleOf(0, 'run');
  const catG = makeCat(COLOR[catRun.kind]); catG.scale.setScalar(F.CAT_R / 0.15); scene.add(catG);   // 2026-12-21 사용자: 탈출 고양이 절반 크기
  const monG = makeMonster(); scene.add(monG);
  const torch = new THREE.SpotLight(GREEN, 7, F.LIGHT_RANGE + 1, F.LIGHT_CONE, 0.6, 1.3); scene.add(torch); scene.add(torch.target);
  const selfLamp = new THREE.PointLight('#dfe8f5', 1.6, 2.4, 1.2); scene.add(selfLamp);   // 고양이 제 몸은 늘 보이게
  const nightEye = new THREE.PointLight('#aab4c8', 1.0, F.MON_SEE + 2.5, 1.2); scene.add(nightEye);
  // 초록 빛줄기(둘 다에게 보임, 나무에 가려짐) + 빛이 닿은 곳의 번짐
  const beamGeo = new THREE.ConeGeometry(1, 1, 20, 1, true); beamGeo.translate(0, -0.5, 0); beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending })); scene.add(beam);
  const hitGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); scene.add(hitGlow);

  const cams = [new THREE.PerspectiveCamera(70, 1, 0.03, 80), new THREE.PerspectiveCamera(70, 1, 0.05, 80)];
  if (RM) cams[1].fov = 46;      // 휴대폰은 옆으로 넓어서, 괴물의 동그란 시야가 화면 높이에 꽉 차게 당겨 봄
  const camS = [null, null], pitchS = [0, 0], tilt = [0, 0];      // tilt: 휴대폰을 든 고개(여러 명이 할 때)
  const myLookTeam = me && (me.role === 'look' || me.role === 'mlook') ? me.team : -1;
  const inSolid = (x, y) => G.blocked(x, y, 0.14);
  /** 어깨너머 카메라. 나무·돌 안에 들어가면 몸 쪽으로 당김 */
  function placeCam(ti, snap) {
    const b = ti ? S.mon : S.cat, yaw = S.yaw[ti], [fx, fy] = dirOf(yaw);
    // 시점 담당이 휴대폰을 위아래로 든 만큼 고개를 듦(사람이 맡은 팀만, 규칙에는 영향 없음)
    pitchS[ti] += ((team || RM ? tilt[ti] : myLookTeam === ti ? input.pitch : 0) - pitchS[ti]) * (snap ? 1 : 0.3);
    const ahead = 3.2;
    if (ti === 1) {   // 2026-12-22 사용자: 괴물 시점은 위에서 내려다보기(탑 뷰). 괴물이 보는 쪽이 화면 위쪽(조이스틱 기준 그대로)
      const want = { x: b.x - fx * 2.6, y: b.y - fy * 2.6, h: 12 };   // 시야 원(반지름 4.4m)이 화면 폭에 들어오게 높이 12m
      const c = camS[1] || (camS[1] = { ...want });
      const a = snap ? 1 : 0.3; c.x += (want.x - c.x) * a; c.y += (want.y - c.y) * a; c.h += (want.h - c.h) * a;
      cams[1].position.copy(W(c.x, c.y, c.h));
      { const a = RM ? 2.9 : 3.6; cams[1].lookAt(W(c.x + fx * a, c.y + fy * a, 0)); }
      return;
    }
    // 탈출 고양이: 바로 뒤 낮은 자리에서 위로 올려다봄(고양이는 화면 아래 가운데, 땅의 물건은 보이게)
    const back = 0.45, hgt = 0.22, lookH = 0.22 + Math.tan(0.2) * ahead;
    let k = 1;
    const blocked = (f) => { for (const q of [1, 0.6]) if (inSolid(b.x - fx * back * f * q, b.y - fy * back * f * q)) return true; return false; };
    for (const f of [1, 0.75, 0.5, 0.3]) { k = f; if (!blocked(f)) break; }
    const want = { x: b.x - fx * back * k, y: b.y - fy * back * k, h: hgt };
    const c = camS[0] || (camS[0] = { ...want });
    const a = snap ? 1 : 0.35; c.x += (want.x - c.x) * a; c.y += (want.y - c.y) * a; c.h += (want.h - c.h) * a;
    cams[0].position.copy(W(c.x, c.y, c.h));
    cams[0].lookAt(W(b.x + fx * ahead, b.y + fy * ahead, lookH + Math.tan(pitchS[0]) * ahead));
  }

  // ---------- 효과 ----------
  const sounds = [];   // 물건 줍는 소리(괴물 화면에 노란 고리)
  const toasts = [], toast = (team, text, color = '#fff') => toasts.push({ team, text, color, at: S.t });
  let shakeT = [-9, -9], dark = 0;   // dark: 고양이가 멈춘 정도(0 = 다 보임, 1 = 고양이만)
  // ---------- 조작 ----------
  const input = { sx: 0, sy: 0, yawD: 0, center: false, light: null, grab: false, gyro: null, pitch: 0 };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) keys.add(k); else keys.delete(k);
    if (down && !e.repeat) { if (k === 'c') input.center = true; if (k === 'f' && me?.role === 'look') input.light = !S.light; if ((k === ' ' || k === 'enter') && me?.role === 'mlook') input.grab = true; }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  let stickEl = null, knob = null, stickId = null, lightBtn = null, grabBtn = null, nearBar = null, gyBtn = null, sensEl = null;
  if (team || RM) { /* 조작은 휴대폰(team.read)에서 */ } else if (!human) pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 둘씩 짝지어 미로에서 찾고 쫓아요</p>`;
  else if (me.role === 'run' || me.role === 'mon') {
    const run = me.role === 'run', tc = FOG_TEAM[me.team], mate = S.players.find((q) => q.team === me.team && q !== me);
    pad.innerHTML = `<div class="cave-pad fpad">
      <div class="mrole" style="border-color:${tc.color}"><b>${run ? '🐾' : '👹'}</b><span>너는 <b>${FOG_ROLE[me.role]}</b> · ${tc.name}<br><small>${NAMES[mate.kind]}(컴퓨터)가 ${run ? '시점·손전등을' : '시점·잡기를'} 맡아요 · 조이스틱은 화면이 보는 쪽 기준</small></span></div>
      <div class="stick"><div class="knob"></div></div>
      <div class="cbtns">${run ? '<div class="fnear" title="괴물이 가까움"><div></div><span>괴물</span></div>' : ''}<p class="chint" style="max-width:120px">${run ? '멈추면 괴물 눈에 안 보여요(아주 가까우면 보임). 대신 내 화면도 어두워져요' : '초록 빛과 움직이는 고양이를 쫓아 가까이 가면, 짝이 잡기를 눌러요'}</p></div>
      <p class="chint">키보드: 방향키·WASD</p></div>`;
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
      <div class="gside">${cat ? `<button class="fire flight" style="background:#7fd08a">🔦 손전등<small>켜짐</small></button><div class="fnear" title="괴물이 가까움"><div></div><span>괴물</span></div>`
        : `<button class="fire fgrab">✋ 잡기<small>표시가 켜지면</small></button>`}
        <button class="sub gc">⊙ 짝이 보는 쪽</button><button class="sub gy">📱 센서 켜기</button><div class="fsens">센서 꺼짐</div></div>
      <p class="chint">키보드: Q·E(←→) = 돌리기, C = 짝이 보는 쪽${cat ? ', F = 손전등' : ', 스페이스 = 잡기'}</p></div>`;
    const ap = pad.querySelector('.aimpad'); let aid = null, lx = 0;
    ap.addEventListener('pointerdown', (e) => { aid = e.pointerId; lx = e.clientX; try { ap.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); if (!input.gyro) sensorOn(); });
    ap.addEventListener('pointermove', (e) => { if (e.pointerId !== aid) return; input.yawD += (e.clientX - lx) * 0.012; lx = e.clientX; });
    const aend = (e) => { if (e.pointerId === aid) aid = null; }; ap.addEventListener('pointerup', aend); ap.addEventListener('pointercancel', aend);
    pad.querySelector('.gc').addEventListener('click', () => { input.center = true; if (input.gyro) input.gyro.prev = null; });
    lightBtn = pad.querySelector('.flight'); grabBtn = pad.querySelector('.fgrab'); nearBar = pad.querySelector('.fnear div');
    if (lightBtn) lightBtn.addEventListener('click', () => { input.light = !S.light; });
    if (grabBtn) grabBtn.addEventListener('pointerdown', (e) => { input.grab = true; e.preventDefault(); });
    gyBtn = pad.querySelector('.gy'); sensEl = pad.querySelector('.fsens');
    gyBtn.addEventListener('click', () => { if (input.gyro) { input.gyro = null; input.pitch = 0; gyBtn.textContent = '📱 센서 켜기'; gyBtn.classList.remove('on'); } else sensorOn(); });
  }
  // TV 화면의 잡기 표시도 누를 수 있음(한 화면 시험용)
  hud.addEventListener('pointerdown', (e) => { if (e.target.closest('.fgrabmark') && me?.role === 'mlook') { input.grab = true; e.preventDefault(); } });
  // ---------- 휴대폰 = VR 창 (사용자: 가로로 세워 들고 보고 싶은 쪽으로 돌리면 화면도 그쪽) ----------
  // 휴대폰 뒷면이 향하는 방향(지구 기준)을 매번 계산해서, 좌우로 돈 만큼 시점을 돌리고 위아래로 든 만큼 고개를 듦.
  async function sensorOn() {
    // 아이폰은 허락을 물어야 센서가 옴. 허락이 '아니오'로 와도 안드로이드는 그냥 오는 경우가 있어서 듣기는 켜 둠
    let asked = 'none';
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) asked = await DeviceOrientationEvent.requestPermission(); } catch { asked = 'error'; }
    input.gyro = { prev: null, n: 0, at: performance.now(), asked };
    if (gyBtn) { gyBtn.textContent = '📱 센서 끄기'; gyBtn.classList.add('on'); }
  }
  /** 휴대폰 뒷면 방향 → [방위(라디안), 고개(위 +, 라디안)] */
  function backDir(a, b, g) {
    const ra = a * Math.PI / 180, rb = b * Math.PI / 180, rg = g * Math.PI / 180;
    const cA = Math.cos(ra), sA = Math.sin(ra), cB = Math.cos(rb), sB = Math.sin(rb), cG = Math.cos(rg), sG = Math.sin(rg);
    // R = Rz(alpha)·Rx(beta)·Ry(gamma) 의 세 번째 열(휴대폰 z축)을 뒤집은 것 = 뒷면 방향(동·북·위)
    const vx = -(cA * sG + sA * sB * cG), vy = -(sA * sG - cA * sB * cG), vz = -(cB * cG);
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
      if (kx || ky) { const n = Math.hypot(kx, ky); sx = kx / n; sy = ky / n; }
      return { sx, sy };
    }
    const kq = (keys.has('q') || keys.has('arrowleft') ? 1 : 0) - (keys.has('e') || keys.has('arrowright') ? 1 : 0);
    const o = { yawD: -input.yawD + kq * 2.4 / 60, center: input.center };
    if (input.light != null) o.light = input.light;
    if (input.grab) o.grab = true;
    input.yawD = 0; input.center = false; input.light = null; input.grab = false;
    return o;
  }

  // ---------- 진행 ----------
  const tm = [{}, {}], mem = Object.fromEntries(S.players.map((p) => [p.kind, tm[p.team]]));
  let phase = still != null ? 'go' : DEMO ? 'demo' : 'count', opened = false, t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, lastBuzz = 0;
  const speed = team?.speed || 1, buzzT = [0, 0];
  /** 휴대폰 → 규칙: 움직이는 쪽은 조이스틱, 보는 쪽은 휴대폰을 돌린 만큼 */
  function fromPad(k) {
    const r = phase === 'go' && team ? team.read(k) : null, p = r && S.players.find((q) => q.kind === k); if (!r) { if (team && phase === 'go') { const q = S.players.find((z) => z.kind === k); if (q.role === 'look' || q.role === 'mlook') tilt[q.team] = 0; } return null; }
    if (p.role === 'run' || p.role === 'mon') return { sx: r.x, sy: r.y }; if (r.el != null) tilt[p.team] = Math.max(-1, Math.min(0.9, r.el));
    const q = { yawD: -r.ax, center: r.act2 }; if (r.act) p.role === 'look' ? (q.light = !S.light) : (q.grab = true); return q;
  }
  /** 휴대폰이 같은 미로를 만들 재료 */
  const SC = (ti) => ({ team: ti, seed, teams, roles: o.roles, look: Object.fromEntries(K.map((k) => [k, { color: COLOR[k], slot: null, name: '' }])) });
  function padOf(k) {
    const p = S.players.find((q) => q.kind === k); if (p.role === 'run' || p.role === 'mon') { team.button(k, [], { role: '움직이기', scene: SC(p.team) }); return; }
    const low = !S.light && S.bat < F.BAT_MIN; team.button(k, [p.role === 'look' ? { mode: S.light ? 'off' : low ? 'charge' : 'on' } : { mode: 'grab', hot: S.grabOK, left: Math.max(0, S.mon.stunT || 0), of: F.STUN_T }, { mode: 'center' }], { ctl: 'aim', role: p.role === 'look' ? '손전등' : '괴물 눈', scene: SC(p.team) });
  }
  const evq = [];      // 휴대폰 화면에도 보낼 사건
  function onEvent(e) {
    switch (e.type) {
      case 'spot': items[e.item].flashT = S.t; break;   // 찾는 순간 외곽선 반짝(글자 없음)
      case 'pick': sounds.push({ x: e.x, y: e.y, at: S.t }); toast(0, `${'◆'.repeat(e.have)}${'◇'.repeat(Math.max(0, F.NEED - e.have))}`, ITEM_COL[e.color]); break;
      case 'open': toast(0, '🚪 출구가 열렸어요!', '#ffe8b0'); break;
      case 'catch': shakeT = [S.t, S.t]; toast(0, `잡혔다! (${e.n}/${F.CATCHES})`, '#ff9a8a'); toast(1, `잡았다! (${e.n}/${F.CATCHES})`, '#ffe27a'); camS[0] = null; break;
      case 'miss': toast(1, '헛손질!', '#b9b4c6'); break;
      case 'flash': toast(0, `✨ 눈부심! 괴물 ${F.STUN_T}초 멈춤`, '#a8f0a0'); toast(1, '으악, 눈부셔!', '#a8f0a0'); shakeT[1] = S.t; break;
      case 'light': if (e.empty) toast(0, '🔋 손전등이 다 닳았어요', '#b9b4c6'); break;
      default:
    }
  }
  /** 휴대폰에 보낼 지금 상태 */
  const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000; let syncT = 0;
  const pack = () => { const c = S.cat, m = S.mon, b = S.beam; return { t: r2(S.t), c: [r3(c.x), r3(c.y), r2(c.vx), r2(c.vy), r2(c.face), +c.moving, +!!c.hidden, c.have, c.caught, r2(c.safeT)], m: [r3(m.x), r3(m.y), r2(m.vx), r2(m.vy), r2(m.face), r2(m.stunT)], y: S.yaw.map(r3), l: +S.light, bt: r2(S.bat), b: b && [r2(b.d), r2(b.x), r2(b.y), b.hit ? b.hit.kind || 'wall' : 0], g: S.glow && S.glowAt ? S.glowAt.map(r2) : 0, f: [+!!S.grabOK, +!!S.sees, +!!S.seesMon, +!!S.open], n: r2(S.near), dz: r2(S.dazzle), i: S.items.map((q) => [r2(q.x), r2(q.y), +!!q.taken, +!!q.lit]), dk: r2(dark), ev: evq.splice(0) }; };
  function sendSync(now) { if (!team || DEMO || phase === 'end' || now - syncT < 32) return; syncT = now; const d = pack(); for (const k of kinds) if (LOOK[k].slot != null) team.sync(k, d); }
  // 휴대폰: 받은 상태를 부드럽게 따라감. 시점 담당이 휴대폰을 돌린 만큼은 TV 의 대답을 기다리지 않고 바로 보여 줌
  let got = null; const pend = [], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function follow(dt) {
    const d = got; if (!d) return; const c = S.cat, m = S.mon, k = 1 - Math.exp(-dt * 16), now = performance.now(), to = (o, x, y) => { if (Math.hypot(x - o.x, y - o.y) > 1.5) { o.x = x; o.y = y; } else { o.x += (x - o.x) * k; o.y += (y - o.y) * k; } }, turn = (a, b, q = k) => a + wr(b - a) * q;
    S.t += dt; S.t += (d.t - S.t) * 0.2; to(c, d.c[0], d.c[1]); to(m, d.m[0], d.m[1]); [c.vx, c.vy] = [d.c[2], d.c[3]]; c.face = turn(c.face, d.c[4]); c.moving = !!d.c[5]; c.hidden = !!d.c[6]; c.have = d.c[7]; c.caught = d.c[8]; c.safeT = d.c[9]; [m.vx, m.vy] = [d.m[2], d.m[3]]; m.face = turn(m.face, d.m[4]); m.stunT = d.m[5];
    while (pend.length && now - pend[0][0] > 110) pend.shift(); d.y.forEach((y, i) => { S.yaw[i] = turn(S.yaw[i], y + (i === RM.team ? pend.reduce((a, q) => a + q[1], 0) : 0), 1 - Math.exp(-dt * 28)); });
    S.light = !!d.l; S.bat = d.bt; S.glow = !!d.g; S.glowAt = d.g || null; [S.grabOK, S.sees, S.seesMon, S.open] = d.f.map(Boolean); S.near = d.n; S.dazzle = d.dz; d.i.forEach(([x, y, a, l], i) => Object.assign(S.items[i], { x, y, taken: !!a, lit: !!l })); dark = d.dk;
    if (d.b) { const [fx, fy] = dirOf(S.yaw[0]); S.beam = { d: d.b[0], x: c.x + fx * d.b[0], y: c.y + fy * d.b[0], hit: d.b[3] ? { kind: d.b[3] } : null }; } else S.beam = null;
    for (const e of d.ev.splice(0)) onEvent(e);
  }
  function stepOnce() {
    const inputs = {};
    for (const k of kinds) inputs[k] = fromPad(k) || (k === human ? humanInput() : fogBot(G, k, mem[k]));
    G.step(1 / 60, inputs);
    for (const e of S.events) {
      if (team && !DEMO) { if (e.type === 'catch') K.forEach((k) => team.buzz(k, [120, 60, 120])); if (e.type === 'pick') teams[0].forEach((k) => team.buzz(k, [30, 30, 60])); if (e.type === 'flash') teams[1].forEach((k) => team.buzz(k, 250)); }
      onEvent(e); if (team && !DEMO && e.type !== 'light') evq.push(e); else if (team && !DEMO && e.empty) evq.push(e);
    }
    // 멈추면 어두워짐: 멈춘 뒤 0.5초에 걸쳐, 움직이면 0.2초 만에 밝아짐
    dark = Math.min(1, Math.max(0, dark + (S.cat.moving ? -1 / 0.2 : 1 / 0.5) / 60));
  }
  if (still != null) { while (S.t < still && !S.over) stepOnce(); }

  const proj = V(0, 0, 0);
  const half = (ti, hw2, h) => {
    const cr = S.players.filter((p) => p.team === ti).map((p) => `<i style="background:${COLOR[p.kind]}"></i>${NAMES[p.kind]}${p.kind === human ? '(나)' : ''} ${FOG_ROLE[p.role]}`).join(' · ');
    const tl = toasts.filter((o) => o.team === ti && S.t - o.at < 1.6).slice(-3).map((o, i) => `<div class="mtoast" style="left:50%;top:${28 + i * 8 - ((S.t - o.at) / 1.6) * 5}%;color:${o.color}">${o.text}</div>`).join('');
    let info = '', over = '';
    if (ti === 0) {
      info = `<div class="finfo"><span style="color:#ffe9a0">${'◆'.repeat(S.cat.have)}${'◇'.repeat(Math.max(0, F.NEED - S.cat.have))}</span><span>${'❤'.repeat(F.CATCHES - S.cat.caught)}${'♡'.repeat(S.cat.caught)}</span><span>${S.light ? '🔦' : '🌑'}</span>${S.mon.stunT > 0 ? '<span style="color:#a8f0a0">✨ 괴물 눈부심</span>' : ''}${S.cat.hidden ? '<span>🌿 숨음</span>' : ''}${S.cat.safeT > 0 ? '<span>✨</span>' : ''}${S.open ? '<span class="fopen">🚪 출구 열림</span>' : ''}</div>`;
      // 멈추면 바깥부터 어두워져 고양이만 보임
      if (dark > 0.01 && !top) {
        proj.copy(W(S.cat.x, S.cat.y, 0.11)).project(cams[0]);
        const cx = (proj.x * 0.5 + 0.5) * hw2, cy = (0.5 - proj.y * 0.5) * h, big = Math.hypot(hw2, h) * 1.1, small = 0;   // 2026-12-22 사용자: 멈추면 완전히 어두워짐(고양이도 안 보임)
        const r = big + (small - big) * (1 - Math.pow(1 - dark, 2.2));
        over += `<div class="fdark" style="background:radial-gradient(circle at ${cx.toFixed(0)}px ${cy.toFixed(0)}px, transparent ${r.toFixed(0)}px, rgba(0,0,0,${(0.985 + 0.015 * dark).toFixed(3)}) ${(r + h * 0.07 * (1 - dark) + 1).toFixed(0)}px)"></div>`;
      }
      { const k = S.bat / F.BAT, col = S.bat < F.BAT_MIN ? '#e0584f' : S.light ? '#9af08a' : '#e8d070';   // 손전등 게이지(켜면 줄고, 끄면 참)
        over += `<div class="fgauge"><span>🔦 ${S.light ? '켜짐' : S.bat < F.BAT_MIN ? '충전 중' : S.bat < F.BAT - 0.01 ? '충전 중' : '가득'}</span><b><i style="width:${(k * 100).toFixed(1)}%;background:${col}"></i></b><small>${S.bat.toFixed(1)}초</small></div>`; }
      // 눈부심 차오름: 괴물 머리 위에 막대(손전등이 괴물 눈에 닿는 동안 참)
      if ((S.dazzle > 0.02 || S.mon.stunT > 0) && !top) {
        proj.copy(W(S.mon.x, S.mon.y, 1.25)).project(cams[0]);
        if (proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1) {
          const k = S.mon.stunT > 0 ? 1 : S.dazzle / F.DAZZLE_T;
          over += `<div class="fdz" style="left:${((proj.x * 0.5 + 0.5) * 100).toFixed(1)}%;top:${((0.5 - proj.y * 0.5) * 100).toFixed(1)}%"><span>${S.mon.stunT > 0 ? '😵' : '👁'}</span><b><i style="width:${(k * 100).toFixed(0)}%"></i></b></div>`;
        }
      }
      if (S.near > 0) over += `<div class="fvig" style="opacity:${(S.near * 0.8).toFixed(2)}"></div>`;
    } else {
      info = `<div class="finfo"><span>✋ ${S.cat.caught}/${F.CATCHES}</span>${S.open ? '<span class="fopen">🚪 출구가 열렸다</span>' : ''}</div>`;
      // 눈부심: 비추는 동안 초록이 차오르고, 2초면 3초 동안 초록 섬광(처음엔 하얗게 번쩍)
      if (S.mon.stunT > 0) { const k = S.mon.stunT / F.STUN_T; over += `<div class="fflash" style="opacity:${(0.82 + 0.18 * k).toFixed(2)};background:${k > 0.9 ? '#eaffe4' : '#5fe07a'}"></div>`; }
      else if (S.dazzle > 0) over += `<div class="fflash" style="opacity:${(0.15 + 0.45 * S.dazzle / F.DAZZLE_T).toFixed(2)}"></div>`;
      if (!top) {
        // 2026-12-22 사용자: 괴물 화면 전체를 동그랗게 제한(반지름 = 시야 거리의 2배). 탑 뷰라 화면에서는 타원
        const mo = S.mon, [fx, fy] = dirOf(S.yaw[1]), rx = Math.cos(S.yaw[1]), ry = Math.sin(S.yaw[1]), Rv = F.MON_SEE * 2;
        const px = (x, y) => { proj.copy(W(x, y, 0)).project(cams[1]); return [(proj.x * 0.5 + 0.5) * hw2, (0.5 - proj.y * 0.5) * h]; };
        const [ax, ay] = px(mo.x + fx * Rv, mo.y + fy * Rv), [bx, by] = px(mo.x - fx * Rv, mo.y - fy * Rv), [sx, sy] = px(mo.x + rx * Rv, mo.y + ry * Rv), [tx, ty] = px(mo.x - rx * Rv, mo.y - ry * Rv);
        const cx = (ax + bx) / 2, cy = (ay + by) / 2, ex = Math.hypot(sx - tx, sy - ty) / 2, ey = Math.hypot(ax - bx, ay - by) / 2;
        over += `<div class="fdark" style="background:radial-gradient(${ex.toFixed(0)}px ${ey.toFixed(0)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px, transparent 86%, ${MON_NIGHT} 100%)"></div>`;
        // 시야 원의 테두리 중 (x, y) 쪽 일부를 빛나게(2026-12-22 사용자: 빛·소리 모두 테두리로)
        const [mx, my] = px(mo.x, mo.y);
        const arc = (x, y, color, core, alpha) => {
          const [gx, gy] = px(x, y), at = Math.atan2(gy - my, gx - mx), a0 = Math.atan2(Math.sin(at) / ey, Math.cos(at) / ex), k = 0.93;
          let d = '';
          for (let i = 0; i <= 16; i++) { const a = a0 - 0.5 + i / 16; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * ex * k).toFixed(1)},${(cy + Math.sin(a) * ey * k).toFixed(1)}`; }
          return `<svg class="farc" width="${hw2}" height="${h}" style="opacity:${alpha.toFixed(2)}"><path d="${d}" stroke="${color}" stroke-width="14" fill="none" stroke-linecap="round" style="filter:blur(6px)"/><path d="${d}" stroke="${core}" stroke-width="4" fill="none" stroke-linecap="round" style="filter:blur(1.5px)"/></svg>`;
        };
        // 눈에 보이는 빛(손전등 빛·빛이 닿은 곳): 그쪽 테두리가 초록으로 깜빡임
        if (S.glow && S.glowAt) over += arc(S.glowAt[0], S.glowAt[1], GREEN, '#d8ffe0', 0.5 + 0.5 * Math.abs(Math.sin(S.t * 6)));
        // 물건 줍는 소리: 그쪽 테두리가 노랗게 번쩍했다가 1.5초에 걸쳐 사라짐
        for (const sd of sounds) { const k = (S.t - sd.at) / 1.5; if (k >= 0 && k < 1) over += arc(sd.x, sd.y, '#ffd84a', '#fff4c0', 1 - k * k); }
      }
      // 잡기 표시: 고양이 자리에 버튼이 켜짐(괴물 시점 담당이 누름)
      if (S.grabOK && !top) {
        proj.copy(W(S.cat.x, S.cat.y, 0.12)).project(cams[1]);
        if (proj.z < 1) over += `<div class="fgrabmark" style="left:${((proj.x * 0.5 + 0.5) * 100).toFixed(1)}%;top:${((0.5 - proj.y * 0.5) * 100).toFixed(1)}%">${team ? '잡기' : '✋'}</div>`;
      }
    }
    if (RM) {      // 휴대폰: 우리 팀 화면만 꽉 차게, 글은 꼭 필요한 것만
      const L = ti ? [`${num(S.cat.caught)} / ${num(F.CATCHES)}번 잡음`, S.open ? '출구가 열렸어요' : ''] : [`물건 ${num(S.cat.have)} / ${num(F.NEED)}`, `남은 목숨 ${num(F.CATCHES - S.cat.caught)}`, S.open ? '출구가 열렸어요' : ''];
      return `<div class="bhalf one">${over}<div class="finfo">${L.map((q) => `<span>${q}</span>`).join('')}</div>${tl}</div>`;
    }
    if (team) {
      const st = S.mon.stunT > 0 ? '괴물이 눈부셔 해요' : '', L = ti ? [`${num(S.cat.caught)} / ${num(F.CATCHES)}번 잡음`, S.open ? '출구가 열렸어요' : ''] : [`물건 ${num(S.cat.have)} / ${num(F.NEED)}`, `남은 목숨 ${num(F.CATCHES - S.cat.caught)}`, st, S.cat.hidden ? '숨음' : '', S.open ? '출구가 열렸어요' : ''];
      return `<div class="bhalf" style="left:${ti * 50}%;--c:${INFO.fog.tints[ti]}">${over}<div class="bteam">${INFO.fog.teams[ti]}<small>${S.players.filter((p) => p.team === ti).map((p) => `${num(NAMES[p.kind])} ${INFO.fog.roles[ti].find((r) => r.v === p.role).b}`).join(' · ')}</small></div><div class="finfo">${L.map((q) => `<span>${q}</span>`).join('')}</div>${tl}</div>`;
    }
    return `<div class="bhalf" style="left:${ti * 50}%;border-color:${FOG_TEAM[ti].color}">${over}<div class="bteam" style="background:${FOG_TEAM[ti].color}">${FOG_TEAM[ti].name}<small>${cr}</small></div>${info}${tl}</div>`;
  };
  let hudLast = '';
  const hudHTML = (hw2, h) => {
    const nowMs = performance.now();
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>` : '';
    let end = '';
    if (phase === 'end') {
      const r = G.result(), why = { escape: '탈출 성공!', catch: '두 번 잡았다!', time: '시간 끝! 아직 미로 안' }[r.why];
      end = `<div class="cend"><div style="color:${FOG_TEAM[r.winnerTeam].color}">${FOG_TEAM[r.winnerTeam].name} 승리 · ${why}</div>${[...r.win.map((k) => [k, 1]), ...r.lose.map((k) => [k, 0])].map(([k, w]) => `<div><i style="background:${COLOR[k]}"></i>${NAMES[k]} ${w ? '승' : '패'} · ${FOG_ROLE[r.role[k]]}${k === r.mvp ? ' ⭐MVP' : ''}</div>`).join('')}<div style="font-size:13px;color:#d8d3c4">주운 물건 ${r.picks} · 잡힌 횟수 ${r.caught} · ${r.time.toFixed(0)}초</div></div>`;
    }
    if (RM) return tidy(half(RM.team, hw2, h));
    if (team) return phase === 'end' ? '' : tidy(half(0, hw2, h) + half(1, hw2, h));
    return `${half(0, hw2, h)}${half(1, hw2, h)}<div class="btop"><span class="ctime">${phase === 'count' ? '' : `${Math.max(0, Math.ceil(S.dur - S.t))}초`}</span></div>${big}${end}`;
  };

  const topCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60); topCam.position.set(0, 30, 0); topCam.lookAt(0, 0, 0);
  function draw(dt, snap = false) {
    const nowMs = performance.now();
    const c = S.cat, mo = S.mon, dm = Math.hypot(mo.x - c.x, mo.y - c.y);
    catG.position.copy(W(c.x, c.y, Math.abs(Math.sin(S.t * 14)) * Math.min(0.05, Math.hypot(c.vx, c.vy) * 0.03)));
    catG.rotation.y = c.face;
    monG.position.copy(W(mo.x, mo.y, Math.abs(Math.sin(S.t * 7)) * Math.min(0.06, Math.hypot(mo.vx, mo.vy) * 0.03)));
    monG.rotation.y = mo.face + (mo.stunT > 0 ? Math.sin(S.t * 9) * 0.35 : 0);   // 눈부시면 고개를 휘휘
    // 카메라(고개 값이 손전등에도 쓰이므로 먼저)
    placeCam(0, snap); placeCam(1, snap);
    // 손전등: 시점이 보는 쪽
    const [fx, fy] = dirOf(S.yaw[0]), up = Math.tan(pitchS[0]);
    torch.position.copy(W(c.x, c.y, 0.24)); torch.target.position.copy(W(c.x + fx * 4, c.y + fy * 4, 0.15 + up * 4));
    torch.intensity = S.light ? 7 : 0; selfLamp.position.copy(W(c.x, c.y, 0.45));
    nightEye.position.copy(W(mo.x, mo.y, 1.1));
    beam.visible = !!S.beam; hitGlow.visible = !!(S.beam && S.beam.hit);
    if (S.beam) {
      const len = Math.max(0.3, S.beam.d), rad = Math.tan(F.LIGHT_CONE * 0.45) * len;
      beam.position.copy(W(c.x, c.y, 0.24)); beam.lookAt(W(c.x + fx * 4, c.y + fy * 4, 0.24 + up * 4 - 0.12)); beam.scale.set(rad, rad, len);
      beam.material.opacity = 0.07 + 0.015 * Math.sin(nowMs / 130);
      if (S.beam.hit) { const hh = S.beam.hit.kind === 'bush' ? 0.35 : 0.6; hitGlow.position.copy(W(S.beam.x - fx * 0.1, S.beam.y - fy * 0.1, hh)); hitGlow.scale.setScalar(Math.min(0.9, 0.08 + S.beam.d * 0.12)); }   // 가까이 닿으면 작게(화면을 덮지 않게)
    }
    // 물건: 비춰지면 나타나고(찾는 순간 외곽선 반짝), 빛이 떠나면 스르륵 사라짐
    S.items.forEach((it, k) => {
      const o = items[k];
      o.a += ((it.lit && !it.taken ? 1 : 0) - o.a) * (it.lit ? 0.35 : 0.06);
      o.g.position.copy(W(it.x, it.y, 0.2 + Math.sin(nowMs / 400 + k) * 0.03)); o.g.rotation.y = nowMs / 800 + k;
      o.body.material.opacity = it.taken ? 0 : o.a;
      const fl = Math.max(0, 1 - (S.t - o.flashT) / 0.5);
      o.line.material.opacity = it.taken ? 0 : fl; o.line.scale.setScalar(1.25 + (1 - fl) * 0.9);
    });
    gate.visible = !S.open;
    // 좌우 반쪽 그리기
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), hw2 = RM ? w : Math.floor(w / 2);
    for (const ti of RM ? [RM.team] : [0, 1]) {
      const cam = cams[ti], monPass = ti === 1;
      if (S.t - shakeT[ti] < 0.4) { const k = (1 - (S.t - shakeT[ti]) / 0.4) * 0.06; cam.position.x += Math.sin(nowMs / 23) * k; cam.position.y += Math.sin(nowMs / 17) * k; }
      scene.fog = monPass ? fogMon : fogCat; scene.background = monPass ? bgMon : bgCat;
      for (const t of tints) t.m.color.copy(monPass ? t.mon : t.cat);
      hemi.intensity = monPass ? 0.75 : 1.15; moon.intensity = monPass ? 0.25 : 0.55;
      nightEye.visible = monPass; selfLamp.visible = !monPass;
      for (const o of items) o.g.visible = !monPass;
      exitGlow.visible = !monPass; exitGlow.material.opacity = S.open ? 0.5 + Math.sin(nowMs / 300) * 0.15 : 0;
      // 괴물 화면의 고양이: 가까이에서 움직일 때(또는 아주 가까울 때), 또는 손전등을 켜고 있을 때만
      catG.visible = monPass ? (!c.hidden && (S.sees || S.light)) : (c.safeT <= 0 || Math.floor(nowMs / 120) % 2 === 0);   // 덤불 안이면 괴물 화면에서 사라짐
      monG.visible = monPass || S.seesMon;   // 탈출 팀 화면: 손전등을 켰거나 가까우면
      // 괴물 화면의 빛줄기: 괴물 눈에 빛이 보일 때만(벽 너머 빛줄기가 위에서 보이지 않게)
      beam.visible = !!S.beam && (!monPass || S.glow); hitGlow.visible = !!(S.beam && S.beam.hit) && (!monPass || S.glow);
      { const cp = cam.position, cx = cp.x, cy = -cp.z, b = monPass ? S.mon : c, dx = b.x - cx, dy = b.y - cy, L2 = dx * dx + dy * dy || 1;
        for (const q of blockers) {
          const t = Math.max(0, Math.min(1, ((q.o.x - cx) * dx + (q.o.y - cy) * dy) / L2)), px = cx + dx * t - q.o.x, py = cy + dy * t - q.o.y;
          const block = Math.hypot(px, py) < q.o.r + 0.15 || Math.hypot(q.o.x - cx, q.o.y - cy) < q.o.r + 0.5;
          for (const m of q.ms) m.opacity = block ? 0.3 : 1;
        } }
      for (const q of bushes) q.m.opacity = !monPass && c.hidden && Math.hypot(q.o.x - c.x, q.o.y - c.y) < q.o.r + 0.3 ? 0.35 : 1;   // 2026-12-21 사용자: 탈출 팀 화면에서 괴물은 손전등을 켰을 때만 보임
      { const vx = RM ? 0 : ti * hw2; renderer.setViewport(vx, 0, hw2, h); renderer.setScissor(vx, 0, hw2, h); }
      if (top && monPass) {   // 시험용: 오른쪽에 들판 전체(물건도 보임)
        scene.fog = null; hemi.intensity = 1.6; for (const t of tints) t.m.color.copy(t.cat); catG.visible = true; monG.visible = true;
        items.forEach((o, k) => { o.g.visible = true; const keep = o.body.material.opacity; o.body.material.opacity = S.items[k].taken ? 0 : 1; o._keep = keep; });
        const hx = F.R + 1, hy = hx * h / hw2; Object.assign(topCam, { left: -hx, right: hx, top: hy, bottom: -hy }); topCam.updateProjectionMatrix();
        renderer.render(scene, topCam);
        items.forEach((o) => (o.body.material.opacity = o._keep));
        continue;
      }
      cam.aspect = hw2 / h; cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    }
    // 휴대폰: 괴물 가까움 막대 + 진동(탈출 팀 둘 다, 멈춰서 어두워도 앎), 손전등·잡기 버튼, 센서 상태
    if (nearBar) nearBar.style.width = `${Math.round(S.near * 100)}%`;
    if (sensEl && input.gyro) sensEl.textContent = input.gyro.n ? `센서 받는 중 · 고개 ${Math.round(input.pitch * 57)}°` : (nowMs - input.gyro.at > 1500 ? `센서 신호 없음${input.gyro.asked === 'denied' || input.gyro.asked === 'error' ? '(허락 안 됨)' : '(이 화면에서 막혔을 수 있어요)'}` : '센서 기다리는 중…');
    if (lightBtn) { lightBtn.classList.toggle('off', !S.light); lightBtn.querySelector('small').textContent = (S.light ? '켜짐' : S.bat < F.BAT_MIN ? '충전 중' : '꺼짐') + ` · ${S.bat.toFixed(1)}초`; lightBtn.style.setProperty('--bat', `${Math.round(S.bat / F.BAT * 100)}%`); }
    if (grabBtn) { grabBtn.classList.toggle('ok', S.grabOK); grabBtn.querySelector('small').textContent = S.mon.stunT > 0 ? '눈부심…' : '표시가 켜지면'; }
    if (myTeam === 0 && S.near > 0 && phase === 'go' && nowMs - lastBuzz > 900 - S.near * 600) { lastBuzz = nowMs; navigator.vibrate?.(40 + S.near * 60); }
    const html = hudHTML(hw2, h); if (html !== hudLast) { hud.innerHTML = html; hudLast = html; }
    if (team && phase === 'go' && S.near > 0) teams[0].forEach((k, i) => { if (nowMs - buzzT[i] > 900 - S.near * 600) { buzzT[i] = nowMs; team.buzz(k, Math.round(40 + S.near * 60)); } });      // 괴물이 가까우면 탈출 팀 두 휴대폰이 떨림
    if (mh) { mh.draw({ phase, t: S.t, left: S.dur - S.t, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), ranking: phase === 'end' ? G.result() : null }); if (!opened) { opened = true; t0 = performance.now(); team.open(); } }
  }

  if (RM) {
    let raf = 0; const onSize = () => fit(), obs = new ResizeObserver(onSize); obs.observe(wrap); phase = 'go';
    RM.on((d) => { if (got) d.ev = [...got.ev, ...d.ev]; got = d; });
    const loop = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; follow(dt); draw(dt); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    const stop = () => { cancelAnimationFrame(raf); obs.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('deviceorientation', onOrient); renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove(); };
    return { S, turn(dx) { pend.push([performance.now(), -dx]); }, pitch(el) { tilt[RM.team] = Math.max(-1, Math.min(0.9, el)); }, stop };
  }
  return new Promise((resolve) => {
    let raf = 0;
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || nowMs - t0 > team.demo * 1000 / speed) { runFogGame({ ...o, seed: seed + 1, again: true, roles: team.begin() }).then(resolve); cleanup(); return; } }
      if (team && !DEMO && phase !== 'end') for (const k of kinds) if (LOOK[k].slot != null) { padOf(k); if (phase === 'count') team.read(k); }
      if (phase === 'go' || phase === 'demo') {
        acc += dt;
        while (acc >= 1 / 60) { acc -= 1 / 60; stepOnce(); if (S.over && DEMO) break; if (S.over) { phase = 'end'; endAt = nowMs; break; } }
      }
      draw(dt); sendSync(nowMs);
      if (phase === 'end' && nowMs - endAt > (team ? 4500 / speed : 3500)) { cleanup(); resolve(G.result()); return; }
      raf = requestAnimationFrame(frame);
    }
    const onResize = () => fit();
    addEventListener('resize', onResize);
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize); removeEventListener('deviceorientation', onOrient);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__fog = { get phase() { return phase; }, G, input, cams, get dark() { return dark; }, draw: (snap = true) => draw(0.016, snap), skip: (sec) => { const t1 = S.t + sec; while (S.t < t1 && !S.over) stepOnce(); draw(0.016, true); } };
    if (still != null) { draw(0.016, true); draw(0.016, true); resolve(null); return; }
    raf = requestAnimationFrame(frame);
  });
}

/** 안개 미로 전용 모양 (CAVE_CSS + MAZE_CSS + BOAT_CSS 위에 덧붙임) */
export const FOG_CSS = `
.fog-hud .btop{top:6px;bottom:auto}
.fog-hud .finfo{position:absolute;left:6px;bottom:8px;display:flex;flex-wrap:wrap;gap:4px;font-size:13px;max-width:calc(100% - 12px)}
.fog-hud .finfo span{background:rgba(10,12,20,.75);padding:2px 6px;border:2px solid rgba(255,255,255,.35)}
.fog-hud .finfo .fopen{border-color:#ffe8b0;color:#ffe8b0}
.fog-hud .fvig{position:absolute;inset:0;box-shadow:inset 0 0 60px 20px #b8433a;pointer-events:none}
.fog-hud .fdark{position:absolute;inset:0;pointer-events:none}
.fog-hud .farc{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.fog-hud .fflash{position:absolute;inset:0;pointer-events:none;background:#5fe07a;mix-blend-mode:screen}
.fog-hud .fdz{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:4px;font-size:16px;pointer-events:none}
.fog-hud .fdz b{display:block;width:54px;height:9px;border:2px solid #fff;background:#11131a;position:relative}
.fog-hud .fdz i{position:absolute;left:0;top:0;bottom:0;background:#9af08a}
.fog-hud .fgauge{position:absolute;right:8px;top:46px;display:flex;align-items:center;gap:6px;background:rgba(10,12,20,.75);padding:4px 8px;border:2px solid rgba(255,255,255,.35);font-size:12px;pointer-events:none}
.fog-hud .fgauge b{display:block;width:90px;height:12px;border:2px solid #fff;position:relative;background:#11131a}
.fog-hud .fgauge i{position:absolute;left:0;top:0;bottom:0}
#pad .fpad .flight{background-image:linear-gradient(to top,rgba(255,255,255,.28) var(--bat,100%),transparent var(--bat,100%)) !important}
.fog-hud .fgrabmark{position:absolute;transform:translate(-50%,-50%);width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:rgba(255,226,122,.92);border:3px solid #fff;box-shadow:0 0 0 4px rgba(255,226,122,.35);pointer-events:auto;cursor:pointer;animation:fgp .5s infinite alternate}
@keyframes fgp{to{box-shadow:0 0 0 12px rgba(255,226,122,.12)}}
.fpad .fsens{font-size:10px;color:#b9b4c6;max-width:124px}
.fpad .fnear{position:relative;height:14px;background:#11131a;border:2px solid #fff;width:110px}
.fpad .fnear div{position:absolute;left:0;top:0;bottom:0;width:0;background:#e0584f}
.fpad .fnear span{position:absolute;left:4px;top:-1px;font-size:10px}
.cave-pad.fpad{grid-template-rows:auto 1fr auto}
.cave-pad.fpad .mrole{grid-column:1/3}
#pad .fpad .flight.off{background:#4a4b55 !important}
#pad .fpad .fgrab{background:#4a4b55}
#pad .fpad .fgrab.ok{background:#ffe27a;color:#2b2a33;text-shadow:none;outline:4px solid #fff}
`;
