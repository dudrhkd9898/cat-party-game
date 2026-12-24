// 역할 고르기 화면(2026-12-24 사용자): TV 가운데에 1P~4P 가 서고, 위쪽 절반 = 1팀, 아래쪽 절반 = 2팀, 팀마다 왼쪽과 오른쪽에 역할이 하나씩.
// 휴대폰에서 왼쪽이나 오른쪽을 고르면 얼굴이 그쪽으로 미끄러져 가고, 버튼을 누르면 준비. 정하는 일은 board-mini.js, 휴대폰 화면은 pad-mini.js(s: 'pick'), 색과 모양은 ui-look.js ROLE_SKIN
import { icon } from './mini-icons.js';
import { mix } from './pad-view.js';
import { face } from './faces.js';
import { sfx } from './sfx.js';
import { addCss, ROLE_SKIN } from './ui-look.js';
/** sides = [{name 팀 이름, color, roles: [왼쪽, 오른쪽] {v, b, s, i}, list: [{k, who, color, mug}]}] */
export function createRolePick(host, sides) {
  addCss('rolecss', ROLE_SKIN); const el = document.createElement('div'), was = {}; el.className = 'rp';
  el.innerHTML = sides.map((t) => `<div class="half" style="--c:${t.color}"><span class="nm">${t.name}</span>${t.roles.map((r, i) => `<div class="rc ${i ? 'r' : 'l'}" data-v="${r.v}"><u>${icon(r.i)}</u><b>${r.b}</b><span>${mix(r.s)}</span></div>`).join('')}${t.list.map((q, i) => `<div class="lane" style="--n:${i}"><div class="tk" data-k="${q.k}" style="--c:${q.color}"><i class="ar">${icon('left')}</i><i class="ar">${icon('right')}</i><span class="ph">${q.mug ? `<img alt="" src="${q.mug}">` : face(0, q.color)}</span><b>${mix(q.who)}</b><em>${icon('check')}</em></div></div>`).join('')}</div>`).join('');
  host.append(el); const T = Object.fromEntries([...el.querySelectorAll('.tk')].map((e) => [e.dataset.k, e])), H = [...el.children];
  return {
    /** at(고양이) = {pick 고른 역할, ready, bump 짝에게 밀려남} */
    draw(at) {
      sides.forEach((t, j) => {
        for (const { k } of t.list) { const a = at(k), e = T[k], x = t.roles.findIndex((r) => r.v === a.pick), w = was[k] || {}; e.className = `tk ${x < 0 ? 'mid' : x ? 'r' : 'l'}${a.ready ? ' ok' : ''}`; if (w.x !== undefined && w.x !== x) sfx('swish', { v: 0.5 }); if (a.ready && !w.ready) sfx('land'); was[k] = { x, ready: a.ready }; }
        H[j].querySelectorAll('.rc').forEach((e) => { const L = t.list.map((q) => at(q.k)).filter((a) => a.pick === e.dataset.v); e.classList.toggle('on', !!L.length); e.classList.toggle('ok', L.some((a) => a.ready)); });
      });
    },
    close() { el.classList.add('out'); setTimeout(() => el.remove(), 420); },
  };
}
