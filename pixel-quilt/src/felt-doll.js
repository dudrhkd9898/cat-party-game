// 니들펠트 고양이 인형 (사용자 그림 기준, 2026-12-01)
// 몸은 tools/doll/make_cat.py가 한 덩어리로 빚은 cat-doll.glb. 여기서는
//  1) 고양이마다 색을 칠하고(정점 색 = 무늬 정보: R 무늬, G 진한 줄, B 분홍),
//  2) 뼈대(cat-moves.glb, 뼈 길이는 tools/doll/proportions.json)에 입혀 같이 움직이게 하고(스킨),
//  3) 단추 눈, 코, 입, 꼬리를 붙인다.
// 돌려주는 모양은 felt-biped.js의 makeBipedCat과 같아서 동작 시안에서 그대로 바꿔 쓸 수 있다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { cast } from './from-quilt/sew.js';
import { loadCatRig, shrink } from './felt-biped.js';
import DOLL_K from '../tools/doll/proportions.json';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 고양이 무늬 색: 바탕(흰), 무늬, 진한 줄, 분홍, 눈 */
export const DOLL_KINDS = {
  cheese: { name: '치즈', base: '#F6F0E6', patch: '#E39446', dark: '#BF6A2A', pink: '#EBA3A0' },
  mack:   { name: '고등어', base: '#F3F1EC', patch: '#8E9BB1', dark: '#55627A', pink: '#E9A7A6' },
  berry:  { name: '딸기', base: '#FBF1F0', patch: '#E9A0B4', dark: '#C46F8C', pink: '#E8909E' },
  tux:    { name: '턱시도', base: '#F4F1EA', patch: '#34333B', dark: '#25242B', pink: '#E7A3A3' },
};

let dollP = null;
/** 뼈대·동작 + 인형 몸을 불러온다 */
export async function loadDollRig(onProgress) {
  const rig = await loadCatRig(onProgress, DOLL_K);
  dollP ??= new GLTFLoader().loadAsync(window.CAT_DOLL || './figure/cat-doll.glb');
  const doll = await dollP;
  const geo = {};
  doll.scene.traverse((o) => { if (o.isMesh) geo[o.name] = o.geometry; });
  return { ...rig, geo };
}

const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
  'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];

/** 무늬 정보(R,G,B) → 이 고양이의 색 */
function recolor(geo, pal) {
  const src = geo.getAttribute('color');
  const base = new THREE.Color(pal.base), patch = new THREE.Color(pal.patch), dark = new THREE.Color(pal.dark), pink = new THREE.Color(pal.pink);
  const out = new Float32Array(src.count * 3), c = new THREE.Color();
  for (let i = 0; i < src.count; i++) {
    const r = src.getX(i), g = src.getY(i), b = src.getZ(i);
    c.copy(base).lerp(patch, r).lerp(dark, g * 0.85).lerp(pink, b);
    // 아주 약간씩 얼룩져서 양모 느낌
    const n = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.04;
    out[i * 3] = c.r * n; out[i * 3 + 1] = c.g * n; out[i * 3 + 2] = c.b * n;
  }
  const g = geo.clone();
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  // 펠트 결 무늬를 붙이려면 UV가 필요: 면이 향한 쪽에 따라 상자처럼 투영
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), uv = new Float32Array(P.count * 2), k = 4;
  for (let i = 0; i < P.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    const [u, v] = ax > ay && ax > az ? [P.getZ(i), P.getY(i)] : ay > az ? [P.getX(i), P.getZ(i)] : [P.getX(i), P.getY(i)];
    uv[i * 2] = u * k; uv[i * 2 + 1] = v * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** 각 정점이 어느 뼈를 얼마나 따라갈지 (쉬는 자세 기준, 머리·팔·다리·몸통 구역으로 나눔) */
function skinWeights(geo, J) {
  const pos = geo.getAttribute('position'), n = pos.count;
  const idx = new Uint16Array(n * 4), wts = new Float32Array(n * 4);
  const bi = Object.fromEntries(BONES.map((b, i) => [b, i]));
  const spine = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'].map((b) => [b, J[b].y]);
  const sh = J.upperarm_l.x, hx = J.hand_l.x, armY = J.upperarm_l.y;
  const hipY = J.thigh_l.y, calfY = J.calf_l.y, footY = J.foot_l.y;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), ax = Math.abs(x), s = x > 0 ? 'l' : 'r';
    const w = {};
    const add = (b, v) => { if (v > 1e-4) w[b] = (w[b] || 0) + v; };
    const head = sstep(J.neck_01.y - 0.01, J.Head.y + 0.01, y);
    const arm = (1 - head) * sstep(sh + 0.015, sh + 0.065, ax) * (1 - sstep(0.075, 0.1, Math.abs(y - armY)));
    const leg = (1 - head) * (1 - arm) * (1 - sstep(hipY - 0.1, hipY - 0.01, y)) * sstep(0.015, 0.05, ax);
    const torso = Math.max(0, 1 - head - arm - leg);
    add('Head', head);
    if (arm > 0) {
      const t = (ax - sh) / (hx - sh);
      const lo = sstep(0.4, 0.6, t), ha = sstep(0.88, 1.0, t);
      add(`upperarm_${s}`, arm * (1 - lo)); add(`lowerarm_${s}`, arm * lo * (1 - ha)); add(`hand_${s}`, arm * lo * ha);
    }
    if (leg > 0) {
      const c = 1 - sstep(calfY - 0.03, calfY + 0.04, y), f = 1 - sstep(footY - 0.01, footY + 0.035, y);
      add(`thigh_${s}`, leg * (1 - c)); add(`calf_${s}`, leg * c * (1 - f)); add(`foot_${s}`, leg * c * f);
    }
    if (torso > 0) {
      // 몸통은 높이에 따라 등뼈 마디 사이를 나눠 가짐
      let k = 0;
      while (k < spine.length - 1 && y > spine[k + 1][1]) k++;
      if (k >= spine.length - 1) add(spine.at(-1)[0], torso);
      else { const t = Math.min(1, Math.max(0, (y - spine[k][1]) / (spine[k + 1][1] - spine[k][1]))); add(spine[k][0], torso * (1 - t)); add(spine[k + 1][0], torso * t); }
    }
    const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((a, [, v]) => a + v, 0) || 1;
    top.forEach(([b, v], j) => { idx[i * 4 + j] = bi[b]; wts[i * 4 + j] = v / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
}

/** 고양이 인형 하나 */
export function makeFeltDoll(fabrics, rig, kind = 'cheese') {
  const pal = DOLL_KINDS[kind] || DOLL_KINDS.cheese;
  const object = cloneSkeleton(rig.object);
  const B = {};
  object.traverse((o) => { if (o.name) B[o.name] = o; });
  shrink(B, DOLL_K);
  object.updateMatrixWorld(true);
  const J = {};
  for (const b of [...BONES, 'ball_l', 'ball_r', 'clavicle_l', 'clavicle_r']) J[b] = new THREE.Vector3().setFromMatrixPosition(B[b].matrixWorld);

  // 양모 펠트 재질: 정점 색 × 펠트 결, 부드러운 광택(sheen)으로 보송한 테두리
  const wool = (o = {}) => fabrics.felt('#ffffff', { vertexColors: true, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#fff3e2').multiplyScalar(0.55), ...o });
  const woolMat = wool();
  const mats = [woolMat];

  // ---------- 몸 (스킨) ----------
  const geo = recolor(rig.geo.doll_body, pal);
  skinWeights(geo, J);
  const body = cast(new THREE.SkinnedMesh(geo, woolMat));
  body.frustumCulled = false;
  object.add(body);
  const skeleton = new THREE.Skeleton(BONES.map((b) => B[b]));
  body.bind(skeleton, body.matrixWorld);

  const hang = (obj, bone) => { object.add(obj); obj.updateMatrixWorld(true); B[bone].attach(obj); return obj; };

  // ---------- 귀 (머리에 매달고, 맞으면 납작) ----------
  const ears = [];
  for (const [name, s] of [['doll_ear_l', 1], ['doll_ear_r', -1]]) {
    const base = V(s * 0.115, 1.115, -0.005);
    const pivot = new THREE.Group(); pivot.position.copy(base);
    const flick = new THREE.Group(); pivot.add(flick);
    const ear = cast(new THREE.Mesh(recolor(rig.geo[name], pal), woolMat));
    ear.position.copy(base).negate(); flick.add(ear);
    hang(pivot, 'Head');
    flick.userData.side = s;
    ears.push(flick);
  }

  // ---------- 얼굴: 겉면에 붙이기 위해 앞에서 광선을 쏴서 닿는 점을 찾음 ----------
  const still = new THREE.Mesh(rig.geo.doll_body);
  still.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const onFace = (x, y) => {
    ray.set(V(x, y, 1), V(0, 0, -1));
    const h = ray.intersectObject(still)[0];
    return h ? { p: h.point, n: h.face.normal.clone() } : { p: V(x, y, 0.18), n: V(0, 0, 1) };
  };
  const face = new THREE.Group();
  const bead = new THREE.MeshPhysicalMaterial({ color: '#15100e', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const shine = new THREE.MeshBasicMaterial({ color: '#fffaf2' });
  for (const s of [-1, 1]) {
    const { p, n } = onFace(s * 0.074, 0.99);
    const e = cast(new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), bead));
    e.scale.set(1, 1.08, 0.62);
    e.position.copy(p).addScaledVector(n, -0.004);
    e.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    face.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), shine);
    hl.position.copy(p).addScaledVector(n, 0.014).add(V(-s * 0.008, 0.011, 0));
    face.add(hl);
  }
  {
    const { p, n } = onFace(0, 0.945);
    const nose = cast(new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), fabrics.felt(pal.pink === '#E8909E' ? '#D9707F' : '#E48E92')));
    nose.scale.set(1.25, 0.75, 0.6);
    nose.position.copy(p).addScaledVector(n, 0.002);
    face.add(nose);
    // 입: 코 아래로 짧게 내려와 양쪽으로 갈라지는 실 (ㅅ 모양)
    const thread = new THREE.MeshStandardMaterial({ color: '#6b3b33', roughness: 0.9 });
    const pts = [[-0.032, 0.912], [-0.016, 0.904], [0, 0.915], [0.016, 0.904], [0.032, 0.912]].map(([x, y]) => { const h = onFace(x, y); return h.p.addScaledVector(h.n, 0.003); });
    const top = onFace(0, 0.932); pts.splice(2, 1, onFace(0, 0.915).p.addScaledVector(onFace(0, 0.915).n, 0.003));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0035, 5), thread));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(top.p.clone().addScaledVector(top.n, 0.002), pts[2]), 2, 0.0035, 5), thread));
  }
  hang(face, 'Head');

  // ---------- 꼬리 (3마디, 줄무늬) ----------
  const tail = [];
  {
    const patchM = wool({ vertexColors: false, color: new THREE.Color(pal.patch) });
    const darkM = wool({ vertexColors: false, color: new THREE.Color(pal.dark) });
    mats.push(patchM, darkM);
    let parent = new THREE.Group();
    parent.position.set(0, J.pelvis.y + 0.04, -0.13);
    parent.rotation.x = -1.15;
    hang(parent, 'pelvis');
    for (let i = 0; i < 3; i++) {
      const j = i === 0 ? parent : new THREE.Group();
      if (i) { j.position.set(0, 0.1, 0); parent.add(j); }
      const r = 0.034 - i * 0.003;
      const seg = cast(new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.08, 4, 10), patchM));
      seg.position.y = 0.05; j.add(seg);
      const ring = cast(new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.009, 6, 16), darkM));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; j.add(ring);
      tail.push(j); parent = j;
    }
  }

  // 별·흔들림 효과가 머리 위치를 쓰도록
  const bob = new THREE.Group();
  bob.position.set(0, 0.99, 0.02);
  hang(bob, 'Head');

  // ---------- 동작 ----------
  const mixer = new THREE.AnimationMixer(object);
  const actions = {};
  for (const [name, clip] of Object.entries(rig.clips)) actions[name] = mixer.clipAction(clip);
  const on = new Set();
  function poseMix(mix) {
    const used = new Set();
    for (const [name, t, w] of mix) {
      const a = actions[name];
      if (!a || w <= 0) continue;
      if (!on.has(a)) { a.reset().play(); on.add(a); }
      a.setEffectiveWeight(w);
      const d = a.getClip().duration;
      a.time = ((t % d) + d) % d;
      used.add(a);
    }
    for (const a of [...on]) if (!used.has(a)) { a.stop(); on.delete(a); }
    mixer.update(0);
  }
  const pose = (name, t) => poseMix([[name, t, 1]]);
  function swish(t, amt = 1) {
    tail.forEach((j, i) => { if (!i) return; j.rotation.z = Math.sin(t * 2.4 - i * 0.7) * 0.3 * amt; j.rotation.x = 0.55 + Math.sin(t * 1.3 + i) * 0.08; });
  }
  function flash(k) { for (const m of mats) { m.emissive.setRGB(1, 0.97, 0.9); m.emissiveIntensity = k * 0.35; } }
  /** 머리 찌그러짐(착지할 때 출렁) */
  function setHeadSquash(q) { B.Head.scale.set(1 + q * 0.1, 1 - q * 0.15, 1 + q * 0.1); }
  /** 귀 납작 (0~1) */
  function earFlick(h) { for (const e of ears) { const s = e.userData.side; e.rotation.z = -s * 0.8 * h; e.rotation.x = -0.4 * h; } }
  return { object, B, pose, poseMix, swish, flash, ears, bob, tail, actions, motion: rig.motion, kind, clips: rig.clips, setHeadSquash, earFlick, doll: true };
}
