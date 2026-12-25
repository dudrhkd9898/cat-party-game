// 미니게임 시연을 장면별로(2026-12-24 사용자: 중요장면을 끊어서 설명): 장면마다 상황을 차려 놓고 컴퓨터 고양이가 움직이다가, 그 일이 일어난 순간 멈추고 동그라미로 짚으며 한 줄로 알려 줌.
// list = [{s 한 줄, set() 차리기, now(지난 초) 매 순간(자리를 주면 그때 멈춤), see(사건) 자리를 주면 멈춤, input(고양이, 컴퓨터가 한 조작) 조작 바꾸기, max 이만큼 기다려도 안 일어나면 그냥 멈춤}]
// 자리 = 화면 비율 [가로 0~1, 세로 0~1]을 돌려주는 함수(멈춘 동안에도 카메라를 따라감) 또는 true(짚을 곳 없음)
const HOLD = 2.8, AFTER = 0.9;
/** team.scenes 가 꺼져 있으면(이 판에서 이미 본 게임) null: 예전처럼 네 줄과 짧은 시연 */
export function createScenes(team, list) {
  if (!team?.demo || !team.scenes) return null;
  let i = -1, st = 'after', t = 0, ring = null, cut = false; const D = {
    done: false, get hold() { return st === 'hold'; }, get i() { return i; }, n: list.length,
    /** TV 카드에 보여 줄 것. 다 끝나면 null(네 줄로 돌아감) */
    get view() { return i < 0 || D.done ? null : { i, n: list.length, s: list[i].s, at: st === 'hold' && typeof ring === 'function' ? ring() : null }; },
    /** 흐른 시간을 받아 규칙에 줄 시간을 돌려줌(멈춘 동안 0) */
    tick(dt) {
      if (D.done) return dt; t += dt;
      if (st === 'hold') { if (t < HOLD) return 0; st = 'after'; t = 0; return dt; }
      if (st === 'after' && (i < 0 || t >= AFTER)) { if (++i >= list.length) { D.done = team.seen = true; return dt; } st = 'run'; t = 0; ring = null; cut = true; list[i].set?.(); }
      if (st === 'run') { const r = list[i].now?.(t); if (r) stop(r); else if (t > (list[i].max || 6)) stop(true); }
      return st === 'hold' ? 0 : dt;
    },
    on(e) { if (st === 'run' && !D.done) { const r = list[i].see?.(e); if (r) stop(r); } },
    input: (k, q) => (D.done || st === 'hold' ? q : list[i]?.input?.(k, q) ?? q),
    /** 장면이 바뀐 직후 한 번 참: 카메라를 바로 옮김 */
    cut() { const c = cut; cut = false; return c; },
  };
  function stop(r) { st = 'hold'; t = 0; ring = r; }
  return D;
}
/** 시연 장면의 조작: 주인공만 f() 대로, 나머지는 rest 대로 가만히 */
export const only = (kind, f = () => ({}), rest = {}) => (k) => (k === kind ? f() : rest);
/** three 의 투영된 자리(-1~1) → 화면 비율. half = 좌우로 나눈 화면이면 0(왼쪽)·1(오른쪽) */
export const frac = (v, half) => { const x = v.x * 0.5 + 0.5; return [half == null ? x : (half + Math.min(0.97, Math.max(0.03, x))) / 2, 0.5 - v.y * 0.5]; };
