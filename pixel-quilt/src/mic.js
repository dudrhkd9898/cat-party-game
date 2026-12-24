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
export function createEars({ MIN = 0.08, NEAR = 0.15, WAIT = 0.1, KEEP = 0.2, AGAIN = 0.45 } = {}) {
  const H = {}, next = {}; const peak = (k, t) => { const L = H[k]; let m = 0; if (L) for (const [a, v] of L) if (t - a <= KEEP && v > m) m = v; return m; };
  return {
    hear(k, v, t) { const L = (H[k] ??= []); L.push([t, v || 0]); while (L.length && t - L[0][0] > KEEP) L.shift(); },
    take(k, t) { const p = peak(k, t); if (p < MIN) { next[k] = null; return 0; } if (next[k] == null) { next[k] = t + WAIT; return 0; } if (t < next[k]) return 0; const top = Math.max(...Object.keys(H).map((q) => peak(q, t))), mine = p >= top - NEAR; next[k] = t + (mine ? AGAIN : WAIT); return mine ? p : 0; },
  };
}
