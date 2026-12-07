// 휴대폰 움직임 공용 (2026-12-08): 예전 컨트롤러(js/pad.js)에서 사용자가 "딱 적당"하다고 확인한 방식 그대로
// - 순수 가속도(acceleration)를 안 주는 기기는 중력을 천천히 따라가는 값으로 빼서 구함
// - 점프 = 중력 반대 방향(위)으로 휘두르기: 휴대폰을 세로·가로·눕혀 들어도 됨(기기 y축만 보지 않음)
//   위 가속 9 넘으면 휘두르기 시작, 3 아래로 내려오면 점프, 세기 = (최고값-9)/(30-9), 0.5초에 한 번
export const SWING_START = 9, SWING_END = 3, SWING_MAX = 30;

export function createMotion({ onJump = null } = {}) {
  let gravity = null, swinging = false, peak = 0, lastJump = -1e9;
  /** devicemotion 하나 → { lin: 순수 가속도, up: 위쪽 가속, mag: 흔들기 크기 } (센서 값이 없으면 null) */
  function read(ev) {
    const ag = ev.accelerationIncludingGravity, a = ev.acceleration;
    let lin, g;
    if (ag && ag.x != null && a && a.x != null) {
      lin = { x: a.x, y: a.y, z: a.z };
      g = { x: ag.x - a.x, y: ag.y - a.y, z: ag.z - a.z };
    } else if (ag && ag.x != null) {
      if (!gravity) gravity = { x: ag.x, y: ag.y, z: ag.z };
      const k = 0.92;
      gravity.x = gravity.x * k + ag.x * (1 - k); gravity.y = gravity.y * k + ag.y * (1 - k); gravity.z = gravity.z * k + ag.z * (1 - k);
      g = gravity; lin = { x: ag.x - g.x, y: ag.y - g.y, z: ag.z - g.z };
    } else if (a && a.x != null) {
      lin = { x: a.x, y: a.y, z: a.z }; g = { x: 0, y: 9.8, z: 0 };   // 중력을 모르면 세로로 든 것으로
    } else return null;
    const gm = Math.hypot(g.x, g.y, g.z) || 9.8;
    const up = (lin.x * g.x + lin.y * g.y + lin.z * g.z) / gm;
    const mag = Math.hypot(lin.x, lin.y, lin.z);
    if (onJump) {
      if (up > SWING_START) { swinging = true; peak = Math.max(peak, up); }
      else if (swinging && up < SWING_END) {
        swinging = false;
        const n = performance.now();
        if (n - lastJump > 500) { lastJump = n; onJump(Math.min(1, Math.max(0, (peak - SWING_START) / (SWING_MAX - SWING_START)))); }
        peak = 0;
      }
    }
    return { lin, up, mag };
  }
  return { read };
}
