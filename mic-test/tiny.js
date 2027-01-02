// 듣기 프로그램 일꾼(TinyASR 한국어): 받기 → 켜기 → 듣기. 화면과 따로 돌아서 화면이 멈추지 않고, 일꾼을 끄면 쓰던 메모리가 모두 돌아온다.
const FILE = 'tinyasr-ko-v10.tzf.gz', SIZE = 37771646, CRC = 0x7bd2d927, FULL = 42241406, VAD = 2204103;   // FULL = 모델을 푼 크기, VAD = 말소리 찾는 부분을 푼 크기
const BIG = 'sensevoice-small-int8-2024-07-17.onnx', BIGSIZE = 239233841;   // 전에 받아 둔 큰 것(worker.js). 견주기에만 쓴다
let x = null, model = 0, ko = 0, err = 0, mem = null, last = null;   // x = wasm 이 내주는 함수들, mem = 저장할 수 없는 브라우저에서만 쓰는 메모리 속 파일, last = 마지막으로 들은 소리

/* ── 패드에 저장해 둔 파일 ── */
let store = null;   // 저장할 수 있는지: 진짜로 한 번 열어 본다. 개인정보 보호 창처럼 기능은 있어도 못 쓰는 곳이 있다
const dir = () => navigator.storage.getDirectory();
async function canStore() { if (store === null) try { await (await openFile()).close(); store = true; } catch (e) { if (/active|NoModificationAllowed|locked/i.test(e.name + e.message)) throw e; store = false; } return store; }
async function openFile() { return (await (await dir()).getFileHandle(FILE, { create: true })).createSyncAccessHandle(); }
async function have() {
  if (!await canStore()) return { store: false, n: mem ? SIZE : 0, big: false }; const h = await openFile(); let n = 0; try { n = await h.getSize(); } finally { await h.close(); }
  let b = 0; try { b = (await (await (await dir()).getFileHandle(BIG)).getFile()).size; if (b !== BIGSIZE) await (await dir()).removeEntry(BIG); } catch { /* 큰 것이 없거나 다른 창이 쓰는 중 */ }   // 받다 만 큰 것은 이제 쓸 일이 없으니 자리를 돌려준다
  return { store: true, n, big: b === BIGSIZE };
}
async function wipe() { mem = null; if (await canStore()) for (const f of [FILE, BIG]) try { await (await dir()).removeEntry(f); } catch (e) { if (e.name !== 'NotFoundError') throw e; } return {}; }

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
      const rd = r.body.getReader(); let seen = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > SIZE) throw new Error('파일 크기가 달라요'); put(value, n); n += value.length; const t = performance.now(); if (t - seen > 120) { seen = t; say({ n }); } }
      if (h) await h.flush(); if (n !== SIZE) throw new Error('중간에 끊겼어요');
    }
    say({ n, check: true }); let c = 0xffffffff; const B = new Uint8Array(1 << 22);
    for (let a = 0; a < SIZE; a += B.length) { const v = h ? B.subarray(0, h.read(B, { at: a })) : mem.subarray(a, a + B.length); c = crc(v, c); }
    if (((c ^ 0xffffffff) >>> 0) !== CRC) { if (h) await h.truncate(0); throw new Error('받은 파일이 깨졌어요. 처음부터 다시 받아 주세요'); }
  } catch (e) { mem = null; throw e; } finally { if (h) await h.close(); }
  return { n };
}

/* ── 켜기 ── */
const RELAXED = WebAssembly.validate(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11));   // 더 빠른 셈(relaxed SIMD)을 할 줄 아는 브라우저인지
const u8 = () => new Uint8Array(x.memory.buffer), str = (p) => { const m = u8(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); };
const from = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return r; };
/** 묶인 것을 풀면서 wasm 메모리에 바로 담는다. 앞에 비워 둘 자리 = more */
async function unzip(s, n, more = 0) { const p = x.tinyasr_alloc(n + more), rd = s.pipeThrough(new DecompressionStream('gzip')).getReader(); let k = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; if (k + value.length > n) throw new Error('푼 크기가 달라요'); u8().set(value, p + more + k); k += value.length; } if (k !== n) throw new Error('푼 크기가 달라요'); return p; }
/** 모델을 우리 일에 맞춘다(모델 파일 TZF7 의 짜임: 글자표와 값이 차례로 적혀 있다).
 *  ① 한글, 빈칸, 문장부호만 고르게: 마지막 층에서 나머지 글자의 치우침 값을 아주 낮게 적는다. 안 그러면 ‘별’을 “Per”로 적는 일이 있다.
 *  ② 말소리로 치는 문턱을 낮춘다(0.5 → 0.1): 짧은 낱말을 조금 덜 놓친다. 이 말은 파일에 없던 것이라, 앞을 MORE 만큼 비워 두었다가 머리 부분을 당기고 끼워 넣는다 */
const ADD = [['vad_on', '0.1'], ['vad_off', '0.06']], MORE = 28;
function tune(at) {
  const d = new DataView(x.memory.buffer, at, MORE + FULL), b = new Uint8Array(x.memory.buffer, at, MORE + FULL), D = new TextDecoder(); let p = MORE + 4, bias = 0;
  const u32 = () => (p += 4, d.getUint32(p - 4, true)), by = () => b[p++], al = () => { p += -(p - MORE) & 3; }, s = () => { const n = d.getUint16(p, true); p += 2 + n; return D.decode(b.slice(p - n, p)); };
  for (let n = u32(); n--;) { s(); p += 4; } const many = p; for (let n = u32(); n--;) { s(); s(); } const end = p;
  for (let n = u32(); n--;) { const k = s(), int = by(), dim = Array.from({ length: by() }, u32), all = dim.reduce((a, v) => a * v, 1); if (!int) { al(); if (k === 'joiner.output_linear.bias') bias = p; p += 4 * all; continue; } const bits = by(), g = u32(), st = by(), tot = dim[0] * Math.ceil(all / dim[0] / g) * g; al(); p += bits === 8 ? tot : Math.ceil(tot / 2); al(); p += tot / g * (st === 1 ? 2 : 4); }
  const n = u32(); if (!bias) throw new Error('모델의 짜임이 달라요'); for (let i = 0; i < n; i++) { const t = s(); if (t !== '<blk>' && !/^▁?[가-힣]*$|^[,.?!]$/.test(t)) d.setFloat32(bias + 4 * i, -1e4, true); }
  d.setUint32(many, d.getUint32(many, true) + ADD.length, true); b.copyWithin(0, MORE, end); p = end - MORE; for (const t of ADD.flat()) { d.setUint16(p, t.length, true); p += 2; for (const c of t) b[p++] = c.charCodeAt(0); } if (p !== end) throw new Error('모델의 짜임이 달라요');
}
async function start() {
  if (!self.DecompressionStream) throw new Error('오래된 브라우저라 켤 수 없어요. 패드를 업데이트하고 다시 해 봐 주세요.');
  x = (await WebAssembly.instantiate(await (await from(RELAXED ? 'tiny-relaxed.wasm' : 'tiny.wasm')).arrayBuffer(), { env: { now: () => performance.now() / 1000 } })).instance.exports;
  const file = mem ? new Blob([mem]) : await (await (await dir()).getFileHandle(FILE)).getFile(), v = await unzip((await from('vad.bin')).body, VAD), m = await unzip(file.stream(), FULL, MORE);
  tune(m); err = x.tinyasr_alloc(512); ko = x.tinyasr_alloc(3); u8().set([107, 111, 0], ko);   // 'ko'
  model = x.tinyasr_load(m, MORE + FULL, v, VAD, err, 512); x.tinyasr_dealloc(m, MORE + FULL); x.tinyasr_dealloc(v, VAD); if (!model) throw new Error(str(err));
  return { fast: RELAXED, mb: Math.round(x.memory.buffer.byteLength / 1e6) };
}

/* ── 듣기 ── */
function to16k(x, sr) {
  if (sr === 16000) return x; const q = sr / 16000, n = Math.floor(x.length / q), y = new Float32Array(n), c = Math.min(1, 1 / q) * .94, W = Math.ceil(16 / c);
  for (let i = 0; i < n; i++) { const p = i * q, a = Math.max(0, Math.ceil(p - W)), b = Math.min(x.length - 1, Math.floor(p + W)); let s = 0; for (let j = a; j <= b; j++) { const d = j - p, u = Math.PI * d * c; s += x[j] * (d ? Math.sin(u) / u : 1) * c * (.5 + .5 * Math.cos(Math.PI * d / (W + 1))); } y[i] = s; }
  return y;
}
/** 16kHz 소리를 글로 */
function write(a) {
  const f = x.tinyasr_file_new(model, ko, 0, err, 512); if (!f) throw new Error(str(err));
  const p = x.tinyasr_alloc(a.length * 4); new Float32Array(x.memory.buffer, p, a.length).set(a); x.tinyasr_file_push(f, p, a.length); x.tinyasr_dealloc(p, a.length * 4); x.tinyasr_file_finish(f);
  let t = ''; for (let r; (r = x.tinyasr_file_next(f));) for (const w of JSON.parse(str(r))) t += (t && !w.join ? ' ' : '') + w.text; x.tinyasr_file_free(f); return t.trim();
}
/** 소리(−1~1)와 1초에 몇 칸인지를 받아 들린 말을 돌려준다 */
function hear(a, sr) { a = to16k(a, sr); let p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); if (p > .005) { const k = .5 / p; a = a.map((v) => v * k); } last = a; return { text: a.length ? write(a) : '' }; }
/** 방금 들은 소리에서 말한 곳만 두 번 이어 붙여 한 번 더 듣는다. 한 글자 낱말은 짧아서 그냥 들으면 자주 놓친다(10번에 2번 → 1번) */
function again() {
  const a = last, H = 160, n = Math.floor(a.length / H), e = new Float32Array(n), S = (t) => Math.round(t * 16000); for (let i = 0; i < n; i++) { let s = 0; for (let k = i * H; k < (i + 1) * H; k++) s += a[k] * a[k]; e[i] = Math.sqrt(s / H); }
  const th = Math.max(.06 * Math.max(...e), 2.2 * [...e].sort((p, q) => p - q)[Math.floor(n / 10)]), i0 = e.findIndex((v) => v > th), i1 = e.findLastIndex((v) => v > th); if (i0 < 0) return { text: '' };
  const b = Math.max(0, i0 * H - S(.05)), word = a.subarray(b, Math.min(a.length, i1 * H + S(.085))), lead = a.subarray(0, Math.min(b, S(.3))), gap = b >= S(.18) ? a.subarray(0, S(.18)) : new Float32Array(S(.18)), P = [lead, word, gap, word, new Float32Array(S(.4))], y = new Float32Array(P.reduce((s, v) => s + v.length, 0)); let k = 0; for (const v of P) { y.set(v, k); k += v.length; }
  return { text: write(y) };
}

self.onmessage = async ({ data: { id, cmd, a } }) => {
  const t = performance.now(), say = (q) => self.postMessage({ id, p: q });
  try { const r = cmd === 'have' ? await have() : cmd === 'wipe' ? await wipe() : cmd === 'get' ? await get(a, say) : cmd === 'start' ? await start() : cmd === 'hear' ? hear(a.x, a.sr) : cmd === 'again' ? again() : {}; self.postMessage({ id, ok: true, sec: (performance.now() - t) / 1000, ...r }); }
  catch (e) { self.postMessage({ id, ok: false, err: String(e?.message || e), name: e?.name || '' }); }
};
