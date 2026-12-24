// 휴대폰 마이크로 소리 크기만 잼(녹음·전송 없음). 방의 조용한 정도를 스스로 맞추고, 그보다 얼마나 큰지 0~1 로
export function createMic() {
  let ctx, an, buf, stream, floor = -55, lev = 0, timer = 0; const M = { on: false, why: '', db: -99,
    async start() {
      if (M.on) return true; if (!navigator.mediaDevices?.getUserMedia) { M.why = '이 브라우저에서는 마이크를 못 써요'; return false; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { M.why = '마이크 허락을 못 받았어요'; return false; }
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume?.(); an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; buf = new Float32Array(an.fftSize); ctx.createMediaStreamSource(stream).connect(an); M.on = true; timer = setInterval(tick, 25); return true;
    },
    /** 지금 소리 크기 0~1 (0 = 조용) */
    get level() { return lev; }, get floor() { return floor; },
    stop() { clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); M.on = false; lev = 0; } };
  function tick() { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const db = M.db = 10 * Math.log10(s / buf.length + 1e-9); floor += db < floor ? (db - floor) * 0.08 : Math.min(0.02, (db - floor) * 0.004); floor = Math.max(-70, Math.min(-28, floor)); const q = Math.min(1, Math.max(0, (db - floor - 13) / 27)); lev = q > lev ? q : lev * 0.8; if (lev < 0.01) lev = 0; }
  return M;
}
