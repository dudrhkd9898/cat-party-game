# 냥봉섬: 지형에 입힐 텍스처(바위·풀·흙·모래)를 코드로 그린다(2026-12-13 시험: 원래 지형에 텍스처를 입혀 보기).
# 2판 = 고운 알갱이만(아래 2판 설명). 1판(금·층·얼룩을 그린 사실적인 무늬)은 사용자가 '너무 사실적'이라고 해서 버림.
# 진짜 텍스처(CC0 사진 텍스처 등)를 받으면 같은 이름으로 바꿔 넣기만 하면 된다.
#   <이름>_c.jpg = 결(밝기 무늬): 평균 밝기가 128 쯤. 화면이 그 자리의 바탕색에 (그림 / 128) 을 곱해 칠함(색은 지금 팔레트 그대로)
#   <이름>_n.jpg = 울퉁불퉁한 결(노멀 맵, 접선 공간: R = 오른쪽, G = 위쪽)
# 모두 이음매 없이 이어지게(주기적인 잡음: 푸리에 합성) 그린다.
# 실행: python3 make_tex.py  → pixel-quilt/public/island/tex/
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'island', 'tex')
N = 1024


def norm_map(h, strength):
    """높이(0~1 쯤) → 노멀 맵. 이음매 없이(감싸 도는 차분)"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * N * strength / N
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * N * strength / N
    n = np.stack([-gx, gy, np.ones_like(h)], -1)          # 그림 위쪽 = +v (그림의 줄 번호는 아래로 늘어나므로 gy 부호를 뒤집음)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).round().astype(np.uint8)


def save(name, col, h, strength):
    """col = 밝기 무늬(평균 1 쯤, 채널마다 조금씩 달라도 됨) · h = 높이"""
    os.makedirs(OUT, exist_ok=True)
    c = np.clip(col * 128, 0, 255).round().astype(np.uint8)
    Image.fromarray(c, 'RGB').save(os.path.join(OUT, name + '_c.jpg'), quality=90)      # JPG: 8장 11MB → 3MB 쯤(휴대폰에서 받는 양)
    Image.fromarray(norm_map(h, strength), 'RGB').save(os.path.join(OUT, name + '_n.jpg'), quality=92)
    print(name, '밝기 평균 %.2f' % (c.mean() / 128), '범위 %d~%d' % (c.min(), c.max()))


# ==========================================================================================================
# 2판(2026-12-13 사용자: 1판은 무늬가 너무 사실적 → dobudob 골프 영상처럼 "약간의 재질감"만):
#   금·층·얼룩·결 방향 같은 무늬는 하나도 없이, 재질마다 고르게 깔린 고운 알갱이만. 모양은 색 면과 빛이 맡는다.
#   영상에서 잰 값: 알갱이의 밝기 차이 = 큰 색 면(체크무늬) 밝기 차이의 3분의 1쯤, 색은 그대로(알갱이는 밝기만)
#   알갱이 크기(그림 한 장이 덮는 m 는 island-slice.js 의 TEX_M): 바위 1.3cm · 풀 1cm · 흙 2cm · 모래 0.7cm 쯤
# ==========================================================================================================
def grain(freq, width, seed):
    """고른 알갱이(이음매 없음, 0 평균·표준편차 1): 주파수 freq 둘레의 띠만 남긴 잡음 → 어디나 같은 굵기의 알갱이, 큰 얼룩 없음"""
    r_ = np.random.default_rng(seed)
    f = np.fft.fftfreq(N) * N
    fx, fy = np.meshgrid(f, f)
    r = np.sqrt(fx * fx + fy * fy)
    amp = np.exp(-((r - freq) / width) ** 2)
    n = np.real(np.fft.ifft2((r_.normal(size=(N, N)) + 1j * r_.normal(size=(N, N))) * amp)).astype(np.float32)
    return (n - n.mean()) / (n.std() + 1e-9)


def soft(g, k):
    """알갱이의 튀는 값을 눌러 고르게(-1~1 쯤)"""
    return np.tanh(g * k) / np.tanh(k)


GRAY = lambda v: np.stack([v, v, v], -1)

# 바위: 고운 돌 알갱이 + 드문드문 아주 작은 패인 점
g = grain(140, 110, 1); g2 = grain(300, 120, 2)      # 띠를 넓게: 좁으면 알갱이가 지렁이 무늬처럼 이어져 보임
pit = np.clip(-g - 1.5, 0, 1)
save('rock', GRAY(1.0 + 0.050 * soft(g, 0.8) + 0.020 * g2 - 0.10 * pit), 0.5 + 0.10 * soft(g, 0.8) + 0.03 * g2 - 0.15 * pit, 3.0)

# 풀: 짧은 잔디 알갱이(밝은 잎끝 점이 조금 더 많게)
g = grain(200, 130, 3); g2 = grain(110, 60, 4)
tip = np.clip(g - 1.3, 0, 1)
save('grass', GRAY(1.0 + 0.055 * soft(g, 0.8) + 0.025 * g2 + 0.10 * tip), 0.5 + 0.10 * soft(g, 0.8) + 0.04 * g2 + 0.10 * tip, 3.0)

# 흙(마른 땅·자갈): 조금 굵은 알갱이 + 작은 흙덩이
g = grain(90, 70, 5); g2 = grain(240, 110, 6)
clod = np.clip(g - 1.2, 0, 1)
save('dirt', GRAY(1.0 + 0.060 * soft(g, 0.8) + 0.030 * g2 + 0.08 * clod), 0.5 + 0.13 * soft(g, 0.8) + 0.03 * g2 + 0.12 * clod, 3.0)

# 모래: 가장 고운 알갱이
g = grain(330, 100, 7); g2 = grain(140, 50, 8)
save('sand', GRAY(1.0 + 0.040 * g * 0.7 + 0.015 * g2), 0.5 + 0.06 * g * 0.7 + 0.02 * g2, 2.5)
print('저장', os.path.abspath(OUT))
