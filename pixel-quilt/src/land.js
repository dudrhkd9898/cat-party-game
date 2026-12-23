// 휴대폰 가로 화면 틀(2026-12-23): 게임을 하는 동안의 화면은 모두 이 안에 그린다. 세로로 놓이면 90도 돌려 그려서, 옆으로 눕혀 쥐면 그대로 가로가 됨(방향 고정이 안 되는 아이폰에서도)
export const LAND_CSS = `
.lands { position: fixed; inset: 0; overflow: hidden; container-type: size; }
.land { position: absolute; left: 0; top: 0; width: 100cqw; height: 100cqh; }
@container (orientation: portrait) { .land { left: 100cqw; width: 100cqh; height: 100cqw; transform-origin: 0 0; transform: rotate(90deg); } }`;
export function createLand(host) { const o = document.createElement('div'), l = document.createElement('div'); o.className = 'lands'; l.className = 'land'; o.append(l); host.append(o); return l; }
/** 손가락 자리(화면) → 그 요소 안의 자리. 돌려 그렸을 때도 맞음. [x, y, 요소 폭, 요소 높이] */
export function inside(el, x, y) { const r = el.getBoundingClientRect(), l = el.closest('.lands'), turned = l && l.clientWidth < l.clientHeight; return turned ? [y - r.top, r.right - x, r.height, r.width] : [x - r.left, y - r.top, r.width, r.height]; }
