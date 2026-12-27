// 말판을 하는 동안의 휴대폰 화면 하나: 글·단추 화면(pad-view.js)과 주사위 화면(pad-step.js)을 갈아 끼움. join.js 와 title.html?mock=1 이 함께 씀
// view.step = {id, dice, path, rolled} 면 주사위 화면을 열고, view.jump = {s: step.id, e: 길, cost} 면 그 화면에서 한 칸 진행. view.guide = 설명 넘기기 단추를 위에 덮음. 나머지는 글·단추 화면. view.lever·view.box 면 레버·상자(pad-things.js). view.mini 면 미니게임 조작 화면(pad-mini.js)
import { touch } from './sfx.js';
import { drawPad, mix, PAD_CSS } from './pad-view.js';
import { createStep, STEP_CSS } from './pad-step.js';
import { createMini, MINI_CSS } from './pad-mini.js';
import { createThings, THING_CSS } from './pad-things.js';
import { wait } from './hp-bar.js';
import { createLand, LAND_CSS } from './land.js';
import { PAD_SKIN, PMENU_SKIN, paints } from './ui-look.js';
import { icon } from './mini-icons.js';
export const waitFor = (who) => `${who.map((i) => `${i + 1}P`).join(', ')} 휴대폰을 기다리는 중`;
export function createPadScreen(host, send) {
  paints();
  if (!document.getElementById('padcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'padcss', textContent: LAND_CSS + PAD_CSS + STEP_CSS + MINI_CSS + THING_CSS + PAD_SKIN + PMENU_SKIN }));
  const pad = document.createElement('div'), box = document.createElement('div'), play = document.createElement('div'), hand = document.createElement('div'), note = document.createElement('div'), menu = document.createElement('div'); box.hidden = play.hidden = hand.hidden = note.hidden = menu.hidden = true; menu.className = 'pmenu'; note.className = 'pmenu note'; createLand(host).append(pad, box, play, hand, menu, note); host.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('.act, .ok, .die, .thing, .re')) touch('tap'); });      // 놀이 버튼·상자·레버·주사위는 저마다 제 소리, 준비는 사용자가 줄 소리
  // 왼쪽 위 이름표 = 멈춤 단추. 떼는 자리도 이름표 위여야 열림(놀이 중에 스치는 것은 빼고)
  let down = null; host.addEventListener('pointerdown', (e) => { down = e.target.closest?.('.who') ? e.pointerId : null; }, true); host.addEventListener('pointerup', (e) => { if (down === e.pointerId && document.elementFromPoint(e.clientX, e.clientY)?.closest('.who')) { touch('tap'); send({ t: 'menu', v: 'open' }); } down = null; }, true);
  menu.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const { v, d } = b.dataset; if (v === 'quit' && !b.classList.contains('red')) { b.classList.add('red'); b.textContent = '정말 그만하기'; return; } send({ t: 'menu', v, d: +d || 0 }); });
  /** 멈춤 화면. m = null 이면 닫음 */
  function pauseView(m) {
    const was = menu.hidden || !menu.querySelector('.vols'); menu.hidden = !m; if (!m) return;
    if (m.wait) { menu.innerHTML = `<h2>${mix(waitFor(m.wait.who))}</h2>${m.wait.ask == null ? '' : m.wait.ask === m.me ? '<p>빼고 하면 돌아올 때까지 컴퓨터가 대신해요</p><div class="bs two"><button class="go" data-v="start">빼고 시작하기</button><button data-v="more">10초 더 기다리기</button></div>' : `<p>${mix(`${m.wait.ask + 1}P가 고르는 중`)}</p>`}`; return; }
    const vol = (k, b) => `<div class="vol"><span>${b}</span><button data-v="${k}" data-d="-1" aria-label="${b} 작게">${icon('minus')}</button><u><i style="width:${m[k] * 10}%"></i></u><button data-v="${k}" data-d="1" aria-label="${b} 크게">${icon('plus')}</button></div>`;
    if (!was) { for (const k of ['music', 'sfx']) menu.querySelector(`[data-v=${k}]`).parentNode.querySelector('i').style.width = `${m[k] * 10}%`; return; }
    menu.innerHTML = `<h2>${m.by == null ? '잠깐 멈춤' : `${mix(`${m.by + 1}P`)}가 잠깐 멈췄어요`}</h2><div class="vols">${vol('music', '음악')}${vol('sfx', '효과음')}</div><div class="bs"><button class="go" data-v="close">이어하기</button>${m.skip ? '<button data-v="skip">다른 게임 고르기</button>' : ''}<button data-v="quit">처음 화면으로</button></div>`;
  }
  /** TV 가운데에 설명이 떠 있는 동안 1P 의 화면을 덮는 단추. 밑의 화면은 그대로 둠. v.guide = 0 이면 닫음 */
  function guide(v) {
    note.hidden = !v.guide; if (!v.guide) return; note.innerHTML = `<h2>${mix(v.head)}</h2><p>TV에서 설명을 보고 눌러요</p><button class="go" disabled>알겠어요</button>`;
    const b = note.querySelector('button'); setTimeout(() => { b.disabled = false; }, 600); b.onclick = () => { note.hidden = true; send({ t: 'act', id: v.guide, v: 'ok' }); };      // 하던 것을 누르다 바로 넘기지 않게 잠깐 뒤에 눌림
  }
  let mini = null, things = null, s = null, cur = 0, open = false, crowns = 0, latest = null, queue = Promise.resolve();
  const msg = (t) => (v, path) => send({ t, id: cur, v, path }), num = (c) => parseInt(c, 10) || 0;
  function text(v) { open = false; box.hidden = play.hidden = true; mini?.sleep(); s?.sleep(true); pad.hidden = false; drawPad(pad, v, send); }
  return {
    menu: pauseView,
    show(v) {
      if (v.guide != null) { guide(v); return; } note.hidden = true; latest = v;
      if (v.mini) { open = false; if (!hand.hidden) { hand.hidden = true; things.sleep(); } s?.sleep(true); box.hidden = true; pad.hidden = true; play.hidden = false; (mini ??= createMini(play, send)).show(v); return; }
      if (!play.hidden) { play.hidden = true; mini.sleep(); }
      if (v.lever || v.box) { open = false; s?.sleep(true); pad.hidden = box.hidden = true; hand.hidden = false; (things ??= createThings(hand, send)).show(v); return; }
      if (!hand.hidden) { if (v.got && things.take(v)) return; hand.hidden = true; things.sleep(); }
      if (v.step) {
        if (open && cur === v.step.id && !['go', 'run'].includes(s.state.mode)) { s.again(); return; }   // 다시 이어졌을 때 같은 질문이면 그대로 두고 고른 칸만 TV 에 다시 알림(끊긴 사이 고른 것이 사라지지 않게). 출발을 눌렀는데 TV 가 못 받았으면 다시 고름
        cur = v.step.id; open = true; crowns = num(v.crowns); queue = Promise.resolve(); pad.hidden = true; box.hidden = false;
        s ??= createStep(box, { onSel: msg('sel'), onGo: msg('act') }); s.turn({ slot: v.slot, name: v.name, color: v.color, stam: v.stam, crowns, ...v.step }); return;
      }
      if (open && v.jump && v.jump.s === cur) { queue = queue.then(() => s.jump(v.jump.e, v.jump.cost)); return; }
      if (!open || v.opts || v.shake) { text(v); return; }
      const c = num(v.crowns), done = async () => { if (latest !== v) return; if (c !== crowns) { crowns = c; s.crown(c); await wait(1.1); } else await wait(0.4); if (latest === v) text(v); }; queue = queue.then(done);   // 뛰던 것을 다 보여 준 뒤에 바꿈
    },
    /** 휴대폰에 그리는 게임 장면의 상태(안개 미로) */
    sync(d) { mini?.sync(d); },
    get thing() { return things?.kind ? things : null; },
    get step() { return open ? s : null; },
  };
}
