// 리액션 얼굴 넷(2026-12-24): 냥 · 하악 · 헉 · 웃음. 휴대폰 단추와 TV 말풍선이 같이 씀. 색 = 그 고양이 색
export const FACES = ['냥', '하악', '헉', '웃음'];
const K = '#3d2520', E = [
  `<g fill="${K}"><ellipse cx="22" cy="33" rx="3.4" ry="4.6"/><ellipse cx="42" cy="33" rx="3.4" ry="4.6"/></g><path d="M25 43c2 9 12 9 14 0Z" fill="#c9484f" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/>`,
  `<path d="m16 28 10 4M48 28l-10 4" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/><g fill="${K}"><circle cx="23" cy="35" r="3"/><circle cx="41" cy="35" r="3"/></g><path d="M20 42h24c0 8-5 12-12 12s-12-4-12-12Z" fill="#c9484f" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/><path d="m24 42 2.500 5 2.500-5ZM35 42l2.500 5 2.500-5Z" fill="#fff"/>`,
  `<g fill="#fff" stroke="${K}" stroke-width="2.400"><circle cx="22" cy="32" r="6.500"/><circle cx="42" cy="32" r="6.500"/></g><g fill="${K}"><circle cx="22" cy="32" r="2.200"/><circle cx="42" cy="32" r="2.200"/></g><ellipse cx="32" cy="48" rx="4.500" ry="6" fill="#c9484f" stroke="${K}" stroke-width="2.400"/>`,
  `<path d="M16 34c2-6 9-6 11 0M37 34c2-6 9-6 11 0" fill="none" stroke="${K}" stroke-width="3.400" stroke-linecap="round"/><path d="M20 41h24c0 9-5 13-12 13s-12-4-12-13Z" fill="#c9484f" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><path d="M26 51c3-3 9-3 12 0-3 4-9 4-12 0Z" fill="#ff9aa5"/>`,
];
export const face = (i, color) => `<svg class="mug" viewBox="0 0 64 64" role="img" aria-label="${FACES[i]}"><path d="M9 7c1-3 4-3 6-1l9 8c5-1.500 11-1.500 16 0l9-8c2-2 5-2 6 1l3 20c3 14-5 32-26 32S3 41 6 27Z" fill="${color}" stroke="${K}" stroke-width="2.800" stroke-linejoin="round"/><path d="M13 13v8l7-4ZM51 13v8l-7-4Z" fill="#ffb3b8"/>${E[i]}</svg>`;
