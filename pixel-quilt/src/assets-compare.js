// 에셋 팩 비교 (2026-12-02): 팩마다 바위·나무 몇 개를 말판과 같은 빛, 같은 픽셀 스프라이트 방식으로 나란히 그린다.
// 모델은 tools/assets/convert_compare.py가 만든 public/compare/<팩>.glb (크기를 맞춰 둠).
// 한 렌더러로 줄마다 따로 그린 뒤, 그 그림을 줄마다 있는 작은 캔버스에 옮겨 붙인다.
import * as THREE from 'three';
import { createSpriteLook } from './sprite-look.js';
import { loadGLB } from './load-glb.js';
import { buildStone } from './rock-board.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 팩 정보: 이름, 라이선스, 한 줄 평
const LIC = { cc0: '자유 사용 (CC0 등)', nored: '게임엔 OK · 원본 재배포 불가', unknown: '라이선스 확인 필요', ours: '우리 코드' };
const PACKS = {
  ours: { name: '지금 말판의 칸 돌 (코드)', lic: 'ours' },
  quaternius: { name: 'Quaternius 자연 팩', lic: 'cc0' },
  kaykit_forest: { name: 'KayKit 숲 팩', lic: 'cc0' },
  kaykit_hex: { name: 'KayKit 육각 마을 팩', lic: 'cc0' },
  devilswork: { name: "Devil's Work 숲 팩", lic: 'cc0' },
  pond: { name: 'AssetQuest 연못 키트', lic: 'cc0' },
  modular_terrain: { name: '모듈 지형 모음', lic: 'unknown' },
  stylized: { name: 'Stylized Nature (BloxBits 무료판)', lic: 'nored' },
  brokenvector: { name: 'Broken Vector 바위', lic: 'nored' },
  polydesert: { name: 'Poly Desert (Runemark)', lic: 'nored' },
  rocks_zip: { name: 'Rocks (벽·기둥 조각 포함)', lic: 'unknown' },
  lowpoly_stones: { name: 'Low Poly Stones (TridentGame)', lic: 'unknown' },
  lowpoly_grey: { name: 'Low Poly Stones → 우리 산 색으로', lic: 'unknown' },
  stylized_free_rocks: { name: 'Stylized Free Rocks (JustCreate3D)', lic: 'nored' },
  craftpix_winter: { name: 'Craftpix 겨울 산 (먼 산용)', lic: 'nored' },
};
// 한 줄 평 (2026-12-02, 이 화면을 보고 쓴 것)
const NOTES = {
  'ours.rock': '비교 기준. 위가 평평해서 고양이가 서기 좋고, 높이에 따라 이끼 → 화강암 → 눈으로 색이 바뀐다.',
  'quaternius.rock': '이끼 바위·눈 바위가 짝으로 있어서 산 높이에 따라 바꿔 놓기 쉽다. 면이 커서 지도 크기에서도 또렷하다.',
  'kaykit_forest.rock': '회색 한 가지 색의 매끈한 덩어리. 이끼·눈이 없어 직접 칠해야 한다. 네모난 바위는 칸 돌로 쓸 만하다.',
  'kaykit_hex.rock': '납작하게 층진 바위로 위가 평평해서 칸 돌 모양에 가깝다. 원래는 육각 타일 위 작은 장식용.',
  'pond.rock': '둥근 조약돌, 이끼 낀 판도 있다. 산기슭이나 쉼터 바위 옆 장식으로 좋지만 절벽 느낌은 약하다.',
  'modular_terrain.rock': '밝은 베이지에 면이 아주 적다. 우리 산 색과 조금 다르다. 라이선스 확인 전엔 보류.',
  'stylized.rock': '갈색·남색 둥근 바위. 우리 산 색과 안 맞는다. 게임엔 써도 되지만 원본 재배포 불가.',
  'brokenvector.rock': '층이 진 재밌는 모양, 색판(회색·모래·초록·주황)을 바꿀 수 있다. 원본 재배포 불가라 가공해서 써야 한다.',
  'polydesert.rock': '주황 사막 바위. 냥봉산 분위기와 안 맞는다.',
  'rocks_zip.rock': '울퉁불퉁한 결이 있는 회색 바위, 벽·기둥 조각까지 있다. 진짜 암벽 느낌이 가장 강하다. 라이선스 확인 필요.',
  'lowpoly_stones.rock': '갈색 둥근 돌, 면마다 손으로 그린 테두리 무늬. 예쁘지만 갈색이라 우리 산 색과 다르고, 삼각형이 많은 편이다. 라이선스 확인 필요.',
  'stylized_free_rocks.rock': '각지고 납작한 회색 바위에 금과 얼룩이 그려져 있다. 윗면이 평평한 편이라 칸 돌·절벽 조각으로 쓰기 좋고 아주 가볍다. 단, "컴파일된 게임"에만 쓰라는 조건이 있어 웹 게임은 제작자 확인이 필요.',
  'lowpoly_grey.rock': '같은 돌을 밝기만 남기고 말판 바위 색(회색 화강암)으로 다시 칠한 것. 손으로 그린 면 테두리는 그대로 남는다.',
  'craftpix_winter.rock': '먼 산 배경용 눈 봉우리. 꼭대기 분위기와 잘 맞는다. 게임엔 써도 되지만 원본 재배포 불가.',
  'quaternius.tree': '소나무와 눈 소나무가 짝으로 있다. 층층이 진 잎이 픽셀에서도 잘 보인다. 우리 산에 가장 잘 맞는다.',
  'kaykit_forest.tree': '굵은 줄기와 둥근 연두 잎, 아주 만화 같고 귀엽다. 산보다는 마을·미니게임에 어울린다.',
  'kaykit_hex.tree': '작은 원뿔 소나무, 여러 그루 묶음도 있다. 지도 크기에서 숲 덩어리로 쓰기 좋다.',
  'devilswork.tree': '초록·노랑 단풍·눈 덮인 나무까지 색이 다양하다. 모양이 제각각이라 섞어 쓰면 산만할 수 있다.',
  'modular_terrain.tree': '단순한 원뿔 소나무, 면이 아주 적다. 지도용으로 좋지만 라이선스 확인 필요.',
  'stylized.tree': '잎을 그림 카드로 만든 방식이라 픽셀로 그리면 지글거린다. 우리 그리는 방식과 안 맞는다. 원본 재배포 불가.',
};
const ROCK_ROWS = ['ours', 'quaternius', 'kaykit_forest', 'kaykit_hex', 'pond', 'modular_terrain', 'stylized', 'brokenvector', 'polydesert', 'rocks_zip', 'lowpoly_stones', 'lowpoly_grey', 'stylized_free_rocks', 'craftpix_winter'];
const TREE_ROWS = ['quaternius', 'kaykit_forest', 'kaykit_hex', 'devilswork', 'modular_terrain', 'stylized'];
const URL_OF = (k) => window.COMPARE_URLS?.[k] || `./compare/${k}.glb`;

// ---------- 렌더러와 장면 (말판과 같은 빛) ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bcd3e0');
const key = new THREE.DirectionalLight('#fff1de', 2.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight('#c9c2ff', '#8f8a70', 1.25);
scene.add(key, key.target, hemi);
const sprite = createSpriteLook(renderer, scene, { orthoHeight: 2 });

// 바닥 (말판 아래쪽 이끼 바위 색)
const ground = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 2.4), new THREE.MeshStandardMaterial({ color: '#6f776c', roughness: 1, flatShading: true }));
ground.receiveShadow = true;
scene.add(ground);

// ---------- 모델 불러오기 ----------
const models = {};   // 팩 → { rock: [Object3D], tree: [...] }
async function loadPack(k) {
  const out = { rock: [], tree: [] };
  if (k === 'ours') {
    // 말판 아래(이끼), 가운데(화강암), 위(눈)의 칸 돌 + 쉼터 바위
    [[2, 'step'], [12, 'step'], [26, 'step'], [9, 'rest']].forEach(([y, type], i) => {
      const m = buildStone({ id: i + 3, x: 0, y, type });
      m.position.set(0, 0, 0);   // 색은 원래 높이(y) 기준으로 이미 칠해짐
      const g = new THREE.Group(); g.add(m);
      // 크기 맞추기: 가장 긴 변 1.3
      const b = new THREE.Box3().setFromObject(g), s = b.getSize(V(0, 0, 0));
      g.scale.setScalar(1.3 / Math.max(s.x, s.y, s.z));
      out.rock.push(g);
    });
    return out;
  }
  // 미리보기(artifact)에는 다시 나눠 줘도 되는 팩만 들어 있다. 목록에 없는 팩은 건너뜀
  if (window.COMPARE_URLS && !window.COMPARE_URLS[k]) return out;
  if (k === 'lowpoly_grey') {   // 갈색 돌을 우리 산 색으로: 밝기만 남기고 회색 화강암 색표로 다시 칠함
    const got = await loadPack('lowpoly_stones');
    const done = new Set();
    for (const g of got.rock) g.traverse((c) => { for (const m of c.isMesh ? [c.material].flat() : []) if (m.map && !done.has(m.map)) { done.add(m.map); m.map = recolor(m.map); } });
    return got;
  }
  const gltf = await loadGLB(URL_OF(k));
  const found = [];
  gltf.scene.traverse((o) => { const m = /^(rock|tree)_(\d+)$/.exec(o.name); if (m) found.push([+m[2], m[1], o]); });
  found.sort((a, b) => a[0] - b[0]);
  for (const [, kind, o] of found) {
    o.removeFromParent();
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
    o.traverse((c) => {
      if (!c.isMesh) return;
      c.castShadow = c.receiveShadow = true;
      // 잎 카드(투명 그림) 처리: 양면 + 잘라내기
      for (const m of [c.material].flat()) if (m.map && (m.transparent || m.alphaTest)) { m.side = THREE.DoubleSide; m.alphaTest = m.alphaTest || 0.5; m.transparent = false; }
    });
    const g = new THREE.Group(); g.add(o);
    // 손그림 채색은 단색 팩에만 (그림으로 이미 칠해진 Low Poly Stones·Stylized Free Rocks 등은 제외)
    if (['quaternius', 'kaykit_forest', 'kaykit_hex', 'pond', 'modular_terrain', 'devilswork'].includes(k)) g.userData.paint = kind === 'rock' ? 'rock' : 'plain';
    out[kind].push(g);
  }
  return out;
}

/** 그림을 밝기만 남기고 어두운 회색 → 밝은 회색으로 다시 칠한다 (말판 바위 색: 그늘 #4a4d52 ~ 밝은 #b9bbb4) */
function recolor(tex) {
  const img = tex.image, w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  const A = [0x4a, 0x4d, 0x52], B = [0xb9, 0xbb, 0xb4];
  for (let i = 0; i < p.length; i += 4) {
    const l = Math.min(1, (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 200);   // 원래 그림이 어두워서 조금 밝게
    for (let c = 0; c < 3; c++) p[i + c] = A[c] + (B[c] - A[c]) * l;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.flipY = tex.flipY; t.colorSpace = tex.colorSpace; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
  return t;
}

// ---------- 한 줄 그리기 ----------
const state = { look: 'pixel', zoom: 'close', view: 'front', inner: 'dark', paint: 'off' };
const INNER = { off: 0, dark: 1, light: 2 };
// 1 월드 단위가 저해상도 그림에서 몇 픽셀인지: 칸 확대(말판 클로즈업 h 4.6 / 360줄) ≈ 78, 지도(h 약 35) ≈ 10
const DENSITY = { close: 78, map: 10 };
const DIR = { front: V(0, -0.12, -1).normalize(), side: V(-0.55, -0.35, -1).normalize() };

function drawRow(list, canvas) {
  const holder = new THREE.Group();
  const gap = 0.35;
  let cx = 0, top = 0;
  for (const g of list) {   // 왼쪽부터 차례로, 각자 가운데를 맞춰 놓기
    g.position.set(0, 0, 0);
    const b = new THREE.Box3().setFromObject(g), s = b.getSize(V(0, 0, 0));
    g.position.x = cx + s.x / 2 - (b.min.x + b.max.x) / 2;
    g.position.y = -b.min.y;   // 바닥에 닿게
    cx += s.x + gap; top = Math.max(top, s.y);
    holder.add(g);
  }
  const width = cx - gap;
  holder.position.x = -width / 2;
  scene.add(holder);
  ground.scale.set(width + 1.2, 1, 1); ground.position.set(0, -0.1, 0);

  const side = state.view === 'side';   // 비스듬히 보면 바닥 띠가 위로 보여서 여유를 더 둠
  const hUnits = top * (side ? 1.15 : 1) + (side ? 1.4 : 0.7), wUnits = width + 1.0;
  const dens = DENSITY[state.zoom];
  const lowH = Math.max(16, Math.round(hUnits * dens)), lowW = Math.max(16, Math.round(wUnits * dens));
  const up = state.look === 'smooth' ? 3 : 1;
  renderer.setSize(lowW * up, lowH * up, false);
  sprite.setOrthoHeight(hUnits);
  sprite.resize();
  const tgt = V(0, top / 2 + (side ? -0.2 : 0.05), 0);
  const dir = DIR[state.view];
  sprite.placeCamera(tgt, dir);
  key.position.copy(tgt).add(V(6, 9, 9)); key.target.position.copy(tgt);
  const sc = key.shadow.camera, hh = Math.max(hUnits, wUnits) * 0.7;
  Object.assign(sc, { left: -hh, right: hh, top: hh, bottom: -hh, near: 0.5, far: 40 }); sc.updateProjectionMatrix();

  sprite.prepare(holder);
  sprite.setInner({ mode: INNER[state.inner], angle: 25 });
  sprite.setPaint({ on: state.paint === 'on', gain: +(new URLSearchParams(location.search).get('gain') || 1.3), lit: +(new URLSearchParams(location.search).get('lit') || 0.55) });
  if (state.look === 'pixel') { sprite.useToon(true); sprite.render(); }
  else { sprite.useToon(false); renderer.setRenderTarget(null); renderer.render(scene, sprite.camera); }

  canvas.width = renderer.domElement.width; canvas.height = renderer.domElement.height;
  canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
  canvas.style.imageRendering = state.look === 'pixel' ? 'pixelated' : 'auto';
  holder.removeFromParent();
  for (const g of list) holder.remove(g);
}

// ---------- 화면 만들기 ----------
const rows = [];
function makeRow(sec, k, kind) {
  const p = PACKS[k], list = models[k][kind];
  if (!list.length) return;
  const tris = window.COMPARE_INFO?.[k]?.filter((i) => i.name.startsWith(kind)).map((i) => i.tris) || [];
  const el = document.createElement('div');
  el.className = 'row';
  el.innerHTML = `<div class="head"><span class="name">${p.name}</span><span class="badge ${p.lic}">${LIC[p.lic]}</span>` +
    (tris.length ? `<span class="tris">삼각형 ${Math.min(...tris).toLocaleString()}~${Math.max(...tris).toLocaleString()}개</span>` : '') +
    (NOTES[`${k}.${kind}`] ? `<span class="note">${NOTES[`${k}.${kind}`]}</span>` : '') + `</div><canvas></canvas>`;
  sec.appendChild(el);
  rows.push({ list, canvas: el.querySelector('canvas') });
}
function redraw() { for (const r of rows) drawRow(r.list, r.canvas); }

document.querySelectorAll('.bar button').forEach((b) => b.addEventListener('click', () => {
  const [prop] = Object.keys(b.dataset);
  state[prop] = b.dataset[prop];
  b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  redraw();
}));

// 팩 정보(삼각형 수)
if (!window.COMPARE_INFO) { try { window.COMPARE_INFO = await (await fetch('./compare/info.json')).json(); } catch { window.COMPARE_INFO = {}; } }
const all = [...new Set([...ROCK_ROWS, ...TREE_ROWS])];
const got = await Promise.all(all.map((k) => loadPack(k).catch((e) => { console.warn(k, e); return { rock: [], tree: [] }; })));
all.forEach((k, i) => { models[k] = got[i]; });
document.getElementById('loading').remove();
if (window.COMPARE_NOTE_TOP) document.querySelector('header').insertAdjacentHTML('beforeend', `<p class="lead" style="margin:8px 0 0">${window.COMPARE_NOTE_TOP}</p>`);
for (const k of ROCK_ROWS) makeRow(document.getElementById('rocks'), k, 'rock');
for (const k of TREE_ROWS) makeRow(document.getElementById('trees'), k, 'tree');
redraw();
window.__ready = true;
