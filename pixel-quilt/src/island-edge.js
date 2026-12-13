// 바위/땅 경계선 다듬기(2026-12-13, 원래 지형 + 텍스처)
// 사용자: 깔끔하게 정리한다는 건 선을 깔끔하게 한다는 것 — 지금은 물결 모양. 암벽 곡선을 따라 부드러운 선으로 그리던지,
//         아니면 암벽이 끝나는 선을 꽉 채워서 각지게. 두 가지 다 보여줘.
//
// 지형을 바위/땅으로 나눈 경계(삼각형 모서리를 따라 이어진 선)를 한 줄씩 이어 모은 뒤
//   ① 이빨·홈 펴기: 짧은 거리를 크게 돌아가는 굽이, 뾰족하게 찌르고 들어간 점을 지름길로 곧게
//   ② 부드러운 선: 고른 간격으로 다시 찍고 이웃과 고르게 폄 → 벽 곡선을 따라 매끄러운 선
//      각진 선  : 조금만 벗어난 점을 빼서 곧은 토막으로 → 벽이 끝나는 모서리를 따라 꺾이는 선
// 점마다 그 선까지의 거리(바위 쪽 +, 땅 쪽 -)를 재 두면 셰이더가 0 을 기준으로 칠함 → 선이 삼각형 모양을 따르지 않고 그대로 나온다.
// 거리·굽이·뾰족함은 게임 카메라에서 본 화면(보는 방향에 수직인 평면)에서 잰다: 카메라 방향이 고정이고, 보이는 면에서는
// 화면에서 잰 왼쪽·오른쪽이 곧 바위 쪽·땅 쪽(안 보이는 뒷면만 틀릴 수 있음). 3D 로 재면 좁은 풀밭 끝이나 휘는 곳에서 바위 쪽을 헷갈렸다.
// 모양·바위/땅 나누기(풀포기 자리 지도)는 그대로이고, 색을 칠하는 선만 바뀐다.

/**
 * view    : 카메라가 보는 방향(화면 좌표, 단위 벡터). 거리·각을 이 방향에 수직인 평면에서 잰다
 * band    : 점마다 잰 값의 한계(m): 바위 +band / 땅 -band
 * reach   : 지형 면을 따라 처음 경계에서 이 거리(m) 안의 점만 다듬은 선으로 잼(그 밖은 바위/땅 그대로)
 * hold    : [다듬은 선이 처음 경계에서 벗어나도 되는 거리(면을 따라 m), 깊이 확인: 화면 거리 × 이 값 + 다음 값(m)보다 깊이 차가 크면 앞에 있는 다른 면 → 처음 경계 그대로]
 * win     : 점마다 잴 때 그 점의 경계 자리 둘레 몇 토막까지 볼지 [부드러운 선, 각진 선] · pad: 삼각형마다 셰이더가 볼 토막을 꼭짓점의 토막에서 앞뒤로 몇 개 더
 * detour  : [지름길 최대 길이 m, 굽이 길이 ÷ 지름길이 이보다 크면 펌, 한 번에 건너뛰는 점 수 최대, 처음 선이 지름길에서 이보다 많이 벗어나면(m) 펴지 않음(이빨·홈만 펴고 풀밭 혀 같은 큰 모양은 그대로)]
 * spike   : 꼭짓점 하나의 각이 이보다 뾰족하면(도) 그 점을 뺌(길고 가는 삼각형 하나가 찌르고 들어간 곳)
 * simplify: 각진 선 — 곧은 토막에서 이보다 덜 벗어난 점은 뺌(m)
 * step    : 부드러운 선 — 고르게 다시 찍는 간격(m)
 * sigma   : 부드러운 선 — 고르게 펴는 폭(m, 가우스 폭쯤)
 * near    : 그리는 점마다 선을 다시 잴 삼각형 — 꼭짓점 값의 부호가 섞였거나, 선까지 이 거리(m, 또는 그 삼각형의 가장 긴 변)보다 가까운 꼭짓점이 있음
 * maxSeg  : 삼각형 하나가 재는 토막 수 최대(셰이더의 반복 횟수와 같게) · wrap: 닫힌 고리 끝에 처음 점들을 이어 붙이는 수
 */
export const EDGE = { view: [0, -0.5, -0.8660254], band: 1.0, reach: 0.6, hold: [0.4, 2.5, 0.05], win: [24, 4], pad: [3, 1], detour: [0.6, 1.5, 4, 0.2], spike: 40, simplify: 0.02, step: 0.05, sigma: 0.2, near: 0.2, maxSeg: 32, wrap: 40 };

/**
 * P: 점 자리(NV×3, 같은 자리의 점은 한 번호), vid: 삼각형 꼭짓점 → 점 번호(T×3), isRock: 삼각형마다 1 = 바위
 * → { smooth, angular: Float32Array(NV) 점마다 선까지 거리(바위 쪽 +), lines: { smooth, angular }(확인용 선: X = 자리), stats }
 */
export function boundaryLines(P, vid, isRock, opt = {}) {
  const o = { ...EDGE, ...opt }, T = isRock.length, NV = P.length / 3;
  const px = (v) => P[v * 3], py = (v) => P[v * 3 + 1], pz = (v) => P[v * 3 + 2];
  // 화면 평면(보는 방향에 수직)의 두 축
  let [vx, vy, vz] = o.view; { const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; }
  let ax = 1 - vx * vx, ay = -vx * vy, az = -vx * vz; { const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; }
  const bx = vy * az - vz * ay, by = vz * ax - vx * az, bz = vx * ay - vy * ax;
  const u = (x, y, z) => x * ax + y * ay + z * az, w = (x, y, z) => x * bx + y * by + z * bz, Z = (x, y, z) => x * vx + y * vy + z * vz;      // 화면 가로·세로·깊이
  const Q = new Float64Array(NV * 2); for (let v = 0; v < NV; v++) { Q[v * 2] = u(px(v), py(v), pz(v)); Q[v * 2 + 1] = w(px(v), py(v), pz(v)); }
  const d2 = (a, b) => Math.hypot(Q[a * 2] - Q[b * 2], Q[a * 2 + 1] - Q[b * 2 + 1]);
  const segD = (q, a, b) => {      // 화면에서 점 q 에서 토막 a-b 까지 거리(점 번호)
    const x0 = Q[a * 2], y0 = Q[a * 2 + 1], dx = Q[b * 2] - x0, dy = Q[b * 2 + 1] - y0, l2 = dx * dx + dy * dy;
    const qx = Q[q * 2] - x0, qy = Q[q * 2 + 1] - y0, t = l2 > 0 ? Math.max(0, Math.min(1, (qx * dx + qy * dy) / l2)) : 0;
    return Math.hypot(qx - t * dx, qy - t * dy);
  };
  const tr = new Uint8Array(NV); for (let t = 0; t < T; t++) if (isRock[t]) for (let j = 0; j < 3; j++) tr[vid[t * 3 + j]] = 1;
  // 1) 경계 모서리: 바위 삼각형과 땅 삼각형이 함께 쓰는 모서리
  const em = new Map();
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
    let a = vid[t * 3 + e], b = vid[t * 3 + (e + 1) % 3];
    if (a === b) continue;
    if (a > b) { const x = a; a = b; b = x; }
    const k = a * NV + b;
    let r = em.get(k); if (!r) { r = [a, b, -1, -1]; em.set(k, r); }
    if (isRock[t]) { if (r[2] < 0) r[2] = t; } else if (r[3] < 0) r[3] = t;
  }
  const cen = (t, c) => (P[vid[t * 3] * 3 + c] + P[vid[t * 3 + 1] * 3 + c] + P[vid[t * 3 + 2] * 3 + c]) / 3;
  // 삼각형이 카메라를 향하는지(뒤로 돌아선 면 = 화면에서 안 보임)
  const facing = (t) => {
    const a = vid[t * 3], b = vid[t * 3 + 1], c = vid[t * 3 + 2];
    const ux = px(b) - px(a), uy = py(b) - py(a), uz = pz(b) - pz(a), wx = px(c) - px(a), wy = py(c) - py(a), wz = pz(c) - pz(a);
    return -((uy * wz - uz * wy) * vx + (uz * wx - ux * wz) * vy + (ux * wy - uy * wx) * vz) > 0;
  };
  const EA = [], EB = [], ES = [], EV = [];      // 경계 모서리의 두 점, 바위 쪽 방향(땅 삼각형 가운데 → 바위 삼각형 가운데, 3D), 보이는 경계인지
  for (const [a, b, r, g] of em.values()) {
    if (r < 0 || g < 0) continue;
    const sx = cen(r, 0) - cen(g, 0), sy = cen(r, 1) - cen(g, 1), sz = cen(r, 2) - cen(g, 2), sl = Math.hypot(sx, sy, sz) || 1;
    EA.push(a); EB.push(b); ES.push(sx / sl, sy / sl, sz / sl); EV.push(facing(r) && facing(g) ? 1 : 0);
  }
  const NE = EA.length;
  // 2) 경계 모서리를 줄로 잇기(갈림점·끝점에서 끊음, 남은 것은 닫힌 고리)
  const adj = new Map();
  for (let e = 0; e < NE; e++) for (const v of [EA[e], EB[e]]) { let l = adj.get(v); if (!l) adj.set(v, l = []); l.push(e); }
  const used = new Uint8Array(NE), chains = [];
  const walk = (v0, e0) => {
    const ids = [v0], eds = []; let v = v0, e = e0;
    for (;;) {
      used[e] = 1; eds.push(e);
      const nx = EA[e] === v ? EB[e] : EA[e]; ids.push(nx);
      const l = adj.get(nx); if (l.length !== 2 || nx === v0) break;
      const n = l[0] === e ? l[1] : l[0]; if (used[n]) break;
      v = nx; e = n;
    }
    return { ids, eds, closed: ids[0] === ids[ids.length - 1] };
  };
  for (const [v, l] of adj) if (l.length !== 2) for (const e of l) if (!used[e]) chains.push(walk(v, e));
  for (let e = 0; e < NE; e++) if (!used[e]) chains.push(walk(EA[e], e));
  // 줄의 점마다 바위 쪽 방향 = 이웃 모서리 둘의 평균
  for (const c of chains) {
    const m = c.ids.length, S = new Float64Array(m * 3);
    for (let i = 0; i < m; i++) {
      let x = 0, y = 0, z = 0;
      for (const k of [i - 1, i]) {
        let kk = k; if (c.closed) kk = (k + m - 1) % (m - 1);
        if (kk < 0 || kk >= c.eds.length) continue;
        const e = c.eds[kk]; x += ES[e * 3]; y += ES[e * 3 + 1]; z += ES[e * 3 + 2];
      }
      const l = Math.hypot(x, y, z) || 1; S[i * 3] = x / l; S[i * 3 + 1] = y / l; S[i * 3 + 2] = z / l;
    }
    c.S = S;
  }
  // 3) 이빨·홈 펴기(화면에서 잼): 지름길이 짧고(≤ D) 돌아가는 길이 지름길의 R 배보다 길면, 또는 점 하나가 뾰족하게(< spike) 찌르면 그 사이 점을 뺌
  const [D, R, K, DP] = o.detour, CA = Math.cos(o.spike * Math.PI / 180), stats = { edges: NE, chains: chains.length, closed: 0, detours: 0, angularPts: 0, smoothPts: 0 };
  const cosAt = (a, b, c) => {
    const ux = Q[a * 2] - Q[b * 2], uy = Q[a * 2 + 1] - Q[b * 2 + 1], vx2 = Q[c * 2] - Q[b * 2], vy2 = Q[c * 2 + 1] - Q[b * 2 + 1];
    const l = Math.hypot(ux, uy) * Math.hypot(vx2, vy2); return l > 1e-12 ? (ux * vx2 + uy * vy2) / l : -1;
  };
  for (const c of chains) {
    if (c.closed) stats.closed++;
    const keep = c.ids.map((_, i) => i);      // 남긴 점(줄 안의 자리). 닫힌 고리는 처음 = 끝(둘 다 고정)
    for (let changed = true, guard = 0; changed && guard < 400; guard++) {
      changed = false;
      for (let i = 0; i < keep.length && !changed; i++) {
        for (let k = Math.min(K, keep.length - i - 2); k >= 1; k--) {
          const a = c.ids[keep[i]], b = c.ids[keep[i + k + 1]], ch = d2(a, b);
          if (ch > D) continue;
          let path = 0; for (let j = i; j <= i + k; j++) path += d2(c.ids[keep[j]], c.ids[keep[j + 1]]);
          if (!(path > R * Math.max(ch, 1e-4) || (k === 1 && cosAt(a, c.ids[keep[i + 1]], b) > CA))) continue;
          let dep = 0; for (let j = keep[i] + 1; j < keep[i + k + 1]; j++) dep = Math.max(dep, segD(c.ids[j], a, b));      // 처음 선의 점들이 지름길에서 벗어난 만큼(펴기를 거듭해 큰 모양이 깎여 나가지 않게)
          if (dep > DP) continue;
          if (o.log) o.log.push([ch, path, dep, k]);
          keep.splice(i + 1, k); stats.detours++; changed = true; break;
        }
      }
    }
    c.keep = keep;
  }
  // 4) 두 가지 선 만들기: X = 자리(3D), S = 바위 쪽 방향(줄을 따라). 처음 줄의 점 k 가 다듬은 선의 몇 번째 토막에 해당하는지(mapA·mapB)도 적어 둠
  //    토막마다 '보이는 경계'인지: 처음 줄의 모서리 a..b(와 그 앞뒤 하나씩)가 모두 양쪽 면이 다 카메라를 향함.
  //    한쪽이 뒤로 돌아선 경계(카메라 반대쪽을 향한 벽의 윗모서리 등)는 화면에서 바위 쪽이 풀 쪽 뒤에 겹쳐 왼쪽·오른쪽으로 가를 수 없음 → 그런 곳은 처음 경계 그대로
  const seen = (c, a, b) => { let n = 0, v = 0; for (let k = Math.max(0, a - 1); k < Math.min(c.eds.length, b + 1); k++) { n++; v += EV[c.eds[k]]; } return n > 0 && v === n ? 1 : 0; };      // 앞뒤 모서리까지 모두 보여야 함
  const dist3 = (a, b) => Math.hypot(px(a) - px(b), py(a) - py(b), pz(a) - pz(b));
  const lineA = [], lineB = [];
  for (const c of chains) {
    const ks = c.keep, M = c.ids.length;
    // 각진 선: 곧은 토막에서 조금만 벗어난 점은 뺌(끝점은 그대로)
    const kb = new Uint8Array(ks.length); kb[0] = kb[ks.length - 1] = 1;
    const st = [[0, ks.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(); let md = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = segD(c.ids[ks[i]], c.ids[ks[a]], c.ids[ks[b]]); if (d > md) { md = d; mi = i; } }
      if (mi >= 0 && md > o.simplify) { kb[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    const sb = ks.filter((_, i) => kb[i]), XB = new Float64Array(sb.length * 3), SB = new Float64Array(sb.length * 3);
    sb.forEach((k, i) => { const v = c.ids[k]; XB[i * 3] = px(v); XB[i * 3 + 1] = py(v); XB[i * 3 + 2] = pz(v); for (let j = 0; j < 3; j++) SB[i * 3 + j] = c.S[k * 3 + j]; });
    const mapB = new Int32Array(M), visB = new Uint8Array(Math.max(0, sb.length - 1));
    for (let j = 0; j + 1 < sb.length; j++) { for (let k = sb[j]; k <= sb[j + 1]; k++) mapB[k] = j; visB[j] = seen(c, sb[j], sb[j + 1]); }
    lineB.push(finish({ X: XB, S: SB, closed: c.closed, map: mapB, vis: visB })); stats.angularPts += sb.length;
    // 부드러운 선: 편 줄을 고른 간격으로 다시 찍고(바위 쪽 방향도 그 자리에 맞게) 이웃과 고르게 폄
    const XA = [], SA = [], mapA = new Int32Array(M), visA = [];
    for (let i = 0; i + 1 < ks.length; i++) {
      const a = c.ids[ks[i]], b = c.ids[ks[i + 1]], n = Math.max(1, Math.round(dist3(a, b) / o.step)), base = XA.length / 3;
      const vs = seen(c, ks[i], ks[i + 1]); for (let j = 0; j < n; j++) visA.push(vs);
      for (let k = ks[i]; k <= ks[i + 1]; k++) mapA[k] = Math.min(base + n - 1, base + Math.floor((k - ks[i]) / Math.max(1, ks[i + 1] - ks[i]) * n));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        XA.push(px(a) + (px(b) - px(a)) * t, py(a) + (py(b) - py(a)) * t, pz(a) + (pz(b) - pz(a)) * t);
        for (let q = 0; q < 3; q++) SA.push(c.S[ks[i] * 3 + q] * (1 - t) + c.S[ks[i + 1] * 3 + q] * t);
      }
    }
    const last = ks[ks.length - 1], lv = c.ids[last];
    XA.push(px(lv), py(lv), pz(lv)); for (let q = 0; q < 3; q++) SA.push(c.S[last * 3 + q]);
    const X = Float64Array.from(XA), S = Float64Array.from(SA), m = X.length / 3;
    const passes = Math.round(2 * (o.sigma / o.step) ** 2), tmp = new Float64Array(m * 3);
    for (const A of [X, S]) for (let p = 0; p < passes; p++) {
      for (let i = 0; i < m; i++) {
        let l = i - 1, r = i + 1;
        if (c.closed) { if (l < 0) l = m - 2; if (r > m - 1) r = 1; }
        else if (l < 0 || r > m - 1) { for (let q = 0; q < 3; q++) tmp[i * 3 + q] = A[i * 3 + q]; continue; }      // 끝점은 그대로
        for (let q = 0; q < 3; q++) tmp[i * 3 + q] = 0.5 * A[i * 3 + q] + 0.25 * (A[l * 3 + q] + A[r * 3 + q]);
      }
      A.set(tmp);
    }
    if (c.closed && m > 1) for (let q = 0; q < 3; q++) { X[(m - 1) * 3 + q] = X[q]; S[(m - 1) * 3 + q] = S[q]; }
    lineA.push(finish({ X, S, closed: c.closed, map: mapA, vis: Uint8Array.from(visA) })); stats.smoothPts += m;
  }
  // 5) 점마다 '지형 면을 따라 가장 가까운 경계 점'(처음 경계, reach m 까지): 그 경계 둘레의 다듬은 선에서만 잼.
  //    앞에 있는 다른 바위 덩어리가 화면에서 뒤쪽 경계와 겹쳐도, 면을 따라서는 멀어서 헷갈리지 않음
  const nb = new Map();      // 점 → [이웃 점, 길이, …]
  for (const [a, b] of em.values()) { const l = dist3(a, b); for (const [x, y] of [[a, b], [b, a]]) { let r = nb.get(x); if (!r) nb.set(x, r = []); r.push(y, l); } }
  const srcC = new Int32Array(NV).fill(-1), srcK = new Int32Array(NV), gd = new Float64Array(NV).fill(Infinity);
  const heap = [], push = (d, v) => { heap.push([d, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  chains.forEach((c, ci) => { for (let k = 0; k < c.ids.length - (c.closed ? 1 : 0); k++) { const v = c.ids[k]; if (gd[v] > 0) { gd[v] = 0; srcC[v] = ci; srcK[v] = k; push(0, v); } } });
  while (heap.length) {
    const [d, v] = pop(); if (d > gd[v]) continue;
    const r = nb.get(v); if (!r) continue;
    for (let j = 0; j < r.length; j += 2) {
      const y = r[j], nd = d + r[j + 1];
      if (nd < gd[y] && nd <= o.reach) { gd[y] = nd; srcC[y] = srcC[v]; srcK[y] = srcK[v]; push(nd, y); }
    }
  }
  const lb = o.band, sd = [0, 0], tg = new Uint8Array(NV);
  for (let t = 0; t < T; t++) if (!isRock[t]) for (let j = 0; j < 3; j++) tg[vid[t * 3 + j]] = 1;
  const orig = new Float32Array(NV);
  for (let v = 0; v < NV; v++) orig[v] = tr[v] && tg[v] ? 0 : (tr[v] ? 1 : -1) * Math.min(lb, gd[v]);
  const [DL, DA, DB] = o.hold;      // 처음 경계에서 벗어나도 되는 거리(면을 따라 m) · 깊이 확인(화면 거리 × DA + DB 보다 깊이 차가 크면 다른 면)
  // 다듬은 선 L 의 토막 j 둘레(±W)에서 화면 거리(바위 쪽 +)와 가장 가까운 토막. 안 보이는 토막, 깊이가 크게 다른 자리(앞에 있는 다른 면)는 건너뜀
  const sdist = (L, j, W, q0, q1, qz) => {
    const U = L.U, N = L.N, ns = L.X.length / 3 - 1;
    let bd = Infinity, bs = -1, btt = 0;
    for (let k = -W; k <= W; k++) {
      let i = j + k;
      if (L.closed) i = ((i % ns) + ns) % ns; else if (i < 0 || i >= ns) continue;
      if (!L.O[i]) continue;
      const dx = U[i * 2 + 2] - U[i * 2], dy = U[i * 2 + 3] - U[i * 2 + 1], l2 = dx * dx + dy * dy;
      if (l2 < 1e-12) continue;
      const t = Math.max(0, Math.min(1, ((q0 - U[i * 2]) * dx + (q1 - U[i * 2 + 1]) * dy) / l2));
      const d = Math.hypot(q0 - U[i * 2] - t * dx, q1 - U[i * 2 + 1] - t * dy);
      if (d < bd && Math.abs(qz - (L.Zd[i] + (L.Zd[i + 1] - L.Zd[i]) * t)) <= DA * d + DB) { bd = d; bs = i; btt = t; }
    }
    if (bs < 0) return false;
    const cx = U[bs * 2] + (U[bs * 2 + 2] - U[bs * 2]) * btt, cy = U[bs * 2 + 1] + (U[bs * 2 + 3] - U[bs * 2 + 1]) * btt;
    let nx = N[bs * 2], ny = N[bs * 2 + 1];
    if (btt >= 1) { let j2 = bs + 1; if (L.closed) j2 %= ns; if (j2 < ns) { nx += N[j2 * 2]; ny += N[j2 * 2 + 1]; } }      // 꺾인 곳: 두 토막의 법선을 합침(안 보이는 토막은 0)
    const s = (q0 - cx) * nx + (q1 - cy) * ny;
    sd[0] = btt > 0 && btt < 1 ? s : (s >= 0 ? bd : -bd); sd[1] = bs;
    return true;
  };
  const field = (lines, W) => {
    const out = new Float32Array(NV), seg = new Int32Array(NV).fill(-1);
    for (let v = 0; v < NV; v++) {
      const c = srcC[v];
      if (c < 0 || !sdist(lines[c], lines[c].map[srcK[v]], W, Q[v * 2], Q[v * 2 + 1], Z(px(v), py(v), pz(v)))) { out[v] = orig[v]; continue; }
      out[v] = Math.max(orig[v] - DL, Math.min(orig[v] + DL, sd[0])); seg[v] = sd[1];      // 처음 경계에서 DL 넘게 벗어나지 않게
    }
    return { out, seg };
  };
  const FA = field(lineA, o.win[0]), FB = field(lineB, o.win[1]);
  // 6) 그리는 점마다(셰이더) 선을 그대로 재도록: 선의 점을 자료 그림 한 장에 차례로(화면 자리 u, w, 깊이, 그 점에서 시작하는 토막의 바위 쪽 ±1·안 보이면 0),
  //    삼각형마다 '어디서부터 몇 토막을 재면 되는지' 두 묶음(꼭짓점들이 경계의 두 갈래에 걸치는 좁은 곳). 선에서 먼 삼각형은 0 토막(점마다 잰 값으로 충분)
  const PACKW = 1024, WRAP = o.wrap, MAXC = o.maxSeg, offs = [[], []];
  let total = 0;
  [lineA, lineB].forEach((lines, mi) => lines.forEach((L) => { offs[mi].push(total); total += L.X.length / 3 + (L.closed ? WRAP : 0); }));
  const data = new Float32Array(Math.ceil(total / PACKW) * PACKW * 4);
  [lineA, lineB].forEach((lines, mi) => lines.forEach((L, li) => {
    const m = L.X.length / 3, ns = m - 1, n = m + (L.closed ? WRAP : 0);
    for (let i = 0; i < n; i++) {
      const k = L.closed && ns > 0 ? i % ns : i, sg = Math.max(0, Math.min(ns - 1, k)), o4 = (offs[mi][li] + i) * 4;
      data[o4] = L.U[k * 2]; data[o4 + 1] = L.U[k * 2 + 1]; data[o4 + 2] = L.Zd[k]; data[o4 + 3] = ns > 0 ? L.O[sg] : 0;
    }
  }));
  const triSeg = [new Float32Array(T * 4), new Float32Array(T * 4)];
  [[lineA, FA, o.pad[0]], [lineB, FB, o.pad[1]]].forEach(([lines, F, pad], mi) => {
    const TS = triSeg[mi];
    for (let t = 0; t < T; t++) {
      let mixed = false, sg0 = 0, minA = Infinity, maxE = 0, any = false;
      const iv = [];      // [줄, 시작, 끝]
      for (let j = 0; j < 3; j++) {
        const v = vid[t * 3 + j], f = F.out[v], sgn = f >= 0 ? 1 : -1;
        if (j === 0) sg0 = sgn; else if (sgn !== sg0) mixed = true;
        minA = Math.min(minA, Math.abs(f)); maxE = Math.max(maxE, d2(v, vid[t * 3 + (j + 1) % 3]));
        if (F.seg[v] >= 0) { any = true; iv.push([srcC[v], F.seg[v] - pad, F.seg[v] + pad]); }
      }
      if (!any || (!mixed && minA > Math.max(o.near, maxE))) continue;      // 선에서 먼 삼각형
      // 같은 줄의 구간끼리 합침(닫힌 고리는 이음매를 넘는 것도 이어서)
      const out = [];
      for (const [c, a, b] of iv) {
        const ns = lines[c].X.length / 3 - 1;
        let A = a, B = b, merged = false;
        for (const r of out) {
          if (r[0] !== c) continue;
          let sh = 0; if (lines[c].closed) sh = ns * Math.round((r[1] - A) / ns);
          if (A + sh <= r[2] + 1 && B + sh >= r[1] - 1) { r[1] = Math.min(r[1], A + sh); r[2] = Math.max(r[2], B + sh); merged = true; break; }
        }
        if (!merged) out.push([c, A, B]);
      }
      let n = 0;
      for (const [c, a0, b0] of out) {
        if (n >= 2) break;
        const L = lines[c], ns = L.X.length / 3 - 1;
        let a = a0, b = b0;
        if (L.closed) { while (a < 0) { a += ns; b += ns; } while (a >= ns) { a -= ns; b -= ns; } b = Math.min(b, ns + WRAP - 1); }
        else { a = Math.max(0, a); b = Math.min(ns - 1, b); }
        if (b < a || b - a + 1 > MAXC) continue;
        TS[t * 4 + n * 2] = offs[mi][c] + a; TS[t * 4 + n * 2 + 1] = b - a + 1; n++;
      }
    }
  });
  stats.packTexels = total; stats.packRows = data.length / 4 / PACKW;
  return { smooth: FA.out, angular: FB.out, lines: { smooth: lineA, angular: lineB }, pack: { data, width: PACKW, height: data.length / 4 / PACKW, axes: [ax, ay, az, bx, by, bz, vx, vy, vz], hold: o.hold }, triSeg, stats };

  // 토막마다 화면에서의 자리(U)·바위 쪽 법선(N: 화면에서 토막에 수직, 바위 쪽을 향함)
  function finish(L) {
    const { X, S } = L, m = X.length / 3, U = new Float64Array(m * 2), N = new Float64Array(Math.max(0, m - 1) * 2);
    for (let i = 0; i < m; i++) { U[i * 2] = u(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]); U[i * 2 + 1] = w(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]); }
    let vote = 0;
    const raw = new Float64Array(Math.max(0, m - 1));
    for (let i = 0; i + 1 < m; i++) {
      const dx = U[i * 2 + 2] - U[i * 2], dy = U[i * 2 + 3] - U[i * 2 + 1], l = Math.hypot(dx, dy);
      if (l < 1e-9) continue;
      const lx = -dy / l, ly = dx / l;      // 토막의 왼쪽
      const sx = (S[i * 3] + S[i * 3 + 3]) / 2, sy = (S[i * 3 + 1] + S[i * 3 + 4]) / 2, sz = (S[i * 3 + 2] + S[i * 3 + 5]) / 2;
      const su = u(sx, sy, sz), sw = w(sx, sy, sz), sl = Math.hypot(su, sw) || 1;
      raw[i] = (su * lx + sw * ly) / sl; vote += raw[i] * l;
      N[i * 2] = lx; N[i * 2 + 1] = ly;
    }
    // 바위 쪽이 왼쪽인지 오른쪽인지: 토막마다(분명할 때), 애매하면 그 줄 전체의 다수결. 안 보이는 토막은 0
    const O = new Int8Array(Math.max(0, m - 1)), Zd = new Float64Array(m);
    for (let i = 0; i + 1 < m; i++) { const s = (Math.abs(raw[i]) > 0.3 ? Math.sign(raw[i]) : (vote >= 0 ? 1 : -1)) * (L.vis[i] ? 1 : 0); O[i] = s; N[i * 2] *= s; N[i * 2 + 1] *= s; }
    for (let i = 0; i < m; i++) Zd[i] = Z(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
    L.U = U; L.N = N; L.O = O; L.Zd = Zd; return L;
  }
}
