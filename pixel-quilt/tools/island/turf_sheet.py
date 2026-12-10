# 냥봉섬 풀결: 사용자가 그린 풀 그림(한 가지 색, 투명 배경, 모두 같은 크기)을 한 장으로 이어 붙여 시험 화면이 읽게 한다.
# 실행(pixel-quilt 폴더에서):
#   python3 tools/island/turf_sheet.py --tufts 조각1.png 조각2.png … --strays 묶음1.png 묶음2.png … [--ppm 213.3333]
#   --tufts  = 풀 조각(풀 면 전체를 덮는 넓적한 무더기), --strays = 풀 가닥 묶음(다른 색으로 듬성듬성 나는 가는 풀). 장 수는 자유.
#   --ppm    = 이 그림을 그린 기준 화면이 1m 를 몇 칸으로 그리는지(360줄·거리 3m = 640/3 = 213.3333). 이 값에서 그림 한 칸 = 화면 한 칸.
# 만드는 것:
#   public/island/turf-user.png   왼쪽부터 풀 조각들, 풀 가닥 묶음들(한 장 = 원본 크기 그대로)
#   public/island/turf-user.json  칸 크기·장 수·기준 1m 칸 수·풀의 크기(m)
#   ../art/island/turf_user/      원본을 tuft_1.png … stray_1.png … 이름으로 보관
# 그림은 고치지 않는다. 다만 그림 밑에 빈 줄이 있으면 그만큼 아래로 내려 놓는다(풀이 땅에서 뜨지 않게). 내린 줄 수는 json 의 drop 에 적음.
import argparse, json, os, shutil, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', '..', 'public', 'island')
KEEP = os.path.join(HERE, '..', '..', '..', 'art', 'island', 'turf_user')

ap = argparse.ArgumentParser()
ap.add_argument('--tufts', nargs='+', required=True)
ap.add_argument('--strays', nargs='+', required=True)
ap.add_argument('--ppm', type=float, default=640 / 3)
a = ap.parse_args()

ims = [Image.open(p).convert('RGBA') for p in a.tufts + a.strays]
w, h = ims[0].size
if any(im.size != (w, h) for im in ims): sys.exit('그림 크기가 서로 다름: ' + ', '.join(f'{im.size}' for im in ims))
sheet = Image.new('RGBA', (w * len(ims), h), (0, 0, 0, 0)); drop = []
for k, im in enumerate(ims):
    box = im.getchannel('A').point(lambda v: 255 if v > 127 else 0).getbbox()
    if not box: sys.exit(f'{k + 1}번째 그림이 비어 있음')
    d = h - box[3]; drop.append(d)                      # 밑의 빈 줄 수
    sheet.paste(im.crop((0, 0, w, h - d)), (k * w, d))
    colors = {p[:3] for p in im.get_flattened_data() if p[3] > 127} if hasattr(im, 'get_flattened_data') else {p[:3] for p in im.getdata() if p[3] > 127}
    if len(colors) > 1: print(f'알림: {k + 1}번째 그림에 색이 {len(colors)}가지. 화면은 모양(칠한 칸)만 쓰고 색은 자리마다 풀 바탕색으로 입힘')
os.makedirs(PUB, exist_ok=True); os.makedirs(KEEP, exist_ok=True)
sheet.save(os.path.join(PUB, 'turf-user.png'))
meta = {'file': 'turf-user.png', 'cell': [w, h], 'tufts': len(a.tufts), 'strays': len(a.strays), 'ppm': round(a.ppm, 4),
        'size': [round(w / a.ppm, 5), round(h / a.ppm, 5)], 'drop': drop,
        'note': '사용자가 그린 풀 그림. 왼쪽부터 풀 조각 tufts 장, 풀 가닥 묶음 strays 장. ppm = 그림 한 칸이 화면 한 칸이 되는 1m 칸 수, size = 풀 한 장의 크기(m: 가로·화면에서 본 세로)'}
json.dump(meta, open(os.path.join(PUB, 'turf-user.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for i, p in enumerate(a.tufts): shutil.copyfile(p, os.path.join(KEEP, f'tuft_{i + 1}.png'))
for i, p in enumerate(a.strays): shutil.copyfile(p, os.path.join(KEEP, f'stray_{i + 1}.png'))
print('한 장', sheet.size, '· 칸', (w, h), '· 풀 조각', len(a.tufts), '· 풀 가닥 묶음', len(a.strays), '· 내린 줄', drop, '· 풀 크기(m)', meta['size'])
