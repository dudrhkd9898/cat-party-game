// 고양이 발 발판(2026-12-23): 벽 구멍에서 나온 통통한 발. 밟으면 말랑하게 눌리고, 낮은데 비싼 칸은 발을 거두듯 쏙 들어가 발가락 끝만 남는다.
// 모델 public/paw/paw.glb ← tools/paw/make_paw.py. 자세는 모두 "지난 시간 → 모습" 함수. 지역 좌표: 벽 = z 0, 나오는 쪽 = +z, 서는 높이 = y 0
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const PAW = { Wide: { len: 0.44, half: 0.28 }, Small: { len: 0.37, half: 0.20 }, tip: 0.10 };          // tip = 들어갔을 때 남는 길이(m)
export const RIM = { plain: '#7a58a6', crown: '#ffc52e', box: '#ff8a3c', gear: '#3f9fe0' };                    // 구멍 테두리 색 = 칸 종류
/** 밟힌 뒤 s 초: 푹 눌렸다가 출렁이며 돌아옴(1 = 가장 눌림) */
export const pressAt = (s) => (s < 0 ? 0 : s < 0.07 ? ss(0, 0.07, s) : Math.exp(-5.5 * (s - 0.07)) * Math.cos(19 * (s - 0.07)));
/** 들어가기 시작하고 s 초: 앞으로 살짝 내밀었다가 쏙(0 = 나와 있음, 1 = 들어감) */
export const pullAt = (s) => (s <= 0 ? 0 : s < 0.16 ? -0.16 * ss(0, 0.16, s) : s < 0.29 ? -0.16 + 1.24 * ((s - 0.16) / 0.13) ** 2 : 1 + 0.08 * Math.exp(-14 * (s - 0.29)) * Math.cos(38 * (s - 0.29)));
/** 다시 나오기 시작하고 s 초: 쭉 밀고 나와 지나쳤다가 멈춤 */
export const pushAt = (s) => (s <= 0 ? 1 : s < 0.24 ? 1 - 1.1 * ss(0, 0.24, s) : -0.1 * Math.exp(-7 * (s - 0.24)) * Math.cos(20 * (s - 0.24)));

let once = null;
export const loadPaw = (url = window.PAW_GLB || './paw/paw.glb') => (once ||= loadGLB(url).then((g) => { const o = {}; for (const s of ['Wide', 'Small']) for (const k of ['Paw', 'Rim', 'Band', 'Hole']) o[s + k] = g.scene.getObjectByName(s + k).geometry; return o; }).catch((e) => { once = null; throw e; }));

/** geo = loadPaw() 결과, mat(색) = 점 색에 그 색을 곱하는 재질. 반환 {group, pose({pull, press, breathe}), top(앞뒤 z) = 그 자리의 윗면 높이} */
export function createPaw(geo, mat, { size = 'Wide', kind = 'plain' } = {}) {
  const P = PAW[size], group = new THREE.Group(), arm = new THREE.Group(), mk = (g, c) => { const m = new THREE.Mesh(g, mat(c)); m.castShadow = m.receiveShadow = true; return m; };
  arm.add(mk(geo[size + 'Paw'], '#ffffff')); group.add(mk(geo[size + 'Rim'], RIM[kind]), mk(geo[size + 'Band'], '#ffffff'), mk(geo[size + 'Hole'], '#ffffff'), arm);
  let now = { pull: 0, press: 0 };
  function pose({ pull = 0, press = 0, breathe = 0 } = {}) {
    now = { pull, press }; const fast = cl(Math.abs(pull) < 0.98 && pull > 0.02 ? 1 : 0) * 0.06;                // 빨려 들어가는 동안 가늘고 길게
    arm.position.set(0, -0.045 * press, -pull * (P.len - PAW.tip) + 0.006 * breathe); arm.rotation.x = 0.13 * press; arm.scale.set(1 + 0.07 * press - fast, 1 - 0.16 * press - fast, 1 + 0.05 * press + fast);
  }
  const top = (z) => -0.045 * now.press - Math.sin(0.13 * now.press) * z;
  pose(); return { group, pose, top, size, len: P.len, get out() { return P.len - now.pull * (P.len - PAW.tip); } };
}
