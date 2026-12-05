# 그림 좌표의 윤곽·잎맥 → 3D(m) + 텍스처(1m=160칸)
import numpy as np, json, cv2, math
from PIL import Image, ImageDraw
D=json.load(open('/tmp/leafwork/leafvec.json'))
poly=np.array(D['poly']); C=D['C']
SIN=math.sin(math.radians(40))
x0,x1=poly[:,0].min(),poly[:,0].max(); y0,y1=poly[:,1].min(),poly[:,1].max()
s=3.0/(x1-x0+1)          # m / 그림 픽셀 (가로 3.0m 유지)
cx,cy=(x0+x1)/2,(y0+y1)/2
def w(p): return [round((p[0]-cx)*s,4), round(-(p[1]-cy)*s/SIN,4)]
out=[w(p) for p in poly]
xs=[p[0] for p in out]; ys=[p[1] for p in out]
print('크기 m', max(xs)-min(xs), max(ys)-min(ys), '점', len(out))
per=sum(math.dist(out[i],out[(i+1)%len(out)]) for i in range(len(out))); print('둘레', per)
veins=[{'pts':[w(p) for p in pts],'w_px':w_,'kind':k} for pts,w_,k in D['veins']]
json.dump({'note':'사용자 제미나이 그림(2026-12-06)에서 뽑음. 위가 +Y(먼 쪽), 단위 m, 윗면 윤곽. w_px = 그림에서 잰 화면 두께(1376px 그림 기준)',
           'center':w(C),'hole':w((432,522)),'outline':out,'veins':veins,'px_per_m_img':1/s},
          open('/home/claude/cat-party-game/pixel-quilt/tools/cave/leaf_shape.json','w'),ensure_ascii=False)
PX=160
def render(scale, W, H):
    # 그림 좌표에서 4배로 그린 뒤 텍스처 칸으로 옮김
    K=4; ref=Image.open('/tmp/leaf/ref.png'); IW,IH=ref.size
    can=Image.new('L',(IW*K,IH*K),0); d=ImageDraw.Draw(can)
    for pts,wpx,k in D['veins']:
        q=[(p[0]*K,p[1]*K) for p in pts]; ww=max(1,int(round(wpx*K)))
        d.line(q,fill=255,width=ww)
        for p in q: d.ellipse((p[0]-ww/2,p[1]-ww/2,p[0]+ww/2,p[1]+ww/2),fill=255)
    rim=Image.new('L',can.size,0); dr=ImageDraw.Draw(rim)
    P=[(p[0]*K+K/2,p[1]*K+K/2) for p in poly]
    dr.line(P+[P[0]],fill=255,width=int(2*2*K))
    inside=Image.new('L',can.size,0); ImageDraw.Draw(inside).polygon(P,fill=255)
    a=np.maximum(np.array(can),np.array(rim))*(np.array(inside)>0)
    ins=np.array(inside).astype(np.float32)
    # 텍스처 칸 하나가 그림에서 차지하는 넓이만큼 흐려서 평균
    fx=(1/(scale*PX))/s*K; fy=fx*SIN
    kb=(max(1,int(round(fx))),max(1,int(round(fy))))
    a=cv2.blur(a.astype(np.float32),kb); ins=cv2.blur(ins,kb)
    j,i=np.mgrid[0:H,0:W]
    X=(i+0.5)/(scale*PX)-W/(scale*PX)/2; Y=-((j+0.5)/(scale*PX)-H/(scale*PX)/2)
    mx=((X/s)+cx)*K; my=((-Y*SIN/s)+cy)*K
    g=cv2.remap(a,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR)/255
    m=cv2.remap(ins,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR)/255
    refa=np.array(ref.convert('RGB')).astype(np.float32)
    rr=cv2.remap(refa,(mx/K).astype(np.float32),(my/K).astype(np.float32),cv2.INTER_LINEAR)
    return g,m>0.5,rr
T='/home/claude/cat-party-game/art/textures/cave/'
g,m,rr=render(1,512,384)
gl=np.zeros((384,512,4),np.uint8); gl[...,3]=255; gl[...,:3]=((g>0.38)&m)[...,None]*255
# 위아래 뒤집힘 없이: 그림 위 = 텍스처 위 = +Y
Image.fromarray(gl).save(T+'cave_leaf_top_glow.png')
def hexs(h): return [int(h[k:k+2],16) for k in (1,3,5)]
col=np.zeros((384,512,4),np.uint8)
col[m]=hexs('#2f6b4f')+[255]
grid=((np.arange(512)%16)==0)[None,:]|((np.arange(384)%16)==0)[:,None]
col[m&grid]=hexs('#346f53')+[255]
er=m&~cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool); col[er]=hexs('#9ff7e0')+[255]
dm=cv2.dilate(m.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
yy=np.arange(384)[:,None]*np.ones((1,512))
col[dm&~cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&(yy>384/2+0.6*160)]=hexs('#d94040')+[255]
Image.fromarray(col).save(T+'cave_leaf_top.png')
# 그리기 돕는 그림: 원본 그림을 위에서 본 모양으로 편 것 (4배)
g4,m4,rr4=render(4,2048,1536)
gd=rr4.copy(); gd[~m4]*=0.35
gd[(g4>0.45)&m4]=[255,255,255]
Image.fromarray(gd.clip(0,255).astype(np.uint8)).save(T+'cave_leaf_top_guide_x4.png')
print('done', (g>0.38).sum())
