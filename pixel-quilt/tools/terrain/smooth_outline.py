# 사용자 지형(terrain-2)의 단 윤곽을 매끈하게: 위에서 본 높이 지도 → 단마다 영역 → 흐리게 해서 작은 굴곡 지우기 → 윤곽
# 실행: python3 smooth_outline.py 비교그림.png   (윤곽 데이터는 outlines.npz로 저장)
import sys, os
import numpy as np
from scipy import ndimage
from skimage import measure
HERE = os.path.dirname(os.path.abspath(__file__))
ROUTES = os.path.join(HERE, '../routes')
H = np.load(os.path.join(ROUTES, 'H.npy')); xs = np.load(os.path.join(ROUTES, 'xs.npy'))
R = xs[1] - xs[0]
LEVELS = [0.5, 2.24, 5.2, 8.1, 12.66]
SMOOTH_M = 1.0                 # 이보다 작은 굴곡은 편다 (2026-12-05 사용자 결정: 1판 방식으로 확정. 2판 '좁은 혹만 지우기'는 안 씀)
SIG = SMOOTH_M / R / 2.5       # 가우스 흐림 정도(칸 단위)
MIN_AREA = 0.5                 # 다듬은 뒤 이보다 작은 조각(㎡)은 원래 기둥이면 살림

def smooth_masks():
    out, prev = {}, None
    for L in LEVELS:
        m = (H >= L - 0.01).astype(float)
        # 지형 가장자리는 그대로 이어지게(바깥을 같은 값으로 늘려서 흐림)
        f = ndimage.gaussian_filter(m, SIG, mode='nearest')   # 0~1 사이 부드러운 값: 0.5 등고선 = 매끈한 윤곽
        if prev is not None: f = np.minimum(f, prev)          # 위 단은 아래 단 안에 있어야 함
        out[L] = f; prev = f
    return out

def contours(mask):
    pad = np.pad(np.asarray(mask, float), 1, constant_values=0)
    cs = measure.find_contours(pad, 0.5)
    return [np.c_[xs[0] + (c[:, 1] - 1) * R, xs[0] + (c[:, 0] - 1) * R] for c in cs]   # (x, y)

if __name__ == '__main__':
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib import font_manager
    import glob
    fp = glob.glob('/usr/share/fonts/**/*CJK*', recursive=True)
    if fp: font_manager.fontManager.addfont(fp[0]); plt.rcParams['font.family'] = font_manager.FontProperties(fname=fp[0]).get_name()
    sm = smooth_masks()
    cols = ['#8bc34a', '#29b6f6', '#ffb300', '#ef5350', '#ab47bc']
    fig, axes = plt.subplots(1, 2, figsize=(18, 9.5))
    for ax, title in zip(axes, ['위에서 본 단 윤곽: 회색 = 지금, 색 = 다듬은 것', '아래쪽 가운데 확대']):
        ax.imshow(H, origin='lower', extent=[xs[0], xs[-1], xs[0], xs[-1]], cmap='Greys', alpha=0.35)
        for L, c in zip(LEVELS, cols):
            for ct in contours(H >= L - 0.01): ax.plot(ct[:, 0], ct[:, 1], color='#555', lw=0.8)
            for ct in contours(sm[L]): ax.plot(ct[:, 0], ct[:, 1], color=c, lw=2.2, label=f'{L}m 단' if ct is contours(sm[L])[0] else None)
        ax.set_aspect('equal'); ax.set_title(title, fontsize=15)
        ax.set_xlabel('x (오른쪽 = 지도 카메라 쪽)'); ax.set_ylabel('y (화면 가로)')
    axes[1].set_xlim(-1.5, 4.5); axes[1].set_ylim(-3.5, 2.5)
    handles = [plt.Line2D([], [], color=c, lw=3) for c in cols] + [plt.Line2D([], [], color='#555', lw=1)]
    axes[0].legend(handles, [f'{L}m 단' for L in LEVELS] + ['지금'], loc='upper left', fontsize=11)
    plt.tight_layout(); plt.savefig(sys.argv[-1], dpi=90)
    np.savez(os.path.join(HERE, 'outlines.npz'), **{f'L{L}': sm[L] for L in LEVELS})
    for L in LEVELS:
        a0 = (H >= L - 0.01).sum() * R * R; a1 = (sm[L] > 0.5).sum() * R * R
        print(f'{L}m 단: 넓이 {a0:.1f} → {a1:.1f} ㎡, 조각 {ndimage.label(H >= L - 0.01)[1]} → {ndimage.label(sm[L] > 0.5)[1]}')
