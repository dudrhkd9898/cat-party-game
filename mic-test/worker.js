// 듣기 프로그램 일꾼: 받기 → 켜기 → 듣기. 화면과 따로 돌아서 화면이 멈추지 않고, 일꾼을 끄면 쓰던 메모리가 모두 돌아온다.
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const FILE = 'sensevoice-small-int8-2024-07-17.onnx', SIZE = 239233841, CRC = 0x635a161;
let ses = null, meta = null, ort = null, mem = null;   // mem: 저장할 수 없는 브라우저에서만 쓰는 메모리 속 파일

/* ── 패드에 저장해 둔 파일 ── */
let store = null;   // 저장할 수 있는지: 진짜로 한 번 열어 본다. 개인정보 보호 창처럼 기능은 있어도 못 쓰는 곳이 있다
async function canStore() { if (store === null) try { await (await openFile()).close(); store = true; } catch (e) { if (/active|NoModificationAllowed|locked/i.test(e.name + e.message)) throw e; store = false; } return store; }
async function openFile() { const d = await navigator.storage.getDirectory(), f = await d.getFileHandle(FILE, { create: true }); return f.createSyncAccessHandle(); }
async function have() { if (!await canStore()) return { store: false, n: mem ? SIZE : 0 }; const h = await openFile(); try { return { store: true, n: await h.getSize() }; } finally { await h.close(); } }
async function wipe() { mem = null; if (await canStore()) await (await navigator.storage.getDirectory()).removeEntry(FILE); return {}; }   // 시험이 끝나면 240MB 돌려주기

const T = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = (b, c) => { for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };

/** 받는 대로 바로 저장한다. 끊기면 받은 데까지 남아서 다음에 이어 받는다 */
async function get(src, say) {
  const h = await canStore() ? await openFile() : null; if (!h) mem = new Uint8Array(SIZE);
  const put = (v, at) => { if (h) h.write(v, { at }); else mem.set(v, at); };
  let n = h ? await h.getSize() : 0, r = null;
  try {
    if (n > SIZE) { await h.truncate(0); n = 0; }
    say({ n }); if (n < SIZE) {
      if (n) try { r = await fetch(src, { headers: { Range: `bytes=${n}-` } }); if (r.status !== 206) r = null; } catch { r = null; }
      if (!r) { r = await fetch(src); if (!r.ok) throw new Error('받는 곳에서 ' + r.status + '번으로 답했어요'); if (n) { await h.truncate(0); n = 0; say({ n, anew: true }); } }   // 이어 받기가 안 되는 곳이면 처음부터. 인터넷이 끊긴 때에는 받아 둔 것을 지우지 않는다
      const rd = r.body.getReader(); let last = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > SIZE) throw new Error('파일 크기가 달라요'); put(value, n); n += value.length; const t = performance.now(); if (t - last > 120) { last = t; say({ n }); } }
      if (h) await h.flush(); if (n !== SIZE) throw new Error('중간에 끊겼어요');
    }
    say({ n, check: true }); let c = 0xffffffff; const B = new Uint8Array(1 << 22);
    for (let a = 0; a < SIZE; a += B.length) { const v = h ? B.subarray(0, h.read(B, { at: a })) : mem.subarray(a, a + B.length); c = crc(v, c); }
    if (((c ^ 0xffffffff) >>> 0) !== CRC) { if (h) await h.truncate(0); throw new Error('받은 파일이 깨졌어요. 처음부터 다시 받아 주세요'); }
  } catch (e) { mem = null; throw e; } finally { if (h) await h.close(); }
  return { n };
}

/* ── 켜기 ── */
/** 240MB를 한꺼번에 메모리에 올리지 않고, 달라고 할 때마다 그만큼만 저장소에서 읽어 준다 */
class Peek extends Uint8Array {
  static from_(h) { const p = new Peek(0); p.h = h; return p; }
  get byteLength() { return SIZE; } get length() { return SIZE; }
  subarray(a, b) { const n = b - a; if (!(this.t?.length >= n)) this.t = new Uint8Array(Math.max(n, 1 << 24)); let k = 0; while (k < n) { const q = this.h.read(this.t.subarray(k, n), { at: a + k }); if (!q) throw new Error('저장한 파일을 읽지 못했어요'); k += q; } return this.t.subarray(0, n); }
}
async function start() {
  ort = await import(ORT + 'ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  meta = await (await fetch('meta.json')).json(); const graph = new Uint8Array(await (await fetch('graph.onnx')).arrayBuffer());
  const h = mem ? null : await openFile();
  try { ses = await ort.InferenceSession.create(graph, { executionProviders: ['wasm'], externalData: [{ path: 'big.onnx', data: mem || Peek.from_(h) }] }); } finally { if (h) await h.close(); }
  return {};
}

/* ── 소리 다루기: 16kHz로 바꾸고, 10ms마다 높낮이 80칸을 재고, 7칸씩 묶는다 ── */
function to16k(x, sr) {
  if (sr === 16000) return x; const q = sr / 16000, n = Math.floor(x.length / q), y = new Float32Array(n), c = Math.min(1, 1 / q) * .94, W = Math.ceil(16 / c);
  for (let i = 0; i < n; i++) { const p = i * q, a = Math.max(0, Math.ceil(p - W)), b = Math.min(x.length - 1, Math.floor(p + W)); let s = 0; for (let j = a; j <= b; j++) { const d = j - p, u = Math.PI * d * c; s += x[j] * (d ? Math.sin(u) / u : 1) * c * (.5 + .5 * Math.cos(Math.PI * d / (W + 1))); } y[i] = s; }
  return y;
}
const N = 512, L = 400, S = 160, M = 80, HAM = Float64Array.from({ length: L }, (_, i) => .54 - .46 * Math.cos(2 * Math.PI * i / (L - 1)));
const REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let k = 0; k < 9; k++) r |= (i >> k & 1) << (8 - k); return r; }), CO = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SI = Float64Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
const MEL = (() => { const m = (f) => 1127 * Math.log(1 + f / 700), lo = m(20), d = (m(8000) - lo) / (M + 1), B = []; for (let b = 0; b < M; b++) { const l = lo + b * d, w = []; let s = -1; for (let i = 0; i < N / 2; i++) { const f = m(i * 16000 / N); if (f > l && f < l + 2 * d) { if (s < 0) s = i; w.push(f <= l + d ? (f - l) / d : (l + 2 * d - f) / d); } } B.push([s, w]); } return B; })();
function fbank(x) {
  const T_ = Math.floor((x.length + S / 2) / S), F = new Float32Array(T_ * M), re = new Float64Array(N), im = new Float64Array(N), w = new Float64Array(L);
  for (let t = 0; t < T_; t++) {
    const s0 = S * t + S / 2 - L / 2; let mean = 0; for (let i = 0; i < L; i++) { let k = s0 + i; while (k < 0 || k >= x.length) k = k < 0 ? -k - 1 : 2 * x.length - 1 - k; w[i] = x[k] * 32768; mean += w[i]; } mean /= L;
    for (let i = 0; i < L; i++) w[i] -= mean; for (let i = L - 1; i > 0; i--) w[i] -= .97 * w[i - 1]; w[0] -= .97 * w[0];
    im.fill(0); for (let i = 0; i < N; i++) { const k = REV[i]; re[i] = k < L ? w[k] * HAM[k] : 0; }
    for (let z = 2; z <= N; z <<= 1) { const h = z >> 1, st = N / z; for (let a = 0; a < N; a += z) for (let j = 0, q = 0; j < h; j++, q += st) { const c = CO[q], d = SI[q], u = a + j, v = u + h, p = re[v] * c - im[v] * d, o = re[v] * d + im[v] * c; re[v] = re[u] - p; im[v] = im[u] - o; re[u] += p; im[u] += o; } }
    for (let b = 0; b < M; b++) { const [s, W] = MEL[b]; let e = 0; for (let i = 0; i < W.length; i++) { const k = s + i; e += W[i] * (re[k] * re[k] + im[k] * im[k]); } F[t * M + b] = Math.log(Math.max(e, 1.1920928955078125e-7)); }
  }
  return F;
}
function feats(x) { const F = fbank(x), W = meta.W, H = meta.H, D = W * M, n = Math.floor((F.length / M - W) / H) + 1; if (n < 1) return [null, 0]; const o = new Float32Array(n * D); for (let i = 0; i < n; i++) for (let k = 0; k < D; k++) o[i * D + k] = (F[i * H * M + k] + meta.neg[k]) * meta.inv[k]; return [o, n]; }

/** 소리(−1~1)와 1초에 몇 칸인지를 받아 들린 말을 돌려준다 */
let KO = null;
async function hear(x, sr) {
  x = to16k(x, sr); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); if (p > .005) { const k = .5 / p; x = x.map((v) => v * k); }
  const [f, n] = feats(x); if (!n) return { text: '' };
  const i = (v) => new ort.Tensor('int32', Int32Array.of(v), [1]), o = (await ses.run({ x: new ort.Tensor('float32', f, [1, n, meta.W * M]), x_length: i(n), language: i(meta.ko), text_norm: i(meta.itn) })).logits, V = o.dims[2], A = o.data;
  // 앞 네 칸은 말의 종류 표시라 건너뛴다. 한글 조각만 고른 것이 text, 아무 글자나 고른 것이 raw(‘2차’, ‘co구ma’ 같은 것이 얼마나 나오는지 보려고 함께 준다)
  KO ||= Uint8Array.from(meta.tok, (t, k) => +(k === 0 || /^▁?[가-힣]*$/.test(t))); let la = -1, lk = -1, all = '', ko = '';
  for (let k = 4; k < o.dims[1]; k++) { let b = 0, bv = -1e9, c = 0, cv = -1e9; for (let v = 0, a = k * V; v < V; v++) { const q = A[a + v]; if (q > bv) { bv = q; b = v; } if (KO[v] && q > cv) { cv = q; c = v; } } if (b && b !== la) all += meta.tok[b]; la = b; if (c && c !== lk) ko += meta.tok[c]; lk = c; }
  const neat = (s) => s.replace(/<\|.*?\|>/g, '').replace(/▁/g, ' ').trim(), text = neat(ko), raw = neat(all); return raw === text ? { text } : { text, raw };
}

self.onmessage = async ({ data: { id, cmd, a } }) => {
  const t = performance.now(), say = (q) => self.postMessage({ id, p: q });
  try { const r = cmd === 'have' ? await have() : cmd === 'wipe' ? await wipe() : cmd === 'get' ? await get(a, say) : cmd === 'start' ? await start() : cmd === 'hear' ? await hear(a.x, a.sr) : cmd === 'feats' ? (meta ||= await (await fetch('meta.json')).json(), { f: feats(to16k(a.x, a.sr))[0] }) : {}; self.postMessage({ id, ok: true, sec: (performance.now() - t) / 1000, ...r }); }
  catch (e) { self.postMessage({ id, ok: false, err: String(e?.message || e), name: e?.name || '' }); }
};
