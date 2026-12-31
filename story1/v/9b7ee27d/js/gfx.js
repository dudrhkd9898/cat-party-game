// 그래픽 고르기(아주 높음·높음·중간·낮음). TV와 패드를 따로 고르고, 고르면 모든 기기에 바로 전해짐
import { add, setting } from './vault.js';
export const GFX = ['낮음', '중간', '높음', '아주 높음'], KEY = { tv: 'gfxtv', pad: 'gfxpad' };
export const gfxOf = (role) => { const v = setting(KEY[role] || KEY.pad, 1); return GFX[v] ? v : 1; };
/** 줄 둘(TV, 패드)과 단추 셋씩. after = 고른 뒤 할 일 */
export function gfxRows(after) {
  const box = document.createElement('div'); box.className = 'gfx'; const draw = () => { box.replaceChildren(...[['tv', 'TV'], ['pad', '패드']].map(([r, t]) => { const d = document.createElement('div'), b = document.createElement('b'), now = gfxOf(r); d.setAttribute('role', 'group'); d.setAttribute('aria-label', `${t} 그래픽`); b.textContent = t; d.append(b, ...[3, 2, 1, 0].map((i) => { const k = document.createElement('button'); k.textContent = GFX[i]; k.className = i === now ? 'on' : ''; k.setAttribute('aria-pressed', i === now); k.onclick = () => { if (i !== gfxOf(r)) add('set', { s: KEY[r], v: i }); draw(); after?.(); }; return k; })); return d; })); }; draw(); box.draw = draw; return box;
}
