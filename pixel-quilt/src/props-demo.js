// 둥근 소품 늘어놓고 보기(2026-12-23). 게임과 같은 빛과 각도(40° 내려다봄). 주소: ?set=plants|hide|fish|boat&ui=0&w=가로 m&cx=&cy=&only=이름,이름&turn=도&cat=0
import * as THREE from 'three';
import { makeUniforms, placeGameCam } from './camp-scene.js';
import { clayMaterial } from './clay-look.js';
import { loadProps, propMaterial, prop } from './props.js';
const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d), view = document.getElementById('view'), bar = document.getElementById('bar'); if (Q.get('ui') === '0') document.body.classList.add('bare');
// 줄마다 [이름…] (이름, 또는 [이름, 옆으로 띄움])
const SETS = {
  plants: ['식물과 돌', [['TreeA', 'PalmA', 'TreeB', 'PalmB', 'TreeC', 'PineA', 'PineB'], ['BushA', 'RockB', 'BushB', 'CAT', 'Fern', 'RockA', 'BushC'], ['GrainBlue', 'TuftA', 'FlowerA', 'Snail', 'TuftB', 'FlowerB', 'RockC', 'GrainPink'], ['EdgeA', 'EdgeB', 'EdgeC']]],
  hide: ['숨바꼭질', [['CellA', 'CellB', 'CellC', 'FallA', 'FallB', 'FallC', 'RockCell', 'PotCell'], ['Fence', 'CAT', 'Lantern', 'LeafPile', 'Hammer', 'Firefly', 'Leaf0', 'Leaf1', 'Leaf2', 'Leaf3']]],
  fish: ['물고기 기계', [['StandBlue', 'TrayBlue', 'FrameRed', 'Stall'], ['FunnelBlue', 'FunnelRed', 'GearBlue', 'GearRed', 'LeverBlue', 'LeverRed', 'LeverBase', 'SpoutBlue', 'Basket', 'CAT', 'Mast', 'Crate', 'Barrel', 'BuoyBlue', 'BuoyRed'], ['Fish0', 'Fish1', 'Fish2', 'Fish9', 'PlankA', 'PlankB', 'Dinghy']]],
  boat: ['종이배', [['Wheel', 'Mill', 'Dock', 'GoalPost', 'WheelPost', 'Crown'], ['BoatBlue', 'BoatRed', 'CAT', 'Bear', 'Beaver', 'Duck', 'Duckling', 'Hive', 'DamA', 'DamGate', 'Stal', 'Log', 'Stump', 'Sign'], ['Balloon0', 'Balloon1', 'Balloon2', 'Oar', 'FlagBlue', 'CannonBlue', 'CannonRed', 'Trunk0', 'Cattail', 'LilyA', 'LilyB', 'Bee', 'Drop', 'Geyser']]],
  grill: ['꼬치 굽기', [['Hearth', 'Coal', 'Flame', 'Fork', 'Spit', 'Rack'], ['Pail', 'Ladle', 'Hook', 'Skewer', 'CAT', 'Gull', 'GullLegs', 'GullWing', 'GullFoldR'], ['Fish', 'FishEye', 'Tuna']]],
  yarn: ['털실 등반', [['Shell', 'Head', 'HeadMad', 'FinF', 'FinB', 'CAT'], ['Slab', 'Slab0', 'Slab1', 'Slab2', 'Urchin', 'BallBlue', 'BallRed', 'RestPole', 'GoalPole'], ['Roller', 'Pad']]],
  fog: ['안개 미로', [['HedgeA', 'EdgeB', 'Arch', 'HedgeB'], ['BushG', 'BushRed', 'BushViolet', 'BushOrange', 'Door'], ['ChestYellow', 'ChestBlue', 'CAT', 'Torch', 'TuftS1', 'TuftS2', 'FlowerS1', 'FlowerS2']]],
};
export { SETS };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; view.append(renderer.domElement);
const scene = new THREE.Scene(), U = makeUniforms(), cam = new THREE.OrthographicCamera(); scene.background = new THREE.Color('#a9d8cf');
const sun = new THREE.DirectionalLight('#fff3cf', 2.55), hemi = new THREE.HemisphereLight('#f3ecff', '#e6cfae', 1.35), fill = new THREE.DirectionalLight('#d9c4ee', 0.4); sun.position.set(-6, 10, 5.5); fill.position.set(5, 4, 6); sun.castShadow = true; sun.shadow.mapSize.setScalar(4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.018; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(sun, hemi, fill);
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; U.uAoMap.value = white;
const mat = propMaterial(U), root = new THREE.Group(); scene.add(root);
// 바닥: 가장자리가 둥근 풀빛 판
const gm = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), clayMaterial('plain', U)); { const n = gm.geometry.attributes.position.count, c = new Float32Array(n * 4), k = new THREE.Color('#b9c987'); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b, 1], i * 4); gm.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4)); } gm.receiveShadow = true; scene.add(gm);
let cat = null; if (Q.get('cat') !== '0') { const [{ createFabrics }, { loadDollRig, makeFeltDoll }] = await Promise.all([import('./from-quilt/fabric.js'), import('./felt-doll.js')]); const rig = await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true }); cat = makeFeltDoll(createFabrics(), rig, 'cheese'); cat.poseMix([['Idle_Loop', 0, 1]]); cat.object.updateMatrixWorld(true); cat.object.scale.setScalar(0.4 / new THREE.Box3().setFromObject(cat.object).getSize(new THREE.Vector3()).y); cat.object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
let box = { w: 8, cy: 0 };
async function show(set) {
  root.clear(); const G = await loadProps(set), only = Q.get('only')?.split(','), rows = only ? [only] : SETS[set][1]; let y = 0, W = 0; const made = [];
  for (const row of rows) {
    let x = 0, deep = 0, back = 0; const line = [];
    for (const name of row) { let o, b; if (name === 'CAT') { if (!cat) continue; o = cat.object; b = new THREE.Box3().setFromObject(o); b.min.sub(o.position); b.max.sub(o.position); } else { if (!G[name]) { console.warn('없음', name); continue; } o = prop(G, name, mat); b = G[name].boundingBox; } o.rotation.y = name === 'CAT' ? 0 : THREE.MathUtils.degToRad(num('turn', 0)); const w = b.max.x - b.min.x; line.push([o, x - b.min.x]); x += w + num('gap', 0.16); deep = Math.max(deep, b.max.z); back = Math.max(back, -b.min.z); }
    x -= 0.16; y += back; for (const [o, ox] of line) made.push([o, ox - x / 2, y]); y += deep + num('rowgap', 0.22); W = Math.max(W, x);
  }
  for (const [o, x, z] of made) { o.position.set(x, 0, z); root.add(o); } const H = new THREE.Box3().setFromObject(root); box = { w: W + 0.7, cy: -(H.min.z + H.max.z) / 2 + (H.max.y * 0.42), h: (H.max.z - H.min.z) * 0.643 + H.max.y * 0.766 + 0.5 }; window.__props = { G, root, box, cam, draw }; fit();
}
function fit() { const w = view.clientWidth, h = view.clientHeight, pr = Math.min(devicePixelRatio, 2), a = w / h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); U.uRes.value.set(w * pr, h * pr); placeGameCam(cam, U, a, { w: num('w', Math.max(box.w, (box.h || 4) * a)) * (a < 16 / 9 ? 1 : (16 / 9) / a), cx: num('cx', 0), cy: num('cy', box.cy) }); draw(); }
function draw() { renderer.render(scene, cam); }
addEventListener('resize', fit); let cur = Q.get('set') || 'plants';
bar.innerHTML = Object.entries(SETS).map(([k, [t]]) => `<button data-s="${k}">${t}</button>`).join(''); const mark = () => [...bar.children].forEach((b) => b.classList.toggle('on', b.dataset.s === cur)); bar.onclick = (e) => { const b = e.target.closest('button'); if (b) { cur = b.dataset.s; mark(); show(cur); } }; mark();
await show(cur); window.__ready = true;
