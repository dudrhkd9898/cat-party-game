// 발판(2026-12-23): round = v1 캣워커를 둥글게(널 두 장·받침·등판, 원통) / paw = 사용자가 만든 발바닥 + 같은 받침·등판. 밟으면 눌림. 가까운데 비싼 칸: 벽 = 벽 속으로 들어감 / 땅 = 다리(기둥)가 쑥 자라 위로 솟았다가 고양이를 태우고 내려옴.
// 모델 public/foothold/foothold.glb ← tools/foothold/make_foothold.py. 자세는 모두 "지난 시간 → 모습" 함수. 지역 좌표: 벽 = z 0, 나오는 쪽 = +z, 서는 높이 = y 0
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

const cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const TIP = 0.10, TINT = { plain: '#7a58a6', crown: '#ffc52e', box: '#ff8a3c', gear: '#4aa6e4' };      // 들어갔을 때 남는 길이(m) · 등판 색 = 칸 종류
const HIGH = 0.85;      // 땅 발판이 솟았을 때 땅에서 윗면까지(m). 고양이 키 0.55 보다 높아 매달려 올라야 함
const WALL = { round: { Wide: { len: 0.37, stand: 0.20 }, Small: { len: 0.30, stand: 0.17 }, Peg: { len: 0.38, stand: 0.24 } }, paw: { Wide: { len: 0.45, stand: 0.24, th: 0.133 }, Small: { len: 0.34, stand: 0.18, th: 0.099 } } };
const LAND = { round: { Wide: ['GWideBoard', 0.15], Small: ['GSmallBoard', 0.22], Peg: ['GStump', 0.36] }, paw: { Wide: ['GPawStump', 0.35] } };        // 모델 · 서는 높이
/** 밟힌 뒤 s 초: 푹 눌렸다가 출렁이며 돌아옴(1 = 가장 눌림) */
export const pressAt = (s) => (s < 0 ? 0 : s < 0.07 ? ss(0, 0.07, s) : Math.exp(-5.5 * (s - 0.07)) * Math.cos(19 * (s - 0.07)));
/** 들어가기 시작하고 s 초: 앞으로 살짝 내밀었다가 쏙(0 = 나와 있음, 1 = 들어감) */
export const pullAt = (s) => (s <= 0 ? 0 : s < 0.16 ? -0.16 * ss(0, 0.16, s) : s < 0.29 ? -0.16 + 1.24 * ((s - 0.16) / 0.13) ** 2 : 1 + 0.08 * Math.exp(-14 * (s - 0.29)) * Math.cos(38 * (s - 0.29)));
/** 다시 나오기 시작하고 s 초: 쭉 밀고 나와 지나쳤다가 멈춤 */
export const pushAt = (s) => (s <= 0 ? 1 : s < 0.24 ? 1 - 1.1 * ss(0, 0.24, s) : -0.1 * Math.exp(-7 * (s - 0.24)) * Math.cos(20 * (s - 0.24)));

let once = null;
export const loadFootholds = (url = window.FOOTHOLD_GLB || './foothold/foothold.glb') => (once ||= loadGLB(url).then((g) => { const o = {}; g.scene.traverse((m) => { if (m.isMesh) o[m.name] = m.geometry; }); return o; }).catch((e) => { once = null; throw e; }));

/** 땅: 고양이를 태우고 내려오기 시작하고 s 초(1 = 솟아 있음, 0 = 원래 높이) */
export const lowerAt = (s) => (s < 0.5 ? 1 - ss(0, 0.5, s) : -0.05 * Math.exp(-7 * (s - 0.5)) * Math.sin(17 * (s - 0.5)));

/** geo = loadFootholds() 결과, mat(색) = 점 색에 그 색을 곱하는 재질. 반환 {group, pose({pull, press, breathe}), top(앞뒤 z) = 그 자리의 윗면 높이, stand = 고양이가 서는 앞뒤 자리, ground = 땅에서 서는 높이(벽이면 0)} */
export function createFoothold(geo, mat, { style = 'round', size = 'Wide', kind = 'plain', ground = false } = {}) {
  const paw = style === 'paw', W = WALL[style][size], [gm, gh] = ground ? LAND[style][size] || LAND[style].Wide : [null, 0], group = new THREE.Group(), arm = new THREE.Group(), soft = new THREE.Group(), th = paw ? (ground ? 0.133 : W.th) : 0;
  const mk = (to, n, c = '#ffffff', y = 0) => { const m = new THREE.Mesh(geo[n], mat(c)); m.castShadow = m.receiveShadow = true; m.position.y = y; to.add(m); return m; };
  group.add(arm); arm.add(soft);
  let legs = null;
  if (ground) { const m = mk(arm, gm, '#ffffff', -gh), g = (m.geometry = m.geometry.clone()).attributes.position, y0 = Float32Array.from({ length: g.count }, (_, i) => g.getY(i)); m.frustumCulled = false; let was = 0; legs = (up) => { if (up === was) return; was = up; for (let i = 0; i < y0.length; i++) if (y0[i] < 0.06) g.setY(i, y0[i] - up); g.needsUpdate = true; }; if (paw) mk(soft, 'GPaw'); }
  else { mk(group, size + 'Plate', TINT[kind]); if (paw) { mk(arm, size + 'Brace', '#ffffff', -0.045); mk(soft, size + 'Paw'); } else mk(arm, size + 'Board'); }
  const SQ = paw ? 0.34 : 0, DIP = paw ? 0.006 : 0.016, BEND = ground ? 0 : 0.055; let now = 0, rise = 0;
  function pose({ pull = 0, press = 0 } = {}) {
    now = press; rise = ground ? Math.max(-0.05, (HIGH - gh) * pull) : 0; legs?.(rise); const k = 1 - SQ * press;
    soft.scale.set(1 + 0.08 * press * !!paw, k, 1 + 0.06 * press * !!paw); soft.position.y = -th * (1 - k);          // 발바닥은 아래쪽을 두고 윗면만 눌림
    const kz = ground ? 1 : 1 - cl(pull) * (1 - (TIP + 0.10) / W.len); arm.scale.z = kz;                           // 들어갈 때 길이를 줄여 등판·벽 뒤로 삐져나오지 않게
    arm.position.set(0, rise - DIP * press, ground ? 0 : W.len - pull * (W.len - TIP) - kz * W.len); arm.rotation.x = BEND * press;
  }
  pose(); return { group, pose, size, ground: gh, stand: ground ? 0.02 : W.stand, grab: -0.03, edge: ground ? (paw ? 0.17 : size === 'Peg' ? 0.15 : 0.17) : 0.12, top: (z) => rise - (th * SQ + DIP) * now - Math.sin(BEND * now) * z };
}
