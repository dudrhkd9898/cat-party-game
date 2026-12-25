// 불독 모양(거리 식). 단위: 1 = 그림(4배 확대)의 100점. x = 개의 왼쪽(+), y = 뒤(+), z = 위. 땅 z = 0
#include <math.h>
#include <string.h>
typedef float F; typedef struct { F x, y, z; } P;
static inline F mn(F a, F b) { return a < b ? a : b; } static inline F mx(F a, F b) { return a > b ? a : b; }
static inline F cl(F a, F l, F h) { return mx(l, mn(h, a)); }
static inline F smin(F a, F b, F k) { F h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * h * k / 6.f; }
static inline F smax(F a, F b, F k) { return -smin(-a, -b, k); }
static inline F ell(P p, F cx, F cy, F cz, F rx, F ry, F rz) { F x = p.x - cx, y = p.y - cy, z = p.z - cz; F a = x / rx, b = y / ry, c = z / rz; F k0 = sqrtf(a * a + b * b + c * c); a /= rx; b /= ry; c /= rz; F k1 = sqrtf(a * a + b * b + c * c); return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -mn(rx, mn(ry, rz)); }
// 기울인 타원체: 먼저 y-z 면에서 a(라디안), 그다음 x-z 면에서 b 만큼
static inline F ellr(P p, F cx, F cy, F cz, F rx, F ry, F rz, F a, F b, F c) { F x = p.x - cx, y = p.y - cy, z = p.z - cz, t; F s = sinf(c), k = cosf(c); t = x * k + y * s; y = -x * s + y * k; x = t; s = sinf(b); k = cosf(b); t = x * k + z * s; z = -x * s + z * k; x = t; s = sinf(a); k = cosf(a); t = y * k + z * s; z = -y * s + z * k; y = t; P q = {x, y, z}; return ell(q, 0, 0, 0, rx, ry, rz); }
static inline F cap(P p, F ax, F ay, F az, F bx, F by, F bz, F ra, F rb) { F dx = bx - ax, dy = by - ay, dz = bz - az, x = p.x - ax, y = p.y - ay, z = p.z - az; F t = cl((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); x -= t * dx; y -= t * dy; z -= t * dz; return sqrtf(x * x + y * y + z * z) - (ra + (rb - ra) * t); }
static F *EG; static int EN[3]; static F EO[3], EH; void ears(int a, int b, int c, F ox, F oy, F oz, F h, F *g) { static F G[4000000]; memcpy(G, g, (size_t)a * b * c * 4); EG = G; EN[0] = a; EN[1] = b; EN[2] = c; EO[0] = ox; EO[1] = oy; EO[2] = oz; EH = h; }
static F ear(P p) { F q[3] = {(p.x - EO[0]) / EH, (p.y - EO[1]) / EH, (p.z - EO[2]) / EH}, out = 0; int i[3]; F f[3]; for (int k = 0; k < 3; k++) { F c = cl(q[k], 0, EN[k] - 1.001f); out += (q[k] - c) * (q[k] - c); i[k] = (int)c; f[k] = c - i[k]; }
  F v = 0; for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 2; c++) v += (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]) * EG[((i[0] + a) * EN[1] + i[1] + b) * EN[2] + i[2] + c]; return v + sqrtf(out) * EH; }
#include "shape.h"
void eval(int n, F *q, F *o) {
#pragma omp parallel for schedule(dynamic, 4096)
  for (int i = 0; i < n; i++) { P p = {q[3 * i], q[3 * i + 1], q[3 * i + 2]}; int id; o[i] = shape(p, &id); } }
void evalpart(int n, F *q, F *o, int part) {
#pragma omp parallel for schedule(dynamic, 4096)
  for (int i = 0; i < n; i++) { P p = {q[3 * i], q[3 * i + 1], q[3 * i + 2]}; F D[NPART]; parts(p, D); o[i] = D[part]; } }
// 평행 카메라로 그리기: c = 화면 가운데 점, r·u·d = 오른쪽·위·보는 쪽, s = 점 하나의 크기. out = 밝기, 부위
void render(int w, int h, F *c, F *r, F *u, F *d, F s, F dist, F *out, int *idm) {
  F *d0 = d;
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
    F a = (i + .5f - w * .5f) * s, b = (h * .5f - j - .5f) * s; F dd[3], *d = dd; P o; { F q[3], l = 0; for (int k = 0; k < 3; k++) { q[k] = c[k] + r[k] * a + u[k] * b; dd[k] = q[k] - (c[k] - d0[k] * dist) ; l += dd[k] * dd[k]; } l = sqrtf(l); for (int k = 0; k < 3; k++) dd[k] /= l; o = (P){q[0] - dd[0] * 16, q[1] - dd[1] * 16, q[2] - dd[2] * 16}; } F t = 0; int id = -1, hit = 0; P p;
    for (int k = 0; k < 260 && t < 36; k++) { p = (P){o.x + d[0] * t, o.y + d[1] * t, o.z + d[2] * t}; F e = shape(p, &id); if (e < .004f) { hit = 1; break; } t += e * .8f; }
    if (!hit) { out[j * w + i] = -1; idm[j * w + i] = -1; continue; }
    F e = .035f; int z; P q; F n[3]; q = p; q.x += e; n[0] = shape(q, &z); q.x -= 2 * e; n[0] -= shape(q, &z); q = p; q.y += e; n[1] = shape(q, &z); q.y -= 2 * e; n[1] -= shape(q, &z); q = p; q.z += e; n[2] = shape(q, &z); q.z -= 2 * e; n[2] -= shape(q, &z);
    F l = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) + 1e-9f; for (int k = 0; k < 3; k++) n[k] /= l; F ao = 0, W = 0; static const F T[5] = {.12f, .3f, .6f, 1.1f, 1.8f};
    for (int k = 0; k < 5; k++) { q = (P){p.x + n[0] * T[k], p.y + n[1] * T[k], p.z + n[2] * T[k]}; F g = mn(shape(q, &z), q.z + .02f); ao += cl(g / T[k], 0, 1) / (k + 1.5f); W += 1 / (k + 1.5f); } ao /= W;
    F L[3] = {-r[0] * .45f + u[0] * .75f - d[0] * .5f, -r[1] * .45f + u[1] * .75f - d[1] * .5f, -r[2] * .45f + u[2] * .75f - d[2] * .5f}; F ll = sqrtf(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]), df = mx((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ll, 0), hm = .5f + .5f * n[2];
    out[j * w + i] = cl((.42f * df + .38f * hm + .22f) * (.35f + .65f * ao), 0, 1); idm[j * w + i] = id; } }
void sil(int w, int h, F *c, F *r, F *u, F *d0, F s, F dist, unsigned char *out) {
#pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { F a = (i + .5f - w * .5f) * s, b = (h * .5f - j - .5f) * s, d[3], q[3], l = 0; for (int k = 0; k < 3; k++) { q[k] = c[k] + r[k] * a + u[k] * b; d[k] = q[k] - (c[k] - d0[k] * dist); l += d[k] * d[k]; } l = sqrtf(l); for (int k = 0; k < 3; k++) d[k] /= l; F t = 0; int id, hit = 0; for (int k = 0; k < 90 && t < 36; k++) { P p = {q[0] + d[0] * (t - 16), q[1] + d[1] * (t - 16), q[2] + d[2] * (t - 16)}; F e = shape(p, &id); if (e < .02f) { hit = 1; break; } t += e * .9f; } out[j * w + i] = hit; } }

// 입술 선: 위(주둥이)와 아래(아랫입술·턱)까지의 거리 차
void crease(int n, F *q, F *o) { for (int i = 0; i < n; i++) { P p = {sqrtf(q[3 * i] * q[3 * i] + .02f), q[3 * i + 1], q[3 * i + 2]}; F m = ell(p, .84f, -8.08f, 6.05f, 1.05f, 1.0f, 1.0f); m = smin(m, ell(p, 1.42f, -7.86f, 5.3f, .9f, .88f, .98f), .8f); m = smin(m, ell(p, 0, -8.0f, 6.15f, 1.0f, .98f, .72f), .25f); F c = mn(ell(p, 0, -7.25f, 4.45f, 1.95f, 1.55f, 1.06f), ell(p, 0, -8.02f, 5.28f, 1.2f, .84f, .42f)); o[i] = c - m; } }
void eyes(int n, F *q, F *o) { for (int i = 0; i < n; i++) o[i] = eyeb((P){fabsf(q[3 * i]), q[3 * i + 1], q[3 * i + 2]}); }
void earv(int n, F *q, F *o) { for (int i = 0; i < n; i++) o[i] = ear((P){fabsf(q[3 * i]), q[3 * i + 1], q[3 * i + 2]}); }
