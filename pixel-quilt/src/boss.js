// 생선가게 주인 고양이(2026-12-24, 사용자 그림 art/reference/fish-boss-sheet-2026-12-24.png): 불독 자리에 들어옴. 원본 art/creatures/fish-boss.blend, 고친 뒤 게임 파일로 바꾸기 tools/creatures/boss/export.py.
// 모델·뼈대(게임 뼈 28개 + 얼굴 뼈 12개)·동작 다섯 가지가 props/boss.glb, 색 그림이 props/boss.jpg. 빛과 재질은 다른 소품과 같은 찰흙(props.js) + 색 그림.
// 동작: idle(손질대에 앞발을 얹고 두 기계를 번갈아 째려봄, 되풀이) · good_l/r(무표정하게 만세) · bad_l/r(손질대를 쾅 치며 호통). l = 화면 오른쪽 기계 쪽, r = 왼쪽
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { propMaterial } from './props.js';
import { sfx } from './sfx.js';
/** 'bad' 동작에서 앞발이 손질대를 때리는 순간(초). anim.py 의 H 와 같아야 함 */
export const BOSS_HIT = 0.6;
/** 모델의 키(기본 자세). 게임에서 키를 정할 때 나눔 */
export const BOSS_TALL = 1.236;
export async function loadBoss(U, base = window.PROPS_BASE || './props/') {
  const [g, map] = await Promise.all([loadGLB(window.PROPS_BOSS || `${base}boss.glb`), new THREE.TextureLoader().loadAsync(window.PROPS_BOSS_MAP || `${base}boss.jpg`)]);
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mat = propMaterial(U); mat.map = map;
  const group = g.scene, mixer = new THREE.AnimationMixer(group), act = {}; group.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  // 반응 동작은 둘씩: 같은 일이 잇달아 나도 앞 동작에서 부드럽게 넘어감. w = 지금 섞는 무게, to = 갈 무게, s = 걸리는 초
  const all = [], add = (c, k) => { const a = mixer.clipAction(k ? c.clone() : c), x = { a, w: 0, to: 0, s: 0.12 }; if (c.name !== 'idle') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } all.push(x); return x; };
  for (const c of g.animations) act[c.name] = c.name === 'idle' ? [add(c, 0)] : [add(c, 0), add(c, 1)]; const idle = act.idle[0]; idle.a.play(); idle.w = idle.to = 1; let cur = null, hit = 9;
  mixer.addEventListener('finished', (e) => { if (cur && e.action === cur.a) { cur.to = 0; idle.to = 1; cur.s = idle.s = 0.35; cur = null; } });
  return { group, act, mixer,
    /** 일이 난 쪽(팀 0 = 화면 왼쪽 기계, 1 = 오른쪽)을 봄. good = 생선을 넣음(만세), 아니면 손질대를 쾅 */
    see(team, good) { const L = act[(good ? 'good_' : 'bad_') + (team ? 'l' : 'r')], x = L.find((q) => q !== cur && q.w < 0.02) || L.find((q) => q !== cur); for (const q of all) { q.to = 0; q.s = 0.12; } x.to = 1; x.a.reset().play(); cur = x; hit = good ? 9 : 0; if (!good) sfx('hit-hard', { v: 0.8, d: BOSS_HIT }); },      // 목소리(만세·호통)는 넣지 않음(2026-12-25 사용자)
    /** 손질대를 때린 뒤 지난 시간(초). 도마 위 생선이 튀는 데 씀 */
    get since() { return hit - BOSS_HIT; },
    update(dt) { hit += dt; let W = 0; for (const x of all) { x.w += Math.max(-dt / x.s, Math.min(dt / x.s, x.to - x.w)); W += x.w; } for (const x of all) { x.a.setEffectiveWeight(x.w / (W || 1)); if (!x.w && !x.to && x !== idle) x.a.stop(); } mixer.update(dt); } };
}
