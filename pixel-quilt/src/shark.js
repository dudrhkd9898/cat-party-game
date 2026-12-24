// 상어(바다 뗏목, 2026-12-24): 사용자가 다듬은 모델에 뼈대를 넣음. 원본 art/creatures/shark-rig.blend, 고친 뒤 게임 파일로 바꾸기 tools/creatures/shark/export.py
// 동작 파일 둘(swim 헤엄 0.9초 되풀이, bite 물기 0.45초: 0 = 콱 다문 순간)을 겹치고, 도는 쪽으로 몸이 휘는 것은 여기서 더함
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
/** 게임에서의 길이(m). 모델은 1m, 앞이 +Z → 게임은 앞이 +X */
const LONG = 1.12, BITE = 0.45;
// 도는 쪽으로 휘는 몫(마디마다, 1/m 굽이에 곱함): 머리는 도는 쪽으로, 꼬리는 지나온 길 쪽으로
const BEND = { Head: 0.24, Spine1: -0.14, Spine2: -0.12, Tail: -0.12, TailFin: -0.16 };
export async function loadShark(mat, base = window.PROPS_BASE || './props/') {
  const g = await loadGLB(window.PROPS_SHARK || `${base}shark.glb`), model = g.scene, group = new THREE.Group(), clip = Object.fromEntries(g.animations.map((c) => [c.name, c])), mixer = new THREE.AnimationMixer(model);
  model.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); model.rotation.y = Math.PI / 2; model.scale.setScalar(LONG); group.add(model); group.updateMatrixWorld(true);
  for (const c of g.animations) c.tracks = c.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'Root.position');      // 늘 같은 값인 크기·자리는 섞지 않음
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), bones = Object.entries(BEND).map(([n, k]) => { const b = model.getObjectByName(n); return { b, k, ax: up.clone().applyQuaternion(b.getWorldQuaternion(q).invert()), q0: b.quaternion.clone() }; });
  // 물기는 기본 자세와의 차이만 헤엄 위에 더함. 파일을 줄이며 같은 값은 한자리를 나눠 쓰므로, 복사한 것을 고쳐야 헤엄이 안 망가짐
  const swim = mixer.clipAction(clip.swim), bite = mixer.clipAction(THREE.AnimationUtils.makeClipAdditive(clip.bite.clone(), 0, clip.rest, 40)); swim.play(); bite.play(); bite.timeScale = 0; bite.setEffectiveWeight(0); mixer.update(0);
  let bend = 0, fast = 1, bw = 0;
  return { group, mixer,
    /** speed 헤엄치는 빠르기 m/s, turn 도는 빠르기 rad/s(위에서 보아 왼쪽 +), chew 콱 무는 순간부터 잰 초(물기 전에는 음수, 안 물면 null) */
    update(dt, { speed = 1, turn = 0, chew = null }) {
      const k = 1 - Math.exp(-6 * dt); fast += (speed - fast) * k; bend += (Math.max(-1.9, Math.min(1.9, turn / Math.max(0.45, fast))) - bend) * k;
      swim.timeScale = Math.min(2.3, 0.55 + 0.75 * fast); swim.setEffectiveWeight(Math.min(1, 0.55 + 0.4 * fast));
      const on = chew != null && chew > -BITE * 0.65; bw += Math.max(-dt / 0.25, Math.min(dt / 0.14, (on ? 1 : 0) - bw)); bite.setEffectiveWeight(bw); if (chew != null) bite.time = ((chew % BITE) + BITE) % BITE;
      for (const x of bones) x.b.quaternion.copy(x.q0);      // 섞는 쪽은 값이 그대로면 다시 쓰지 않으므로, 지난번에 더한 휨을 먼저 되돌림
      mixer.update(dt); for (const x of bones) { x.q0.copy(x.b.quaternion); x.b.rotateOnAxis(x.ax, x.k * bend); }
    } };
}
