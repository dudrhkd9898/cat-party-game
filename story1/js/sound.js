// 소리: 효과음·목소리는 한 파일에 이어 붙인 mp3 에서 잘라 씀. 브라우저가 막으므로 화면을 처음 누를 때 켜짐
import { S, save } from './store.js';
let AC = null, out = null, gS = null, gV = null, gM = null, sfxA = null, sfxT = null, vA = null, vT = null, now = null, song = null; const buf = {}, vbuf = new Map(), turn = {}, songs = {}; export const heard = [];
export async function loadSound(get) { const [a, b, c, d] = await Promise.all([get('audio/sfx.mp3', 'arrayBuffer'), get('audio/sfx.json', 'json'), get('audio/voice.mp3', 'arrayBuffer'), get('audio/voice.json', 'json')]); sfxA = a; sfxT = b; vA = c; vT = d; if (AC) prime(); }
const dec = (A, [s, n]) => new Promise((ok) => { try { AC.decodeAudioData(A.slice(s, s + n), ok, () => ok(null)); } catch { ok(null); } });
const prime = () => { if (!sfxT || prime.on) return; prime.on = true; for (const n in sfxT) dec(sfxA, sfxT[n]).then((b) => { buf[n] = b; if (n === 'loop-island') sea(); }); };
export function wake() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C({ latencyHint: 'interactive' }); } catch { return; } out = AC.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(AC.destination); [gS, gV, gM] = [.75, 1.0, S.set.music ? .30 : 0].map((v) => { const g = AC.createGain(); g.gain.value = v; g.connect(out); return g; }); prime(); if (song) play(song); }
  if (AC.state !== 'running') AC.resume?.().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
let bed = null; const sea = () => { if (bed || !buf['loop-island']) return; bed = AC.createBufferSource(); const g = AC.createGain(), b = bed.buffer = buf['loop-island']; bed.loop = true; bed.loopStart = .06; bed.loopEnd = b.duration - .06; g.gain.value = .35; bed.connect(g).connect(gS); bed.start(); };
export function sfx(name, { v = 1, r = 1, d = 0 } = {}) {
  heard.push(name); if (heard.length > 400) heard.shift(); if (!AC || AC.state !== 'running') return; let n = name; if (!buf[n]) { const L = Object.keys(sfxT || {}).filter((k) => k.replace(/\d+$/, '') === name); if (!L.length) return; turn[name] = ((turn[name] ?? -1) + 1) % L.length; n = L[turn[name]]; } if (!buf[n]) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf[n]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(gS); s.start(AC.currentTime + d);
}
/** 대사를 읽음(여러 줄이면 차례로, must = 목소리를 꺼 두어도). 끝나면(또는 끊기면) 풀리는 약속. 읽을 수 없으면 바로 풀림 */
export async function voice(ids, must = false) {
  hush(); const me = now = {}; let read = false;
  for (const id of [ids].flat()) {
    if (!AC || !vT?.[id] || !(S.set.voice || must)) break; let b = vbuf.get(id); if (!b) { b = await dec(vA, vT[id]); vbuf.set(id, b); if (vbuf.size > 50) vbuf.delete(vbuf.keys().next().value); } if (now !== me || !b || AC.state !== 'running') break; read = true;
    gM.gain.setTargetAtTime(S.set.music ? .13 : 0, AC.currentTime, .1); await new Promise((ok) => { const s = me.s = AC.createBufferSource(); s.buffer = b; s.connect(gV); s.onended = ok; s.start(); }); if (now !== me) return true;
  }
  if (now === me) { now = null; if (read) gM.gain.setTargetAtTime(S.set.music ? .30 : 0, AC.currentTime, .5); } return read;
}
export const hush = () => { const s = now?.s; now = null; try { s?.stop(); } catch { /* 이미 끝남 */ } };
export const talking = () => !!now?.s;
function play(name) { for (const n in songs) if (n !== name) { const o = songs[n]; o.g.gain.setTargetAtTime(0, AC.currentTime, .25); clearTimeout(o.t); o.t = setTimeout(() => o.el.pause(), 1200); } if (!name) return; let o = songs[name]; if (!o) { const el = new Audio(`audio/music-${name}.mp3`); el.loop = true; el.preload = 'auto'; o = songs[name] = { el, g: AC.createGain() }; o.g.gain.value = 0; try { AC.createMediaElementSource(el).connect(o.g).connect(gM); } catch { return; } } clearTimeout(o.t); o.g.gain.setTargetAtTime(1, AC.currentTime, .3); if (S.set.music) o.el.play().catch(() => {}); }
export function music(name) { if (song === name) return; song = name; if (AC) play(name); }
export function option(k, on) { S.set[k] = on; save(); if (k === 'voice' && !on) hush(); if (k === 'music' && AC) { gM.gain.setTargetAtTime(on ? .30 : 0, AC.currentTime, .1); if (on) play(song); else for (const n in songs) songs[n].el.pause(); } }
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) { AC.suspend?.(); for (const n in songs) songs[n].el.pause(); } else { AC.resume?.(); if (song && S.set.music) songs[song]?.el.play().catch(() => {}); } });
