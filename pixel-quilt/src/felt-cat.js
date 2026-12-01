// 펠트 고양이 인형 (2등신, 네 발): 솜 넣은 부품을 꿰맨 관절 인형
// 머리, 몸, 다리 4개, 꼬리 3마디가 관절(Group)로 이어져 있고, setPose로 자세를 정한다.
// 고양이는 +x 쪽을 보고 서며, 발바닥이 y=0이다.
import * as THREE from 'three';
import { createStitches, fuzz, cast } from './from-quilt/sew.js';

export const CATS = {
  cheese: { body: '#F29E38', stripe: '#C8701E', cream: '#FFEBCB', name: '치즈' },
  mack:   { body: '#7E97BC', stripe: '#4F6A92', cream: '#EEF0F2', name: '고등어' },
  berry:  { body: '#E98AA6', stripe: '#C3607E', cream: '#FFE9EF', name: '딸기' },
  tux:    { body: '#3B3A45', stripe: null,      cream: '#F7F3EA', name: '턱시도' },
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 솜 넣은 공 모양: 구를 살짝 눌러 인형 천처럼 */
function plush(rx, ry, rz, seg = 28) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  g.scale(rx, ry, rz);
  return g;
}

export function makeFeltCat(fabrics, kind = 'cheese', { fuzzy = true } = {}) {
  const C = CATS[kind];
  const felt = fabrics.felt(C.body);
  const cream = fabrics.felt(C.cream);
  const pink = fabrics.felt('#F2A3B2');
  const stripe = C.stripe ? fabrics.felt(C.stripe) : null;
  const thread = fabrics.thread();
  const btn = new THREE.MeshPhysicalMaterial({ color: '#1E1714', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const mesh = (g, m) => cast(new THREE.Mesh(g, m));

  const root = new THREE.Group();          // 발밑 (이동, 방향)
  const body = new THREE.Group();          // 몸 가운데 (높이, 기울기, 찌그러짐, 엉덩이 씰룩)
  root.add(body);

  // ---------- 몸 ----------
  const bodyGeo = plush(0.3, 0.19, 0.2);
  const torso = mesh(bodyGeo, felt);
  body.add(torso);
  const belly = mesh(plush(0.2, 0.12, 0.16), cream);
  belly.position.set(0.04, -0.07, 0); body.add(belly);
  if (stripe) for (const x of [-0.16, -0.06, 0.04]) {
    const s = mesh(new THREE.TorusGeometry(0.188, 0.018, 6, 24, Math.PI * 0.9), stripe);
    s.rotation.set(0, Math.PI / 2, Math.PI * 0.05); s.position.x = x; s.scale.set(1, 1.02, 1.08);
    body.add(s);
  }
  if (kind === 'tux') { const chest = mesh(plush(0.12, 0.14, 0.15), cream); chest.position.set(0.2, -0.01, 0); body.add(chest); }

  // ---------- 다리 (어깨/엉덩이 관절 → 다리 → 발) ----------
  const legs = {};
  for (const [name, x, z, thick] of [['fl', 0.17, 0.1, 0.062], ['fr', 0.17, -0.1, 0.062], ['bl', -0.17, 0.11, 0.07], ['br', -0.17, -0.11, 0.07]]) {
    const hip = new THREE.Group();
    hip.position.set(x, -0.08, z);
    const thigh = mesh(new THREE.CapsuleGeometry(thick, 0.12, 4, 10), felt);
    thigh.position.y = -0.09; hip.add(thigh);
    const paw = mesh(plush(thick * 1.45, thick * 0.9, thick * 1.2, 16), cream);
    paw.position.set(0.02, -0.2, 0); hip.add(paw);
    body.add(hip);
    legs[name] = hip;
  }

  // ---------- 꼬리 (3마디) ----------
  const tail = [];
  let parent = body;
  let at = V(-0.28, 0.04, 0);
  for (let i = 0; i < 3; i++) {
    const j = new THREE.Group();
    j.position.copy(at);
    const seg = mesh(new THREE.CapsuleGeometry(0.045 - i * 0.006, 0.12, 4, 8), i === 2 && kind !== 'tux' ? (stripe || felt) : felt);
    seg.position.y = 0.08; j.add(seg);
    parent.add(j);
    tail.push(j);
    parent = j; at = V(0, 0.16, 0);
  }

  // ---------- 머리 (목 관절 → 머리) ----------
  const neck = new THREE.Group();
  neck.position.set(0.2, 0.1, 0);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0.1, 0.17, 0);
  neck.add(head);
  const headGeo = plush(0.27, 0.25, 0.29, 32);
  head.add(mesh(headGeo, felt));
  const muzzle = mesh(plush(0.1, 0.075, 0.14), cream);
  muzzle.position.set(0.21, -0.07, 0); head.add(muzzle);
  if (stripe) for (const z of [-0.07, 0, 0.07]) {
    const s = mesh(new THREE.CapsuleGeometry(0.016, 0.09, 3, 6), stripe);
    s.position.set(0.05, 0.235, z); s.rotation.z = Math.PI / 2 - 0.5; head.add(s);
  }
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(0.0, 0.19, s * 0.14);
    ear.rotation.set(s * 0.35, 0, -0.1);
    ear.add(mesh(new THREE.ConeGeometry(0.1, 0.18, 3, 1), felt));
    const inner = mesh(new THREE.ConeGeometry(0.06, 0.12, 3, 1), pink);
    inner.position.set(0.03, -0.01, 0); ear.add(inner);
    ear.children.forEach((m) => { m.position.y += 0.08; m.rotation.y = Math.PI / 6; });
    head.add(ear);
  }
  // 단추 눈: 앞(+x)을 보게
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 20), btn);
    e.rotation.z = Math.PI / 2;
    e.position.set(0.245, 0.02, s * 0.1);
    e.rotation.y = s * 0.35;
    head.add(e); eyes.push(e);
  }
  // 바늘땀: 단추 실, 코, 입, 수염, 머리 가운데 솔기, 목 솔기
  const st = createStitches(thread, 0.008);
  for (const s of [-1, 1]) {
    const c = V(0.258, 0.02, s * 0.1);
    st.add(c, V(0, 1, 1), 0.04, '#e8dcc4');
    st.add(c, V(0, 1, -1), 0.04, '#e8dcc4');
  }
  for (let k = -2; k <= 2; k++) st.add(V(0.305, -0.04, k * 0.008), V(0, 1, -k * 0.2), 0.035, '#e07a8e', 1.2);
  st.add(V(0.3, -0.085, 0.02), V(0, -0.6, 1), 0.04, '#5a2e28');
  st.add(V(0.3, -0.085, -0.02), V(0, -0.6, -1), 0.04, '#5a2e28');
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) st.add(V(0.29, -0.06 + k * 0.02, s * 0.2), V(0.05, k * 0.25, s), 0.2, '#f7eedd', 0.7);
  for (let a = 1.0; a <= 2.9; a += 0.19) st.add(V(Math.cos(a) * 0.262, Math.sin(a) * 0.245, 0), V(-Math.sin(a), Math.cos(a), 0), 0.05, C.stripe || "#8c8a96");
  head.add(st.build());
  const bodySt = createStitches(thread, 0.008);
  for (let a = 0; a < Math.PI * 2; a += 0.35) bodySt.add(V(0.25, Math.sin(a) * 0.15, Math.cos(a) * 0.16), V(0, Math.cos(a), -Math.sin(a)), 0.05, C.stripe || '#8c8a96');
  for (let x = -0.15; x <= 0.15; x += 0.075) bodySt.add(V(x, -0.185, 0), V(1, 0, 0), 0.045, C.stripe || '#8c8a96');
  body.add(bodySt.build());

  // 보풀
  if (fuzzy) {
    head.add(fuzz(headGeo, 900, { long: 0.025, colour: C.body, lean: 0.8, seed: 11 }));
    body.add(fuzz(bodyGeo, 700, { long: 0.025, colour: C.body, lean: 0.8, seed: 23 }));
  }

  root.add(new THREE.Object3D()); // 자리 표시
  const parts = { root, body, neck, head, legs, tail };

  /** 자세 적용. p의 값은 모두 숫자(라디안/길이) */
  function setPose(p) {
    body.position.set(0, p.y, 0);
    body.rotation.set(0, p.hip || 0, p.pitch || 0);
    body.scale.set(p.sx || 1, p.sy || 1, 1);
    legs.fl.rotation.z = legs.fr.rotation.z = p.front || 0;
    legs.bl.rotation.z = legs.br.rotation.z = p.back || 0;
    neck.rotation.set(p.headTilt || 0, -(p.headYaw || 0), p.headPitch || 0);
    tail[0].rotation.z = p.t0 ?? 0.6; tail[1].rotation.z = p.t1 ?? 0.4; tail[2].rotation.z = p.t2 ?? 0.3;
    tail[0].rotation.x = p.tx || 0;
  }
  setPose(POSES.sit);
  return { ...parts, setPose, kind };
}

/** 자세 사전: 동작은 이 자세들 사이를 오간다 */
export const POSES = {
  sit:    { y: 0.3, pitch: 0, front: 0, back: 0, headPitch: -0.05, headYaw: 0.95, t0: 0.9, t1: 0.5, t2: 0.4 },
  crouch: { y: 0.2, pitch: -0.12, front: 0.55, back: -0.75, headPitch: 0.05, headYaw: 0.25, t0: 0.3, t1: 0.15, t2: 0.1, sx: 1.04, sy: 0.92 },
  wiggleL:{ y: 0.21, pitch: -0.1, front: 0.5, back: -0.7, headPitch: 0.05, headYaw: 0.25, hip: 0.22, t0: 0.35, t1: 0.1, t2: -0.1, tx: 0.4, sx: 1.04, sy: 0.92 },
  wiggleR:{ y: 0.21, pitch: -0.1, front: 0.5, back: -0.7, headPitch: 0.05, headYaw: 0.25, hip: -0.22, t0: 0.35, t1: 0.1, t2: -0.1, tx: -0.4, sx: 1.04, sy: 0.92 },
  leap:   { y: 0.3, pitch: 0.35, front: -1.15, back: 1.05, headPitch: -0.25, headYaw: 0.15, t0: -0.35, t1: 0.1, t2: 0.15, sx: 1.14, sy: 0.9 },
  fall:   { y: 0.3, pitch: -0.3, front: -1.3, back: -0.4, headPitch: 0.2, headYaw: 0.5, t0: 1.2, t1: 0.6, t2: 0.6, sx: 0.95, sy: 1.05 },
  land:   { y: 0.2, pitch: -0.18, front: 0.35, back: -0.4, headPitch: 0.1, headYaw: 0.7, t0: 0.2, t1: 0.3, t2: 0.3, sx: 1.12, sy: 0.8 },
};

export function lerpPose(a, b, k) {
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const da = key === 'sx' || key === 'sy' ? 1 : 0;
    out[key] = (a[key] ?? da) + ((b[key] ?? da) - (a[key] ?? da)) * k;
  }
  return out;
}
