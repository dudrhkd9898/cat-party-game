// 잠든 강아지(불독, 2026-12-25 사용자 그림): public/props/dozy-dog.glb 하나(한 덩어리 + 뼈 + 눈·입 모양). 굴에 가려지는 하체는 없음.
// 동작은 파일에 없고 여기서 매 순간 계산: 숨쉬기·코골이 → 깨기(움찔, 실눈, 깜빡, 번쩍) → 앞발 들고 쫓기 → 치켜들었다 쿵 → 거두며 다시 잠듦.
// 빠르게 떨리는 움직임은 쓰지 않음(사용자: 파들파들 떨면 오류 난 것 같음). 값은 모두 용수철(spring)로 따라가 뚝 끊기지 않게.
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { propMaterial } from './props.js';
import { clamp01, lerp, smooth } from './game/mini-util.js';

const SC = 0.25, DROP = 0.55, V = (x, y, z) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), SEG = 6;
export const loadDozyDog = () => loadGLB(window.DOZY_DOG || `${window.PROPS_BASE || './props/'}dozy-dog.glb`);

// DROP = 턱이 땅에 닿게 가슴과 머리를 내리는 만큼(m). 위에서 내려다보는 화면에 얼굴이 다 보이게
/** 용수철: 목표로 가다가 살짝 넘쳤다 멈춤. w = 빠르기, z = 1 이면 안 넘침 */
const spring = (v = 0) => ({ v, d: 0, to(t, dt, w = 9, z = 0.75) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { this.d += (w * w * (t - this.v) - 2 * z * w * this.d) * h; this.v += this.d * h; } return this.v; } });

/** z0 = 모델의 가운데가 놓일 자리(m, 화면 안쪽이 +), rest = 쉬는 앞발 자리 [[x, y] 왼쪽 화면, [x, y] 오른쪽 화면](규칙의 좌표) */
export function createDozyDog(scene, U, glb, { z0 = 3.47, rest = [[-1.5, 1.46], [1.5, 1.46]] } = {}) {
  const g = new THREE.Group(); g.position.set(0, 0, -z0); g.add(glb.scene); scene.add(g); let mesh = null; g.traverse((o) => { if (o.isSkinnedMesh) mesh = o; }); g.updateMatrixWorld(true);
  const mat = propMaterial(U); mat.map = mesh.material.map; mat.map.anisotropy = 8; mesh.material = mat; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'dozy-dog';
  // 늘어나는 아래팔: 겉면의 방향에서 팔 길이 쪽 값을 빼야 길게 늘여도 음영이 안 뒤집힘
  { const n = mesh.geometry.attributes.normal, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, fore = mesh.skeleton.bones.map((b) => b.name.startsWith('fore_')), v = V(0, 0, 0); for (let i = 0; i < n.count; i++) { let k = 0; for (let j = 0; j < 4; j++) if (fore[si.getComponent(i, j)]) k += sw.getComponent(i, j); if (k > 0.4) { v.fromBufferAttribute(n, i); v.z = 0; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } } }
  const B = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b])), inv = g.matrixWorld.clone().invert(), R = {};
  for (const [n, b] of Object.entries(B)) { const M = new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld), P = new THREE.Matrix4().multiplyMatrices(inv, b.parent.matrixWorld), p = V(0, 0, 0), q = Qt(), s = V(1, 1, 1), pq = Qt(), t = V(0, 0, 0); M.decompose(p, q, s); P.decompose(t, pq, s); R[n] = { p, q, lp: b.position.clone(), lq: b.quaternion.clone(), pq, pi: pq.clone().invert() }; }
  const q0 = Qt(), q1 = Qt(), q2 = Qt(), v0 = V(0, 0, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), eu = new THREE.Euler();
  /** 뼈를 쉬는 자세에서 화면 축으로 (x 끄덕, y 좌우, z 갸웃) 만큼 돌리고 (dx, dy, dz) 만큼 옮김 */
  const turn = (n, x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 0) => { const b = B[n], r = R[n]; q0.setFromEuler(eu.set(x, y, z, 'YXZ')); b.quaternion.copy(r.pi).multiply(q0).multiply(r.pq).multiply(r.lq); b.position.copy(r.lp).add(v0.set(dx, dy, dz).applyQuaternion(r.pi)); };
  // 팔 뼈는 부모에서 떼어 묶음 바로 아래에 두고 자리를 직접 정함
  const side = ['r', 'l'].map((k, i) => { const s = i ? 1 : -1, bones = ['elbow_' + k, ...Array.from({ length: SEG }, (_, j) => `fore_${k}_${j}`), 'paw_' + k]; for (const n of bones) { g.add(B[n]); B[n].position.copy(R[n].p); B[n].quaternion.copy(R[n].q); B[n].scale.set(1, 1, 1); } const w = R['paw_' + k].p, foot = V(s * 3.93 * SC, 0, 6.1 * SC); return { k, s, i, bones, off: w.clone().sub(foot), len: R[`fore_${k}_1`].p.distanceTo(R[`fore_${k}_0`].p), at: V(rest[i][0], 0, 0), h: spring(), tip: spring(), big: spring(1.22), sq: spring(1), up: spring(), x: rest[i][0], y: rest[i][1] }; });
  /** 뼈 n 을 자리 p 에, 쉬는 자세에서 dq 만큼 돌려 놓음. long = 뼈 방향으로 늘이는 배수, fat = 굵기 */
  const put = (n, p, dq, long = 1, fat = 1) => { const b = B[n]; b.position.copy(p); b.quaternion.copy(dq).multiply(R[n].q); b.scale.set(fat, long, fat); };
  for (const p of side) { v0.copy(Y).applyQuaternion(R['paw_' + p.k].q.clone().invert()); p.tall = Math.abs(v0.x) > 0.7 ? 'x' : Math.abs(v0.y) > 0.7 ? 'y' : 'z'; }      // 앞발 뼈에서 위아래인 축
  const spot = (n, x, y, z) => { const o = new THREE.Object3D(); B[n].add(o); g.updateMatrixWorld(true); o.position.copy(B[n].worldToLocal(g.localToWorld(V(x * SC, z * SC, -y * SC)))); return o; }, nose = spot('head', 0.5, -9.15, 6.88);
  const s = { lift: spring(), pitch: spring(), yaw: spring(0.1), roll: spring(0.05), eye: spring(), mouth: spring(), brow: spring(), ear: spring(), chest: spring(), lean: spring(), tag: spring(), gx: spring(), gy: spring() }; let slam = 9;
  const M = mesh.morphTargetDictionary, key = (list, u) => { let a = list[0]; for (const b of list) { if (u < b[0]) return lerp(a[1], b[1], smooth((u - a[0]) / (b[0] - a[0]))); a = b; } return a[1]; };

  /** 한 순간. mode = sleep·wake·hunt·aim·back, u = 그 모드에서 지난 초, stir 자는 동안 소리에 뒤척이는 정도 0~1(귀 쫑긋, 눈썹 꿈틀), snore 코 고는 중(0~1 = 부푼 정도, 아니면 -1), paws = [{k 0·1, x, y}] 움직이는 발, D = 규칙의 값 */
  function update(dt, T, { mode, u, snore = -1, stir = 0, paws = [], D }) {
    const w = mode === 'wake' ? u / D.WAKE : 0, hunt = mode === 'hunt' || mode === 'aim', back = mode === 'back', tgt = paws[0], br = Math.sin(T * 1.55), deep = snore >= 0 ? 1 : 0;
    slam = back && u < 0.3 ? u : 9;
    // ── 얼굴 ──
    const eye = mode === 'wake' ? key([[0, 0], [0.16, -0.05], [0.34, 0.60], [0.48, 0.55], [0.57, 0.02], [0.66, 0.05], [0.76, 1.16], [1, 1.08]], w) : hunt ? (mode === 'aim' ? 0.9 : 1.08) : back ? key([[0, 0.9], [0.4, 0.8], [0.62, 0.22], [0.72, 0.34], [0.95, 0]], u / D.BACK) : 0;
    const mouth = mode === 'wake' ? key([[0, 0.05], [0.2, 0], [0.5, 0.1], [0.8, 0.28], [1, 0.16]], w) : mode === 'hunt' ? 0.2 : mode === 'aim' ? 0.42 : back ? 0.5 * (1 - clamp01(u / 0.45)) : deep ? 0.06 + 0.26 * smooth(snore) : 0.03 + 0.03 * br;
    s.eye.to(eye, dt, mode === 'wake' ? 26 : 13, 0.9); s.mouth.to(mouth, dt, 14, 0.8); s.brow.to(hunt ? 1 : mode === 'wake' ? key([[0, 0], [0.3, 0.5], [0.6, 0.2], [0.8, 0.9]], w) : 0.75 * smooth((stir - 0.6) / 0.3) * Math.max(0, Math.sin(T * 2.6)) ** 3, dt, 12, 0.7);
    mesh.morphTargetInfluences[M.eyes] = clamp(s.eye.v, 0, 1.2); mesh.morphTargetInfluences[M.mouth] = clamp01(s.mouth.v);
    // ── 머리: 깰 때 먼저 움찔 낮아졌다가 들림. 쫓을 때는 발 쪽을 봄 ──
    const face = tgt ? Math.atan2(tgt.x, 2.6 - tgt.y) : 0, side0 = tgt ? (tgt.k ? 1 : -1) : 0;
    const lift = mode === 'wake' ? key([[0, 0], [0.18, -0.07], [0.42, 0.02], [0.56, -0.02], [0.78, 0.18], [1, 0.12]], w) : mode === 'hunt' ? 0.11 : mode === 'aim' ? (u / D.AIM < 0.78 ? 0.18 : 0.0) : back ? 0.09 * (1 - smooth(u / D.BACK * 1.15)) - (slam < 0.3 ? 0.10 * Math.sin(slam / 0.3 * Math.PI) : 0) : 0.016 * br + (deep ? 0.05 * smooth(snore) : 0);
    s.lift.to(lift, dt, mode === 'aim' || slam < 0.3 ? 17 : 10, 0.62); s.pitch.to(-s.lift.v * 0.55 + (hunt || (mode === 'wake' && w > 0.6) ? -0.10 : 0), dt, 12, 0.8); s.yaw.to(hunt || (back && u < 0.4) ? face * 0.42 : mode === 'wake' ? 0 : 0.10, dt, 6, 0.8); s.roll.to(hunt ? -0.05 * side0 : mode === 'wake' ? 0 : 0.05 + (deep ? 0.02 * smooth(snore) : 0), dt, 6, 0.8);
    s.chest.to((mode === 'sleep' ? 0.5 * br + deep * 0.9 * snore : hunt ? 1.2 : 0.4), dt, 7, 0.9); s.lean.to(hunt ? side0 : 0, dt, 6, 0.8); s.ear.to(hunt || (mode === 'wake' && w > 0.6) ? 1 : mode === 'wake' && w > 0.12 && w < 0.3 ? 0.45 : mode === 'sleep' ? 0.8 * smooth((stir - 0.35) / 0.4) * (0.65 + 0.35 * Math.sin(T * 1.9)) : 0, dt, 11, 0.42); s.tag.to(-s.lift.d * 0.5 - s.yaw.d * 0.2, dt, 9, 0.22);
    const L = s.lift.v, C = s.chest.v;
    turn('chest', -L * 0.10, 0, s.lean.v * 0.035, s.lean.v * -0.03, C * 0.012 + Math.max(0, L) * 0.16 - DROP, 0); B.chest.scale.setScalar(1 + 0.010 * C);
    turn('neck', s.pitch.v * 0.4, s.yaw.v * 0.3, s.roll.v * 0.3, 0, L * 0.30, L * 0.05); turn('head', s.pitch.v * 0.6 - 0.14, s.yaw.v * 0.7, s.roll.v * 0.7, 0, L * 0.50, Math.max(0, L) * 0.10); turn('tag', s.tag.v - 1.32 + Math.max(0, L) * 1.6, 0, s.tag.v * 0.4, 0, 0.13, 0.10);
    const fl = -s.lift.d * 0.10 + s.pitch.d * 0.05; for (const [k, q] of [['l', 1], ['r', -1]]) { const e = s.ear.v, sway = -s.yaw.d * 0.08; turn(`ear_${k}_1`, fl * 0.6 - 0.12 * e, 0, q * (0.16 * e + fl * 0.7) + sway); turn(`ear_${k}_2`, fl * 1.2, 0, q * (0.20 * e + fl * 1.3) + sway * 1.6); const b = s.brow.v; turn(`brow_${k}`, 0, 0, q * 0.30 * b, q * -0.018 * b, -0.022 * b, 0.016 * b); }
    // ── 눈동자: 쫓는 발 밑을 봄 ──
    B.head.updateWorldMatrix(true, false); let gx = 0, gy = 0; if (tgt) { v0.set(tgt.x, 0.2, -tgt.y); g.worldToLocal(v0); const hx = v0.x, hz = v0.z - 1.7, hy = v0.y - 1.95 + DROP; gx = clamp(Math.atan2(hx, hz) - s.yaw.v, -0.34, 0.34); gy = clamp(-Math.atan2(hy, Math.hypot(hx, hz)) - 0.30, -0.12, 0.26); } s.gx.to(gx, dt, 16, 0.9); s.gy.to(gy, dt, 16, 0.9); for (const k of 'lr') turn(`eye_${k}`, s.gy.v, s.gx.v, 0);
    // ── 앞발 ──
    for (const p of side) {
      const q = paws.find((o) => o.k === p.i), r = rest[p.i]; let x = r[0], y = r[1], h = 0, tip = 0, big = 1.22, sq = 1, fast = 10, zeta = 0.8;
      if (q && hunt) {
        x = q.x; y = q.y; big = 1.6; if (mode === 'hunt') { h = 1.35 * smooth(u / 0.45) + 0.05 * Math.sin(T * 3.2 + p.i * 2); tip = -0.75 * smooth((u - 0.1) / 0.4); }
        else { const z = u / D.AIM; if (z < 0.76) { h = 1.35 + 0.55 * smooth(z / 0.55); tip = -0.75 - 0.6 * smooth(z / 0.55); } else { const d = (z - 0.76) / 0.24; h = 1.9 * (1 - d * d); tip = lerp(-1.35, 0.06, smooth(d * 1.2)); sq = 1 + 0.22 * d; fast = 60; } }
      } else if (q && back) { const z = clamp01((u - 0.36) / 0.54), e = smooth(z); x = lerp(q.x, r[0], e); y = lerp(q.y, r[1], e); h = 0.42 * Math.sin(z * Math.PI); tip = -0.35 * Math.sin(z * Math.PI); big = lerp(1.6, 1.22, e); sq = u < 0.09 ? 0.58 : 1; fast = u < 0.12 ? 60 : 16; zeta = u < 0.12 ? 1 : 0.5; } else if (mode === 'sleep') { h = 0; }
      const drop = mode === 'aim' && u / D.AIM > 0.76; p.x = x; p.y = y; if (drop || (back && q)) { p.h.v = h; p.h.d = 0; } else p.h.to(h, dt, 16, 0.9); p.tip.to(tip, dt, drop || back ? 40 : 12, 0.85); p.big.to(big, dt, 10, 0.75); p.sq.to(sq, dt, fast, zeta);
      const b = p.big.v, sy = clamp(p.sq.v, 0.5, 1.35), sx = 1 / Math.sqrt(sy), H = Math.max(0, p.h.v), up = clamp01(H / 1.35);
      q1.setFromEuler(eu.set(p.tip.v, p.s * 0.22 * (1 - up) + (x - r[0]) * 0.10, 0, 'YXZ'));                                   // 발의 방향: 쉴 때 살짝 바깥, 들면 발바닥이 보이게
      v1.set(p.off.x * b * sx, p.off.y * b * sy, p.off.z * b * sx).applyQuaternion(q1).add(v2.set(x, H, z0 - y));              // 손목 자리
      const E = R['elbow_' + p.k].p, far = v2.distanceTo(E), P0 = v3.copy(E).add(v0.set(p.s * 0.07, 0.42 * up, 0.10 + 0.12 * up)); turn('arm_' + p.k, -0.12 * up, 0, 0, p.s * 0.03, 0.20 * up + DROP * 0.35, 0.05); q2.identity(); put('elbow_' + p.k, P0, q2.setFromAxisAngle(X, -0.45 * up));
      // 팔: 팔꿈치 → 손목을 잇는 휜 길
      const a = P0.clone(), e = v1.clone(), d = e.distanceTo(a), t0 = Z.clone().applyQuaternion(q2), c1 = a.clone().addScaledVector(t0, d * 0.38), t1 = Z.clone().applyQuaternion(q1), c2 = e.clone().addScaledVector(t1, -d * 0.30); c2.y = Math.max(c2.y, 0.24 * lerp(1, 1.3, up)); c1.y = Math.max(c1.y, 0.24);
      const at = (t, o) => { const m = 1 - t; return o.set(0, 0, 0).addScaledVector(a, m * m * m).addScaledVector(c1, 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(e, t * t * t); }, dv = (t, o) => { const m = 1 - t; return o.set(0, 0, 0).addScaledVector(a, -3 * m * m).addScaledVector(c1, 3 * m * m - 6 * m * t).addScaledVector(c2, 6 * m * t - 3 * t * t).addScaledVector(e, 3 * t * t); }, thin = lerp(1, 0.9, clamp01((far - 1.2) / 2.4));
      for (let j = 0; j < SEG; j++) { const t = j / SEG, pp = at(t, v0.clone()), tv = dv(t, V(0, 0, 0)), l = tv.length() / SEG; q2.setFromUnitVectors(Z, tv.normalize()); put(`fore_${p.k}_${j}`, pp, q2, clamp(l / p.len, 0.2, 60), lerp(1, lerp(thin, b * 0.86, t * t), t)); }
      put('paw_' + p.k, e, q1, 1, 1); { const w = B['paw_' + p.k].scale.setScalar(b * sx); w[p.tall] = b * sy; }
    }
  }
  return { g, mesh, update, nose, side, s, B };
}
