// TV 왼쪽 아래의 작은 지도(2026-12-23 사용자: 말판 화면을 확대하고, 한쪽에 간단한 지도와 위치): 섬을 앞에서 본 모양 + 길 + 쉼터 + 왕좌 + 남은 왕관 + 고양이 자리.
// createMap(상자, X, route, data 의 links·nodes, cats) → draw(차례인 고양이 번호 | -1) 를 그릴 때마다. 구름에 가린 칸은 지도에도 안 나옴.
import { MAP_SKIN } from './ui-look.js';
import { en } from './en-glyph.js';
const NS = 'http://www.w3.org/2000/svg', X0 = -12.5, X1 = 11, Y1 = 30.5, UP = 0.22;      // UP: 뒤에 있는 땅(z 가 작을수록 뒤)을 조금 위로 올려 그림
export const MAP_CSS = `
#bmap { position: absolute; left: 2cqw; bottom: 3.4cqh; width: 13.4cqw; padding: .5cqw; box-sizing: border-box; border-radius: 1.6cqw; background: #fff4dae8; }
#bmap svg { display: block; width: 100%; height: auto; } #bmap div { position: absolute; inset: .5cqw; }
#bmap i { position: absolute; display: grid; place-items: center; width: 1.7cqw; height: 1.7cqw; margin: -.85cqw; border: .2cqw solid #fff; border-radius: 50%; background: var(--c); color: #fff; font: .95cqw/1 'Kedu', sans-serif; }
#bmap i.on { width: 2.5cqw; height: 2.5cqw; margin: -1.25cqw; font-size: 1.4cqw; z-index: 1; }`;
export function createMap(box, X, route, cats) {
  if (!document.getElementById('mapcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'mapcss', textContent: MAP_CSS + MAP_SKIN }));
  const W = X1 - X0, H = Y1 + 0.5, at = (p) => [p.x - X0, Y1 - (p.y - p.z * UP)], N = route.nodes, P = N.map((n) => at(X.stand(n.id))), n2 = (v) => v.toFixed(2);
  // 섬의 윤곽: x 마다 앞에서 본 가장 높은 곳
  const top = []; for (let x = X0; x <= X1 + 0.01; x += 0.5) { let m = -9; for (let z = -20; z < 6; z += 0.5) { const h = X.high(x, z); if (h > 0) m = Math.max(m, h - z * UP); } top.push([x - X0, Y1 - Math.max(0, m)]); }
  const el = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; }, svg = el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  svg.append(el('path', { d: `M0 ${H}${top.map(([x, y]) => `L${n2(x)} ${n2(y)}`).join('')}L${W} ${H}Z`, fill: '#c3aee0', stroke: '#c3aee0', 'stroke-width': 0.6, 'stroke-linejoin': 'round', opacity: 0.72 }));
  const links = X.links.map(([a, b]) => { const e = el('path', { d: `M${P[a].map(n2)}L${P[b].map(n2)}`, stroke: '#fff', 'stroke-width': 0.42, 'stroke-linecap': 'round' }); svg.append(e); return [a, b, e]; });
  const shelf = N.filter((n) => n.kind === 'shelf').map((n) => { const e = el('rect', { x: n2(P[n.id][0] - 0.5), y: n2(P[n.id][1] - 0.32), width: 1, height: 0.64, rx: 0.3, fill: '#8a5a3c' }); svg.append(e); return [n.id, e]; });
  const crowns = N.filter((n) => n.kind === 'step').map((n) => { const e = el('circle', { cx: n2(P[n.id][0]), cy: n2(P[n.id][1]), r: 0.5, fill: '#f5b72e', stroke: '#fff', 'stroke-width': 0.16 }); svg.append(e); return [n.id, e]; });
  { const [x, y] = P[route.top]; svg.append(el('path', { transform: `translate(${n2(x)} ${n2(y - 0.5)}) scale(.034)`, d: 'M-40 6 L-47 -40 L-22 -21 L0 -53 L22 -21 L47 -40 L40 6 Q0 16 -40 6 Z', fill: '#ffcf33', stroke: '#5a3427', 'stroke-width': 9, 'stroke-linejoin': 'round' })); }
  const over = document.createElement('div'), pins = cats.map((c) => { const e = document.createElement('i'); e.style.setProperty('--c', c.color); e.innerHTML = en(String(c.slot + 1)); over.append(e); return e; }); box.replaceChildren(svg, over);
  const off = (e, v) => { const d = v ? '' : 'none'; if (e.style.display !== d) e.style.display = d; };
  return {
    /** 지금 상태: hidden = 구름에 가린 칸, left = 왕관이 남은 칸 */
    set(hidden, left) { const h = (id) => hidden.has(id); links.forEach(([a, b, e]) => off(e, !h(a) && !h(b))); shelf.forEach(([id, e]) => off(e, !h(id))); crowns.forEach(([id, e]) => off(e, left.has(id) && !h(id))); },
    draw(turn) { X.C.forEach((c, i) => { const same = X.C.filter((o) => o.node === c.node), k = same.indexOf(c) - (same.length - 1) / 2, [x, y] = at(c.pos), e = pins[i]; e.style.left = `${(((x + k * 1.9) / W) * 100).toFixed(1)}%`; e.style.top = `${((y / H) * 100).toFixed(1)}%`; e.classList.toggle('on', i === turn); }); },
  };
}
