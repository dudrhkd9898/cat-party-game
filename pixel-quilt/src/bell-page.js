// 방울 훔치기 단독 시험 페이지(휴대폰이나 컴퓨터 하나: 나 1마리 + 컴퓨터 3마리, 또는 관전). ?watch=1 바로 관전
import { startSfx } from './sfx.js';
startSfx('tv');
import { createFabrics } from './from-quilt/fabric.js';
import { loadDollRig } from './felt-doll.js';
import { soloTeam, watching } from './solo-team.js';
import { runBellGame, BELL_CSS, BELL_COLOR } from './bell-game.js';
import { createMic } from './mic.js';
const st = document.createElement('style'); st.textContent = BELL_CSS; document.head.appendChild(st);
const Q = new URLSearchParams(location.search), K = ['cheese', 'mack', 'berry', 'tux'], NAME = { cheese: '치즈', mack: '고등어', berry: '딸기', tux: '턱시도' }, view = document.getElementById('view'), pad = document.getElementById('pad'), mic = createMic();
const [fabrics, rig] = [createFabrics(), await loadDollRig(undefined, window.CAT_USER || './figure/cat-user.glb', { all: true })]; document.getElementById('loading').remove(); window.__ready = true;
const opt = { host: view, pad, kinds: K, rig, fabrics, mic, seed: Q.has('seed') ? +Q.get('seed') : undefined, dur: Q.has('dur') ? +Q.get('dur') : undefined, manual: Q.has('still') };
const solo = () => soloTeam('bell', { kinds: K });
if (Q.has('watch')) { watching(true); for (;;) await runBellGame({ ...opt, team: solo() }); }
let note = '', last = null;
for (;;) {
  pad.innerHTML = `<div class="menu"><p>까만 배 안에서는 <b>소리를 내야 보여요.</b> 방울을 주워 내 색 바구니에 넣으세요. 귀신은 소리를 듣고 와요.</p>
    <p>조이스틱을 살짝 밀면 살금살금 걸어요. 그물에 걸리면 흔들거나 버튼을 연타해요. 대포 옆에서 버튼을 누르면 쾅!</p>
    ${last ? `<p>${last.map((k, i) => `<b style="color:${BELL_COLOR[k]}">${i + 1}등 ${NAME[k]}</b>`).join(' ')}</p>` : ''}
    <button data-a="mic" class="mic${mic.on ? ' on' : ''}">${mic.on ? '마이크 켜짐' : '마이크 켜기'}</button>${note ? `<p>${note}</p>` : ''}
    <div class="g">${K.map((k) => `<button data-a="${k}" style="background:${BELL_COLOR[k]}">${NAME[k]}</button>`).join('')}</div><button data-a="watch" class="sub">구경하기</button></div>`;
  const a = await new Promise((ok) => { pad.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { pad.onclick = null; ok(b.dataset.a); } }; });
  if (a === 'mic') { note = mic.on ? '' : (await mic.start()) ? '' : mic.why + '. 버튼으로 할 수 있어요.'; continue; }
  try { window.DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch {}
  watching(a === 'watch'); last = await runBellGame({ ...opt, human: a === 'watch' ? null : a, team: solo() }); watching(false);
}
