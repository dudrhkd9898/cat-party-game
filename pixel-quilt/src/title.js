// TV 타이틀 화면 초안 (2026-12-22): 냥봉섬 배경 + 로고 + 참가 QR 카드. 참가하면 고양이가 하늘에서 앞쪽 뗏목으로 내려온다.
// 배경 모델은 tools/title/make_title.py, 글자 윤곽은 tools/title/make_logo.py 가 만듦. 휴대폰이 QR로 들어옴(net/title-room.js, 휴대폰 쪽 join.html). artifact 안이나 ?mock=1·?still=1 이면 연결 없이 시험 버튼.
// 주소 옵션: ?ui=0(시험 버튼 숨김) ?n=0~4(처음부터 있는 고양이) ?still=1&t=초(멈춘 그림) ?solo=1(혼자서도 출발) ?try=1(모두 해 보기: 혼자서도 출발, 판 길이 고르기 없이 미니게임을 골라 설명과 연습을 끝없이) 
import { performance, requestAnimationFrame, setTimeout, clearTimeout, paused } from './pause.js';
import { sfx, loop, music, startSfx, onSfx, readySfx } from './sfx.js';
import * as THREE from 'three';
import { thrift } from './thrift.js';
import { loadGLB } from './load-glb.js';
import { makeUniforms } from './camp-scene.js';
import { clayMaterial, makeSky, makeSea } from './clay-look.js';
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig, makeFeltDoll, CAT_FILES, CAT_Q } from './felt-doll.js';
import { picOf } from './half/cats.js';
import { rockStrata } from './strata.js';
import { GLYPH } from './title-logo.js';
import { en } from './en-glyph.js';
import { openTitleRoom } from './net/title-room.js';
import { passQuery, BACKUP } from './net/remote-pad.js';
import { createPace, dots } from './mini-pace.js';
import { CATS } from './title-cats.js';
import { createPadScreen } from './pad-screen.js';
import { createTvMenu } from './tv-menu.js';
import { LENGTHS, CHOICES, ONLY, routeSvg, lengthText } from './title-route.js';
import { PAL } from './board-land.js';
import { addCss, TV_SKIN } from './ui-look.js';
addCss('uicss', TV_SKIN);
import { loadClouds, createClouds } from './cloud.js';

startSfx('tv'); loop('island', 1); music('title');
const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const STILL = Q.get('still') === '1', CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIVE = !!window.Peer && !STILL && Q.get('mock') !== '1';   // 진짜 연결
if (LIVE || Q.get('ui') === '0') document.body.classList.add('bare');
const tv = $('tv');
// 브라우저는 화면을 한 번 누르기 전까지 소리를 막음: 그동안만 아래에 한 줄
if (!STILL) onSfx(({ blocked, off }) => { const e = $('snd'); e.classList.toggle('on', blocked || off); if (blocked || off) e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.500l4.500 4v-13l-4.500 4zM16 9.500l5 5m0-5l-5 5"/></svg>${blocked ? '화면을 한 번 누르면 소리가 나요' : `${en('M')}을 누르면 소리가 나요`}`; });
const CAT_FILE = { user: './figure/cat-user.glb', ...CAT_FILES }[CAT_Q] || null;   // ?cat=old = 얼굴·무늬가 있는 예전 인형

// ───────── 로고(케듀체 Line, 속은 B 로 채움) ─────────
{
  const line = (text, size, cx, top, gap, arc, delay) => [...text].map((c, i, a) => {
    const k = size / 100, u = (i / (a.length - 1)) * 2 - 1;
    return { g: GLYPH[c], k, x: cx + u * (90 * k + gap) * (a.length - 1) / 2, y: top + arc * u * u, r: u * arc * 0.16, delay: delay + i * 0.07 }; });
  const A = line('냥봉섬', 236, 450, 16, 12, 16, 0.05), B = line('왕좌쟁탈전', 124, 450, 290, 6, -12, 0.35), INK = '#5a3427';
  const draw = (L, fill) => L.map((q) => `<g transform="translate(${q.x} ${q.y}) rotate(${q.r}) scale(${q.k})"><g class="ch" style="animation-delay:${q.delay}s"><path d="${q.g.b}" fill="${fill}" stroke="${fill}" stroke-width="1.5"/><path d="${q.g.l}" fill="${INK}"/></g></g>`).join('');
  const crown = `<g transform="translate(${A[2].x + 78} ${A[2].y - 2}) rotate(20)"><g class="ch" style="animation-delay:.75s"><path d="M-40 6 L-47 -40 L-22 -21 L0 -53 L22 -21 L47 -40 L40 6 Q0 16 -40 6 Z" fill="#ffd23f" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cy="-11" r="7.5" fill="#e5506f"/></g></g>`;
  $('logo').innerHTML = `<defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="94"><stop offset="0" stop-color="#ffc24a"/><stop offset="1" stop-color="#f47a2c"/></linearGradient></defs>${draw(B, '#fff4da')}${draw(A, 'url(#lg)')}${crown}`;
}
// ───────── QR 카드 ─────────
function drawJoin(code, url) {
  const q = window.qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  $('qr').setAttribute('viewBox', `-2 -2 ${n + 4} ${n + 4}`); $('qr').innerHTML = `<rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" rx="2" fill="#fff"/><path d="${d}" fill="#3d2119" shape-rendering="crispEdges"/>`;
  $('code').innerHTML = en(code);
}
$('scan').innerHTML = en('scan to join');
for (const k of CHOICES) $('len' + k).innerHTML = `<b>${LENGTHS[k][0]}</b><span>${lengthText(k)}</span>`;
if (LIVE) $('join').hidden = true; else drawJoin('7K2M', '냥봉섬 타이틀 초안');   // 방이 열리면 보여 줌

// ───────── 장면 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); thrift(renderer);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
tv.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400), U = makeUniforms();
const setC = (k, h) => U[k].value.set(h);
for (const k in PAL.sky) setC(k, PAL.sky[k]);      // 하늘·바다는 섬 말판과 같은 색(2026-12-24 사용자)
U.uOrtho.value = 0; U.uSunUV.value.set(0.86, 0.86); U.uGlitter.value.set(0.8, 0.12);
const CAM = new THREE.Vector3(0, 1.12, 10.1), LOOK = new THREE.Vector3(0, 0.98, 0);
const sun = new THREE.DirectionalLight('#fff4dc', 2.45); sun.position.set(-7, 8.5, 9.5); sun.target.position.set(0, 0.5, 1); sun.castShadow = true;
sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 3; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6.5, bottom: -5.5, near: 1, far: 30 });
scene.add(sun, sun.target, new THREE.HemisphereLight('#f4f0ff', '#f6cdc6', 1.75), makeSky(U));

const base = './title/', info = await (await fetch(base + 'title-island.json')).json();
const raftInfo = await (await fetch(base + 'raft.json')).json();
const [gltf, raftGltf, shore, rig] = await Promise.all([loadGLB(window.TITLE_GLB || base + 'title-island.glb'), loadGLB(window.TITLE_RAFT || base + 'raft.glb'),
  new THREE.TextureLoader().loadAsync(base + info.shore.file), loadDollRig(undefined, ...(CAT_FILE ? [CAT_FILE, { all: true }] : [null]))]);
U.uShore.value = shore; U.uShoreBox.value.set(...info.shore.box); U.uShoreMax.value = info.shore.max; U.uAoMap.value = shore;
scene.add(makeSea(U, info.sea_z));
// 섬 말판과 같은 색으로 다시 칠함: 모델의 점 색에서는 밝고 어두운 정도만 쓰고 색은 높이마다 아래 표에서(높이 m = 이 장면의 y, 섬의 1m = 0.142)
const PAINT = {
  rock: [[0, '#dcb9bb'], [0.5, '#cdaec4'], [1.4, '#bda0c9'], [2.6, '#b396cc']], grass: [[0.05, '#f9d8ae'], [0.22, '#c3e08a'], [1.3, '#b0dc92'], [2.1, '#b2dba6'], [2.5, '#f6b8ca'], [3.0, '#f8bfcf']],
  cap: [[0, '#fff3f4']], face: [[0, '#e2c4d8']], stone: [[0, '#efdde6']], sand: [[0, '#fbe3c3']], wood: [[0, '#a8705a']],
}; PAINT.grassblade = PAINT.grass;
function repaint(geo, kind, mat) {
  const P = geo.attributes.position, C = geo.attributes.color, S = PAINT[kind]?.map(([h, c]) => [h, new THREE.Color(c)]), out = new Float32Array(P.count * 4), L = new Float32Array(P.count), p = new THREE.Vector3(), c = new THREE.Color(), teal = new THREE.Color('#74cdb4'); let mean = 0;
  for (let i = 0; i < P.count; i++) mean += L[i] = C.getX(i) * 0.3 + C.getY(i) * 0.6 + C.getZ(i) * 0.1; mean /= P.count;
  for (let i = 0; i < P.count; i++) {
    const h = p.fromBufferAttribute(P, i).applyMatrix4(mat).y, k = L[i] / mean;
    if (S) { let j = 0; while (j < S.length - 1 && h > S[j + 1][0]) j++; const a = S[j], b = S[Math.min(j + 1, S.length - 1)], u = b === a ? 0 : Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))); c.copy(a[1]).lerp(b[1], u * u * (3 - 2 * u)).multiplyScalar(Math.min(1.25, 0.35 + 0.65 * k)); }
    else { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); if (c.g > c.r) c.copy(teal).multiplyScalar(Math.min(1.2, 0.5 + 0.5 * L[i] / 0.2)); }      // 나무: 초록은 말판의 청록으로, 노란 나무는 그대로
    out.set([c.r, c.g, c.b, C.itemSize > 3 ? C.getW(i) : 1], i * 4);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 4));
}
gltf.scene.updateMatrixWorld(true);
gltf.scene.traverse((m) => {
  if (!m.isMesh) return;
  const kind = (m.name || m.parent.name).replace(/^K_/, ''); if (PAINT[kind] || kind === 'leaf') repaint(m.geometry, kind, m.matrixWorld);
  m.material = kind === 'water' ? fallMaterial() : kind === 'dark' ? new THREE.MeshBasicMaterial({ color: '#33272a', side: THREE.DoubleSide }) : kind === 'rock' ? rockStrata(clayMaterial(kind, U), 0.142) : clayMaterial(kind, U);
  if (kind === 'grassblade') m.material.side = THREE.DoubleSide;
  m.castShadow = kind !== 'water'; m.receiveShadow = kind !== 'water';
});
scene.add(gltf.scene);
// 뗏목: 고양이·고리·먼지는 모두 뗏목에 태워 함께 출렁임
const deck = new THREE.Group(), tilt = new THREE.Group(); tilt.position.set(raftInfo.pos[0], info.sea_z - raftInfo.water, raftInfo.pos[1]); deck.rotation.y = raftInfo.yaw; tilt.add(deck); scene.add(tilt);
raftGltf.scene.traverse((m) => { if (m.isMesh) { m.material = clayMaterial((m.name || m.parent.name).replace(/^K_/, ''), U); m.castShadow = m.receiveShadow = true; } }); deck.add(raftGltf.scene);
/** 멀리 보이는 폭포: 아래로 흐르는 밝은 줄 */
function fallMaterial() {
  return new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec3 p; uniform float uT; void main(){ float q = p.y - p.z * 0.8; float w = p.x * 40.0; float a = sin(w + sin(q * 3.0) * 0.7) * 0.5 + 0.5; float b = sin(q * 5.0 + uT * 4.2 + sin(w * 1.7) * 1.6) * 0.5 + 0.5;
      gl_FragColor = vec4(mix(vec3(0.33, 0.60, 0.66), vec3(0.93, 0.98, 0.96), smoothstep(0.35, 1.0, a * 0.68 + b * 0.32) * 0.85), 1.0);
      #include <colorspace_fragment>
    }` });
}
// 뭉게구름: 말판과 같은 분홍 구름을 멀리 띄워 아주 천천히 흐르게
const cloudBox = new THREE.Group(); scene.add(cloudBox);
{
  const L = [[-10.5, 4.2, -13, 1.7], [-13.2, 3.5, -14, 1.2], [9.8, 3.4, -15, 1.5], [12.2, 2.8, -15.5, 1.0], [-14, 1.7, -20, 1.6], [15, 6.0, -18, 1.9], [17.4, 5.2, -19, 1.2], [4.8, 1.2, -24, 1.4]].map(([x, y, z, r], i) => ({ kind: i % 4, x, y, z, r })), C = createClouds(await loadClouds(), L, { sun: new THREE.Vector3(-0.3, 0.55, 0.78) });
  L.forEach((q, i) => C.set(i, q.x, q.y, q.z, q.r, i * 1.7, 0.22)); C.flush(); cloudBox.add(C.group);
}

// ───────── 고양이 ─────────
const YAW = +(Q.get('yaw') || 0);
const SPOT = [[-0.72, 0.1], [-0.24, 0.12], [0.24, 0.12], [0.72, 0.1]], FALL = 0.62, DROP = 2.3, H = 0.66;
const fabrics = createFabrics(), clipNames = Object.keys(rig.clips), clip = (n) => (clipNames.includes(n) ? n : 'Idle_Loop');
let S = 0; const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 8, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(0.7, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
scene.updateMatrixWorld(true);
// 고양이 모델은 종류마다 하나(겹쳐 고를 수 없으니 충분함), 자리(cats) 넷이 고른 모델을 태움
const makeDoll = (kind) => {
  const d = makeFeltDoll(fabrics, rig, kind); d.poseMix([['Idle_Loop', 0, 1]]); d.object.updateMatrixWorld(true);
  S ||= H / (d.tall || new THREE.Box3().setFromObject(d.object, true).getSize(new THREE.Vector3()).y); d.object.scale.setScalar(S);
  d.object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return d;
};
const dolls = CATS.map(([kind]) => makeDoll(kind)), pics = [];      // pics = 그림 얼굴 쪽(고르면 그때 만듦)
const cats = SPOT.map(([x, z], i) => {
  const y = raftInfo.deck;   // SPOT 은 화면에서 본 방향 기준이라 뗏목이 돌아간 만큼 되돌려 놓음
  const aa = raftInfo.yaw - raftInfo.face, lx = x * Math.cos(aa) - z * Math.sin(aa), lz = x * Math.sin(aa) + z * Math.cos(aa);
  const root = new THREE.Group(); root.position.set(lx, y, lz); root.rotation.y = YAW - x * 0.2 - raftInfo.yaw; root.visible = false; deck.add(root);
  // 빈자리 표시: 뗏목 위 고리
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.125, 0.165, 40), new THREE.MeshBasicMaterial({ color: '#fff4da', transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(lx, y + 0.012, lz); deck.add(ring);
  const puffs = Array.from({ length: 9 }, (_, k) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#fff0cd', transparent: true, depthWrite: false })); p.visible = false; p.userData.a = k / 9 * 6.283 + 0.3; deck.add(p); return p; });
  const tag = document.createElement('div'); tag.className = 'tag'; $('tags').append(tag);
  return { root, yaw: root.rotation.y, k: -1, pic: false, on: null, swap: -9, dir: 1, ready: false, ring, puffs, tag, x: lx, sx: x, y, z: lz, t0: null, t1: null, hop: -9, i };
});
/** 자리 c 의 고양이를 k 번으로. 바뀌면 한 바퀴 돌며 뿅 */
function setCat(c, k, now = -9, dir = 1) {
  if (c.pic && !pics[k] && rig.half?.hasPic(picOf(CATS[k][0], true))) pics[k] = makeDoll(picOf(CATS[k][0], true));
  const d = (c.pic && pics[k]) || dolls[k];
  if (c.on !== d) { if (c.on) { sfx('swish'); c.root.remove(c.on.object); } c.k = k; c.on = d; c.root.add(d.object); c.poseMix = d.poseMix; c.swap = now; c.dir = dir; }
  c.tag.style.setProperty('--c', CATS[k][2]); c.tag.innerHTML = `${en(`${c.i + 1}P`)} ${CATS[k][1]}`;
}
/** 표정(새 고양이만 있음): 이름, 초 */
const feel = (c, name, sec) => c.on?.feel?.(name, sec);
/** 얼굴 고르기: pic = 그림 얼굴, 아니면 3D 얼굴. 그림 얼굴 파일은 처음 고를 때(보통은 타이틀이 뜬 뒤 미리) 받음 */
async function setPic(c, pic, show = true) {
  c.pic = !!pic; if (!rig.half) return; if (c.pic) await rig.half.getPics().catch(() => {}); if (c.pic !== !!pic || c.k < 0) return;
  const was = c.on; setCat(c, c.k, show ? clock.getElapsedTime() : -9); if (show && c.on !== was) feel(c, 'joy', 1.7);
}
function setReady(c, on, now) { c.ready = on; c.tag.classList.toggle('ready', on); if (on) { c.hop = now; feel(c, 'joy', 2.2); } }
const v = new THREE.Vector3(), gaze = new THREE.Vector3(), cl = (a) => Math.min(1, Math.max(0, a));
const here = () => cats.filter((c) => c.t0 != null && c.t1 == null).length;
function join(now, i = cats.findIndex((c) => c.t0 == null), k = i) { const c = cats[i]; if (!c) return; setCat(c, k); setReady(c, false); Object.assign(c, { t0: now, t1: null, hit: false, hop: -9 }); feel(c, 'wow', now - clock.getElapsedTime() + FALL + 0.35); hud(); }
function leave(now, i) { if (cats[i].t0 != null) cats[i].t1 = now; }   // 하늘로 폴짝 올라가며 사라짐
function hud() { $('add').disabled = here() >= 4; }
function updateCat(c, now) {
  if (c.t1 != null && now - c.t1 > FALL) { c.t0 = c.t1 = null; hud(); }
  const on = c.t0 != null && now >= c.t0, a = now - c.t0; c.root.visible = on; c.tag.classList.toggle('on', on && c.t1 == null && a > FALL + 0.12);
  c.ring.visible = !on || a < FALL; c.ring.scale.setScalar(CALM ? 1 : 1 + 0.06 * Math.sin(now * 2.4 + c.i));
  const b = a - FALL, sw = now - c.swap, pf = sw < 0.55 ? sw : b; c.puffs.forEach((p) => { p.visible = on && pf > 0 && pf < 0.55; if (!p.visible) return; const u = pf / 0.55, r = 0.12 + 0.3 * (1 - (1 - u) ** 3); p.position.set(c.x + Math.cos(p.userData.a) * r, c.y + 0.05 + 0.08 * u, c.z + Math.sin(p.userData.a) * r * 0.6 + 0.05); p.scale.setScalar(0.10 + 0.12 * u); p.material.opacity = 0.9 * (1 - u) ** 1.2; });
  if (!on) return;
  { const o = cats.filter((q) => q.t0 != null && q !== c).sort((p, q) => q.t0 - p.t0)[0]; c.on.look?.(o && now - o.t0 > -0.2 && now - o.t0 < 1.7 && goT == null ? o.root.getWorldPosition(gaze).add(v.set(0, H * 0.7, 0)).clone() : null); }      // 막 내려오는 고양이를 다 같이 쳐다봄
  let h = 0, sy = 1;
  if (a < FALL) { const u = a / FALL; h = DROP * (1 - u * u); sy = 1 + 0.16 * u; c.poseMix([[clip('Jump_Loop'), now % 1, 1]]); }
  else {
    sy = 1 - 0.36 * Math.exp(-b * 7.5) * Math.cos(b * 19);                          // 착지: 납작 → 통통
    const w = cl(1 - (b - 0.25) / 0.35), hop = now - c.hop;
    if (hop >= 0 && hop < 0.42) { h = 0.13 * Math.sin(Math.PI * hop / 0.42); sy *= 1 + 0.06 * Math.sin(Math.PI * hop / 0.42); }
    const cheer = here() === 4 ? cl((now - Math.max(...cats.map((o) => o.t0)) - 1.2) / 0.4) : 0;   // 넷이 다 모이면 신나서 춤
    c.poseMix(w > 0 ? [[clip('Jump_Land'), Math.min(b * 0.9, 0.5), w], ['Idle_Loop', now + c.i * 0.7, 1 - w]] : cheer > 0 ? [['Idle_Loop', now + c.i * 0.7, 1 - cheer], [clip('Dance_Loop'), now + c.i * 0.13, cheer]] : [['Idle_Loop', now + c.i * 0.7, 1]]);
    if (!c.hit && b < 0.3) { c.hit = true; sfx('land'); cats.forEach((o) => { if (o !== c && o.t0 != null && o.hit) o.hop = now + 0.04 + Math.abs(o.sx - c.sx) * 0.05; }); }
  }
  if (c.t1 != null) { const u = (now - c.t1) / FALL; h = DROP * u * u; sy = 1 + 0.16 * u; }
  if (sw < 0.5) { const u = 1 - (1 - sw / 0.5) ** 3; c.root.rotation.y = c.yaw + c.dir * 6.2832 * (u - 1); sy *= 1 - 0.3 * Math.exp(-sw * 8) * Math.cos(sw * 20); } else c.root.rotation.y = c.yaw;
  c.root.position.y = c.y + h; c.root.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  v.set(c.x, c.y + h + H * sy + 0.05 + (c.on.lift?.() || 0), c.z).applyMatrix4(deck.matrixWorld).project(cam); c.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * tv.clientWidth}px, ${(0.5 - v.y * 0.5) * tv.clientHeight}px) translate(-50%, -100%)`;
}
// ───────── 화면 ─────────
let board = null, pace = createPace(() => fit());
function fit() {
  const w = tv.clientWidth, h = tv.clientHeight, pr = board && Q.get('q') ? Math.min(devicePixelRatio || 1, +Q.get('q')) : dots(h) * pace.k; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); U.uRes.value.set(w * pr, h * pr); cam.aspect = w / h; cam.updateProjectionMatrix(); board?.resize(w, h, pr);
}
const clock = { t0: performance.now(), getElapsedTime() { return (performance.now() - this.t0) / 1000; } };
// ───────── 출발 ─────────
const SAIL = 2.6, GO_CAM = new THREE.Vector3(1.0, 2.35, 4.6), GO_LOOK = new THREE.Vector3(1.85, 1.75, -2.9), look = new THREE.Vector3(); let goT = null;
/** 섬으로 다가간 뒤 판 길이 고르기 */
function go(arrive) {
  const now = clock.getElapsedTime(); goT = now; sfx('go'); tv.classList.add('go'); cats.forEach((c, i) => { if (c.t0 != null) { c.hop = now + i * 0.08; feel(c, 'joy', 3); } });
  return setTimeout(arrive, SAIL * 1000);
}
let shown = 0;
function showLen(n, slot) {
  tv.classList.add('len'); if (!shown) setTimeout(() => import('./board-scene.js').then((m) => m.loadTerrain(renderer)).catch(() => {}), 1200);   // 고르는 동안 말판 지형을 미리 불러 둠
  if (shown !== n) { shown = n; $('route').innerHTML = routeSvg(n); }
  for (const k of CHOICES) $('len' + k).classList.toggle('on', k === n);
  const name = cats[slot] && CATS[cats[slot].k][1]; if (name) $('who').innerHTML = `${en(`${slot + 1}P`)} ${name}${(name.charCodeAt(name.length - 1) - 44032) % 28 ? '이' : '가'} 고르는 중`;
}
// ───────── 말판 ─────────
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
/** 고른 길이로 섬 말판을 시작. 끝나면 고양이 고르기로 돌아온다('한 판 더'면 같은 고양이·같은 길이로 새 섬에서 다시) */
let again = false; const TRY = Q.get('try') === '1';
// 하던 판(2026-12-26 사용자: 새로고침하면 처음부터 시작하는 것은 치명적). 이 창에만 적어 두므로 새로고침하면 이어 가고, '처음 화면으로'나 판이 끝나면 지움. 세 번 잇달아 못 살리면 버림
const MATCH = 'catparty-title-match', match = {
  read() { try { return JSON.parse(sessionStorage.getItem(MATCH)); } catch { return null; } },
  write(m) { try { if (m) sessionStorage.setItem(MATCH, JSON.stringify(m)); else sessionStorage.removeItem(MATCH); } catch { /* 못 적으면 이어 하기만 안 됨 */ } },
};
async function start(length, net, back, old = null) {
  tv.classList.add('picked'); if (!again && !old) await nap(900); tv.classList.add('wipe', 'load'); await nap(650);
  const on = cats.map((c, i) => (c.t0 != null && c.t1 == null ? { slot: i, name: CATS[c.k][1], color: CATS[c.k][2], kind: picOf(CATS[c.k][0], c.on !== dolls[c.k]), doll: c.on } : null)).filter(Boolean);
  const { startBoard } = await import('./board-play.js'), seed = Q.get('seed') ? +Q.get('seed') : undefined;
  const B = await startBoard({ renderer, tv, length: length === ONLY ? 20 : length, only: length === ONLY && ONLY, tryAll: TRY, layout: Q.get('lay') ? +Q.get('lay') : undefined, luck: Q.get('luck') || undefined, seed, cats: on, net, clock: () => window.__clock ?? clock.getElapsedTime() * SPEED, bot: net.bot, rig, fabrics, speed: SPEED, saved: old?.board, keep: LIVE ? (board) => match.write(board && { length, cats: on.map((c) => [c.slot, cats[c.slot].k, cats[c.slot].pic]), tries: 0, out: [...menu.out], board }) : null, mini: Q.get('mini') === '0' ? false : Q.get('mini') || true, intro: again ? false : { 0: false, 1: true }[Q.get('intro')] ?? null });
  music('board'); pace = createPace(() => fit()); board = window.__board = B; $('route').innerHTML = ''; tv.classList.add('board'); fit(); B.draw(); await nap(100); tv.classList.remove('wipe', 'load');
  if (old) setTimeout(() => { const m = match.read(); if (m && board === B) match.write({ ...m, tries: 0 }); }, 8000);
  const r = await B.done; if (board !== B) return;      // 그만둔 판이 뒤늦게 끝나도 새로 시작한 판을 건드리지 않게
  if (r?.again) { tv.classList.add('wipe', 'load'); await nap(650); if (board !== B) return; B.close(); board = null; again = true; return start(length, net, back); } again = false; await end(back);
}
/** 휴대폰에서 온 것. 멈춘 동안에는 조이스틱을 놓은 것 같은 '지금 상태'만 받음 */
const hear = (i, m) => { if (!paused() || m.t === 'in' || m.t === 'own' || (m.t === 'hit' && m.hold === false)) board?.act(i, m); };
const SPEED = +(Q.get('speed') || 1);   // 시험용: 말판 시간을 빠르게(window.__clock 에 초를 넣으면 그 시각으로 멈춤: 한 장씩 찍기)
async function end(back) {
  if (!board) return; match.write(null); menu.out.clear(); tv.classList.add('wipe'); await nap(650); board?.close(); board = null; tv.classList.remove('board');
  for (const c of cats) if (c.on) { const o = c.on.object; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(S); c.root.add(o); }
  home(); fit(); back(); music('title'); await nap(100); tv.classList.remove('wipe');
}
function home() { goT = null; shown = 0; $('route').innerHTML = ''; tv.classList.remove('go', 'len', 'picked'); }
function draw(t) {
  U.uT.value = t; const m = CALM || STILL ? 0 : 1;
  // 출발하면 카메라가 고양이들 머리 위를 지나 섬으로 다가감
  const g = goT == null ? 0 : cl((t - goT) / SAIL), e = g * g * (3 - 2 * g);
  cam.position.set(CAM.x + m * 0.12 * Math.sin(t * 0.16), CAM.y + m * 0.02 * Math.sin(t * 0.23), CAM.z).lerp(GO_CAM, e); cam.lookAt(look.copy(LOOK).lerp(GO_LOOK, e)); cam.updateMatrixWorld();
  v.set(0, CAM.y, -390).project(cam); U.uHorizon.value = v.y * 0.5 + 0.5;
  cloudBox.position.x = m * 1.6 * Math.sin(t * 0.025);
  // 출렁임 + 고양이가 내려앉을 때마다 한 번씩 꾹 눌림
  let dip = 0, roll = 0; for (const c of cats) if (c.t0 != null) { const b = t - c.t0 - FALL; if (b > 0) { const k = Math.exp(-b * 2.6) * Math.sin(b * 8); dip += k * 0.05; roll += k * c.sx * 0.045; } }
  tilt.position.y = info.sea_z - raftInfo.water + 0.012 * Math.sin(t * 1.1) - dip; tilt.rotation.set(0.008 * Math.sin(t * 0.95), 0, 0.010 * Math.sin(t * 0.8 + 1) - roll); tilt.updateMatrixWorld();
  cats.forEach((c) => updateCat(c, t)); renderer.render(scene, cam);
}
hud(); fit(); addEventListener('resize', () => { fit(); if (STILL) draw(T0); });
const T0 = +(Q.get('t') || 0), N = +(Q.get('n') || 0);
for (let i = 0; i < N; i++) join(STILL ? 0 : 0.2 + i * 0.3);
$('add').onclick = () => join(clock.getElapsedTime());
$('reset').onclick = () => { cats.forEach((c) => { c.t0 = c.t1 = null; c.hit = false; c.hop = -9; }); hud(); };
$('loading').remove();
let sailing = 0; const mock = { pads: {}, back: null };
const menu = window.__menu = createTvMenu({ tv, room: LIVE ? () => window.__room : null, waits: () => !!board && !board.over && !tv.classList.contains('wipe'), kept: () => { const m = match.read(); if (m) match.write({ ...m, out: [...menu.out] }); }, playing: () => !!board, skip: () => board?.skip, joinCard: () => $('qr').outerHTML.replace('id="qr"', '') + $('code').innerHTML, send: (m) => { window.__room?.menu(m); for (const p of Object.values(mock.pads)) p.s.menu(m); }, quit: () => end(() => (window.__room ? window.__room.back() : mock.back?.())) });
const old = LIVE ? match.read() : null, go2 = !!old && old.tries < 3; if (old) match.write(go2 ? { ...old, tries: old.tries + 1 } : null); if (go2) { $('bload').textContent = '하던 판을 이어서 여는 중'; tv.classList.add('picked', 'wipe', 'load'); }
const net = { linked: (i) => window.__room.linked(i), out: (i) => menu.out.has(i), send: (i, v) => window.__room.view(i, v), sync: (i, d) => window.__room.sync(i, d) }, goBack = () => window.__room.back();
if (LIVE) window.__room = openTitleRoom({
  room: (code) => { drawJoin(code, new URL(`${window.JOIN_PAGE || 'join.html'}?room=${code}${passQuery()}`, location.href).href); $('spare').hidden = !BACKUP; $('join').hidden = false; },
  join: (i, k, pic) => { cats[i].tag.classList.remove('off'); cats[i].pic = false; join(clock.getElapsedTime(), i, k); setPic(cats[i], pic, false); },
  face: (i, pic) => setPic(cats[i], pic),
  cat: (i, k, d) => setCat(cats[i], k, clock.getElapsedTime(), d),
  ready: (i, on, pressed) => { setReady(cats[i], on, clock.getElapsedTime()); if (pressed) readySfx(on ? window.__room.seats.filter((s) => s?.ready).length : 0); },
  go: () => { sailing = go(() => window.__room.arrive()); },
  len: (n) => showLen(n, window.__room.boss),
  start: (n) => start(n, net, goBack),
  act: hear, menu: (i, m) => menu.act(i, m),
  empty: () => { menu.hide(); clearTimeout(sailing); home(); setTimeout(() => window.__room.back(), 0); },
  link: (i, on) => { if (on) menu.out.delete(i); cats[i].tag.classList.toggle('off', !on); if (shown) showLen(shown, window.__room.boss); },   // 끊기면 이름표가 흐려짐
  leave: (i) => leave(clock.getElapsedTime(), i),
}, { min: TRY || Q.get('solo') === '1' ? 1 : 2, only: TRY && ONLY, playing: go2 });
if (go2) (async () => {
  for (const [i, k, pic] of old.cats) { join(clock.getElapsedTime(), i, k); await setPic(cats[i], pic, false); if (old.out?.includes(i) && !net.linked(i)) menu.out.add(i); }
  await start(old.length, net, goBack, old);
})().catch((e) => { console.error('하던 판을 못 살림', e); match.write(null); location.reload(); });
 if (rig.half && !STILL) setTimeout(() => rig.half.getPics().catch(() => {}), 1500);      // 그림 얼굴은 화면이 뜬 뒤에 미리 받아 둠
 window.__title = { draw, setPic, pics, cam, scene, sun, U, cats, dolls, join, setCat, setReady, go, showLen, start, end, CAM, LOOK };
if (Q.get('fps')) {      // 속도 확인용(?fps=1): 1초에 몇 장 그리는지, 한 장에 물리 계산이 몇 ms 인지
  const e = document.createElement('div'); e.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:99;background:#000a;color:#fff;font:700 18px/1.3 sans-serif;padding:6px 10px;border-radius:8px'; document.body.append(e);
  let n = 0, t0 = performance.now(), m0 = 0; const f = () => { n++; const t = performance.now(); if (t - t0 > 1000) { const st = rig.half?.stat, ms = st ? (st.ms + st.face - m0) / n : 0; if (st) m0 = st.ms + st.face; e.textContent = `초당 ${Math.round(n * 1000 / (t - t0))}장${st ? ` · 고양이 계산 ${ms.toFixed(1)}ms` : ''}`; window.__fps = e.textContent; n = 0; t0 = t; } requestAnimationFrame(f); }; f();
}
if (STILL) { draw(T0); window.__ready = true; } else renderer.setAnimationLoop(() => { if (!$('mini').firstChild) pace.tick(performance.now()); if (board) board.draw(); else draw(clock.getElapsedTime()); window.__ready = true; });
// 말판과 미니게임 코드를 미리 다 받아 둠: 켜 둔 동안 새 판이 올라가면 옛 파일이 사라져 못 불러옴(2026-12-25 실제로 겪음)
if (!STILL) setTimeout(async () => { await import('./board-play.js').catch(() => {}); const m = await import('./board-mini.js').catch(() => null); for (const x of m?.GAMES || []) await x.run().catch(() => {}); }, 2500);
// 연결 없이 말판만 해 보기: ?mock=1&n=4&board=1(휴대폰 화면이 TV 아래에 나옴, &bots=1 이면 저절로 진행, &lay=0~5 배치, &luck=L|R 운과 안전 길 쪽, &speed= 빠르기, &mini=0 미니게임 대신 제비뽑기, &mini=potato|raft 그 게임만, &intro=0 연습 안 물음 · 1 바로 연습)
if (!LIVE && Q.get('board')) {
  const pads = mock.pads, bots = Q.get('bots') === '1'; mock.back = () => location.reload(); $('test').remove(); $('note').remove();
  setTimeout(() => start(CHOICES.includes(+Q.get('len')) ? +Q.get('len') : 20, { linked: () => true, bot: () => bots, sync: (i, d) => pads[i]?.s.sync(d), send: (i, v) => { if (bots) return; if (!pads[i]) { const e = document.createElement('div'); $('pads').append(e); pads[i] = { e, s: createPadScreen(e, (m) => (m.t === 'menu' ? menu.act(i, m) : hear(i, m))) }; } pads[i].e.style.order = v.opts || v.shake || v.step || v.jump || v.guide ? 0 : 1; pads[i].s.show(v); } }, () => location.reload()), 1500);
}
