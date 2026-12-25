// 냥봉섬 · 캣워커 발판·쉼터 시안 (2026-12-16 사용자: 캣워커 사진 8장 → 다듬어지지 않은 낡은 원목 판으로)
//   사진은 참고만(모양을 그대로 베끼지 않음). 옛날 고양이들이 산에 박아 둔 낡은 캣워커라는 설정: 바랜 나무, 들쭉날쭉한 판, 녹슨 못.
//   부품(모두 코드로 만듦, 모양은 판자 덩어리 = 각진 면마다 한 밝기):
//     wide  = 1칸 발판: 등판 + 넓은 판 두 장 + 받침 둘          small = 2칸 발판: 등판 + 작은 판 두 장 + 받침 하나
//     peg   = 3칸 발판: 벽에 박은 굵은 나무 막대(원통 발판. 통나무 단면 log 는 2026-12-16 뺌)   plate = 등판 색으로 칸 종류(왕관 = 금색, 상자 = 주황, 장치 = 파랑: 바랜 칠)
//     post  = 스크래처 기둥(덩굴 대신: 체력 3으로 3칸 위로)      bridge = 출렁다리(옆으로 건너는 위험 칸)
//     REST  = 쉼터 네 자리(고양이 집·투명 해먹·반달 침대·방석)를 넓은 땅에 따로따로   sign = 이정표(배치에서 뺌: 사용자가 만듦)
//   자리는 Blender 좌표로 적고, 벽 붙이는 부품은 지형에 광선을 쏘아 벽 면에 맞춰 세운다(벽이 바라보는 방향으로 판이 나옴).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const B = (x, y, z) => new THREE.Vector3(x, z, -y);        // Blender → 화면 좌표

// 바랜 원목 색(바위의 크림·황토보다 회색빛이 돌고 어둡게: 벽 위에서 묻히지 않게)
const WOOD = ['#8A7558', '#7E6C55', '#93805F', '#857A68', '#76664F'];
const END = '#5E4C3A';      // 나무 끝면(나이테 쪽): 어둡게
const BARK = '#54412F', RING = '#B49A72', ROPE = ['#C2A77A', '#AE9367'], NAIL = '#3B3632';
const PAINT = { crown: '#C9A23E', box: '#C9733F', gear: '#5784A8', luck: '#7FA06A', risk: '#B45A4A' };   // 바랜 칠

/** 정해진 씨앗의 난수(같은 시안이 늘 같게) */
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** 색칠: 점마다 색(면마다 한 밝기라 점을 함께 쓰지 않음). endDark = 나무 끝면(x 방향을 보는 면)을 어둡게 */
function paint(g, color, { end = null, side = null } = {}) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
  const n = g.attributes.normal, c = new Float32Array(n.count * 3), base = new THREE.Color(color), e = end && new THREE.Color(end), s = side && new THREE.Color(side), t = new THREE.Color();
  for (let i = 0; i < n.count; i += 3) {
    const nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i));
    t.copy(s ? (nz < 0.5 ? s : base) : e && nx > 0.7 ? e : base);      // side = 앞뒤(z)를 보지 않는 면(납작한 판의 가장자리)
    for (let k = 0; k < 3; k++) t.toArray(c, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 다듬지 않은 판자: 길이 l(x) × 두께 h(y) × 폭 w(z). 휘고, 모서리 귀퉁이가 깨지고, 면이 울퉁불퉁 */
function plank(l, h, w, R, { color, seg = 4, warp = 0.012, chip = 0.35 } = {}) {
  const g = new THREE.BoxGeometry(l, h, w, seg, 1, 1), p = g.attributes.position;
  const bend = (R() - 0.5) * 2 * warp, twist = (R() - 0.5) * 0.02, j = Math.min(l, w) * 0.025;
  const corner = new Map();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = x / l;                                         // -0.5 ~ 0.5
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;     // 같은 자리의 점은 같이 움직여 틈이 안 생기게
    if (!corner.has(key)) {
      const r = () => (R() - 0.5) * 2;
      let dx = r() * j, dy = r() * h * 0.12, dz = r() * j;
      if (Math.abs(u) > 0.49 && R() < chip) { dz -= Math.sign(z) * w * 0.12 * R(); dx -= Math.sign(x) * l * 0.03 * R(); }   // 깨진 귀퉁이
      corner.set(key, [dx, dy, dz]);
    }
    const [dx, dy, dz] = corner.get(key);
    y += dy + bend * (1 - 4 * u * u) + twist * u * Math.sign(z);
    p.setXYZ(i, x + dx, y, z + dz);
  }
  return paint(g, color || WOOD[Math.floor(R() * WOOD.length)], { end: END });
}

/** 둥근 것(통나무·기둥·밧줄): 반지름 r, 높이 h(y), 면 수 n. 옆면 = side 색, 위아래 = top 색 */
function round(r, h, n, R, { side = BARK, top = RING, jit = 0.08 } = {}) {
  const g = new THREE.CylinderGeometry(r, r, h, n, 1).toNonIndexed(), p = g.attributes.position, off = [];
  for (let k = 0; k < n; k++) off.push(1 + (R() - 0.5) * jit);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = ((Math.round(a / (2 * Math.PI / n)) % n) + n) % n, d = Math.hypot(x, z);
    if (d > 1e-6) p.setXYZ(i, x * off[k], p.getY(i), z * off[k]);
  }
  g.computeVertexNormals();
  const nm = g.attributes.normal, c = new Float32Array(p.count * 3), a = new THREE.Color(side), b = new THREE.Color(top);
  for (let i = 0; i < p.count; i += 3) { const t = Math.abs(nm.getY(i)) > 0.7 ? b : a; for (let k = 0; k < 3; k++) t.toArray(c, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 두 점을 잇는 가는 막대(밧줄·나뭇가지) */
function stick(a, b, r, color, n = 5) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = paint(new THREE.CylinderGeometry(r, r, L, n, 1), color);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
/** 축을 직접 정해 놓기: 판자의 길이(x)·두께(y)·폭(z) 방향이 각각 X·Y·Z 를 향하게, 가운데를 pos 에 */
function basisAt(g, pos, X, Y, Z) { return g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(pos)); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const nail = (x, y, z) => at(paint(new THREE.BoxGeometry(0.018, 0.018, 0.012), NAIL), x, y, z);

// ---------- 벽에 붙는 발판(지역 좌표: 벽 = z 0, 판 윗면 = y 0, 판은 +z 로 나옴, x = 벽을 따라) ----------
/** 등판: 폭 w, 높이 h(판 윗면에서 아래로), 칠한 색이 있으면 그 색 */
function backPlate(w, h, R, color) {
  const g = basisAt(plank(h, 0.035, w, R, { color: color || undefined, seg: 2, warp: 0.004 }), V(0, -h / 2 + 0.02, 0.018), V(0, 1, 0), V(0, 0, 1), V(1, 0, 0));      // 세워서 벽에 붙임
  return [g, nail(-w * 0.33, -h + 0.07, 0.04), nail(w * 0.33, -h + 0.07, 0.04), nail(-w * 0.33, -0.05, 0.04), nail(w * 0.33, -0.05, 0.04)];
}
/** 받침(판 아래 비스듬한 막대 판) */
function brace(x, depth, drop, R) {
  const a = V(x, -0.045 - drop, 0.045), b = V(x, -0.045, 0.035 + depth), d = b.clone().sub(a), L = d.length();
  const X = d.clone().normalize(), Z = V(1, 0, 0), Y = Z.clone().cross(X).normalize();
  return basisAt(plank(L, 0.03, 0.045, R, { seg: 2, warp: 0.003, chip: 0 }), a.clone().addScaledVector(d, 0.5), X, Y, Z);
}
const PIECE = {
  wide(R, paintColor) {       // 1칸: 넓은 판(56 × 34cm)
    const out = [...backPlate(0.56, 0.3, R, paintColor)];
    for (const z of [0.12, 0.285]) out.push(at(plank(0.58, 0.045, 0.16, R), (R() - 0.5) * 0.02, -0.0225, z));
    out.push(brace(-0.19, 0.24, 0.22, R), brace(0.19, 0.24, 0.22, R));
    return out;
  },
  small(R, paintColor) {      // 2칸: 작은 판(38 × 26cm)
    const out = [...backPlate(0.36, 0.26, R, paintColor)];
    for (const z of [0.1, 0.225]) out.push(at(plank(0.38, 0.04, 0.12, R), (R() - 0.5) * 0.015, -0.02, z));
    out.push(brace(0, 0.18, 0.18, R));
    return out;
  },
  peg(R, paintColor) {        // 원통 발판(2026-12-16 사용자): 벽에 박은 굵은 나무 막대(지름 14cm, 32cm 나옴) — 작은 등판에 박음
    const out = [...backPlate(0.18, 0.2, R, paintColor)];
    const g = round(0.07, 0.32, 9, R, { side: '#7A654D', top: RING });
    out.push(basisAt(g, V(0, -0.07, 0.035 + 0.16), V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)));
    return out;
  },
  log(R, paintColor) {        // 3칸: 통나무 단면(지름 28cm) — 좁고 둥글어 '어려운 발판'으로 읽힘
    const out = [...backPlate(0.16, 0.24, R, paintColor)];
    out.push(at(round(0.14, 0.07, 9, R), 0, -0.035, 0.035 + 0.15));
    out.push(brace(0, 0.14, 0.17, R));
    return out;
  },
};

// ---------- 땅에 서는 것(지역 좌표: 땅 = y 0, 앞 = +z) ----------
function post(H, R) {          // 스크래처 기둥: 통나무 + 밧줄 감기 + 꼭대기 통나무 받침 + 십자 발
  const out = [at(round(0.06, H, 7, R, { side: '#6E5B45', top: RING }), 0, H / 2, 0)];
  const y0 = 0.18, y1 = H - 0.12, n = Math.round((y1 - y0) / 0.035);
  for (let i = 0; i < n; i++) out.push(at(round(0.078, 0.033, 8, R, { side: ROPE[i % 2], top: ROPE[i % 2], jit: 0.04 }), 0, y0 + (i + 0.5) * (y1 - y0) / n, 0));
  out.push(at(round(0.17, 0.06, 10, R), 0, H + 0.03, 0));
  for (const a of [0, Math.PI / 2]) out.push(at(plank(0.5, 0.04, 0.07, R, { seg: 2, chip: 0 }), 0, 0.02, 0, a));
  return out;
}
// 쉼터 네 자리(2026-12-16 3판: 사용자 — 한 줄로 이어 붙이면 답답하니 넓은 땅에 따로따로 자연스럽게 떨어뜨려 놓기).
//   지역 좌표: 땅 = y 0, 가운데 = (0, 0), 앞 = +z. 반환 { parts, glass, spot(고양이 자리) }
const REST = {
  house(R) {                   // 고양이 집(50 × 44 × 42cm, 낮은 받침 위) + 입구 앞 깔개
    const out = [], top = 0.06, hw = 0.5, hh = 0.42, hd = 0.44;
    for (const z of [-0.14, 0, 0.14]) out.push(at(plank(hw + 0.1, 0.04, 0.13, R, { seg: 2 }), (R() - 0.5) * 0.02, top - 0.02, z));
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) out.push(basisAt(plank(hd, 0.03, hh / 3 - 0.008, R, { seg: 2, chip: 0.2 }), V(s * (hw / 2 - 0.015), top + (k + 0.5) * hh / 3, 0), V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
    for (let k = 0; k < 3; k++) out.push(at(plank(hw, hh / 3 - 0.008, 0.03, R, { seg: 2, chip: 0.2 }), 0, top + (k + 0.5) * hh / 3, -hd / 2 + 0.015));
    const sh = new THREE.Shape(); sh.moveTo(-hw / 2, 0); sh.lineTo(hw / 2, 0); sh.lineTo(hw / 2, hh); sh.lineTo(-hw / 2, hh); sh.lineTo(-hw / 2, 0);
    sh.holes.push(catHead(0, 0.17, 0.12));
    out.push(at(paint(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 4 }), WOOD[2], { side: END }), 0, top, hd / 2 - 0.03));
    const th = 0.55, rw = hw * 0.62;
    for (const s of [-1, 1]) {
      const Zr = V(s * Math.cos(th), -Math.sin(th), 0), X = V(0, 0, 1), Y = Zr.clone().cross(X).normalize();
      out.push(basisAt(plank(hd + 0.08, 0.035, rw, R, { seg: 3 }), V(0, top + hh + Math.sin(th) * rw / 2 + 0.01, 0).addScaledVector(Zr, rw / 2 - 0.02), X, Y, Zr));
    }
    out.push(at(cushion(0.32, 0.26, R, '#8C6F5A'), 0, 0.025, hd / 2 + 0.16));
    return { parts: out, glass: [], spot: V(0, 0.05, hd / 2 + 0.16) };
  },
  bubble(R) {                  // 투명 해먹: 네 다리 판자 틀 + 투명한 반구(지름 48cm), 고양이는 반구 안
    const out = [], glass = [], r = 0.24, fh = 0.34, fw = r * 2 + 0.1;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(at(plank(0.05, fh, 0.05, R, { seg: 1, chip: 0 }), dx * fw / 2, fh / 2, dz * fw / 2));
    for (const s of [-1, 1]) {
      out.push(at(plank(fw + 0.06, 0.035, 0.07, R, { seg: 2 }), 0, fh, s * fw / 2));
      out.push(basisAt(plank(fw + 0.06, 0.035, 0.07, R, { seg: 2 }), V(s * fw / 2, fh + 0.035, 0), V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)));
    }
    glass.push(at(new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, fh + 0.01, 0));
    out.push(at(paint(new THREE.TorusGeometry(r + 0.01, 0.018, 5, 20), '#6A5844'), 0, fh + 0.012, 0, 0, Math.PI / 2));
    return { parts: out, glass, spot: V(0, fh - r * 0.55, 0) };
  },
  bed(R) {                     // 고양이 얼굴 등판 반달 침대: 반달로 휜 판자 바닥 + 뒤 등판
    const out = [], cr = 0.22, cl = 0.5, n = 9;
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI * (k / n), a1 = Math.PI * ((k + 1) / n), am = (a0 + a1) / 2;
      const Z = V(0, Math.sin(a0) - Math.sin(a1), Math.cos(a1) - Math.cos(a0)).normalize(), X = V(1, 0, 0), Y = Z.clone().cross(X).normalize();
      out.push(basisAt(plank(cl, 0.025, cr * Math.PI / n + 0.006, R, { seg: 2, chip: 0.05 }), V(0, cr - Math.sin(am) * cr + 0.08, Math.cos(am) * cr), X, Y, Z));
    }
    for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) out.push(at(plank(0.05, 0.1, 0.05, R, { seg: 1, chip: 0 }), s * cl * 0.38, 0.05, z));
    const face = new THREE.Shape(), fhw = 0.24;
    face.moveTo(-fhw, 0); face.lineTo(fhw, 0); face.lineTo(fhw, 0.26); face.lineTo(fhw - 0.02, 0.42); face.lineTo(fhw - 0.12, 0.33);
    face.quadraticCurveTo(0, 0.37, -fhw + 0.12, 0.33); face.lineTo(-fhw + 0.02, 0.42); face.lineTo(-fhw, 0.26); face.lineTo(-fhw, 0);
    out.push(at(paint(new THREE.ExtrudeGeometry(face, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }), WOOD[0], { side: END }), 0, 0.12, -cr - 0.04));
    return { parts: out, glass: [], spot: V(0, 0.1, 0) };
  },
  cushion(R) {                 // 방석: 판자 깔판 위 방석(바랜 남색 천)
    const out = [], qs = 0.38;
    for (const z of [-0.13, 0, 0.13]) out.push(at(plank(qs + 0.12, 0.035, 0.12, R, { seg: 2 }), (R() - 0.5) * 0.02, 0.018, z));
    out.push(at(cushion(qs, qs, R, '#6F7F94'), 0, 0.06, 0));
    return { parts: out, glass: [], spot: V(0, 0.1, 0) };
  },
};
/** 고양이 머리 모양 구멍(둥근 머리 + 뾰족한 두 귀), 가운데 (x, y), 반지름 r */
function catHead(x0, cy, r0) {
  const hole = new THREE.Path(); hole.moveTo(x0 + r0, cy);
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.abs(a - Math.PI * 0.27) < 0.12) { hole.lineTo(x0 + r0 * 0.83, cy + r0 * 1.42); continue; }
    if (Math.abs(a - Math.PI * 0.73) < 0.12) { hole.lineTo(x0 - r0 * 0.83, cy + r0 * 1.42); continue; }
    hole.lineTo(x0 + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.9);
  }
  return hole;
}
/** 방석: 가운데가 조금 부푼 납작한 천 덩어리 */
function cushion(w, d, R, color) {
  const g = new THREE.BoxGeometry(w, 0.05, d, 3, 1, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const u = p.getX(i) / w, v = p.getZ(i) / d; p.setY(i, p.getY(i) + 0.02 * (1 - 4 * u * u) * (1 - 4 * v * v)); }
  return paint(g, color);
}
function sign(R) {             // 이정표: 기둥 + 두 화살 판(왼쪽 = 운과 안전 · 오른쪽 = 실력과 위험, 바랜 칠)
  const out = [at(round(0.035, 0.95, 6, R, { side: '#6E5B45' }), 0, 0.475, 0)];
  const arrow = (dir, y, color) => {
    const s = new THREE.Shape(), L = 0.42, Hh = 0.11;
    s.moveTo(0, -Hh / 2); s.lineTo(L - 0.08, -Hh / 2); s.lineTo(L, 0); s.lineTo(L - 0.08, Hh / 2); s.lineTo(0, Hh / 2); s.lineTo(0, -Hh / 2);
    const g = paint(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }), color, { side: END });
    if (dir < 0) g.scale(-1, 1, 1);
    return at(g, dir * 0.02, y, 0.03, 0, 0, (R() - 0.5) * 0.1);
  };
  out.push(arrow(-1, 0.82, PAINT.luck), arrow(1, 0.66, PAINT.risk));
  return out;
}

/** 출렁다리: 두 점(화면 좌표, 판 윗면 앞쪽 가운데) 사이. 판자 + 아래 밧줄 둘(손잡이 밧줄은 2026-12-16 사용자 요청으로 뺌) */
function bridge(A, Bp, R) {
  const d = new THREE.Vector3().subVectors(Bp, A), L = d.length(), n = Math.max(4, Math.round(L / 0.12)), side = new THREE.Vector3(-d.z, 0, d.x).normalize();
  const sag = 0.07 * L + 0.04, pt = (t) => A.clone().addScaledVector(d, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
  const out = [], yaw = Math.atan2(-d.z, d.x);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = pt(t), p2 = pt(Math.min(1, t + 0.01));
    const g = plank(0.07, 0.022, 0.28, R, { seg: 1, chip: 0.1 });
    at(g, 0, 0, 0, 0, 0, Math.atan2(p2.y - p.y, 0.01 * L));
    out.push(at(g, p.x, p.y - 0.011, p.z, yaw));
  }
  const W = 0.15, handH = 0.2;
  for (const s of [-1, 1]) for (const up of [0]) {      // 2026-12-16 사용자: 밧줄은 아래쪽만
    let prev = null;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, p = pt(t).addScaledVector(side, s * W).add(new THREE.Vector3(0, up - 0.02 + (up ? 0.03 * 4 * t * (1 - t) : 0), 0));
      if (prev) out.push(stick(prev, p, 0.009, ROPE[1], 4)); prev = p;
    }
    if (up) for (let i = 1; i < 6; i++) { const t = i / 6, p = pt(t).addScaledVector(side, s * W); out.push(stick(p.clone().add(new THREE.Vector3(0, -0.02, 0)), p.clone().add(new THREE.Vector3(0, handH - 0.02 + 0.03 * 4 * t * (1 - t), 0)), 0.006, ROPE[0], 3)); }
  }
  return out;
}

// ---------- 시안 배치(첫 선반의 모퉁이 높은 절벽 '마': 테라스(높이 1.9) 위 2.1m 벽과 그 아래 해변 쪽 1m 벽) ----------
//   kind: 벽 부품은 x(벽을 따라)·z(판 윗면 높이)·y0(광선을 쏘기 시작하는 앞쪽 y), 땅 부품은 x·y
//   cost = 체력 칸수(1·2·3, 모양으로 읽히는지 보려는 것) · paint = 칸 종류 색
export const KIT = [
  { kind: 'wide', x: -17.75, z: 1.42, y0: 7.2, tag: '1칸(넓은 판): 해변 → 테라스' },
  { kind: 'wide', x: -17.45, z: 2.36, y0: 10.0, tag: '1칸(넓은 판)' },
  { kind: 'wide', x: -18.05, z: 2.81, y0: 10.0, paint: 'crown', tag: '1칸 · 왕관 칸(금색 등판)' },
  { kind: 'small', x: -17.45, z: 3.71, y0: 10.0, paint: 'box', tag: '2칸(작은 판) · 상자 칸(주황 등판)' },
  { kind: 'small', x: -18.65, z: 3.26, y0: 10.0, paint: 'gear', tag: '2칸 · 장치 칸(파랑 등판) — 출렁다리 끝' },
  { kind: 'post', x: -19.45, y: 11.55, top: 3.26, tag: '스크래처 기둥(체력 3으로 3칸 위로)' },
  { kind: 'bridge', from: 'post', to: 4, tag: '출렁다리(옆으로 건너는 위험 칸)' },
  { kind: 'peg', x: -16.95, z: 3.26, y0: 10.0, tag: '3칸(원통 발판: 벽에 박은 나무 막대)' },
  // 쉼터 네 자리: 테라스(높이 1.9) 넓은 땅에 따로따로, 조금씩 돌려서
  { kind: 'rest', what: 'house', x: -20.25, y: 10.55, rz: 18, tag: '쉼터 · 고양이 집' },
  { kind: 'rest', what: 'bubble', x: -19.55, y: 9.55, rz: -12, tag: '쉼터 · 투명 해먹' },
  { kind: 'rest', what: 'bed', x: -18.55, y: 10.35, rz: 24, tag: '쉼터 · 반달 침대' },
  { kind: 'rest', what: 'cushion', x: -17.75, y: 9.45, rz: -20, tag: '쉼터 · 방석' },
];
/** 크기 비교용 고양이 자리(시안 위): [부품 번호 또는 [x, y], 색] */
export const KIT_CATS = [['house', '#E39446'], ['bubble', '#7F90AD'], ['bed', '#3A3942'], ['cushion', '#E58FA8']];      // 쉼터 네 자리에 한 마리씩
// (이정표는 사용자가 만들기로 함: 아래 sign() 은 배치에서 뺌)

/** 시안을 지형에 맞춰 세움. terrain = 광선을 맞힐 지형 메시들. 반환: 물체 묶음(+ 고양이를 세울 자리 userData.stands) */
export function buildCatwalk(material, terrain, { seed = 7, glassMat = null } = {}) {
  const R = rng(seed), ray = new THREE.Raycaster(), group = new THREE.Group(), stands = [], ends = [];
  group.name = 'Catwalk';
  const hitWall = (x, z, y0) => {
    ray.set(B(x, y0, z - 0.12), new THREE.Vector3(0, 0, -1)); ray.far = 8;
    const h = ray.intersectObjects(terrain, true)[0]; if (!h) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); n.y = 0;
    if (n.lengthSq() < 1e-4) n.set(0, 0, 1);
    n.normalize(); if (n.z < 0) n.negate();          // 벽이 카메라 쪽(+z)을 보게
    return { p: new THREE.Vector3(x, z, h.point.z), n };
  };
  const groundAt = (x, y) => { ray.set(B(x, y, 60), new THREE.Vector3(0, -1, 0)); ray.far = 80; const h = ray.intersectObjects(terrain, true)[0]; return h ? h.point.y : null; };
  const put = (parts, pos, yaw, tag, mat = material) => {
    const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1)));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.noLine = true; m.name = tag || 'piece';
    group.add(m); return m;
  };
  KIT.forEach((e, i) => {
    if (e.kind in PIECE) {
      const w = hitWall(e.x, e.z, e.y0);
      if (!w) { console.warn('캣워커: 벽을 못 찾음', e); stands[i] = null; return; }
      const yaw = Math.atan2(w.n.x, w.n.z), pos = w.p.clone().addScaledVector(w.n, -0.01);
      put(PIECE[e.kind](R, e.paint && PAINT[e.paint]), pos, yaw, e.tag);
      const dep = e.kind === 'wide' ? 0.21 : e.kind === 'small' ? 0.16 : e.kind === 'peg' ? 0.2 : 0.18;      // 고양이·다리를 세울 판 가운데
      stands[i] = pos.clone().addScaledVector(w.n, dep); ends[i] = { p: stands[i].clone(), n: w.n, yaw };
    } else if (e.kind === 'post') {
      const gy = groundAt(e.x, e.y) ?? 1.9, H = e.top - gy, p = B(e.x, e.y, gy);
      put(post(H, R), p, 0, e.tag); stands.post = B(e.x, e.y, e.top + 0.06);
    } else if (e.kind === 'rest') {
      const gy = groundAt(e.x, e.y) ?? 1.9, pos = B(e.x, e.y, gy - 0.01), yaw = (e.rz || 0) * Math.PI / 180, d = REST[e.what](R);
      put(d.parts, pos, yaw, e.tag);
      if (glassMat && d.glass.length) { const gm = put(d.glass, pos, yaw, '투명 해먹', glassMat); gm.castShadow = false; gm.renderOrder = 5; gm.userData.glass = true; }
      stands[e.what] = d.spot.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)).add(pos);
    } else if (e.kind === 'sign') {
      const gy = groundAt(e.x, e.y) ?? 1.9;
      put(sign(R), B(e.x, e.y, gy - 0.02), 0, e.tag);
    } else if (e.kind === 'bridge') {
      const a = e.from === 'post' ? stands.post.clone() : stands[e.from].clone(), b = ends[e.to];
      if (!b) return;
      const bEdge = b.p.clone().addScaledVector(b.n, 0.02).add(new THREE.Vector3(0, 0, 0));
      const dir = new THREE.Vector3().subVectors(bEdge, a); dir.y = 0; dir.normalize();
      put(bridge(a.clone().addScaledVector(dir, 0.15), bEdge.clone().addScaledVector(dir, -0.17), R), new THREE.Vector3(), 0, e.tag);
    }
  });
  group.userData.stands = stands;
  return group;
}

/** Blender 로 넘길 부품 묶음(2026-12-16 사용자: 색칠하게 블렌더로 줘): [{ name, parts: 합친 모양, glass: 투명 부분(없으면 null) }]
 *  tools/catwalk/export_blend.py 가 받아 .blend 를 만든다. 지역 좌표 그대로(벽 붙는 부품: 벽 = z 0·판 윗면 = y 0, 땅 부품: 땅 = y 0) */
export function kitPieces(seed = 7) {
  const R = rng(seed), m = (ps) => mergeGeometries(ps.map((p) => (p.index ? p.toNonIndexed() : p)), false), out = [];
  const add = (name, ps, glass = null) => out.push({ name, parts: m(ps), glass: glass && glass.length ? m(glass) : null });
  add('발판_1칸_넓은판', PIECE.wide(R));
  add('발판_1칸_넓은판_왕관칸', PIECE.wide(R, PAINT.crown));
  add('발판_2칸_작은판', PIECE.small(R));
  add('발판_2칸_작은판_상자칸', PIECE.small(R, PAINT.box));
  add('발판_2칸_작은판_장치칸', PIECE.small(R, PAINT.gear));
  add('발판_3칸_원통', PIECE.peg(R));
  add('스크래처_기둥', post(1.35, R));
  add('출렁다리_1m', bridge(V(-0.5, 0, 0), V(0.5, 0, 0), R));
  for (const k of ['house', 'bubble', 'bed', 'cushion']) { const d = REST[k](R); add({ house: '쉼터_고양이집', bubble: '쉼터_투명해먹', bed: '쉼터_반달침대', cushion: '쉼터_방석' }[k], d.parts, d.glass); }
  return out;
}

// ---------- 말판 전체를 섬에 놓기 (2026-12-17: tools/board/place_island.py 가 만든 public/board/board-<길이>-<배치>.json) ----------
// 칸 체력 1 = 넓은 판, 2 = 작은 판, 3 = 원통 발판(벽에 박음). 벽이 없는 평평한 곳(옆으로 건너는 칸)은 땅에 놓는 디딤판.
// 등판 색: 왕관 칸 = 금색, 상자 칸 = 주황, 장치 칸(벌집·레버·종) = 파랑. 쉼터 선반 = 넓은 판자 마루. 덩굴 = 두 칸 사이 초록 줄기. 돌다리 = 두 들어오는 칸 사이 출렁다리(임시 모양).
const GROUND = {
  1(R, c) { const o = []; for (const z of [-0.09, 0.09]) o.push(at(plank(0.56, 0.045, 0.16, R, { color: c || undefined }), 0, 0.03, z)); return o; },          // 땅에 놓은 판 두 장
  2(R, c) { const o = [at(plank(0.38, 0.04, 0.3, R, { color: c || undefined }), 0, 0.2, 0)]; for (const s of [-1, 1]) o.push(at(plank(0.05, 0.18, 0.05, R, { seg: 1, chip: 0 }), s * 0.14, 0.09, 0)); return o; },   // 다리 달린 작은 판
  3(R, c) { const o = [at(round(0.13, 0.42, 9, R, { side: '#7A654D', top: c || RING }), 0, 0.21, 0)]; return o; },             // 통나무 그루터기(높고 좁음)
};
function deck(R) {             // 쉼터 선반 마루(1.2 × 0.75m, 짧은 다리)
  const o = [];
  for (let k = 0; k < 5; k++) o.push(at(plank(1.2, 0.04, 0.14, R, { seg: 4 }), (R() - 0.5) * 0.04, 0.1, -0.3 + k * 0.15));
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.3, 0.3]) o.push(at(plank(0.06, 0.1, 0.06, R, { seg: 1, chip: 0 }), sx, 0.04, sz));
  o.push(at(cushion(0.3, 0.3, R, '#6F7F94'), 0.3, 0.15, 0.05));
  return o;
}
function vine(A, Bp, R, via = []) {      // 덩굴: 두 점 사이 늘어진 초록 줄기 + 잎. via = 거쳐 가는 자리(벽을 타고 얼굴을 비켜 감)
  if (via.length) { const c = new THREE.CatmullRomCurve3([A, ...via, Bp]), n = Math.round(c.getLength() / 0.3), o = []; let q = A.clone(); for (let i = 1; i <= n; i++) { const p = c.getPointAt(i / n); p.x += Math.sin(i * 1.3) * 0.035; o.push(stick(q, p, 0.022, '#4F7D35', 5)); if (i % 2) o.push(at(paint(new THREE.SphereGeometry(0.06, 5, 3).scale(1.4, 0.35, 0.9), '#6A9B45'), p.x, p.y, p.z + 0.02, R() * 6)); q = p; } return o; }
  const out = [], n = 12, d = new THREE.Vector3().subVectors(Bp, A), side = new THREE.Vector3(-d.z, 0, d.x).normalize();
  let prev = A.clone();
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = A.clone().addScaledVector(d, t).addScaledVector(side, Math.sin(t * Math.PI * 3) * 0.06).add(new THREE.Vector3(0, -0.15 * Math.sin(t * Math.PI), 0));
    out.push(stick(prev, p, 0.022, '#4F7D35', 5));
    if (i % 2) out.push(at(paint(new THREE.SphereGeometry(0.06, 5, 3).scale(1.4, 0.35, 0.9), '#6A9B45'), p.x, p.y, p.z, R() * 6));
    prev = p;
  }
  return out;
}
export function buildBoard(material, terrain, board, { seed = 11, glassMat = null, paths = 0, step = null, shelf = null, rock = terrain, altar = null } = {}) {      // step(칸, 벽|null, 땅 높이) = 발판을 직접 놓는 함수(섬 말판의 둥근 발판). 고양이가 서는 자리를 돌려줌. shelf(자리, 각도) = 쉼터 선반을 직접 놓는 함수
  const R = rng(seed), ray = new THREE.Raycaster(), group = new THREE.Group(), stands = {}, spots = {};
  group.name = 'Board'; group.userData.spots = spots;
  const put = (parts, pos, yaw, tag) => {
    const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
    g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1)));
    const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.userData.noLine = true; m.name = tag; group.add(m); return m;
  };
  const groundAt = (x, y) => { ray.set(B(x, y, 60), new THREE.Vector3(0, -1, 0)); ray.far = 80; const h = ray.intersectObjects(terrain, true)[0]; return h ? h.point.y : null; };
  /** 벽 찾기: 칸 자리에서 여러 방향(먼저 북쪽 = 산 쪽)으로 수평 광선 */
  const wallAt = (x, y, z) => {
    let best = null;
    for (let k = 0; k < 8; k++) {
      const a = Math.PI / 2 + k * Math.PI / 4, dir = B(Math.cos(a), Math.sin(a), 0).normalize();
      ray.set(B(x, y, z - 0.15).addScaledVector(dir, -1.2), dir); ray.far = 2.6;
      const h = ray.intersectObjects(rock, true)[0]; if (!h) continue;      // rock = 벽만(윗면 덮개가 따로 있는 땅에서)
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); n.y = 0; if (n.lengthSq() < 0.05) continue;
      n.normalize(); if (n.dot(dir) > 0) n.negate();
      const dd = h.distance - 1.2; if (!best || Math.abs(dd) < Math.abs(best.dd)) best = { p: new THREE.Vector3(h.point.x, z, h.point.z), n, dd };
    }
    return best;
  };
  const SPC = { crown: PAINT.crown, box: PAINT.box, hive: PAINT.gear, lever: PAINT.gear, bell: PAINT.gear };
  for (const n of board.nodes) {
    const [x, y, z] = n.pos, c = SPC[n.special] || null;
    if (n.kind === 'step') {
      const w = n.at === 'wall' ? wallAt(x, y, z) : null;
      if (step) stands[n.id] = step(n, w, groundAt(x, y) ?? z);
      else if (w) {
        const yaw = Math.atan2(w.n.x, w.n.z), pos = w.p.clone().addScaledVector(w.n, -0.01);
        put(PIECE[{ 1: 'wide', 2: 'small', 3: 'peg' }[n.cost] || 'small'](R, c), pos, yaw, `칸 ${n.id} · 체력 ${n.cost}`);
        stands[n.id] = pos.clone().addScaledVector(w.n, n.cost === 1 ? 0.21 : 0.17);
      } else {
        const gy = groundAt(x, y) ?? z, pos = B(x, y, gy - 0.01);
        put(GROUND[n.cost] ? GROUND[n.cost](R, c) : GROUND[2](R, c), pos, R() * 0.6 - 0.3, `칸 ${n.id} · 체력 ${n.cost} · 건너기`);
        stands[n.id] = pos.clone().add(new THREE.Vector3(0, { 1: 0.06, 2: 0.22, 3: 0.43 }[n.cost] || 0.2, 0));
      }
    } else if (n.kind === 'shelf') {
      const gy = groundAt(x, y), w = gy !== null && gy > z - 0.4 ? null : wallAt(x, y, z);
      const pos = w ? w.p.clone().addScaledVector(w.n, 0.45).add(new THREE.Vector3(0, -0.12, 0)) : B(x, y, (gy ?? z) - 0.02);
      const yaw = w ? Math.atan2(w.n.x, w.n.z) : 0;
      if (shelf) shelf(pos, yaw); else put(deck(R), pos, yaw, `쉼터 선반 ${n.id}`);
      stands[n.id] = pos.clone().add(new THREE.Vector3(0, 0.13, 0)); spots[n.id] = { pos, yaw };
    } else if (n.kind === 'front' || n.kind === 'top') {
      const gy = groundAt(x, y) ?? z;
      if (n.kind === 'top' && altar) { const p = B(x, y, gy); stands[n.id] = p.clone().add(new THREE.Vector3(0, altar(p), 0)); continue; }
      if (n.kind === 'top') put([at(round(0.45, 0.5, 12, R, { side: '#8E8A80', top: '#C9A23E' }), 0, 0.25, 0)], B(x, y, gy), 0, '제단');
      stands[n.id] = B(x, y, gy + (n.kind === 'top' ? 0.52 : 0.02));
    } else if (n.kind === 'start') {
      const gy = groundAt(x, y) ?? z; stands[n.id] = B(x, y, gy + 0.1);
    }
  }
  for (const [a, b] of board.vines) if (stands[a] && stands[b]) put(vine(stands[a], stands[b], R, (board.bends?.[`${a}-${b}`] || []).map((p) => B(...p))), new THREE.Vector3(), 0, '덩굴').userData.ends = [stands[a], stands[b]];
  // 길 표시(시험용): 이어진 칸 사이 가는 줄. 왼쪽 길 주황 · 오른쪽 길 파랑
  if (paths) {
    const side = Object.fromEntries(board.nodes.map((n) => [n.id, n.side]));
    const lines = { L: [], R: [] };
    for (const [a, b] of board.links || []) {
      if (!stands[a] || !stands[b]) continue;
      const sd = side[b] || side[a] || 'L', A = stands[a].clone().add(new THREE.Vector3(0, 0.08, 0)), Bq = stands[b].clone().add(new THREE.Vector3(0, 0.08, 0));
      lines[sd].push(stick(A, Bq, paths, sd === 'L' ? '#F76707' : '#1C7ED6', 4));
    }
    for (const k of ['L', 'R']) if (lines[k].length) put(lines[k], new THREE.Vector3(), 0, `길 표시 ${k}`).castShadow = false;
  }
  for (const br of board.bridges) {
    const [a, b] = br.ins.map((i) => stands[i]);
    if (a && b) put(bridge(a.clone(), b.clone(), R), new THREE.Vector3(), 0, '돌다리(임시: 출렁다리 모양)');
  }
  group.userData.stands = stands;
  return group;
}
