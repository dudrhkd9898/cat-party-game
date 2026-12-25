enum { FUR, NOSE, LASH, COLLAR, TAG, PAD, NPART };
static F torso(P p) { F b = ell(p, 0, -1.5f, 3.0f, 4.4f, 3.5f, 3.3f); b = smin(b, ell(p, 0, -.7f, 5.0f, 3.1f, 2.6f, 2.62f), 1.4f); b = smin(b, ell(p, 0, 2.2f, 3.3f, 4.25f, 4.2f, 3.5f), 1.6f); b = smin(b, ell(p, 0, 5.2f, 3.2f, 4.2f, 2.85f, 3.3f), 1.6f); return smin(b, ell(p, 3.15f, -1.55f, 2.25f, 1.9f, 2.0f, 2.1f), 1.2f); }
static F skull(P p) { F h = ell(p, 0, -4.1f, 6.95f, 4.0f, 3.4f, 3.62f); h = smin(h, ell(p, 0, -5.3f, 7.5f, 2.3f, 2.65f, 2.75f), 1.2f); h = smin(h, ell(p, 1.55f, -4.0f, 5.6f, 2.95f, 3.3f, 2.7f), 1.2f); h = smin(h, ell(p, 1.45f, -3.9f, 7.35f, 2.75f, 2.95f, 2.7f), 1.2f); return smin(h, ell(p, 0, -4.8f, 4.75f, 3.3f, 3.2f, 2.25f), 1.2f); }
// 양 끝 굵기가 다른 토막(정확한 거리)
static F cone(P p, const F *a, const F *b) { F ba[3] = {b[0] - a[0], b[1] - a[1], b[2] - a[2]}, l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = a[3] - b[3], a2 = l2 - rr * rr, il2 = 1 / l2, pa[3] = {p.x - a[0], p.y - a[1], p.z - a[2]}; F y = pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2], z = y - l2, v[3] = {pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y}, x2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], y2 = y * y * l2, z2 = z * z * l2, k = (rr > 0 ? 1 : rr < 0 ? -1 : 0) * rr * rr * x2; if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - b[3]; if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - a[3]; return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - a[3]; }
static F chain(P p, const F (*c)[4], int n) { F m = 9, o[4]; for (int i = 0; i < n - 1; i++) for (int k = 0; k <= 5; k++) { F t = k / 5.f; int a = i ? i - 1 : 0, d = i + 2 < n ? i + 2 : n - 1; F q[4]; for (int j = 0; j < 4; j++) { F A = c[a][j], B = c[i][j], C = c[i + 1][j], D = c[d][j]; q[j] = .5f * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); } if (k) m = m > 8 ? cone(p, o, q) : smin(m, cone(p, o, q), .12f); memcpy(o, q, 16); } return m; }
static F eyeb(P p) { F h = skull(p); return smin(h, ell(p, 2.30f, -6.30f, 7.8f, .86f, .86f, .82f), .22f); }
static F TILT = 1; void tilt(F t) { TILT = t; } static int EARON = 1; void earon(int e) { EARON = e; }
static F furf(P p) {
  F X = p.x; p.x = sqrtf(p.x * p.x + .02f);
  F b = torso(p);
  // 앞다리
  F a = cap(p, 4.15f, -1.9f, 1.15f, 3.95f, -5.6f, .95f, 1.18f, 1.02f); b = smin(b, a, 1.15f);
  F w = 1e9; for (int i = 0; i < 4; i++) { static const F tx[4] = {2.95f, 3.55f, 4.25f, 4.85f}, ty[4] = {-6.45f, -6.72f, -6.72f, -6.42f}, tr[4] = {.50f, .56f, .56f, .50f}; w = smin(w, cap(p, tx[i] * .5f + 1.95f, ty[i] + 1.0f, .85f, tx[i], ty[i], tr[i], .7f, tr[i]), .09f); } b = smin(b, w, .45f);
  // 허벅지와 뒷발(발가락 셋, 발바닥은 뒤를 봄)
  b = smin(b, ell(p, 3.55f, 5.8f, 2.15f, 1.98f, 2.25f, 2.15f), .7f);
  F f = cap(p, 3.7f, 7.6f, 2.05f, 4.35f, 9.05f, 1.25f, 1.02f, 1.03f);
  { static const F t[3][4] = {{3.86f, 9.72f, .62f, .58f}, {4.60f, 9.92f, .64f, .62f}, {5.16f, 9.52f, 1.0f, .56f}}; F q = 1e9; for (int i = 0; i < 3; i++) q = smin(q, cap(p, t[i][0] * .5f + 2.25f, t[i][1] - .95f, t[i][2] * .6f + .75f, t[i][0], t[i][1], t[i][2], .78f, t[i][3]), .10f); f = smin(f, q, .6f); }
  b = smin(b, f, .55f);
  b = smax(b, -p.z, .5f);
  // 꼬리
  { const F t[4][4] = {{0, 6.8f, 4.78f, .86f}, {0, 7.9f, 4.88f, .80f}, {-.14f * TILT, 8.52f, 5.42f, .66f}, {-.26f * TILT, 8.62f, 6.15f, .43f}}; P q = p; q.x = X; b = smin(b, chain(q, t, 4), .35f); }
  // 머리
  F h = eyeb(p);
  // 코 위로 넘어가는 주름 → 볼주머니 → 주둥이
  static const F fo[5][4] = {{-.4f, -7.9f, 7.72f, .46f}, {.4f, -7.9f, 7.72f, .46f}, {1.2f, -7.72f, 7.30f, .45f}, {1.95f, -7.32f, 6.35f, .60f}, {2.55f, -6.85f, 5.6f, .95f}};
  F j = chain(p, fo, 5); j = smin(j, ell(p, 2.45f, -6.65f, 4.6f, 1.6f, 1.65f, 1.45f), .7f);
  F m = ell(p, .84f, -8.08f, 6.05f, 1.05f, 1.0f, 1.0f); m = smin(m, ell(p, 1.42f, -7.86f, 5.3f, .9f, .88f, .98f), .8f); m = smin(m, ell(p, 0, -8.0f, 6.15f, 1.0f, .98f, .72f), .25f); j = smin(j, m, .5f);
  h = smin(h, j, .3f);
  h = smin(h, ell(p, 0, -7.25f, 4.45f, 1.95f, 1.55f, 1.06f), .13f);
  h = smin(h, ell(p, 0, -8.02f, 5.28f, 1.2f, .84f, .42f), .08f);
  h = smax(h, -cap(p, 0, -9.12f, 6.7f, 0, -9.02f, 5.5f, .07f, .10f), .22f);
  // 눈썹
  F r = smin(h, b, .9f);
  return EARON ? smin(r, ear(p), .22f) : r; }
static inline F e2(F x, F z, F cx, F cz, F rx, F rz, F a) { x -= cx; z -= cz; F c = cosf(a), s = sinf(a), u = (x * c + z * s) / rx, v = (-x * s + z * c) / rz; F k0 = sqrtf(u * u + v * v), k1 = sqrtf(u * u / rx / rx + v * v / rz / rz); return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -mn(rx, rz); }
static void parts(P p, F *D) {
  F X = p.x; F fur = furf(p); P q = p; q.x = sqrtf(q.x * q.x + .02f);
  F n = ell(q, 0, -8.42f, 7.12f, .86f, .62f, .60f); n = smin(n, ell(q, .52f, -8.58f, 6.98f, .48f, .5f, .45f), .3f); n = smax(n, -ell(q, .48f, -9.08f, 6.88f, .23f, .34f, .17f), .12f); n = smax(n, -ell(q, 0, -9.12f, 6.6f, .05f, .22f, .42f), .1f); D[NOSE] = n;
  // 감은 눈: 눈두덩 겉면을 따라가는 가는 선(가운데가 굵음)
  { static F c[15][4]; static int ok = 0; if (!ok) { for (int i = 0; i < 15; i++) { F x = (i - 7) / 7.f, u = 2.30f + .68f * x, z = 7.30f + .20f * x * x, a = -4, b = -9; for (int k = 0; k < 24; k++) { F m = (a + b) / 2; if (eyeb((P){u, m, z}) < 0) a = m; else b = m; } c[i][0] = u; c[i][1] = a; c[i][2] = z; c[i][3] = .085f - .05f * x * x; } ok = 1; } F l = 9; if (fabsf(q.x - 2.30f) < 3.4f && fabsf(p.z - 7.4f) < 2.6f && p.y < -4) for (int i = 0; i < 14; i++) l = mn(l, cone(q, c[i], c[i + 1])); else { F x = mx(fabsf(q.x - 2.30f) - .9f, 0), z = mx(fabsf(p.z - 7.4f) - .35f, 0), y = mx(p.y + 6, 0); l = mx(sqrtf(x * x + y * y + z * z) - .2f, .5f); } D[LASH] = l; }
  // 목줄
  { F ny = -.74f, nz = .673f, c = ny * -2.86f + nz * 5.05f - .05f, s = ny * p.y + nz * p.z - c + .32f * powf(X / 4.4f, 2); F core = smin(skull(q), torso(q), .9f); D[COLLAR] = smax(core - .17f, fabsf(s) - .42f, .12f); }
  { F dx = p.x, dy = p.y + 5.6f, dz = p.z - 1.0f; F rr = sqrtf(dx * dx + dz * dz) - .8f; F t = smax(rr, fabsf(dy) - .09f, .08f); F ry = sqrtf(dy * dy + (p.z - 1.98f) * (p.z - 1.98f)) - .3f; t = mn(t, sqrtf(ry * ry + dx * dx) - .09f); D[TAG] = t; }
  // 발바닥 젤리
  { F g = 9; if (p.y > 7) { g = e2(q.x, p.z, 4.22f, 1.44f, .58f, .36f, -.35f); g = mn(g, e2(q.x, p.z, 3.88f, .62f, .27f, .29f, 0)); g = mn(g, e2(q.x, p.z, 4.64f, .66f, .30f, .32f, 0)); g = mn(g, e2(q.x, p.z, 5.16f, 1.16f, .27f, .27f, 0)); g = mx(g, (p.z < 1.05f && q.x < 5.0f ? 9.6f : 9.0f) - p.y); }
    else if (p.z < .45f && p.y < -4.5f) { g = e2(q.x, p.y, 3.92f, -5.55f, .62f, .48f, 0); static const F t[4][2] = {{3.02f, -6.32f}, {3.60f, -6.68f}, {4.24f, -6.68f}, {4.80f, -6.30f}}; for (int i = 0; i < 4; i++) g = mn(g, e2(q.x, p.y, t[i][0], t[i][1], .25f, .31f, 0)); }
    D[PAD] = smax(fur - .06f, g, .08f); }
  D[FUR] = fur; }
static F shape(P p, int *id) { F D[NPART]; parts(p, D); F m = 1e9; for (int i = 0; i < NPART; i++) if (D[i] < m) { m = D[i]; *id = i; } return m; }
