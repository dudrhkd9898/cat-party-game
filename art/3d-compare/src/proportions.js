// 펠트 고양이 인형 비율 시안: 같은 키, 등신만 다르게 (서 있는 자세 / 매달린 자세)
// 주소 뒤 ?n=2.5&pose=stand|hang 으로 한 장씩 그린다 (시안 이미지 만들기용)
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { normalMap } from './rockpaint.js';

const q = new URLSearchParams(location.search);
const N = +(q.get('n') || 2.5);           // 등신: 전체 키 ÷ 머리 높이
const POSE = q.get('pose') || 'stand';
const H = 3.2;                            // 모든 시안의 키 (귀 제외)
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- 몸 치수 ----------
const headH = H / N;
const head = { c: V(0, H - headH / 2, 0), r: V(headH * 0.6, headH / 2, headH * 0.5) };
const restH = H - headH;
const legH = restH * (N <= 2 ? 0.34 : N <= 2.5 ? 0.38 : 0.42);
const bodyH = restH - legH;
const bodyRx = Math.max(0.36, Math.min(head.r.x * 0.82, bodyH * 0.5));
const body = { c: V(0, legH + bodyH * 0.48, 0), r: V(bodyRx, bodyH * 0.56, bodyRx * 0.82) };
const limbR = Math.max(0.12, bodyRx * 0.27);
const shoulderY = legH + bodyH * 0.86;

const arms = [-1, 1].map((s) => POSE === 'hang'
  ? { a: V(s * bodyRx * 0.75, shoulderY, 0.02), b: V(s * (bodyRx * 0.9 + 0.05), H + headH * 0.32, 0.12) }
  : { a: V(s * bodyRx * 0.8, shoulderY, 0.02), b: V(s * (bodyRx * 1.05 + 0.08), legH + bodyH * 0.25, 0.12) });
const paws = arms.map((arm) => arm.b);
const legs = [-1, 1].map((s) => POSE === 'hang'
  ? { a: V(s * bodyRx * 0.45, legH + 0.05, 0), b: V(s * bodyRx * 0.5, 0.16, 0.08) }
  : { a: V(s * bodyRx * 0.45, legH + 0.05, 0), b: V(s * bodyRx * 0.52, 0.14, 0.06) });
const ears = [-1, 1].map((s) => ({ a: V(s * head.r.x * 0.5, head.c.y + head.r.y * 0.55, -0.02), b: V(s * head.r.x * 0.78, head.c.y + head.r.y * 1.28, -0.04), r1: headH * 0.2, r2: 0.035 }));
const tail = [V(bodyRx * 0.6, legH + bodyH * 0.12, -bodyRx * 0.5), V(bodyRx * 1.35, legH + bodyH * 0.05, -bodyRx * 0.3), V(bodyRx * 1.7, legH + bodyH * 0.55, -0.1), V(bodyRx * 1.55, legH + bodyH * 0.95, 0)];

// ---------- 거리 함수 ----------
const t = new THREE.Vector3();
function ell(p, c, r) {
  const x = (p.x - c.x) / r.x, y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z;
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r.x, y / r.y, z / r.z);
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
function cap(p, a, b, r) {
  const pa = t.copy(p).sub(a), ba = b.clone().sub(a);
  const h = Math.min(1, Math.max(0, pa.dot(ba) / ba.dot(ba)));
  return pa.sub(ba.multiplyScalar(h)).length() - r;
}
function rcone(p, a, b, r1, r2) {
  const ba = b.clone().sub(a), l2 = ba.dot(ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = p.clone().sub(a), y = pa.dot(ba), z = y - l2;
  const w = pa.clone().multiplyScalar(l2).sub(ba.clone().multiplyScalar(y));
  const x2 = w.dot(w), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function sdf(p) {
  let d = ell(p, head.c, head.r);
  d = smin(d, ell(p, body.c, body.r), 0.14);
  for (const arm of arms) d = smin(d, cap(p, arm.a, arm.b, limbR), 0.1);
  for (const pw of paws) d = smin(d, ell(p, pw, V(limbR * 1.35, limbR * 1.1, limbR * 1.25)), 0.06);
  for (const leg of legs) {
    d = smin(d, cap(p, leg.a, leg.b, limbR * 1.1), 0.1);
    d = smin(d, ell(p, leg.b.clone().add(V(0, -0.02, 0.1)), V(limbR * 1.35, limbR * 0.95, limbR * 1.8)), 0.06);
  }
  for (const e of ears) d = smin(d, rcone(p, e.a, e.b, e.r1, e.r2), 0.05);
  for (let i = 0; i < tail.length - 1; i++) d = smin(d, cap(p, tail[i], tail[i + 1], limbR * 0.62), 0.05);
  return d;
}

const ORANGE = new THREE.Color('#F29E38'), STRIPE = new THREE.Color('#D07A22'), CREAM = new THREE.Color('#FFEBCB'), PINK = new THREE.Color('#F2A3B2');
function colorAt(p) {
  for (const pw of paws) if (p.distanceTo(pw) < limbR * 1.5 && p.y > pw.y - limbR * 0.6 + (POSE === 'hang' ? 0 : -0.1)) return CREAM;
  for (const leg of legs) if (p.y < leg.b.y + 0.08 && Math.abs(p.x - leg.b.x) < limbR * 1.6) return CREAM;
  for (const e of ears) if (p.z > e.a.z + 0.05 && p.distanceTo(e.a.clone().lerp(e.b, 0.45)) < e.r1 * 0.75) return PINK;
  if (p.z > body.c.z + body.r.z * 0.55 && Math.abs(p.x) < body.r.x * 0.6 && p.y < body.c.y + body.r.y * 0.75 && p.y > body.c.y - body.r.y * 0.8) return CREAM;
  if (p.z > head.c.z + head.r.z * 0.6 && p.y < head.c.y - head.r.y * 0.1 && Math.abs(p.x) < head.r.x * 0.45 && p.distanceTo(head.c) < head.r.x * 1.1) return CREAM;
  if (p.y > head.c.y + head.r.y * 0.3 && Math.sin(p.x * 18) > 0.6 && p.distanceTo(head.c) < head.r.x * 1.05) return STRIPE;
  if (p.y > legH && p.y < body.c.y + body.r.y * 0.6 && Math.abs(p.x) > body.r.x * 0.62 && Math.sin(p.y * 14) > 0.45) return STRIPE;
  return ORANGE;
}

// ---------- 펠트 재질 ----------
function feltTex(base, kind = 'felt', accent) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S), h = new Float32Array(S * S);
  const b = new THREE.Color(base), a = new THREE.Color(accent || base);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.random() - 0.5;
    let col = b.clone(), hh = 0.5 + r * 0.6;
    if (kind === 'plaid') { const sx = (x % 32) < 6, sy = (y % 32) < 6; if (sx || sy) col = b.clone().lerp(a, sx && sy ? 0.9 : 0.5); hh = (x + y) % 4 < 2 ? 0.7 : 0.35; }
    if (kind === 'felt') col.offsetHSL(0, 0, r * 0.04);
    h[y * S + x] = hh;
    img.data.set([col.r * 255, col.g * 255, col.b * 255, 255], (y * S + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const nrm = new THREE.CanvasTexture(normalMap(h, S, S, 1.2));
  for (const tx of [map, nrm]) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  return { map, nrm };
}
const feltN = feltTex('#FFFFFF').nrm; feltN.repeat.set(3, 3);

// ---------- 장면 ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color('#E9DCC6');

const C = V(0.15, H / 2 + 0.35, 0), S = 2.35, RES = 72;
const mc = new MarchingCubes(RES, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFD9AA'), sheenRoughness: 0.5, normalMap: feltN, normalScale: new THREE.Vector2(0.45, 0.45) }), true, true, 200000);
mc.isolation = 80;
const half = mc.halfsize, p = new THREE.Vector3();
for (let z = 0; z < RES; z++) for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++) {
  p.set((x - half) / half, (y - half) / half, (z - half) / half).multiplyScalar(S).add(C);
  const i = z * mc.size2 + y * mc.size + x;
  mc.field[i] = 80 - sdf(p) * 500;
  const c = colorAt(p);
  mc.palette[i * 3] = c.r; mc.palette[i * 3 + 1] = c.g; mc.palette[i * 3 + 2] = c.b;
}
mc.update();
mc.position.copy(C); mc.scale.setScalar(S);
mc.castShadow = true;
scene.add(mc);

const surf = (x, y) => { for (let z = 1.6; z > -0.5; z -= 0.005) if (sdf(V(x, y, z)) < 0) return V(x, y, z + 0.01); return null; };
const stitches = [];
const stitch = (a, b, col) => stitches.push({ a, b, col: new THREE.Color(col) });

// 단추 눈, 코, 수염, 배 솔기
const eyeY = head.c.y - head.r.y * 0.02, eyeX = head.r.x * 0.36, btnR = headH * 0.085;
const btnMat = new THREE.MeshPhysicalMaterial({ color: '#1E1714', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
for (const s of [-1, 1]) {
  const e = surf(s * eyeX, eyeY); if (!e) continue;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(btnR, btnR, btnR * 0.45, 24), btnMat);
  b.rotation.x = Math.PI / 2; b.position.copy(e).add(V(0, 0, btnR * 0.2)); b.castShadow = true; scene.add(b);
  const k = btnR * 0.35;
  stitch(e.clone().add(V(-k, -k, btnR * 0.45)), e.clone().add(V(k, k, btnR * 0.45)), '#E8DCC4');
  stitch(e.clone().add(V(k, -k, btnR * 0.45)), e.clone().add(V(-k, k, btnR * 0.45)), '#E8DCC4');
}
const noseY = head.c.y - head.r.y * 0.3;
const n0 = surf(0, noseY);
if (n0) {
  for (let k = -2; k <= 2; k++) stitch(n0.clone().add(V(k * headH * 0.014, headH * 0.03, 0)), n0.clone().add(V(0, -headH * 0.02, 0)), '#E07A8E');
  const m1 = surf(-headH * 0.07, noseY - headH * 0.09), m2 = surf(headH * 0.07, noseY - headH * 0.09), mm = surf(0, noseY - headH * 0.05);
  if (m1 && m2 && mm) { stitch(mm, m1, '#5A2E28'); stitch(mm, m2, '#5A2E28'); }
  for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
    const a = surf(s * head.r.x * 0.28, noseY - headH * 0.02 + k * headH * 0.03);
    if (a) stitch(a, a.clone().add(V(s * head.r.x * 0.75, k * headH * 0.07 + headH * 0.02, -0.06)), '#F7EEDD');
  }
}
for (let y = body.c.y + body.r.y * 0.6; y > body.c.y - body.r.y * 0.75; y -= 0.09) {
  const a = surf(0, y), b = surf(0, y - 0.05); if (a && b) stitch(a, b, '#B8631E');
}
{
  const geo = new THREE.BoxGeometry(1, 0.018, 0.018); geo.translate(0.5, 0, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), stitches.length);
  const m = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3();
  stitches.forEach((st, i) => { const d = st.b.clone().sub(st.a); qq.setFromUnitVectors(V(1, 0, 0), d.clone().normalize()); sc.set(d.length(), 1, 1); m.compose(st.a, qq, sc); im.setMatrixAt(i, m); im.setColorAt(i, st.col); });
  scene.add(im);
}

// 배경: 펠트 벽 + 체크 바닥, 매달린 자세면 천 두루마리 발판
const wallT = feltTex('#E3D2B8');
wallT.map.repeat.set(4, 4); wallT.nrm.repeat.set(4, 4);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshPhysicalMaterial({ map: wallT.map, normalMap: wallT.nrm, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFF4E0') }));
wall.position.set(0, 2.5, -1.2); wall.receiveShadow = true; scene.add(wall);
if (POSE === 'stand') {
  const fl = feltTex('#C9A27E', 'plaid', '#8E5A3E'); fl.map.repeat.set(5, 5); fl.nrm.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshPhysicalMaterial({ map: fl.map, normalMap: fl.nrm, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFF0D0') }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1.5); floor.receiveShadow = true; scene.add(floor);
} else {
  const lt = feltTex('#D9B486', 'plaid', '#A4744E'); lt.map.repeat.set(3, 1); lt.nrm.repeat.set(3, 1);
  const g = new THREE.CapsuleGeometry(0.17, 2.4, 6, 16); g.rotateZ(Math.PI / 2);
  const roll = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: lt.map, normalMap: lt.nrm, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#FFF0D0') }));
  roll.scale.set(1, 1, 2.2);
  roll.position.set(0, paws[0].y - 0.02, -0.15); roll.castShadow = roll.receiveShadow = true; scene.add(roll);
}

scene.add(new THREE.HemisphereLight('#FFEFDC', '#6A5048', 1.3));
const key = new THREE.DirectionalLight('#FFD2A0', 2.4);
key.position.set(4, 6, 6); key.target.position.set(0, 1.6, 0);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -2, near: 1, far: 25 });
key.shadow.radius = 6; key.shadow.blurSamples = 16; key.shadow.bias = -0.0005;
scene.add(key, key.target);

// ---------- 직교 카메라 (비율이 왜곡되지 않게), 살짝 비스듬히 ----------
const W = 480, Hpx = 660, view = 4.8;
const camera = new THREE.OrthographicCamera(-view / 2 * W / Hpx, view / 2 * W / Hpx, view / 2, -view / 2, 0.1, 50);
const yaw = 0.3;
camera.position.set(Math.sin(yaw) * 12, 1.95 + 1.2, Math.cos(yaw) * 12);
camera.lookAt(0, 1.95, 0);
camera.zoom = 1; camera.updateProjectionMatrix();

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2);
renderer.setSize(W, Hpx);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.body.appendChild(renderer.domElement);
renderer.render(scene, camera);
window.__ready = true;
