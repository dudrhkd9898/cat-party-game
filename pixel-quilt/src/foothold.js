// 발판 두 가지 비교(2026-12-23): wood = 둥근 꿀색 판 + 방석 + 고양이 얼굴 등판 / mush = 귀 달린 버섯. 밟으면 말랑, 낮은데 비싼 칸은 벽(땅) 속으로 들어감.
// 모델 public/foothold/foothold.glb ← tools/foothold/make_foothold.py. 자세는 모두 "지난 시간 → 모습" 함수. 지역 좌표: 벽 = z 0, 나오는 쪽 = +z, 서는 높이 = y 0
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const FOOT = { Wide: 0.44, Small: 0.38, tip: 0.10, ground: 0.37 };      // 나온 길이 · 들어갔을 때 남는 길이 · 땅 발판의 높이(m)
export const TINT = { wood: { plain: '#fff0d2', crown: '#ffc52e', box: '#ff8a3c', gear: '#4aa6e4' }, mush: { plain: '#ff7d6b', crown: '#ffd02e', box: '#ff9436', gear: '#4fb0f0' } };   // 칸 종류 = 방석 색 / 갓 색 (나무는 등판도 같은 색, 보통 칸만 보라)
/** 밟힌 뒤 s 초: 푹 눌렸다가 출렁이며 돌아옴(1 = 가장 눌림) */
export const pressAt = (s) => (s < 0 ? 0 : s < 0.07 ? ss(0, 0.07, s) : Math.exp(-5.5 * (s - 0.07)) * Math.cos(19 * (s - 0.07)));
/** 들어가기 시작하고 s 초: 앞으로 살짝 내밀었다가 쏙(0 = 나와 있음, 1 = 들어감) */
export const pullAt = (s) => (s <= 0 ? 0 : s < 0.16 ? -0.16 * ss(0, 0.16, s) : s < 0.29 ? -0.16 + 1.24 * ((s - 0.16) / 0.13) ** 2 : 1 + 0.08 * Math.exp(-14 * (s - 0.29)) * Math.cos(38 * (s - 0.29)));
/** 다시 나오기 시작하고 s 초: 쭉 밀고 나와 지나쳤다가 멈춤 */
export const pushAt = (s) => (s <= 0 ? 1 : s < 0.24 ? 1 - 1.1 * ss(0, 0.24, s) : -0.1 * Math.exp(-7 * (s - 0.24)) * Math.cos(20 * (s - 0.24)));

let once = null;
export const loadFootholds = (url = window.FOOTHOLD_GLB || './foothold/foothold.glb') => (once ||= loadGLB(url).then((g) => { const o = {}; g.scene.traverse((m) => { if (m.isMesh) o[m.name] = m.geometry; }); return o; }).catch((e) => { once = null; throw e; }));

/** geo = loadFootholds() 결과, mat(색) = 점 색에 그 색을 곱하는 재질. 반환 {group, pose({pull, press, breathe}), top(앞뒤 z) = 그 자리의 윗면 높이, grab = 들어갔을 때 끝을 잡는 높이} */
export function createFoothold(geo, mat, { style = 'wood', size = 'Wide', kind = 'plain', ground = false } = {}) {
  const L = FOOT[size], mush = style === 'mush', tip = FOOT.tip + (mush ? 0.07 : 0), group = new THREE.Group(), arm = new THREE.Group(), soft = new THREE.Group(), mid = L / 2 + 0.01;
  const mk = (to, n, c = '#ffffff', z = 0) => { const m = new THREE.Mesh(geo[n], mat(c)); m.castShadow = m.receiveShadow = true; m.position.z = z; to.add(m); return m; }, back = ground ? -mid : 0, tint = TINT[style][kind];
  group.add(arm); arm.add(soft);
  if (mush) { mk(soft, size + 'Cap', tint, back); mk(arm, ground ? 'StemG' : size + 'Stem', '#ffffff', back); if (ground) mk(group, 'MossG'); else mk(group, size + 'Moss'); }
  else { mk(arm, ground ? 'PlankG' : size + 'Plank'); mk(soft, size + 'Cushion', tint, back); if (ground) { mk(arm, 'Post'); mk(group, 'Foot'); } else { mk(group, size + 'Mount', kind === 'plain' ? '#7a58a6' : tint); mk(group, size + 'Band'); } }
  const H = mush ? 0.125 : 0.055, SQ = mush ? 0.34 : 0.45, DIP = mush ? 0.012 : 0.008;                          // 말랑한 부분의 두께 · 눌리는 몫 · 전체가 내려앉는 깊이
  let now = 0, sink = 0;
  function pose({ pull = 0, press = 0, breathe = 0 } = {}) {
    now = press; sink = ground ? 0.25 * pull : 0; const k = 1 - SQ * press, slip = cl(pull);
    soft.scale.set(1 + (mush ? 0.10 : 0) * press, k, 1 + (mush ? 0.08 : 0) * press); soft.position.set(0, -H * (1 - k), ground ? 0 : -mid * (soft.scale.z - 1));   // 아래쪽은 제자리에 두고 윗면만 내려감
    if (ground) { arm.position.set(0, -sink - DIP * press, 0); arm.rotation.x = 0; return; }
    const w = 1 - (mush ? 0.18 : 0) * slip; arm.scale.set(w, w, 1); arm.position.set(0, -DIP * press - (mush ? 0.06 : 0) * slip, -pull * (L - tip) + (mush ? 0.003 * breathe : 0)); arm.rotation.x = (mush ? 0.07 : 0.05) * press;
  }
  pose(); return { group, pose, size, len: L, ground, grab: mush ? -0.10 : -0.05, top: (z) => -sink - (H * SQ + DIP) * now - Math.sin((ground ? 0 : 0.05) * now) * z };
}
