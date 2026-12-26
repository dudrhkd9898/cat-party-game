// 개인전 미니게임 "방울 훔치기" 화면(2026-12-24 첫 판). 규칙 game/bell-rules.js, 선 그리기 bell-look.js, 배 bell-scene.js, 마이크 mic.js.
// 혼자 해 보는 판(나 1마리 + 컴퓨터 3마리, 또는 관전)과, team = 여러 명이 휴대폰으로 할 때(board-mini.js 가 줌). 시연 → 모두 준비하면 again 으로 한 번 더 불러 진짜 판.
import { juiceLook } from './juice.js';
import { performance, requestAnimationFrame, cancelAnimationFrame } from './pause.js';
import { miniSfx, miniLoop, bellWave, createFlow } from './mini-sfx.js';
import { sfxLevel } from './sfx.js';
import * as THREE from 'three';
import { createBell, bellBot, BELL, BASKETS, CANNONS } from './game/bell-rules.js';
import { createEcho, echoMat, SOUND } from './bell-look.js';
import { buildShip, mesh, W } from './bell-scene.js';
import { miniCat } from './mini-cat.js';
import { createPace } from './mini-pace.js';
import { icon } from './mini-icons.js';
import { createMiniHud } from './mini-hud.js';
import { createScenes, frac } from './mini-scenes.js';
import { createEars } from './mic.js';

export const BELL_COLOR = { cheese: '#ff9a3c', mack: '#5fa8ff', berry: '#ff77b4', tux: '#b58cff' };
/** 말판에서 고른 고양이 → 어둠 속 선의 색(이름표 색은 어두워서 까만 화면에 안 보임). 컴퓨터는 회색 */
const ECHO = { ...BELL_COLOR, calico: '#f3c79a', black: '#63dccb', orange: BELL_COLOR.cheese, hood: BELL_COLOR.tux, fold_gray: BELL_COLOR.mack, manul: '#a5dd62', fold_cream: '#ffe07a', fold_white: BELL_COLOR.berry, sand: '#7fd8cf' }, BOT = '#8f96ad';
export const BELL_CSS = `
.bell{position:absolute;inset:0;overflow:hidden;background:#05060c;font-family:'KeduB','Jua',system-ui,sans-serif;color:#fff}
.bell canvas{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:auto!important}
.bell .top{position:absolute;left:0;right:0;top:max(8px,env(safe-area-inset-top));display:flex;justify-content:center;gap:8px;pointer-events:none}
.bell .top span{display:flex;align-items:center;gap:3px;min-width:44px;justify-content:center;border-radius:99px;padding:3px 10px;font-size:18px;background:#0d101ccc;box-shadow:inset 0 0 0 2px currentColor}
.bell .top span b{color:#fff;font-weight:400}.bell .top .ic{width:15px;height:15px;fill:currentColor}.bell .top .time{color:#fff;box-shadow:none;background:#fff2;font-size:20px}
.bell .big{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);font-size:min(20vw,110px);opacity:.95;pointer-events:none}
.bell .end{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:8px;background:#0b0e1be8;border-radius:22px;padding:16px 26px;font-size:22px;white-space:nowrap}
.bell .end div{display:flex;align-items:center;gap:10px}.bell .end .ic{width:20px;height:20px;fill:currentColor}
.bpad{position:relative;height:100%;min-height:200px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:center;font-family:'KeduB','Jua',system-ui,sans-serif}
.bpad .stick{position:relative;border-radius:50%;background:#1d1f2b;aspect-ratio:1;width:min(100%,190px);justify-self:center;touch-action:none;box-shadow:inset 0 6px 14px #0009}
.bpad .stick::after{content:'';position:absolute;inset:25%;border-radius:50%;border:2px dashed #fff3}
.bpad .knob{position:absolute;left:50%;top:50%;width:40%;height:40%;margin:-20% 0 0 -20%;border-radius:50%;background:#f4eede;box-shadow:0 5px 0 #b9ad95;z-index:1}
#pad .bpad button{font:inherit;font-size:30px;border:0;border-radius:50%;aspect-ratio:1;width:min(100%,160px);height:auto;justify-self:center;color:#fff;background:var(--c);box-shadow:0 8px 0 color-mix(in srgb,var(--c),#000 35%);touch-action:none}
#pad .bpad button:active{transform:translateY(5px);box-shadow:0 3px 0 color-mix(in srgb,var(--c),#000 35%)}
#pad .bpad button .ic{width:44%;height:44%;fill:#fff}
.bpad .meter{position:absolute;left:50%;top:6px;bottom:6px;width:10px;margin-left:-5px;border-radius:9px;background:#11131a;overflow:hidden}.bpad .meter i{position:absolute;left:0;right:0;bottom:0;background:var(--c);height:0;border-radius:9px}
`;
const PITCH = THREE.MathUtils.degToRad(52), CATS = new THREE.Color(SOUND.cat), RED = new THREE.Color(SOUND.ghost), WARM = new THREE.Color(SOUND.thing);
const clamp01 = (x) => Math.min(1, Math.max(0, x)), smooth = (u) => u * u * (3 - 2 * u);

export async function runBellGame(o) {
  const { host, pad, kinds, human = null, rig, fabrics, mic = null, seed = Date.now() & 0xffffff, dur, manual = false, team = null, again = false } = o, DEMO = team?.demo && !again, LOOK = team?.look, speed = team?.speed || 1;
  const COLOR = LOOK ? Object.fromEntries(kinds.map((k) => [k, LOOK[k].slot == null ? BOT : ECHO[LOOK[k].kind] || ECHO.cheese])) : BELL_COLOR;
  const G = createBell(kinds, { seed, dur }), S = G.S, mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  const wrap = document.createElement('div'); wrap.className = 'bell'; if (team) wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#05060c'; host.appendChild(wrap); const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: manual }); wrap.appendChild(renderer.domElement); if (team) renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; const echo = createEcho(renderer), pace = createPace(() => fit());
  const fit = () => { renderer.setPixelRatio(Math.max(1.5, Math.min(2, devicePixelRatio)) * (manual ? 1 : pace.k)); renderer.setSize(wrap.clientWidth, wrap.clientHeight, false); echo.resize(); };
  const scene = new THREE.Scene(); juiceLook(scene, { off: true });      // 소리가 나야 보이는 게임: 알갱이 없이 몸만
  const ship = await buildShip(scene, S, COLOR), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60); fit(); renderer.autoClear = false;
  const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none'; wrap.appendChild(hud); const mh = team ? createMiniHud(wrap, team, kinds, { zoom: 1.5, demo: DEMO }) : null, ears = createEars({ tv: sfxLevel }), flow = createFlow('bell', !team);

  // ───────── 고양이·방울·함정 ─────────
  const goldM = echoMat('#ffd23f', { fill: 3.2 }), trapM = echoMat('#ffffff', { fill: 1.6 }), barM = echoMat('#ffffff');
  const cats = Object.fromEntries(S.players.map((p) => {
    const g = new THREE.Group(), c = miniCat(rig, fabrics, LOOK ? LOOK[p.kind].kind : p.kind, { size: 0.5 }), m = echoMat(COLOR[p.kind], { fill: 2.4 }), stackM = echoMat('#ffd23f', { fill: 3 }); c.root.traverse((o) => { if (o.isMesh) o.material = m; }); g.add(c.root); const cage = mesh('cage', echoMat('#ffffff')); cage.visible = false; g.add(cage);
    const stack = Array.from({ length: 8 }, () => { const b = mesh('bell', stackM); b.visible = false; b.scale.setScalar(0.75); g.add(b); return b; }); const stars = Array.from({ length: 3 }, () => { const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), echoMat('#ffe58a', { glow: 0.9, fill: 5 })); b.visible = false; g.add(b); return b; });
    scene.add(g); return [p.kind, { g, c, m, cage, stack, stars, sp: 0 }]; }));
  const pool = []; const bellAt = (i) => { while (pool.length <= i) { const o = mesh('bell', goldM); scene.add(o); pool.push(o); } return pool[i]; };
  const traps = S.traps.map((z) => { const g = new THREE.Group(), a = mesh(z.kind === 'creak' ? 'creak' : z.kind === 'net' ? 'net' : 'crack', trapM), b = z.kind === 'hole' ? mesh('hole', trapM) : null; g.add(a); if (b) g.add(b); scene.add(g); return { z, g, a, b }; });
  const barrels = S.barrels.map(() => { const g = new THREE.Group(), o = mesh('barrel', barM); g.add(o); scene.add(g); return { g, o }; });
  // 바구니에 담긴 방울(점수만큼 쌓임)
  const heap = Object.fromEntries(S.players.map((p) => { const m = echoMat('#ffd23f', { fill: 3 }), b = BASKETS[p.home]; return [p.kind, Array.from({ length: 13 }, (_, i) => { const o = mesh('bell', m), k = i < 6 ? 0 : i < 10 ? 1 : 2, n = [6, 4, 3][k], a = i * 6.283 / n + k, q = [0.13, 0.085, 0.045][k]; o.scale.setScalar(0.8); o.position.copy(W(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, 0.05 + k * 0.075)); o.rotation.set(0.4 * Math.sin(i * 5), i * 2.1, 0.4 * Math.cos(i * 3)); o.visible = false; scene.add(o); return o; })]; }));
  const eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), ship.ghost.eyeM); m.position.set(s * 0.1, 0.5, 0.27); m.scale.set(1, 1.35, 0.5); ship.ghost.turn.add(m); return m; });
  const fx = []; const burst = (x, y, h, n, c, sp = 1.1) => { const m = echoMat(c, { glow: 0.9, fill: 5 }); for (let i = 0; i < n; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.028), m), a = i / n * 6.28 + Math.random(), v = sp * (0.6 + Math.random() * 0.6), up = 1 + Math.random(); scene.add(o); fx.push({ o, t0: S.t, d: 0.6, f: (u, s) => { o.position.copy(W(x + Math.cos(a) * v * s, y + Math.sin(a) * v * s, h + up * s - 2.6 * s * s)); o.rotation.set(s * 9, s * 7, 0); o.scale.setScalar(1 - u); } }); } };
  let shakeT = -9, shakeK = 1;

  // ───────── 조작 ─────────
  const input = { act: false, shake: 0 }, keys = new Set(); let sx = 0, sy = 0, stickId = null; const onKey = (e, on) => { const k = e.key.toLowerCase(); if (on && !e.repeat && (k === ' ' || k === 'k' || k === 'enter')) input.act = true; if (on) keys.add(k); else keys.delete(k); if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); }, kd = (e) => onKey(e, true), ku = (e) => onKey(e, false); addEventListener('keydown', kd); addEventListener('keyup', ku);
  let lastA = null; const onMotion = (e) => { const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity; if (!a) return; const v = [a.x, a.y, a.z]; if (lastA && Math.hypot(v[0] - lastA[0], v[1] - lastA[1], v[2] - lastA[2]) > 9) { const n = performance.now(); if (n - (onMotion.t || 0) > 90) { onMotion.t = n; input.shake++; } } lastA = v; }; addEventListener('devicemotion', onMotion);
  const old = pad?.innerHTML; let stick, knob, btn, meter; if (human && pad) { pad.innerHTML = `<div class="bpad" style="--c:${BELL_COLOR[human]}"><div class="stick"><div class="knob"></div></div><button></button>${mic?.on ? '<div class="meter"><i></i></div>' : ''}</div>`; stick = pad.querySelector('.stick'); knob = pad.querySelector('.knob'); btn = pad.querySelector('button'); meter = pad.querySelector('.meter i');
    const mv = (e) => { const r = stick.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R; const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } sx = dx; sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`; }, up = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; try { stick.setPointerCapture(stickId); } catch {} mv(e); e.preventDefault(); }); stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) mv(e); }); stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up); btn.addEventListener('pointerdown', (e) => { input.act = true; e.preventDefault(); }); }
  else if (pad) pad.innerHTML = '';
  const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };

  // ───────── 그리기 ─────────
  const waves = [], tmp = new THREE.Vector3(); let seenW = new WeakSet();
  function placeCam() { const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h, Hh = Math.max(BELL.H * Math.sin(PITCH) + 1.25, 12.1 / asp); cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.updateProjectionMatrix(); const s = S.t - shakeT, k = s < 0.6 ? (1 - s / 0.6) ** 2 * 0.07 * shakeK : 0; tmp.set(0.3 + Math.sin(s * 70) * k, 0.12 + Math.sin(s * 53) * k, 0); cam.position.copy(tmp).add(new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH)).multiplyScalar(20)); cam.up.set(Math.sin(S.tilt * 0.07), Math.cos(S.tilt * 0.07), 0); cam.lookAt(tmp); }
  function draw(dt) {
    const t = S.t; for (const w of S.waves) if (!seenW.has(w)) { seenW.add(w); bellWave(w, S); waves.push({ x: w.x, y: w.y, R: w.R, v: w.v, t0: w.t0, color: w.by === 'ghost' ? RED : ['step', 'voice', 'catch'].includes(w.kind) ? CATS : WARM }); } for (let i = waves.length - 1; i >= 0; i--) if (t - waves[i].t0 > waves[i].R / waves[i].v + 3.2) waves.splice(i, 1); while (waves.length > 26) { let a = 0; for (let i = 1; i < waves.length; i++) if (waves[i].R + (t - waves[i].t0) * -1.2 < waves[a].R + (t - waves[a].t0) * -1.2) a = i; waves.splice(a, 1); }
    for (const p of S.players) {
      const c = cats[p.kind]; c.sp += ((dt ? Math.hypot(p.x - (c.px ?? p.x), p.y - (c.py ?? p.y)) / dt : 0) - c.sp) * 0.3; c.px = p.x; c.py = p.y; let h = 0, y = p, mix, T = t + p.i * 0.3; c.g.visible = true; c.g.scale.setScalar(1); c.g.rotation.set(0, 0, 0);
      const pop = t - (p.popT ?? -9); if (p.hole > 0) { const u = clamp01((BELL.HOLE_IN - p.hole) / 0.35); h = -0.9 * u * u; c.g.visible = u < 1; mix = [['Swim_Idle_Loop', T * 3, 1]]; } else if (p.net) { h = 0.34 + 0.03 * Math.sin(T * 5); c.g.rotation.z = 0.12 * Math.sin(T * 4 + p.netN * 2); mix = [['Swim_Idle_Loop', T * 2 + p.netN * 0.4, 1]]; } else if (p.stun > 0) mix = [['Hit_Knockback', 0.3, 1]]; else if (pop < 0.45) { const u = pop / 0.45; h = 1.6 * u * (1 - u); mix = [['Jump_Loop', u * 0.5, 1]]; } else mix = c.sp > 1 ? [['Jog_Fwd_Loop', T * 1.3, 1]] : c.sp > 0.12 ? [['Walk_Loop', T * 1.3, 1]] : [['Idle_Loop', T, 1]];
      c.g.position.copy(W(p.x, p.y, h)); c.c.root.rotation.y = p.face; c.c.act(mix, T); c.cage.visible = !!p.net; c.cage.position.y = -0.08; c.m.uniforms.uGlow.value = p.safe > 0 && p.stun <= 0 ? 0.1 + 0.1 * Math.sin(t * 18) : 0;
      c.stack.forEach((b, i) => { b.visible = i < p.bells && p.hole <= 0; if (b.visible) { const k = i % 2 ? 1 : -1, r = Math.floor(i / 2); b.position.set(p.bells === 1 ? 0 : k * 0.055, 0.6 + r * 0.1, -0.02); b.rotation.set(0, 0, 0.22 * Math.sin(T * 9 + i) * Math.min(1, c.sp)); } }); c.stars.forEach((b, i) => { b.visible = p.stun > 0; if (b.visible) { const a = t * 6 + i * 2.09; b.position.set(Math.cos(a) * 0.17, 0.42, Math.sin(a) * 0.17); } });
    }
    for (const p of S.players) heap[p.kind].forEach((o, i) => { o.visible = i < p.score; });
    S.bells.forEach((b, i) => { const o = bellAt(i), fly = clamp01((b.freeT - t) / 0.55); o.visible = true; o.position.copy(W(b.x, b.y, fly > 0 ? 0.5 * Math.sin(fly * 3.14) : 0)); o.rotation.set(0, b.id * 1.7, fly * 5); }); for (let i = S.bells.length; i < pool.length; i++) pool[i].visible = false;
    for (const { z, g, a, b } of traps) { g.visible = z.gone <= t && !(z.kind === 'net' && S.players.some((p) => p.net === z)); g.position.copy(W(z.x, z.y)); if (z.kind === 'creak') { const s = t - (z.hitT ?? -9); a.rotation.set(0, z.a, s < 0.4 ? -0.18 * Math.cos(s * 22) * (1 - s / 0.4) : 0); } if (b) { a.visible = !z.broken; b.visible = z.broken; const k = z.crack > 0 ? 1 + 0.25 * Math.sin(t * 60) : 1; a.scale.set(k, 1, k); } }
    S.barrels.forEach((b, i) => { const { g, o } = barrels[i]; b.lay = (b.lay || 0) + ((Math.abs(b.vx) > 0.15 ? 1 : 0) - (b.lay || 0)) * Math.min(1, dt * 9); g.position.copy(W(b.x, b.y, 0.16 * b.lay)); o.rotation.set(Math.PI / 2 * b.lay, b.roll, 0); o.position.y = 0; o.position.z = -0.18 * b.lay; });
    CANNONS.forEach((c, i) => { const o = ship.ship.getObjectByName('cannon' + i), s = t - (S.cannon[i].t ?? -9); o.position.copy(W(c.x, c.y - c.dir * (s < 0.5 ? 0.16 * Math.sin(Math.min(1, s / 0.08) * 1.57) * (1 - s / 0.5) : 0))); });
    { const g = S.ghost, o = ship.ghost, hunt = g.mode === 'hunt'; o.g.position.copy(W(g.x, g.y, 0.05 + 0.04 * Math.sin(t * 3))); o.g.rotation.y = g.face + Math.PI / 2; o.turn.rotation.x = hunt ? 0.22 : g.mode === 'gloat' ? -0.15 : 0; o.turn.rotation.z = g.mode === 'search' ? 0.22 * Math.sin(t * 5) : g.mode === 'gloat' ? 0.16 * Math.sin(t * 14) : 0; o.turn.scale.setScalar(g.mode === 'sleep' ? 0.75 + 0.03 * Math.sin(t * 2) : 1); const e = o.eyeM.uniforms.uGlow; e.value += ((g.eye ? 1.3 : g.mode === 'gloat' ? 0.8 : 0) - e.value) * Math.min(1, dt * 10); o.red.uniforms.uGlow.value = g.eye ? 0.1 : 0; for (const m of eyes) m.visible = e.value > 0.03; }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], u = (t - f.t0) / f.d; if (u >= 1) { scene.remove(f.o); fx.splice(i, 1); } else f.f(u, t - f.t0); }
    placeCam(); echo.U.uAll.value = phase === 'count' ? clamp01(1 - (now - t0) * speed / 1900) * 0.9 : phase === 'end' ? Math.min(0.55, (now - endAt) / 900) : 0; echo.render(scene, cam, waves, t);
  }
  // ───────── 여러 명이 할 때: 시연 장면, 휴대폰 버튼 ─────────
  const P = (k) => S.players.find((p) => p.kind === k), scr = (x, y, h = 0.3) => () => frac(W(x, y, h).project(cam)), star = kinds[0], me0 = P(star), hm = BASKETS[me0.home], gh = S.ghost;
  const put = (x, y, bells = 0) => Object.assign(me0, { x, y, vx: 0, vy: 0, bells, stun: 0, safe: 0, net: null, hole: 0, noiseT: -9, meowT: -9 }), far = -Math.sign(hm.x) * 4, sleep = (x, y = -1.4 * Math.sign(-hm.y)) => Object.assign(gh, { x, y, vx: 0, vy: 0, sp: 0, mode: 'sleep', until: 1e9, int: 0 }), wakeAt = (x, y) => Object.assign(gh, { x, y, vx: 0, vy: 0, sp: 0, mode: 'roam', tx: x, ty: y, int: 0, intT: -9, lock: 0, victim: null, humT: 1e9 });
  let sceneT = 0; const only = (f) => (k) => (k === star ? { x: 0, y: 0, act: false, ...f(S.t - sceneT) } : { x: 0, y: 0 }), go = (x, y) => { const d = Math.hypot(x - me0.x, y - me0.y) || 1; return { x: (x - me0.x) / d, y: (y - me0.y) / d }; }, begin = (f) => () => { sceneT = S.t; f(); }, net0 = S.traps.find((z) => z.kind === 'net');
  const SC = DEMO ? createScenes(team, [
    { s: '소리를 내야 앞이 보여요', set: begin(() => { sleep(far); put(-0.7, 0.45); }), input: only((t) => ({ act: t > 0.7 })), now: () => me0.meowT > 0 && S.t - me0.meowT > 0.42 && scr(me0.x, me0.y) },
    { s: '방울을 주워 내 바구니에 넣어요', set: begin(() => { sleep(far); put(hm.x - Math.sign(hm.x) * 1.3, hm.y - Math.sign(hm.y) * 0.5, 2); }), input: only(() => go(hm.x, hm.y)), now: () => me0.scoreT > sceneT && S.t - me0.scoreT > 0.15 && scr(hm.x, hm.y, 0.15) },
    { s: '유령은 소리를 듣고 와요. 조이스틱을 살짝 밀면 살금살금 걸어요', set: begin(() => { wakeAt(1.1, 0.72); put(-1.0, 0.72); }), input: only((t) => ({ act: t > 0.4 })), now: () => gh.mode === 'hunt' && Math.hypot(gh.x - me0.x, gh.y - me0.y) < 1.15 && scr(gh.x, gh.y) },
    { s: '잡히면 든 방울을 다 쏟아요', set: begin(() => { wakeAt(0.75, 0.72); put(-1.0, 0.72, 4); }), input: only((t) => ({ act: t > 0.2, x: t > 1.1 ? -0.55 : 0 })), now: () => me0.stun > 0 && me0.stun < BELL.STUN - 0.4 && scr(me0.x, me0.y) },
    { s: '그물에 걸리면 휴대폰을 흔들어요', set: begin(() => { sleep(far); if (net0) { const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [net0.x + a * 0.6, net0.y + b * 0.6]).find(([a, b]) => S.L.WALLS.every(([x0, y0, x1, y1]) => a < x0 - 0.2 || a > x1 + 0.2 || b < y0 - 0.2 || b > y1 + 0.2)) || [net0.x + 0.5, net0.y]; put(...s); } }), input: only(() => (net0 && !me0.net ? go(net0.x, net0.y) : {})), now: () => !!me0.net && S.t - net0.seenT > 0.3 && scr(net0.x, net0.y) },
    { s: '대포를 쏘면 온 배가 보여요', set: begin(() => { sleep(far); put(0.3, 1.98); }), input: only((t) => ({ act: t > 0.6 })), now: () => S.cannon[0].t > sceneT && S.t - S.cannon[0].t > 0.55 && scr(0, 2.3) },
  ]) : null;
  const nearCannon = (p) => CANNONS.some((c, i) => Math.hypot(c.x - p.x, c.y - p.y) < BELL.CANNON_R + 0.1 && S.cannon[i].readyT <= S.t);
  const buttonsOf = (p) => (p.net ? [{ mode: 'shake', hot: true }] : nearCannon(p) ? [{ mode: 'rope', hot: true }] : [{ mode: 'wave', left: Math.max(0, p.meowT + BELL.MEOW_CD - S.t), of: BELL.MEOW_CD }]);
  const nearAt = {};
  // ───────── 진행 ─────────
  let phase = DEMO ? 'demo' : 'count', now = performance.now(), t0 = now, last = now, acc = 0, endAt = 0, html = '', nearT = 0, rank = null, opened = false;
  function onEvent(e) { miniSfx('bell', e, S); const me = e.who === human; if (team && phase !== 'demo' && e.who) { const z = { catch: [120, 60, 160], score: 25, net: 90, fall: 90, bump: 90, boom: 60 }[e.type]; if (z) team.buzz(e.who, z); } if (e.type === 'boom') { shakeT = S.t; shakeK = 1.6; burst(e.x, e.y + (e.y > 0 ? 0.35 : -0.35), 0.3, 10, '#ffc46b', 1.6); buzz(60); } if (e.type === 'catch') { shakeT = S.t; shakeK = 1; burst(e.x, e.y, 0.3, 8, '#ff5a5a', 1.4); if (me) buzz([120, 60, 160]); } if (e.type === 'score') { burst(e.x, e.y, 0.25, 5, '#ffd23f', 0.6); if (me) buzz(25); } if (me && (e.type === 'net' || e.type === 'fall' || e.type === 'bump')) buzz(90); if (e.type === 'tilt') { shakeT = S.t; shakeK = 1.4; } }
  const tick = (h) => { const q = {}; let heard = 0; if (human && phase === 'go') { ears.hear(human, mic?.on ? mic.level : 0, S.t); heard = ears.take(human, S.t); } for (const k of kinds) if (k === human) { let x = sx, y = sy; const s = keys.has('shift') ? 0.45 : 1; if (keys.has('arrowleft') || keys.has('a')) x = -s; if (keys.has('arrowright') || keys.has('d')) x = s; if (keys.has('arrowup') || keys.has('w')) y = s; if (keys.has('arrowdown') || keys.has('s')) y = -s; q[k] = { x, y, act: input.act, shake: input.shake, voice: heard }; input.act = false; input.shake = 0; } else { const r = phase === 'go' && team ? team.read(k) : null; if (r) { ears.hear(k, r.vo, S.t); q[k] = { x: r.x, y: r.y, act: r.act, shake: r.swing ? 1 : 0, voice: ears.take(k, S.t) }; } else { if (team) ears.hear(k, 0, S.t); q[k] = bellBot(G, k, mem[k]); } if (phase === 'demo' && SC) q[k] = SC.input(k, q[k]); } G.step(h, q); for (const e of S.events) { onEvent(e); if (phase === 'demo') SC?.on(e); } S.events.length = 0; };
  function hudDraw() {
    flow(phase, { count: Math.max(1, 3 - Math.floor((now - t0) * speed / 800)), left: S.dur - S.t });
    if (team) {
      if (phase === 'count' || phase === 'go') for (const p of S.players) if (LOOK[p.kind].slot != null) team.button(p.kind, buttonsOf(p), { mic: true, sneak: true, shake: !!p.net });
      mh.draw({ phase, scene: SC?.view, t: S.t, left: S.dur - S.t, count: Math.max(1, 3 - Math.floor((now - t0) * speed / 800)), players: S.players.map((p) => ({ kind: p.kind, alive: true, hidden: p.hole > 0, num: p.score })), holder: null, ranking: rank, at: (p) => { const c = cats[p.kind].g.position; return tmp.set(c.x, c.y + 0.62 + 0.1 * Math.ceil(P(p.kind).bells / 2), c.z).project(cam); } }); return;
    }
    const lead = Math.max(1, ...S.players.map((p) => p.score)); let s = `<div class="top">${S.players.slice(0, 2).map(chip).join('')}<span class="time">${Math.ceil(S.dur - S.t)}</span>${S.players.slice(2).map(chip).join('')}</div>`; function chip(p) { return `<span style="color:${BELL_COLOR[p.kind]}">${icon(p.score === lead ? 'crown' : 'bell')}<b>${p.score}</b></span>`; }
    if (phase === 'count') s += `<div class="big">${Math.max(1, 3 - Math.floor((now - t0) / 800))}</div>`; if (phase === 'end') s += `<div class="end">${G.rank().map((k, i) => { const p = S.players.find((q) => q.kind === k); return `<div style="color:${BELL_COLOR[k]}"><b style="color:#fff">${i + 1}</b>${icon('bell')}<b>${p.score}</b></div>`; }).join('')}</div>`; if (s !== html) hud.innerHTML = html = s;
    if (btn) { const p = S.players.find((q) => q.kind === human), c = p.net ? 'shake' : CANNONS.some((o, i) => Math.hypot(o.x - p.x, o.y - p.y) < BELL.CANNON_R + 0.1 && S.cannon[i].readyT <= S.t) ? 'rope' : 'wave'; if (btn.dataset.m !== c) { btn.dataset.m = c; btn.innerHTML = icon(c === 'wave' ? 'paw' : c); } if (meter) meter.style.height = `${mic.level * 100}%`; }
  }
  return new Promise((ok) => {
    let raf = 0; function close() { miniLoop('bell', false); cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('devicemotion', onMotion); removeEventListener('resize', fit); echo.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove(); if (pad) pad.innerHTML = old; }
    addEventListener('resize', fit);
    function frame() {
      now = performance.now(); pace.tick(now); const dt = Math.min(0.1, (now - last) / 1000) * speed; last = now; if (team?.stop) { close(); return; } if (phase === 'count' && now - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || S.over || ((!SC || SC.done) && now - t0 > team.demo * 1000 / speed)) { (team.more ? team.more() : runBellGame({ ...o, seed: seed + 1, again: true })).then(ok); close(); return; } acc += SC ? SC.tick(dt) : dt; while (acc >= 1 / 60) { if (SC?.hold) { acc = 0; break; } acc -= 1 / 60; tick(1 / 60); if (S.over) break; } }
      if (phase === 'go') { acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; tick(1 / 60); if (S.over) { phase = 'end'; endAt = now; rank = G.rank(); break; } } if (team) for (const k of kinds) if (LOOK[k].slot != null) { const n = G.near(k); if (n > 0.05 && now - (nearAt[k] || 0) > 1000 - n * 750) { nearAt[k] = now; team.buzz(k, Math.round(15 + n * 45)); } } if (human) { const n = G.near(human); if (n > 0.05 && now - nearT > 1000 - n * 750) { nearT = now; buzz(Math.round(15 + n * 45)); } } }
      if (phase === 'count') ears.learn(human ? { [human]: mic?.on ? mic.level : 0 } : Object.fromEntries(kinds.map((k) => [k, team?.read(k)?.vo || 0])), Math.floor((now - t0) * speed / 800));
      draw(phase === 'demo' && SC?.hold ? 0 : dt); hudDraw(); if (!opened) { opened = true; t0 = performance.now(); team?.open?.(); } if (phase === 'end' && now - endAt > (team ? 6500 / speed : 6000)) { close(); ok(G.rank()); return; } raf = requestAnimationFrame(frame);
    }
    window.__bell = { G, echo, cats, ship, get phase() { return phase; }, skip(sec) { phase = 'go'; for (let i = 0; i < sec * 60 && !S.over; i++) { tick(1 / 60); if (i > sec * 60 - 240 && i % 3 === 0) draw(1 / 20); } draw(1 / 60); hudDraw(); }, tick, draw, waves };
    if (manual) { phase = 'go'; draw(0); hudDraw(); } else raf = requestAnimationFrame(frame);
  });
}
