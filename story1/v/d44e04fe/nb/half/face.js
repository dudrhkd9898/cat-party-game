// 캐릭터 채팅의 "냥봉섬 고양이 표정" 페이지 face.js 와 같은 파일(2026-12-24). 여기만 고치지 말 것: 모델(public/figure/cats/*.glb)과 짝이고, 블렌더 파일의 표정도 이것으로 새긴 것
// 냥봉섬 고양이 얼굴: 표정 값 → 얼굴 뼈. 다른 라이브러리 없이 셈만 함(웹 페이지·게임·블렌더에 새길 때 모두 이 파일 하나)
//  ① 표정표와 거쳐 가는 자세  ② 뼈 셈  ③ 연기(자세를 지나가는 순서, 깜빡임, 시선, 잔움직임)
// 축: x = 고양이 왼쪽(화면 오른쪽), -y = 앞, z = 위. 길이는 cm(K 를 곱해 모델 단위), 각은 도. 좌우 값은 [왼, 오른] = [화면 오른쪽, 화면 왼쪽]

// ───────── ① 표정표 ─────────
// 눈: up·dn 윗·아랫 눈꺼풀이 덮은 정도(0 활짝, 1 끝까지), cl = 그 고양이의 기본에서 더 감은 정도, wide:1 = 그 고양이가 가장 크게 뜬 만큼, upt·dnt 눈꺼풀 기울임(+ 바깥이 아래로)
//     brow·browt 눈 위 살, cheek 광대, look 시선, cross 가운데로 모음, lz 눈마다 위아래, pupil 동공 크기, gk 큰 반짝임 크기, g2 작은 반짝임, lt 감을 때 눈 선이 굵어지는 정도
// 눈썹 bw = [가운데 자리(+ 바깥), 반 길이, 높이, 기울기(+ 안쪽이 위), 휨(- 위로 볼록), 안쪽 끝 말림, 굵기]. 받은 그림에서 잰 값 그대로(단위: 두 눈 사이가 105). 좌우가 다르면 [왼, 오른]
// 입: op 벌림, cw 폭, gw 크게 벌린 폭(0~1), cz 입꼬리 높이, um·lm 윗·아랫 입술 배, uf·lf 입술 가운데 뾰족함 펴기, uc·lc 입술 가운데 높이, ru·rl 네모난 정도, o 동그란 입, os·oh 그 크기·세로, grit 악문 이, fang·fd 송곳니 크기·내밀기, tong 혀 크기, tl 혀 윗면이 벌린 입의 어디쯤인지
// ear·eart 귀 앞뒤·옆, head 고개 [숙임, 돌림, 갸웃], ht 고개 옮김, hs 머리 늘임. 몸: arm 팔 내림, armf 앞으로, elb 팔꿈치, lean 숙임, side 기울임, twist 비틀기, bob 뜀
const BW = {
  base:[1.2,27,50.4,4.1,-7.9,.6,6.3], worry:[-1.9,30.4,35.5,-.3,-1.4,8,6.2], frown:[-4.1,31.5,26.1,-9.7,-2.5,9.9,6.6],
  wow4:[.5,25,61,7.2,-10.4,.7,6.1], wow5:[.2,24.7,73.5,8.4,-12.5,.6,6.8], wow6:[.5,25.7,62.3,7.3,-11,.9,6.4],
  joy3:[-5,31,30.9,-14.3,-5.8,10,7.1], joy4:[.5,25,53.5,7,-10.3,.5,6.1], joy5:[.4,24.5,58.8,8.5,-12.4,.3,6.6], joy6:[.4,25.4,55,7.7,-11.4,.6,6.4],
  hurt2:[-1.9,30.2,30.7,-.4,-1.2,8,6.3], hurt3:[-5.2,31,24.3,-14.4,-5.6,10.1,6.7], hurt4:[-7,32.2,18.4,-19.3,-4.2,12.5,7.6], hurt5:[-8.4,32.1,27,-28.2,-5.9,17.2,9.3], hurt6:[-5.6,31,20.5,-13,-5,9,6.6],
  flu2:[[-2.2,28.2,45.6,2.8,-1.7,7.2,6],[-3,29,43,1,-1.9,8.1,6.2]], flu3:[-5,31,24.5,-14.3,-6.1,10,6.7], flu4:[[-2.8,27.2,48.2,.9,-3,8.7,6],[-2,27.8,44.9,.3,-3,9.9,6]], flu5:[[-6.5,27.8,40.7,0,-.4,9.6,7.5],[-5.5,28,41.4,-.6,-.9,9.8,7]], flu6:[[-3,27.6,46,1.6,-2.4,8.6,6.3],[-2.6,28,42,.8,-2.4,8.8,6.3]],
  sad2:[-1.2,27.3,40,4,-1.5,7.1,6.1], sad3:[-1.7,28.2,26,1.9,-1.6,6.9,6], sad4:[-1.1,27.8,34.1,4.5,-1.5,7.6,6.7], sad5:[-3,27.9,33.9,6.2,.3,7.9,7.8], sad6:[-2.2,27.8,36.5,6,-.6,7.5,6.8],
  smug:[[.4,25.8,60,6,-10,1,6.4],[-2.5,29,38,-6,-4.5,4,6.4]], glare:[-4.6,30.6,31,-14.5,-4,8,7.4],
};
// 마지막에 머무는 표정
export const FACE = {
  base:    { ko:'기본', when:'평소', bw:BW.base },
  joy:     { ko:'기쁨', when:'이겼을 때', wide:1, dn:.36, cheek:9, brow:3, pupil:1.12, gk:1.18, g2:1, look:[0,3], bw:BW.joy6, gw:.74, op:1.02, cz:.38, rl:.28, ear:5, head:[-4,0,5], arm:16, armf:14, elb:12, lean:-2 },
  wow:     { ko:'놀람', when:'떨어질 때, 깜짝 놀랄 때', wide:1, brow:4, cheek:-2, pupil:.68, bw:BW.wow6, o:1, oh:1.05, fang:0, ear:10, head:[-2,0,0], ht:[0,0,.25], hs:1.03, arm:36, armf:-2, elb:4, lean:-5 },
  sad:     { ko:'시무룩', when:'졌을 때, 탈락했을 때', cl:.20, upt:15, dn:.05, brow:1, browt:15, look:[0,-6], pupil:1.10, gk:1.15, g2:1, bw:BW.sad6, ear:-16, eart:14, head:[8,0,-3], op:.08, cz:-.24, um:.14, lm:.14, cw:-.16, uf:.85, lf:.85, arm:65, armf:14, elb:12, lean:5 },
  fluster: { ko:'당황', when:'맞고 휘청일 때, 발판이 흔들릴 때', wide:1, dn:[.20,.14], dnt:[6,-4], brow:[5,3], pupil:[.56,.46], cross:11, lz:[1,-5], bw:BW.flu6, op:.075, cz:-.15, um:.16, lm:.16, cw:-.12, ear:[-4,-10], head:[2,4,3], arm:[50,44], armf:[22,30], elb:[24,30], twist:4 },
  smug:    { ko:'능청', when:'이기고 있을 때, 도발할 때', up:.36, upt:[-3,3], dn:.30, brow:[6,0], look:[15,1], cheek:4, bw:BW.smug, cz:[.34,.04], cw:[.16,-.06], um:[-.02,0], lm:[-.05,0], fd:[1,0], head:[-3,-8,-7], ear:[2,-6], arm:[58,52], armf:[6,16], elb:[8,20], side:-3 },
  glare:   { ko:'노려봄', when:'때리기 전, 겨룰 때', up:.36, upt:-9, dn:.16, brow:-5, browt:-9, pupil:.78, look:[0,2], bw:BW.glare, op:.06, cz:-.12, um:.08, lm:.08, uf:.5, lf:.5, cw:-.12, ear:-14, eart:8, head:[9,0,0], arm:47, armf:14, elb:8, lean:6 },
  hurt:    { ko:'아픔', when:'세게 맞았을 때', up:.43, upt:-14, dn:.21, dnt:-11, brow:-5, cheek:5, pupil:.92, bw:BW.hurt6, op:.075, cz:-.18, um:.10, lm:.10, cw:-.05, uf:.4, lf:.4, ear:-16, eart:10, head:[7,-4,7], ht:[0,0,-.2], arm:40, armf:38, elb:34, lean:5, side:3 },
};
// 그림 여섯 장(평소 → 움찔 → 질끈 → 확 → 가장 크게 → 안착)을 옮긴 자세. [지나가는 때(24장 기준), 자세, 머무는 장 수]. 마지막은 FACE 의 자세로 [때]
export const PACE = 1.12;      // 거쳐 가는 빠르기(크면 천천히)
const SQZ = { up:.52, dn:.50, upt:-15, dnt:-15, brow:-3, cheek:6 };      // 질끈: 위아래 눈꺼풀이 가운데의 비스듬한 선에서 만남
const FRN = { op:.075, cw:-.22, cz:-.26, um:.12, lm:.12, uf:.7, lf:.7 }, TEETH = { grit:1, fang:0, tong:0, ru:.58, rl:.70, uf:1, lf:1 };
export const SEQ = {
  wow: { keys:[[2.4,{ cl:.44, upt:-8, dn:.06, brow:-2, bw:BW.worry, ...FRN, cw:-.34, head:[4,0,0], hs:.985, ear:-4 }], [4.3,{ ...SQZ, bw:BW.frown, ...FRN, cw:.02, head:[8,0,0], ht:[0,0,-.15], hs:.945, ear:-10 }, .5], [6.0,{ wide:1, brow:2, pupil:.70, bw:BW.wow4, o:1, os:1.1, oh:.95, fang:0, head:[-4,0,0], hs:1.03, ear:8 }], [7.5,{ wide:1, brow:8, cheek:-5, pupil:.44, bw:BW.wow5, o:1, os:1.35, oh:1.5, fang:0, head:[-7,0,0], ht:[0,0,.45], hs:1.075, ear:15 }, 1.8]], end:14 },
  joy: { keys:[[2.5,{ cl:.46, upt:-8, dn:.10, bw:BW.worry, op:.05, cw:.22, cz:.14, head:[4,0,0], hs:.985, ear:-3 }], [4.5,{ ...SQZ, cheek:10, bw:BW.joy3, gw:.50, op:.075, cz:.34, um:-.04, lm:-.04, head:[8,0,0], hs:.95, ear:-6 }, .6], [6.4,{ wide:1, dn:.34, cheek:9, brow:2, pupil:1.02, bw:BW.joy4, gw:.55, op:.75, cz:.32, rl:.25, head:[-3,0,2], hs:1.03, ear:6 }], [8.2,{ wide:1, dn:.36, cheek:10, brow:6, pupil:1.18, gk:1.3, g2:1, look:[0,3], bw:BW.joy5, gw:1, op:1.32, cz:.46, rl:.3, head:[-8,0,4], ht:[0,0,.3], hs:1.06, ear:12 }, 2.2]], end:16 },
  hurt: { keys:[[2.0,{ cl:.32, upt:2, dn:.14, bw:BW.hurt2, op:.075, cw:-.08, cz:-.20, um:.06, lm:.06, uf:.4, lf:.4, head:[5,0,2], hs:.98, ear:-8 }], [3.8,{ ...SQZ, bw:BW.hurt3, op:.075, cw:.06, cz:-.16, um:.12, lm:.12, head:[10,-2,4], ht:[0,0,-.2], hs:.945, ear:-14 }], [5.4,{ ...SQZ, brow:-6, cheek:10, bw:BW.hurt4, ...TEETH, gw:.86, op:.55, cz:-.10, um:.34, lm:-.02, uc:-.12, lc:.03, head:[9,-4,6], hs:.96, ear:-16, eart:8 }], [7.2,{ ...SQZ, brow:-7, cheek:14, bw:BW.hurt5, ...TEETH, gw:1.04, op:.92, cz:-.14, um:.36, lm:.0, uc:-.24, lc:.05, head:[4,-6,10], ht:[0,0,.1], hs:1.02, ear:-20, eart:14 }, 11]], end:26 },
  fluster: { keys:[[2.4,{ cl:.06, brow:1, bw:BW.flu2, pupil:.92, op:.06, cw:[-.02,-.10], cz:[-.20,-.10], um:.08, lm:.08, uf:.6, lf:.6, head:[2,3,0], hs:.99, ear:-4 }], [4.2,{ ...SQZ, bw:BW.flu3, op:.075, cw:.06, cz:-.16, um:.14, lm:.14, head:[7,0,0], hs:.95, ear:-10 }, .4], [6.0,{ wide:1, brow:4, cheek:-3, pupil:[.60,.56], cross:9, bw:BW.flu4, ...TEETH, gw:.72, op:.44, cz:-.26, um:.28, lm:.08, uc:-.04, lc:.06, head:[-3,-2,-2], hs:1.03, ear:[8,-2] }], [7.8,{ up:[.13,0], dn:[.27,.04], dnt:[4,0], brow:[1,7], cheek:[6,-3], pupil:[.54,.36], cross:10, gk:.72, bw:BW.flu5, ...TEETH, gw:1.04, op:.92, cz:-.14, um:.36, lm:.0, uc:-.24, lc:.05, head:[-4,5,5], ht:[0,0,.2], hs:1.045, ear:[10,-14] }, 6]], end:21 },
  sad: { keys:[[4.5,{ cl:.12, upt:6, browt:6, bw:BW.sad2, look:[0,-8], ...FRN, cw:-.28, head:[3,0,0], ear:-6, eart:5 }], [9,{ up:.77, dn:.26, browt:4, bw:BW.sad3, look:[0,-8], ...FRN, cw:-.30, head:[10,0,-1], hs:.965, ear:-14, eart:10 }, 2], [16,{ cl:.52, upt:4, dn:.05, browt:8, bw:BW.sad4, look:[0,-6], pupil:1.05, gk:1.05, g2:.6, ...FRN, cw:-.18, head:[7,0,-2], hs:.985, ear:-14, eart:12 }], [22,{ cl:.24, upt:17, dn:.22, brow:2, browt:19, cheek:4, bw:BW.sad5, look:[0,-3], pupil:1.12, gk:1.2, g2:1, op:.085, cw:.04, cz:-.42, um:.20, lm:.20, uf:1, lf:1, head:[5,0,-4], hs:1.01, ear:-20, eart:17 }, 6]], end:38 },
  smug: { keys:[[2.6,{ cl:.20, upt:[2,-2], dn:.05, look:[-5,0], bw:BW.base, cw:-.08, cz:-.04, head:[2,3,2], hs:.99 }], [5,{ up:.76, dn:.27, bw:[[.4,26,44,1,-7,2,6.3],[-2.5,29,34,-5,-4,4,6.4]], look:[8,0], cz:[.12,0], cw:[.05,-.04], head:[3,-2,-2], hs:.975 }, 1], [9,{ cl:.33, upt:[-6,3], dn:.30, brow:[9,-1], look:[17,2], cheek:5, bw:[[.4,25.5,66,7,-11,1,6.6],[-3,29,36,-8,-4.5,5,6.6]], cz:[.44,.02], cw:[.24,-.08], um:[-.03,0], lm:[-.07,0], fd:[1,0], head:[-5,-10,-9], hs:1.02, ear:[4,-8] }, 2]], end:17 },
  glare: { keys:[[2.6,{ wide:1, brow:3, pupil:.95, bw:[.6,26,55,5,-9,.8,6.3], head:[-3,0,0], hs:1.01, ear:6 }], [5,{ up:.72, dn:.30, upt:-8, dnt:-8, brow:-3, bw:BW.hurt3, cz:-.10, um:.06, lm:.06, uf:.4, lf:.4, cw:-.08, head:[8,0,0], hs:.97, ear:-10 }, 1], [8.6,{ cl:.42, upt:-13, dn:.22, brow:-7, browt:-12, pupil:.70, look:[0,3], bw:BW.hurt4, op:.07, cz:-.17, um:.10, lm:.10, uf:.6, lf:.6, cw:-.10, head:[13,0,0], hs:.985, ear:-19, eart:11 }, 2.4]], end:17 },
  base: { keys:[[3.4,{ up:.80, dn:.23, bw:[.6,27.5,42,1.5,-6,1.8,6.3], head:[2,0,0], hs:.985 }, .6], [6.4,{ up:-.02, brow:2.5, bw:[1.2,26.6,55,4.6,-8.6,.6,6.3], head:[-1.5,0,0], hs:1.012, ear:2 }]], end:11 },
};
// 고양이마다 다른 값. wide = 가장 크게 떴을 때 윗눈꺼풀, kl = 움찔할 때 감는 정도, opk = 입 벌림, fr = 입꼬리 내림(기본 입이 웃는 고양이는 크게), kz = 눈썹을 올리는 높이(귀·두건에 닿는 고양이는 줄임), bl = 찌푸릴 때 눈썹을 띄우는 정도, dl = 올라온 아랫눈꺼풀을 반듯하게 돌리는 정도, gy = 눈을 크게 뜰수록 반짝임을 올리는 각. 나머지는 표정마다 덮어쓰는 값
export const CAT = {
  hood:{ opk:.92, fr:1.7, kz:.35, bl:.020, wow:{ os:.92 } }, fold_cream:{ opk:.88, fr:1.35, kz:.5, dl:30, bl:.026 }, fold_white:{ opk:.78, fr:1.6, kz:.5, dl:30, bl:.030, wow:{ os:.86 } },
  manul:{ wide:.13, kl:.5, gy:17, bl:.030, base:{ bw:[-.6,28.5,37,-1.5,-3.5,.8,7.2] }, sad:{ up:.50, upt:8 }, smug:{ up:.50, dn:.20 }, glare:{ up:.52, upt:-5 }, hurt:{ up:.63, dn:.19 } },
  tux:{ kz:.6 },
  sand:{ kz:.6, base:{ bw:[1.6,25.5,45,3.4,-7.4,.6,5.8] } },
  fold_gray:{ wide:.07, kl:.75, opk:.74, bl:.030, kz:.5, dl:34, base:{ bw:[-.4,28,38,-.5,-4.5,.8,6.8] }, sad:{ up:.34 }, smug:{ up:.44 }, glare:{ up:.42 }, hurt:{ up:.50 } },
};
// 깜빡임 성격: 24장 기준 [감기, 머묾, 뜨기]. 어리고 활기찬 쪽은 짧게, 반쯤 감긴 두 마리는 느릿하게
const LIVELY = [1.4, 1, 2.8], SLEEPY = [2, 3, 4.2];
export const TEMPO = { orange:LIVELY, calico:LIVELY, hood:[1.6,1.2,3], fold_cream:LIVELY, fold_white:[1.6,1.2,3], manul:SLEEPY, fold_gray:SLEEPY, sand:LIVELY, tux:LIVELY };

// ───────── ② 뼈 셈 ─────────
export const K = 1.24/31.18, F24 = 1/24; const D = Math.PI/180, { sin, cos, abs, min, max, sqrt, exp, PI } = Math;
const copy = o => { const r = {}; for (const k in o) r[k] = o[k].slice(); return r; };
const clip = (x,a=0,b=1) => x < a ? a : x > b ? b : x, ease = t => (t = clip(t), t*t*(3-2*t)), two = v => Array.isArray(v) ? v : [v,v];
const mul = (A,B) => { const C = new Array(9); for (let i=0;i<3;i++) for (let j=0;j<3;j++) C[i*3+j] = A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]; return C; };
const app = (A,v) => [A[0]*v[0]+A[1]*v[1]+A[2]*v[2], A[3]*v[0]+A[4]*v[1]+A[5]*v[2], A[6]*v[0]+A[7]*v[1]+A[8]*v[2]], add = (a,b,k=1) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k], dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], tr = A => [A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]], I3 = [1,0,0,0,1,0,0,0,1];
const rx = a => { const c=cos(a*D), s=sin(a*D); return [1,0,0,0,c,-s,0,s,c]; }, ry = a => { const c=cos(a*D), s=sin(a*D); return [c,0,s,0,1,0,-s,0,c]; }, rz = a => { const c=cos(a*D), s=sin(a*D); return [c,-s,0,s,c,0,0,0,1]; };
function rv(a, t) { const n = sqrt(dot(a,a))||1, [x,y,z] = [a[0]/n,a[1]/n,a[2]/n], c = cos(t), s = sin(t), k = 1-c; return [c+x*x*k, x*y*k-z*s, x*z*k+y*s, y*x*k+z*s, c+y*y*k, y*z*k-x*s, z*x*k-y*s, z*y*k+x*s, c+z*z*k]; }
const Z0 = () => ({ up:null, dn:0, upt:0, dnt:0, brow:0, browt:0, cheek:0, look:[0,0], cross:0, lz:0, pupil:1, gk:1, g2:0, lt:1, bw:null, op:0, cw:0, gw:0, cz:0, uf:0, lf:null, um:0, lm:0, ru:0, rl:0, uc:0, lc:0, o:0, os:1, oh:1, grit:0, fang:1, fd:0, tong:1, tl:.42, whisk:0, ear:0, eart:0, head:[0,0,0], ht:[0,0,0], hs:1, arm:57, armf:8, elb:10, lean:0, side:0, twist:0, bob:0, br:0, tail:0, tailp:0 });
const LR = new Set(['up','dn','upt','dnt','brow','browt','cheek','lz','pupil','cw','cz','um','lm','fang','fd','whisk','ear','eart','arm','armf','elb']);
/** 빠진 값을 채우고 모든 값을 배열로. d = 고양이의 얼굴 치수(json) */
export function full(q, d) {
  const o = { ...Z0(), ...q }, c = CAT[d.sk] || {}, f0 = d.l.f0; delete o.ko; delete o.when;
  const open = o.cl != null ? f0+(1-f0)*o.cl*(c.kl ?? 1) : o.wide ? (c.wide ?? 0) : f0; delete o.cl; delete o.wide; o.up = two(o.up).map(x => x ?? open); o.lf ??= min(1, o.op/.35); o.op *= c.opk ?? 1; o.cz = two(o.cz).map(x => x < 0 ? x*(c.fr ?? 1) : x);
  const b = o.bw || c.base?.bw || BW.base; o.bw = Array.isArray(b[0]) ? [...b[0], ...b[1]] : [...b, ...b];
  const r = {}; for (const k in o) r[k] = LR.has(k) ? [...two(o[k])] : Array.isArray(o[k]) ? [...o[k]] : [o[k]]; return r;
}
/** 고양이의 성격: 기본 눈썹이 다른 고양이는 모든 표정의 눈썹도 그만큼 옮김 */
const tune = (id, q) => { const b = CAT[id]?.base?.bw; if (!b) return q; const w = q.bw || BW.base, k = CAT[id].kb ?? .6, f = x => x.map((v,i) => v+(b[i]-BW.base[i])*k); return { ...q, bw: q.bw === BW.base || !q.bw ? b : Array.isArray(w[0]) ? w.map(f) : f(w) }; };
export const face = (id, name, d) => full({ ...tune(id, FACE[name]), ...CAT[id]?.[name] }, d);
/** 거쳐 가는 자세들: [때(장), 자세] */
export function keys(id, name, d) { const s = SEQ[name], o = []; for (const [t,q,stay] of s.keys) { const p = full(tune(id, q), d); o.push([t*PACE,p]); if (stay) o.push([(t+stay)*PACE,p]); } o.push([s.end*PACE, face(id,name,d)]); return o; }

function mouth(m, q, P) {      // 바라는 윗·아랫 입술 곡선 → 그 곡선이 되도록 입술 뼈 여덟 개의 자리(미리 풀어 둔 inv 를 곱함)
  const w = m.w, z0 = m.z[0], zc = m.z.at(-1), zm = min(...m.z), dv = z0-zm, U = .55+.45*w, o = q.o[0], n = m.ce.length, off = [];
  const rise = zc-zm;      // 기본 입이 웃는 모양인 만큼: 입꼬리를 내리는 표정에서는 그만큼 더 내림
  for (let i=0;i<2;i++) {
    const s = i ? -1 : 1, a = w*(1+q.cw[i])*(1-q.gw[0])+(.95+.65*w)*q.gw[0]; let c = [a-w, q.cz[i]*U-rise*clip(-q.cz[i]/.12)], u = [(1/3+2/3*q.ru[0])*a-w/3, q.um[i]*U], l = [(1/3+2/3*q.rl[0])*a-w/3, (q.lm[i]-q.op[0]*4/3)*U];
    if (o) { const r = (.20*U+.32*w)*q.os[0], h = .40*U*q.oh[0]*q.os[0]**.5, T = [[1.22*r-w, z0-1.42*h-zc], [.66*r-w/3, z0+.473*h-zm], [1.30*r-w/3, z0-2.193*h-zm]], mix = (x,y) => [x[0]*(1-o)+y[0]*o, x[1]*(1-o)+y[1]*o]; c = mix(c,T[0]); u = mix(u,T[1]); l = mix(l,T[2]); }
    off.push([c,u,l].map(x => [s*x[0], x[1]]));
  }
  const uf = q.uf[0]*(1-o)+o, lf = q.lf[0]*(1-o)+o, X = [], Y = []; let low = 0, high = 0;
  for (let j=1;j<3;j++) for (let i=0;i<n;i++) { const v = i/(n-1), b = [(1-v)**3, 3*v*(1-v)**2, 3*v*v*(1-v), v**3], p = [off[1][0], off[1][j], off[0][j], off[0][0]]; X.push(b.reduce((t,x,k) => t+x*p[k][0], 0)); const y = b.reduce((t,x,k) => t+x*p[k][1], 0) + (-(j===1?uf:lf)*dv + (j===1?q.uc[0]:q.lc[0])*U)*m.ce[i]; Y.push(y); if (i===(n>>1)) { if (j===1) high = y; else low = y; } }
  const jaw = Math.atan(max(0, .80*(high-low), -low-.40*m.ms)/3.8), J = rx(jaw/D), Jt = tr(J), jh = m.jaw; P.jaw = [J];
  ['lip_up','lip_low','lip_l','lip_r','lip_u_l','lip_u_r','lip_d_l','lip_d_r'].forEach((b,k) => { let x = 0, y = 0; const r = m.inv[k]; for (let i=0;i<r.length;i++) { x += r[i]*X[i]; y += r[i]*Y[i]; }
    const out = k > 1 ? max(0, k%2 ? -x : x)*m.sl*(k < 4 ? 1 : .35) : 0, t = [x*K, out*K, y*K], h = m.low[b]; P[b] = h ? [Jt, add(add(jh, app(Jt, add(add(h,t), jh, -1))), h, -1)] : [null, t]; });      // 턱이 돌아도 아랫입술은 정한 자리에
  const th = m.low.tongue, tz = (z0+low+(high-low)*q.tl[0]-m.tt)*K; P.tongue = [Jt, add(add(jh, app(Jt, add(add(th,[0,0,tz]), jh, -1))), th, -1), max(q.tong[0]*clip((high-low)/.32), .001)]; 
  // 이는 벌어진 틈 한가운데에, 송곳니는 윗입술을 따라
  const at = (j,k) => Y[(j-1)*n+k], gk = Math.round(.22*(n-1)), zr = i => m.rz[i]; P.grit = [null, [0, 0, ((at(1,gk)+at(1,n-1-gk)+at(2,gk)+at(2,n-1-gk))/4+(zr(gk)+zr(n-1-gk))/2-m.gz)*K], max(q.grit[0], .001)];
  [1,-1].forEach((s,i) => { let b = 0, d = 1e9; for (let k=0;k<n;k++) { const e = abs(m.sx[k]+X[k]-s*m.fx); if (e < d) { d = e; b = k; } } const y = zr(b)+Y[b]-m.fz-.16*m.ms*clip((high-low)/.7), f = q.fd[i]; P['fang_'+(i?'r':'l')] = [null, [0, -.24*f*K, (y-(m.ft-.02)*f)*K], max(q.fang[i]*(1-q.grit[0])*max(clip((high-low)/.25), clip(f*2)), .001)]; });
}
/** 눈썹: 바라는 곡선 → 뼈 넷의 돌림·옮김(이마 겉면을 따라감). B = json 의 bw */
function brows(B, q, P, kz, bl) {
  const { H, N, P0, xe, ze, sc, gx, gz, st, nx, g, pinv, rest } = B, ny = g.length/nx, n = P0.length, U = P0.map((_,k) => 2*k/(n-1)-1), W = U.map(u => { const t = (u+1)/2; return [(1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3]; });
  const S = (x,z) => { const a = clip((x-gx)/st, 0, nx-1.001), b = clip((z-gz)/st, 0, ny-1.001), i = Math.floor(a), j = Math.floor(b), p = a-i, r = b-j, G = (u,v) => g[v*nx+u]; return (G(i,j)*(1-p)+G(i+1,j)*p)*(1-r)+(G(i,j+1)*(1-p)+G(i+1,j+1)*p)*r; };
  const slope = (p,u) => Math.atan2(p[3]+2*p[4]*u+3*p[5]*u*u, p[1]);
  for (let i=0;i<2;i++) {
    const p = q.bw.slice(i*7, i*7+7), s = i ? -1 : 1, sd = i ? 'r' : 'l', k = p[6]/rest[6];
    const dp = U.map(u => slope(p,u)-slope(rest,u)), th = pinv.map(r => r.reduce((t,x,m) => t+x*dp[m], 0)), Rm = th.map((a,m) => rv(N[m], -a));
    const E = U.map((u,m) => { const x = xe+sc*(p[0]-u*p[1]), hz = (p[2] > 50 ? 50+(p[2]-50)*kz : p[2])+p[3]*u+p[4]*u*u+p[5]*u**3, z = ze+sc*hz, e = .15, sx = (S(x+e,z)-S(x-e,z))/2/e, sz = (S(x,z+e)-S(x,z-e))/2/e, l = sqrt(sx*sx+1+sz*sz), lift = .043+bl*max(0,-q.brow[i]);
      const Q = [x+sx/l*lift, S(x,z)-lift/l, z+sz/l*lift]; let c = [0,0,0]; for (let b=0;b<4;b++) c = add(c, add(H[b], app(Rm[b], add(P0[m], H[b], -1)), k), W[m][b]); return add(Q, c, -1); });
    for (let b=0;b<4;b++) { const t = [0,1,2].map(a => pinv[b].reduce((v,x,m) => v+x*E[m][a], 0)), R = Rm[b]; P['bw'+(b+1)+'_'+sd] = [s > 0 ? R : [R[0],-R[1],-R[2],-R[3],R[4],R[5],-R[6],R[7],R[8]], [s*t[0]*K, t[1]*K, t[2]*K], k]; }
  }
}
/** 표정 값 → { 뼈: [돌림 3x3 | null, 옮김 | null, 크기 | null] } (기본 자세의 세상 축으로, 뼈 머리를 중심으로) */
export function bones(q, d) {
  const P = {}; mouth(d.mouth, q, P); if (d.bw) brows(d.bw, q, P, CAT[d.sk]?.kz ?? 1, CAT[d.sk]?.bl ?? .014);
  for (let i=0;i<2;i++) {
    const sd = i ? 'r' : 'l', s = i ? -1 : 1, e = d[sd], { ax, fv, up, ia, H } = e, cl = a => rv(ax, e.sg*a), rt = dot(app(rv(fv,.1), ax), up) < 0 ? 1 : -1, f = q.up[i];
    const be = .85*q.brow[i]*D, ch = .85*q.cheek[i]*D, a = f*(H+be)-be-e.f0*H-ch*ease((f-.5)/.44), b = q.dn[i]*(H-ch)+ch, t = rt*(q.upt[i]*(1-ease((f-.58)/.34))+.85*q.browt[i]*(1-clip(f)))*D, u = rt*(q.dnt[i]+(CAT[d.sk]?.dl ?? 0)*q.dn[i]*(1-ease((f+q.dn[i]-.5)/.4)))*D, bt = rt*q.browt[i]*D;
    const A1 = mul(rv(fv,t),cl(a)), A2 = mul(rv(fv,t/2),cl(e.x3 && a < 0 ? a : a/2)), B1 = mul(rv(fv,u),cl(-b)), B2 = mul(rv(fv,u/2),cl(-b/2));
    P['lid_up_'+sd] = [A1]; P['lid_up2_'+sd] = [A2]; const ov = a+b-(1-e.f0)*H, pin = 1-(.012/e.R+1.4*(1-cos(max(a,0)/4)))*clip((ov+.10)/.09), th = 4.2*D*ease((ov/((1-e.f0)*H)+.60)/.52)*q.lt[0]; P['lid_dn_'+sd] = [B1,null,pin]; P['lid_dn2_'+sd] = [B2,null,pin];      // 윗눈꺼풀이 덮으면 아랫눈꺼풀은 그 속으로 조금 들어감(눈 선이 두 줄로 보이지 않게)
   
    P['brow_'+sd] = [mul(rv(fv,bt), cl(-q.brow[i]*D)), fv.map(x => x*.0025*abs(q.brow[i])*K)]; P['cheek_'+sd] = [cl(-q.cheek[i]*D), fv.map(x => x*.0028*abs(q.cheek[i])*K)];
    P['lash_'+sd] = [A1]; P['lash2_'+sd] = [A2]; const T1 = mul(rv(fv,t),cl(a+th)), T2 = mul(rv(fv,t/2),cl((e.x3 && a < 0 ? a : a/2)+th/2)); P['lasht_'+sd] = [T1]; P['lasht2_'+sd] = [T2]; P['line_'+sd] = [B1,null,pin]; P['line2_'+sd] = [B2,null,pin];
    if (e.x3) { const A3 = mul(rv(fv,t/2),cl(max(a,0)/2)), A4 = mul(rv(fv,t),cl(max(a,0))); P['lid_up3_'+sd] = P['lash3_'+sd] = [A3]; P['lid_up4_'+sd] = P['lash4_'+sd] = [A4]; P['lasht3_'+sd] = [mul(rv(fv,t/2),cl(max(a,0)/2+th/2))]; P['lasht4_'+sd] = [mul(rv(fv,t),cl(max(a,0)+th))]; }      // 반쯤 감긴 두 마리: 기본보다 더 뜰 때(a < 0)는 가만히 있는 뼈 → 눈 선이 눈구멍 윗선을 그대로 따라감
    const shut = f+q.dn[i], back = clip((shut-.80)/.2), gz = min(1, 2.6/e.R), lx = (q.look[0]-s*q.cross[0])*gz, lz = (q.look[1]+q.lz[i])*gz, k = q.pupil[i];      // 눈알이 큰 고양이는 같은 시선이라도 덜 돌려야 눈동자가 구석으로 숨지 않음
    P['eye_'+sd] = [mul(rz(lx), rx(-lz)), back ? fv.map(x => -x*.10*back*K) : null];
    const C = e.C, g = e.gl, v = add(g, C, -1), n = sqrt(dot(v,v)), v0 = v.map(x => x/n), cr = cross(v0, ia), an = Math.atan2(sqrt(dot(cr,cr)), dot(v0,ia))*clip(1-k)*1.15; const gy = (CAT[d.sk]?.gy ?? 0)*clip(1-f/(e.f0||1))*(1-clip(1-k)*.8); let G = mul(rz(.4*lx), rx(-.4*lz-gy)); if (an > 1e-6) G = mul(G, rv(cr,an));      // 반짝임은 시선을 조금 따라가고, 동공이 줄면 동공 위로
    const gs = clip((1-shut)/.10, .001, 1); P['glint_'+sd] = [G, add(add(C, app(G,v)), g, -1), max(.001, gs*q.gk[0])]; if (e.gl2) { const v2 = add(e.gl2, C, -1); P['glint2_'+sd] = [G, add(add(C, app(G,v2)), e.gl2, -1), max(.001, gs*q.g2[0])]; } P['pupil_'+sd] = [null, ia.map(x => x*.030*max(0,1-k)*K), k];
    const ek = d.sk.startsWith('fold') ? .45 : 1; P['ear_'+sd] = [mul(rx(-ek*q.ear[i]), ry(s*ek*q.eart[i]))]; if (d.sk === 'hood' || d.sk === 'tux') P['whisk_'+sd] = [ry(-s*q.whisk[i])];
  }
  const [hp,hy,hr] = q.head, hs = q.hs[0], w = 1/sqrt(hs); P.Head = [mul(mul(rz(hy), rx(hp)), ry(hr)), q.ht.map(x => x*K), [w,w,hs]]; return P;
}
/** 몸(보여 주기용. 게임에서는 물리가 몸을 움직이므로 안 씀) */
export function body(q) {
  const P = {}, br = q.br[0], ln = q.lean[0], sd = q.side[0], tw = q.twist[0], ta = q.tail[0], tp = q.tailp[0];
  for (let i=0;i<2;i++) { const s = i ? -1 : 1, n = i ? 'r' : 'l'; P['upperarm_'+n] = [mul(rz(-s*q.armf[i]), ry(s*(q.arm[i]-.8*br)))]; P['lowerarm_'+n] = [rz(-s*q.elb[i])]; }
  P.pelvis = [ry(sd*.25), [0,0,q.bob[0]*K]]; P.spine_01 = P.spine_02 = [mul(mul(rx(ln*.4), ry(sd*.35)), rz(tw*.4))]; P.spine_03 = [mul(mul(rx(ln*.2), rz(tw*.2)), rx(-.5*br)), [0,0,.05*br*K]]; P.neck_01 = [mul(rx(-ln*.45), ry(-sd*.4))];
  [1,1.2,1.3].forEach((f,j) => P['tail_0'+(j+1)] = [mul(rz(f*.5*ta), rx(-f*.5*tp))]); return P;
}

// ───────── ③ 연기 ─────────
// 표정을 바꾸면 SEQ 의 자세들을 끊김 없이 지나감(기울기가 이어지는 곡선). 채널마다 조금씩 늦게: 눈썹·눈 → 광대 → 입 → 고개 → 귀 (24장 기준 장 수)
const LAG = { pupil:.2, gk:.2, g2:.4, cheek:.3, cw:.5, gw:.5, cz:.6, um:.6, lm:.6, uf:.5, lf:.5, uc:.5, lc:.5, ru:.4, rl:.4, op:.8, o:.6, os:.7, oh:.8, tong:.4, fd:1.2, head:.8, ht:.8, hs:.5, ear:1.6, eart:1.8, whisk:1 };
// 몸(팔·허리·꼬리)은 자세를 지나가지 않고 용수철로 따라옴 [w, z, 늦는 장 수]
const G = { lean:[14,.6,3.5], side:[12,.68,4], twist:[12,.68,4], arm:[14,.56,5], armf:[14,.62,5], elb:[12,.52,7], bob:[60,1,5], br:[20,1,4], tail:[10,.58,7], tailp:[10,.5,7] };
// 얼굴 위에 얹는 잔움직임이 따라오는 빠르기 [w, z]
const E1 = { brow:[30,.52], bw:[26,.55], up:[42,.9], pupil:[40,.6], look:[60,1], cross:[60,1], cheek:[30,.62], head:[17,.6], ht:[19,.5], hs:[19,.45], ear:[21,.40], eart:[21,.45] };
export const LOOP = { base:4, joy:2, wow:3, sad:4, fluster:3, smug:3, glare:3, hurt:3 };      // 잔움직임이 되풀이되는 길이(초)
// 되풀이 안의 일: [시각, 'blink', 깊이, 느리기] · [시각, 'look', 옆, 위, 머무는 초, 고개 도] · [시각, 'ear', 0 왼 | 1 오른]
const PLAY = {
  base:[[.62,'blink',1,1],[1.62,'ear',1],[2.50,'look',12,2,.85,4]], joy:[[1.42,'blink',1,.9]], wow:[[1.30,'blink',1,.8],[1.66,'blink',.72,1.25]],
  sad:[[2.55,'blink',1,2.1],[3.20,'look',-9,-3,.6,-5]], fluster:[[1.45,'blink',1,.7],[1.70,'blink',.8,1.1],[2.55,'blink',1,.8]], smug:[[1.70,'blink',1,1.7]],
  glare:[[1.10,'ear',0],[2.35,'look',9,0,.42,3]], hurt:[[1.75,'blink',1,1.6]],
};
const bump = (t,c,w) => exp(-.5*((t-c)/w)**2), win = (f,a,b,r=1.2) => ease((f-a)/r)*(1-ease((f-b)/r));
/** 되풀이되는 잔움직임(숨·흔들림). 모든 주기가 되풀이 길이에 딱 맞음. m = 자세에 다 닿은 만큼(0~1), f = 바뀐 뒤 장 수 */
function sway(n, t, q, m, f) {
  const T = LOOP[n], w = (k,p=0) => m*sin(2*PI*(k*t/T+p)), a = (k,...v) => v.forEach((x,i) => q[k][i] += x), b2 = (k,v) => a(k,v,v), lift = v => { q.bw[2] += v; q.bw[9] += v; };
  if (n === 'base') { a('br',w(2)); a('head',.7*w(2,.1),1.3*w(1,.2),1.1*w(1)); a('arm',1.6*w(2,.05),1.6*w(2,.12)); a('tail',11*w(1,.1)); a('tailp',3*w(2)); b2('cz',.02*w(1,.3)); lift(.8*w(2,.15)); }
  else if (n === 'joy') { const b = m*abs(sin(2*PI*t/T)); a('bob',.75*b); a('head',-1.5*b,0,m*-10*(.5+.5*sin(2*PI*t/T+.35))); a('ht',0,0,.10*b); a('op',.12*w(2,.30)); b2('cheek',1.5*w(2,.2)); lift(2.2*w(2,.1)); b2('arm',-22*b+4); b2('elb',8*w(2,.1)); b2('ear',5*w(2,.42)); a('tail',20*w(2,.1)); a('side',2.5*w(1)); q.hs[0] *= 1+.018*w(2,-.18); }
  else if (n === 'wow') { const p = m*(bump(t,.80,.14)+bump(t,2.45,.16)); b2('pupil',-.05*p); a('head',.4*w(1),0,.4*w(1,.2)); a('br',.6*w(3)); a('oh',.10*w(1,.1)); lift(1.6*w(3,.1)+2*p); a('arm',1.5*w(12),1.5*w(12,.3)); b2('ear',2.5*w(3,.2)); a('tailp',16); a('tail',4*w(2)); }
  else if (n === 'sad') { const s = m*ease((t-1.5)/.8)*(1-ease((t-2.7)/1.0)), r = m*.025*sin(2*PI*8*t/T)*bump(t,3.1,.5); a('br',1.6*s-.4); a('head',-3.2*s,0,0); a('ht',0,0,.14*s); b2('um',.8*r); b2('cz',-r); lift(2*s); a('lean',-1.6*s); b2('arm',-1.5*s); a('tailp',-10); a('tail',5*w(1)); b2('ear',-2*s); }
  else if (n === 'fluster') { a('head',.7*w(6),0,0); a('um',.05*w(9),-.05*w(9)); a('lm',.05*w(9),-.05*w(9)); lift(1.2*w(6,.2)); a('arm',2.5*w(6),2.5*w(6,.5)); a('br',.7*w(3)); a('tail',9*w(3)); }
  else if (n === 'smug') { const g = m*(bump(t,.95,.12)+bump(t,1.32,.12)); a('brow',3.5*g,0); q.bw[2] += 9*g; a('up',-.10*g,0); a('head',1.2*w(2,.1),2.5*w(1),2.2*w(1,.25)); a('cz',.05*w(1,.1),0); a('br',w(1)); a('arm',1.5*w(1),1.5*w(1,.2)); a('side',1.6*w(1,.2)); a('tail',17*w(1,.15)); a('tailp',6*w(2)); }
  else if (n === 'glare') { const g = m*ease((t-.7)/.3)*(1-ease((t-2.2)/.3)); b2('up',.07*g); b2('dn',.05*g); b2('brow',-g); lift(-2*g); a('head',2*g,1.5*w(1),0); a('lean',1.8*g); a('br',w(1)); a('tail',13*Math.sign(w(2))*sqrt(abs(w(2)))); b2('pupil',-.05*g); b2('arm',1.5*g); }
  else if (n === 'hurt') { a('head',1.2*w(2),0,.8*w(1)); lift(1.2*w(2)); a('br',1.4*w(4)); b2('ear',-3*win(f,6,20,2)); a('tail',6*w(4)); a('tailp',8); }
}
/** 부들부들 떨림: 용수철을 거치지 않고 얼굴 맨 위에 바로 얹음. e = 자세가 끝나는 장, f = 바뀐 뒤 장 수 */
function shake(n, t, q, f, e) {
  const s = (hz,p=0) => sin(2*PI*(hz*t+p)), m = ease((f-e+5)/11), lift = v => { q.bw[2] += v; q.bw[9] += v; };
  if (n === 'hurt') { const j = win(f,.24*e,.70*e,2.2); if (!j) return; q.head[1] += 1.5*j*s(11); q.head[2] += .7*j*s(11,.1); q.head[0] += .5*j*s(8.5); q.ht[0] += .055*j*s(11,.05); q.op[0] += .05*j*s(12); q.cheek[0] += 1.6*j*s(11,.2); q.cheek[1] += 1.6*j*s(11,.2); lift(-1.5*j*s(9)); q.arm[0] += 1.6*j*s(11); q.arm[1] -= 1.6*j*s(11); }
  else if (n === 'fluster') { const j = win(f,.32*e,.72*e,2.2), z = j+.42*m; if (!z) return; q.look[0] += 1.15*z*s(8.7); q.look[1] += .5*z*s(6.7,.16); q.pupil[0] += .022*z*s(5.3); q.pupil[1] += .022*z*s(5.3); if (!j) return; q.head[1] += .9*j*s(12); q.ht[0] += .035*j*s(12,.05); q.op[0] += .07*j*s(10); lift(1.1*j*s(9)); }
  else if (n === 'wow') { const z = m*.5+win(f,.45*e,.8*e,2); q.look[0] += .5*z*s(9.3); q.pupil[0] += .012*z*s(8); q.pupil[1] += .012*z*s(8); }
}
/** 감긴 정도: 감을 때 가속(급하게), 뜰 때 감속(부드럽게) + 살짝 더 떴다가 돌아옴. f = [감기, 머묾, 뜨기] 24장 기준 */
export function lidCurve(t, f) { const [a,b,c] = f.map(x => x*F24); if (t < 0) return 0; if (t < a) return (t/a)**1.7; if ((t -= a) < b) return 1; if ((t -= b) < c) { const u = t/c; return (1-u)**2.4 - .05*sin(PI*u)*u; } t -= c; const s = 2.5*F24; return t < s ? -.06*sin(PI*t/s) : 0; }

/** 자세들을 지나가는 곡선: X = 때, Y = 값, v0 = 처음 기울기. 자세 사이에서 넘치지 않음(그림의 '넘침'은 자세로 들어 있음) */
function path(X, Y, v0) {
  const n = X.length, h = [], s = [], m = new Array(n).fill(0); for (let i=0;i<n-1;i++) { h.push(X[i+1]-X[i]); s.push((Y[i+1]-Y[i])/h[i]); }
  for (let i=1;i<n-1;i++) if (s[i-1]*s[i] > 0) { const a = 2*h[i]+h[i-1], b = h[i]+2*h[i-1]; m[i] = (a+b)/(a/s[i-1]+b/s[i]); }
  const lim = abs(s[0])*3+.02, a0 = abs(v0); m[0] = a0 <= lim ? v0 : Math.sign(v0)*(lim+.45*(a0-lim)); return m;
}
function along(X, Y, m, x) { const n = X.length; if (x <= X[0]) return Y[0]; if (x >= X[n-1]) return Y[n-1]; let i = 0; while (x > X[i+1]) i++; const h = X[i+1]-X[i], u = (x-X[i])/h, a = u*u, b = a*u; return (2*b-3*a+1)*Y[i]+(b-2*a+u)*h*m[i]+(3*a-2*b)*Y[i+1]+(b-a)*h*m[i+1]; }

export class Face {
  /** d = 고양이의 얼굴 치수(뼈대 CatRig 에 적힌 face), rnd = 난수(같은 그림을 다시 만들 때 고정), fine = 셈하는 간격 초(게임은 두 배로 성기게) */
  constructor(d, { rnd = Math.random, free = true, fine = .0045 } = {}) {
    Object.assign(this, { d, rnd, free, fine, id:d.sk, name:'base', t:9, now:0, blinks:[], ears:[], gaze:null, aim:null, tempo:TEMPO[d.sk] || LIVELY, next:9.6, done:new Set(), end:0 }); this.goal = face(this.id,'base',d);
    this.cur = copy(this.goal); this.vel = {}; this.ex = {}; this.ev = {}; for (const k in this.cur) { this.vel[k] = this.cur[k].map(() => 0); this.ex[k] = this.cur[k].map(() => 0); this.ev[k] = this.cur[k].map(() => 0); } this.t = 0; this.next = .6; this.from = this.goal; this.X = [0]; this.tr = null;
  }
  /** 표정 바꾸기: 지금 얼굴에서 출발해 SEQ 의 자세들을 지나 그 표정에 머묾 */
  set(name) {
    if (name === this.name) return; const K = keys(this.id, name, this.d); if (this.shown) for (const k in this.cur) if (!G[k]) this.cur[k] = [...this.shown[k]]; const from = copy(this.cur);      // 깜빡이는 도중이어도 보이는 얼굴에서 그대로 이어 감
    this.name = name; this.goal = face(this.id, name, this.d); this.from = from; this.X = [0, ...K.map(k => k[0])]; this.end = this.X.at(-1); this.tr = {};
    for (const k in from) if (!G[k]) this.tr[k] = from[k].map((v,i) => { const Y = [v, ...K.map(p => p[1][k][i])]; return [Y, path(this.X, Y, this.vel[k][i]*F24)]; });
    for (const k in this.ex) if (!G[k]) { this.ex[k].fill(0); this.ev[k].fill(0); }
    this.blinks = []; this.t = 0; this.done.clear(); this.gaze = null; this.next = this.end*F24+.5+this.rnd()*.8;
  }
  blink(wait=0, depth=1, slow=1) { this.blinks.push({ t0:this.now+wait, depth, f:[this.tempo[0]*min(slow,1.6), this.tempo[1]*slow**1.6, this.tempo[2]*slow] }); }
  /** 옆을 봄: 눈동자가 먼저, 1.5장 뒤 깜빡임, 고개는 더 늦게 */
  glance(x, y, hold=.8, head=4, blink=true) { this.gaze = { t0:this.now, x, y, hold, head }; if (blink) this.blink(1.6*F24, 1, 1); }
  /** 볼 곳을 계속 정해 줄 때(각도). null 이면 풀림 */
  watch(x, y) { const a = x == null ? null : [clip(x,-24,24), clip(y,-14,14)]; if (a && this.aim && abs(a[0]-this.aim[0]) > 13 && this.now-(this.lastWatch||-9) > .7) { this.blink(1.5*F24, .9); this.lastWatch = this.now; } this.aim = a; }
  act(e) { if (e[1] === 'blink') this.blink(0, e[2], e[3]); else if (e[1] === 'look') this.glance(e[2], e[3], e[4], e[5]); else if (e[1] === 'ear') this.ears.push([this.now, e[2]]); }
  events() {      // 되풀이 안의 일. 자유롭게 둘 때는 기본 표정에서 때와 종류를 들쭉날쭉하게
    if (this.t < this.end*F24) return;
    if (this.free && this.name === 'base') { if (this.t < this.next || this.aim) { if (this.aim && this.t > this.next) { this.blink(); this.next = this.t+1.6+this.rnd()*2.6; } return; } const r = this.rnd(); if (r < .45) this.blink(); else if (r < .62) { this.blink(0,1,.85); this.blink(.36,.7,1.3); } else if (r < .90) this.glance((this.rnd()<.5?-1:1)*(8+this.rnd()*8), this.rnd()*6-2, .5+this.rnd()*.7, 3+this.rnd()*3); else this.ears.push([this.now, this.rnd()<.5?0:1]); this.next = this.t+.9+this.rnd()*2.4; return; }
    const T = LOOP[this.name], c = Math.floor(this.t/T), u = this.t-c*T; PLAY[this.name].forEach((e,i) => { const key = c+':'+i; if (u >= e[0] && u < e[0]+.3 && !this.done.has(key)) { this.done.add(key); this.act(e); } });
  }
  target() {
    const q = copy(this.goal), n = this.name, f = this.t/F24, m = this.tr ? ease((f-this.end+5)/11) : 1; sway(n, this.t % LOOP[n], q, m, f);
    if (this.gaze) { const g = this.gaze, u = this.now-g.t0; if (u < g.hold) { q.look[0] += g.x; q.look[1] += g.y; } if (u > 2.5*F24 && u < g.hold+3*F24) { q.head[1] += g.head; q.head[2] += g.head*.35; } if (u > g.hold+.3) this.gaze = null; }
    if (this.aim && n === 'base') { q.look = [q.look[0]*.2+this.aim[0], q.look[1]*.4+this.aim[1]]; q.head[1] += this.aim[0]*.45; q.head[0] -= this.aim[1]*.45; q.bw[2] += this.aim[1]*.35; q.bw[9] += this.aim[1]*.35; }
    this.ears = this.ears.filter(([t]) => this.now-t < .4); for (const [t,i] of this.ears) { const u = this.now-t, f = bump(u,.06,.035)-.6*bump(u,.17,.05); q.ear[i] += 13*f; q.eart[i] += 9*f; } return q;
  }
  step(dt) {
    const N = max(1, Math.ceil(dt/this.fine)); for (let i=0;i<N;i++) this.tick(dt/N);
    // 깜빡임은 맨 위에 얹음: 윗눈꺼풀이 주로, 아랫눈꺼풀은 1장 늦게 조금, 눈썹·볼은 또 조금 늦게
    const q = copy(this.cur), cv = lag => { let c = 0; for (const b of this.blinks) { const v = lidCurve(this.now-b.t0-lag, b.f)*b.depth; if (abs(v) > abs(c)) c = v; } return c; }; const c = cv(0), c1 = cv(F24), c2 = cv(1.6*F24);
    this.blinks = this.blinks.filter(b => this.now-b.t0 < 1.2);
    for (let i=0;i<2;i++) { q.up[i] = clip(q.up[i],-.03,1); q.dn[i] = clip(q.dn[i]); q.fang[i] = clip(q.fang[i]); { const dt = clip(q.dn[i],.20,.42), ut = max(1.03-dt,q.up[i]); q.up[i] += (ut-q.up[i])*max(c,-.06); q.dn[i] += (dt-q.dn[i])*max(0,c); } q.cheek[i] += 3*c1; q.brow[i] += c2 < 0 ? -26*c2 : -2.2*c2; q.bw[i*7+2] += c2 < 0 ? -40*c2 : -3.2*c2; }
    shake(this.name, this.now, q, this.t/F24, this.end || 1); q.o[0] = clip(q.o[0]); q.op[0] = max(0,q.op[0]); q.lf[0] = clip(q.lf[0]); q.uf[0] = clip(q.uf[0]); q.g2[0] = clip(q.g2[0]); this.shown = q; return q;
  }
  /** 악문 이는 입이 다문 동안 미리 나오고, 다 다문 뒤에 들어감 */
  teeth(f) { const X = this.X, Y = this.tr.grit[0][0]; let i = 0; while (i < X.length-1 && f > X[i+1]) i++; if (i === X.length-1) return Y[i]; const u = (f-X[i])/(X[i+1]-X[i]); return Y[i] === Y[i+1] ? Y[i] : Y[i+1] > Y[i] ? clip(u/.12) : clip((1-u)/.10); }
  tick(dt) {
    this.now += dt; this.t += dt; this.events(); const goal = this.target(), f = this.t/F24;
    for (const k in goal) {
      const c = this.cur[k], v = this.vel[k];
      if (G[k]) { const [w,z,dl] = G[k], g = f < dl ? this.from[k] : goal[k]; for (let i=0;i<c.length;i++) { v[i] += (w*w*(g[i]-c[i])-2*z*w*v[i])*dt; c[i] += v[i]*dt; } continue; }
      const [w,z] = E1[k] || [30,.8], x = this.ex[k], y = this.ev[k], T = this.tr?.[k], G0 = this.goal[k], fl = f-(LAG[k] || 0);
      for (let i=0;i<c.length;i++) { y[i] += (w*w*(goal[k][i]-G0[i]-x[i])-2*z*w*y[i])*dt; x[i] += y[i]*dt; const b = !T ? G0[i] : k === 'grit' ? this.teeth(f) : along(this.X, T[i][0], T[i][1], fl), n = b+x[i]; v[i] = (n-c[i])/dt; c[i] = n; }
    }
  }
}
