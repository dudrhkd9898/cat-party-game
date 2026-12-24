// 소리(2026-12-24, 사용자가 고른 소리. 묶음 tools/sfx/pack.py → public/sfx/*.flac · sfx-map.js).
// 어디서 나는지: 화면에 보이는 일은 TV 에서(sfx), 휴대폰을 손으로 만지는 느낌은 그 휴대폰에서(touch). startSfx 를 부르지 않은 곳에서는 둘 다 아무 일도 안 함.
// 음악(사용자가 수노로 만든 여섯 곡, TV 에서만): music('title' | 'board' | 'fun' | 'sneak' | 'potato' | 'win' | null) 0.5초쯤 서서히 바뀜, 곡을 자르지 않고 끝까지 틀고 처음부터 다시. 말판 곡은 멈춘 데서 이어짐. duck(초) = 잠깐 작게
// 크기: 음악과 효과음 따로 0~10(8 = 원래 크기), 이 브라우저에 기억. volume('music' | 'sfx', 값)
//   startSfx('tv' | 'pad') · sfx('jump') 는 jump1~3 을 번갈아 · sfx('jump', {v 크기, r 빠르기와 높이, d 몇 초 뒤}) · loop('island', 1) 되풀이(0 = 서서히 끔) · quiet() 되풀이 모두 끔
// 브라우저는 화면을 한 번 누르기 전에는 소리를 막음: onSfx(알림)로 막혔는지 알려 줌(TV 안내 글). M = 소리 끄고 켜기
import { SFX, VER } from './sfx-map.js';
const VOL = { tv: 0.95, pad: 0.8 }, LOOP = 0.8, SAME = 0.035;      // LOOP = 깔리는 소리 크기(파일이 이미 작음), SAME = 같은 소리가 이보다 빨리 겹치면 하나만
let mode = null, ctx = null, out = null, an = null, wave = null, buf = null, tell = null, off = false; const turn = {}, last = {}, loops = {}, log = [];
const vol = { music: 8, sfx: 8 }, bus = {}, songs = {}; let song = null, hush = 1, duckT = 0;
try { off = localStorage.getItem('catparty-mute') === '1'; Object.assign(vol, JSON.parse(localStorage.getItem('catparty-vol') || '{}')); } catch { /* 저장 못 함 */ }
const loud = (k) => (vol[k] / 8) ** 1.5 * (k === 'music' ? hush : 1), level = (k, t = 0.05) => bus[k]?.gain.setTargetAtTime(loud(k), ctx.currentTime, t);
const group = {}; for (const n of Object.keys(SFX.tv)) { const g = n.replace(/\d+$/, ''); if (g !== n) (group[g] ??= []).push(n); }
const say = () => tell?.({ blocked: !!ctx && ctx.state !== 'running', off });
export function startSfx(kind) {
  if (mode) return; mode = kind; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
  out = ctx.createGain(); out.gain.value = off ? 0 : VOL[kind]; const soft = ctx.createDynamicsCompressor(); Object.assign(soft.threshold, { value: -9 }); soft.ratio.value = 8; soft.attack.value = 0.002; soft.release.value = 0.12;      // 여럿이 겹쳐도 안 찢어지게
  an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; wave = new Float32Array(an.fftSize); out.connect(soft); soft.connect(an); an.connect(ctx.destination); for (const k of ['music', 'sfx']) { bus[k] = ctx.createGain(); bus[k].gain.value = loud(k); bus[k].connect(out); }
  const wake = () => { if (ctx.state !== 'running') ctx.resume().then(say).catch(() => {}); if (song) songs[song]?.el.play().catch(() => {}); }; for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, true); ctx.onstatechange = say;
  if (kind === 'tv') addEventListener('keydown', (e) => { if (e.key?.toLowerCase() === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey) mute(!off); });
  fetch(`./sfx/${kind}.flac?v=${VER}`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a)).then((b) => { buf = b; for (const n in loops) if (loops[n].want) run(n); }).catch(() => {}); say();
  window.__sfx = { log, get ready() { return !!buf; }, get state() { return ctx.state; }, get loops() { return Object.keys(loops).filter((n) => loops[n].want); }, get song() { return song; }, songs, vol, level: sfxLevel };
}
export const onSfx = (f) => { tell = f; say(); };
export function mute(on) { off = on; try { localStorage.setItem('catparty-mute', on ? '1' : '0'); } catch { /* 저장 못 함 */ } if (out) out.gain.setTargetAtTime(on ? 0 : VOL[mode], ctx.currentTime, 0.03); say(); }
function start(name, o, at) { const [s, d] = SFX[mode][name], q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = buf; q.playbackRate.value = o.r || 1; g.gain.value = o.v ?? 1; q.connect(g).connect(bus.sfx); q.start(at, s, d); return q; }
/** 소리 하나 */
function play(name, o = {}) {
  if (!mode) return; const M = SFX[mode]; let n = name; if (!M[n]) { const G = group[name]; if (!G || !M[G[0]]) return; turn[name] = ((turn[name] ?? -1) + 1) % G.length; n = G[turn[name]]; }
  const at = (ctx?.currentTime || 0) + (o.d || 0), was = last[name]; if (was != null && Math.abs(at - was) < SAME && ctx?.state === 'running') return; last[name] = at; log.push([+(performance.now() / 1000 + (o.d || 0)).toFixed(2), n]); if (log.length > 600) log.shift();
  if (buf && ctx.state === 'running') start(n, o, at);
}
/** 휴대폰을 손으로 만질 때 그 휴대폰에서 나는 소리(TV 화면 안에서 휴대폰을 흉내 낼 때도 남) */
export const touch = (name, o) => play(name, o);
/** TV 에 보이는 일의 소리. 휴대폰에서 같은 코드를 돌려도(안개 미로·하트 상자) 조용함 */
export const sfx = (name, o) => { if (mode === 'tv') play(name, o); };
/** 준비 소리(TV): n = 방금 누른 사람까지 준비한 수(도, 미, 솔, 높은 도로 올라감), 0 = 준비 취소 */
export const readySfx = (n) => sfx(n ? `ready${Math.min(4, n)}` : 'ready-off');
/** 깔리는 소리의 크기. 음악이 나오는 동안 섬 소리는 절반 */
const aim = (n) => loops[n].want * LOOP * (n === 'loop-island' && song ? 0.5 : 1);
function run(n) { const L = loops[n]; if (!buf || L.src) return; const [s, d] = SFX[mode][n]; L.g = ctx.createGain(); L.g.gain.value = 0; L.src = ctx.createBufferSource(); Object.assign(L.src, { buffer: buf, loop: true, loopStart: s, loopEnd: s + d }); L.src.connect(L.g).connect(bus.sfx); L.src.start(0, s); L.g.gain.setTargetAtTime(aim(n), ctx.currentTime, 0.5); }
/** 깔리는 소리: name = 'island' | 'water' | 'wind' | 'fire' 장작 | 'night' 밤 풀벌레, vol 0 = 서서히 끔 */
export function loop(name, vol = 1) {
  const n = `loop-${name}`; if (mode !== 'tv' || !SFX.tv[n] || (loops[n]?.want || 0) === vol) return; const L = (loops[n] ??= {}); L.want = vol; if (!ctx) return; if (vol) { clearTimeout(L.end); if (L.src) L.g.gain.setTargetAtTime(aim(n), ctx.currentTime, 0.5); else run(n); }
  else if (L.src) { L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.35); clearTimeout(L.end); L.end = setTimeout(() => { if (!L.want && L.src) { L.src.stop(); L.src = null; } }, 2500); }
}
/** 음악 바꾸기. null = 끔 */
export function music(name) {
  if (mode !== 'tv' || song === name) return; const was = songs[song]; song = name; if (!ctx) return; const I = loops['loop-island']; if (I?.src) I.g.gain.setTargetAtTime(aim('loop-island'), ctx.currentTime, 0.5);
  if (was) { was.g.gain.cancelScheduledValues(0); was.g.gain.setTargetAtTime(0, ctx.currentTime, 0.14); was.end = setTimeout(() => was.el.pause(), 700); }
  if (!name) return; let S = songs[name];
  if (!S) { const el = new Audio(`./music/music-${name}.mp3?v=1`); el.loop = true; el.preload = 'auto'; S = songs[name] = { el, g: ctx.createGain() }; S.g.gain.value = 0; ctx.createMediaElementSource(el).connect(S.g).connect(bus.music); }
  clearTimeout(S.end); if (name !== 'board') S.el.currentTime = 0; S.g.gain.cancelScheduledValues(0); S.g.gain.setTargetAtTime(1, ctx.currentTime + (was ? 0.4 : 0), 0.12); S.el.play().catch(() => {});      // 막혀 있으면 화면을 누를 때 wake 가 틂
}
/** 음악을 k 배로 줄임. sec 이 있으면 그만큼만(팡파르가 들리게), 없으면 다시 부를 때까지(멈춤 화면) */
export function duck(sec, k = 0.25) { clearTimeout(duckT); hush = k; level('music', 0.12); if (sec) duckT = setTimeout(() => { hush = 1; level('music', 0.4); }, sec * 1000); }
/** 소리 크기 0~10. 값을 안 주면 지금 크기 */
export function volume(k, v) { if (v == null) return vol[k]; vol[k] = Math.max(0, Math.min(10, Math.round(v))); level(k); try { localStorage.setItem('catparty-vol', JSON.stringify(vol)); } catch { /* 저장 못 함 */ } return vol[k]; }
export const quiet = () => { for (const n in loops) loop(n.slice(5), 0); };
/** 지금 나가는 소리의 크기(dB). 방울 훔치기가 TV 소리와 고양이 목소리를 가릴 때 씀 */
export function sfxLevel() { if (!an || ctx.state !== 'running') return -120; an.getFloatTimeDomainData(wave); let s = 0; for (const x of wave) s += x * x; return 10 * Math.log10(s / wave.length + 1e-12); }
