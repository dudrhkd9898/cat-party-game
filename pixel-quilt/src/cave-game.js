// 첫 미니게임 "동굴 물웅덩이" 화면 (2026-12-06 첫 판)
// 규칙은 game/cave-rules.js. 여기서는 그리기 + 조작(화면 조이스틱·점프·냥! / 키보드) + 컴퓨터 고양이.
// runCaveGame()은 말판(board-game.js)에서도 불러 씀: 끝나면 등수(1등부터 고양이 이름)를 돌려줌.
// 그림은 첫 판: Blender 초안 배경(public/cave/cave-scene.glb) + 사용자가 그린 연잎 윗면 + 발광 맵, 낮은 해상도로 픽셀 느낌.
import * as THREE from 'three';
import { createMotion } from './game/motion.js';
import { loadGLB } from './load-glb.js';
import { makeFeltDoll } from './felt-doll.js';
import { createCave, botInput, CAVE } from './game/cave-rules.js';
import { createBloom, BLOOM_MODES, BLOOM_K } from './pixel-bloom.js';
import { createSpriteLook } from './sprite-look.js';
import { createPooler, POOL } from './pool-light.js';
import { buildArt, artTools, ART_CSS, SLOTS } from './cave-art.js';
import { loadTune, tunePanel, TUNE_DEFAULT, TUNE_CSS } from './cave-tune.js';

const BLOOM_KEY = 'catparty-cave-bloom';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const NAMES = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' };
const COLOR = { cheese: '#E39446', mack: '#7f90ad', berry: '#E58FA8', tux: '#3a3942' };
const PITCH = THREE.MathUtils.degToRad(40);
const BASE = () => window.CAVE_BASE || './cave/';
const EXT = () => window.CAVE_GLB_EXT || '.glb';
/** 연잎 좌표(x 오른쪽, y 뒤쪽) → 화면 3D 좌표(x 오른쪽, y 위, z 카메라 쪽) */
const W = (x, y, h = 0) => V(x, h, -y);

let assetsP = null;
function loadAssets() {
  assetsP ??= (async () => {
    const tl = new THREE.TextureLoader();
    const tex = (n) => new Promise((res) => tl.load(BASE() + n, (t) => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; res(t); }));
    const [scene, shape, top, glow] = await Promise.all([
      loadGLB(BASE() + 'cave-scene' + EXT()),
      fetch(BASE() + 'leaf_shape.json').then((r) => r.json()),
      tex('cave_leaf_top.png'), tex('cave_leaf_top_glow.png'),
    ]);
    top.colorSpace = THREE.SRGBColorSpace;
    return { scene, shape, top, glow };
  })();
  return assetsP;
}

/** 큰 연잎: 윤곽 그대로 두께 5cm, 윗면에 사용자 그림 */
function makeLeaf(A) {
  const sh = new THREE.Shape(A.shape.outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 1 });
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3.2 + 0.5, pos.getY(i) / 2.4 + 0.5);
  const top = new THREE.MeshStandardMaterial({ map: A.top, roughness: 0.9, alphaTest: 0.5, transparent: false });   // 2026-12-07: 잎맥은 스스로 빛나지 않음(빛은 주변에서)
  const side = new THREE.MeshStandardMaterial({ color: '#163a35', roughness: 1 });
  const m = new THREE.Mesh(g, [top, side]);
  m.rotation.x = -Math.PI / 2; m.position.y = -0.05;
  return m;
}

/**
 * 미니게임 한 판.
 * @param {object} o host(그림 넣을 칸), pad(조작 칸), kinds(고양이들), human(내가 조작할 고양이, null이면 관전), rig·fabrics(고양이 모델), seed,
 *   tools(true면 오른쪽 위에 빛 번짐 고르기·멈춤·내 그림 넣기)
 * @returns {Promise<string[]>} 등수(1등부터)
 */
export async function runCaveGame({ host, pad, kinds, human = null, rig, fabrics, seed = Date.now() & 0xffffff, quick = false, tools = false }) {
  const A = await loadAssets();
  const C = createCave(A.shape.outline, kinds, { seed, dur: quick ? 25 : CAVE.DUR });
  // ---------- 그림 준비 ----------
  const wrap = document.createElement('div');
  wrap.className = 'cave-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#0d0c14;z-index:5';
  host.appendChild(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const LOWH = 360;   // 화면 높이 픽셀 수(픽셀 느낌, 기획서 640×360)
  let look = null;
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setPixelRatio(Math.min(1, LOWH / Math.max(1, h))); renderer.setSize(w, h); look?.resize(); };
  fit();
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  wrap.appendChild(renderer.domElement);
  const hud = document.createElement('div'); hud.className = 'cave-hud'; wrap.appendChild(hud);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0c14');
  const bg = A.scene.scene.clone(true);
  bg.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    if (o.material.map) o.material.map.magFilter = THREE.NearestFilter;
    if (o.material.emissive) { o.material.emissive.set(0, 0, 0); o.material.emissiveMap = null; }   // 작은 연잎 잎맥도 스스로 안 빛남
    if (o.material.name === 'Cave_LeafTop' && A.top) {   // 작은 연잎도 큰 연잎과 같은 사용자 그림(glb는 그림을 뒤집지 않으므로 flipY 끔)
      const t = A.top.clone(); t.flipY = false; t.needsUpdate = true; o.material.map = t;
    }
    if (/Cave_(Ceiling|Wall|Water)/.test(o.name)) o.userData.noLine = true;   // 먼 벽·천장·물은 외곽선 없음
  });
  scene.add(bg);
  const leaf = makeLeaf(A); scene.add(leaf);
  // ---------- 빛 (2026-12-07): 광원은 물 아래·천장 발광 이끼·반딧불이·버섯·꽃봉오리. 빛 받은 면을 2단계 색 면으로(pool-light.js) ----------
  const lights = { fly: [], under: null, mush: [], bud: [], amb: new THREE.AmbientLight('#4a4486', 2.2) };   // amb: 빛이 안 닿는 곳 = 짙은 남보라 한 면
  scene.add(lights.amb);
  // 물 아래: 연잎 가장자리·옆면·고양이 아랫면을 청록으로
  lights.under = new THREE.PointLight('#5ff0d6', 1, 2.6, 1); lights.under.position.copy(W(0, 0, -0.35)); scene.add(lights.under);
  // 천장 발광 이끼·반딧불이 무리: 연잎 위에 넓은 청록 빛 면, 천천히 떠다님
  const FLY = [[-0.85, 0.3, 1.5, '#7ff0d8'], [0.85, 0.05, 1.45, '#7ff0d8'], [0.0, -0.6, 1.5, '#7ff0d8']];   // 반딧불이 = 청록
  const flyMat = new THREE.MeshBasicMaterial({ color: '#7ff0d8' });
  for (const [x, y, h, col] of FLY) {
    const L = new THREE.PointLight(col, 1, 2.15, 1); scene.add(L);
    const dots = [];
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), flyMat); d.userData.glass = true; d.userData.glowMat = flyMat; scene.add(d); dots.push(d); }
    lights.fly.push({ L, dots, x, y, h, ph: Math.random() * 6.28 });
  }
  // 버섯(청록)·꽃봉오리(보라) 자리에 작은 빛
  for (const s of SLOTS) {
    if (s.id !== 'mushroom' && s.id !== 'bud') continue;
    for (const [x, y, h] of s.at) {
      const L = s.id === 'mushroom' ? new THREE.PointLight('#7ff0d8', 1, 0.8, 1) : new THREE.PointLight('#c79bff', 1, 0.45, 1);
      L.position.copy(W(x, y, h + 0.35)); scene.add(L); (s.id === 'mushroom' ? lights.mush : lights.bud).push(L);
    }
  }
  const pooler = createPooler();
  // 빛 조절 값(cave-tune.js): 단독 시험 화면에서만 저장된 값을 쓰고, 말판에서 부를 때는 기본값
  const T = tools ? loadTune() : { ...TUNE_DEFAULT };
  function applyTune() {
    lights.amb.color.set(T.ambCol); lights.amb.intensity = T.amb;
    lights.under.color.set(T.underCol); lights.under.distance = T.underSize;
    for (const f of lights.fly) { f.L.color.set(T.flyCol); f.L.distance = T.flySize; }
    flyMat.color.set(T.flyCol);
    for (const L of lights.mush) { L.color.set(T.mushCol); L.distance = T.mushSize; }
    for (const L of lights.bud) { L.color.set(T.budCol); L.distance = T.budSize; }
    POOL.uPoolSteps.value = T.steps; POOL.uPoolCore.value = T.core; POOL.uPoolRing.value = T.ring; POOL.uPoolGain.value = T.gain; POOL.uPoolWob.value = T.wob;
    BLOOM_K.pixel = T.bloomPixel; BLOOM_K.soft = T.bloomSoft;
  }
  applyTune();
  // 번짐용 광원 그림: 빛나는 생물·반딧불이만 그대로, 나머지는 검정(앞에 있으면 가림)
  const blackOf = new Map(), saved = [];
  const black = (m) => { let b = blackOf.get(m); if (!b) { b = new THREE.MeshBasicMaterial({ color: 0, map: m.alphaTest ? m.map : null, alphaMap: m.alphaMap || null, alphaTest: m.alphaTest || 0, side: m.side }); blackOf.set(m, b); } return b; };
  function drawGlow(target) {
    scene.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      saved.push([o, o.material]);
      if (o.userData.glowMat) o.material = o.userData.glowMat;
      else if (o.material?.transparent && o.material.isMeshBasicMaterial) o.visible = false;   // 그림자 원·물결 고리 등은 빼기
      else o.material = Array.isArray(o.material) ? o.material.map(black) : black(o.material);
    });
    const bgc = scene.background; scene.background = null;
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, look.camera);
    renderer.setClearColor(cc, ca); scene.background = bgc;
    for (const [o, m] of saved) { if (o.material === m) o.visible = true; o.material = m; }
    saved.length = 0;
  }
  // 빛 번짐 + 사용자 그림
  const bloom = createBloom(renderer);
  let bloomMode = localStorage.getItem(BLOOM_KEY) || 'pixel';
  let art = null, paused = false;
  const artRoot = new THREE.Group(); scene.add(artRoot);
  async function rebuildArt() {
    const old = art; art = await buildArt(W, PITCH);
    artRoot.clear(); artRoot.add(art.group); old?.dispose();
    for (const g of holeVis) scene.remove(g); holeVis.length = 0;   // 구멍도 새 그림으로 다시
  }
  const ui = tools ? artTools(wrap, {
    modes: BLOOM_MODES, getMode: () => bloomMode,
    onBloom: (m) => { bloomMode = m; try { localStorage.setItem(BLOOM_KEY, m); } catch { /* 저장 안 돼도 이번엔 적용 */ } },
    onPause: (p) => { paused = p; }, onArt: () => rebuildArt(), onTune: () => tuneUi.toggle(), canvas: renderer.domElement,
  }) : null;
  const tuneUi = tools ? tunePanel(wrap, T, applyTune) : null;
  // 픽셀 스프라이트 그리기(Never's End 방식): 360픽셀 직교 카메라, 1px 외곽선(선 색 = 그 자리 색을 진하게), 카메라·고양이 픽셀 맞춤
  look = createSpriteLook(renderer, scene, { orthoHeight: 2.45, lowH: LOWH });
  look.setPaint({ on: false }); look.setInner({ mode: 0 }); look.setDepthLine(0.085);   // 가파른 종유석에 바둑판 선이 덜 생기게
  const dir = V(0, -Math.sin(PITCH), -Math.cos(PITCH));
  const camUp = V(0, Math.cos(PITCH), -Math.sin(PITCH));
  function placeCam(shake = 0) {
    const w = wrap.clientWidth, h = Math.max(1, wrap.clientHeight), asp = w / h;
    look.setOrthoHeight(Math.max(2.45, 3.5 / asp));   // 연잎 가로가 다 들어오게
    const tgt = V(0, 0, 0).addScaledVector(camUp, 0.2).add(V(Math.sin(performance.now() / 23) * shake * 0.03, Math.sin(performance.now() / 17) * shake * 0.03, 0));
    look.camera.up.copy(camUp); look.placeCamera(tgt, dir);
  }
  // ---------- 고양이 ----------
  const cats = {};
  for (const k of kinds) {
    const c = makeFeltDoll(fabrics, rig, k);
    scene.add(c.object);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    cats[k] = { ...c, shadow };
  }
  let S = 1;
  { const c = cats[kinds[0]]; c.object.position.set(0, 0, 0); c.poseMix([['Idle_Loop', 0, 1]]); c.object.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(c.object).getSize(V(0, 0, 0)).y; S = 0.4 / h; }
  // ---------- 위험물 그림 ----------
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.5, depthWrite: false });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#4a4258', roughness: 1, flatShading: true });
  const dropMat = new THREE.MeshStandardMaterial({ color: '#bfeeff', emissive: '#3a8a9a', roughness: 0.2 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#1b3a48', roughness: 0.3 });
  const rimMat = new THREE.MeshBasicMaterial({ color: '#9ff7e0' });
  const foamMat = new THREE.MeshBasicMaterial({ color: '#d6fbff', transparent: true, opacity: 0.75, depthWrite: false });
  const vis = new Map();   // 위험물 → 그림
  const fx = [];           // 잠깐 보이는 효과 {mesh, t0, dur, update}
  const disc = (r, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat); m.rotation.x = -Math.PI / 2; return m; };
  function burst(x, y, h, color, n = 8, size = 0.03, spread = 0.35) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), mat); scene.add(m);
      const a = (i / n) * Math.PI * 2 + Math.random(), v = spread * (0.6 + Math.random() * 0.6), vy = 0.8 + Math.random() * 0.8;
      fx.push({ mesh: m, t0: C.S.t, dur: 0.7, update: (q, tt) => { m.position.copy(W(x + Math.cos(a) * v * tt, y + Math.sin(a) * v * tt, h + vy * tt - 2.4 * tt * tt)); m.scale.setScalar(1 - q); } });
    }
  }
  function ring(x, y, r0, r1, color, dur = 0.6) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(W(x, y, 0.01)); scene.add(m);
    fx.push({ mesh: m, t0: C.S.t, dur, update: (q) => { m.scale.setScalar(r0 + (r1 - r0) * q); m.material.opacity = 1 - q; } });
  }
  /** 사용자 효과 그림(여러 장면) 재생. 그림이 없으면 false */
  function flip(id, x, y, h = 0, dur = 0.45) {
    const f = art?.fx[id]?.(x, y, h); if (!f) return false;
    scene.add(f.mesh); fx.push({ mesh: f.mesh, t0: C.S.t, dur, update: (q) => f.set(q) });
    return true;
  }
  let shakeT = -9, lastFt = 0;
  function syncHazards() {
    const t = C.S.t;
    for (const s of C.S.stal) {
      let v = vis.get(s);
      if (!v && !s.done) { v = { sh: disc(CAVE.ST_R, shadowMat.clone()), rock: new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 6), rockMat) }; v.rock.rotation.x = Math.PI; scene.add(v.sh, v.rock); vis.set(s, v); }
      if (!v) continue;
      if (s.done) { scene.remove(v.sh, v.rock); vis.delete(s); continue; }
      const q = clamp01((t - s.t0) / CAVE.ST_WARN);
      v.sh.position.copy(W(s.x, s.y, 0.006)); v.sh.scale.setScalar(0.4 + 0.6 * q); v.sh.material.opacity = 0.2 + 0.45 * q;
      const fallQ = clamp01((t - (s.hit - 0.35)) / 0.35);
      v.rock.position.copy(W(s.x, s.y, 2.2 - 2.05 * fallQ * fallQ)); v.rock.visible = fallQ > 0;
    }
    for (const s of C.S.drops) {
      let v = vis.get(s);
      if (!v && !s.done) {
        const spr = art?.drop?.();
        v = { sh: disc(CAVE.DR_R, shadowMat.clone()), d: spr ? spr.mesh : new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), dropMat), spr };
        scene.add(v.sh, v.d); vis.set(s, v);
      }
      if (!v) continue;
      if (s.done) { scene.remove(v.sh, v.d); vis.delete(s); continue; }
      const q = clamp01((t - s.t0) / CAVE.DR_WARN);
      v.sh.position.copy(W(s.x, s.y, 0.005)); v.sh.material.opacity = 0.15 + 0.3 * q;
      const fq = clamp01((t - (s.hit - 0.25)) / 0.25);
      v.d.position.copy(W(s.x, s.y, 1.8 - 1.75 * fq * fq)); v.d.visible = fq > 0;
      v.spr?.set(t);
    }
    for (const w of C.S.waves) {
      let v = vis.get(w);
      if (!v && !w.done) {
        const len = w.dx ? (C.S.maxy - C.S.miny + 1.2) : (C.S.maxx - C.S.minx + 1.2);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w.dx ? CAVE.WAVE_BAND : len, 0.07, w.dx ? len : CAVE.WAVE_BAND), foamMat);
        scene.add(m); v = { m }; vis.set(w, v);
      }
      if (!v) continue;
      if (w.done) { scene.remove(v.m); vis.delete(w); continue; }
      const s = w.s ?? w.s0;
      const c = s - CAVE.WAVE_BAND / 2;
      v.m.position.copy(w.dx ? W(c * w.dx, 0, 0.03) : W(0, c * w.dy, 0.03));
      v.m.visible = t >= w.go;
      v.m.scale.y = 1 + 0.4 * Math.sin(t * 12);
    }
  }
  const holeVis = [];
  // 구멍(2026-12-08): 연잎을 진짜로 뚫음. 덧칠한 물이 아니라 아래의 진짜 물이 보인다.
  //  · 뚫는 모양 = 구멍 그림에서 가장 많이 쓴 색(물로 칠한 곳). 그 칸은 연잎(윗면·옆면·외곽선 번호)을 안 그림(keepCv)
  //  · 구멍 그림의 나머지(테두리 장식)만 연잎 위에 얹음(holeCv): 연잎 윤곽 안에서만, 다른 구멍이 뚫린 곳은 지움
  //  · 두 그림은 같은 칸(1m = 147칸)이라 테두리와 뚫린 가장자리가 한 칸도 어긋나지 않음
  const HPX = 147, OW = Math.round(3.2 * HPX), OH = Math.round(2.4 * HPX);
  const mkCv = () => { const c = document.createElement('canvas'); c.width = OW; c.height = OH; return c; };
  const mkTex = (c) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const holeCv = mkCv(), hctx = holeCv.getContext('2d');
  const keepCv = mkCv(), kctx = keepCv.getContext('2d'); kctx.fillStyle = '#fff'; kctx.fillRect(0, 0, OW, OH);
  const holeTex = mkTex(holeCv); holeTex.colorSpace = THREE.SRGBColorSpace;
  const keepTex = mkTex(keepCv);   // 흰 곳 = 연잎 남김, 지운 곳 = 뚫림
  for (const m of leaf.material) { m.alphaMap = keepTex; m.alphaTest = 0.5; }
  leaf.userData.cutMap = keepTex;
  const holePlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshStandardMaterial({ map: holeTex, alphaTest: 0.5, roughness: 1 }));
  holePlane.rotation.x = -Math.PI / 2; holePlane.position.copy(W(0, 0, 0.007)); holePlane.visible = false;
  holePlane.userData.noLine = true; holePlane.userData.cutMap = holeTex;   // 테두리 선은 사용자가 직접 그림
  scene.add(holePlane);
  const cpx = (x, y) => [(x / 3.2 + 0.5) * OW, (0.5 - y / 2.4) * OH];
  let cutOf = null, cutSrc = null;
  function cutShape(img) {   // 구멍 그림에서 뚫리는 곳(가장 많이 쓴 색)만 남긴 그림
    if (cutSrc === img) return cutOf;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, n = new Map();
    const key = (i) => (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 127) n.set(key(i), (n.get(key(i)) || 0) + 1);
    let top = -1, best = 0; for (const [k, v] of n) if (v > best) { best = v; top = k; }
    for (let i = 0; i < p.length; i += 4) p[i + 3] = (p[i + 3] > 127 && key(i) === top) ? 255 : 0;
    g.putImageData(d, 0, 0); cutSrc = img; cutOf = c; return c;
  }
  function drawHoles() {
    const img = art?.holeImg;
    holePlane.visible = !!img && C.S.holes.length > 0;
    kctx.globalCompositeOperation = 'source-over'; kctx.fillRect(0, 0, OW, OH);
    hctx.clearRect(0, 0, OW, OH);
    if (holePlane.visible) {
      hctx.imageSmoothingEnabled = kctx.imageSmoothingEnabled = false;
      const put = (ctx, h, src) => { const s = h.r / 0.17, w = src.width * s, ht = src.height * s, [u, v] = cpx(h.x, h.y); ctx.drawImage(src, Math.round(u - w / 2), Math.round(v - ht / 2), Math.round(w), Math.round(ht)); };
      hctx.save();
      hctx.beginPath(); A.shape.outline.forEach(([x, y], i) => { const [u, v] = cpx(x, y); i ? hctx.lineTo(u, v) : hctx.moveTo(u, v); }); hctx.closePath(); hctx.clip();
      for (const h of C.S.holes) put(hctx, h, img);      // 구멍 그림, 연잎 안에서만
      hctx.restore();
      const cut = cutShape(img);
      hctx.globalCompositeOperation = kctx.globalCompositeOperation = 'destination-out';
      for (const h of C.S.holes) { put(hctx, h, cut); put(kctx, h, cut); }   // 뚫리는 곳: 테두리 그림에서도, 연잎에서도 지움
      hctx.globalCompositeOperation = 'source-over';
    }
    holeTex.needsUpdate = keepTex.needsUpdate = true;
  }
  function syncHoles() {
    let changed = false;
    while (holeVis.length < C.S.holes.length) {
      const h = C.S.holes[holeVis.length];
      const g = new THREE.Group(); changed = true;
      if (art?.holeImg) { scene.add(g); holeVis.push(g); continue; }   // 그림이 있으면 그림 한 장으로
      const d = disc(h.r, waterMat); d.position.y = 0.004; g.add(d);
      const r = new THREE.Mesh(new THREE.RingGeometry(h.r, h.r + 0.02, 24), rimMat); r.rotation.x = -Math.PI / 2; r.position.y = 0.005; r.userData.glass = true; g.add(r);
      g.position.copy(W(h.x, h.y, 0));
      scene.add(g); holeVis.push(g);
    }
    if (changed) drawHoles();
  }
  await rebuildArt();
  // ---------- 조작 ----------
  const input = { x: 0, y: 0, jump: false, push: false };
  const keys = new Set();
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (down) { if (k === ' ') input.jump = true; if (k === 'k' || k === 'j' || k === 'enter') input.push = true; }
    if (down) keys.add(k); else keys.delete(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const padOld = pad.innerHTML;
  if (human) {
    pad.innerHTML = `<div class="cave-pad"><div class="stick"><div class="knob"></div></div>
      <div class="cbtns"><button class="cjump">점프</button><button class="cpush" style="background:${COLOR[human]}">냥!</button></div>
      <p class="chint"><i class="dot" style="background:${COLOR[human]}"></i>${NAMES[human]} 조작 · 키보드: 방향키, 스페이스 점프, K 냥!</p></div>`;
  } else pad.innerHTML = `<h3>관전 중</h3><p>컴퓨터 고양이들이 겨뤄요</p>`;
  const stick = pad.querySelector('.stick'), knob = pad.querySelector('.knob');
  let stickId = null, sx = 0, sy = 0;
  const stickMove = (e) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    sx = dx; sy = -dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  if (stick) {
    stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
    const end = (e) => { if (e.pointerId === stickId) { stickId = null; sx = sy = 0; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    pad.querySelector('.cjump').addEventListener('pointerdown', (e) => { input.jump = true; e.preventDefault(); });
    pad.querySelector('.cpush').addEventListener('pointerdown', (e) => { input.push = true; e.preventDefault(); });
  }
  // 휴대폰을 위로 휘두르면 점프 (센서가 되는 기기에서만)
  const mo = createMotion({ onJump: () => { input.jump = true; } });   // 위로 휘두르기 = 점프(예전 컨트롤러와 같은 감도)
  const onMotion = (ev) => { mo.read(ev); };
  addEventListener('devicemotion', onMotion);
  // ---------- 진행 ----------
  const mem = Object.fromEntries(kinds.map((k) => [k, {}]));
  let phase = 'count', t0 = performance.now(), last = performance.now(), acc = 0, endAt = 0;
  const hudHTML = () => {
    const t = C.S.t, left = Math.max(0, C.S.dur - t);
    const big = phase === 'count' ? `<div class="cbig">${Math.max(1, 3 - Math.floor((performance.now() - t0) / 800))}</div>`
      : phase === 'go' && t < 0.8 ? `<div class="cbig">시작!</div>` : '';
    const waveWarn = C.S.waves.find((w) => C.S.t >= w.t0 && C.S.t < w.go);
    const arrow = waveWarn ? `<div class="cwarn">물결이 와요! ${waveWarn.dx > 0 ? '→' : waveWarn.dx < 0 ? '←' : waveWarn.dy > 0 ? '↑' : '↓'} 점프!</div>` : '';
    const list = kinds.map((k) => { const p = C.S.players.find((q) => q.kind === k); return `<span class="${p.out || p.sinkT >= 0 ? 'out' : ''}"><i style="background:${COLOR[k]}"></i>${NAMES[k]}${k === human ? '(나)' : ''}</span>`; }).join('');
    return `<div class="ctop"><b>동굴 물웅덩이</b><span class="ctime">${left.toFixed(0)}초</span></div><div class="ccats">${list}</div>${big}${arrow}${phase === 'end' ? `<div class="cend">${C.ranking().map((k, i) => `<div>${i + 1}등 <i style="background:${COLOR[k]}"></i>${NAMES[k]}</div>`).join('')}</div>` : ''}`;
  };
  return new Promise((resolve) => {
    function frame() {
      const nowMs = performance.now(); let dt = Math.min(0.1, (nowMs - last) / 1000);
      if (paused) { t0 += nowMs - last; endAt += nowMs - last; }   // 멈춘 동안은 카운트다운·끝 화면 시간도 멈춤
      last = nowMs;
      if (phase === 'count' && nowMs - t0 > 2400) phase = 'go';
      if (phase === 'go' && !paused) {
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
            } else inputs[k] = botInput(C, k, mem[k]);
          }
          C.step(1 / 60, inputs);
          for (const e of C.S.events) {
            if (e.type === 'stal') {
              const a = flip('rocks', e.x, e.y, 0.02), b = e.hole && flip('bits', e.x, e.y, 0.01);
              if (!a && !b) burst(e.x, e.y, 0.05, '#6a6080', 10, 0.035);
              ring(e.x, e.y, 0.1, 0.45, e.hole ? '#9ff7e0' : '#bfeeff'); shakeT = C.S.t;
            }
            if (e.type === 'drop') { if (!flip('splash', e.x, e.y, 0, 0.35)) ring(e.x, e.y, 0.03, 0.18, '#bfeeff', 0.4); }
            if (e.type === 'splash') { if (!flip('splash', e.x, e.y, 0, 0.6)) burst(e.x, e.y, 0, '#bfeeff', 12, 0.025, 0.5); ring(e.x, e.y, 0.1, 0.5, '#d6fbff', 0.8); }
            if (e.type === 'pushHit') { const p = C.S.players.find((q) => q.kind === e.target); burst(p.x, p.y, 0.25, '#ffffff', 6, 0.02, 0.25); }
            if (e.type === 'stalHit' || e.type === 'dropHit') { const p = C.S.players.find((q) => q.kind === e.who); burst(p.x, p.y, 0.3, '#ffe27a', 5, 0.02, 0.2); }
          }
          C.S.events.length = 0;
          if (C.S.over) { phase = 'end'; endAt = nowMs; break; }
        }
      }
      // 고양이 그리기
      for (const p of C.S.players) {
        const c = cats[p.kind], o = c.object;
        o.visible = !p.out;
        c.shadow.visible = !p.out && p.sinkT < 0;
        if (p.out) continue;
        const sink = p.sinkT >= 0 ? clamp01(p.sinkT / CAVE.SINK_T) : 0;
        o.position.copy(W(p.x, p.y, p.z - sink * 0.45));
        const yaw = Math.atan2(Math.cos(p.face), -Math.sin(p.face));
        o.rotation.set(0, yaw, 0);
        o.scale.setScalar(S);
        const sp = Math.hypot(p.vx, p.vy), tt = C.S.t + kinds.indexOf(p.kind) * 0.3;
        let mix;
        if (sink > 0) mix = [['Swim_Idle_Loop', tt, 1]];
        else if (p.stun > 0.2) mix = [['Hit_Knockback', 0.15 + (1 - p.stun) * 0.3, 1]];
        else if (C.S.t - (p.pushT ?? -9) < 0.35) mix = [['Punch_Jab', (C.S.t - p.pushT) * 1.6, 1]];
        else if (p.z > 0.01) mix = [['Jump_Loop', tt * 0.8, 1]];
        else if (sp > 0.6) mix = [['Jog_Fwd_Loop', tt * 1.2, 1]];
        else if (sp > 0.08) mix = [['Walk_Loop', tt * 1.3, 1]];
        else mix = [['Idle_Loop', tt, 1]];
        c.poseMix(mix.map(([n, t, w]) => [n, Math.floor(t * 12) / 12, w]));
        c.swish?.(C.S.t, 1);
        c.shadow.position.copy(W(p.x, p.y, 0.008)); c.shadow.scale.setScalar(1 - Math.min(0.5, p.z * 2));
        look.snap(o);   // 같은 자세면 항상 같은 모양(픽셀 맞춤)
      }
      syncHazards(); syncHoles();
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], q = (C.S.t - f.t0) / f.dur; if (paused) { f.update(Math.min(0.999, Math.max(0, q)), C.S.t - f.t0); continue; } if (q >= 1) { scene.remove(f.mesh); fx.splice(i, 1); } else f.update(q, C.S.t - f.t0); }
      // 반딧불이 무리가 천천히 떠다님(빛 면도 같이 미끄러짐)
      const ft = paused ? lastFt : nowMs / 1000; lastFt = ft;
      POOL.uPoolT.value = ft;
      for (const f of lights.fly) {
        const fx0 = f.x + 0.18 * Math.sin(ft * 0.23 + f.ph), fy0 = f.y + 0.14 * Math.cos(ft * 0.19 + f.ph * 1.3);
        f.L.position.copy(W(fx0, fy0, f.h));
        f.dots.forEach((d, i) => { const a = ft * (0.6 + i * 0.13) + i * 1.7 + f.ph; d.position.copy(W(fx0 + 0.16 * Math.cos(a), fy0 + 0.12 * Math.sin(a * 1.3), f.h - 0.55 + 0.08 * Math.sin(a * 0.7))); });
      }
      placeCam(Math.max(0, 1 - (C.S.t - shakeT) / 0.4));
      // 투명한 보조 그림(그림자 원·물결 고리·물거품)은 선·번호 그리기에서 뺌
      scene.traverse((o) => { if (o.isMesh && !o.userData.spriteReady && o.material?.isMeshBasicMaterial && o.material.transparent) o.userData.glass = true; });
      pooler.apply(scene); look.prepare(scene);
      bloom.renderWith((t) => look.render(t), bloomMode, drawGlow);
      hud.innerHTML = hudHTML();
      if (phase === 'end' && nowMs - endAt > 2600) {
        cleanup();
        resolve(C.ranking());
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
      bloom.dispose(); art?.dispose(); ui?.remove(); tuneUi?.remove(); pooler.dispose(); for (const b of blackOf.values()) b.dispose();
      renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove();
      pad.innerHTML = padOld;
    }
    window.__cave = { C, cats, input, setBloom: (m) => { bloomMode = m; }, rebuildArt, holeCv, keepCv };
  });
}

/** 미니게임 화면 칸 모양 (말판·단독 페이지 공통) */
export const CAVE_CSS = ART_CSS + TUNE_CSS + `
.cave-hud{position:absolute;inset:0;pointer-events:none;font-family:'Galmuri11',system-ui,sans-serif;color:#fff}
.cave-hud i{display:inline-block;width:10px;height:10px;border:2px solid #fff;margin-right:3px;vertical-align:middle}
.cave-hud .ctop{position:absolute;left:8px;top:8px;right:8px;display:flex;justify-content:space-between;align-items:center;text-shadow:2px 0 #000,-2px 0 #000,0 2px #000,0 -2px #000}
.cave-hud .ctime{font-size:22px;font-weight:700;color:#9ff7e0}
.cave-hud .ccats{position:absolute;left:8px;top:36px;display:flex;flex-wrap:wrap;gap:6px;font-size:12px}
.cave-hud .ccats span{background:rgba(0,0,0,.55);padding:2px 6px}
.cave-hud .ccats span.out{opacity:.35;text-decoration:line-through}
.cave-hud .cbig{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-size:48px;font-weight:700;color:#ffe27a;text-shadow:3px 0 #2b2a33,-3px 0 #2b2a33,0 3px #2b2a33,0 -3px #2b2a33}
.cave-hud .cwarn{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:#2b2a33;border:3px solid #9ff7e0;padding:4px 12px;font-size:16px;white-space:nowrap}
.cave-hud .cend{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#2b2a33;border:3px solid #fff;padding:10px 18px;font-size:17px;display:grid;gap:4px}
.cave-pad{display:grid;grid-template-columns:1fr auto;grid-template-rows:1fr auto;gap:8px;height:100%;min-height:200px}
.cave-pad .stick{position:relative;border-radius:50%;background:#1d1c24;border:3px solid #11131a;aspect-ratio:1;max-height:200px;align-self:center;justify-self:center;width:min(100%,200px);touch-action:none}
.cave-pad .knob{position:absolute;left:50%;top:50%;width:40%;height:40%;margin:-20% 0 0 -20%;border-radius:50%;background:#fffdf6;border:3px solid #11131a}
.cave-pad .cbtns{display:grid;gap:10px;align-content:center}
#pad .cave-pad .cbtns button{font:inherit;font-size:20px;font-weight:700;width:96px;height:72px;border:3px solid #11131a;box-shadow:0 3px 0 #11131a;background:#fffdf6;color:#2b2a33;touch-action:none}
#pad .cave-pad .cbtns .cpush{color:#fff;text-shadow:2px 0 #2b2a33,-2px 0 #2b2a33,0 2px #2b2a33,0 -2px #2b2a33}
.cave-pad .chint{grid-column:1/3;margin:0;font-size:11px;color:#8f8a9c}
`;
