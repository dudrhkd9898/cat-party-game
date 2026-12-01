// 바위 암벽 배경 (2026-12-02, 펠트·퀼트 대신 진짜 암벽등반으로)
// 픽셀 스프라이트로 그릴 때 보기 좋게: 각진 면(면마다 한 색), 높이에 따라 바뀌는 바위 색, 발판 위에만 이끼나 눈.
//  - granite (A): 회색 화강암 + 초록 이끼. 아래는 이끼 낀 어두운 바위 → 가운데 회색 → 위로 갈수록 밝은 바위
//  - snow (C): 푸른빛 바위 + 눈. 위로 갈수록 눈이 많아짐, 발판 끝에 고드름
import * as THREE from 'three';
import { noise } from './from-quilt/noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.12;
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export const THEMES = {
  granite: {
    name: '바위 A: 화강암 + 이끼',
    sky: ['#7fb6e6', '#bcdcf0', '#f4e9cf'],          // 위 → 아래(지평선)
    far: ['#93a9c4', '#b5c6d6'],                    // 먼 산 두 겹
    bands: [[-1, '#5c6656'], [0.6, '#7d8079'], [2.2, '#9a9a94'], [3.6, '#c4beb2']],   // 높이별 바위 색
    crack: '#4a4c4f',
    top: '#6f9a4a', top2: '#9bbf5e',               // 발판 위: 이끼
    side: '#8a8b86',
    dust: ['#cfc6b4', '#b8ae9a', '#e3dccd'],
    hemi: ['#c9c2ff', '#8f8a70'], key: '#fff1de',
  },
  snow: {
    name: '바위 C: 푸른 바위 + 눈',
    sky: ['#5f8fd0', '#a9c6ea', '#e9f1fb'],
    far: ['#9fb3d4', '#c7d5ea'],
    bands: [[-1, '#4d5a72'], [0.8, '#66748d'], [2.2, '#7f8ca3'], [3.6, '#a4b0c4']],
    crack: '#38415a',
    top: '#f4f7fb', top2: '#dfe8f4',               // 발판 위: 눈
    side: '#6d7a92',
    dust: ['#ffffff', '#e8eff8', '#d5e1ef'],
    hemi: ['#b9c8ff', '#7d8aa8'], key: '#fff6ec',
  },
};

function bandColor(T, y, out) {
  const b = T.bands;
  for (let i = b.length - 1; i >= 0; i--) {
    if (y >= b[i][0]) {
      const n = b[i + 1];
      if (!n) return out.set(b[i][1]);
      return out.set(b[i][1]).lerp(C(n[1]), sstep(b[i][0], n[0], y));
    }
  }
  return out.set(b[0][1]);
}

/** 면마다 한 색(각진 바위). 정점 색을 면 단위로 칠하려고 인덱스 없는 도형으로 바꾼다 */
function facetColor(geo, colorOf) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const P = g.getAttribute('position'), cols = new Float32Array(P.count * 3);
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0), ctr = V(0, 0, 0), col = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    ctr.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    colorOf(ctr, n, col, i / 3);
    for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = col.r; cols[(i + k) * 3 + 1] = col.g; cols[(i + k) * 3 + 2] = col.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

const rockMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 });

/** 하늘: 세로 그라디언트 그림 한 장 */
function skyTexture(T) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(0.55, T.sky[1]); gr.addColorStop(1, T.sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * 절벽 벽: 바위 덩어리(슬랩)를 엇갈린 줄로 쌓는다. 덩어리마다 따로라서 픽셀 화면에서 덩어리 사이에 1px 선이 생겨
 * 손으로 찍은 바위 타일처럼 보인다. 뒤에는 어두운 틈 판. 맨 윗줄은 들쭉날쭉하게 끊겨서 하늘과 먼 산이 보인다.
 */
function buildWall(T) {
  const grp = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.2), new THREE.MeshStandardMaterial({ color: T.crack, roughness: 1 }));
  back.position.set(-0.5, 0.4, -1.75);
  grp.add(back);
  const mat = rockMat();
  let id = 0;
  const rowH = 0.62;
  for (let r = 0; r < 8; r++) {
    const y0 = -1.4 + r * rowH;
    let x = -13.5 + (r % 2) * 0.55 + rnd(r, 2) * 0.4;
    while (x < 12.5) {
      x -= 0.08;   // 살짝 겹치게 (틈이 너무 넓지 않게)
      const w = 0.7 + rnd(id, 5) * 1.3, h = rowH * (0.8 + rnd(id, 6) * 0.6);
      const top = y0 + h;
      // 맨 위 두 줄은 들쭉날쭉하게 비워서 하늘이 보이게
      const limit = 2.95 + fbm(x * 0.35, 4.1) * 0.9;
      if (top > limit + 0.25) { x += w; id++; continue; }
      const geo = new THREE.BoxGeometry(w, h, 0.6, 4, 3, 2);
      const P = geo.getAttribute('position');
      for (let i = 0; i < P.count; i++) {
        let px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
        const front = pz > 0;
        // 모서리를 둥글게 깎고 앞면을 울퉁불퉁하게
        const ex = Math.abs(px) / (w / 2), ey = Math.abs(py) / (h / 2);
        const corner = Math.max(0, ex + ey - 1.35);
        pz -= corner * 0.35;
        if (front) pz += fbm((px + x) * 1.3, (py + y0) * 1.3 + id) * 0.2 + (py / h) * (rnd(id, 12) - 0.5) * 0.3;
        px *= 0.96; py *= 0.94;
        P.setXYZ(i, px + noise(py * 3 + id, pz * 3) * 0.03, py + noise(px * 3, id) * 0.03, pz);
      }
      const g = facetColor(geo, (ctr, n, col, f) => {
        const wy = ctr.y + y0 + h / 2;
        bandColor(T, wy, col);
        col.multiplyScalar(0.86 + 0.22 * rnd(id, 9));                                   // 덩어리마다 살짝 다른 톤
        const up = sstep(0.45, 0.8, n.y);
        if (T === THEMES.granite) col.lerp(C(wy < 1.2 ? T.top : T.top2), up * (wy < 2.6 ? 0.85 : 0.3));
        else col.lerp(C(T.top), up * sstep(-0.5, 1.5, wy));
        if (n.y < -0.4) col.lerp(C(T.crack), 0.4);
        col.multiplyScalar(0.95 + 0.08 * rnd(f, id));
      });
      const m = new THREE.Mesh(g, mat);
      m.position.set(x + w / 2, y0 + h / 2 + (rnd(id, 13) - 0.5) * 0.16, -1.35 + (rnd(id, 7) - 0.5) * 0.3);
      m.rotation.set((rnd(id, 14) - 0.5) * 0.3, (rnd(id, 15) - 0.5) * 0.25, (rnd(id, 16) - 0.5) * 0.22);   // 삐뚤빼뚤 (벽돌처럼 안 보이게)
      m.receiveShadow = true;
      grp.add(m);
      x += w; id++;
    }
  }
  return grp;
}

/** 바위 턱 발판: 윗면은 평평(걷는 곳), 옆과 아래는 울퉁불퉁하게 깎이고 아래로 좁아짐 */
function buildLedge(T, L, seed) {
  const h = 0.55, d = 1.9;
  const geo = new THREE.BoxGeometry(L.w, h, d, Math.max(6, Math.round(L.w * 5)), 4, 8);
  const P = geo.getAttribute('position');
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const t = (y + h / 2) / h;                       // 0 아래 ~ 1 위
    const topFace = y > h / 2 - 1e-4;
    const k = 0.78 + 0.22 * t;                        // 아래로 갈수록 좁아짐
    x *= k; z = z * k + (1 - k) * -0.4;
    if (!topFace) {
      x += noise(y * 3 + seed, z * 3) * 0.07;
      z += noise(x * 3, y * 3 + seed) * 0.08;
      y += noise(x * 2.5 + seed, z * 2.5) * 0.06 * (1 - t);
    } else y += noise(x * 3 + seed, z * 3) * 0.008;
    P.setXYZ(i, x, y, z);
  }
  const g = facetColor(geo, (ctr, n, col, f) => {
    bandColor(T, L.y + ctr.y, col);
    col.lerp(C(T.side), 0.35);
    if (n.y > 0.7) col.set(rnd(f, seed) > 0.5 ? T.top : T.top2);                 // 윗면: 이끼나 눈
    else if (n.y > 0.25) col.lerp(C(T.top), 0.5);                                 // 윗면 가장자리
    if (n.y < -0.3) col.lerp(C(T.crack), 0.45);                                   // 아랫면은 그늘
    col.multiplyScalar(0.93 + 0.14 * rnd(f, seed + 5));
  });
  const m = new THREE.Mesh(g, rockMat());
  m.castShadow = m.receiveShadow = true;
  m.position.set(L.x, L.y - h / 2, -0.15);
  return m;
}

/** 소품: A는 이끼 덩이·작은 꽃·돌멩이, C는 눈 덮개·고드름 */
function buildProps(T, LEDGES) {
  const grp = new THREE.Group();
  const mat = (h) => new THREE.MeshStandardMaterial({ color: h, flatShading: true, roughness: 1 });
  const ico = new THREE.IcosahedronGeometry(1, 0);
  LEDGES.forEach((L, li) => {
    const n = Math.round(L.w * 2.2);
    for (let i = 0; i < n; i++) {
      const x = L.left + 0.15 + rnd(i, li + 11) * (L.w - 0.3);
      const z = -0.9 + rnd(i, li + 21) * 0.35;                 // 벽 쪽 뒷부분에만 (고양이가 걷는 앞쪽은 비움)
      if (T === THEMES.granite) {
        const clump = new THREE.Mesh(ico, mat(rnd(i, li) > 0.5 ? '#5f8a3f' : '#7aa24c'));
        const s = 0.06 + rnd(i, li + 3) * 0.08;
        clump.scale.set(s * 1.4, s * 0.7, s); clump.position.set(x, L.y + s * 0.3, z); grp.add(clump);
        if (rnd(i, li + 9) > 0.55) {
          const fl = new THREE.Mesh(ico, mat(rnd(i, li + 4) > 0.5 ? '#f3efe1' : '#f2cf4a'));
          fl.scale.setScalar(0.025); fl.position.set(x + 0.05, L.y + s * 0.8 + 0.02, z + 0.05); grp.add(fl);
        }
        if (rnd(i, li + 7) > 0.6) {
          const p = new THREE.Mesh(ico, mat('#9b9a92'));
          p.scale.set(0.05, 0.03, 0.04); p.position.set(x - 0.1, L.y + 0.015, 0.4 + rnd(i, li + 8) * 0.3); grp.add(p);
        }
      } else {
        const cap = new THREE.Mesh(ico, mat('#f7fafd'));
        const s = 0.1 + rnd(i, li + 3) * 0.12;
        cap.scale.set(s * 1.6, s * 0.35, s); cap.position.set(x, L.y + s * 0.08, z); grp.add(cap);
      }
    }
    if (T === THEMES.snow) {
      // 발판 앞 가장자리 고드름
      const ice = mat('#d6e7f7');
      for (let i = 0; i < Math.round(L.w * 3); i++) {
        if (rnd(i, li + 31) < 0.35) continue;
        const len = 0.06 + rnd(i, li + 33) * 0.12;
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, len, 4), ice);
        c.rotation.x = Math.PI;
        c.position.set(L.left + 0.1 + (i / (L.w * 3)) * (L.w - 0.2), L.y - 0.04 - len / 2, 0.62 + rnd(i, li) * 0.08);
        grp.add(c);
      }
    }
  });
  return grp;
}

/** 먼 산 두 겹 (하늘과 절벽 사이, 벽 위로 살짝 보이게) */
function buildFar(T) {
  const grp = new THREE.Group();
  T.far.forEach((h, k) => {
    const sh = new THREE.Shape();
    sh.moveTo(-20, -2);
    for (let i = 0; i <= 40; i++) {
      const x = -20 + i;
      sh.lineTo(x, 6.6 + k * -0.6 + fbm(x * 0.12 + k * 9, 1.3) * 2.4 + Math.abs(noise(x * 0.4, k)) * 0.8);
    }
    sh.lineTo(20, -2);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: h }));
    m.position.z = -6 - (1 - k) * 4;
    grp.add(m);
  });
  return grp;
}

/** 바위 세계 전체를 장면에 넣는다. LEDGES의 각 발판에 mesh를 채워 준다 */
export function buildRockWorld(scene, LEDGES, theme = 'granite') {
  const T = THEMES[theme] || THEMES.granite;
  scene.background = skyTexture(T);
  scene.environmentIntensity = 0.25;
  const far = buildFar(T);
  scene.add(far);
  const wall = buildWall(T);
  scene.add(wall);
  LEDGES.forEach((L, i) => {
    L.left = L.x - L.w / 2; L.right = L.x + L.w / 2;
    L.mesh = buildLedge(T, L, i * 3.7 + 1);
    L.rigid = true;   // 바위는 밟아도 안 눌림
    scene.add(L.mesh);
  });
  scene.add(buildProps(T, LEDGES));
  return { wall, far, T };
}
