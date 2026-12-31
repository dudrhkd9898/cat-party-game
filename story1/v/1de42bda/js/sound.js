// 소리: 효과음·목소리는 한 파일에 이어 붙인 mp3 에서 잘라 씀. 브라우저가 막으므로 화면을 처음 누를 때 켜짐
// 목소리는 두 가지: 배움에 꼭 필요한 줄(받아쓰기, 갈매기 주문, 수와 차례, 획순, 막혔을 때 도움)만 진짜 말로 읽고(audio/voice), 나머지 대사는 옹알옹알 말소리(babble.js)
import { S, save } from './store.js';
import { G } from './stage.js';
import { L } from './lines.js';
import { mono } from './ko.js';
import { beats, chirp, tune } from './babble.js';
let AC = null, out = null, gS = null, gV = null, gT = null, gM = null, sfxA = null, sfxT = null, vA = null, vT = null, bA = null, bab = null, now = null, song = null; const buf = {}, vbuf = new Map(), turn = {}, songs = {}; export const heard = [];
let from = null, page = 1, want = '', vK = '';
/** 진짜 말 두 가지: 임시 목소리(audio/voice)와 받은 녹음(audio/rec). 둘째 챕터부터는 그 챕터의 것(voice2 …)을 뒤에 이어 붙임 */
async function speech(k) { const one = (c) => Promise.all([from(`audio/${k || 'voice'}${c}.mp3`, 'arrayBuffer'), from(`audio/${k || 'voice'}${c}.json`, 'json')]), [[A, T], more] = await Promise.all([one(''), page > 1 ? one(page) : null]); if (!more) return [A, T]; const [m, t] = more, q = new Uint8Array(A.byteLength + m.byteLength); q.set(new Uint8Array(A)); q.set(new Uint8Array(m), A.byteLength); for (const i in t) T[i] = [t[i][0] + A.byteLength, ...t[i].slice(1)]; return [q.buffer, T]; }
/** 목소리 고르기(선생님 화면): 'rec' = 녹음, 그 밖에는 임시 목소리. 놀이 중에 바꿔도 다음 말부터 바뀜 */
export async function tongue(k) { k = k === 'rec' ? k : ''; if (k === want || !from) return; const old = want; want = k; try { const [A, T] = await speech(k); if (want === k) { vA = A; vT = T; vK = k; } } catch { if (want === k) want = old; } }
export async function loadSound(get, ch = 1, k = '') { from = get; page = ch; want = vK = k === 'rec' ? k : ''; const [a, b, [c, d], e] = await Promise.all([get('audio/sfx.mp3', 'arrayBuffer'), get('audio/sfx.json', 'json'), speech(want), get('audio/babble.mp3', 'arrayBuffer')]); sfxA = a; sfxT = b; vA = c; vT = d; bA = e; if (AC) prime(); }
const dec = (A, [s, n]) => new Promise((ok) => { try { AC.decodeAudioData(A.slice(s, s + n), ok, () => ok(null)); } catch { ok(null); } });
const prime = () => { if (!sfxT || prime.on) return; prime.on = true; dec(bA, [0, bA.byteLength]).then((b) => { if (b) tune(b); bab = b; }); for (const n in sfxT) dec(sfxA, sfxT[n]).then((b) => { buf[n] = b; if (n === 'loop-island') sea(); }); };
export function wake() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C({ latencyHint: 'interactive' }); } catch { return; } out = AC.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(AC.destination); [gS, gV, gM] = [.75, 1.0, S.set.music ? .30 : 0].map((v) => { const g = AC.createGain(); g.gain.value = v; g.connect(out); return g; }); gT = AC.createGain(); gT.gain.value = 1.4; gT.connect(gV); /* 진짜 말은 음악과 효과음보다 또렷하게 */ prime(); if (song && !mute) play(song); }
  if (AC.state !== 'running') AC.resume?.().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
let bed = null; const sea = () => { if (bed || !buf['loop-island']) return; bed = AC.createBufferSource(); const g = AC.createGain(), b = bed.buffer = buf['loop-island']; bed.loop = true; bed.loopStart = .06; bed.loopEnd = b.duration - .06; g.gain.value = .35; bed.connect(g).connect(gS); bed.start(); };
/** 패드에 'TV를 봐요'가 떠 있거나 빨리 따라잡는 동안에는 효과음을 내지 않음(소리는 TV 에서) */
export function sfx(name, { v = 1, r = 1, d = 0, own = false } = {}) {
  heard.push(name); if (heard.length > 400) heard.shift(); if (!AC || AC.state !== 'running' || G.rush || (G.dark && !own)) return; let n = name; if (!buf[n]) { const L = Object.keys(sfxT || {}).filter((k) => k.replace(/\d+$/, '') === name); if (!L.length) return; turn[name] = ((turn[name] ?? -1) + 1) % L.length; n = L[turn[name]]; } if (!buf[n]) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf[n]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(gS); s.start(AC.currentTime + d);
}
/** 건반('piano')과 오르골('box') 소리를 그 자리에서 만듦. midi 60 = 가운데 도. 한 번 만든 음은 남겨 둠 */
const notes = {}; export function ding(kind, midi, { v = 1, d = 0 } = {}) {
  if (!AC || AC.state !== 'running' || G.rush) return; const id = kind + midi;
  if (!notes[id]) {
    const sr = AC.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), box = kind === 'box', sec = box ? 1.9 : 1.6, n = Math.floor(sr * sec), b = AC.createBuffer(1, n, sr), D = b.getChannelData(0), P = box ? [[1, 1, 2.6], [2.01, .22, 4.5], [5.42, .08, 15]] : [[1, 1, 2.9], [2, .40, 4.2], [3, .18, 5.8], [4, .08, 8], [5, .04, 11]];
    for (const [m, a, k] of P) { if (f * m > 11000) continue; const w = 2 * Math.PI * f * m; for (let i = 0; i < n; i++) { const t = i / sr; D[i] += a * Math.exp(-k * t) * Math.sin(w * t); } }
    for (let i = 0; i < n; i++) { const t = i / sr; D[i] *= Math.min(1, t / (box ? .003 : .007)) * Math.min(1, (sec - t) * 8) * .6; } notes[id] = b;
  }
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = notes[id]; g.gain.value = v * (box_(kind) ? .42 : .52); s.connect(g).connect(gS); s.start(AC.currentTime + d);
}
const box_ = (k) => k === 'box';
const duck = (v, s) => gM.gain.setTargetAtTime(S.set.music ? v : 0, AC.currentTime, s);
/** 연습 문제의 문장(audio/say): 이름이 '@'로 시작하면 그때 받아 옴. 못 받으면 두 번 더 */
const far = {}, fetch_ = (id, k = 0) => from(`audio/say/${id.slice(1)}.mp3`, 'arrayBuffer').then((A) => dec(A, [0, A.byteLength])).catch(() => (k > 1 ? null : new Promise((r) => setTimeout(r, 500)).then(() => fetch_(id, k + 1)))), farOf = async (id) => { const b = await (far[id] ??= fetch_(id)); if (!b) delete far[id]; const K = Object.keys(far); if (K.length > 24) delete far[K[0]]; return b; };
/** 대사를 읽음(여러 줄이면 차례로, must = 목소리를 꺼 두어도). 끝나면(또는 끊기면) 풀리는 약속: 진짜 말로 읽었으면 true, 옹알옹알이거나 못 읽었으면 false(읽을 시간을 따로 주어야 함) */
export async function voice(ids, must = false) {
  hush(); const me = now = {}; let read = false;
  for (const id of [ids].flat()) { if (vT?.[id] && L[id] && mono(L[id][1]) !== L[id][1]) continue;      // 혼자 할 때 '친구에게 말해 줘' 같은 말은 건너뜀
    if (AC && vT && !vT[id] && L[id] && bab && S.set.voice && AC.state === 'running') { duck(.20, .1); me.s = chirp(AC, gV, bab, beats(L[id][1], L[id][0])); await me.s.done; me.s = null; if (now !== me) return false; duck(.30, .5); continue; }
    const at_ = id[0] === '@'; if (!AC || !(at_ ? from : vT?.[id]) || !(S.set.voice || must)) break; const K = vK + '|' + id; let b = at_ ? await farOf(id) : vbuf.get(K); if (!b && !at_) { b = await dec(vA, vT[id]); vbuf.set(K, b); if (vbuf.size > 50) vbuf.delete(vbuf.keys().next().value); } if (now !== me || !b || AC.state !== 'running') break; read = true;
    duck(.07, .08); await new Promise((ok) => { const s = me.s = AC.createBufferSource(); s.buffer = b; s.connect(gT); s.onended = ok; s.start(); }); if (now !== me) return true;
  }
  if (now === me) { now = null; if (read) gM.gain.setTargetAtTime(S.set.music ? .30 : 0, AC.currentTime, .5); } return read;
}
/** 대사 표에 없는 글(그때그때 만든 풀이 말)은 옹알옹알 */
export async function chatter(text, who = '길') { hush(); if (!AC || !bab || !S.set.voice || AC.state !== 'running') return false; const me = now = {}; duck(.20, .1); me.s = chirp(AC, gV, bab, beats(text, who)); await me.s.done; me.s = null; if (now === me) { now = null; duck(.30, .5); } return false; }
export const hush = () => { const s = now?.s; now = null; try { s?.stop(); } catch { /* 이미 끝남 */ } };
export const talking = () => !!now?.s, soundOn = () => AC?.state === 'running';
function play(name) { for (const n in songs) if (n !== name) { const o = songs[n]; o.g.gain.setTargetAtTime(0, AC.currentTime, .25); clearTimeout(o.t); o.t = setTimeout(() => o.el.pause(), 1200); } if (!name) return; let o = songs[name]; if (!o) { const el = new Audio(`audio/music-${name}.mp3`); el.loop = true; el.preload = 'auto'; o = songs[name] = { el, g: AC.createGain() }; o.g.gain.value = 0; try { AC.createMediaElementSource(el).connect(o.g).connect(gM); } catch { return; } } clearTimeout(o.t); o.g.gain.setTargetAtTime(1, AC.currentTime, .3); if (S.set.music) o.el.play().catch(() => {}); }
/** 음악은 한 기기에서만: 앞장이 아니면 조용히 */
let mute = false; export function solo(on) { if (mute === !on) return; mute = !on; if (AC) play(mute ? null : song); }
export function music(name) { if (song === name) return; song = name; if (AC && !mute) play(name); }
export function option(k, on) { S.set[k] = on; save(); if (k === 'voice' && !on) hush(); if (k === 'music' && AC) { gM.gain.setTargetAtTime(on ? .30 : 0, AC.currentTime, .1); if (on && !mute) play(song); else for (const n in songs) songs[n].el.pause(); } }
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) { AC.suspend?.(); for (const n in songs) songs[n].el.pause(); } else { AC.resume?.(); if (song && S.set.music && !mute) songs[song]?.el.play().catch(() => {}); } });
