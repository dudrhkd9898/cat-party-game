// 개인전 미니게임 "뜨거운 군고구마" 화면 (5판 2026-12-19: 바닷가 언덕 캠프 맵 + 매끈한 그림, 새 규칙)
// 규칙은 game/potato-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·냥! / 키보드) + 컴퓨터 고양이.
// runPotatoGame()은 말판(board-game.js) 개인전 룰렛에서도 불러 씀: 끝나면 등수(늦게 탈락한 순 고양이 이름)를 돌려줌.
// 맵: 주지 않으면 캠프 맵(camp-scene.js, tools/maps/make_camp.py 가 빚음). 맵 편집기에서 만든 맵을 주면 예전 그리기(map-view.js).
import { fxOf, juiceLook, createStop, HIT } from './juice.js';
import { performance, requestAnimationFrame, cancelAnimationFrame } from './pause.js';
import { miniSfx, miniLoop, createFlow } from './mini-sfx.js';
import { createScenes, frac } from './mini-scenes.js';
import * as THREE from 'three';
import { thrift } from './thrift.js';
import { makeFeltDoll } from './felt-doll.js';
import { crowd } from './half/cats.js';
import { createPotato, potatoBot, POTATO } from './game/potato-rules.js';
import { buildMap, applyLight } from './map-view.js';
import { buildCamp, placeGameCam, PITCH } from './camp-scene.js';
import { loadProps, propMaterial, prop, shroomShape, shroomPress } from './props.js';
import { createSplasher } from './water/splash.js';
import { createMiniHud } from './mini-hud.js';
import { createPace, dots } from './mini-pace.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAME0 = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR0 = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const HOT = '#ff7a3b', CY = 1.25, WIDE = 10.5, SIZE = 0.6, BIG = SIZE / 0.4;      // CY = 화면 가운데가 보는 자리(2026-12-27: 언덕 위의 고양이와 섬 앞 끝이 다 보이게). WIDE = 화면 가로 m(네 쪽 바다가 보이는 만큼). SIZE = 고양이 키 m(0.4 → 0.6), BIG = 고구마·고리·이름표도 같은 비율로
const W = (x, y, h = 0) => V(x, h, -y);

/** 군고구마: 자줏빛 껍질 + 갈라진 노란 속 (빨갛게 달아오르게 emissive) */
function makePotato() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#9a4a5e', roughness: 0.9, emissive: '#000000' });
  const shape = new THREE.SphereGeometry(0.065, 28, 20), P = shape.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 0.065, t = 1.08 - 0.42 * x * x; P.setY(i, P.getY(i) * t + 0.012 * x * x); P.setZ(i, P.getZ(i) * t); } shape.computeVertexNormals();      // 양 끝이 갸름하고 살짝 휜 고구마
  const body = new THREE.Mesh(shape, skin); body.scale.set(1.6, 0.85, 0.9); g.add(body);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd04a', roughness: 1, emissive: '#5a3a00' })); inner.position.set(0.004, 0.05, 0.012); inner.scale.set(2.5, 0.42, 0.42); inner.rotation.x = 0.25; g.add(inner);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.userData.skin = skin; g.userData.inner = inner.material;
  return g;
}
/** 넘어가는 고구마: 떡처럼 a 와 b 두 끝에 붙어 길게 늘어난 덩어리. 가늘어진 가운데로 노란 속이 보임 */
function makeGoo() {
  const N = 48, M = 18, g = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * M * 3), K = new Float32Array((N + 1) * M * 3), I = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; I.push(a, b, a + M, b, b + M, a + M); }
  g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })), d = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), q = V(0, 0, 0), c = new THREE.Color(), IN = new THREE.Color('#ffc63d');
  m.castShadow = true; m.frustumCulled = false; m.visible = false;
  /** ra·rb = 두 끝 덩어리의 반지름, n = 가운데 굵기, skin = 껍질 색 */
  m.pull = (a, b, ra, rb, n, skin) => {
    d.subVectors(b, a); const L = d.length() || 1e-4; d.divideScalar(L); u.set(-d.z, 0, d.x); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); w.crossVectors(u, d);
    const x0 = Math.min(-ra, L - rb), x1 = Math.max(ra, L + rb), wa = ra + 0.22 * L, wb = rb + 0.22 * L;
    for (let i = 0; i <= N; i++) {
      const x = x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * i / N)), t = clamp01(x / L), e = Math.sqrt(Math.max(0, ra * ra - x * x)), f = Math.sqrt(Math.max(0, rb * rb - (x - L) ** 2));
      const k = x > 0 && x < L ? n + (ra - n) * 0.92 * Math.exp(-3 * (x / wa) ** 1.5) + (rb - n) * 0.92 * Math.exp(-3 * ((L - x) / wb) ** 1.5) : 0, r = Math.max(e, f, k);      // 덩어리에서 목으로 떡처럼 서서히 가늘어짐
      q.copy(a).addScaledVector(d, x); q.y -= 0.09 * L * 4 * t * (1 - t); c.copy(skin).lerp(IN, clamp01(1.4 - (r - n) / (0.4 * Math.min(ra, rb))) * clamp01(L / (ra + rb) - 0.8));
      for (let j = 0; j < M; j++) { const h = j / M * Math.PI * 2, o = (i * M + j) * 3, cs = Math.cos(h) * r, sn = Math.sin(h) * r; P[o] = q.x + u.x * cs + w.x * sn; P[o + 1] = q.y + u.y * cs + w.y * sn; P[o + 2] = q.z + u.z * cs + w.z * sn; K[o] = c.r; K[o + 1] = c.g; K[o + 2] = c.b; }
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
/** 부채꼴(시간 표시): frac = 0~1 */
function pieGeo(r0, r1, frac) { return new THREE.RingGeometry(r0, r1, 28, 1, Math.PI / 2, Math.max(0.001, frac) * Math.PI * 2); }

/**
 * 미니게임 한 판.
 * @param {object} o host, pad, kinds(고양이 이름들), human(내 고양이, null이면 관전), rig·fabrics, seed, map(맵 편집기 맵, 없으면 캠프)
 * @param {object} [o.team] 여러 명이 휴대폰으로 할 때(말판 board-play.js 가 줌): {look: {이름: {kind, name, color, slot(없으면 컴퓨터)}}, read(이름) → {x, y, act, act2, swing} | null(컴퓨터가 대신), button(이름, [버튼, 둘째 버튼]), buzz(이름, 진동), ready() → [준비한 수, 사람 수], demo: 시연 초, speed, open()(첫 그림을 그림), stop: true 면 그만둠}
 * @returns {Promise<string[]>} 등수(늦게 탈락한 순) 고양이 이름
 */
export async function runPotatoGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff, map = null, team = null, again = false }) {
  const flow = createFlow('potato', !team);
  const LOOK = team?.look, NAMES = LOOK ? Object.fromEntries(kinds.map((k) => [k, LOOK[k].name])) : NAME0, COLOR = LOOK ? Object.fromEntries(kinds.map((k) => [k, LOOK[k].color])) : COLOR0;
  const CAMP = !map || map.camp;
  let G = createPotato(kinds, { seed, map: CAMP ? null : map });
  const MAP = G.S.map;
  const P = (k) => G.S.players.find((p) => p.kind === k);
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = `position:absolute;inset:0;overflow:hidden;background:${CAMP ? '#e9c2b2' : MAP.env.bg};z-index:5`;
  host.appendChild(wrap);
  const TOUCH = navigator.maxTouchPoints > 0;
  const renderer = new THREE.WebGLRenderer({ antialias: CAMP, powerPreference: 'high-performance' }); thrift(renderer);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const LOWH = 300;
  let U = null;
  const pace = createPace(() => fit());
  const fit = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    let pr = CAMP ? dots(h, TOUCH ? 1.5 : 2) * pace.k : Math.min(1, LOWH / Math.max(1, h));
    if (wrap.classList.contains('win')) pr *= 1.6;      // 시연 창은 작고 그림을 확대하므로 더 촘촘히
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); if (U) U.uRes.value.set(w * pr, h * pr);
  };
  renderer.domElement.style.cssText = `position:absolute;inset:0;width:100%;height:100%;${CAMP ? '' : 'image-rendering:pixelated'}`;
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  const mh = team ? createMiniHud(wrap, team, kinds, { demo: !!team.demo && !again, zoom: 2.8 }) : null; if (mh) { hud.remove(); wrap.querySelector('.mh .top').style.cssText = 'top: auto; bottom: 3cqh'; }      // 이름표 줄은 아래로: 언덕 위의 고양이를 가리지 않게
  const scene = new THREE.Scene(), way = (a) => W(Math.cos(a), Math.sin(a)); juiceLook(scene, { dust: '#fdeccd' });
  let camp = null, mv = null, shroom = null, ball = null;
  if (CAMP) {
    hud.innerHTML = '<div class="cbig" style="font-size:22px">캠프로 가는 중…</div>';
    camp = await buildCamp(scene, { touch: TOUCH }); U = camp.U;
    // 방방 버섯과 털실 뭉치(털실 = 털실 한 줄 등반의 것)
    const mat = propMaterial(U), { stem, cap } = shroomShape(), k = 0.85, m = G.S.mush; shroom = new THREE.Group(); shroom.position.copy(W(m.x, m.y, 0.42 * k)); shroom.scale.setScalar(k); shroom.userData.cap = new THREE.Mesh(cap, mat); shroom.add(new THREE.Mesh(stem, mat), shroom.userData.cap); shroom.traverse((o) => { o.castShadow = o.receiveShadow = !!o.isMesh; }); scene.add(shroom);
    ball = prop(await loadProps('ball'), 'BallBlue', mat); ball.geometry.translate(0, -0.3, 0); scene.add(ball);
  } else {
    mv = buildMap(MAP); scene.add(mv.group);
    const hemi = new THREE.HemisphereLight('#fff3e0', '#4a5a30', 0.9); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffe2b8', 1.4); sun.position.set(-2, 6, 3); sun.castShadow = true;
    const SH = Math.max(MAP.w, MAP.h) / 2 + 1;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 0.5, far: 15 }); sun.shadow.bias = -0.002;
    scene.add(sun);
    applyLight(MAP.env.light, hemi, sun, scene, MAP.env.bg);
  }
  fit();
  const sp = CAMP ? createSplasher({ scale: 1 / 8, getHeight: () => POTATO.SEA }, scene, { crownSize: 2.6, dropSize: 0.24 }) : null;      // 털실이 바다에 빠질 때의 물보라(바다 부품의 것)
  const potObj = makePotato(); potObj.visible = false; scene.add(potObj); const goo = makeGoo(); scene.add(goo);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#4a2a30', transparent: true, opacity: 0.28, depthWrite: false });
  const potShadow = new THREE.Mesh(new THREE.CircleGeometry(0.07 * BIG, 16), shadowMat);
  potShadow.rotation.x = -Math.PI / 2; potShadow.visible = false; scene.add(potShadow);
  // 고구마를 든 고양이의 발밑 고리: 고구마가 두근거릴 때마다 같이 커짐
  const spot = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.34, 40), new THREE.MeshBasicMaterial({ color: HOT, transparent: true, depthWrite: false }));
  spot.rotation.x = -Math.PI / 2; spot.visible = false; scene.add(spot);
  // 텐트 문 앞: 1초 기다리는 동안 차오르는 고리
  const Z = (x, y) => Math.max(0, G.level?.(x, y) || 0);      // 그 자리의 땅 높이(언덕)
  const doors = (G.S.tents || []).map((tn) => {
    const base = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.32, 32), new THREE.MeshBasicMaterial({ color: '#fff7e6', transparent: true, opacity: 0.35, depthWrite: false }));
    base.rotation.x = -Math.PI / 2; base.position.copy(W(tn.door[0], tn.door[1], Z(...tn.door) + 0.025)); scene.add(base);
    const fillM = new THREE.Mesh(pieGeo(0.28, 0.35, 0.01), new THREE.MeshBasicMaterial({ color: '#fff7e6', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    fillM.rotation.x = -Math.PI / 2; fillM.position.copy(W(tn.door[0], tn.door[1], Z(...tn.door) + 0.03)); fillM.visible = false; scene.add(fillM);
    return { base, fillM, frac: -1 };
  });
  // 판자(데바데처럼): 세워 둔 나무판 → 냥! 하면 쓰러져 두 바위 사이를 막음
  const palletObjs = (G.S.pallets || []).map((b, i) => {
    const root = new THREE.Group(), L = b.hx * 2 - 0.02;
    root.position.copy(W(b.x - Math.cos(b.rot) * b.hx, b.y - Math.sin(b.rot) * b.hx, 0)); root.rotation.y = b.rot;
    const hinge = new THREE.Group(); hinge.scale.set(1, BIG, BIG); root.add(hinge);
    const wood = new THREE.MeshLambertMaterial({ color: '#b98256' }), dark = new THREE.MeshLambertMaterial({ color: '#7d5236' });
    // 쓰러진 모습 = 옆으로 누운 낮은 울타리, 세운 모습 = 앞면이 보이는 키 큰 판(경첩을 90° 세움)
    for (const y of [0.075, 0.2]) {                                            // 판자 두 장
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, 0.05), wood); m.position.set(L / 2 + 0.01, y, 0); hinge.add(m);
    }
    for (const x of [0.1, L / 2, L - 0.08]) {                                 // 세로대 세 개
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 0.035), dark); m.position.set(x, 0.135, 0.04); hinge.add(m);
    }
    hinge.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(root);
    return { get b() { return G.S.pallets[i]; }, hinge, ang: Math.PI / 2 };
  });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const dirOld = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h, n = performance.now();
    const sh = [Math.sin(n / 23) * shake * 0.05, Math.sin(n / 17) * shake * 0.05];
    if (CAMP) { placeGameCam(cam, U, asp, { w: asp >= 1.6 ? WIDE * Math.max(1, asp / 1.78) : Math.max(8.2, WIDE * asp / 1.78), cx: 0, cy: CY, shake: sh }); return; }
    const Hh = Math.max(MAP.h + 0.6, (MAP.w + 0.5) / asp);
    cam.left = -Hh * asp / 2; cam.right = Hh * asp / 2; cam.top = Hh / 2; cam.bottom = -Hh / 2; cam.near = 0.1; cam.far = 60; cam.updateProjectionMatrix();
    const up = V(0, Math.cos(PITCH), -Math.sin(PITCH)), tgt = V(sh[0], 0.16 + sh[1], 0.05);
    cam.position.copy(tgt).addScaledVector(dirOld, -15); cam.up.copy(up); cam.lookAt(tgt);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, LOOK ? LOOK[k].kind : k);
    c.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(c.object);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 28), new THREE.MeshBasicMaterial({ color: COLOR[k], transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; scene.add(ring);
    let mark = null;
    if (k === human) { mark = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); mark.rotation.x = Math.PI; scene.add(mark); }
    cats[k] = { ...c, ring, mark, outT: -9, ghosted: false };
  }
  crowd(kinds.map((k) => cats[k].object));      // 닿으면 몸이 밀림(보이는 몸만)
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = c.tall || new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = SIZE / h; }
  /** 탈락한 고양이를 반투명 유령으로 */
  function toGhost(c) {
    c.object.traverse((o) => {
      if (!o.isMesh) return;
      const ms = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        const n = m.clone(); n.transparent = true; n.opacity = 0.62; n.depthWrite = !!c.half;      // 새 고양이는 눈꺼풀 뒤의 눈알·입속이 비쳐 보이지 않게
        if (n.color) n.color.lerp(new THREE.Color('#e4e0ff'), 0.55);
        if (n.emissive) n.emissive.set('#5a5090');
        return n;
      });
      o.userData.mat0 = o.material; o.material = Array.isArray(o.material) ? ms : ms[0]; o.castShadow = false;
    });
    c.ghosted = c.object.ghost = true;
  }
  function unGhost(c) { c.object.traverse((o) => { if (o.userData.mat0) { o.material = o.userData.mat0; o.userData.mat0 = null; o.castShadow = true; } }); c.ghosted = c.object.ghost = false; c.outT = -9; }
  // ---------- 효과 ----------
  const fx = [];
  function burst(x, y, h, color, n = 8, size = 0.025, spread = 0.4, up = 0.8) { size *= BIG; spread *= BIG;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1 });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = up * (0.8 + Math.random() * 0.8);
      fx.push({ mesh: m, t0: G.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function puff(x, y, h, color = '#fff6ee', n = 6, size = 0.05) { size *= BIG;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); scene.add(m);
      const a = (i / n) * Math.PI * 2, r = 0.08 + Math.random() * 0.06;
      fx.push({ mesh: m, t0: G.S.t, dur: 0.6, update: (q) => { m.position.copy(W(x + Math.cos(a) * r * (0.5 + q), y + Math.sin(a) * r * (0.5 + q), h + q * 0.12)); m.scale.setScalar(0.6 + q); m.material.opacity = 0.8 * (1 - q); } });
    }
  }
  function steam(x, y, h, size = 0.03) { size *= BIG;
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color: '#f4f1ea', transparent: true, depthWrite: false })); scene.add(m);
    const dx = (Math.random() - 0.5) * 0.1, dy = (Math.random() - 0.5) * 0.1;
    fx.push({ mesh: m, t0: G.S.t, dur: 0.8, update: (q, tt) => { m.position.copy(W(x + dx * tt, y + dy * tt, h + 0.35 * tt)); m.scale.setScalar(1 + q * 1.5); m.material.opacity = 0.75 * (1 - q); } });
  }
  function ringFx(x, y, r0, r1, color, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, Z(x, y) + 0.016)); scene.add(m);
    fx.push({ mesh: m, t0: G.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  /** 바람: 화면을 가로지르는 흰 줄 몇 개 */
  function windFx() {
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 + Math.random() * 0.8, 0.018), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
      m.quaternion.copy(cam.quaternion); m.visible = false; scene.add(m);
      const y = -1.4 + Math.random() * 3.0, h = 0.25 + Math.random() * 0.9, d = Math.random() * 0.6;
      fx.push({ mesh: m, t0: G.S.t + d, dur: 1.3, update: (q) => { const qq = clamp01(q); m.visible = true; m.position.copy(W(5.0 - qq * 9.5, y, h + Math.sin(qq * 9) * 0.05)); m.material.opacity = 0.55 * Math.sin(Math.PI * qq); } });
    }
  }
  // 불똥: 모닥불에서 튀어 오른 작은 불씨(날아감 → 바닥에서 깜빡)
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffc75a' });
  const sparkGlowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sparkMeshes = new Map();
  // 고구마의 두근거림: 터질 때가 가까울수록(마지막 HOT_T 초) 크고 빨갛고 빠르게. beat = 지금까지 뛴 횟수. 넘어갈 때는(2026-12-27 사용자: 떡처럼) 두 고양이의 머리 사이에서 길게 늘어났다가 LET 초에 준 쪽이 떨어져 HOP 초에 받은 쪽으로 뭉침, 그 뒤 출렁
  const HOT_T = 7, HOP = 0.4, LET = 0.18, gooA = V(0, 0, 0), C0 = new THREE.Color('#9a4a5e'), C1 = new THREE.Color('#e8452a'); let beat = 0, giver = null, hopT = -9, landed = true, potTop = 0;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkGlowTex, color: '#ff6a2a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.visible = false; scene.add(halo);
  /** 불똥이 나오기 전 불꽃의 또잉또잉(+ 납작, - 길쭉): 작게 한 번, 크게 한 번, 푹 움츠렸다가 퐁 하고 길쭉해져 떨림 */
  function boing(t) {
    let q = 0; const W = POTATO.SPARK_WIND;
    for (const s of G.S.sparks) {
      const a = t - (s.t0 - W); if (a < 0 || a > W + 0.8) continue;
      if (a < W) { const u = a / W; q += u < 0.36 ? 0.20 * Math.sin(u / 0.36 * Math.PI * 2) : u < 0.74 ? 0.32 * Math.sin((u - 0.36) / 0.38 * Math.PI * 2) : 0.46 * Math.sin((u - 0.74) / 0.26 * Math.PI / 2); }
      else { const b = a - W; q += b < 0.07 ? 0.46 - 0.92 * b / 0.07 : -0.46 * Math.exp(-6.5 * (b - 0.07)) * Math.cos((b - 0.07) * 24); }
    }
    return Math.max(-0.5, Math.min(0.5, q));
  }
  const fireBig = () => (G.S.fireR0 ? 1 + (POTATO.FIRE_SIZE - 1) * (G.S.fireR - G.S.fireR0) / (POTATO.FIRE_R1 - G.S.fireR0) : 1), fireTop = () => 0.42 * fireBig();      // 불꽃의 크기(2026-12-24 사용자: 1.5배 더 크게). 못 들어가는 둘레 fireR 은 그보다 조금만 큼
  const stop = createStop();      // 부딪힌 순간 아주 잠깐 멈춤(juice.js)
  const rollAxis = V(0, 0, 0), rollQ = new THREE.Quaternion(), ballAt = V(0, 0, 0); let ballT = -9, dustT = 0;
  let shakeT = -9, shakeK = 1, popText = null, flash = -9, windT = -9, collapseT = -9;
  const pop = (text, color = '#fff') => { if (mh) { mh.pop(text); return; } popText = { text, color, at: performance.now() }; };
  // ---------- 조작 ----------
  const input = { act: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if ((k === 'k' || k === 'j' || k === ' ' || k === 'enter') && down) { input.act = true; e.preventDefault(); }
    if (down) keys.add(k); else keys.delete(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => { if (!e.repeat) onKey(e, true); }, ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad?.innerHTML;
  if (team) { /* 조작은 휴대폰(team.read)에서 */ } else if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cpush ppush" style="background:${COLOR[human]}">점프<small style="color:#fff">폴짝</small><i></i></button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} · 🍠 들고 있으면 다른 고양이에게 닿아서 넘기기 · 바다에 빠지면 탈락 · 버튼 = 점프, 언덕 위로도 올라감 · 버섯 = 높이 튀어 오름 · 언덕 위의 털실 = 밀면 굴러 내려감 · 텐트 문 앞에 1초 서 있으면 반대쪽 텐트로</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 군고구마를 돌려요</p>`;
  const stick = pad?.querySelector('.stick'), knob = pad?.querySelector('.knob'), btn = pad?.querySelector('.ppush');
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
  /** 버튼이 지금 하는 일: 단독 시험 화면과 휴대폰이 같이 씀. left = 다시 쓸 수 있을 때까지(초), of = 전체(초) */
  function buttonOf(k) {
    const me = P(k), pt = G.S.pot, St = G.S.t, holding = pt && pt.state === 'held' && pt.holder === k;
    if (!me.alive) return { mode: 'ghost', left: Math.max(0, me.ghostCd), of: POTATO.GHOST_CD };
    return { mode: !holding && G.nearPallet(me) ? 'pallet' : 'jump', left: 0, of: 1 };
  }
  // ---------- 진행 ----------
  let mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  /** 시연이 끝나면 처음 상태로 되돌리고 진짜 판을 시작 */
  function restart() {
    G = createPotato(kinds, { seed: seed + 1, map: CAMP ? null : map }); mem = Object.fromEntries(kinds.map((k) => [k, {}])); acc = 0; steamAcc = 0; beat = 0; hopT = -9; landed = true; shakeT = flash = windT = collapseT = ballT = -9; dustT = 0;
    for (const f of fx) { scene.remove(f.mesh); f.mesh.geometry.dispose(); } fx.length = 0; for (const m of sparkMeshes.values()) scene.remove(m); sparkMeshes.clear();
    for (const k of kinds) unGhost(cats[k]); phase = 'count'; t0 = performance.now(); mh.start();
  }
  const speed = team?.speed || 1; let opened = false;
  let phase = team?.demo && !again ? 'demo' : 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0, steamAcc = 0;
  // 시연 장면. 터지는 것은 마지막 장면까지 미룸
  const on = (x, y, h = 0.2) => () => frac(W(x, y, h).project(cam)), onCat = (k) => () => frac(cats[k].object.position.clone().setY(cats[k].object.position.y + 0.38).project(cam));
  let climb = null, roll = null; const calm = () => { if (G.S.pot) G.S.pot.fuse = 99; }, holder = () => G.S.pot?.state === 'held' && P(G.S.pot.holder);
  const put = (p, x, y, z = 0) => Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, kx: 0, ky: 0, stun: 0, air: false, hidden: false, tent: null });
  const SC = createScenes(again ? null : team, [
    { s: '뜨거운 고구마가 아무에게나 날아와요', set: () => { G.S.nextPotAt = G.S.t + 0.4; }, now: calm, see: (e) => e.type === 'give' && onCat(e.who) },
    { s: '다른 고양이에게 닿으면 넘어가고 서로 튕겨요', set: () => { roll = holder(); if (roll) { put(roll, -1, -1.85); put(G.S.players.find((q) => q !== roll && q.alive), 0.1, -1.85); } }, input: (k) => ({ x: k === roll?.kind && holder() === roll ? 1 : 0, y: 0 }), now: () => { calm(); const a = G.S.t - hopT, h = holder(); return h && giver && a > 0.13 && a < HOP && on((giver.x + h.x) / 2, h.y, 0.75); } },      // 고구마가 길게 늘어난 순간
    { s: '점프하거나 버섯을 밟아 언덕 위로 올라가요', set: () => { const h = holder(); climb = G.S.players.find((q) => q !== h && q.alive); put(climb, -0.6, 1.5); }, now: calm, input: (k) => ({ x: 0, y: k === climb?.kind && climb.y < 2.8 ? 1 : 0 }), see: (e) => e.type === 'land' && e.z > 1 && onCat(e.who), max: 8 },
    { s: '언덕 위의 털실을 밀면 굴러 내려가 튕겨 내요', set: () => { const h = holder(); roll = G.S.players.find((q) => q !== h && q !== climb && q.alive); put(climb, -0.6, 2.9, 1.31); put(roll, 1.7, 0.5); }, now: calm, input: (k) => { const b = G.S.yarn, dx = b.x - roll.x, dy = b.y - roll.y, d = Math.hypot(dx, dy) || 1; return k === climb?.kind ? { x: 1, y: 0 } : k === roll?.kind && b.down ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; }, see: (e) => e.type === 'yarnHit' && on(e.x, e.y, e.z + 0.3), max: 8 },
    { s: '크게 두근거리면 곧 터져요. 끝까지 남으면 1등', set: () => { const p = G.S.pot; if (p) p.fuse = G.S.t - p.born + 2.6; }, see: (e) => e.type === 'boom' && on(e.x, e.y, e.z + 0.3) },
  ]);
  const hudHTML = () => {
    const nowMs = performance.now(), pot = G.S.pot;
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((nowMs - t0) / 800))}</div>`
      : phase === 'go' && G.S.t < 0.9 ? `<div class="cbig">뜨거워! 넘겨!</div>`
      : popText && nowMs - popText.at < 1300 ? `<div class="cbig" style="font-size:24px;color:${popText.color}">${popText.text}</div>` : '';
    const list = kinds.map((k) => { const p = P(k), has = pot && pot.state === 'held' && pot.holder === k; return `<span class="${p.alive ? '' : 'out'}"><i style="background:${COLOR[k]}"></i>${p.alive ? '' : '👻'}${NAMES[k]}${has ? ' 🍠' : ''}</span>`; }).join('');
    let end = '';
    if (phase === 'end') end = `<div class="cend"><div style="color:${HOT}">결과</div>${G.ranking().map((k, i) => { const p = P(k); return `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]} ${p.alive ? '끝까지 버팀!' : cats[k].sea ? '풍덩!' : '펑!'} · 넘김 ${p.gives} · 받음 ${p.catches}</div>`; }).join('')}</div>`;
    const alive = G.S.players.filter((p) => p.alive).length;
    return `<div class="ctop"><b>뜨거운 군고구마</b><span class="ctime">남은 ${alive}마리</span></div><div class="ccats">${list}</div>${big}${end}`;
  };
  return new Promise((resolve) => {
    function onEvent(e, nowMs) {
      miniSfx('potato', e, G.S);
      const p = e.who && P(e.who); if (team && phase !== 'demo') { const z = { give: [60, 40, 60], boom: 350, burn: 120, palletHit: 120, mush: 50, yarnHit: 220 }[e.type]; if (z) team.buzz(e.who, z); if (e.type === 'bump') { team.buzz(e.a, 30); team.buzz(e.b, 30); } if (e.type === 'tag' || e.type === 'dashHit' || e.type === 'haunt') team.buzz(e.target, [60, 40, 60]); }
      if (e.type === 'spawn') { const f = G.S.fire; burst(f.x, f.y, 0.3, '#ffd04a', 12, 0.025, 0.4, 1.4); burst(f.x, f.y, 0.3, '#ff5a2b', 8, 0.02, 0.3, 1.2); pop('🔥 모닥불에서 펑!', HOT); }
      if (e.type === 'give') { giver = null; hopT = G.S.t - HOP; landed = true; pop(`🍠 ${NAMES[e.who]} 머리 위에 군고구마!`, HOT); ringFx(p.x, p.y, 0.08, 0.6, HOT, 0.5); }
      if (e.type === 'bump') { const a = P(e.a), b = P(e.b), d = Math.atan2(b.y - a.y, b.x - a.x); cats[e.a].hit?.({ dir: way(d + Math.PI), k: HIT.weak.k }); cats[e.b].hit?.({ dir: way(d), k: HIT.weak.k }); stop.hit(HIT.weak.stop); puff(e.x, e.y, e.z + 0.3, '#ffffff', 7, 0.045); ringFx(e.x, e.y, 0.06, 0.45, '#ffffff', 0.25); }
      if (e.type === 'jump') puff(e.x, e.y, e.z + 0.03, '#f3dcb6', 4, 0.03); if (e.type === 'land') puff(e.x, e.y, e.z + 0.03, '#f3dcb6', 6, 0.035);
      if (e.type === 'mush') { fxOf(scene).pop(W(e.x, e.y, 0.4), 12, 0.7, { c: ['#f2788f', '#ffffff', '#ffd6dd'], s: 0.03, up: 2.4 }); cats[e.who].feel?.('joy', 1.2); }
      if (e.type === 'yarnPush') { puff(e.x, e.y, e.z + 0.1, '#ffffff', 6, 0.045); cats[e.who].feel?.('joy', 1.5); }
      if (e.type === 'yarnLand') { puff(e.x, e.y, e.z + 0.05, '#f3dcb6', 9, 0.06); if (e.v > 3) { shakeT = G.S.t; shakeK = 0.5; } }
      if (e.type === 'yarnWall') puff(e.x, e.y, e.z + 0.3, '#ffffff', 5, 0.04);
      if (e.type === 'yarnGone' || e.type === 'yarnBack') { puff(e.x, e.y, e.z + 0.34, '#ffffff', 10, 0.08); if (e.type === 'yarnBack') ballT = G.S.t; }
      if (e.type === 'yarnHit') { stop.hit(HIT.strong.stop); shakeT = G.S.t; shakeK = 1; cats[e.who].hit?.({ dir: way(Math.atan2(p.ky, p.kx)), k: HIT.strong.k, hold: HIT.strong.stop + 0.02 }); cats[e.who].feel?.('wow', 1.2); fxOf(scene).impact(W(e.x, e.y, e.z + 0.35), 1, 1.4); ringFx(e.x, e.y, 0.1, 0.9, '#ffffff', 0.35); }
      if (e.type === 'tentIn') { puff(p.x, p.y, p.z + 0.2, '#fff6ee', 6, 0.05); }
      if (e.type === 'tentOut') { puff(e.x, e.y, e.z + 0.2, '#fff6ee', 6, 0.05); if (e.who === human) pop('반대쪽 텐트로 쏙!', '#fff'); }
      if (e.type === 'haunt') { ringFx(e.x, e.y, 0.05, 0.35, '#b9a8ff', 0.5); puff(e.x, e.y, Z(e.x, e.y) + 0.35, '#d8ccff', 5, 0.04); if (e.target === human) pop('👻 유령이 붙잡았다! 느려져…', '#d8ccff'); else if (e.who === human) pop('👻 붙잡았다!', '#d8ccff'); }
      if (e.type === 'wind') { windT = G.S.t; windFx(); pop('🌬 바람이 분다!', '#ffffff'); }
      if (e.type === 'collapse') { collapseT = G.S.t; shakeT = G.S.t; shakeK = 1; burst(e.x, e.y, 0.35, '#ffd04a', 16, 0.03, 0.8, 1.6); burst(e.x, e.y, 0.35, '#ff5a2b', 12, 0.025, 0.7, 1.4); pop('🔥 장작이 무너졌다! 불길이 커진다!', HOT); }
      if (e.type === 'sparkUp') { const f = G.S.fire, h = fireTop(); burst(f.x, f.y, h, '#ffd04a', 9, 0.026, 0.55, 1.0); puff(f.x, f.y, h, '#fff0c8', 6, 0.06); }      // ♪ 퐁
      if (e.type === 'burn') { burst(e.x, e.y, 0.05, '#ffb347', 8, 0.018, 0.35, 0.9); if (e.who === human) pop('앗 뜨거! 불똥!', HOT); }
      if (e.type === 'tag') { giver = P(e.who); hopT = G.S.t; landed = false; stop.hit(HIT.mid.stop); cats[e.who].hit?.({ dir: way(Math.atan2(P(e.who).y - P(e.target).y, P(e.who).x - P(e.target).x)), k: HIT.weak.k, lines: false }); cats[e.target].hit?.({ dir: way(Math.atan2(P(e.target).y - P(e.who).y, P(e.target).x - P(e.who).x)), k: HIT.mid.k, hold: HIT.mid.stop + 0.02, lines: false }); if (e.target === human) pop('앗 뜨거!', HOT); else if (e.who === human) pop('넘겼다!', '#fff'); }
      if (e.type === 'palletDown') { if (e.who === human) pop('판자 쿵! 길을 막았다', '#fff'); }
      if (e.type === 'palletHit') { shakeT = G.S.t; shakeK = 1; burst(e.x, e.y, 0.2, '#e8c49a', 8, 0.025, 0.3); if (e.who === human) pop('판자에 깔렸다! 어질…', '#fff'); }
      if (e.type === 'palletUp') { const b = G.S.pallets[e.i]; puff(b.x, b.y, 0.2, '#fff6ee', 5, 0.04); }
      if (e.type === 'yarnSea') sp?.splash(e.x, -e.y, 1);
      if (e.type === 'boom') { const f = fxOf(scene), o = W(e.x, e.y, e.z + 0.38); f.impact(o, 1.1, 1.6, '#ffb347'); f.puff(W(e.x, e.y, e.z + 0.1), 12, 0.9, { k: 2, c: '#6b5648' }); f.stones(o, 8, 0.6, { c: '#7a4a2a' });
        burst(e.x, e.y, e.z + 0.38, '#ffd04a', 14, 0.035, 0.7, 1.2); burst(e.x, e.y, e.z + 0.38, '#ff5a2b', 10, 0.03, 0.6, 1.0); burst(e.x, e.y, e.z + 0.38, '#3a2a20', 12, 0.03, 0.5, 0.8);
        ringFx(e.x, e.y, 0.15, 1.35, HOT, 0.5); shakeT = G.S.t; shakeK = 1; flash = nowMs;
        cats[e.who].outT = G.S.t;
        pop(`펑!! ${NAMES[e.who]} 탈락 → 👻`, HOT);
      }
    }
    function frame() {
      const nowMs = performance.now(); const dt = Math.min(0.1, (nowMs - last) / 1000) * speed; last = nowMs;
      if (team?.stop) { cleanup(); return; }
      if (phase === 'count' && nowMs - t0 > 2400 / speed) phase = 'go';
      if (phase === 'demo') { const [n, all] = team.ready(); if (n >= all || G.S.over || (SC ? SC.done : nowMs - t0 > team.demo * 1000 / speed)) { if (team.more) { cleanup(); resolve(team.more()); return; } restart(); } }
      const me = human && P(human);
      if (phase === 'go' || phase === 'demo') {
        acc += stop.take(phase === 'demo' && SC ? SC.tick(dt) : dt);
        while (acc >= 1 / 60) {
          if (phase === 'demo' && SC?.hold) { acc = 0; break; }
          acc -= 1 / 60;
          const inputs = {};
          for (const k of kinds) {
            if (k === human) {
              let x = sx, y = sy;
              if (keys.has('arrowleft') || keys.has('a')) x = -1; if (keys.has('arrowright') || keys.has('d')) x = 1;
              if (keys.has('arrowup') || keys.has('w')) y = 1; if (keys.has('arrowdown') || keys.has('s')) y = -1;
              inputs[k] = { x, y, act: input.act };
              input.act = false;
            } else { const r = phase === 'go' && team ? team.read(k) : null; inputs[k] = r ? { x: r.x, y: r.y, act: r.act } : potatoBot(G, k, mem[k]); if (phase === 'demo' && SC) inputs[k] = SC.input(k, inputs[k]); }
          }
          if (phase === 'demo' && !SC && G.S.pot) G.S.pot.fuse = Math.min(G.S.pot.fuse, 4.6);      // 시연에서는 일찍 터져서 무엇을 피하는 놀이인지 보임
          G.step(1 / 60, inputs);
          for (const e of G.S.events) { onEvent(e, nowMs); if (phase === 'demo') SC?.on(e); }
          G.S.events.length = 0;
          if (G.S.over && phase === 'demo') break;
          if (G.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      const St = G.S.t;
      // ---- 모닥불·장작 거치대 ----
      if (camp) {
        camp.setGrow(fireBig(), boing(St));
        camp.update(St + 0.0);
        const rk = camp.rack;
        if (rk) {
          const fx0 = G.S.fire.x, fy0 = G.S.fire.y, dx = fx0 - rk.position.x, dz = -fy0 - rk.position.z, l = Math.hypot(dx, dz) || 1;
          const axis = V(dz / l, 0, -dx / l);   // 위 × (모닥불 쪽)
          let ang = 0, sink = 0;
          if (windT > 0 && St >= windT && St < POTATO.COLLAPSE_T) ang = 0.08 * Math.sin((St - windT) * 18) * clamp01((St - windT) / 0.3);   // 바람에 흔들흔들
          if (St >= POTATO.COLLAPSE_T) { const q = clamp01((St - POTATO.COLLAPSE_T) / 0.45); ang = q * q * 1.35; sink = clamp01((St - POTATO.COLLAPSE_T - 0.35) / 0.5); }
          rk.quaternion.setFromAxisAngle(axis, ang);
          rk.position.y = -sink * 0.35; rk.scale.setScalar(1 - sink * 0.6); rk.visible = sink < 1;
        }
      } else if (mv) mv.update(nowMs);
      // ---- 버섯과 털실 ----
      if (shroom) {
        shroomPress(shroom.userData.cap, St - G.S.mush.hit, St);
        const b = G.S.yarn, now = W(b.x, b.y, b.z + b.r), dx = now.x - ballAt.x, dz = now.z - ballAt.z, d = Math.hypot(dx, dz); ball.visible = b.state !== 'gone';
        if (b.state === 'roll' && d > 1e-5) { ball.quaternion.premultiply(rollQ.setFromAxisAngle(rollAxis.set(dz / d, 0, -dx / d), d / b.r)); if (b.vz === 0 && St > dustT) { dustT = St + 0.1; puff(b.x, b.y, b.z + 0.03, '#f3dcb6', 1, 0.04); } }
        const u = clamp01((St - ballT) / 0.4); ball.scale.setScalar((b.r / 0.3) * (1 - (1 - u) ** 2 * (1 - 3 * u))); ball.position.copy(now); ballAt.copy(now);      // 새로 생길 때는 조금 부풀었다가 제 크기로
      }
      // ---- 판자 ----
      for (const o of palletObjs) {
        const b = o.b, since = St - b.at;
        let ang;
        if (b.state === 'down') { const q = clamp01(since / POTATO.PALLET_FALL); ang = Math.PI / 2 * (1 - q * q); if (q >= 1 && since < POTATO.PALLET_FALL + 0.08) { burst(b.x, b.y, 0.05, '#e8c49a', 10, 0.025, 0.3); shakeT = G.S.t; shakeK = 1; } }
        else { const q = b.at > 0 ? clamp01(since / 0.5) : 1; ang = Math.PI / 2 * (1 - (1 - q) * (1 - q)); }
        o.hinge.rotation.z = ang;
      }
      // ---- 불똥 ----
      for (const s of G.S.sparks) {
        let m = sparkMeshes.get(s.id);
        if (s.state === 'wind') continue;
        if (s.state === 'gone') { if (m) { scene.remove(m); sparkMeshes.delete(s.id); } continue; }
        if (!m) { m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), sparkMat); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkGlowTex, color: '#ff8a3a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(0.32); m.add(gl); scene.add(m); sparkMeshes.set(s.id, m); }
        if (s.state === 'fly') {
          const q = clamp01((St - s.t0) / POTATO.SPARK_FLY), f = G.S.fire;
          m.position.copy(W(f.x + (s.x - f.x) * q, f.y + (s.y - f.y) * q, fireTop() * (1 - q) + 0.03 * q + 2.6 * q * (1 - q)));
          m.scale.setScalar(q < 0.18 ? 0.4 + 1.6 * q / 0.18 : 2.0 - 0.8 * (q - 0.18) / 0.82);
        } else { m.position.copy(W(s.x, s.y, 0.03)); m.scale.setScalar(0.8 + 0.35 * Math.abs(Math.sin(nowMs / 140 + s.x * 7))); }
      }
      // ---- 군고구마 ----
      const pt = G.S.pot;
      potObj.visible = !!pt; goo.visible = potShadow.visible = spot.visible = halo.visible = false;
      if (pt) {
        const held = pt.state === 'held', left = held ? pt.fuse - (St - pt.born) : 99, heat = held ? clamp01((St - pt.born) / pt.fuse) : 0, hot = clamp01(1 - left / HOT_T);
        const n0 = Math.floor(beat); beat += dt / (1 - 0.66 * hot); if (held && hot > 0 && Math.floor(beat) > n0) { miniSfx('potato', { type: 'beat', hot }, G.S); if (team && phase === 'go') team.buzz(pt.holder, 15 + 35 * hot); }
        const u = beat % 1, thump = Math.exp(-4.5 * u) * Math.sin(u * Math.PI * 3), flashK = Math.exp(-5 * u), a = St - hopT, q = clamp01(a / HOP), swell = clamp01(1 - left / 0.45);
        const jelly = q < 1 ? 0 : 0.55 * Math.exp(-4.2 * (a - HOP)) * Math.cos((a - HOP) * 13), sy = Math.max(0.45, 1 + (0.1 + 0.3 * hot) * thump - jelly - 0.2 * swell), sx = 1 / Math.sqrt(sy);
        const k = BIG * (1.5 + 0.3 * heat + 0.65 * hot * hot) * (1 + 0.1 * hot * flashK + 0.35 * swell * swell), half = 0.055 * k * sy; let h = 0;
        if (held) {
          const p = P(pt.holder); h = p.z + 0.58 + half; potTop = h + half;
          spot.visible = !p.hidden; spot.position.copy(W(p.x, p.y, Z(p.x, p.y) + 0.02)); spot.scale.setScalar(1 + (0.12 + 0.35 * hot) * flashK); spot.material.opacity = 0.6 + 0.4 * flashK;
        } else { const t = clamp01((St - pt.spawnT) / POTATO.SPAWN_T); h = 0.3 + (0.58 + half + P(pt.target).z - 0.3) * t + 4 * 1.1 * t * (1 - t); }
        potObj.position.copy(W(pt.x, pt.y, h));
        if (q < 1 && giver) {      // giver 없음 = 모닥불에서 막 도착(소수점 때문에 q 가 1 보다 아주 조금 작게 나올 수 있음)
          const R = 0.084 * k, off = clamp01((a - LET) / (HOP - LET)), m = clamp01(a / LET), end = potObj.position; potObj.visible = false; goo.visible = true;
          gooA.copy(W(giver.x + Math.cos(giver.face) * 0.1, giver.y + Math.sin(giver.face) * 0.1, giver.z + 0.58 + half)).lerp(end, off * off * off);
          goo.pull(gooA, end, R * (1 - 0.45 * m - 0.2 * off), R * (0.45 + 0.35 * m + 0.2 * off), R * Math.min(0.75, 0.24 / (gooA.distanceTo(end) + 0.05)) + 0.014, potObj.userData.skin.color);
        } else if (!landed) { landed = true; cats[pt.holder]?.hit?.({ k: HIT.weak.k, down: true, lines: false }); }
        if (held) potObj.rotation.set(0.3, 0.35 * Math.sin(nowMs / 900), Math.sin(beat * Math.PI) * 0.1); else potObj.rotation.z -= dt * 12;
        potObj.scale.set(k * sx, k * sy, k * sx);
        const skin = potObj.userData.skin, g = hot * (0.45 + 0.55 * flashK); skin.color.lerpColors(C0, C1, hot); skin.emissive.setRGB(0.12 * heat + 0.6 * g, 0.02 * heat + 0.17 * g, 0); potObj.userData.inner.emissive.setRGB(0.1 + 0.8 * g, 0.04 + 0.5 * g, 0.05 * g);
        halo.visible = hot > 0; halo.position.copy(potObj.position); halo.scale.setScalar(0.42 * k); halo.material.opacity = 0.75 * g;
        steamAcc += dt * (2 + heat * 14);
        while (steamAcc >= 1) { steamAcc -= 1; steam(pt.x, pt.y, h + half, 0.02 + heat * 0.025); }
      }
      // ---- 텐트 문 ----
      doors.forEach((d, i) => {
        let best = 0; for (const p of G.S.players) if (p.alive && !p.hidden && p.tentAt === i) best = Math.max(best, p.tentWait / POTATO.TENT_WAIT);
        d.fillM.visible = best > 0.02;
        const fr = Math.round(best * 24) / 24;
        if (d.fillM.visible && fr !== d.frac) { d.frac = fr; d.fillM.geometry.dispose(); d.fillM.geometry = pieGeo(0.28, 0.35, fr); }
        d.base.material.opacity = 0.25 + 0.15 * Math.sin(nowMs / 400 + i);
      });
      // ---- 고양이 ----
      for (const p of G.S.players) {
        const c = cats[p.kind], o = c.object;
        const tt = St + kinds.indexOf(p.kind) * 0.3;
        o.visible = !p.hidden;
        { const hot = p.alive && !!pt && pt.state === 'held' && pt.holder === p.kind; if (hot !== !!c.hot) { c.hot = hot; c.feel?.(hot ? 'fluster' : null, 99); } }      // 뜨거운 것을 들고 있는 동안 당황
        if (!p.alive) {
          const q = clamp01((St - c.outT) / 0.9);
          if (q < 1) {
            // 펑! 하고 그 자리에서 빙글 튀어 오름 → 유령이 됨
            o.position.copy(W(p.x, p.y, p.z + 4 * 0.7 * q * (1 - q))); o.rotation.set(0, q * 12, 0); o.scale.setScalar(S);
            c.poseMix([['Hit_Knockback', 0.3, 1]]);
          } else {
            if (!c.ghosted) { toGhost(c); c.feel?.('sad', 3); }
            o.position.copy(W(p.x, p.y, p.z + 0.24 + 0.05 * Math.sin(nowMs / 300 + kinds.indexOf(p.kind))));
            o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0); o.rotateX(0.15);
            o.scale.setScalar(S * 0.95);
            const grab = p.ghostCd > POTATO.GHOST_CD - 0.4;
            c.poseMix([[grab ? 'Punch_Jab' : 'Idle_Loop', grab ? (POTATO.GHOST_CD - p.ghostCd) * 1.8 : Math.floor(tt * 6) / 6, 1]]);
          }
          c.ring.visible = false;
          if (c.mark) c.mark.position.copy(W(p.x, p.y, p.z + 0.93));
          continue;
        }
        const holding = pt && pt.state === 'held' && pt.holder === p.kind;

        const hop = holding && !p.air ? Math.abs(Math.sin(beat * Math.PI)) * 0.04 : 0;
        o.position.copy(W(p.x, p.y, p.z + hop));
        o.rotation.set(0, Math.atan2(Math.cos(p.face), -Math.sin(p.face)), 0);

        o.scale.setScalar(S);
        const sp = Math.hypot(p.vx, p.vy);
        let mix;
        if (p.stun > 0.05) mix = [['Hit_Knockback', 0.15 + Math.max(0, POTATO.BURN_T - p.stun) * 0.4, 1]];
        else if (p.air) mix = [['Jump_Loop', tt * 0.8, 1]];
        else if (sp > 0.9) mix = [['Jog_Fwd_Loop', tt * 1.5, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt * (holding ? 3 : 1), 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(St, 1);
        c.ring.visible = !p.hidden;
        c.ring.position.copy(W(p.x, p.y, Z(p.x, p.y) + 0.012)); c.ring.material.opacity = holding ? 1 : 0.6;
        c.ring.material.color.set(St < p.slowUntil ? '#b9a8ff' : COLOR[p.kind]);
        if (c.mark) { c.mark.visible = !p.hidden; c.mark.position.copy(W(p.x, p.y, (holding ? potTop + 0.12 : p.z + 0.84) + 0.03 * Math.sin(nowMs / 150))); }
      }
      // ---- 휴대폰 버튼 ----
      if (btn && me) {
        const { mode, left, of } = buttonOf(human), fill = 1 - clamp01(left / of);
        if (btn.dataset.mode !== mode) {
          btn.dataset.mode = mode;
          btn.innerHTML = {
            jump: '점프<small style="color:#fff">폴짝</small>', pallet: '판자 쿵!<small style="color:#fff">길을 막아</small>', ghost: '👻 붙잡기<small style="color:#fff">1초 느리게</small>',
          }[mode] + '<i></i>';
          btn.style.background = mode === 'ghost' ? '#7b6fb0' : COLOR[human];
        }
        const bar = btn.querySelector('i'); if (bar) bar.style.width = `${Math.round(fill * 100)}%`;
      }
      if (team && (phase === 'count' || phase === 'go')) for (const k of kinds) if (LOOK[k].slot != null) team.button(k, [buttonOf(k)]);
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (St - f.t0) / f.dur; if (q >= 1) { scene.remove(f.mesh); f.mesh.geometry.dispose(); fx.splice(i, 1); } else if (q >= 0) f.update(q, St - f.t0); }
      sp?.update(dt); placeCam(Math.max(0, 1 - (St - shakeT) / 0.5) * shakeK);
      renderer.render(scene, cam);
      wrap.style.filter = nowMs - flash < 90 ? 'brightness(1.5)' : '';
      flow(phase, { count: Math.max(1, 3 - Math.floor((nowMs - t0) * (team?.speed || 1) / 800)) });
      if (mh) mh.draw({ phase, scene: SC?.view, t: G.S.t, count: Math.max(1, 3 - Math.floor((nowMs - t0) * speed / 800)), players: G.S.players, holder: pt && pt.state === 'held' ? pt.holder : null, ranking: phase === 'end' ? G.ranking() : null, at: (p) => { const c = cats[p.kind].object.position, v = V(c.x, pt?.holder === p.kind ? potTop + 0.12 : c.y + 0.52 * BIG, c.z).project(cam); if (v.y > 0.9) v.y = 0.9; return v; } }); else hud.innerHTML = hudHTML();
      if (!opened) { opened = true; t0 = performance.now(); team?.open?.(); }
      if (phase === 'end' && nowMs - endAt > (team ? 6500 / speed : 3200)) { cleanup(); resolve(G.ranking()); return; }
      pace.tick(performance.now()); raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    const onResize = () => { fit(); };
    addEventListener('resize', onResize);
    function cleanup() {
      miniLoop('potato', false);
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', onResize);
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      if (pad) pad.innerHTML = padOld;
    }
    window.__potato = { get G() { return G; }, get phase() { return phase; }, cats, input, scene, camp };
  });
}

/** 군고구마 전용 모양 (CAVE_CSS 위에 덧붙임) */
export const POTATO_CSS = `
#pad .cave-pad .cbtns .ppush{position:relative;overflow:hidden}
#pad .cave-pad .cbtns .ppush i{position:absolute;left:0;bottom:0;height:6px;background:#ffe27a}
`;
