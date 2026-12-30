// 옹알옹알 말소리: 글자 하나마다 짧은 소리 하나. 글이 나타나는 빠르기와 똑같이 맞춤
// 높낮이는 글자마다 조금씩 다르고, 물으면 끝이 올라가고, 외치면 높고 힘차고, 마치면 내려감. 낱소리 모음은 tools/babble.py 가 만듦(audio/babble.mp3)
const CELL = .22, PAD = .026, ROWS = 10, COLS = 7;      // 칸 길이, 칸 앞의 빈 소리, 첫소리 수, 모음 수
const CHO = [1, 1, 2, 3, 3, 4, 5, 6, 6, 7, 7, 0, 8, 8, 8, 1, 3, 6, 9], JUNG = [0, 6, 0, 6, 1, 6, 1, 6, 2, 0, 6, 6, 2, 3, 1, 6, 5, 3, 4, 5, 5];      // ㄱㄲㄴ… → ㅇㄱㄴㄷㄹㅁㅂㅅㅈㅎ, ㅏㅐㅑ… → ㅏㅓㅗㅜㅡㅣㅔ
/** 누가: 목소리 줄, 글자 사이(초), 높이(반음), 글자마다 흔들리는 폭 */
const WHO = { 치: { row: 0, step: .074, up: 0, sway: 1.5 }, 섬: { row: 1, step: .094, up: 0, sway: 1.0 }, 길: { row: 0, step: .078, up: -4, sway: .8 }, 닭: { row: 0, step: .066, up: 5, sway: 2.4 }, 곰: { row: 1, step: .100, up: -4.5, sway: 1.3 }, 끼: { row: 0, step: .064, up: 8, sway: 2.6 }, 불: { row: 1, step: .108, up: -7, sway: 1.1 }, 주: { row: 1, step: .082, up: 2.5, sway: 1.6 }, 왕: { row: 1, step: .104, up: -2.5, sway: 1.8 }, 책: { row: 1, step: .092, up: 4, sway: .9 }, 솔: { row: 0, step: .078, up: 2.5, sway: 1.2 }, 도: { row: 1, step: .080, up: 1, sway: 1.8 }, 방: { row: 0, step: .070, up: 4, sway: 2.0 }, 모: { row: 0, step: .078, up: 1, sway: 1.6 } };
/** 한 글자 → [낱소리 번호, 받침이 있는지]. 소리 낼 글자가 아니면 null */
function sound(c) { const n = c.charCodeAt(0) - 0xac00; if (n >= 0 && n < 11172) return [CHO[Math.floor(n / 588)] * COLS + JUNG[Math.floor(n % 588 / 28)], n % 28 > 0]; const j = 'ㅏㅓㅗㅜㅡㅣㅔ'.indexOf(c); if (j >= 0) return [j, false]; const k = 'ㅇㄱㄴㄷㄹㅁㅂㅅㅈㅎ'.indexOf(c); return k >= 0 ? [k * COLS + 4, false] : null; }
/** 글 → 글자마다 나타날 때(초)와 소리들 */
export function beats(text, who) {
  const V = WHO[who] || WHO.치, ch = [...text], at = [], notes = []; let t = .05, a = 0;
  while (a < ch.length) {
    let b = a; while (b < ch.length - 1 && !(/[.!?]/.test(ch[b]) && !/[.!?]/.test(ch[b + 1]))) b++; const part = ch.slice(a, b + 1), end = part[part.length - 1], all = part.filter(sound).length; let k = 0;
    part.forEach((c, i) => {
      at[a + i] = t; const s = sound(c); if (!s) { t += V.step * (c === ' ' ? .6 : c === ',' ? 2.6 : /[.!?]/.test(c) ? 3.4 : 0); return; }
      const u = all > 1 ? k / (all - 1) : 1, left = all - 1 - k, h = ((c.charCodeAt(0) * 2654435761 + k * 40503) >>> 0) % 1000 / 500 - 1; let p = V.up + h * V.sway, v = .85 + .15 * Math.abs(h);
      if (end === '?') p += left === 0 ? 5.5 : left === 1 ? 2.6 : left === 2 ? 1 : 0; else if (end === '!') { p += 2.2 - 1.4 * u; v += .15; if (!left) p += 1.4; } else p += 1.2 - 2.4 * u - (left ? 0 : 1.2);
      notes.push({ t, n: V.row * ROWS * COLS + s[0], p, v, d: V.step }); t += V.step * (s[1] ? 1.16 : 1) * (left ? 1 : 1.3); k++;
    }); a = b + 1;
  } return { at, notes, end: t };
}
/** mp3 를 푼 뒤 앞에 덧붙은 빈 소리만큼 자리를 맞춤(브라우저마다 다름): 첫 칸의 소리는 .030초에 시작해야 함 */
let off = 0; export function tune(b) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .03) i++; const t = i / b.sampleRate - .032; off = Math.abs(t) < .15 ? t : 0; return off; }
/** 소리를 차례로 예약함. → {stop, done} */
export function chirp(AC, out, buf, B) {
  const bus = AC.createGain(), t0 = AC.currentTime + .03, L = []; bus.gain.value = .9; bus.connect(out);
  for (const q of B.notes) { const s = AC.createBufferSource(), g = AC.createGain(), r = 2 ** (q.p / 12), t = t0 + q.t; s.buffer = buf; s.playbackRate.value = r; g.gain.setValueAtTime(q.v, t); g.gain.setTargetAtTime(0, t + q.d * 1.05, .020); s.connect(g).connect(bus); s.start(t, Math.max(0, q.n * CELL + PAD + off), .165); s.stop(t + q.d * 1.05 + .12); L.push(s); }
  let end; const done = new Promise((ok) => { end = ok; }), h = setTimeout(end, (B.end + .05) * 1000); return { done, stop() { clearTimeout(h); bus.gain.setTargetAtTime(0, AC.currentTime, .012); setTimeout(() => { for (const s of L) try { s.stop(); } catch { /* 이미 끝남 */ } bus.disconnect(); }, 80); end(); } };
}
