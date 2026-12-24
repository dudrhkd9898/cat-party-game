// 휴대폰 마이크로 소리 크기만 잼(녹음·전송 없음). 방의 조용한 정도를 스스로 맞추고, 그보다 얼마나 큰지 0~1 로
export function createMic() {
  let ctx, an, buf, stream, floor = -55, lev = 0, timer = 0, wake = null; const M = { on: false, why: '', db: -99,
    async start() {
      if (M.on) return true; if (!navigator.mediaDevices?.getUserMedia) { M.why = '이 브라우저에서는 마이크를 못 써요'; return false; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { M.why = '마이크 허락을 못 받았어요'; return false; }
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume?.(); an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; buf = new Float32Array(an.fftSize); ctx.createMediaStreamSource(stream).connect(an); M.on = true; wake = () => { if (ctx.state === 'suspended') ctx.resume(); }; addEventListener('pointerdown', wake); timer = setInterval(tick, 25); return true;
    },
    /** 지금 소리 크기 0~1 (0 = 조용) */
    get level() { return lev; }, get floor() { return floor; },
    stop() { clearInterval(timer); if (wake) removeEventListener('pointerdown', wake); stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); M.on = false; lev = 0; } };
  function tick() { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const db = M.db = 10 * Math.log10(s / buf.length + 1e-9); floor += db < floor ? (db - floor) * 0.08 : Math.min(0.02, (db - floor) * 0.004); floor = Math.max(-70, Math.min(-28, floor)); const q = Math.min(1, Math.max(0, (db - floor - 13) / 27)); lev = q > lev ? q : lev * 0.8; if (lev < 0.01) lev = 0; }
  return M;
}
// 여러 휴대폰의 마이크를 TV 에서 가리기(2026-12-24): 한 방에 있어서 한 사람의 소리가 옆 휴대폰에도 들어감 → 거의 동시에 난 소리 가운데 가장 크게 들린 휴대폰의 주인이 낸 것으로 침.
// 비슷하게 큰 소리(차이 NEAR 안쪽)가 둘이면 둘 다 낸 것. 신호가 조금씩 늦게 오므로 WAIT 초 모아서 견줌. hear(이름, 크기 0~1, 초) 를 매번 넣고 take(이름, 초) 로 꺼냄(0 = 소리 없음)
// TV 효과음이 마이크에 들어가는 것 거르기: tv() = 지금 TV 가 내는 소리 크기(dB). 셋·둘·하나 소리가 휴대폰마다 얼마나 크게 들리는지 재 두고(learn, 셋 가운데 가장 작은 값: 누가 떠들어도 하나는 조용함) 그만큼은 TV 소리로 보고 뺌. 27 = createMic 에서 크기 0~1 이 뜻하는 dB 폭
export function createEars({ MIN = 0.08, NEAR = 0.15, WAIT = 0.1, KEEP = 0.2, AGAIN = 0.45, OVER = 0.12, tv = () => -120, now = () => performance.now() / 1000 } = {}) {
  const H = {}, next = {}, leak = {}, seen = {}, out = []; const peak = (k, t) => { const L = H[k]; let m = 0; if (L) for (const [a, v] of L) if (t - a <= KEEP && v > m) m = v; return m; };
  /** 조금 전(신호가 늦게 오는 만큼 0.55초)까지 TV 가 낸 가장 큰 소리 */
  const loud = () => { const t = now(); if (!out.length || t - out.at(-1)[0] > 0.008) out.push([t, tv()]); while (t - out[0][0] > 0.55) out.shift(); let m = -120; for (const [, d] of out) if (d > m) m = d; return m; };
  /** TV 소리만으로 이 휴대폰에 들릴 크기 */
  const mine = (k) => { const d = loud(); return d < -70 || leak[k] == null ? 0 : (d - leak[k]) / 27; };
  return {
    hear(k, v, t) { const over = mine(k), q = over > 0 && v < over + OVER ? 0 : v || 0, L = (H[k] ??= []); L.push([t, q]); while (L.length && t - L[0][0] > KEEP) L.shift(); },
    /** 셋·둘·하나 동안: {이름: 크기}, n = 몇 번째 소리인지(0~2) */
    learn(V, n) { const d = loud(); for (const k in V) { const s = (seen[k] ??= []), c = (s[n] ??= { v: 0, d: -120 }); c.v = Math.max(c.v, V[k]); c.d = Math.max(c.d, d); const ok = s.filter((o) => o && o.d > -70); if (ok.length) leak[k] = Math.max(...ok.map((o) => o.d - o.v * 27)); } },
    leak,
    take(k, t) { const p = peak(k, t); if (p < MIN) { next[k] = null; return 0; } if (next[k] == null) { next[k] = t + WAIT; return 0; } if (t < next[k]) return 0; const top = Math.max(...Object.keys(H).map((q) => peak(q, t))), won = p >= top - NEAR; next[k] = t + (won ? AGAIN : WAIT); return won ? p : 0; },
  };
}
