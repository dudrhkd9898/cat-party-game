// TV 섬 말판 장면 (2026-12-22): 지금 섬 지형(island-slice-orig) + 캣워커 발판(island-catwalk) + 고양이 + 카메라.
// 규칙·진행은 board-play.js. 여기는 보이는 것만: 칸 자리 stand(id), 카메라 frame()/overview(), 고양이 동작 hop/fall/…, 칸 숫자 표. 발판·밧줄·접이식 다리·이정표·구름은 board-set.js.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { createIslandLook, splitTerrain } from './island-look.js';
import { grassMask } from './island-turf.js';
import { buildTufts } from './island-tufts.js';
import { buildBoard } from './island-catwalk.js';
import { makeUniforms } from './camp-scene.js';
import { makeSky } from './clay-look.js';
import { en } from './en-glyph.js';
import { loadFootholds } from './foothold.js';
import { loadSign } from './sign-post.js';
import { loadClouds } from './cloud.js';
import { createSet, HEAR, DROP_T, UNFOLD_T } from './board-set.js';

const B = (x, y, z) => new THREE.Vector3(x, z, -y), V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a)), smooth = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const CAT_H = 0.55;
const VIEW_DIR = B(0, Math.sin(Math.PI / 3), -Math.cos(Math.PI / 3)).normalize();   // 경계선을 다듬을 때 쓴 보는 방향(시험 화면과 같게)

let terrainOnce = null;
/** 지형·바다·풀은 한 번만 만들어 두고 판마다 다시 씀 */
export const loadTerrain = (renderer) => (terrainOnce ||= makeTerrain(renderer).catch((e) => { terrainOnce = null; throw e; }));
async function makeTerrain(renderer) {
  const dir = './island/', meta = await (await fetch(dir + 'island-slice.json')).json(), look = createIslandLook(meta, { smooth: true }), U = look.uniforms;
  const tl = new THREE.TextureLoader(), names = ['rock', 'grass', 'dirt', 'sand'];
  const ld = async (f) => { const t = await tl.loadAsync(dir + 'tex/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const [c, n, glb, shore] = await Promise.all([Promise.all(names.map((k) => ld(k + '_c.jpg'))), Promise.all(names.map((k) => ld(k + '_n.jpg'))), loadGLB(window.ISLAND_GLB_ORIG || dir + 'island-slice-orig.glb'), tl.loadAsync(dir + meta.shore.file)]);
  look.setTerrainTex({ c, n }, [2, 2, 2, 2]);
  U.uIslMode.value = 0; U.uIslCrev.value.x = 1; U.uIslStoneCrev.value = 0.5; U.uRimOn.value = 0; U.uRimDetail.value = 0; U.uTxMix.value = 1; U.uTxLine.value = 1; U.uTxPaint.value = 1; U.uTxStrataOn.value = 1;
  look.setRockTone('video'); look.setGrassTone('video');
  const group = new THREE.Group(), src = glb.scene.getObjectByName('Island');
  const p = splitTerrain(src.geometry, meta.P.STEEP, [0, 80], { edge: true, reliefR: 0.9, reliefSmooth: 10, lines: { view: VIEW_DIR.toArray() } }), mat = look.texMaterial();
  const terrain = new THREE.Group(); for (const g of [p.rock, p.ground]) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; terrain.add(m); }
  look.setLineTex(p.linePack); group.add(terrain);
  for (const [name, color] of [['Waterfall', null], ['FaceHoles', '#3A2C3C'], ['Stone', '#A8949C']]) {
    const o = glb.scene.getObjectByName(name); if (!o) continue;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; g.computeVertexNormals();
    const m = new THREE.Mesh(g, color ? look.plainMaterial(color) : look.fallMaterial()); o.updateWorldMatrix(true, false); m.applyMatrix4(o.matrixWorld); m.castShadow = m.receiveShadow = !!color; group.add(m);
  }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), look.seaMaterial('#8FD1E6', shore, meta.shore)); sea.position.y = meta.shore.seaZ; sea.receiveShadow = true; group.add(sea);
  group.updateMatrixWorld(true);
  const tufts = buildTufts(look, grassMask(renderer, look, terrain), terrain.children[1]); if (tufts) group.add(tufts);
  return { look, meta, group, terrain, high: heightGrid(terrain) };
}
/** 위에서 본 높이 지도(0.25m 칸): 카메라와 칸 사이를 땅이 가리는지 빠르게 봄 */
function heightGrid(terrain) {
  const ST = 0.25, X0 = -41, Z0 = -27, W = 332, D = 224, H = new Float32Array(W * D).fill(-3), a = V(), b = V(), c = V();
  for (const m of terrain.children) {
    const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count;
    for (let t = 0; t < n; t += 3) {
      const at = (v, k) => v.fromBufferAttribute(P, I ? I.getX(t + k) : t + k); at(a, 0); at(b, 1); at(c, 2);
      const den = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(den) < 1e-10) continue;
      for (let j = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - Z0) / ST)); j <= Math.min(D - 1, (Math.max(a.z, b.z, c.z) - Z0) / ST); j++) for (let i = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - X0) / ST)); i <= Math.min(W - 1, (Math.max(a.x, b.x, c.x) - X0) / ST); i++) {
        const x = X0 + i * ST, z = Z0 + j * ST, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / den, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / den;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) { const y = u * a.y + v * b.y + (1 - u - v) * c.y; if (y > H[j * W + i]) H[j * W + i] = y; }
      }
    }
  }
  return (x, z) => { const i = Math.round((x - X0) / ST), j = Math.round((z - Z0) / ST); return i < 0 || j < 0 || i >= W || j >= D ? -3 : H[j * W + i]; };
}

const SHIFT = 0.075, ROOM = 0.74;   // 왼쪽 점수 카드만큼 장면 가운데를 오른쪽으로 옮기고, 그 안에 들어오게 맞춤
const CROWN = (() => { const s = new THREE.Shape(); s.moveTo(-40, -6); for (const [x, y] of [[-47, 40], [-22, 21], [0, 53], [22, 21], [47, 40], [40, -6]]) s.lineTo(x, y); s.quadraticCurveTo(0, -16, -40, -6); return s; })();
const crownGeo = new THREE.ExtrudeGeometry(CROWN, { depth: 16, bevelEnabled: true, bevelSize: 4, bevelThickness: 4, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -8).scale(0.0036, 0.0036, 0.0036);

/** 판 하나의 장면. route = makeIslandRoute(…), cats = [{doll, slot, color}] */
export async function buildScene(renderer, tv, route, cats, clock) {
  const [T, geo, signGeo, cloudGeo] = await Promise.all([loadTerrain(renderer), loadFootholds(), loadSign('./sign/sign-low.glb'), loadClouds()]), { look, meta } = T, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 600);
  const sky = makeUniforms(); for (const [k, h] of [['uSkyTL', '#b4d8ea'], ['uSkyTR', '#c3dfec'], ['uSkyHL', '#f3efe0'], ['uSkyHR', '#fbf0dc'], ['uSunGlow', '#1c160c']]) sky[k].value.set(h);
  sky.uOrtho.value = 0; sky.uHorizon.value = 0.5;
  const toSun = B(...meta.toSun).normalize(), sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(navigator.maxTouchPoints > 0 ? 2048 : 4096); sun.shadow.radius = 2.5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target, makeSky(sky), T.group, new THREE.HemisphereLight('#ffffff', '#e9cfa0', 2.2));   // 둘레 빛은 고양이에게만 듣는다(지형·발판 재질은 제 계산을 씀)
  const data = await (await fetch(`./board/board-${route.length}-${route.layout}-${route.luck}.json`)).json();
  const set = createSet({ scene, look, terrain: [T.terrain], high: T.high, geo, signGeo, cloudGeo, pal: new URLSearchParams(location.search).get('cloud') || 'pink', data, route });
  const board = buildBoard(look.plainMaterial('#ffffff', { vertexColors: true }), [T.terrain], data, { step: set.step, shelf: set.shelf }); scene.add(board);
  const stands = Object.assign(set.stands, board.userData.stands), N = route.nodes;
  for (const b of data.bridges) { const [p, q] = b.ins.map((i) => stands[i]); stands[b.node] = p.clone().add(q).multiplyScalar(0.5).add(V(0, -0.07 * p.distanceTo(q) - 0.02, 0)); }
  const stand = (id) => stands[id].clone();

  set.dots(); set.plant(board.userData.spots);
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf33', emissive: '#8a5200', emissiveIntensity: 0.5, roughness: 0.45 });      // 어질어질 별

  // 돌·털뭉치 (임시 모양: 비주얼 단계에서 바꿈)
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24), lam('#8d8378')); stone.castShadow = true; stone.visible = false; scene.add(stone);
  const yarn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), lam('#d9534f')); yarn.visible = false; scene.add(yarn);

  // ───────── 움직임 시계: 시간이 흐르며 fn(0→1) ─────────
  const jobs = new Set(); let t = clock();
  const run = (d, fn) => new Promise((ok) => jobs.add({ t0: t, d, fn, ok })), wait = (d) => run(d, () => {});

  // ───────── 고양이 ─────────
  const S0 = (() => { const o = cats[0].doll.object; cats[0].doll.poseMix([['Idle_Loop', 0, 1]]); o.position.set(0, 0, 0); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); return CAT_H / new THREE.Box3().setFromObject(o, true).getSize(V()).y; })();
  const puffGeo = new THREE.SphereGeometry(1, 10, 8), puffMat = new THREE.MeshLambertMaterial({ color: '#fff3dc', emissive: '#b9a68a', emissiveIntensity: 0.4 });
  const C = cats.map(({ doll, slot, color }, i) => {
    const pin = document.createElement('div'); pin.className = 'bpin'; pin.style.background = color; pin.innerHTML = en(`${slot + 1}P`); tv.querySelector('#bpins').append(pin);
    const root = new THREE.Group(); root.add(doll.object); doll.object.position.set(0, 0, 0); doll.object.rotation.set(0, 0, 0); doll.object.scale.setScalar(1); scene.add(root);
    return { i, slot, doll, root, pin, pos: V(), node: null, yaw: 0, tilt: 0, q: 0, qT: -9, amp: 0, mix: null, arms: 0, dizzy: 0, foot: null };
  });
  /** 고양이가 밟고 있는 발판(없으면 null). 발판이 눌리면 고양이도 같이 내려감 */
  const stepOn = (c, id) => { if (c.foot === id) return; if (c.foot != null) set.load(c.foot, false); c.foot = id != null && set.F[id] ? id : null; if (c.foot != null) set.load(c.foot, true); };
  /** 한 칸에 여럿이면 옆으로 나눠 섬 */
  const spot = (c, id) => { const same = C.filter((o) => o === c || o.node === id), k = same.indexOf(c), w = { shelf: 0.3, start: 0.42, front: 0.42, top: 0 }[N[id].kind] ?? 0.24; return stand(id).add(V((k - (same.length - 1) / 2) * w, 0, 0)); };
  const settle = () => { for (const c of C) if (c.node != null && !c.busy) { const p = spot(c, c.node); if (p.distanceTo(c.pos) > 0.01) { const a = c.pos.clone(); run(0.25, (u) => { if (!c.busy) c.pos.lerpVectors(a, p, smooth(u)); }); } } };
  const place = (i, id) => { const c = C[i]; c.node = id; stepOn(c, id); C.forEach((o) => { if (o.node === id) o.pos.copy(spot(o, id)); }); };
  function puff(p, n = 7, r = 0.34) { for (let k = 0; k < n; k++) { const m = new THREE.Mesh(puffGeo, puffMat), a = k / n * 6.283; scene.add(m); run(0.45, (u) => { const s = 1 - (1 - u) ** 3; m.position.set(p.x + Math.cos(a) * r * s, p.y + 0.05 + 0.1 * u, p.z + Math.sin(a) * r * 0.7 * s + 0.04); m.scale.setScalar(0.075 * (1 - u) + 0.001); }).then(() => scene.remove(m)); } }
  const land = (c, amp = 0.32) => { c.qT = t; c.amp = amp; };
  /** 다음 칸으로. how = 'trap'(낮은데 비쌈: 발판이 들어가거나 솟아 매달려 오름) · 'gift'(높거나 먼데 쌈: 밧줄·접이식 다리) */
  async function hop(i, id, { high = 0.35, how = null } = {}) {
    if (how === 'trap' && set.F[id]) return climb(i, id);
    if (how === 'gift' && set.F[id]) { const G = set.gift(id, C[i].node); if (G) return G.type === 'rope' ? ropeUp(i, id, G) : walk(i, id, G); }
    const c = C[i], a = c.pos.clone(); c.busy = true; c.node = id; const b = spot(c, id); await leap(c, a, b, high); await arrive(c, id);
  }
  async function crouch(c, turn = 0) { await run(0.13, (u) => { c.q = 0.28 * u; c.mix = [['Jump_Start', 0.3 + u * 0.2, u], ['Idle_Loop', t, 1 - u]]; c.yaw = turn * u; }); stepOn(c, null); }
  async function leap(c, a, b, high, { arms = 0.7, fast = 1, up = false } = {}) {
    const dy = b.y - a.y, d = a.distanceTo(b), top = Math.max(a.y, b.y) + high, ua = Math.sqrt(top - a.y), dn = Math.sqrt(top - b.y), k = ua / (ua + dn), turn = cl((b.x - a.x) * 1.2, -0.9, 0.9);
    await crouch(c, turn);
    await run((0.34 + 0.11 * d + Math.max(0, dy) * 0.05) * fast, (u) => {
      const y = u < k ? top - (top - a.y) * (1 - u / k) ** 2 : top - (top - b.y) * ((u - k) / (1 - k)) ** 2;
      c.pos.set(lerp(a.x, b.x, smooth(u) * 0.4 + u * 0.6), y, lerp(a.z, b.z, u) + 0.3 * Math.sin(Math.PI * u) * cl(d)); c.q = -0.16 * Math.sin(Math.PI * u); c.mix = [['Jump_Loop', u * 0.5, 1]]; c.yaw = turn * (1 - u * 0.6); c.arms = up ? smooth(u * 1.6) : arms * Math.sin(Math.PI * u);
    }); c.q = 0;
  }
  async function arrive(c, id) {
    const y0 = c.yaw; c.q = c.arms = c.tilt = 0; stepOn(c, id); land(c); puff(c.pos); settle();
    await run(0.17, (u) => { c.mix = [['Jump_Land', 0.05 + u * 0.24, 1 - u], ['Idle_Loop', t, u]]; c.yaw = y0 * (1 - u); }); c.mix = null; c.yaw = 0; c.busy = false;
  }
  const hangAt = (id, pulled) => set.edge(id, pulled).add(V(0, -CAT_H * 0.71, 0.10));
  const startle = (c) => run(HEAR, (u, s) => { const k = cl(s / 0.24); c.pos.y = c.y0 + 0.09 * Math.sin(Math.PI * k); c.q = -0.2 * Math.exp(-6 * s) * Math.cos(s * 18); });
  /** 버둥거리며 매달림: h 는 한 번 끌어올리는 박자 */
  const dangle = (c, p, s) => { const h = (s * 1.75) % 1; c.pos.copy(p).y += 0.13 * Math.sin(Math.PI * h) ** 2 * cl(s / 0.3) - 0.05 * cl(s / 0.1); c.arms = 1; c.tilt = 0.2 * Math.exp(-2 * s) * Math.sin(s * 9) + 0.07 * Math.sin(s * 11); c.q = -0.14 * Math.sin(Math.PI * h) ** 2; c.mix = [['Swim_Idle_Loop', s * 2.6, 1]]; };
  async function mount(c, id, d = 0.45) { const a = c.pos.clone(); await run(d, (u) => { const b = set.top(id); c.pos.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + 0.32 * Math.sin(Math.PI * u) * (1 - u * 0.4), lerp(a.z, b.z, u) + 0.1 * Math.sin(Math.PI * u)); c.arms = 1 - u; c.tilt = 0; c.q = -0.12 * Math.sin(Math.PI * u); c.mix = [['Jump_Loop', u * 0.5, 1]]; }); }
  /** 낮은데 비쌈: 발판이 달아나고(벽 속으로 / 땅에서 위로) 고양이는 매달려 기어오름 */
  async function climb(i, id) {
    const c = C[i], o = set.F[id]; c.busy = true; c.y0 = c.pos.y; set.sink(id); puff(o.wall ? set.stands[id] : set.stands[id].clone().add(v1.set(0, -0.2, 0)), 8, 0.4); await startle(c); await run(0.12, () => {});
    c.node = id; await leap(c, c.pos.clone(), hangAt(id, true), 0.3, { up: true, fast: 0.8 }); land(c, 0.15); const p = c.pos.clone();
    await run(1.35, (u, s) => dangle(c, p, s)); if (o.wall) wait(0.05).then(() => set.out(id));
    await mount(c, id); c.pos.copy(stand(id)); await arrive(c, id); if (!o.wall) { await wait(0.12); set.out(id); c.busy = true; await wait(0.5); land(c, 0.22); puff(c.pos); await wait(0.25); c.busy = false; }
  }
  /** 높은데 쌈: 위에서 매듭 밧줄이 풀려 내려오고 타고 오름 */
  async function ropeUp(i, id, G) {
    const c = C[i]; c.busy = true; c.y0 = c.pos.y; if (t - G.t0 < 0.1) { await run(DROP_T + 0.25, (u) => { c.q = u > 0.6 ? -0.06 * Math.sin((u - 0.6) / 0.4 * Math.PI) : 0; }); }
    c.node = id; const s0 = cl(G.tip.y - c.pos.y - 0.45, 0.45, G.len - 0.12), grip = (s) => G.at(s).add(v2.set(0, -CAT_H * 0.74, 0.12)); await leap(c, c.pos.clone(), grip(s0), 0.12, { up: true, fast: 0.8 }); const T1 = Math.max(0.5, (s0 - 0.1) * 0.62);
    await run(T1, (u, s) => { const n = Math.max(2, Math.round((s0 - 0.1) / 0.3)), k = u * n, f = Math.floor(k), w = Math.min(1, f / n + smooth((k - f) * 1.5) / n); c.pos.copy(grip(lerp(s0, 0.1, w))); c.arms = 1; c.yaw = Math.PI; c.tilt = 0.12 * Math.sin(k * Math.PI); c.q = -0.1 * Math.sin(Math.PI * cl((k - f) * 1.5)); c.mix = [['Swim_Idle_Loop', s * 2.6, 1]]; });
    await mount(c, id, 0.4); c.yaw = 0; c.pos.copy(stand(id)); await arrive(c, id);
  }
  /** 먼데 쌈: 발판 밑에 접혀 있던 다리가 펴지고 걸어서 건넘 */
  async function walk(i, id, G) {
    const c = C[i]; c.busy = true; c.y0 = c.pos.y; if (t - G.t0 < 0.1) await wait(UNFOLD_T + 0.2); const a = G.at(0), b = G.at(1), yaw = Math.atan2(b.x - a.x, b.z - a.z), p0 = c.pos.clone(); stepOn(c, null); c.node = id;
    await run(Math.max(0.7, G.len * 0.42), (u, s) => { c.pos.copy(G.at(u)); c.pos.lerp(p0, Math.max(0, 1 - s / 0.15)); c.pos.y += 0.035 * Math.abs(Math.sin(s * 11)); c.yaw = yaw * cl(s / 0.15) * cl((1 - u) / 0.12); c.mix = [['Walk_Loop', s * 1.5, 1]]; });
    c.mix = null; c.pos.copy(stand(id)); await arrive(c, id);
  }
  /** 칸까지 못 미쳐 매달렸다가 아래 칸으로 떨어짐. at = 매달리는 칸, to = 떨어지는 칸, hang = 매달리는 시간(놀라서 떨어지면 0, 바로 떨어지면 null) */
  async function fall(i, at, to, { hang = 1.1, how = null } = {}) {
    const c = C[i], o = set.F[at], trap = how === 'trap' && o, g = o ? null : stand(at).add(V(0, -CAT_H * 0.95, 0.16)); c.busy = true;
    if (hang) {
      if (trap) { c.y0 = c.pos.y; set.sink(at); await startle(c); await wait(0.12); } const p = g || hangAt(at, !!trap);
      await leap(c, c.pos.clone(), p, 0.25, { up: true, fast: 0.85 });
      await run(hang, (u, s) => { dangle(c, p, s); c.pos.y -= 0.10 * smooth((u - 0.75) * 4); }); if (trap) wait(0.35).then(() => set.out(at));
    } else if (hang === 0) { const a = c.pos.clone(); await run(0.5, (u) => { if (u >= 0.4) stepOn(c, null); c.pos.copy(a).y += u < 0.4 ? 0 : 0.5 * Math.sin((u - 0.4) / 0.6 * Math.PI / 2); c.mix = u < 0.4 ? [['Idle_Loop', 0.4, 1]] : [['Jump_Loop', u * 0.5, 1]]; c.arms = u < 0.4 ? 0 : 1; }); }
    stepOn(c, null); c.tilt = 0;
    c.node = to; const s0 = c.pos.clone(), b = spot(c, to);
    await run(0.4 + 0.09 * s0.distanceTo(b), (u) => { c.pos.set(lerp(s0.x, b.x, u), lerp(s0.y, b.y, u * u), lerp(s0.z, b.z, u) + 0.5 * Math.sin(Math.PI * u)); c.mix = [['Hit_Knockback', lerp(0.05, 0.3, u), 1]]; c.arms = 1 - u; c.tilt = -0.7 * Math.sin(Math.PI * u); });
    c.arms = c.tilt = 0; land(c, 0.5); puff(c.pos, 10, 0.5); shakeT = t; stepOn(c, to); settle();
    await run(1.0, (u) => { c.dizzy = 1; c.mix = [['Hit_Knockback', lerp(0.3, 0.82, smooth(u * 2.5)), 1]]; });
    await run(1.2, (u, s) => { c.dizzy = 1 - u; c.mix = [['Hit_Knockback', 0.82, cl(1 - s / 0.2)], ['LayToIdle', s * 1.25, cl(s / 0.2)]]; });
    c.dizzy = 0; c.mix = null; c.q = 0; c.busy = false;
  }
  /** 털뭉치 던지기 */
  async function throwYarn(i, j) { const a = C[i].pos.clone().add(V(0, 0.4, 0)), c = C[j]; yarn.visible = true; await run(0.5 + a.distanceTo(c.pos) * 0.05, (u) => { yarn.position.lerpVectors(a, v1.copy(c.pos).add(v2.set(0, 0.3, 0)), u); yarn.position.y += Math.sin(Math.PI * u) * 1.2; yarn.rotation.x = u * 12; }); yarn.visible = false; land(c, 0.4); puff(c.pos); }
  /** 낙석: d 초 동안 고양이에게 떨어짐. dodged() 가 참이 되면 고양이가 옆으로 비켰다가 돌아옴. 반환 = 떨어지기 전에 피했는지 */
  async function rock(i, d, dodged) {
    const c = C[i], a = c.pos.clone(); let at = null; stone.visible = true; c.busy = true;
    const side = (s) => { if (at == null) return; const u = cl((s - at) / 0.22); c.pos.copy(a).add(v1.set(0.42 * smooth(u), 0.22 * Math.sin(Math.PI * u), 0)); };
    await run(d, (u, s) => { if (at == null && dodged()) at = s; side(s); stone.position.copy(a).add(v2.set(0, 0.4 + 6 * (1 - u * u), 0.05)); stone.rotation.set(u * 5, u * 3, 0); });
    if (at == null && dodged()) at = d; shakeT = t; puff(a, 9, 0.5);
    await run(0.7, (u, s) => { side(d + s); stone.position.copy(a).add(v2.set(-0.7 * u, 0.4 + 1.2 * u - 7 * u * u, 0.05 + 1.6 * u)); stone.rotation.x += 0.1; if (at == null && s > 0.05) stone.visible = u < 1; }); stone.visible = false;
    if (at != null) { const b = c.pos.clone(); await run(0.25, (u) => { c.pos.lerpVectors(b, a, smooth(u)); }); } c.busy = false; settle(); return at != null;
  }
  /** 두 고양이가 한 칸에서 치고받음(먼지 구름). 반환한 함수를 부르면 끝 */
  function brawl(i, j, id) {
    const two = [C[i], C[j]], p = stand(id); let on = true; two.forEach((c) => { c.busy = true; });
    (async () => { while (on) await run(0.16, (u) => { if (!on) return; two.forEach((c, k) => { const s = k ? 1 : -1; c.pos.copy(p).add(v1.set(s * (0.2 - 0.05 * Math.sin(u * 6.28 + k * 3)), 0, 0)); c.yaw = -s * 1.3; c.mix = [[k ? 'Punch_Cross' : 'Punch_Jab', t * 1.6, 1]]; }); }).then(() => { if (on) puff(p.clone().add(V((Math.random() - 0.5) * 0.4, 0.15 + Math.random() * 0.25, 0.15)), 4, 0.42); }); })();
    return () => { on = false; two.forEach((c) => { c.busy = false; c.mix = null; c.yaw = 0; }); };
  }
  const cheer = (i, on = true) => { C[i].dance = on; };
  const stars = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(crownGeo, gold); m.scale.setScalar(0.28); m.visible = false; scene.add(m); return m; });
  const up = V(), v1 = V(), v2 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  /** 팔을 위로(k 만큼): 위팔 뼈가 아래팔을 향하는 방향을 위로 돌림 */
  function raise(c, k) {
    const Bn = c.doll.B; c.root.updateMatrixWorld(true);
    for (const s of ['l', 'r']) {
      const a = Bn[`upperarm_${s}`], b = Bn[`lowerarm_${s}`]; if (!a || !b) continue;
      v1.setFromMatrixPosition(a.matrixWorld); v2.setFromMatrixPosition(b.matrixWorld).sub(v1).normalize(); up.set(s === 'l' ? 0.25 : -0.25, 1, 0.1).normalize().applyQuaternion(c.root.quaternion);
      q0.setFromUnitVectors(v2, up); q1.identity().slerp(q0, k); a.parent.getWorldQuaternion(q0); a.quaternion.premultiply(q0.clone().invert().multiply(q1).multiply(q0)); a.updateMatrixWorld(true);
    }
  }
  let shakeT = -9;
  function drawCat(c) {
    const b = t - c.qT, q = c.q + (b < 1.2 ? c.amp * Math.exp(-7 * b) * Math.cos(b * 21) : 0);
    c.doll.poseMix(c.mix || [[c.dance ? 'Dance_Loop' : 'Idle_Loop', t + c.i * 0.7, 1]]); c.doll.swish(t, 1);
    c.root.position.copy(c.pos); if (c.foot != null) c.root.position.y += set.lift(c.foot); c.root.rotation.set(0, c.yaw, c.tilt); c.root.scale.set(S0 * (1 + q * 0.5), S0 * (1 - q), S0 * (1 + q * 0.5)); if (c.arms > 0) raise(c, c.arms);
    v1.copy(c.pos).add(v2.set(0, CAT_H * (1 - q) + 0.1, 0)).project(cam); c.pin.style.transform = `translate(${((v1.x * 0.5 + 0.5) * tv.clientWidth).toFixed(1)}px, ${((0.5 - v1.y * 0.5) * tv.clientHeight).toFixed(1)}px) translate(-50%, -100%)`; c.pin.classList.toggle('on', v1.z < 1);
  }

  // ───────── 카메라 ─────────
  const now = { p: V(0, 9, 0), d: 46, yaw: 0, pit: 0.2 }, goal = { p: V(0, 9, 0), d: 46, yaw: 0, pit: 0.2 }; let ease = 3.2;
  let track = null, view = [];   // 따라갈 고양이 · 지금 화면에 담는 점들
  const dirOf = (yaw, pit) => V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
  const seen = (p, dir, d) => { for (let s = 0.5; s < d; s += 0.22) if (T.high(p.x + dir.x * s, p.z + dir.z * s) > p.y + 0.25 + dir.y * s) return false; return true; };
  /** 점들이 다 들어오게. 땅에 가리는 점이 가장 적은 방향을 고르고, 비슷하면 지금 방향에 가까운 쪽 */
  function frame(pts, { min = 6, pad = 1.35, side = 0, cut = false } = {}) {
    const box = new THREE.Box3().setFromPoints(pts), mid = box.getCenter(V()), tan = Math.tan(cam.fov * Math.PI / 360);
    let best = null; view = pts.map((p) => p.clone());
    for (const yaw of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) for (const pit of [0.2, 0.36, 0.08, 0.55, 0.75]) {
      const dir = dirOf(yaw, pit), r = V(Math.cos(yaw), 0, -Math.sin(yaw)), w = V().crossVectors(dir, r); let hx = 0, hy = 0, near = 0;
      for (const p of pts) { v1.copy(p).sub(mid); hx = Math.max(hx, Math.abs(v1.dot(r))); hy = Math.max(hy, Math.abs(v1.dot(w))); near = Math.max(near, v1.dot(dir)); }
      const d = Math.max(min, near + pad * Math.max((hy + 0.45) / tan, (hx + 0.5) / tan / cam.aspect / ROOM)), hid = pts.filter((p) => !seen(p, v2.copy(mid).addScaledVector(dir, d).sub(p).normalize().clone(), d)).length;
      const cost = hid * 3 + Math.abs(yaw) * 0.9 + Math.abs(pit - 0.2) * 0.9 + Math.abs(yaw - goal.yaw) * 0.25 + (T.high(mid.x + dir.x * d, mid.z + dir.z * d) > mid.y + dir.y * d - 0.5 ? 9 : 0);
      if (!best || cost < best.cost) best = { cost, yaw, pit, d, hid };
    }
    goal.p.copy(mid); goal.d = best.d; goal.yaw = best.yaw; goal.pit = best.pit; goal.side = side; ease = 3.2; if (cut) jump(); return best;
  }
  function overview(cut) { goal.p.set(-0.5, 10.4, -9); goal.d = 50; goal.yaw = 0; goal.pit = 0.2; ease = 2.2; if (cut) jump(); }
  const jump = () => { now.p.copy(goal.p); now.d = goal.d; now.yaw = goal.yaw; now.pit = goal.pit; };

  function follow(i, d = 6.2) { track = i == null ? null : { c: C[i], d }; }

  // ───────── 칸 위 숫자 표 ─────────
  let marks = [];
  /** list = [{id, text, on(고른 길), end(마지막 칸 위에 붙일 글)}] */
  function showMarks(list) {
    const box = tv.querySelector('#bmarks'); box.innerHTML = ''; marks = list.map((m) => { const e = document.createElement('div'); e.className = 'bmark' + (m.on ? ' on' : '') + (m.big ? ' big' : '') + (m.end ? ' end' : ''); e.dataset.id = m.id; e.innerHTML = `<i>${m.text === '?' ? '?' : en(String(m.text))}</i>${m.end ? `<em>${String(m.end).replace(/[0-9]+/g, (d) => en(d))}</em>` : ''}`; box.append(e); return { e, p: m.at || stand(m.id).add(V(0, m.big ? 0.62 : m.text === '?' ? 0.5 : 0.02, 0.2)) }; });
  }

  const sR = V().crossVectors(V(0, 1, 0), toSun).normalize(), sU = V().crossVectors(toSun, sR).normalize(), clouds = [];
  function fitShadow(p, half) { const k = sun.shadow.camera; if (Math.abs(k.right - half) > 0.01) { k.left = k.bottom = -half; k.right = k.top = half; k.near = 1; k.far = 150; k.updateProjectionMatrix(); } const px = 2 * half / sun.shadow.mapSize.x; sun.target.position.set(0, 0, 0).addScaledVector(sR, Math.round(p.dot(sR) / px) * px).addScaledVector(sU, Math.round(p.dot(sU) / px) * px).addScaledVector(toSun, p.dot(toSun)); sun.position.copy(sun.target.position).addScaledVector(toSun, 75); }
  let last = clock();
  function draw() {
    const n = clock(), dt = Math.min(0.1, n - last); last = n; t = n;
    for (const j of [...jobs]) { const s = t - j.t0, u = j.d > 0 ? cl(s / j.d) : 1; j.fn(u, s); if (u >= 1) { jobs.delete(j); j.ok(); } }
    set.update(t, cam.position, now.d > 26 ? [] : track ? [v1.copy(track.c.pos).add(v2.set(0, 0.3, 0)).clone()] : view.filter((p) => ![...set.hidden].some((id) => stands[id].distanceTo(p) < 0.3)));
    if (track) { goal.p.copy(track.c.pos).add(v1.set(0, 0.7, 0)); goal.d = track.d; ease = 5; const dir = dirOf(goal.yaw, goal.pit); if (!seen(track.c.pos, dir, goal.d)) { for (const [y, p] of [[0, 0.36], [0.5, 0.3], [-0.5, 0.3], [0, 0.7], [0.9, 0.5], [-0.9, 0.5], [0, 1]]) if (seen(track.c.pos, dirOf(y, p), goal.d)) { goal.yaw = y; goal.pit = p; break; } } }
    const k = 1 - Math.exp(-ease * dt); now.p.lerp(goal.p, k); now.d = Math.exp(lerp(Math.log(now.d), Math.log(goal.d), k)); now.yaw = lerp(now.yaw, goal.yaw, k); now.pit = lerp(now.pit, goal.pit, k);
    cam.position.copy(now.p).addScaledVector(dirOf(now.yaw, now.pit), now.d); cam.lookAt(now.p);
    const sh = t - shakeT; if (sh < 0.5) { const a = 0.05 * (1 - sh * 2) ** 2; cam.position.x += a * Math.sin(sh * 60); cam.position.y += a * Math.sin(sh * 47); }
    cam.updateMatrixWorld(); sky.uT.value = t; look.sea.uIslTime.value = t; v1.set(cam.position.x - Math.sin(now.yaw) * 390, cam.position.y, cam.position.z - Math.cos(now.yaw) * 390).project(cam); sky.uHorizon.value = v1.y * 0.5 + 0.5;
    fitShadow(now.p, cl(now.d * 0.62, 7, 34));
    let nS = 0; for (const c of C) { drawCat(c); if (c.dizzy > 0) for (let j = 0; j < 3 && nS < 3; j++) { const m = stars[nS++], a = t * 5 + j * 2.09; m.visible = true; m.position.copy(c.pos).add(v1.set(Math.cos(a) * 0.22, CAT_H * 0.75, Math.sin(a) * 0.22 + 0.1)); m.rotation.y = a; } } for (; nS < 3; nS++) stars[nS].visible = false;
    for (const m of marks) { v1.copy(m.p).project(cam); m.e.style.transform = `translate(${((v1.x * 0.5 + 0.5) * tv.clientWidth).toFixed(1)}px, ${((0.5 - v1.y * 0.5) * tv.clientHeight).toFixed(1)}px) translate(-50%, -50%)`; }
    renderer.render(scene, cam);
  }
  function resize(w, h, pr) { cam.aspect = w / h; cam.setViewOffset(w, h, -SHIFT * w, 0, w, h); sky.uRes.value.set(w * pr, h * pr); }
  function dispose() { scene.remove(T.group); board.traverse((o) => o.geometry?.dispose()); sun.shadow.map?.dispose(); C.forEach((c) => { c.pin.remove(); c.root.remove(c.doll.object); }); showMarks([]); }
  return { scene, cam, C, stand, run, wait, hop, fall, place, cheer, frame, overview, follow, showMarks, mark: (id) => tv.querySelector(`#bmarks [data-id="${id}"]`), addCrown: set.addCrown, takeCrown: set.takeCrown, scare: set.scare, brew: set.brew, setFog: set.setFog, setSigns: set.setSigns, cloudAt: set.cloudAt, set, throwYarn, rock, brawl, draw, resize, dispose, now, goal, seen: (id) => { const p = stand(id); return seen(p, dirOf(0, 0.2), 12); }, puff };
}
