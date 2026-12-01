// 픽셀아트 그리기 도구: 팔레트, 노이즈, 디더링, 스프라이트 자동 외곽선/명암
const PIX = (() => {
  const W = 480, H = 270;

  const PAL = {
    // 하늘 (늦은 오후, 따뜻하게)
    sky0: '#F9E7C2', sky1: '#F7D7AE', sky2: '#F4C49A', sky3: '#EFB08E', sky4: '#E59C8E', sky5: '#D58C94',
    sun0: '#FFF8DE', sun1: '#FFEAB0', sun2: '#FFD98A',
    far0: '#C9A9C4', far1: '#B394B6', far2: '#9B80A6',
    // 바위
    r0: '#3E2F35', r1: '#5A4246', r2: '#7A5A55', r3: '#9A7663', r4: '#BC9573', r5: '#D9B486', r6: '#EED3A0',
    moss0: '#4F6B45', moss1: '#6E8C4F', moss2: '#97B060',
    ledge: '#E3C394',
    // 안개
    fog0: '#F6EEE4', fog1: '#E9DDD6', fog2: '#D8C8CC',
    // 고양이
    cheese: ['#7A3E0E', '#C46F1C', '#F29E38', '#FFC878'],
    mack: ['#24324F', '#3F5E8C', '#6C8EBF', '#B4CCEA'],
    berry: ['#5E2238', '#A8476A', '#E5779A', '#F9BCD0'],
    tux: ['#0E0D12', '#24232C', '#3B3A45', '#6D6B7D'],
    white: '#FBF6EC', pink: '#F29BAE', eye: '#2A1D18',
    box0: '#7C5230', box1: '#B07A45', box2: '#D9A86A',
    gold0: '#9A6A12', gold1: '#E7B634', gold2: '#FFE27A',
    ink: '#3A2E25', cream: '#FFF6E6',
  };

  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  // 4x4 Bayer 디더 행렬
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  // 결정적 난수
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // 값 노이즈
  function makeNoise(seed) {
    const r = rng(seed), P = new Float32Array(256 * 256);
    for (let i = 0; i < P.length; i++) P[i] = r();
    const g = (x, y) => P[((y & 255) << 8) | (x & 255)];
    const sm = (t) => t * t * (3 - 2 * t);
    const n = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
    return (x, y, oct = 3) => { let v = 0, amp = 1, f = 1, sum = 0; for (let o = 0; o < oct; o++) { v += n(x * f, y * f) * amp; sum += amp; amp *= 0.5; f *= 2; } return v / sum; };
  }

  // 화면 버퍼
  function canvas() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const put = (x, y, col) => {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= W || y >= H || !col) return;
      const [r, g, b] = typeof col === 'string' ? hex(col) : col;
      const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    };
    const get = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    // 빛 섞기: 원래 색과 빛 색을 디더로 섞는다 (amt 0~1)
    const light = (x, y, col, amt) => { if (bayer(x, y) < amt) put(x, y, col); };
    const rect = (x, y, w, h, col) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, col); };
    const flush = () => ctx.putImageData(img, 0, 0);
    return { c, ctx, put, get, light, rect, flush };
  }

  // 모양으로 스프라이트 만들기: 채운 뒤 외곽선, 오른쪽 위 테두리 빛, 왼쪽 아래 그림자
  function sprite(w, h, drawFn, ramp, opts = {}) {
    const g = Array.from({ length: h }, () => new Array(w).fill(null));
    const api = {
      px: (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = v; },
      ellipse: (cx, cy, rx, ry, v) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) g[y][x] = v; } },
      tri: (ax, ay, bx, by, cx2, cy2, v) => {
        const s = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = x + 0.5, py = y + 0.5; const d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx2, cy2), d3 = s(px, py, cx2, cy2, ax, ay); const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0; if (!(neg && pos)) g[y][x] = v; }
      },
      rect: (x0, y0, rw, rh, v) => { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) api.px(x, y, v); },
    };
    drawFn(api);
    const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y][x] !== null;
    const out = Array.from({ length: h }, () => new Array(w).fill(null));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = g[y][x];
      if (v === null) {
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) out[y][x] = ramp[0];
        continue;
      }
      if (typeof v === 'string' && v.startsWith('#')) { out[y][x] = v; continue; }
      // 몸 색: 빛이 오른쪽 위에서 온다
      let shade = 2;
      if (!filled(x + 1, y - 1) || !filled(x, y - 1) && !filled(x + 1, y)) shade = 3;
      else if (!filled(x - 1, y + 1) || !filled(x, y + 2)) shade = 1;
      if (v === 'w') out[y][x] = shade === 1 ? '#D9D0C3' : PAL.white;
      else out[y][x] = ramp[shade];
    }
    return { w, h, data: out };
  }

  function blit(cv, spr, x0, y0, flip = false) {
    for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) {
      const col = spr.data[y][flip ? spr.w - 1 - x : x];
      if (col) cv.put(x0 + x, y0 + y, col);
    }
  }

  // 바위 덩어리 무늬 (보로노이): 덩어리마다 오른쪽 위가 밝고 왼쪽 아래가 어둡다
  function rockField(seed, S) {
    const r = rng(seed);
    const cols = Math.ceil(W / S) + 2, rows = Math.ceil(H / S) + 2;
    const pts = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      pts.push({ x: (i - 1 + 0.15 + r() * 0.7) * S, y: (j - 1 + 0.15 + r() * 0.7) * S, base: r(), moss: r() });
    }
    const at = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows) ? null : pts[j * cols + i];
    return (x, y) => {
      const gi = Math.floor(x / S) + 1, gj = Math.floor(y / S) + 1;
      let d1 = 1e9, d2 = 1e9, best = null;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const p = at(gi + di, gj + dj); if (!p) continue;
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < d1) { d2 = d1; d1 = d; best = p; } else if (d < d2) d2 = d;
      }
      const nx = (x - best.x) / S, ny = (y - best.y) / S;
      return { edge: (d2 - d1) / 2, nx, ny, cell: best };
    };
  }

  return { W, H, PAL, hex, bayer, rng, makeNoise, canvas, sprite, blit, rockField };
})();
