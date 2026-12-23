# 만든 모델을 그림의 다섯 방향에서 찍어 나란히 놓고, 윤곽이 얼마나 겹치는지 잼. 실행: python3 compare.py ghost|shark <그림> <결과.png>
import sys, os, math, numpy as np, bpy, cv2
name, sheet, out = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, '..', '..', '..', 'art', 'creatures', name + '.blend'); im = cv2.imread(sheet)
# 방향: (그림에서 칸, 카메라 방향, 위 방향)
SX = 1; AR = {'ghost': 52000, 'shark': 31000, 'bulldog': 56000}[name]
VIEW = {'ghost': [('front', (25, 290), (0, -1, 0), (0, 0, 1)), ('back', (300, 555), (0, 1, 0), (0, 0, 1)), ('side', (565, 790), (SX, 0, 0), (0, 0, 1)), ('top', (795, 1055), (0, -.35, 1), (0, 1, 0)), ('bottom', (1060, 1320), (0, -.45, -1), (0, -1, 0))],
        'bulldog': [('front', (20, 295), (0, -1, 0), (0, 0, 1)), ('back', (295, 568), (0, 1, 0), (0, 0, 1)), ('side', (575, 800), (1, 0, 0), (0, 0, 1)), ('top', (790, 1062), (0, -.20, 1), (0, 1, 0)), ('bottom', (1062, 1330), (0, -.50, -1), (0, -1, 0))],
        'shark': [('front', (30, 265), (0, -1, 0), (0, 0, 1)), ('back', (265, 500), (0, 1, 0), (0, 0, 1)), ('side', (500, 850), (SX, 0, 0), (0, 0, 1)), ('top', (850, 1080), (0, 0, 1), (0, -1, 0)), ('bottom', (1085, 1315), (0, 0, -1), (0, -1, 0))]}[name]
DIST = {'ghost': 2.6, 'shark': 3.6, 'bulldog': 3.4}[name]; Y1 = {'ghost': 530, 'shark': 585, 'bulldog': 585}[name]
bpy.ops.wm.open_mainfile(filepath=B); S = bpy.context.scene; obs = [o for o in S.objects if o.type == 'MESH']; V = np.concatenate([np.array([(o.matrix_world @ q.co)[:] for q in o.data.vertices]) for o in obs]); C = (V.min(0) + V.max(0)) / 2; R = np.linalg.norm(V - C, axis=1).max()
S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SPP', 24)); S.cycles.use_denoising = True; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .62
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 36 * DIST / 1.32; N = 420; S.render.resolution_x = S.render.resolution_y = N; from mathutils import Vector, Matrix
key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); S.collection.objects.link(key); key.data.size = 3
rows = []; tot = []
for tag, (x0, x1), d, up in VIEW:
    d = Vector(d).normalized(); up = Vector(up); z = d; x = up.cross(z).normalized(); y = z.cross(x); cam.matrix_world = Matrix.Translation(Vector(C) + d * DIST) @ Matrix((x, y, z)).transposed().to_4x4()
    k = (d * 1.2 + y * 1.5 - x * 1.0).normalized(); key.location = Vector(C) + k * 3; key.rotation_euler = k.to_track_quat('Z', 'Y').to_euler(); key.data.energy = 42; S.render.filepath = '/tmp/gs/r.png'; S.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
    r = cv2.imread('/tmp/gs/r.png', -1).astype(float); a = r[..., 3:] / 255; M = r[..., 3] > 127; pic = r[..., :3] * a + 252 * (1 - a)
    s = im[200:Y1, x0:x1].astype(int); bg = np.median(im[:40].reshape(-1, 3), 0); m = (np.abs(s - bg).max(2) > 14).astype('u1'); n, lb, st, _ = cv2.connectedComponentsWithStats(m); m = lb == 1 + st[1:, 4].argmax(); m = cv2.morphologyEx(m.astype('u1'), cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')).astype(bool)
    box = lambda m: (lambda ys, xs: (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))(*np.where(m)); a0, a1, b0, b1 = box(m); c0, c1, e0, e1 = box(M); H = 400; HW = {'ghost': 400, 'shark': 500, 'bulldog': 420}[name]
    # 두 그림을 같은 배율로(넓이 기준) 맞춰 겹침
    ka = math.sqrt(AR / m.sum()); kb = math.sqrt(AR / M.sum())
    def fit(I, k, cx, cy, bgc): T = np.float32([[k, 0, HW / 2 - k * cx], [0, k, H / 2 - k * cy]]); return cv2.warpAffine(I, T, (HW, H), flags=cv2.INTER_CUBIC, borderValue=bgc)
    q0 = (cv2.moments(m.astype('u1'))); q1 = cv2.moments(M.astype('u1')); ca = (q0['m10'] / q0['m00'], q0['m01'] / q0['m00']); cb = (q1['m10'] / q1['m00'], q1['m01'] / q1['m00']); A = fit(s.astype('u1'), ka, *ca, (252,) * 3); D = fit(np.clip(pic, 0, 255).astype('u1'), kb, *cb, (252,) * 3); ma = fit(m.astype('f4'), ka, *ca, 0) > .5; mb = fit(M.astype('f4'), kb, *cb, 0) > .5; iou = (ma & mb).sum() / (ma | mb).sum(); tot.append(iou)
    ov = np.full((H, HW, 3), 252, 'u1'); ov[ma & mb] = (222, 222, 222); ov[ma & ~mb] = (90, 120, 250); ov[mb & ~ma] = (235, 160, 80); cv2.putText(ov, f'{tag} {iou*100:.0f}%', (10, 26), 0, .7, (60, 60, 60), 2)
    print(tag, f'겹침 {iou:.3f}  그림 가로:세로 {(a1-a0)/(b1-b0):.3f}  모델 {(c1-c0)/(e1-e0):.3f}', flush=True); rows.append(np.vstack([A, D, ov]))
cv2.imwrite(out, np.hstack(rows)); print('평균', round(float(np.mean(tot)), 3))
# 보여 드리는 그림: 위 = 그림, 아래 = 모델
from PIL import Image, ImageDraw, ImageFont
F1 = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 26, index=1); KO = {'front': '앞', 'back': '뒤', 'side': '옆', 'top': '위', 'bottom': '아래'}; cw = rows[0].shape[1]; P = Image.new('RGB', (cw * 5 + 90, 2 * H + 50), (252, 252, 252)); D = ImageDraw.Draw(P)
for i, (r, vw) in enumerate(zip(rows, VIEW)):
    P.paste(Image.fromarray(r[:2 * H, :, ::-1]), (90 + i * cw, 50)); t = KO[vw[0]]; D.text((90 + i * cw + cw / 2, 26), t, font=F1, fill=(70, 70, 80), anchor='mm')
for j, t in enumerate(('그림', '모델')): D.text((45, 50 + H * (j + .5)), t, font=F1, fill=(70, 70, 80), anchor='mm')
P.save(out.rsplit('.', 1)[0] + '_pair.jpg', quality=90)
