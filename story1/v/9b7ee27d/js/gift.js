// 도감 선물: 한 갈래(물고기·꽃·보물·별자리)를 절반 모으면 코인 10개, 다 모으면 상점에서 살 수 없는 선물. 모양은 fine_gift(tools/fine/gear32.py)
import { V, add } from './vault.js';
import { X } from './net.js';
import { each, fact, put, my } from './co.js';
import { G } from './stage.js';
import { FISH, FLOWER, TREASURE, STARS } from './goods.js';
import { sfx } from './sound.js';
import { el, talkState } from './talk.js';
import { news, pic, shout } from './news.js';
import { kid } from './who.js';
import { stars } from './mill.js';
import { jo } from './ko.js';
/** id 선물, of 도감의 쪽, L 모을 것, book 도감 이름, n 선물 이름, t 한마디 */
export const GIFTS = [
  { id: 'whale', of: 'fish', L: FISH, book: '물고기 도감', n: '꼬마 고래 배낭', t: '옷장에서 등에 멜 수 있어요.' },
  { id: 'brolly', of: 'flower', L: FLOWER, book: '꽃 도감', n: '꽃비 우산', t: '옷장에서 손에 들 수 있어요. 걸으면 꽃잎이 날려요.' },
  { id: 'xd18', of: 'gem', L: TREASURE, book: '보물 도감', n: '황금 고양이 동상', t: '텐트에 놓을 수 있어요. 반짝반짝 빛나요.' },
  { id: 'xl13', of: 'sky', L: STARS, book: '별자리 도감', n: '별밤 램프', t: '텐트에 놓고 켜면 방이 밤하늘로 바뀌어요.' },
];
export const count = (g, k = kid()) => { const own = V.own[k] || {}; return g.L.filter((q) => own[q.id]).length; };
/** 지금 줄 것: {g, full}. 없으면 null */
export const nextGift = (k = kid()) => { if (!k) return null; for (const g of GIFTS) { const n = count(g, k); if (n >= g.L.length && !V.own[k]?.[g.id]) return { g, full: true }; if (n * 2 >= g.L.length && !V.coins[k]?.['half.' + g.of]) return { g, full: false }; } return null; };
export async function giveGift({ g, full }) {
  const k = kid(), m = G.me; if (!full) { add('coin', { k, u: 'half.' + g.of, v: 10 }); sfx('win', { v: .7 }); m?.feel('joy', 3, true); await shout(`${g.book} 절반!`, `코인 10개를 받았어요. 다 모으면 선물이 있어요!`, 3, 'gold'); return; }
  add('own', { k, w: g.id }); put('gft', { n: Math.floor(Math.random() * 1e9), s: my(), id: g.id }); sfx('crown'); sfx('fanfare', { v: .9 }); m?.feel('wow', 4, true); if (m) for (let i = 0; i < 4; i++) setTimeout(() => stars(m.x, m.y, .5 + i * .12, 18, ['#ffd65a', '#ff9fc0', '#9fd8f4', '#b7a5f5'][i]), i * 260);
  await new Promise((ok) => { const P = document.getElementById('prize'), c = el('div', 'card r3'), i = new Image(), b = el('button', 'go', '고마워요!'); i.src = `img/g-${g.id}.webp`; i.alt = ''; c.append(el('p', 'new', `${jo(g.book, '을', '를')} 모두 채웠어요!`), i, el('h2', '', g.n), el('p', '', g.t), b); P.replaceChildren(c); P.hidden = false; const end = () => { P.hidden = true; ok(); }; b.onclick = end; if (talkState.quick) setTimeout(end, 300); });
}
export function giftNews() { let old = fact('gft')?.n; each(() => { const v = fact('gft'); if (!v || v.n === old) return; old = v.n; if (G.rush || v.s === my()) return; const g = GIFTS.find((q) => q.id === v.id), nick = V.kids[X.get('slot' + v.s)?.kid]?.nick; if (g && nick) news([`${nick}, ${jo(g.book, '을', '를')} 모두 채웠어요!`, pic(g.id), g.n], 6); }); }
/** 도감 쪽 위의 띠: 몇 개 모았는지와 선물 */
export function strip(tab) { const g = GIFTS.find((q) => q.of === tab); if (!g) return null; const n = count(g), got = !!V.own[kid()]?.[g.id], d = el('div', 'gift' + (got ? ' got' : '')), i = new Image(), t = el('div'), b = el('div', 'bar'), f = el('i'); i.src = `img/g-${g.id}.webp`; i.alt = ''; f.style.width = Math.round(100 * n / g.L.length) + '%'; b.append(f, el('span', '', `${n}/${g.L.length}`)); t.append(el('b', '', got ? `${jo(g.n, '을', '를')} 받았어요!` : '모두 모으면 선물이 있어요'), b); d.append(i, t); return d; }
