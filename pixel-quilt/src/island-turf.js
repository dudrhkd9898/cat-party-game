// 냥봉섬 풀결: 풀 면 전체를 덮는 '세운 풀 그림' (2026-12-10 사용자: 풀은 세운 그림이어야 한다. beatender 와 같은 방식)
//   - 넓적한 풀 조각을 화면을 보게 세워 풀 면에 고르게 심는다(화면에서 본 간격이 고르게: 가로 0.25m, 세로 0.12m 칸마다 하나).
//   - 풀 그림의 한 칸 = 화면의 한 칸(2026-12-10 사용자: 왜 풀만 픽셀이 큰가, 돌과 비율을 맞출 것). 바위는 모양을 화면 칸에 맞춰 그때그때 다시 그리지만
//     풀은 정해진 크기의 그림이라, 거리나 픽셀 굵기를 바꾸면 그림 칸만 커지거나 뭉개졌다 → 풀의 크기(m)는 그대로 두고,
//     지금 화면의 칸 수에 맞춰 그림을 새로 그리고(같은 모양을 더 잘게 또는 더 굵게) 조각의 자리도 화면 칸에 맞춘다. 화면 칸 수가 바뀌면 다시 심음.
//   - 조각마다 제 뿌리 자리의 풀 바탕색 한 가지를 띤다(색은 island-look.js 의 turfMaterial 이 뿌리 자리에서 계산) → 색 구역의 경계가 풀 모양이 됨.
//   - 겹친 조각의 앞뒤 = 선 자리 그대로(카메라에 가까운 조각이 앞). 자리가 칸 안에서 무작위라 겹치는 모양도 제각각.
//     (억지로 앞뒤를 섞으려고 조각을 카메라 쪽으로 당겨 보았으나, 뒤에 선 풀이 고양이 몸을 가로질러 그려져서 뺌)
//   - 다른 색 풀 몇 가닥(듬성듬성): 조금 떨어진 자리의 색을 띰 → 이웃 구역 가까이에서만 다른 색으로 보임.
//   - 심을 자리(풀 면, 바위 테의 돌 윗면·모래·마른 땅 제외)는 화면의 표면 규칙 그대로: 지형을 위에서 내려다보고 찍은 지도를 읽어 옴.
//     돌 위로 넘어온 이끼 자리(풀색으로 칠한 곳)에도 똑같이 심음(2026-12-11 사용자: 돌을 침범한 풀을 칠한 부분도 동일하게 풀을 깔아줘). 그 자리의 조각은 칠한 색(둘레보다 짙은 초록)을 띰.
//   - 풀 그림 = 사용자가 그린 그림(2026-12-11: 풀 조각 3장 + 풀 가닥 묶음 3장, 한 장 80×40칸, 360줄·거리 3m 기준. public/island/turf-user.png·json ← tools/island/turf_sheet.py).
//     그린 기준 화면에서는 그림 그대로(한 칸 = 화면 한 칸), 다른 거리에서는 같은 그림을 그 화면의 칸 수로 옮겨 그림. 그림 파일이 없으면 아래 TIPS·BLADES 로 그린 임시 그림.
//   - 여러 색으로 그린 풀 그림도 읽음(tools/island/turf_sheet_shaded.py 가 만든 것: json 에 tones). 그림의 색은 쓰지 않고 '밝기 단계'만 가져와,
//     자리마다 풀 바탕색 × 단계별 배수로 칠함(어두운 단계는 차갑게 어둡게, 밝은 단계는 노랗게 밝게) → 우리 풀밭 색 계열 그대로 풀잎의 명암이 보임.
//     심는 간격은 풀 한 장의 크기에 비례(작은 그림이면 촘촘하게).
//   - 포인트 포기(2026-12-11 사용자: 바닥에 깔리는 풀은 가는 잎 그림으로 → 둥근 잎 그림은 듬성듬성 포인트로): 둘째 그림(turf-clump.png·json)의 풀 조각을
//     큰 칸(CLUMP)마다 드문드문 하나씩 심은 물체를 따로 만듦(buildTurf 의 sparse). 색·그림자·화면 칸 맞춤은 깔리는 풀과 같음.
//     포기가 깔린 풀에 묻히지 않게, 깔리는 풀은 포기 바로 앞 한 줄을 비움(buildTurf 의 clear). 포기를 카메라 쪽으로 당기는 방법은 쓰지 않음(뒤에 선 포기가 고양이 몸을 가로지름).
//   - 눕혀 칠하기(2026-12-11 사용자: 바탕풀은 눕혀서 칠해줘, 단 바탕 모서리부분 튀어나오는 건 유지, 칠하는 밀도를 낮춰줘 → buildTurf 의 pick.flat):
//     같은 그림을 땅 면에 눕혀 '땅에 칠한 그림'으로. 화면에서는 세운 그림과 같은 자리·같은 모양(그림 한 칸 = 화면 한 칸 그대로)이고 깊이만 땅이라,
//     세운 풀·포기·고양이에 늘 가려짐. 눕히면 그림이 풀밭 밖(뒤의 바위·벽, 낭떠러지)으로 나가는 가장자리 조각만 전처럼 세워 둠(풀밭 가장자리에서 튀어나와 보이게).
//     같은 날 옅은 판·진한 판도 같은 방식으로 눕힘(사용자: 세운 풀은 벽 밑동·바위 테 둘레·포인트에만 → 한번 시도해보자). 바위 테 위 이끼 자리의 조각은 늘 세움.
//     그 뒤 구역별 밀도로 다시 세움(사용자: 바탕풀 9분의 1, 가장 푸른 구역 5분의 1, 벽 밑동·바위 테 둘레 6분의 1, 초록 구역 9분의 1, 가장 노란 구역 12분의 1 → island-slice.js 의 GRADE1).
//     2차: 초록 구역 절반·가장 노란 구역 1/3·가장 푸른 구역과 벽 밑동·바위 테 둘레 2배·눕힌 풀 절반(→ GRADE2).
//     3차: 누운 풀은 2갈래 풀만, 초록 구역 1.5배, 가장 푸른 구역 0.8배(→ GRADE).
//   - 포인트 풀 두 가지(2026-12-11 사용자: 포인트 풀 첫번째 이미지는 군데군데 뭉쳐서 세워 작은 군락을 이루도록, 두번째 군데군데 하나씩 세워 포인트를 줄 것):
//     COLONY = 가는 잎 그림(turf-colony)을 큰 칸마다 한 무리씩(가운데 큰 포기 + 가끔 옆에 큰 포기 하나 더 + 앞쪽에 작은 싹 두세 개),
//     POINT = 둥근 잎 그림(turf-point)을 큰 칸마다 하나씩(무리와 겹치는 자리는 뺌). 둘 다 buildTurf 의 sparse 로 심음. 전의 포인트 포기(CLUMP)는 비교용으로 남김.
import * as THREE from 'three';

const SIZE = [24 / 64, 12 / 64];       // 풀 조각의 크기(m): 가로 · 화면에서 본 세로. 기준 화면(거리 10m·360줄 → 1m = 64칸)에서 24×12칸 (2026-12-10 사용자: 기준을 360줄로. 그 전에는 162줄 화면에서 12×6칸 = 12/29 × 6/29 m)
/** 풀 조각 네 가지의 모양: 아래 절반은 몸통, 그 위로 솟는 풀잎 끝들 [왼쪽 끝, 꼭대기, 오른쪽 끝, 높이]. 눈금 = 가로 0~12, 높이 0~3(몸통 위). 모양을 바꾸려면 이 숫자만 고치면 됨 */
const TIPS = [
  [[1, 2.5, 4, 2], [5.5, 6.5, 7.5, 1], [7.5, 8.5, 11, 3]],
  [[-0.5, 0.5, 1.5, 1], [2.2, 3.5, 6, 3], [7.5, 9.5, 11.5, 2]],
  [[-0.5, 1.5, 3.5, 2], [4.5, 7, 9.5, 2], [9.5, 10.5, 11.5, 1]],
  [[0.5, 1.5, 2.5, 1], [2.5, 4.5, 6.5, 2], [6.2, 9.5, 11, 3]],
];
/** 풀 몇 가닥 네 가지: 가닥마다 [밑 x, 밑 y, 끝 x, 끝 y]. 눈금 = 가로 0~12, 세로 0~6(아래가 0). 굵기는 그림 폭 24칸까지는 화면 한 칸, 그보다 잘게 그릴 때는 비율대로 굵어짐. 밑 y 는 0.25: 세로 12칸으로 그려도 맨 아랫줄에서 시작하게 */
const BLADES = [
  [[5.5, 0.25, 3.5, 3.5], [5.5, 0.25, 5.5, 4.5], [5.5, 0.25, 7.5, 3.5]],
  [[6.5, 0.25, 4.5, 4.5], [6.5, 0.25, 7.5, 4.5], [6.5, 0.25, 8.5, 2.5]],
  [[6.5, 0.25, 5.5, 3.5], [6.5, 0.25, 7.5, 3.5]],
  [[5.5, 0.25, 3.5, 4.5], [5.5, 0.25, 6.5, 3.5], [5.5, 0.25, 8.5, 2.5]],
];
const CELL = [0.25, 0.12];             // 풀 조각을 심는 칸(화면에서 본 가로·세로 m)
export const CLUMP = { cell: [0.9, 0.45], chance: 0.6, halfK: 0.48, frontK: 0.7 };   // 포인트 포기: 심는 칸(화면에서 본 가로·세로 m) · 칸마다 있을 확률(거리 3m 화면 3 × 1.7m 에 네댓 포기쯤) · 포기 바로 앞에는 깔리는 풀을 심지 않음(포기가 풀에 묻히지 않게): 좌우 = 포기 그림 폭 × halfK, 아래로 = 깔리는 풀 그림 높이 × frontK
/** 깔리는 풀이 포기 앞을 얼마나 비울지(buildTurf 의 clear 에 줌). 그림 크기에 맞춤: 둥근 잎 그림(포기 53칸·풀 33칸)에서 좌우 0.12m·아래로 0.11m 였던 값.
 *  spot = 포인트 풀의 심는 법(기본 CLUMP, 아니면 COLONY·POINT). 여러 가지를 비우려면 목록으로 줌 */
export function clumpClear(cover, clump, spot = CLUMP) { return { ...spot, half: clump.size[0] * spot.halfK, front: (cover ? cover.size[1] : SIZE[1]) * spot.frontK }; }
// 포인트 풀(2026-12-11): 큰 칸(cell, 화면에서 본 가로·세로 m)마다 chance 의 확률로. seed0 = 자리 주사위(서로 다른 자리에 서게) · halfK·frontK = CLUMP 와 같음
//   members = 한 무리의 풀들: k = 고를 그림 번호(앞 4장 = 큰 포기, 뒤 4장 = 작은 싹) · dx·dy = 무리 가운데에서 떨어진 자리(화면 m. dy 가 + 면 뒤쪽 = 화면 위) · p = 있을 확률 · mirror = 왼쪽·오른쪽 무작위
//   reach = members 가 가운데에서 벗어나는 가장 먼 거리(가로, 세로 m)
export const COLONY = { cell: [1.3, 0.65], chance: 0.55, seed0: 300, halfK: 0.48, frontK: 0.7, reach: [0.1, 0.07], members: [
  { k: [0, 4], dx: [-0.02, 0.02], dy: [0.01, 0.03] },                          // 가운데 큰 포기(조금 뒤)
  { k: [0, 4], dx: [0.04, 0.08], dy: [0.0, 0.03], p: 0.4, mirror: true },      // 옆에 큰 포기 하나 더(가끔)
  { k: [4, 8], dx: [-0.1, -0.04], dy: [-0.04, -0.01], p: 0.9 },                // 왼쪽 앞 싹
  { k: [4, 8], dx: [0.04, 0.1], dy: [-0.04, -0.01], p: 0.9 },                  // 오른쪽 앞 싹
  { k: [4, 8], dx: [-0.03, 0.03], dy: [-0.07, -0.04], p: 0.5 },                // 가운데 앞 싹
] };
export const POINT = { cell: [0.9, 0.45], chance: 0.5, seed0: 500, halfK: 0.48, frontK: 0.7 };
const APART = { half: 0.22, front: 0.12, back: 0.12 };      // 하나씩 서는 포인트 풀은 무리에서 이만큼(화면 m) 떨어진 자리에만
const FRONT = { step: 0.02, reach: 0.2 };   // 이끼 자리의 맨 앞줄 찾기: 카메라 쪽으로 이 간격(m)씩 가 보고, 이 거리 안에서 심을 자리가 끝나면 그 끝에 한 포기 더
const LIE = { lift: 0.03, tol: 0.12 };      // 눕힌 풀: 땅에서 카메라 쪽으로 띄우는 거리(m. 땅의 작은 굴곡에 그림이 묻히지 않게. 보는 방향으로 띄우므로 화면 자리는 그대로) · 가장자리 찾기에서 같은 땅으로 보는 높이 차(m)
const EMPTY = new THREE.DataTexture(new Uint8Array(4), 1, 1); EMPTY.needsUpdate = true;   // 다 투명한 그림: 눕힌 풀은 선 긋는 단계에서 없는 것으로(땅에 칠한 것이라 선·번호는 땅 그대로)
const STRAY = { cell: [0.3, 0.2], chance: 0.3, reach: 0.8, lift: 0.04 };   // 다른 색 풀 가닥: 심는 칸 · 칸마다 있을 확률 · 색을 따오는 거리(그 절반 ~ 전부, m) · 같은 자리의 풀 조각보다 앞에 오게 카메라 쪽으로 당기는 거리(m)

/** 사용자가 그린 풀 그림 읽기(base 폴더의 <name>.json·png. 기본 turf-user = 바닥에 깔리는 풀, turf-clump = 포인트 포기). 돌려주는 것 = { cell:[가로, 세로], tufts, strays, size:[m, m], W, on } (on = 칠한 칸 1, 위 줄부터). 없거나 못 읽으면 null → 임시 그림을 씀 */
export async function loadTurfArt(base = './island/', name = 'turf-user') {
  try {
    const meta = await (await fetch(base + name + '.json')).json(); meta.strays = meta.strays || 0;
    const img = await new THREE.ImageLoader().loadAsync(base + meta.file);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, on = new Uint8Array(c.width * c.height);
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    if (c.width !== meta.cell[0] * (meta.tufts + meta.strays) || c.height !== meta.cell[1] || !meta.tufts) throw new Error('그림 크기와 장 수가 맞지 않음');
    let tone = null;                                     // 여러 색으로 그린 그림(json 에 tones 가 있음): 칸마다 밝기 단계 번호(회색 밝기 = 255 × (번호 + 1) / 단계 수)
    if (meta.tones) { tone = new Uint8Array(on.length); for (let i = 0; i < on.length; i++) tone[i] = Math.max(0, Math.min(meta.tones.length - 1, Math.round(d[i * 4] * meta.tones.length / 255) - 1)); }
    return { ...meta, W: c.width, on, tone };
  } catch (e) { console.warn(`풀 그림(${name})을 못 읽음`, e); return null; }
}
/** 풀 그림(풀 조각들 + 풀 가닥 묶음들)을 가로 w칸·세로 h칸으로 한 장에 가로로 늘어놓음. 흰색, 칠하지 않는 칸만 투명. art = 사용자 그림(없으면 임시 그림 여덟 가지를 그림) */
function turfTexture(w, h, art) {
  if (art) {
    const [sw, sh] = art.cell, K = art.tufts + art.strays, d = new Uint8Array(K * w * h * 4).fill(255);
    const S = sw === w && sh === h ? 1 : 4;               // 그린 크기 그대로면 칸마다 그대로, 다른 크기로 옮길 때는 칸마다 4×4 곳을 찍어 칠해진 비율을 봄
    const cnt = art.tone ? new Uint16Array(art.tones.length) : null;   // 찍은 곳들의 밝기 단계를 세어 가장 많은 단계를 씀
    for (let k = 0; k < K; k++) {
      const need = (k < art.tufts ? 0.5 : 0.25) * S * S;  // 풀 조각은 절반 넘게 칠해진 칸만, 가는 풀 가닥은 1/4 만 칠해져도(줄였을 때 가닥이 사라지지 않게)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let hit = 0;
        for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
          const px = Math.min(sw - 1, Math.floor((x + (a + 0.5) / S) * sw / w)), py = Math.min(sh - 1, Math.floor((y + (b + 0.5) / S) * sh / h));
          const at = (sh - 1 - py) * art.W + k * sw + px;                         // 받은 그림은 위 줄부터, 우리 그림은 아래 줄부터
          if (art.on[at]) { hit++; if (cnt) cnt[art.tone[at]]++; }
        }
        const o = (y * K * w + k * w + x) * 4;
        if (hit < need) d[o + 3] = 0;
        else if (cnt) {                                    // 밝기 단계가 있는 그림: 색 자리에 '풀 바탕색에 곱할 값'을 적어 둠(128 = 1배. island-look 의 turfMaterial 이 읽음)
          let t = 0; for (let i = 1; i < cnt.length; i++) if (cnt[i] > cnt[t]) t = i;
          for (let i = 0; i < 3; i++) d[o + i] = Math.max(0, Math.min(255, Math.round(art.tones[t][i] * 128)));
        }
        if (cnt) cnt.fill(0);
      }
    }
    const tex = new THREE.DataTexture(d, K * w, h); tex.needsUpdate = true;
    return tex;
  }
  const d = new Uint8Array(8 * w * h * 4).fill(255), sx = w / 12;
  const on = new Uint8Array(8 * w * h), put = (k, x, y) => { if (x >= 0 && x < w && y >= 0 && y < h) on[y * 8 * w + k * w + x] = 1; };   // y = 0 이 아래 줄
  const body = Math.max(1, Math.round(h / 2)), sy = (h - body) / 3;
  TIPS.forEach((tips, k) => {
    for (let x = 0; x < w; x++) {
      const xd = (x + 0.5) / sx;       // 이 칸의 가운데가 눈금으로 어디인지
      let top = 0;
      for (const [x0, xp, x1, th] of tips) {
        const peak = Math.floor(xp * sx) === x;                                  // 꼭대기가 든 칸은 제 높이를 다 줌(가는 풀잎 끝이 사라지지 않게)
        top = Math.max(top, peak ? Math.max(1, Math.round(th * sy)) : Math.round(th * sy * Math.max(0, Math.min((xd - x0) / (xp - x0), (x1 - xd) / (x1 - xp)))));
      }
      for (let y = (h > 2 && (xd < 1 || xd > 11)) ? 1 : 0; y < body + top; y++) put(k, x, y);   // 밑줄의 양 끝은 비움(네모난 모서리가 안 보이게)
    }
  });
  BLADES.forEach((lines, k) => {
    for (const [x0, y0, x1, y1] of lines) {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0) * sx, Math.abs(y1 - y0) * h / 6)) * 2;
      for (let t = 0; t <= n; t++) {
        const x = Math.floor((x0 + (x1 - x0) * t / n) * sx), y = Math.floor((y0 + (y1 - y0) * t / n) * h / 6);
        const th = Math.max(1, Math.round(w / 24 * (1 - 0.7 * t / n)));          // 가닥의 굵기: 그림이 24칸 폭일 때 1칸, 더 잘게 그릴 때는 같은 비율로 굵게(밑이 굵고 끝이 가늘게). 80칸 폭이면 밑 3칸 → 끝 1칸
        for (let i = 0; i < th; i++) put(4 + k, x - ((th - 1) >> 1) + i, y);
      }
    }
  });
  on.forEach((v, i) => { if (!v) d[i * 4 + 3] = 0; });
  const tex = new THREE.DataTexture(d, 8 * w, h); tex.needsUpdate = true;
  return tex;
}
/** 칸마다 정해진 무작위 값 0~1 (같은 칸·같은 번호면 늘 같은 값) */
function rnd(i, j, s) {
  let h = Math.imul(i, 0x8da6b343) ^ Math.imul(j, 0xd8163841) ^ Math.imul(s, 0xcb1ab31f);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** 큰 칸 (i, j)에 서는 포인트 풀의 자리들(화면에서 본 좌표 qx, qy · 무리 안의 번호 m). 없으면 빈 목록.
 *  sp.members 가 없으면 칸마다 하나(m = -1. 전의 포인트 포기와 같은 주사위). buildTurf 의 sparse 와 nearClump 가 같이 씀 */
function pointSites(sp, i, j) {
  const s = 101 + (sp.seed0 || 0);
  if (rnd(i, j, s + 3) >= sp.chance) return [];
  const x0 = (i + rnd(i, j, s)) * sp.cell[0], y0 = (j + rnd(i, j, s + 1)) * sp.cell[1];
  if (!sp.members) return [{ qx: x0, qy: y0, m: -1 }];
  const out = [], at = (v, t) => v[0] + (v[1] - v[0]) * t;
  sp.members.forEach((mb, m) => {
    const r = s + 10 + m * 8;
    if (rnd(i, j, r) >= (mb.p ?? 1)) return;
    const side = mb.mirror && rnd(i, j, r + 1) < 0.5 ? -1 : 1;
    out.push({ qx: x0 + side * at(mb.dx, rnd(i, j, r + 2)), qy: y0 + at(mb.dy, rnd(i, j, r + 3)), m });
  });
  return out;
}
/** 화면에서 본 자리 (qx, qy)가 포인트 풀의 바로 앞인지(포인트 풀 자리 = pointSites. 목록으로 주면 그중 하나라도).
 *  c = clumpClear 가 준 값: 포인트 풀이 이 자리보다 위(뒤)로 -back ~ front, 좌우로 half 안에 있으면 */
function nearClump(cs, qx, qy) {
  for (const c of Array.isArray(cs) ? cs : [cs]) {
    const [rx, ry] = c.reach || [0, 0], back = c.back ?? 0.02;
    const j0 = c.members ? Math.floor((qy - back - ry) / c.cell[1]) : Math.floor(qy / c.cell[1]);      // 하나씩 서는 것은 전과 같은 범위(전의 포인트 포기가 그대로 나오게)
    for (let j = j0, j1 = Math.floor((qy + c.front + ry) / c.cell[1]); j <= j1; j++) {
      for (let i = Math.floor((qx - c.half - rx) / c.cell[0]), i1 = Math.floor((qx + c.half + rx) / c.cell[0]); i <= i1; i++) {
        for (const p of pointSites(c, i, j)) {
          const dx = p.qx - qx, dy = p.qy - qy;
          if (Math.abs(dx) < c.half && dy > -back && dy < c.front) return true;
        }
      }
    }
  }
  return false;
}
/** 하나씩 서는 포인트 풀(POINT)이 무리(COLONY)를 피하게 할 때 buildTurf 의 clear 에 줄 값 */
export const apartFrom = (spot) => ({ ...spot, ...APART });
/** 풀을 심을 자리 지도: 지형을 위에서 내려다보고 찍음(island-look 의 표면 규칙 그대로). 돌려주는 함수 (x, y, z) → 0 = 심지 않는 자리, 1 = 풀 면, 2 = 돌 위로 넘어온 이끼 자리 */
export function grassMask(renderer, look, group) {
  const box = new THREE.Box3().setFromObject(group), U = look.uniforms;
  const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z, pxm = Math.min(25, 2048 / Math.max(sx, sz));
  const w = Math.ceil(sx * pxm), h = Math.ceil(sz * pxm);
  const cam = new THREE.OrthographicCamera(box.min.x, box.max.x, -box.min.z, -box.max.z, 0.1, box.max.y - box.min.y + 20);
  cam.position.set(0, box.max.y + 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4);
  const keep = [U.uIslDebug.value, U.uIslGrassOn.value, renderer.getRenderTarget()];
  U.uIslDebug.value = 4; U.uIslGrassOn.value = 1;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(group, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
  renderer.setRenderTarget(keep[2]); U.uIslDebug.value = keep[0]; U.uIslGrassOn.value = keep[1]; rt.dispose();
  const at = (x, z) => {
    const px = Math.floor((x - box.min.x) / sx * w), py = Math.floor((box.max.z - z) / sz * h);
    return px < 0 || py < 0 || px >= w || py >= h ? -1 : (py * w + px) * 4;
  };
  const fn = (x, y, z) => {
    const k = at(x, z);
    if (k < 0 || !(buf[k] > 127 && Math.abs((buf[k + 1] / 255 - 0.25) * 16 - y) < 0.3)) return 0;      // 같은 자리 위쪽의 다른 면(지붕처럼 덮인 곳)은 빼고
    return buf[k + 2] > 127 ? 2 : 1;
  };
  fn.zone = (x, y, z) => { const k = at(x, z); return k < 0 ? -1 : Math.min(3, Math.floor(buf[k + 3] / 64)); };   // 풀 바탕 구역 번호(0 = 밝은 올리브 · 1 = 초록 · 2 = 짙은 초록 · 3 = 가장 짙은 초록)
  fn.y = (x, z) => { const k = at(x, z); return k < 0 ? NaN : (buf[k + 1] / 255 - 0.25) * 16; };   // 그 자리를 위에서 내려다본 땅의 높이(약 6cm 눈금)
  return fn;
}

/**
 * 풀결 만들기. isGrass = grassMask 가 준 함수, ground = 지금 보이는 지형의 땅 면, dir = 카메라가 보는 방향, ppm = 지금 화면이 1m 를 몇 칸으로 그리는지, art = loadTurfArt 가 준 사용자 그림(없으면 임시 그림).
 * sparse = { cell:[가로, 세로], chance } 를 주면 그 큰 칸마다 그 확률로 풀 조각 하나씩만 드문드문 심음(포인트 포기. 풀 가닥은 안 심음).
 *          members 가 있으면(COLONY) 칸마다 한 무리씩(pointSites).
 * clear = 같은 값(clumpClear 가 준 것. 여러 가지면 목록)을 주면 그 포기들의 바로 앞 자리에는 심지 않음(깔리는 풀을 만들 때. 포기 자리는 칸 번호만으로 정해지므로 포기를 먼저 만들 필요 없음).
 *         sparse 와 같이 주면 그 자리를 피해서 심음(하나씩 서는 포인트 풀이 무리를 피할 때: apartFrom).
 * zones = 심을 풀 바탕 구역 번호들(예: [0, 1]. 뿌리 자리의 구역으로 고름, 없으면 모든 구역). seed0 = 자리 고르는 주사위에 더할 값(같은 자리에 여러 물체를 심을 때 서로 다른 자리에 서게).
 * pick = 어떤 조각을 어떻게 심을지 { gap = 1, only = null, flat = false } (2026-12-11):
 *   gap  = 심는 간격 배수(밀도 = 1 / gap²).
 *   only = 'edge' 면 가장자리 조각만, 'inner' 면 그 나머지만. 가장자리 = 눕혔을 때 그림의 윗변·옆변이 풀 면 밖(뒤의 벽·바위 테·낭떠러지·모래)에
 *          닿는 조각(풀 면 끝에서 튀어나와 보이는 풀) + 돌 위로 넘어온 이끼 자리의 조각(바위 테 둘레).
 *   flat = 땅에 눕혀 칠함(2026-12-11 사용자: 바탕풀은 눕혀서 칠해줘). 화면에서는 세운 그림과 같은 자리·같은 모양이고 깊이만 땅이라,
 *          세운 풀·고양이·돌에 늘 가려짐(땅에 칠한 그림). 지형을 이 물체보다 먼저 그려야 함(지형의 renderOrder 를 -1 보다 작게. 이 물체는 깊이를 쓰지 않고 -1 에 그림).
 * 돌려주는 것 = 풀 조각을 모두 합친 물체 하나(풀 면이 없으면 null). 지형·바위 테·화면 칸 수가 바뀌면 다시 불러야 함.
 * shortcut: 카메라 방향이 고정이라고 보고 조각을 그 방향에 맞춰 세워 둠. 카메라를 돌리게 되면 조각이 화면을 따라 돌게 바꿀 것
 */
export function buildTurf(look, isGrass, ground, dir, ppm, art = null, sparse = null, clear = null, zones = null, seed0 = 0, pick = null) {
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, dir);
  const toCam = new THREE.Vector3(-dir.x, 0, -dir.z).normalize();      // 땅 위에서 카메라 쪽(화면에서는 아래쪽)
  const size = art ? art.size : SIZE, plant = (art && art.plant) || size, nT = art ? art.tufts : 4, nS = art ? art.strays : 4, K = nT + nS;   // 풀 한 장의 크기(m)·심는 간격의 기준(풀 조각의 평균 크기. 없으면 한 장의 크기)·그림 장 수: 사용자 그림이 있으면 그 그림대로
  const wpx = Math.max(4, Math.round(size[0] * ppm)), hpx = Math.max(2, Math.round(size[1] * ppm));   // 그림의 칸 수 = 풀의 크기를 지금 화면 칸으로 잰 것(그린 기준 화면에서는 그린 칸 수 그대로)
  const W = wpx / ppm, H = hpx / ppm / up.y;               // 세운 그림이 화면에서 딱 그 칸 수로 보이게(비스듬히 내려다보므로 키를 그만큼 늘림)
  const geo = ground.geometry, pos = geo.attributes.position, dat = geo.attributes.aIslData, idx = geo.index;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3();
  const gap = (pick && pick.gap) || 1, only = (pick && pick.only) || null, flat = !!(pick && pick.flat);
  const vp = [], vn = [], vu = [], vt = [], vf = [], vi = [];
  ground.updateMatrixWorld();
  for (let t = 0, n = idx ? idx.count : pos.count; t < n; t += 3) {
    const ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
    A.fromBufferAttribute(pos, ia).applyMatrix4(ground.matrixWorld); B.fromBufferAttribute(pos, ib).applyMatrix4(ground.matrixWorld); C.fromBufferAttribute(pos, ic).applyMatrix4(ground.matrixWorld);
    // 화면에서 본 좌표(오른쪽, 위쪽)로 삼각형을 옮겨, 그 안에 들어오는 칸마다 풀 하나
    const ax = A.dot(right), ay = A.dot(up), bx = B.dot(right), by = B.dot(up), cx = C.dot(right), cy = C.dot(up);
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    // 이 삼각형 면의 방향(눕힐 때 그림을 얹을 면). 보는 방향과 거의 나란하면(뒤로 많이 기운 면) 수평면에 얹음
    N.subVectors(B, A).cross(E.subVectors(C, A)).normalize(); if (N.y < 0) N.negate();
    let dn = dir.dot(N); if (dn > -0.25) { N.set(0, 1, 0); dn = dir.y; }
    for (const stray of sparse ? [false] : [false, true]) {
      const cs0 = stray ? STRAY.cell : CELL, cs = sparse ? sparse.cell : [cs0[0] * plant[0] / SIZE[0] * gap, cs0[1] * plant[1] / SIZE[1] * gap], seed = (sparse ? 101 + (sparse.seed0 || 0) : stray ? 83 : 71) + seed0;   // 심는 칸은 풀 조각의 크기에 비례(작은 그림이면 촘촘하게). 눕힌 풀은 gap 배
      const [ex, ey] = (sparse && sparse.reach) || [0, 0];      // 무리의 풀은 칸의 자리에서 이만큼 벗어남: 그만큼 넓게 칸을 봄
      for (let j = Math.floor((Math.min(ay, by, cy) - ey) / cs[1]), j1 = Math.floor((Math.max(ay, by, cy) + ey) / cs[1]); j <= j1; j++) {
        // 칸마다 심을 자리: 포인트 풀은 pointSites(하나 또는 한 무리), 깔리는 풀은 하나(다른 색 풀 가닥은 그 확률로)
        for (let i = Math.floor((Math.min(ax, bx, cx) - ex) / cs[0]), i1 = Math.floor((Math.max(ax, bx, cx) + ex) / cs[0]); i <= i1; i++) for (const { qx, qy, m: mi } of sparse ? pointSites(sparse, i, j) : stray && rnd(i, j, seed + 3) >= STRAY.chance ? [] : [{ qx: (i + rnd(i, j, seed)) * cs[0], qy: (j + rnd(i, j, seed + 1)) * cs[1], m: -1 }]) {
          const w0 = ((by - cy) * (qx - cx) + (cx - bx) * (qy - cy)) / den, w1 = ((cy - ay) * (qx - cx) + (ax - cx) * (qy - cy)) / den, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          P.set(0, 0, 0).addScaledVector(A, w0).addScaledVector(B, w1).addScaledVector(C, w2);
          const spot = isGrass(P.x, P.y, P.z);
          if (!spot) continue;
          if (zones && !zones.includes(isGrass.zone(P.x, P.y, P.z))) continue;      // 이 물체가 심는 구역이 아님
          if (clear && nearClump(clear, qx, qy)) continue;      // 포인트 풀 바로 앞(값싼 거르기를 다 지난 자리만 봄: 결과는 같고 빠름)
          const fresh = dat.getX(ia) * w0 + dat.getX(ib) * w1 + dat.getX(ic) * w2, rx = P.x, ry = P.y, rz = P.z;      // 뿌리 자리
          // 이끼 자리의 맨 앞줄: 카메라 쪽으로 심을 자리가 곧 끝나면 그 끝에도 한 포기 더(풀은 뿌리에서 위로만 서므로, 안 그러면 칠한 띠가 풀 앞에 남음)
          let front = 0;
          if (spot === 2 && !stray && !sparse) {
            while (front < FRONT.reach && isGrass(rx + toCam.x * (front + FRONT.step), ry, rz + toCam.z * (front + FRONT.step))) front += FRONT.step;
            if (front < FRONT.step * 1.5 || front >= FRONT.reach) front = 0;
          }
          for (const s of front ? [0, front] : [0]) {
            const salt = s ? 20 : 0, sx = qx + s * toCam.dot(right), sy = qy + s * toCam.dot(up);      // 이 조각의 뿌리 자리(화면에서 본 좌표)
            P.set(rx + toCam.x * s, ry, rz + toCam.z * s);
            const r0 = [P.x, P.y, P.z];      // 뿌리(땅 위. 눕힐 때 그림을 얹을 면이 지나는 점)
            // 색을 따올 자리(Blender 좌표: x 오른쪽, y 안쪽, z 위)와 민물까지 거리. 다른 색 풀 가닥은 조금 떨어진 자리의 색
            const a = rnd(i, j, seed + 4) * Math.PI * 2, r = stray ? STRAY.reach * (0.5 + 0.5 * rnd(i, j, seed + 5)) : 0;
            const tint = [P.x + r * Math.cos(a), -P.z + r * Math.sin(a), P.y, fresh + (spot === 2 ? 2 : 0)], fy = P.y, fz = P.z;      // 이끼 자리에 선 조각은 넷째 값에 2 를 더해 알림(island-look 의 turfMaterial 이 읽음)
            // 그림의 왼쪽 아래 모서리를 화면 칸의 모서리에 맞춤(화면 칸은 화면에서 본 좌표의 1/ppm 눈금: sprite-look 의 카메라 맞춤과 같은 눈금) → 그림 한 칸 = 화면 한 칸
            P.addScaledVector(right, Math.round((sx - W / 2) * ppm) / ppm + W / 2 - sx);
            P.y += (Math.floor(sy * ppm) / ppm - sy) / up.y;      // 아래로만 맞춤(땅에서 뜨지 않게)
            if (stray) P.addScaledVector(dir, -STRAY.lift);
            const mb = mi >= 0 ? sparse.members[mi] : null, ms = seed + 10 + mi * 8;      // 무리 안의 풀: 그 자리에 정한 그림 번호 범위(큰 포기·작은 싹)에서 고름
            const kn = mb ? mb.k[1] - mb.k[0] : stray && nS ? nS : nT;            // 풀 가닥 그림이 없는 그림이면(작은 포기만 깐 풀) 다른 색 풀 가닥 자리에도 풀 조각 그림을 씀
            const k = mb ? Math.min(nT - 1, mb.k[0] + Math.min(kn - 1, Math.floor(rnd(i, j, ms + 4) * kn))) : (stray && nS ? nT : 0) + Math.min(kn - 1, Math.floor(rnd(i, j, seed + 6 + salt) * kn));
            const flip = rnd(i, j, mb ? ms + 5 : seed + 7 + salt) < 0.5, b = vp.length / 3;
            const u0 = (k + (flip ? 1 : 0)) / K, u1 = (k + (flip ? 0 : 1)) / K, y0 = P.y;
            let quad = [[P.x - W / 2, y0, P.z], [P.x + W / 2, y0, P.z], [P.x + W / 2, y0 + H, P.z], [P.x - W / 2, y0 + H, P.z]];   // 세운 그림의 네 모서리(왼쪽 아래부터)
            if (only || flat) {
              // 눕히기: 네 모서리를 보는 방향으로 밀어 뿌리 자리의 땅 면에 얹음(직교 카메라라 화면 자리는 그대로, 깊이만 땅)
              const laid = quad.map(([x, y, z]) => { const t = ((r0[0] - x) * N.x + (r0[1] - y) * N.y + (r0[2] - z) * N.z) / dn; return [x + dir.x * t, y + dir.y * t, z + dir.z * t]; });
              // 가장자리: 눕힌 그림의 윗변·옆변이 풀 면 밖(심지 않는 자리, 또는 높이가 다른 땅 = 뒤의 벽·낭떠러지)에 닿는지
              const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
              if (only) {
                const edge = spot === 2 || [laid[3], laid[2], mid(laid[2], laid[3]), mid(laid[0], laid[3]), mid(laid[1], laid[2])].some(([x, y, z]) => !isGrass(x, y, z) || !(Math.abs(isGrass.y(x, z) - y) < LIE.tol));   // 이끼 자리(바위 테 위)도 가장자리
                if (edge !== (only === 'edge')) continue;
              }
              if (flat) quad = laid.map(([x, y, z]) => [x - dir.x * LIE.lift, y - dir.y * LIE.lift, z - dir.z * LIE.lift]);
            }
            vp.push(...quad.flat());
            vu.push(u0, 0, u1, 0, u1, 1, u0, 1);
            for (let v = 0; v < 4; v++) { vn.push(0, 1, 0); vt.push(...tint); vf.push(fy, fz); }
            vi.push(b, b + 1, b + 2, b, b + 2, b + 3);
          }
        }
      }
    }
  }
  if (!vi.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3));      // 빛 계산은 땅처럼(위를 보는 면)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2));
  g.setAttribute('aTurf', new THREE.Float32BufferAttribute(vt, 4));
  g.setAttribute('aTurfFoot', new THREE.Float32BufferAttribute(vf, 2));      // 조각이 선 자리의 땅(높이, 앞뒤): 그림자를 그 자리에서 받음
  g.setIndex(vi);
  const tex = turfTexture(wpx, hpx, art), m = new THREE.Mesh(g, look.turfMaterial(tex, !!(art && art.tone)));
  m.name = sparse ? 'TurfClump' : 'Turf'; m.receiveShadow = true;
  m.userData.cutMap = tex;             // 선 긋는 단계에서도 투명한 곳은 없는 것으로(sprite-look.js)
  m.userData.noLine = true;
  if (flat) {                          // 눕힌 풀 = 땅에 칠한 그림: 깊이를 쓰지 않고 지형 바로 다음에 그림(뒤에 그리는 세운 풀·고양이·돌이 늘 위에 옴). 선 긋는 단계에서는 다 없는 것으로(땅 그대로)
    m.material.depthWrite = false; m.renderOrder = -1; m.userData.cutMap = EMPTY;
  }
  m.userData.count = vi.length / 6; m.userData.px = [wpx, hpx]; m.userData.art = art ? [nT, nS] : null;
  return m;
}
