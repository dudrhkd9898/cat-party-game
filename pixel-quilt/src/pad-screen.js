// 말판을 하는 동안의 휴대폰 화면 하나: 글·단추 화면(pad-view.js)과 주사위 화면(pad-step.js)을 갈아 끼움. join.js 와 title.html?mock=1 이 함께 씀
// view.step = {id, dice, path, rolled} 면 주사위 화면을 열고, view.jump = {s: step.id, e: 길, cost} 면 그 화면에서 한 칸 진행. 나머지는 글·단추 화면. view.lever·view.box 면 레버·상자(pad-things.js). view.mini 면 미니게임 조작 화면(pad-mini.js)
import { touch } from './sfx.js';
import { drawPad, PAD_CSS } from './pad-view.js';
import { createStep, STEP_CSS } from './pad-step.js';
import { createMini, MINI_CSS } from './pad-mini.js';
import { createThings, THING_CSS } from './pad-things.js';
import { wait } from './hp-bar.js';
import { createLand, LAND_CSS } from './land.js';
import { PAD_SKIN, paints } from './ui-look.js';
export function createPadScreen(host, send) {
  paints();
  if (!document.getElementById('padcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'padcss', textContent: LAND_CSS + PAD_CSS + STEP_CSS + MINI_CSS + THING_CSS + PAD_SKIN }));
  const pad = document.createElement('div'), box = document.createElement('div'), play = document.createElement('div'), hand = document.createElement('div'); box.hidden = play.hidden = hand.hidden = true; createLand(host).append(pad, box, play, hand); host.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('.act, .ok, .die, .thing, .re')) touch('tap'); });      // 놀이 버튼·상자·레버·주사위는 저마다 제 소리, 준비는 사용자가 줄 소리
  let mini = null, things = null, s = null, cur = 0, open = false, crowns = 0, latest = null, queue = Promise.resolve();
  const msg = (t) => (v, path) => send({ t, id: cur, v, path }), num = (c) => parseInt(c, 10) || 0;
  function text(v) { open = false; box.hidden = play.hidden = true; mini?.sleep(); s?.sleep(true); pad.hidden = false; drawPad(pad, v, send); }
  return {
    show(v) {
      latest = v;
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
