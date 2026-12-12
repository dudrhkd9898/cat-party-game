# 냥봉섬 홈 접어 넣기 9차 (2026-12-10): 8차(groove_fold_v7.py) + 해변 뒤 첫 선반 벽의 남은 곳(가·나·다)
#  사용자 결정: 남은 곳 가·나·다를 한 번에(가는 지도에 보이는 데까지), 새 벽은 홈 간격을 더 넓게(CELL 0.8~1.7m).
#  새 구간은 이미 만든 벽과 같은 종류인 곳만:
#   ga1 = 가의 낮은 벽(0.85m) · ga2 = 가의 높은 벽(1.8m, left로 이어짐) · na = 나(폭포 오른쪽 ~ east) · da = 다의 앞부분(east ~ 안쪽 모퉁이 ~ 1.35m 벽)
#   만들지 않은 곳: 가의 안쪽 모퉁이(2.2~3m 절벽), 다의 뒷부분(2.6m·5.6m 절벽) — 높은 절벽은 만드는 방식을 사용자에게 먼저 묻는다.
#   2026-12-12 높은 절벽 시험(사용자: 네 — 낮은 벽에 쓴 방식을 높이에 맞게 키워서): 구간 ma(가의 낮은 벽 위 테라스에서 그 위 선반으로 오르는 벽 2.05m)를 더함.
#     구간마다 벽 선의 높이(level)·다루는 높이 범위(zband)·크기 배율(scale)을 줄 수 있게 함. 주지 않은 구간은 전과 한 점도 다르지 않다. 결과는 OUT=groove_fold_v9 로(8차 파일은 덮어쓰지 않음)
#  순서: 1) 모든 구간의 홈·덩어리(이미 만든 east·left가 맨 앞, 8차와 같은 값) → 2) 구간마다 면 합치기
#        (합친 뒤의 성긴 면 위에 새 홈을 내면 모양을 잡을 점이 모자라므로 합치기는 맨 나중)
#  이미 만든 벽을 지키는 법(새 구간에만 적용):
#   - 이웃 구간(prev/next)의 가장 가까운 홈에서 cell 간격을 두고 시작·끝. 이웃의 맨 바깥 어깨 선(이음매 선)과 그 너머의 점은
#     옮기지도, 다른 점에 붙이지도, 면을 다시 나누지도 않는다
#   - 이음매 덩어리: 이웃의 끝 덩어리가 END_FADE(0.7m)에 걸쳐 사라지는 만큼 이쪽 끝 덩어리가 차오른다
#     (이웃 어깨 선에서 0 → 0.7m 떨어진 곳 또는 내 어깨 선에서 1). 둘이 더해져 홈 없는 한 면으로 이어진다
#   - 구간끼리 서로의 선·당긴 점을 지킨다(장부 ALL): 면 합치기나 접힌 면 펴기가 남의 선을 지우거나 돌리지 않는다
#   - 거의 안 옮긴 사각형은 원래 대각선대로 나누고, 합친 범위 밖의 사각형은 그대로 둔다(휜 사각형은 대각선이 바뀌면 모양이 달라진다)
#   확인: wall_same.py. 9차 결과 = 사용자 점 127개 그대로, east·left의 점은 8차와 모두 같은 자리, 이음매 선에 닿은 면 몇 개만 나눔이 다름
#  새 구간의 지형 처리:
#   - 벽 밑이 해변까지 비탈로 내려가는 곳(나): 발치를 선반 높이에서 끊는다(zf_min). 홈은 비탈 위에서 끝나고 비탈은 그대로
#   - 선반 없이 위층 벽으로 이어지는 곳(다의 안쪽 모퉁이): 꼭대기를 아래층 어깨 높이에서 끊는다(zt_max). 홈은 거기까지
#   - 벽 선의 끝을 벗어난 곳, 윗면보다 TOP_ABOVE 넘게 높은 곳(위층 벽·맞은편 바위)은 다루지 않는다
#   - 면이 바로 섰는지는 그 자리의 원래 지형이 보던 방향과 견준다(모퉁이·고개에서도 맞다). 나이프는 선에서 0.8m 안의 면만 자른다(모퉁이 너머가 잘리지 않게)
#  면 합치기(8차): 홈·덩어리를 다 만든 뒤, 이웃한 면이 MERGE_ANG보다 덜 꺾였으면 한 면으로 합치고(곧게 이어진 선의 가운데 점도 없앰),
#   합쳐서 생긴 여러 각 면은 다시 삼각형·사각형으로 나눈다. 그 전에 선 위에 LINE_SHORT보다 가까이 붙은 두 점은 하나로 합친다(홈 안의 가는 조각).
#   지키는 것: 홈 선·어깨 선을 이루는 모서리, 윗면으로 이은 점, 면 가운데 당긴 점, 손댄 구간 밖의 면과 사용자가 손댄 점.
#  사용자가 직접 만든 벽(art/island/user_groove_example2.blend, x -7.6 ~ -0.9)을 wall_measure.py로 다시 재서 그 값대로 만든다.
#  잰 것(원본 지형과 비교):
#   - 홈은 좁은 틈이 아니라 넓은 V자: 입구 폭 0.4~0.8m(길게 누운 것 하나 1.26m), 어깨에서 홈 바닥까지 0.1~0.55m, 벌어진 각 85~137°,
#     옆면 기울기(깊이 ÷ 어깨 폭)는 가장 가파른 곳이 1.45
#   - 큰 홈(바닥이 원래 벽보다 0.14~0.29m 안)은 발치부터 윗면까지 같은 깊이, 작은 홈(0.05~0.10m)은 아래로 갈수록 얕아짐
#   - 홈은 벽 꼭대기의 둥근 부분을 지나 평평한 윗면까지 이어지고, 꼭지는 원래 윗면 가장자리보다 0.14~0.20m 더 들어가며 0~0.10m 낮다
#   - 덩어리는 면 전체가 통째로 0~0.13m(가끔 0.25m 안팎) 앞으로 나옴. 면은 거의 평평하고 한쪽으로 살짝 비스듬함
#   - 덩어리 단면은 두 가지: 곧게 서서 바닥과 각지게 만남(윗모서리도 같이 나오고, 많이 나온 덩어리는 발치가 볼록) /
#     가운데만 볼록하고 위는 다시 들어가며 발치는 원래대로 둥긂
#   - 면이 크고 깔끔함(잔 삼각형 없음)
#  만드는 법(사용자 손 작업 순서 그대로, 홈 하나씩):
#   0) 홈 자리·깊이와 덩어리가 나오는 양을 먼저 정하고, 어깨 폭을 거기에 맞춘다(옆면 기울기·입구 폭·벌어진 각이 위의 범위 안에 들게)
#   1) 홈 선·어깨 선: 알맞은 자리에 이미 세로 선이 있으면 그대로 쓰고, 없으면 벽 면 위에 나이프로 긋는다
#      (발치의 바닥 경계 ~ 벽 ~ 꼭대기 둥근 부분 ~ 평평한 윗면 경계까지). 어깨 선은 홈 선과 같은 방향
#   2) 선 가까이의 잔 점은 선에 붙여 없앤다(가는 조각 방지)
#   3) 점 옮기기: 위에서 본 윤곽(어깨 = 덩어리 값, 홈 선 = 깊이, 그 사이는 곧은 면)과 옆에서 본 단면(발치·몸통·윗부분)을
#      한 식으로 정해, 벽 띠의 모든 점을 벽에 수직인 방향으로 옮긴다. 윗면의 점은 가장자리에서 멀수록 덜 옮긴다.
#      면 가운데 점 하나는 더 당기고, 면의 점은 앞뒤로 아주 조금 흩는다
#   4) 홈 선을 윗면 안쪽으로 한두 칸 더 잇는다: 옮긴 홈 꼭지에서 뒤쪽으로 윗면을 잘라(나이프) 점을 한두 개 만든다
#   5) 윗면 가장자리 띠는 삼각형을 다시 짠다(홈이 파고들면 예전 삼각형이 접히므로. 점은 그대로, 면 나눔만 바뀜)
#   6) 여러 각 면을 삼각형으로 나누고, 접힌 작은 면은 모서리를 돌려 편 뒤, 뒤집힌 면이 없는지 센다
#  사용자가 손댄 점(원본 beach_v1과 달라진 점)과 그 둘레는 건드리지 않는다. 같은 스크립트를 구간마다 돌린다:
#   east = 사용자 벽과 같은 종류(높이 1.2~1.4m, 위가 풀밭)로 오른쪽에 이어지는 벽, left = 6차까지 만들던 높은 벽(1.8m), 그리고 위의 새 구간 넷
#   7) 면 합치기(위)
# 실행: python3 groove_fold_v8.py → art/island/groove_fold_v8.blend(섬 물체에 점 묶음 '홈 선'·'어깨 선'), groove_fold_v8_lines.json(선의 자리), _views.json(그림 자리),
#       groove_fold_v8_<구간>_{zoom,top}_raw.png(+ 56색·3배로 바꾼 .png), _user_{zoom,top}_raw.png(사용자 벽, 같은 크기·각도)
#       (SEG=east,na 몇 구간만, NO_RENDER=1 그림 없이, RENDER_ONLY=1 저장해 둔 결과로 그림만(SEG로 구간 고름), DEBUG=1 자세히, MERGE_ANG=0 면 합치기 끔)
#       확인: wall_measure.py(숫자), wire_shot.py(선이 보이는 그림)
import bpy, bmesh, math, os, random, sys, heapq, bisect, json
import numpy as np
from contourpy import contour_generator
from shapely.geometry import LineString, Point
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from shapely.geometry import Polygon
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import surface_rule
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
OUT = os.environ.get('OUT', 'groove_fold_v8')

# ---- 구간 ----
SEGS = [
    dict(name='east', X0=0.2, X1=8.2, Y0=0.5, Y1=5.0, S0=3.0, S1=8.75, seed=11, cell=(0.6, 1.3)),      # cell = 이 구간의 홈 간격(7차에 만든 그대로)
    dict(name='left', X0=-12.5, X1=-7.9, Y0=0.4, Y1=8.0, S0=0.25, S1=5.1, seed=7, cell=(0.6, 1.3)),
    # --- 9차에 더한 구간(홈 간격은 CELL). S0·S1은 벽 선 위의 범위. prev/next = 이어지는 이웃 구간(그쪽 끝은 이웃의 홈 자리에서 정해짐) ---
    dict(name='ga1', X0=-21.5, X1=-11.0, Y0=5.0, Y1=12.8, S0=3.6, S1=6.95, seed=21, fade='auto'),                          # 가: 낮은 벽(0.85m)
    dict(name='ga2', X0=-21.5, X1=-11.0, Y0=5.0, Y1=12.8, S0=8.75, S1=13.6, seed=22, fade='auto', next='left'),            # 가: 높은 벽(1.8m) → left
    dict(name='na', X0=0.2, X1=4.6, Y0=0.5, Y1=5.0, S0=0.1, S1=3.47, seed=23, fade='auto', next='east', zf_min=0.95),     # 나: 폭포 오른쪽 → east. 벽 밑이 해변으로 내려가는 곳이 있음
    dict(name='da', X0=6.6, X1=14.4, Y0=1.9, Y1=8.6, S0=0.94, S1=6.0, seed=24, fade='auto', prev='east', zt_max=2.5),     # 다: east → 안쪽 모퉁이 → 1.35m 벽(뒤의 높은 절벽은 뺌)
    # --- 높은 절벽 시험(2026-12-12 사용자: 네 — 낮은 벽에 쓴 방식을 높이에 맞게 키워서). 구간마다 벽 선의 높이(level)·다루는 높이 범위(zband)·크기 배율(scale)을 줄 수 있다 ---
    #   ma = 마: 가의 낮은 벽 위 테라스(높이 1.95)에서 그 위 선반(4.0)으로 오르는 벽 2.05m. 벽 선 = 높이 3.0 등고선, 배율 = 그 자리 벽 높이 ÷ 1.5m(1 ~ 1.6 → 여기서는 1.4쯤)
    #        오른쪽 끝에서 테라스가 끊기고 해변(1.0)까지 떨어지는 모퉁이(3m)는 발치를 테라스 높이에서 끊는다(zf_min: 나와 같은 처리. 그 아래 1m와 모퉁이의 양옆 벽은 그대로)
    #        벽 선은 모퉁이의 동쪽 벽 앞에서 끝낸다(X1). 그 너머 = 가의 높은 벽(ga2)이 시작되는 곳과 옆 선반 위의 낮은 벽(1.15m)은 건드리지 않는다
    dict(name='ma', X0=-20.6, X1=-15.25, Y0=9.0, Y1=13.6, S0=0.6, S1=9.0, seed=38, fade='auto', level=3.0, zband=(1.3, 1.6), zf_min=1.85, scale=('auto', 1.5, 1.6)),
]
ONLY = os.environ.get('SEG')
LEVEL = 1.5

# ---- 손볼 값(사용자 벽에서 잰 값) ----
CELL = (0.8, 1.7)                # 홈 사이 간격(새로 만드는 벽. 사용자: 다른 벽은 7차의 0.6~1.3m보다 조금 더 넓게). 구간에 cell이 있으면 그 값
P_MAJOR = 0.5                    # 큰 홈 비율
D_MAJOR = (0.16, 0.27)           # 큰 홈: 원래 벽에서 홈 바닥까지
D_MINOR = (0.06, 0.11)           # 작은 홈
W_SIDE = (0.16, 0.36)            # 홈 선에서 어깨 선까지(한쪽)
W_STEEP = (0.12, 0.17); P_STEEP = 0.15    # 가파른 쪽(톱니 모양)
W_RAMP = (0.38, 0.55); P_RAMP = 0.1        # 길게 누운 쪽
W_MINOR = (0.13, 0.28)           # 작은 홈의 어깨
MIN_FACE = 0.24                  # 덩어리 면의 최소 폭
SLOPE = (1.5, 1.0)               # 홈 옆면의 기울기 한계(어깨에서 바닥까지 ÷ 어깨 폭). 0.3m보다 깊으면 차츰 눕혀 0.5m부터는 뒤의 값(사용자 벽: 가장 가파른 면이 1.45, 깊은 곳은 길게 누움)
MOUTH_MIN = 0.34                 # 홈 입구(양 어깨 사이)의 최소 폭
ANG_MIN = 78                     # 홈이 벌어진 각의 최소(도). 사용자 벽은 80~135°
STEP = (0.04, 0.13)              # 덩어리가 앞으로 나오는 양
P_BIG = 0.2; STEP_BIG = (0.2, 0.28)        # 가끔 크게 나오는 덩어리
P_FLAT = 0.15                    # 가끔 거의 안 나오는 덩어리
SLANT = 0.3                      # 면이 한쪽으로 비스듬한 정도(양 끝 값의 차이 비율)
BUMP = (0.0, 0.04)               # 면 가운데가 더 나오는 양
P_BELLY = 0.45; TAU = (0.1, 0.4) # 위로 갈수록 다시 들어가는 덩어리의 비율, 맨 위에 남는 정도
FOOT = (0.06, 0.36)              # 발치 위 이 높이 사이에서 0 → 다 나옴(발치 둥근 부분은 그대로 두는 덩어리)
CRISP = (0.6, 1.0); A_CRISP = 0.36         # 곧게 선 덩어리: 발치의 둥근 부분을 벽 밑(이 높이)의 자리로 당겨 바닥과 각지게 만나게 하는 정도
PEAK = (0.03, 0.07); FACE_J = 0.006        # 면 가운데 점 하나를 더 당기는 양, 면의 점을 앞뒤로 살짝 흩는 양
DIP_MAJOR = (0.05, 0.10); DIP_MINOR = (0.0, 0.04)   # 홈 꼭지가 윗면보다 낮은 양
EXT_MAJOR = (0.1, 0.22); EXT_MINOR = (0.1,)         # 홈 선을 윗면 안쪽으로 잇는 점의 거리(옮긴 꼭지에서. 큰 홈 두 칸, 작은 홈 한 칸)
H_TOP = 0.035                    # 윗면 높이에서 이만큼 안에 있는 점은 윗면의 점으로 봄
R_IN = 0.6; R_OUT = 0.35         # 윗면의 점: 가장자리에서 이만큼 멀어지면 안 옮김(홈 쪽 / 덩어리 쪽)
LIFT = 0.2                       # 크게 나온 덩어리의 윗면이 살짝 솟는 정도(나온 양 0.12 초과분의 비율)
KINK = 0.012                     # 홈 선의 점을 옆으로 살짝 흩음(곧은 선이 되지 않게)
END_FADE = 0.7                   # 구간 양 끝에서 원래 지형으로 돌아가는 거리
NZ_BAND = 0.975                  # 이보다 평평한 면은 윗면·바닥으로 봄
USE_EXIST = 0.12                 # 기존 세로 선이 이만큼 안에 있으면 그대로 씀(어깨는 절반)
SNAP = 0.035                     # 새 점이 기존 점과 이만큼 가까우면 기존 점에 붙임
MERGE = 0.085                    # 선 옆에 이만큼 가까이 남은 기존 점은 선에 붙여 없앰
KEEP_AWAY = 0.6                  # 사용자가 손댄 점 둘레 이만큼은 그대로
TOP_ABOVE = 0.3                  # 새 구간: 윗면 높이보다 이만큼 위까지만 윗면의 점으로 봄(위층 벽이나 맞은편 바위는 건드리지 않게)
MERGE_ANG = float(os.environ.get('MERGE_ANG', 8.0))    # 면 합치기: 이웃한 면이 이 각(도)보다 덜 꺾였으면 한 면으로. 0이면 끔
QUAD_ANG = 3.0; QUAD_SHAPE = 40.0                      # 합친 면을 다시 나눌 때 삼각형 둘을 사각형 하나로 두는 기준(도): 평평한 정도 / 네모에 가까운 정도
LINE_SHORT = 0.06                                      # 홈 선·어깨 선 위에서 이보다 가까운 두 점은 하나로(홈 안에 가는 조각이 생기는 자리)

ALL = []                         # 구간마다 (이름, 선의 점 → (종류, 홈 번호), 면 가운데 당긴 점). 구간끼리 남의 선과 점을 건드리지 않게 하는 장부

def clamp(x, a=0.0, b=1.0): return min(max(x, a), b)
def smoothstep(x): x = clamp(x); return x * x * (3 - 2 * x)

class Seg:
    """벽 한 구간: 벽 선(높이 level의 등고선. 기본 LEVEL)을 따라 s, 벽에 수직으로 u(바깥 +)"""
    def __init__(self, cfg, ground):
        self.cfg = cfg; self.name = cfg['name']; self.orig_normal = None      # orig_normal(자리) = 손대기 전 지형의 면 방향(실행할 때 넣는다)
        self.level = cfg.get('level', LEVEL); self.zband = cfg.get('zband', (1.1, 2.2))      # 벽 선의 높이, 그 아래·위로 이 구간이 다루는 높이 범위
        X0, X1, Y0, Y1 = cfg['X0'], cfg['X1'], cfg['Y0'], cfg['Y1']
        xs = np.arange(X0 - 0.5, X1 + 0.5, 0.05); ys = np.arange(Y0, Y1, 0.05)
        Z = np.array([[ground(x, y) for x in xs] for y in ys])
        line = max(contour_generator(xs, ys, Z).lines(self.level), key=len)
        line = line[(line[:, 0] > X0) & (line[:, 0] < X1)]
        if line[0, 0] > line[-1, 0]: line = line[::-1]
        k = 15; pad = np.pad(line, ((k // 2, k // 2), (0, 0)), mode='edge')
        line = np.stack([np.convolve(pad[:, i], np.ones(k) / k, mode='valid') for i in (0, 1)], axis=1)
        self.line = line; self.seg = np.linalg.norm(np.diff(line, axis=0), axis=1)
        self.cum = np.concatenate([[0], np.cumsum(self.seg)]); self.LEN = float(self.cum[-1]); self.ls = LineString(line)
        n = len(line); self.T = np.zeros((n, 2)); self.N = np.zeros((n, 2)); self.T3 = np.zeros((n, 2))
        for i in range(n):
            for span, arr in ((8, self.T), (3, self.T3)):
                a = line[max(i - span, 0)]; b = line[min(i + span + 1, n - 1)]; arr[i] = (b - a) / np.linalg.norm(b - a)
            t = self.T[i]; nn = np.array([t[1], -t[0]]); p = line[i]
            if ground(*(p + nn * 0.6)) > ground(*(p - nn * 0.6)): nn = -nn
            self.N[i] = nn
        self.bb = (line[:, 0].min() - 1.6, line[:, 0].max() + 1.6, line[:, 1].min() - 1.6, line[:, 1].max() + 1.6)
        # 자리마다 원래 단면에서 발치(바닥이 평평해지는 곳)와 윗면(평평해지는 곳)을 찾는다
        self.S = np.arange(0, self.LEN + 1e-6, 0.05); us = np.arange(-1.2, 1.2001, 0.02); i0 = int(np.argmin(abs(us))); rows = []
        zf_min = cfg.get('zf_min', -99.0); zt_max = cfg.get('zt_max', 99.0)     # 발치는 이 높이 아래로, 꼭대기는 이 높이 위로 찾지 않는다
        for s in self.S:
            p, t, nn = self.at(s); Zp = np.array([ground(*(p + nn * u)) for u in us])
            j = i0
            while j < len(us) - 8 and us[j] < 0.7 and (Zp[j] - Zp[j + 7]) > 0.035 and Zp[j] > zf_min: j += 1
            uf, zf = us[j], Zp[j]
            j = i0
            while j > 7 and (Zp[j - 7] - Zp[j]) > 0.035 and Zp[j] < zt_max: j -= 1
            u36 = 0.0; tz = zf + A_CRISP                       # 발치 위 A_CRISP 높이에서 벽 면의 자리
            for q in range(int(np.argmin(abs(us - 0.7))), 1, -1):
                if Zp[q] >= tz: u36 = us[q] + (us[q + 1] - us[q]) * (Zp[q] - tz) / max(Zp[q] - Zp[q + 1], 1e-6); break
            rows.append((uf, zf, us[j], Zp[j], u36))
        rows = np.array(rows)
        def sm(a):
            k = 7; pad = np.pad(a, k // 2, mode='edge'); med = np.array([np.median(pad[i:i + k]) for i in range(len(a))])
            k = 5; pad = np.pad(med, k // 2, mode='edge'); return np.convolve(pad, np.ones(k) / k, mode='valid')
        self.UF, self.ZF, self.UT, self.ZT, self.U36 = [sm(rows[:, i]) for i in range(5)]
        # 크기 배율(높은 벽): 없으면 1(지금까지 만든 벽). 숫자 = 구간 전체에 그 값, ('auto', 기준 높이, 최대) = 자리마다 벽 높이 ÷ 기준 높이(1 ~ 최대)
        sc = cfg.get('scale')
        if sc is None: self.kof = lambda s: 1.0
        elif isinstance(sc, (int, float)): self.kof = lambda s, k=float(sc): k
        else: self.kof = lambda s, href=float(sc[1]), kmax=float(sc[2]): clamp((self.zt(s) - self.zf(s)) / href, 1.0, kmax)
    def idx(self, s): return min(max(int(np.searchsorted(self.cum, s)) - 1, 0), len(self.line) - 2)
    def at(self, s):
        s = clamp(s, 0, self.LEN - 1e-4); i = self.idx(s); t = (s - self.cum[i]) / max(self.seg[i], 1e-9)
        return self.line[i] * (1 - t) + self.line[i + 1] * t, self.T[i], self.N[i]
    def at3(self, s):
        p, t, n = self.at(s); return Vector((p[0], p[1], 0)), Vector((t[0], t[1], 0)), Vector((n[0], n[1], 0))
    def su(self, co):
        s = self.ls.project(Point(co.x, co.y)); i = self.idx(s); t = (s - self.cum[i]) / max(self.seg[i], 1e-9)
        p = self.line[i] * (1 - t) + self.line[i + 1] * t; n = self.N[i]
        return s, float((co.x - p[0]) * n[0] + (co.y - p[1]) * n[1])
    def inbox(self, co): return self.bb[0] < co.x < self.bb[1] and self.bb[2] < co.y < self.bb[3] and self.level - self.zband[0] < co.z < self.level + self.zband[1]
    def zf(self, s): return float(np.interp(s, self.S, self.ZF))
    def zt(self, s): return float(np.interp(s, self.S, self.ZT))
    def uf(self, s): return float(np.interp(s, self.S, self.UF))
    def ut(self, s): return float(np.interp(s, self.S, self.UT))
    def u36(self, s): return float(np.interp(s, self.S, self.U36))
    def concave(self, s):
        t1 = self.T3[self.idx(s - 0.35)]; t2 = self.T3[self.idx(s + 0.35)]; n = self.N[self.idx(s)]; return float((t2 - t1).dot(n))

def carve(bm, seg, near_user):
    """한 구간에 홈·덩어리를 만든다. 돌려주는 값: 요약(dict)"""
    cfg = seg.cfg; S0, S1 = cfg['S0'], min(cfg['S1'], seg.LEN - 0.25); rnd = random.Random(cfg['seed'])
    new = cfg.get('fade') == 'auto'                          # 9차에 더한 구간
    s_prev, s_next = cfg.get('_prev'), cfg.get('_next')      # 이웃(이미 만든 구간)의 가장 가까운 홈: dict(c 홈 선 s, sh 가까운 어깨 선 s, zz·ss 그 어깨 선의 높이별 s) — 이 구간의 s로
    if s_prev: S0 = s_prev['c']
    if s_next: S1 = s_next['c']
    UP = Vector((0, 0, 1)); role = {}                        # 점 → (종류 'C'|'L'|'R'|'T', 홈 번호)
    peaks = set(); ALL.append((cfg['name'], role, peaks))
    def others(): return [(r, pk) for nm, r, pk in ALL if nm != cfg['name']]
    def foreign(v): return any(v in r or v in pk for r, pk in others())      # 다른 구간의 선 위 점·당긴 점
    def line_edge(e):                                        # 어느 구간이든 홈 선·어깨 선을 이루는 모서리(지킨다)
        a, b = e.verts
        for r in [role] + [r for r, _ in others()]:
            ta, tb = r.get(a), r.get(b)
            if ta and tb and ta[1] == tb[1] and (ta[0] == tb[0] or {ta[0], tb[0]} <= {'C', 'T'}): return True
        return False
    def nline(nb, z): return float(np.interp(z, nb['zz'], nb['ss'])) if len(nb['zz']) else nb['sh']      # 이웃의 어깨 선이 높이 z에서 지나는 자리
    def beyond(s, z):                                        # 이웃 구간 쪽(이웃의 어깨 선과 그 너머): 새 구간은 여기를 건드리지 않는다
        return bool((s_prev and s <= nline(s_prev, z) + 0.01) or (s_next and s >= nline(s_next, z) - 0.01))

    def band_faces():
        bm.normal_update(); out = set()
        for f in bm.faces:
            c = f.calc_center_median()
            if not seg.inbox(c) or f.normal.z > NZ_BAND: continue
            s, u = seg.su(c)
            if not (S0 - 0.9 < s < S1 + 0.9) or (new and not (0.02 < s < seg.LEN - 0.02)): continue      # 새 구간: 벽 선의 끝을 벗어난 곳은 다루지 않는다
            if seg.ut(s) - 0.06 < u < seg.uf(s) + 0.2 and seg.zf(s) - 0.08 < c.z < seg.zt(s) + 0.08: out.add(f)      # 윗면이 비스듬히 이어지는 곳도 꼭대기에서 끊는다
        return out
    def info_of(v):
        s, u = seg.su(v.co); zf = seg.zf(s); zt = seg.zt(s)
        return dict(s=s, u=u, a=v.co.z - zf, h=(v.co.z - zf) / max(zt - zf, 1e-3))
    def boundaries(band):
        bv = {v for f in band for v in f.verts}; TB, GB = set(), set(); inf = {v: info_of(v) for v in bv}
        for v in bv:
            zmid = (seg.zf(inf[v]['s']) + seg.zt(inf[v]['s'])) / 2
            for f in v.link_faces:
                if f in band: continue
                (TB if f.calc_center_median().z > zmid else GB).add(v)
        return bv, TB, GB, inf

    # ---- 홈 자리와 크기 ----
    ss = np.arange(S0 + 0.3, S1 - 0.3, 0.1); cv = np.array([seg.concave(s) for s in ss])
    must = [float(ss[i]) for i in range(1, len(ss) - 1) if cv[i] > 0.2 and cv[i] >= cv[i - 1] and cv[i] > cv[i + 1]]
    cell = cfg.get('cell', CELL); K = seg.kof                # K(s) = 그 자리의 크기 배율(높은 벽은 홈 간격·깊이·폭과 덩어리가 나오는 양을 함께 키운다. 지금까지 만든 벽은 1)
    if s_prev:                                               # 이웃의 마지막 홈에서 한 칸 떨어진 곳부터(움푹한 곳이 그 안에 있으면 거기)
        first = S0 + rnd.uniform(*cell) * K(S0); m = [x for x in must if S0 + cell[0] * K(S0) < x < first + 0.3]
        cuts = [m[0] if m else first]
    else: cuts = [S0 + rnd.uniform(0.35, 0.6) * K(S0)]
    limit = (S1 - cell[0] * K(S1)) if s_next else (S1 - 0.45 * K(S1))        # 이웃의 첫 홈보다 적어도 한 칸 앞에서 끝난다
    while True:
        kc = K(cuts[-1]); nxt = cuts[-1] + rnd.uniform(*cell) * kc
        m = [x for x in must if cuts[-1] + cell[0] * kc < x < nxt + 0.3]
        if m: nxt = m[0]
        if nxt > limit: break
        cuts.append(nxt)
    if s_next and S1 - cuts[-1] > cell[1] * K(S1): cuts.append((cuts[-1] + S1) / 2)        # 이웃까지 너무 멀면 가운데에 하나 더
    def sides(major):                                        # 양쪽 어깨까지의 거리. 한쪽만 가파를 수 있다(둘 다 가파르면 가는 틈이 됨)
        if not major: return rnd.uniform(*W_MINOR), rnd.uniform(*W_MINOR)
        def one(allow_steep):
            r = rnd.random()
            return (rnd.uniform(*W_STEEP), True) if (r < P_STEEP and allow_steep) else (rnd.uniform(*W_RAMP), False) if r > 1 - P_RAMP else (rnd.uniform(*W_SIDE), False)
        a, st = one(True); b, _ = one(not st)
        return (a, b) if rnd.random() < 0.5 else (b, a)
    G = []
    for c in cuts:
        p3, t3, n3 = seg.at3(c)
        if near_user(p3 + UP * seg.level): continue
        major = rnd.random() < P_MAJOR
        wl, wr = sides(major); k = K(c)
        G.append(dict(c=c, major=major, D=rnd.uniform(*(D_MAJOR if major else D_MINOR)) * k, wl=wl * k, wr=wr * k,
                      dip=rnd.uniform(*(DIP_MAJOR if major else DIP_MINOR)) * k, k=k))
    nG = len(G)

    # ---- 덩어리(홈과 홈 사이, 양 끝 포함). 선을 긋기 전에 정한다: 어깨 폭이 덩어리가 나온 양에 달려 있다 ----
    BL = []; prev_big = False
    for j in range(nG + 1):
        r = rnd.random(); big = (r < P_BIG and not prev_big and 0 < j < nG)
        base = rnd.uniform(*STEP_BIG) if big else (rnd.uniform(0.0, 0.02) if r > 1 - P_FLAT else rnd.uniform(*STEP))
        sl = rnd.uniform(-SLANT, SLANT) * (1.6 if big else 1.0)
        belly = (not big) and rnd.random() < P_BELLY
        kb = ((G[j - 1]['k'] if j > 0 else G[0]['k']) + (G[j]['k'] if j < nG else G[-1]['k'])) / 2 if nG else K((S0 + S1) / 2)      # 덩어리의 배율 = 양쪽 홈의 평균
        BL.append(dict(a=min(base * (1 + sl), 0.3) * kb, b=min(base * (1 - sl), 0.3) * kb, bump=rnd.uniform(*BUMP) * kb, belly=belly, tau=rnd.uniform(*TAU), lift=LIFT * max(base - 0.12, 0) * kb, big=big,
                       crisp=0.0 if belly else rnd.uniform(*CRISP), peak=rnd.uniform(*PEAK) * kb, k=kb))
        prev_big = big

    # ---- 어깨 폭 맞추기: 홈 옆면이 너무 가파르면 가는 틈처럼 보인다 ----
    def need(rel, k=1.0): return rel / (SLOPE[0] + (SLOPE[1] - SLOPE[0]) * smoothstep((rel / k - 0.3) / 0.2))
    def angle(i):
        g = G[i]; return math.degrees(math.atan2(g['wl'], BL[i]['b'] + g['D']) + math.atan2(g['wr'], BL[i + 1]['a'] + g['D']))
    for i, g in enumerate(G):
        g['wl'] = max(g['wl'], need(BL[i]['b'] + g['D'], g['k'])); g['wr'] = max(g['wr'], need(BL[i + 1]['a'] + g['D'], g['k']))
        for _ in range(40):                                  # 입구가 좁거나 벌어진 각이 모자라면 양쪽을 함께 넓힌다
            if g['wl'] + g['wr'] >= MOUTH_MIN * g['k'] and angle(i) >= ANG_MIN: break
            g['wl'] *= 1.04; g['wr'] *= 1.04
    for a, b in zip(G[:-1], G[1:]):                          # 덩어리 면이 너무 좁아지지 않게 어깨를 줄인다
        kk = (a['k'] + b['k']) / 2; room = (b['c'] - a['c']) - MIN_FACE * kk
        if a['wr'] + b['wl'] > room: k = max(room, 0.12 * kk) / (a['wr'] + b['wl']); a['wr'] *= k; b['wl'] *= k
    if s_prev and G: G[0]['wl'] = min(G[0]['wl'], max(G[0]['c'] - s_prev['sh'] - MIN_FACE * G[0]['k'], 0.12 * G[0]['k']))          # 이웃의 어깨 선과도 덩어리 면 폭을 남긴다
    if s_next and G: G[-1]['wr'] = min(G[-1]['wr'], max(s_next['sh'] - G[-1]['c'] - MIN_FACE * G[-1]['k'], 0.12 * G[-1]['k']))
    for i, g in enumerate(G):                                # 자리가 모자라 어깨를 줄였으면 덩어리가 덜 나오게 해서 기울기를 지킨다
        for key, bl, end in (('wl', BL[i], 'b'), ('wr', BL[i + 1], 'a')):
            lim = g[key] * SLOPE[0]
            if bl[end] + g['D'] > lim: bl[end] = max(lim - g['D'], 0.0)
        for _ in range(30):
            if angle(i) >= ANG_MIN - 4: break
            BL[i]['b'] *= 0.85; BL[i + 1]['a'] *= 0.85; g['D'] = max(g['D'] * 0.97, D_MINOR[0] * g['k'])

    # ---- 선 긋기 ----
    stat = dict(exist=0, knife=0, snapped=0, merged=0)
    def find_column(s_plan, tol):
        """윗면 경계 → 바닥 경계로 벽의 선만 따라 내려가는 길(기존 세로 선)"""
        band = band_faces(); bv, TB, GB, inf = boundaries(band)
        ok = lambda v: v in bv and v not in role and abs(inf[v]['s'] - s_plan) < tol and not (new and foreign(v))
        starts = [v for v in TB if ok(v)]; goals = {v for v in GB if ok(v)}
        if not starts or not goals: return None
        dist = {v: 0.0 for v in starts}; prev = {}; pq = [(0.0, i, v) for i, v in enumerate(starts)]; cnt = len(pq); best = None
        while pq:
            d, _, v = heapq.heappop(pq)
            if d > dist.get(v, 1e9): continue
            if v in goals: best = v; break
            for e in v.link_edges:
                w = e.other_vert(v)
                if not ok(w) or (w in TB and w not in goals): continue
                nd = d + e.calc_length() * (1 + 6 * abs(inf[w]['s'] - s_plan))
                if nd < dist.get(w, 1e9): dist[w] = nd; prev[w] = v; cnt += 1; heapq.heappush(pq, (nd, cnt, w))
        if best is None: return None
        path = [best]
        while path[-1] in prev: path.append(prev[path[-1]])
        path.reverse()                                       # 위 → 아래
        if len(path) < 3 or any(near_user(v.co) for v in path): return None
        zs_ = [v.co.z for v in path]
        if any(zs_[i + 1] > zs_[i] + 0.03 for i in range(len(zs_) - 1)): return None      # 오르락내리락하는 길은 쓰지 않음
        return path
    def knife(P0, pn, tag, s_line=None):
        """벽 띠의 면만 평면으로 자른다(나이프). 선 위의 점들을 돌려준다"""
        band = band_faces(); bv = {v for f in band for v in f.verts}
        # 기존 점을 아슬아슬하게 비껴가면 가는 조각이 생기므로, 선을 조금 옮겨 본다
        def badness(off):
            n = 0
            for v in bv:
                d = abs((v.co - P0).dot(pn) - off)
                if SNAP < d < MERGE and abs((v.co - P0).dot(pn)) < 0.5: n += 1
            return n
        off = min((0.0, 0.03, -0.03, 0.06, -0.06), key=lambda o: (badness(o), abs(o)))
        P = P0 + pn * off
        faces = [f for f in band if abs((f.calc_center_median() - P).dot(pn)) < 0.7 and (not new or s_line is None or abs(seg.su(f.calc_center_median())[0] - s_line) < 0.8)]      # 새 구간: 모퉁이를 돌아 뒤쪽 면까지 잘리지 않게
        before = set(bm.verts)
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-4, plane_co=P, plane_no=pn, clear_inner=False, clear_outer=False)
        line = [g for g in res['geom_cut'] if isinstance(g, bmesh.types.BMVert)]
        weld = {}; keep = []
        for v in line:
            tgt = None
            if v not in before:
                near = [e.other_vert(v) for e in v.link_edges]
                near = [w for w in near if w in before and w not in role and w not in weld.values() and (w.co - v.co).length < SNAP and not near_user(w.co) and not (new and foreign(w))]
                if near: tgt = min(near, key=lambda w: (w.co - v.co).length)
            if tgt is not None: weld[v] = tgt; keep.append(tgt)
            else: keep.append(v)
        if weld:
            bmesh.ops.weld_verts(bm, targetmap=weld); stat['snapped'] += len(weld)
            for w in set(weld.values()): w.co -= pn * (w.co - P).dot(pn)                  # 붙인 기존 점을 선 위로(3.5cm 안에서 옆으로만)
        keep = [v for v in dict.fromkeys(keep) if v.is_valid]
        for v in keep: role[v] = tag
        stat['knife'] += 1
        return keep
    LN = []                                                  # 선: dict(kind, gi, verts)
    for gi, g in enumerate(G):
        p3, t3, n3 = seg.at3(g['c']); P0 = p3 + UP * seg.level
        col = find_column(g['c'], USE_EXIST)
        if col:
            for v in col: role[v] = ('C', gi)
            top, bot = col[0].co, col[-1].co; chord = (top - bot)
            pn = chord.cross(n3); pn = (pn if pn.dot(t3) > 0 else -pn).normalized()
            if pn.dot(t3) < 0.9: pn = t3.copy()
            P0 = (top + bot) / 2; g['c'] = float(np.mean([seg.su(v.co)[0] for v in col])); cv_ = col; stat['exist'] += 1; g['how'] = '기존 선'
        else:
            pn = (Matrix.Rotation(math.radians(rnd.uniform(-5, 5)), 3, 'Z') @ (Matrix.Rotation(math.radians(rnd.uniform(-4, 4)), 3, n3) @ t3)).normalized()
            cv_ = knife(P0, pn, ('C', gi), g['c']); g['how'] = '새로 그음'
            if cv_: P0 = P0 + pn * float(np.mean([(v.co - P0).dot(pn) for v in cv_]))
        LN.append(dict(kind='C', gi=gi, verts=cv_))
        for kind, w in (('L', -g['wl']), ('R', g['wr'])):    # 어깨 선: 홈 선과 같은 방향
            col = find_column(g['c'] + w, USE_EXIST / 2)
            if col:
                for v in col: role[v] = (kind, gi)
                LN.append(dict(kind=kind, gi=gi, verts=col)); stat['exist'] += 1
            else: LN.append(dict(kind=kind, gi=gi, verts=knife(P0 + pn * w, pn, (kind, gi), g['c'] + w)))
        g['pn'] = pn

    # ---- 선 가까이의 잔 점을 선에 붙여 없앤다 ----
    #  같은 높이에서 선 바로 옆(MERGE 안)에 남은 기존 점, 같은 선 위에서 너무 가까운 두 점. 윗면·바닥 경계의 점은 자리를 지킨다
    for rounds in range(4):
        band = band_faces(); bv, TB, GB, inf = boundaries(band); edge_v = TB | GB
        weld = {}; busy = set()
        def join(x, y):                                      # x를 y에 붙인다(둘 다 다른 붙이기에 안 쓰였을 때만)
            if x in busy or y in busy: return
            weld[x] = y; busy.add(x); busy.add(y)
        for v, tag in list(role.items()):
            if not v.is_valid: continue
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in busy or v in busy or near_user(w.co) or w not in bv or (new and foreign(w)): continue
                L = e.calc_length(); dz = abs(w.co.z - v.co.z)
                if w not in role and L < MERGE and dz < 0.035:
                    if w in edge_v and v not in edge_v: join(v, w); role[w] = tag          # 경계의 점은 남기고 선의 점을 그리로
                    else: join(w, v)
                elif role.get(w) == tag and L < SNAP * 1.3:
                    if w in edge_v and v not in edge_v: join(v, w)
                    elif v in edge_v or w.co.z < v.co.z: join(w, v)
        if not weld: break
        for x in weld: role.pop(x, None)
        bmesh.ops.weld_verts(bm, targetmap=weld); stat['merged'] += len(weld)
    for ln in LN: ln['verts'] = [v for v in role if v.is_valid and role[v] == (ln['kind'], ln['gi'])]

    # ---- 점 옮기기 ----
    band = band_faces(); bv, TB, GB, inf = boundaries(band)
    for ln in LN:                                            # 선마다 높이 → s (기존 선은 구불구불하므로)
        vs = sorted((v for v in ln['verts'] if v in bv), key=lambda v: v.co.z)
        zz = np.array([v.co.z for v in vs]); sv = np.array([inf[v]['s'] for v in vs])
        ln['s_at'] = (lambda z, zz=zz, sv=sv: float(np.interp(z, zz, sv))) if len(vs) >= 2 else (lambda z, s=G[ln['gi']]['c']: s)
    order = ['L', 'C', 'R']; LN.sort(key=lambda ln: (ln['gi'], order.index(ln['kind'])))
    if os.environ.get('DEBUG'):
        for ln in LN:
            vs = sorted((v for v in ln['verts']), key=lambda v: -v.co.z)
            print('   선 %s%d:' % (ln['kind'], ln['gi'] + 1), ' '.join('(%sh%.2f u%+.2f s%.2f%s)' % ('' if v in bv else '!', info_of(v)['h'], info_of(v)['u'], info_of(v)['s'], ' T' if v in TB else ' G' if v in GB else '') for v in vs))
    EF_lo = END_FADE * (G[0]['k'] if G else 1.0); EF_hi = END_FADE * (G[-1]['k'] if G else 1.0)      # 양 끝 덩어리가 원래 지형으로 돌아가는 거리(배율만큼 길게)
    fade_lo, fade_hi = EF_lo, EF_hi
    if cfg.get('fade') == 'auto' and G:                      # 새 구간: 벽 선의 끝이나 이웃의 어깨 선을 넘지 않게
        lo_line = G[0]['c'] - G[0]['wl']; hi_line = G[-1]['c'] + G[-1]['wr']
        fade_lo = clamp(min(EF_lo, lo_line - 0.05), 0.2, EF_lo)
        fade_hi = clamp(min(EF_hi, seg.LEN - 0.05 - hi_line), 0.2, EF_hi)
    ctx = dict(fd=1.0)                                       # 방금 계산한 점이 끝 덩어리에서 얼마나 남았나(1 = 다, 0 = 원래 지형)
    def F(a): return smoothstep((a - FOOT[0]) / (FOOT[1] - FOOT[0]))
    def block_val(j, t, a, h):
        b = BL[j]; f = F(a); f += (smoothstep((a - 0.02) / 0.05) - f) * b['crisp']        # 각진 발치: 바닥 바로 위부터 다 나옴
        v = (b['a'] + (b['b'] - b['a']) * t + b['bump'] * 4 * t * (1 - t)) * f
        return v * (1 - (1 - b['tau']) * smoothstep((h - 0.55) / 0.45)) if b['belly'] else v
    def groove_val(i, a, h):
        g = G[i]; return -g['D'] * (smoothstep((a - 0.03) / 0.05) if g['major'] else smoothstep((h - 0.08) / 0.32))
    def plan(s, z, a, h):
        """(벽에 수직으로 옮길 양, 홈 꼭지 낮춤 가중치, 홈 번호, 덩어리 번호, 각진 발치 가중치)"""
        ctx['fd'] = 1.0
        if not LN: return 0.0, 0.0, None, None, 0.0
        pos = [ln['s_at'](z) for ln in LN]; k = bisect.bisect_right(pos, s)
        if k == 0:
            # 이웃이 있으면: 이웃의 어깨 선에서 0, 거기서 END_FADE(또는 내 어깨 선)까지 가면 다 나옴 — 이웃의 끝 덩어리가 사라지는 것과 맞물려 한 면이 된다
            if s_prev: nl = nline(s_prev, z); fd = clamp((s - nl) / min(max(pos[0] - nl, 0.05), EF_lo))
            else: fd = clamp(1 - (pos[0] - s) / fade_lo)
            ctx['fd'] = fd; return block_val(0, 1.0, a, h) * fd, 0.0, None, 0, BL[0]['crisp'] * fd
        if k == len(pos):
            if s_next: nl = nline(s_next, z); fd = clamp((nl - s) / min(max(nl - pos[-1], 0.05), EF_hi))
            else: fd = clamp(1 - (s - pos[-1]) / fade_hi)
            ctx['fd'] = fd; return block_val(nG, 0.0, a, h) * fd, 0.0, None, nG, BL[nG]['crisp'] * fd
        la = LN[k - 1]; t = (s - pos[k - 1]) / max(pos[k] - pos[k - 1], 1e-6); i = la['gi']
        if la['kind'] == 'R': return block_val(i + 1, t, a, h), 0.0, None, i + 1, BL[i + 1]['crisp']
        cL, cR = BL[i]['crisp'], BL[i + 1]['crisp']            # 각진 발치는 홈을 건너 양쪽 덩어리 사이를 고르게 잇는다
        if la['kind'] == 'L':
            vL = block_val(i, 1.0, a, h); vC = groove_val(i, a, h); fr = (s - pos[k - 1]) / max(pos[k + 1] - pos[k - 1], 1e-6)
            return vL + (vC - vL) * t, t, i, None, cL + (cR - cL) * fr
        vC = groove_val(i, a, h); vR = block_val(i + 1, 0.0, a, h); fr = (s - pos[k - 2]) / max(pos[k] - pos[k - 2], 1e-6)
        return vC + (vR - vC) * t, 1 - t, i, None, cL + (cR - cL) * fr
    def by_role(tag, a, h):
        kind, i = tag
        if kind == 'C' or kind == 'T': g = G[i]; return groove_val(i, a, h), 1.0, i, None, BL[i]['crisp'] + (BL[i + 1]['crisp'] - BL[i]['crisp']) * g['wl'] / (g['wl'] + g['wr'])
        if kind == 'L': return block_val(i, 1.0, a, h), 0.0, i, i, BL[i]['crisp']
        return block_val(i + 1, 0.0, a, h), 0.0, i, i + 1, BL[i + 1]['crisp']
    def is_top(s, u, z): return z >= seg.zt(s) - H_TOP and u <= seg.ut(s) + 0.12 and (not new or z <= seg.zt(s) + TOP_ABOVE)
    moved = dict(홈=0, 어깨=0, 면=0, 윗면=0); cand = []; pre = {}
    for v in bm.verts:
        if not seg.inbox(v.co) or near_user(v.co): continue
        s, u = seg.su(v.co)
        if not (S0 - 0.9 < s < S1 + 0.9) or (new and not (0.02 < s < seg.LEN - 0.02)): continue
        if new and (foreign(v) or beyond(s, v.co.z)): continue      # 이웃 구간의 선과 그 너머는 그대로 둔다
        top = is_top(s, u, v.co.z)
        if v in bv or (top and u > seg.ut(s) - max(R_IN, R_OUT) * K(s) - 0.1): cand.append(v); pre[v] = (s, u, v.co.z, top)
    newpos = {}; face_of = {}
    for v in cand:
        s, u, z, top = pre[v]; p3, t3, n3 = seg.at3(s); tag = role.get(v)
        if top:                                              # 윗면의 점: 가장자리에서 멀수록 덜 옮긴다
            d = max(seg.ut(s) - u - 0.03, 0.0); a, h = 9.0, 1.0
            p, dipw, gi, bj, cw = by_role(tag, a, h) if tag else plan(s, seg.zt(s), a, h)
            ks = K(s); w_in, w_out = clamp(1 - d / (R_IN * ks)), clamp(1 - d / (R_OUT * ks)); p *= (w_in if p < 0 else w_out)
            dz = (-G[gi]['dip'] * dipw * w_in if gi is not None else 0.0) + (BL[bj]['lift'] * w_out if bj is not None else 0.0)
            if abs(p) > 1e-4 or abs(dz) > 1e-4: moved['윗면'] += 1
        else:
            a, h = inf[v]['a'], inf[v]['h']
            p, dipw, gi, bj, cw = by_role(tag, a, h) if tag else plan(s, z, a, h)
            if cw > 0 and a < A_CRISP and v not in GB:      # 각진 발치: 둥근 부분의 점을 벽 밑 자리로 당긴다
                p += cw * (seg.u36(s) - u) * (1 - smoothstep((a - (A_CRISP - 0.1)) / 0.1)) * smoothstep((a - 0.015) / 0.035)
            if not tag and bj is not None and 0.2 < h < 0.88: face_of.setdefault(bj, []).append(v); p += rnd.uniform(-FACE_J, FACE_J) * (ctx['fd'] if new else 1.0)      # (새 구간: 끝 덩어리에서는 흩는 양도 함께 줄인다)
            dz = (-G[gi]['dip'] * dipw * smoothstep((h - 0.72) / 0.28) if gi is not None else 0.0) + (BL[bj]['lift'] * smoothstep((h - 0.8) / 0.2) if bj is not None else 0.0)
            if tag and tag[0] == 'C': moved['홈'] += 1
            elif tag: moved['어깨'] += 1
            elif abs(p) > 1e-4: moved['면'] += 1
        co = v.co + n3 * p + UP * dz
        if tag and tag[0] == 'C' and not top and v not in GB: co += t3 * rnd.uniform(-KINK, KINK)
        newpos[v] = co
    for j, vs in face_of.items():                           # 면 가운데 점 하나를 더 당긴다(양 끝 덩어리는 빼고)
        if not (0 < j < nG): continue
        if new: vs = [v for v in vs if 0.3 <= inf[v]['h'] <= 0.7]      # 새 구간: 가운데 높이의 점만(꼭대기 가까운 점을 당기면 그 밑에 처마 같은 그늘이 진다). 없으면 당기지 않는다
        if not vs: continue
        sc_ = (G[j - 1]['c'] + G[j]['c']) / 2; v = min(vs, key=lambda v: abs(pre[v][0] - sc_))
        newpos[v] = newpos[v] + seg.at3(pre[v][0])[2] * BL[j]['peak']; peaks.add(v)
    # 윗면 띠의 면(점을 옮기기 전 기준): 거의 평평하고(꼭대기의 완만한 둥근 면 포함) 모든 점이 윗면 높이 근처이며 하나라도 손댄 범위 안
    def near_top(v):
        s, u = (pre[v][0], pre[v][1]) if v in pre else seg.su(v.co)
        return v.co.z >= seg.zt(s) - 0.12 and u <= seg.ut(s) + 0.25
    def mine_side(v):                                        # 새 구간이 손대도 되는 점(이웃 구간의 선·당긴 점이 아니고, 이웃의 어깨 선 너머도 아님)
        if not new: return True
        s = pre[v][0] if v in pre else seg.su(v.co)[0]
        return not foreign(v) and not beyond(s, v.co.z)
    def my_face(f):                                          # 새 구간: 면의 가운데가 이웃의 어깨 선 너머면 이웃의 면(삼각형을 다시 짜지 않는다)
        c = f.calc_center_median(); return not new or not beyond(seg.su(c)[0], c.z)
    patch = [f for f in bm.faces if seg.inbox(f.calc_center_median()) and f.normal.z > 0.85 and any(v in pre for v in f.verts) and all(near_top(v) for v in f.verts) and my_face(f)]
    old_co = {v: v.co.copy() for v in newpos}
    for v, co in newpos.items(): v.co = co

    # ---- 홈 선을 윗면 안쪽으로 한두 칸 더(K): 옮긴 꼭지에서 뒤쪽으로 점을 만든다 ----
    extra = []; cons = []
    for gi, g in enumerate(G):
        cl = [v for v in LN[gi * 3 + 1]['verts'] if v in pre and pre[v][3]]            # 정렬 뒤 순서: L, C, R
        g['ext'] = []
        if not cl: continue
        vtop = min(cl, key=lambda v: pre[v][1]); n3 = seg.at3(g['c'])[2]; last = vtop; zl = seg.zt(g['c'])
        dists = EXT_MAJOR if g['major'] else EXT_MINOR
        for k, e in enumerate(dists):
            wz = 0.5 if (k == 0 and len(dists) > 1) else 0.0
            e = e * g['k']; co = Vector((vtop.co.x - n3.x * e, vtop.co.y - n3.y * e, zl - g['dip'] * wz))
            extra.append((co, gi, last)); last = len(extra) - 1
    made = retri_top(bm, seg, patch, extra, stat)
    for (co, gi, _), nv in zip(extra, made):
        if nv is not None: role[nv] = ('T', gi); G[gi]['ext'].append(nv)

    # ---- 여러 각 면을 삼각형으로, 뒤집힌 면 세기 ----
    touched = set(v for v in newpos if v.is_valid)
    shifted = {v for v in touched if v in old_co and (v.co - old_co[v]).length > 1e-6} | {v for v in role if v.is_valid} if new else touched      # 새 구간: 실제로 옮긴 점과 선의 점
    faces = [f for f in bm.faces if len(f.verts) > 3 and any(v in shifted for v in f.verts)]      # (이웃 구간에서 이미 합쳐 둔 사각형은 건드리지 않게)
    if new:                                                  # 거의 안 옮긴 사각형(끝 덩어리가 사라지는 곳)은 원래 나뉘던 대각선 그대로 나눈다: 휜 사각형은 대각선이 바뀌면 모양이 달라진다
        calm = [f for f in faces if len(f.verts) == 4 and not any(v in role for v in f.verts) and all(v not in old_co or (v.co - old_co[v]).length < 0.01 for v in f.verts)]
        if calm: bmesh.ops.triangulate(bm, faces=calm, quad_method='FIXED')
        faces = [f for f in faces if f.is_valid and len(f.verts) > 3]
    bmesh.ops.triangulate(bm, faces=faces); bm.normal_update()
    # 접힌 작은 면은 모서리를 돌려 편다(K로 선을 다시 잇는 것과 같음): 가장 긴 모서리부터, 양쪽 삼각형이 모두 바로 서는 경우만
    def ref_of(c):                                           # 면이 바로 섰는지 견줄 방향. 새 구간: 그 자리의 원래 지형이 보던 방향(고개·모퉁이·맞은편 바위에서도 맞다)
        if new and seg.orig_normal is not None: return seg.orig_normal(c)
        return seg.at3(seg.su(c)[0])[2] + UP * 0.6
    def in_wall(c):                                          # 이 벽의 띠와 그 둘레 안에 있는 면만 본다(다른 구간이 만든 면, 맞은편 바위, 모퉁이 너머 벽은 보지 않는다)
        s, u = seg.su(c)
        return 0.02 < s < seg.LEN - 0.02 and seg.ut(s) - 1.0 < u < seg.uf(s) + 0.8 and seg.zf(s) - 0.3 < c.z < seg.zt(s) + 0.35
    def bad(f): return f.is_valid and f.calc_area() > 1e-4 and in_wall(f.calc_center_median()) and f.normal.dot(ref_of(f.calc_center_median())) < -0.15
    def tri_ok(a, b, c):
        n = (b - a).cross(c - a)
        return n.length > 2e-4 and n.normalized().dot(ref_of((a + b + c) / 3)) > 0.02
    def unfold():
        fixed = 0
        for rounds in range(3):
            todo = [f for f in bm.faces if any(v in touched for v in f.verts) and bad(f)]
            if not todo: break
            for f in todo:
                if not bad(f): continue
                for e in sorted(f.edges, key=lambda e: -e.calc_length()):
                    if len(e.link_faces) != 2 or not all(len(lf.verts) == 3 for lf in e.link_faces): continue
                    if line_edge(e): continue                # 홈 선·어깨 선은 돌리지 않는다(선이 끊긴다. 다른 구간의 선도)
                    a, b = e.verts; c = [v for v in e.link_faces[0].verts if v not in e.verts][0]; d = [v for v in e.link_faces[1].verts if v not in e.verts][0]
                    if not all(mine_side(x) for x in (a, b, c, d)): continue      # 새 구간: 이웃 구간의 면은 돌리지 않는다
                    if bm.edges.get((c, d)) is not None: continue
                    # 돌린 뒤의 두 삼각형(감는 방향은 둘 중 바로 서는 쪽으로 본다)
                    ok = (tri_ok(c.co, d.co, a.co) or tri_ok(d.co, c.co, a.co)) and (tri_ok(d.co, c.co, b.co) or tri_ok(c.co, d.co, b.co))
                    if not ok: continue
                    ne = bmesh.utils.edge_rotate(e, True)
                    if ne is not None:
                        bm.normal_update(); fixed += 1
                        for lf in list(ne.link_faces):       # (목록으로 떠 놓고 돈다: 도는 중에 면을 뒤집으면 끝나지 않는다)
                            if lf.normal.dot(ref_of(lf.calc_center_median())) < 0: lf.normal_flip()
                        break
        bm.normal_update(); return fixed
    stat['unfolded'] = unfold()

    def finish():
        """모든 구간의 홈·덩어리를 만든 뒤에 부른다(면 합치기가 다른 구간을 만드는 순서에 영향을 주지 않게): 면 합치기 → 뒤집힌 면 세기 → 선의 자리"""
        nonlocal touched
        # ---- 7) 면 합치기: 거의 한 평면에 놓인 잔 삼각형을 합쳐 큰 면으로 ----
        if MERGE_ANG > 0 and G:
            s_lo = G[0]['c'] - G[0]['wl'] - EF_lo; s_hi = G[-1]['c'] + G[-1]['wr'] + EF_hi
            if s_prev: s_lo = max(s_lo, s_prev['sh'] + 0.02)     # 이웃 구간의 어깨 선은 넘지 않는다(그쪽 선은 그쪽에서 지킨다)
            if s_next: s_hi = min(s_hi, s_next['sh'] - 0.02)
            mine = {v for v in newpos if v.is_valid} | {v for v in role if v.is_valid}
            def region_faces(): return [f for f in bm.faces if all(v in mine for v in f.verts) and s_lo < seg.su(f.calc_center_median())[0] < s_hi]
            region = set(region_faces()); rv = {v for f in region for v in f.verts}; old_pts = [v.co.copy() for v in rv]
            before = (len(region), sum(len(f.verts) - 2 for f in region), len(rv))
            def on_line(e):                                      # 홈 선·어깨 선을 이루는 모서리(지킨다)
                ta, tb = role.get(e.verts[0]), role.get(e.verts[1])
                return bool(ta and tb and ta[1] == tb[1] and (ta[0] == tb[0] or {ta[0], tb[0]} <= {'C', 'T'}))
            # 선 위에 너무 가까이 붙은 두 점은 하나로(짧은 것부터). 손댄 범위의 가장자리에 걸친 점은 그 자리를 지키고, 둘 다 안쪽이면 가운데로
            def in_reg(f): return all(v in mine for v in f.verts) and s_lo < seg.su(f.calc_center_median())[0] < s_hi
            n_short = 0
            for e in sorted([e for e in {e for f in region for e in f.edges} if on_line(e)], key=lambda e: e.calc_length()):
                if not e.is_valid or e.calc_length() >= LINE_SHORT: continue
                a, b = e.verts
                if a in peaks or b in peaks or role[a][0] == 'T' or role[b][0] == 'T': continue
                ia = all(in_reg(lf) for lf in a.link_faces); ib = all(in_reg(lf) for lf in b.link_faces)
                if not ia and not ib: continue
                if len({x.other_vert(a) for x in a.link_edges} & {x.other_vert(b) for x in b.link_edges}) != len(e.link_faces): continue      # 합치면 면이 겹치는 자리
                keep, gone = (a, b) if (ib and not ia) or (ia and ib) else (b, a)
                if ia and ib: keep.co = (a.co + b.co) / 2
                bmesh.ops.weld_verts(bm, targetmap={gone: keep}); n_short += 1
            if n_short: bm.normal_update(); mine = {v for v in mine if v.is_valid}; region = set(region_faces()); rv = {v for f in region for v in f.verts}
            opk = set().union(*[pk for _, pk in others()]) if others() else set()      # 다른 구간이 당겨 놓은 점
            edges = [e for e in {e for f in region for e in f.edges} if len(e.link_faces) == 2 and all(lf in region for lf in e.link_faces)
                     and not line_edge(e) and e.verts[0] not in peaks and e.verts[1] not in peaks and e.verts[0] not in opk and e.verts[1] not in opk]
            verts = [v for v in rv if all(lf in region for lf in v.link_faces) and v not in peaks and role.get(v, ('-',))[0] != 'T' and not foreign(v)]
            bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(MERGE_ANG), use_dissolve_boundaries=False, verts=verts, edges=edges, delimit=set())
            bm.normal_update(); mine = {v for v in mine if v.is_valid}
            # 합쳐서 생긴 여러 각 면은 삼각형으로 나눈 뒤, 평평하고 네모에 가까운 둘은 사각형으로 둔다(원래 지형도 삼각형 + 사각형). 접힌 사각형은 삼각형 둘로
            for f in [f for f in bm.faces if len(f.verts) > 4 and all(v in mine for v in f.verts)]:
                r = bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='BEAUTY')
                bmesh.ops.join_triangles(bm, faces=r['faces'], angle_face_threshold=math.radians(QUAD_ANG), angle_shape_threshold=math.radians(QUAD_SHAPE))
            bent = []
            for f in bm.faces:
                if len(f.verts) != 4 or not all(v in mine for v in f.verts): continue
                if new and not in_reg(f): continue           # 새 구간: 합친 범위 밖의 원래 사각형은 그대로 둔다(대각선이 바뀌면 모양이 달라진다)
                a, b, c, d = [v.co for v in f.verts]; n1 = (b - a).cross(c - a); n2 = (c - a).cross(d - a)
                if n1.length < 1e-9 or n2.length < 1e-9 or n1.angle(n2) > math.radians(QUAD_ANG): bent.append(f)
            if bent: bmesh.ops.triangulate(bm, faces=bent, quad_method='BEAUTY')
            bm.normal_update(); touched = set(mine); stat['unfolded'] += unfold()
            after = region_faces(); bvh1 = BVHTree.FromBMesh(bm); dev = np.array([bvh1.find_nearest(p)[3] for p in old_pts])
            stat['merge'] = dict(before=before, after=(len(after), sum(len(f.verts) - 2 for f in after), len({v for f in after for v in f.verts})),
                                 dev=(float(dev.mean()) * 100, float(np.percentile(dev, 95)) * 100, float(dev.max()) * 100),
                                 bad=(sum(1 for f in after if f.calc_area() < 1e-6), sum(1 for e in {e for f in after for e in f.edges} if len(e.link_faces) != 2)), short=n_short)
        flips = 0
        for f in bm.faces:
            if not any(v in touched for v in f.verts): continue
            c = f.calc_center_median(); s, u = seg.su(c); n3 = seg.at3(s)[2]
            if not in_wall(c): continue
            if f.normal.dot(ref_of(c) if new else n3 + UP * 0.6) < -0.15 and f.calc_area() > 1e-4: 
                flips += 1
                if os.environ.get('DEBUG'): print('   뒤집힌 면: s=%.2f u=%.2f z=%.2f 넓이 %.4f 법선 (바깥 %.2f, 위 %.2f)' % (s, u, c.z, f.calc_area(), f.normal.dot(n3), f.normal.z), [(round(seg.su(v.co)[0], 2), round(seg.su(v.co)[1], 2), round(v.co.z, 2), role.get(v, ('-',))[0]) for v in f.verts])
        # ---- 선의 자리 기록(그림·나중 채색용): 선마다 아래에서 위로 이어지는 점 ----
        lines = []
        for gi in range(nG):
            for kind in 'LCR':
                vs = [v for v, t in role.items() if v.is_valid and t[1] == gi and (t[0] == kind or (kind == 'C' and t[0] == 'T'))]
                if len(vs) < 2: continue
                cur = min(vs, key=lambda v: v.co.z); left = set(vs) - {cur}; path = [cur]; link = []
                while left:
                    nb = [e.other_vert(cur) for e in cur.link_edges if e.other_vert(cur) in left]
                    cur = min(nb or left, key=lambda v, c=cur: (v.co - c.co).length); left.discard(cur); path.append(cur); link.append(bool(nb))
                lines.append(dict(seg=cfg['name'], kind='groove' if kind == 'C' else 'shoulder', groove=gi + 1, verts=path, link=link))
        if os.environ.get('DEBUG'):
            for ln in lines:
                for k, ok in enumerate(ln['link']):
                    if not ok: a, b = ln['verts'][k], ln['verts'][k + 1]; print('   끊긴 선(%s %s 홈 %d): (s %.2f u %.2f z %.2f %s) – (s %.2f u %.2f z %.2f %s)' % (cfg['name'], ln['kind'], ln['groove'], *seg.su(a.co), a.co.z, role.get(a), *seg.su(b.co), b.co.z, role.get(b)))
        return dict(flips=flips, lines=lines, touched={v for v in touched if v.is_valid})
    return dict(G=G, BL=BL, stat=stat, moved=moved, finish=finish, role=role)

def retri_top(bm, seg, patch, extra, stat):
    """윗면 띠의 삼각형을 다시 짠다(점은 그대로). extra = [(자리, 홈 번호, 이어질 점 또는 앞 extra 번호)] 새 점도 넣는다.
    돌려주는 값: extra마다 만든 점(못 만들면 None)"""
    faces = [f for f in patch if f.is_valid]; made = [None] * len(extra)
    if not faces: return made
    fset = set(faces); mat = faces[0].material_index; smooth = faces[0].smooth
    verts = list({v for f in faces for v in f.verts}); vi = {v: i for i, v in enumerate(verts)}
    bed = {}
    for f in faces:
        for e in f.edges:
            if sum(1 for lf in e.link_faces if lf in fset) == 1: bed[e] = True
    bed = list(bed)
    # 경계 고리(짝수-홀수 규칙으로 안팎을 가린다)
    def next_be(cur, e):                                     # 점 cur에서 면을 따라 돌아 다음 경계 모서리로(한 점에서 두 고리가 맞닿아도 섞이지 않는다)
        f = [lf for lf in e.link_faces if lf in fset][0]
        for _ in range(64):
            e2 = [x for x in f.edges if cur in x.verts and x is not e][0]
            ins = [lf for lf in e2.link_faces if lf in fset]
            if len(ins) != 2: return e2
            f = ins[0] if ins[1] is f else ins[1]; e = e2
        return None
    used = set(); rings = []; bset = set(bed)
    for e0 in bed:
        if e0 in used: continue
        a, b = e0.verts; loop = [a]; cur = b; e = e0; used.add(e0); ok = False
        for _ in range(len(bed) + 2):
            loop.append(cur); e = next_be(cur, e)
            if e is None or e not in bset: break
            if e is e0: ok = True; break
            if e in used: break
            used.add(e); cur = e.other_vert(cur)
        if ok and len(loop) >= 3:
            poly = Polygon([(v.co.x, v.co.y) for v in loop])
            if poly.area > 1e-6: rings.append(poly if poly.is_valid else poly.buffer(0))
    def inside(x, y):
        pt = Point(x, y); return sum(1 for r in rings if r.contains(pt)) % 2 == 1
    pts = [Vector((v.co.x, v.co.y)) for v in verts]; cons = [(vi[e.verts[0]], vi[e.verts[1]]) for e in bed]
    ex_idx = {}; reuse = {}                                  # 새로 만들 점 / 바로 옆에 이미 있어서 그대로 쓰는 점
    for k, (co, gi, prev) in enumerate(extra):               # 윗면 안에 들어오는 새 점만
        pidx = vi.get(prev) if not isinstance(prev, int) else ex_idx.get(prev, reuse.get(prev))
        dbg = (lambda why: print('   윗면으로 잇지 못함(%s 홈 %d, %d번째 칸): %s' % (seg.name, gi + 1, 1 if not isinstance(prev, int) else 2, why))) if os.environ.get('DEBUG') else (lambda why: None)
        if pidx is None: dbg('이어질 점이 윗면 띠에 없음' if not isinstance(prev, int) else '앞 칸이 없음'); continue
        if not inside(co.x, co.y): dbg('자리가 윗면 띠 밖(선반이 좁음)'); continue
        a2 = pts[pidx]; d2 = Vector((co.x, co.y)) - a2; ln_ = LineString([tuple(a2 + d2 * 0.03), (co.x, co.y)])
        if any(r.boundary.intersects(ln_) for r in rings): dbg('가는 길이 윗면 띠의 경계를 넘음'); continue      # 띠의 경계를 넘어가면 만들지 않는다
        near = min(range(len(pts)), key=lambda i: (Vector((co.x, co.y)) - pts[i]).length)
        if (Vector((co.x, co.y)) - pts[near]).length < 0.05:    # 바로 옆에 이미 점이 있으면 새로 자르지 않고 그 점으로 잇는다(선이 있으면 그대로 쓴다)
            if near < len(verts) and near != pidx and (min(pidx, near), max(pidx, near)) not in {(min(a, b), max(a, b)) for a, b in cons[len(bed):]}:
                reuse[k] = near; cons.append((pidx, near))
            else: dbg('다른 점과 5cm 안')
            continue
        ex_idx[k] = len(pts); pts.append(Vector((co.x, co.y))); cons.append((pidx, ex_idx[k]))
    out = delaunay_2d_cdt(pts, cons, [], 0, 1e-5)
    oc, oe, of, ov = out[0], out[1], out[2], out[3]
    if len(oc) != len(pts) or any(len(o) != 1 for o in ov):  # 선이 서로 엇갈려 새 점이 생겼으면 손대지 않는다
        if os.environ.get('DEBUG'):
            print('   윗면 다시 짜기 실패(%s): 점 %d → %d | 한 자리에 겹친 점 %d곳, 새로 생긴 점 %d개 | 면 %d, 경계 고리 %d' % (seg.name, len(pts), len(oc), sum(1 for o in ov if len(o) > 1), sum(1 for o in ov if len(o) == 0), len(faces), len(rings)))
            for i, o in enumerate(ov):
                if len(o) != 1: q = oc[i]; print('      (%.2f, %.2f) s=%.2f u=%.2f 원래 점 %s' % (q.x, q.y, *seg.su(Vector((q.x, q.y, 0))), [round(verts[j].co.z, 2) if j < len(verts) else 'T' for j in o]))
        stat['retri_fail'] = stat.get('retri_fail', 0) + 1; return made
    back = [o[0] for o in ov]
    tris = []
    for tri in of:
        ids = [back[i] for i in tri]; c = sum((pts[i] for i in ids), Vector((0, 0))) / 3
        if inside(c.x, c.y): tris.append(ids)
    cnt = {}
    for ids in tris:
        for a, b in ((ids[0], ids[1]), (ids[1], ids[2]), (ids[2], ids[0])): cnt[(min(a, b), max(a, b))] = cnt.get((min(a, b), max(a, b)), 0) + 1
    if any(cnt.get((min(a, b), max(a, b)), 0) != 1 for a, b in cons[:len(bed)]):          # 경계가 딱 맞게 메워지지 않으면 손대지 않는다
        if os.environ.get('DEBUG'):
            print('   윗면 다시 짜기 실패(%s): 경계 모서리 %d개 중 한 번만 쓰이지 않은 것 %d개 | 면 %d, 경계 고리 %d' % (seg.name, len(bed), sum(1 for a, b in cons[:len(bed)] if cnt.get((min(a, b), max(a, b)), 0) != 1), len(faces), len(rings)))
            for a, b in cons[:len(bed)]:
                n_ = cnt.get((min(a, b), max(a, b)), 0)
                if n_ != 1: m_ = (pts[a] + pts[b]) / 2; print('      쓰인 횟수 %d: (%.2f, %.2f) s=%.2f u=%.2f z=%.2f~%.2f' % (n_, m_.x, m_.y, *seg.su(Vector((m_.x, m_.y, 0))), verts[a].co.z, verts[b].co.z))
        stat['retri_fail'] = stat.get('retri_fail', 0) + 1; return made
    old_edges = list({e for f in faces for e in f.edges})
    bmesh.ops.delete(bm, geom=faces, context='FACES_ONLY')
    allv = list(verts)
    for k, (co, gi, prev) in enumerate(extra):
        if k in ex_idx: nv = bm.verts.new(co); made[k] = nv; allv.append(nv)
        elif k in reuse: made[k] = verts[reuse[k]]
    for ids in tris:
        vs = [allv[i] for i in ids]
        a, b, c = vs[0].co, vs[1].co, vs[2].co
        if (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0: vs.reverse()
        try: f = bm.faces.new(vs); f.material_index = mat; f.smooth = smooth
        except ValueError: pass
    wire = [e for e in old_edges if e.is_valid and not e.link_faces]
    if wire: bmesh.ops.delete(bm, geom=wire, context='EDGES')
    loose = [v for v in verts if v.is_valid and not v.link_edges]
    if loose: bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.normal_update(); stat['retri'] = len(tris)
    return made

def render(sc, views, only=None):
    """구간마다 게임 각도(zoom)와 바로 위(top) 그림. only = 찍을 구간 이름들('user' = 사용자가 직접 만든 벽)"""
    cam = sc.camera; sc.cycles.samples = 48
    fwd = Vector((0, math.sin(math.radians(60)), -math.cos(math.radians(60))))
    def shot(name, loc, scale, rot=None):
        old = cam.rotation_euler.copy()
        if rot: cam.rotation_euler = rot
        cam.location = loc; cam.data.ortho_scale = scale
        sc.render.filepath = os.path.join(ART, name); bpy.ops.render.render(write_still=True); cam.rotation_euler = old
    names = []
    for name, mid, zc in views:
        if only and name not in only: continue
        shot('%s_%s_zoom_raw.png' % (OUT, name), Vector((mid.x, mid.y, zc)) - fwd * 120, 6.0)
        shot('%s_%s_top_raw.png' % (OUT, name), Vector((mid.x, mid.y, 60)), 6.0, rot=(0, 0, 0)); names.append(name)
    if not only or 'user' in only:
        shot('%s_user_zoom_raw.png' % OUT, Vector((-4.3, 3.0, 1.5)) - fwd * 120, 6.0)          # 사용자가 직접 만든 벽(같은 크기·같은 각도, 비교용)
        shot('%s_user_top_raw.png' % OUT, Vector((-4.3, 3.0, 60)), 6.0, rot=(0, 0, 0)); names.append('user')
    from PIL import Image                                    # 56색·3배(게임 화면 느낌): _raw.png → .png
    for name in names:
        for kind in ('zoom', 'top'):
            im = Image.open(os.path.join(ART, '%s_%s_%s_raw.png' % (OUT, name, kind))).convert('RGB')
            im.quantize(56, dither=Image.Dither.NONE).convert('RGB').resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(ART, '%s_%s_%s.png' % (OUT, name, kind)))

if __name__ == '__main__':
    if os.environ.get('RENDER_ONLY'):                        # 저장해 둔 결과로 그림만 다시 찍는다(SEG=구간,구간 / user)
        bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, OUT + '.blend'))
        render(bpy.context.scene, [(n, Vector(m), z) for n, m, z in json.load(open(os.path.join(ART, OUT + '_views.json')))], ONLY.split(',') if ONLY else None)
        sys.exit(0)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'beach_v1.blend'))
    ORIG = [v.co.copy() for v in bpy.data.objects['Island'].data.vertices]
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, 'user_groove_example2.blend'))
    sc = bpy.context.scene; isl = bpy.data.objects['Island']; me = isl.data
    bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
    def ground(x, y):
        h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
        return h[0].z if h[0] is not None else 0.0
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.normal_update()
    user_pts = [v.co.copy() for v in bm.verts if v.index >= len(ORIG) or (v.co - ORIG[v.index]).length > 0.002]
    U = np.array([(p.x, p.y) for p in user_pts])
    def near_user(p): return bool((((U[:, 0] - p.x) ** 2 + (U[:, 1] - p.y) ** 2) < KEEP_AWAY ** 2).any())
    print('사용자가 손댄 점', len(user_pts), '(그 둘레 %.1f m는 그대로)' % KEEP_AWAY)
    nf0 = len(bm.faces); views = []; lines = []; done = []; all_touched = set()
    # 순서: 1) 모든 구간의 홈·덩어리를 먼저 만든다(이미 만든 두 구간이 맨 앞 → 8차와 같은 모양. 새 구간은 이웃의 어깨 선과 그 너머를 건드리지 않는다)
    #       2) 그 뒤에 구간마다 마무리(면 합치기). 합친 뒤의 성긴 면 위에 새 홈을 내면 모양을 잡을 점이 모자라 접히므로 합치기는 맨 나중에 한다
    for cfg in SEGS:
        if ONLY and cfg['name'] not in ONLY.split(','): continue
        seg = Seg(cfg, ground); seg.orig_normal = lambda c: bvh.find_nearest(c)[1]
        for key, pick in (('prev', max), ('next', min)):     # 이웃 구간의 가장 가까운 홈을 이 구간의 벽 선 위 자리로 옮겨 적는다
            nb = [d for d in done if d[0]['name'] == cfg.get(key)]
            if not nb or not nb[0][2]['G']: continue
            ncfg, nseg, nres = nb[0]; i = pick(range(len(nres['G'])), key=lambda i: nres['G'][i]['c']); g = nres['G'][i]
            sh = g['c'] + g['wr'] if key == 'prev' else g['c'] - g['wl']
            def to_s(sn): q = nseg.at3(sn)[0]; return seg.ls.project(Point(q.x, q.y))
            bl = sorted((v for v, t in nres['role'].items() if v.is_valid and t == ('R' if key == 'prev' else 'L', i)), key=lambda v: v.co.z)      # 이웃의 그 어깨 선(지금 자리)
            cfg['_' + key] = dict(c=to_s(g['c']), sh=to_s(sh), zz=np.array([v.co.z for v in bl]), ss=np.array([seg.su(v.co)[0] for v in bl]))
        done.append((cfg, seg, carve(bm, seg, near_user)))
    for cfg, seg, res in done:
        res.update(res['finish']()); lines += res['lines']; all_touched |= res['touched']
        gs = [g['c'] for g in res['G']]; rng = (seg.S > (gs[0] if gs else cfg['S0']) - 0.5) & (seg.S < (gs[-1] if gs else cfg['S1']) + 0.5); hh = (seg.ZT - seg.ZF)[rng]
        print('\n[%s] 벽 선 %.1f m 중 홈을 낸 곳 %.1f ~ %.1f | 그곳의 벽 높이 %.2f ~ %.2f m%s' % (cfg['name'], seg.LEN, gs[0] if gs else 0, gs[-1] if gs else 0, float(hh.min()), float(hh.max()),
              ''.join(' | 이웃 %s의 홈 s=%.2f(어깨 %.2f)' % (cfg[k], cfg['_' + k]['c'], cfg['_' + k]['sh']) for k in ('prev', 'next') if cfg.get('_' + k))))
        for i, g in enumerate(res['G']):
            print('  홈 %d: s=%.2f %s 깊이 %.2f 어깨 왼 %.2f / 오른 %.2f 꼭지 낮춤 %.2f 윗면으로 %d칸 (%s)' % (i + 1, g['c'], '큰' if g['major'] else '작은', g['D'], g['wl'], g['wr'], g['dip'], len(g.get('ext') or []), g['how']))
            if os.environ.get('DEBUG'): q = seg.at3(g['c'])[0]; print('     자리 x=%.2f y=%.2f' % (q.x, q.y))
        print('  덩어리(왼끝→오른끝 나옴, 종류):', ['%.2f→%.2f%s%s' % (b['a'], b['b'], ' 위는 들어감' if b['belly'] else '', ' 큼' if b['big'] else '') for b in res['BL']])
        st = res['stat']
        print('  선: 기존 세로 선 %d줄, 나이프 %d줄 | 기존 점에 붙임 %d, 잔 점 없앰 %d | 윗면 삼각형 다시 짬 %s | 접힌 면 폄 %d | 옮긴 점 %s | 뒤집힌 면 %d' % (st['exist'], st['knife'], st['snapped'], st['merged'], st.get('retri', '실패'), st.get('unfolded', 0), res['moved'], res['flips']))
        if st.get('merge'):
            m = st['merge']
            print('  면 합치기(%.0f° 미만): 면 %d → %d개(삼각형으로 세면 %d → %d), 점 %d → %d | 모양이 달라진 정도: 평균 %.1f cm, 대부분(95%%) %.1f cm 안, 가장 큰 곳 %.1f cm | 선 위에 붙어 있던 점 %d쌍을 하나로 | 넓이 없는 면 %d, 이웃이 둘이 아닌 모서리 %d' % (MERGE_ANG, m['before'][0], m['after'][0], m['before'][1], m['after'][1], m['before'][2], m['after'][2], *m['dev'], m['short'], *m['bad']))
        print('  선이 이어진 정도: 홈 선·어깨 선 %d줄 중 끊긴 곳 %d' % (len(res['lines']), sum(1 for ln in res['lines'] for ok in ln['link'] if not ok)))
        mid = seg.at3((gs[0] + gs[-1]) / 2)[0] if gs else seg.at3(seg.LEN / 2)[0]
        views.append((cfg['name'], mid, float(np.mean(seg.ZF + seg.ZT if 'cell' in cfg else (seg.ZF + seg.ZT)[rng]) / 2)))      # 이미 만든 두 구간은 8차와 같은 화면
    # 따로 하는 점검(구간과 상관없이): 손댄 곳의 면 가운데, 그 자리의 원래 지형과 방향이 반대인 면 = 접히거나 뒤집힌 면
    bm.normal_update(); all_touched = {v for v in all_touched if v.is_valid}; opp = []
    for f in bm.faces:
        if f.calc_area() < 1e-4 or not any(v in all_touched for v in f.verts): continue
        c = f.calc_center_median(); hit = bvh.find_nearest(c)
        if hit[0] is not None and hit[3] < 0.6 and f.normal.dot(hit[1]) < -0.3: opp.append((round(c.x, 2), round(c.y, 2), round(c.z, 2), round(f.calc_area(), 4)))
    print('\n원래 지형과 방향이 반대인 면(접힌 면):', len(opp), opp[:12] if opp else '')
    print('면', nf0, '→', len(bm.faces))
    # 선의 점을 점 묶음(홈 선 / 어깨 선)으로 남기고, 자리를 json으로 적는다
    bm.verts.index_update(); grp = {'홈 선': set(), '어깨 선': set()}; rec = []
    for ln in lines:
        vs = ln['verts']                                     # link[k] = k번째와 k+1번째 점이 모서리로 이어져 있나
        grp['홈 선' if ln['kind'] == 'groove' else '어깨 선'].update(v.index for v in vs if v.is_valid)
        rec.append(dict(seg=ln['seg'], kind=ln['kind'], groove=ln['groove'], pts=[[round(c, 4) for c in v.co] if v.is_valid else None for v in vs], link=ln['link']))
    bm.to_mesh(me); bm.free(); me.update()
    for name, ids in grp.items():
        vg = isl.vertex_groups.get(name) or isl.vertex_groups.new(name=name); vg.add(sorted(ids), 1.0, 'REPLACE')
    with open(os.path.join(ART, OUT + '_lines.json'), 'w') as f: json.dump(rec, f, ensure_ascii=False)
    with open(os.path.join(ART, OUT + '_views.json'), 'w') as f: json.dump([(n, list(m), z) for n, m, z in views], f)      # 그림을 찍는 자리(RENDER_ONLY용)

    surface_rule.apply(isl)
    KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True; o.hide_viewport = True
    if not os.environ.get('NO_RENDER'): render(sc, views)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, OUT + '.blend'))
