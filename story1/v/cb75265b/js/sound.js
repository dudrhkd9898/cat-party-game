// 소리: 효과음·목소리는 한 파일에 이어 붙인 mp3 에서 잘라 씀. 브라우저가 막으므로 화면을 처음 누를 때 켜짐
// 목소리는 두 가지: 배움에 꼭 필요한 줄(받아쓰기, 갈매기 주문, 수와 차례, 획순, 막혔을 때 도움)만 진짜 말로 읽고(audio/voice), 나머지 대사는 옹알옹알 말소리(babble.js)
import { S, save } from './store.js';
import { G } from './stage.js';
import { L } from './lines.js';
import { mono } from './ko.js';
import { beats, chirp, tune } from './babble.js';
let AC = null, out = null, gS = null, gV = null, gM = null, sfxA = null, sfxT = null, vA = null, vT = null, bA = null, bab = null, now = null, song = null; const buf = {}, vbuf = new Map(), turn = {}, songs = {}; export const heard = [];
/** ch = 챕터. 둘째 챕터부터는 그 챕터의 목소리(audio/voice2 …)를 뒤에 이어 붙임 */
export async function loadSound(get, ch = 1) { const more = ch > 1 ? Promise.all([get(`audio/voice${ch}.mp3`, 'arrayBuffer'), get(`audio/voice${ch}.json`, 'json')]) : null; const [a, b, c, d, e] = await Promise.all([get('audio/sfx.mp3', 'arrayBuffer'), get('audio/sfx.json', 'json'), get('audio/voice.mp3', 'arrayBuffer'), get('audio/voice.json', 'json'), get('audio/babble.mp3', 'arrayBuffer')]); sfxA = a; sfxT = b; vA = c; vT = d; bA = e; if (more) { const [m, t] = await more, q = new Uint8Array(vA.byteLength + m.byteLength); q.set(new Uint8Array(vA)); q.set(new Uint8Array(m), vA.byteLength); for (const k in t) vT[k] = [t[k][0] + vA.byteLength, ...t[k].slice(1)]; vA = q.buffer; } if (AC) prime(); }
const dec = (A, [s, n]) => new Promise((ok) => { try { AC.decodeAudioData(A.slice(s, s + n), ok, () => ok(null)); } catch { ok(null); } });
const prime = () => { if (!sfxT || prime.on) return; prime.on = true; dec(bA, [0, bA.byteLength]).then((b) => { if (b) tune(b); bab = b; }); for (const n in sfxT) dec(sfxA, sfxT[n]).then((b) => { buf[n] = b; if (n === 'loop-island') sea(); }); };
export function wake() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C({ latencyHint: 'interactive' }); } catch { return; } out = AC.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(AC.destination); [gS, gV, gM] = [.75, 1.0, S.set.music ? .30 : 0].map((v) => { const g = AC.createGain(); g.gain.value = v; g.connect(out); return g; }); prime(); if (song && !mute) play(song); }
  if (AC.state !== 'running') AC.resume?.().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
let bed = null; const sea = () => { if (bed || !buf['loop-island']) return; bed = AC.createBufferSource(); const g = AC.createGain(), b = bed.buffer = buf['loop-island']; bed.loop = true; bed.loopStart = .06; bed.loopEnd = b.duration - .06; g.gain.value = .35; bed.connect(g).connect(gS); bed.start(); };
/** 패드에 'TV를 봐요'가 떠 있거나 빨리 따라잡는 동안에는 효과음을 내지 않음(소리는 TV 에서) */
export function sfx(name, { v = 1, r = 1, d = 0, own = false } = {}) {
  heard.push(name); if (heard.length > 400) heard.shift(); if (!AC || AC.state !== 'running' || G.rush || (G.dark && !own)) return; let n = name; if (!buf[n]) { const L = Object.keys(sfxT || {}).filter((k) => k.replace(/\d+$/, '') === name); if (!L.length) return; turn[name] = ((turn[name] ?? -1) + 1) % L.length; n = L[turn[name]]; } if (!buf[n]) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf[n]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(gS); s.start(AC.currentTime + d);
}
const duck = (v, s) => gM.gain.setTargetAtTime(S.set.music ? v : 0, AC.currentTime, s);
/** 대사를 읽음(여러 줄이면 차례로, must = 목소리를 꺼 두어도). 끝나면(또는 끊기면) 풀리는 약속: 진짜 말로 읽었으면 true, 옹알옹알이거나 못 읽었으면 false(읽을 시간을 따로 주어야 함) */
export async function voice(ids, must = false) {
  hush(); const me = now = {}; let read = false;
  for (const id of [ids].flat()) { if (vT?.[id] && L[id] && mono(L[id][1]) !== L[id][1]) continue;      // 혼자 할 때 '친구에게 말해 줘' 같은 말은 건너뜀
    if (AC && vT && !vT[id] && L[id] && bab && S.set.voice && AC.state === 'running') { duck(.20, .1); me.s = chirp(AC, gV, bab, beats(L[id][1], L[id][0])); await me.s.done; me.s = null; if (now !== me) return false; duck(.30, .5); continue; }
    if (!AC || !vT?.[id] || !(S.set.voice || must)) break; let b = vbuf.get(id); if (!b) { b = await dec(vA, vT[id]); vbuf.set(id, b); if (vbuf.size > 50) vbuf.delete(vbuf.keys().next().value); } if (now !== me || !b || AC.state !== 'running') break; read = true;
    gM.gain.setTargetAtTime(S.set.music ? .13 : 0, AC.currentTime, .1); await new Promise((ok) => { const s = me.s = AC.createBufferSource(); s.buffer = b; s.connect(gV); s.onended = ok; s.start(); }); if (now !== me) return true;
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
