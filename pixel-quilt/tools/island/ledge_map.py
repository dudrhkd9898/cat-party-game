# 냥봉섬: 해변 뒤 첫 선반 벽 지도 (2026-12-10)
#  벽이 지나는 줄(땅 높이 1.5m 등고선)을 위에서 본 그림에 겹쳐서,
#  사용자가 직접 만든 구간(파랑) · 8차까지 스크립트로 만든 구간(빨강) · 이번(9차)에 만든 구간(보라) · 아직 안 만든 구간(주황 + 이름표)을 표시한다.
#  다음에 어느 벽을 만들지 사용자와 고를 때 쓴다.
#  이번에 만든 구간은 <파일>_lines.json의 홈 선·어깨 선 자리에서 찾는다(선에서 NEAR 안의 벽 줄 = 만든 곳). 구간 이름은 NEW.
#  벽을 더 만들면 NEW에 구간 이름을 더하고(지난 것은 DONE으로 옮기고), 남은 곳의 이름표(TODO·EXTRA)를 고쳐 다시 그린다.
# 실행: python3 ledge_map.py [파일.blend] → art/island/first_ledge_map.jpg (기본 파일 = groove_fold_v8.blend)
import bpy, json, math, os, sys
import numpy as np
from contourpy import contour_generator
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, '..', '..', '..', 'art', 'island')
args = [a for a in sys.argv[1:] if not a.startswith('-')]
SRC = args[0] if args else os.path.join(ART, 'groove_fold_v8.blend')
OUT = os.path.join(ART, 'first_ledge_map.jpg')

CX, CY, SCALE, W, H = -2.5, 7.0, 34.0, 1280, 960            # 그림 가운데(x, y), 가로 폭(m), 그림 크기
LEVEL = 1.5                                                  # 첫 선반 벽의 가운데 높이
CROP = (250, 760)                                            # 그림에서 쓸 세로 범위
# 가장 긴 줄(해변 뒤 벽) 위에서 x 범위로 나눈 구간: (이름, 조건, 이름표 자리)
USER = lambda x, y: -7.9 < x < -0.9                          # 사용자가 직접 만든 벽
DONE = lambda x, y: (-13.6 <= x <= -7.9) or (2.9 <= x <= 8.35)     # 8차까지 스크립트로 만든 벽(left, east)
NEW = ('ga1', 'ga2', 'na', 'da'); NEAR = 0.9                 # 이번에 만든 구간(선에서 이만큼 안의 벽 줄을 만든 곳으로 본다)
ZONE = lambda x, y: x < -13.6 or (0.3 < x < 2.9 and y < 5.5) or x > 8.35      # 지난 지도의 가·나·다(이 안에서 이번에 만든 곳과 남은 곳을 가린다)
TODO = [('마', (-16.9, 11.9)),                               # 가 안의 높은 모퉁이 절벽(2.2~3m)
        ('바', (13.6, 7.6))]                                 # 다 뒤쪽의 높은 절벽(2.6m → 5.6m)과 그 끝
EXTRA = [('라', lambda x, y: x > 8.0 and 1.2 < y < 4.5, (12.6, 1.3))]   # 다른 줄: 오른쪽 아래 바위 턱
COL_USER, COL_DONE, COL_NEW, COL_TODO = (50, 110, 255), (235, 60, 50), (214, 80, 235), (255, 150, 40)
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; FR = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def font(sz, bold=True): return ImageFont.truetype(FB if bold else FR, sz, index=1)

# ---- 위에서 본 그림 ----
bpy.ops.wm.open_mainfile(filepath=SRC)
sc = bpy.context.scene; isl = bpy.data.objects['Island']
KEEP = {'Island', 'Sea', 'Waterfall', 'FaceHoles', 'Stone'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in KEEP: o.hide_render = True
cam = sc.camera; cam.data.type = 'ORTHO'; cam.data.ortho_scale = SCALE; cam.location = (CX, CY, 60); cam.rotation_euler = (0, 0, 0)
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.cycles.samples = 24
tmp = os.path.join(bpy.app.tempdir, 'ledge_map_top.png'); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)

# ---- 벽이 지나는 줄 ----
bvh = BVHTree.FromObject(isl, bpy.context.evaluated_depsgraph_get())
xs = np.arange(CX - SCALE / 2, CX + SCALE / 2, 0.1); ys = np.arange(CY - SCALE * H / W / 2, CY + SCALE * H / W / 2, 0.1)
Z = np.full((len(ys), len(xs)), -1.0)
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
        if h[0] is not None: Z[j, i] = h[0].z
lines = [ln for ln in contour_generator(xs, ys, Z).lines(LEVEL) if len(ln) > 40]
def length(ln): return sum(math.dist(p, q) for p, q in zip(ln[:-1], ln[1:]))
mainl = max([ln for ln in lines if any(USER(x, y) and 1.5 < y < 5.0 for x, y in ln)], key=length)     # 사용자 벽을 지나는 가장 긴 줄

# ---- 그리기 ----
def px(x, y): return (W / 2 + (x - CX) / SCALE * W, H / 2 - (y - CY) / SCALE * W)
im = Image.open(tmp).convert('RGB'); d = ImageDraw.Draw(im)
def draw_on(ln, cond, col):
    n = 0.0; cur = []
    for x, y in list(ln) + [(None, None)]:
        if x is not None and cond(x, y): cur.append((x, y)); continue
        if len(cur) > 3: d.line([px(*p) for p in cur], fill=col, width=7, joint='curve'); n += length(cur)
        cur = []
    return n
def label(xy, t):
    X, Y = px(*xy); r = 22; d.ellipse((X - r, Y - r, X + r, Y + r), fill=(30, 26, 34), outline=COL_TODO, width=3)
    bb = d.textbbox((0, 0), t, font=font(26)); d.text((X - (bb[2] - bb[0]) / 2 - bb[0], Y - (bb[3] - bb[1]) / 2 - bb[1]), t, font=font(26), fill=(255, 255, 255))
report = {}
rec = json.load(open(SRC.replace('.blend', '_lines.json')))
newp = np.array([p[:2] for ln in rec if ln['seg'] in NEW for p in ln['pts'] if p is not None])
def is_new(x, y): return ZONE(x, y) and bool((((newp[:, 0] - x) ** 2 + (newp[:, 1] - y) ** 2) < NEAR ** 2).any())
report['남은 곳'] = draw_on(mainl, lambda x, y: ZONE(x, y) and not is_new(x, y), COL_TODO)
for name, cond, at in EXTRA: report[name] = sum(draw_on(ln, cond, COL_TODO) for ln in lines if ln is not mainl)
report['8차까지'] = draw_on(mainl, DONE, COL_DONE); report['사용자'] = draw_on(mainl, USER, COL_USER)
report['이번'] = draw_on(mainl, is_new, COL_NEW)
for name, at in TODO: label(at, name)
for name, cond, at in EXTRA: label(at, name)
print('줄 길이(m, 그림 안에서. 홈을 판 곳은 구불구불해서 더 길게 나옴):', {k: round(v, 1) for k, v in report.items()})
im = im.crop((0, CROP[0], W, CROP[1])); im = im.resize((1080, round(im.height * 1080 / im.width)), Image.LANCZOS)
bar = Image.new('RGB', (1080, 112), (34, 30, 38)); b = ImageDraw.Draw(bar)
b.text((22, 8), '해변 뒤 첫 선반 벽 · 위에서 본 지도', font=font(30), fill=(255, 244, 214))
b.text((22, 48), '파랑 = 직접 만드신 벽 · 빨강 = 8차까지 만든 두 구간 · 보라 = 이번에 만든 곳', font=font(21, False), fill=(205, 196, 210))
b.text((22, 76), '주황 = 아직 안 만든 곳(%s)' % ' · '.join([n for n, _ in TODO] + [n for n, _, _ in EXTRA]), font=font(21, False), fill=(205, 196, 210))
out = Image.new('RGB', (1080, bar.height + im.height)); out.paste(bar, (0, 0)); out.paste(im, (0, bar.height))
out.save(OUT, quality=88, optimize=True); print('그림', os.path.basename(OUT), out.size)
