# 셰이딩 방식 시안 2단계: capture.py 가 찍은 재료로 방식마다 다시 칠함(실제 게임 셰이더가 아니라 느낌 비교용 시안)
# 결과: OUT 폴더의 p_<방식>.png(자른 그림), p_air_split.png. 묶기는 tools/island/sheet.py
import json, os
import numpy as np, cv2
from PIL import Image

D = os.environ.get('OUT', '/tmp/shading_mock/')
info2 = json.load(open(D + 'info.json'))
info = info2['near']


def load(n):
    return np.asarray(Image.open(D + n + '.png').convert('RGB')).astype(np.float32) / 255.0


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def lum(c):
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


def norm(c):                              # 가장 밝은 면이 하얗게 날아가지 않게(게임과 같은 방식)
    m = np.maximum(1.0, c.max(-1, keepdims=True))
    return c / m


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


base = load('n_base'); A = lin(load('n_alb'))
Ssun = lin(load('n_sun')); Samb = lin(load('n_amb'))
N = lin(load('n_nrm')) * 2 - 1
N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-4)
dep = lin(load('n_dep'))[..., 0] * info2['near']['depthRange'][1] + info2['near']['depthRange'][0]
H, W = A.shape[:2]

sunC = np.array(info['smSun'], np.float32); sky = np.array(info['smSky'], np.float32); gnd = np.array(info['smGnd'], np.float32)
wrap = info['smP'][0]
cam = np.array(info['cam'], np.float32).reshape(4, 4).T          # three.js 열 우선 → 보통 행렬
R, Up, Back = cam[:3, 0], cam[:3, 1], cam[:3, 2]
L = np.array(info['sunPos'], np.float32) - np.array(info['sunTgt'], np.float32); L /= np.linalg.norm(L)

eps = 1e-3
Ls = Ssun / np.maximum(A, eps)                                    # = 해 색 × (면 방향 × 그림자 × 구석)
s = np.clip(lum(Ls) / lum(sunC[None, None, :]), 0, 1.2)
La = Samb / np.maximum(A, eps)                                    # = 하늘·땅 빛 × 구석 그늘
NdL = (N * L).sum(-1)
smD = np.clip(NdL * (1 - wrap) + wrap, 0, 1)
upv = 0.5 + 0.5 * N[..., 1]
hemi = gnd[None, None, :] * (1 - upv[..., None]) + sky[None, None, :] * upv[..., None]
ao = np.clip(lum(La) / np.maximum(lum(hemi), eps), 0, 1)
aoMix = 1 - 0.6 * (1 - ao)
shadow = np.clip(s / np.maximum(smD * aoMix, 0.02), 0, 1)
shadow = np.where(smD < 0.03, 1.0, shadow)
lit = smD * shadow                                                # 햇빛이 닿는 정도(구석 그늘 빼고)
litB = cv2.GaussianBlur(lit.astype(np.float32), (0, 0), 3.5)       # 단계로 끊을 때 쓰는 값(알갱이 결 때문에 경계가 자글자글해지지 않게)
V = Back                                                          # 화면 쪽 방향
NdV = np.abs((N * V).sum(-1))
Nv = np.stack([(N * R).sum(-1), (N * Up).sum(-1), (N * Back).sum(-1)], -1)


def out(c_lin):
    return srgb(norm(c_lin))


P = {}
# 1. 부드러운 빛(지금)
P['now'] = base
# 2. 단계(툰): 햇빛 세 단계, 둘레 빛은 한 색, 구석 그늘도 두 단계
q = np.where(litB > 0.62, 1.0, np.where(litB > 0.2, 0.5, 0.0))
ambF = lum(hemi).mean() * np.ones_like(hemi) * (sky + gnd)[None, None, :] / lum((sky + gnd)[None, None, :])
aoQ = np.where(ao > 0.72, 1.0, 0.78)
P['toon'] = out(A * (ambF * aoQ[..., None] + sunC * q[..., None]))
# 3. 부드러운 단계: 두 단계인데 경계만 살짝 번지게, 둘레 빛은 그대로
q = 0.55 * ss(0.12, 0.24, litB) + 0.45 * ss(0.52, 0.64, litB)
P['softtoon'] = out(A * (La + sunC * (q * aoMix)[..., None]))
# 4. 색조 바꾸기 그늘: 그늘은 라일락·청록 쪽, 밝은 곳은 노랗게
t = np.clip(lit * aoMix, 0, 1)[..., None]
shade = np.array([0.38, 0.36, 0.72], np.float32); light = np.array([1.26, 1.08, 0.78], np.float32)
hu = A * (shade * (1 - t) + light * t) * (0.82 + 0.18 * ao)[..., None]
hu *= lum(lin(base)).mean() / lum(norm(hu)).mean()
P['hue'] = out(hu)
# 5. 빛마다 따로: 해는 두 단계로 뚝, 하늘빛은 부드럽게
P['perlight'] = out(A * (La + sunC * (np.where(litB > 0.55, 1.0, 0.0) * aoMix)[..., None]))
# 6. 테두리 빛: 가장자리(면이 화면과 거의 나란한 곳)에 밝은 띠
rim = ss(0.45, 0.85, 1 - NdV) * (0.35 + 0.65 * ss(0.0, 0.3, NdL))
P['rim'] = out(A * (La + sunC * (lit * aoMix)[..., None]) + A * np.array([1.0, 0.95, 0.85], np.float32) * (2.2 * rim)[..., None])
# 7. 외곽선: 거리가 크게 바뀌는 곳(물체 둘레) + 면 방향이 크게 꺾이는 곳
gx = cv2.Sobel(dep, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(dep, cv2.CV_32F, 0, 1, ksize=3)
eD = ss(0.9, 1.8, np.sqrt(gx * gx + gy * gy))
nn = np.zeros(dep.shape, np.float32)
for dy, dx in [(0, 1), (1, 0), (1, 1), (1, -1)]:
    sh = np.roll(np.roll(N, dy, 0), dx, 1)
    nn = np.maximum(nn, 1 - (N * sh).sum(-1))
eN = ss(0.30, 0.55, nn)
e = cv2.dilate(np.maximum(eD, eN), np.ones((2, 2), np.uint8))
e = cv2.GaussianBlur(e, (3, 3), 0.6)
c = lin(base)
P['outline'] = srgb(c * (1 - e[..., None]) + (c * 0.22) * e[..., None])
# 8. 매트캡: 빛 계산 대신 미리 그린 공 그림 한 장(왼쪽 위에서 빛, 그림자 없음)
Lm = np.array([-0.45, 0.65, 0.62], np.float32); Lm /= np.linalg.norm(Lm)
d = (Nv * Lm).sum(-1)
m = 0.38 + 0.80 * ss(-0.5, 1.0, d)
hv = Lm + np.array([0, 0, 1], np.float32); hv /= np.linalg.norm(hv)
spec = 0.16 * np.clip((Nv * hv).sum(-1), 0, 1) ** 14
mc = m[..., None] * np.array([1.0, 0.97, 0.94], np.float32) + (1 - m[..., None]) * np.array([0.10, 0.08, 0.16], np.float32) * 0.6
P['matcap'] = out(A * mc + spec[..., None])
# 9. 찰흙·인형: 빛이 감싸듯 스며들고(넓게 감쌈) 경계에 따뜻한 기운, 뭉툭한 하이라이트
sh_soft = cv2.GaussianBlur(shadow.astype(np.float32), (0, 0), 2.2)
dw = np.clip((NdL + 0.55) / 1.55, 0, 1) * sh_soft
sss = (dw * (1 - dw) * 4)[..., None] * np.array([0.30, 0.09, 0.03], np.float32) * sh_soft[..., None]
hv = L + V; hv /= np.linalg.norm(hv)
spec = 0.10 * np.clip((N * hv).sum(-1), 0, 1) ** 6 * sh_soft
P['clay'] = out(A * (La * 1.05 + sunC * (dw * aoMix)[..., None] + sss) + spec[..., None])
# 10. 하프톤: 그늘을 점으로(어두울수록 점이 커져 서로 붙음)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
cell = 8.0
u = (xx + yy) / np.sqrt(2) / cell; v = (xx - yy) / np.sqrt(2) / cell
du = (u - np.round(u)); dv = (v - np.round(v))
dist = np.sqrt(du * du + dv * dv)                                 # 칸 가운데까지(칸 크기 1 기준)
t2 = ss(0.08, 0.62, litB)
r = 0.72 * (1 - t2) ** 0.65
dark = ss(r + 0.06, r - 0.06, dist) * (r > 0.01)
litF = 1 - dark
P['halftone'] = out(A * (La * 0.9 + sunC * (np.maximum(litF, ss(0.6, 0.75, litB)) * aoMix)[..., None]))
# 11. 물감·종이: 붓 자국처럼 면을 뭉개고, 종이 결 + 색 가장자리가 살짝 진하게
img8 = (base * 255).astype(np.uint8)
st = cv2.edgePreservingFilter(img8, flags=cv2.RECURS_FILTER, sigma_s=10, sigma_r=0.07).astype(np.float32) / 255
st = 0.85 * st + 0.15 * cv2.GaussianBlur(st, (0, 0), 1.6)                # 색이 살짝 번짐
rng = np.random.default_rng(7)
paper = np.zeros((H, W), np.float32)
for sc, a in [(2, 0.5), (6, 0.3), (24, 0.2)]:
    n = rng.random((H // sc + 2, W // sc + 2)).astype(np.float32)
    paper += a * cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)[:H, :W]
paper = (paper - paper.mean()) / paper.std()
g = cv2.cvtColor((st * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
edge = np.abs(cv2.Laplacian(cv2.GaussianBlur(g, (0, 0), 1.6), cv2.CV_32F, ksize=3))
edge = ss(0.006, 0.04, edge)
wc = st * (1 - 0.12 * edge[..., None])
wc = 1 - (1 - wc) * 0.92                                           # 물감은 조금 옅게
wc = wc * (1 + 0.045 * paper[..., None])
P['paint'] = np.clip(wc, 0, 1)

# 12. 공기감: 넓은 화면에서 멀수록 옅은 하늘색으로
fb = load('f_base'); fd = lin(load('f_dep'))[..., 0] * info2['far']['depthRange'][1] + info2['far']['depthRange'][0]
fv = fd[fd < info2['far']['depthRange'][0] + info2['far']['depthRange'][1] - 0.01]
d0, d1 = np.percentile(fv, 8), np.percentile(fv, 99)
fog = (ss(d0, d1, fd) ** 1.1 * 0.62)[..., None]
haze = lin(np.array([0.78, 0.86, 0.95], np.float32))
P['air'] = srgb(lin(fb) * (1 - fog) + haze * fog)
P['air_before'] = fb

# 자르기: 고양이·풀밭·앞 벽(지층 줄)·아래 땅이 보이게
x0, y0, cw, ch = 250, 118, 1040, 585
for k, v in P.items():
    im = (np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8)
    if not k.startswith('air'):
        im = im[y0:y0 + ch, x0:x0 + cw]
    Image.fromarray(im).save(D + 'p_' + k + '.png')
print('ok', {k: v.shape for k, v in P.items()})
print('그림자 추정: 해가 닿는 곳', float((shadow > 0.5).mean()), '· 평균 구석 그늘', float(ao.mean()))

# 공기감은 왼쪽 = 지금 · 오른쪽 = 공기감으로 반씩
from PIL import ImageDraw
a = Image.open(D + 'p_air_before.png'); b = Image.open(D + 'p_air.png'); w, h = a.size
im = a.copy(); im.paste(b.crop((w // 2, 0, w, h)), (w // 2, 0)); ImageDraw.Draw(im).line([(w // 2, 0), (w // 2, h)], fill=(255, 255, 255), width=4); im.save(D + 'p_air_split.png')
