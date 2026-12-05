# 그림에서 잎맥 중심선 뽑기
import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import skeletonize
im=np.array(Image.open('/tmp/leaf/ref.png').convert('RGB')).astype(int); R,G,B=im[...,0],im[...,1],im[...,2]
top=np.load('/tmp/leaf/top.npy'); v=np.load('/tmp/leaf/v.npy')
leafcol=(G>R+25)
occ=top&~leafcol                     # 고양이·구멍 (잎 색이 아닌 곳)
lab,n=nd.label(occ); sz=nd.sum(occ,lab,range(1,n+1))
occ=np.isin(lab,[i+1 for i in range(n) if sz[i]>150])
occd=nd.binary_dilation(occ,iterations=7)
dist_in=nd.distance_transform_edt(top)
vv=v&(dist_in>5)&~occd
# 작은 덩어리(물방울) 지우기
lab,n=nd.label(vv,structure=np.ones((3,3)))
keep=np.zeros_like(vv)
for i,sl in enumerate(nd.find_objects(lab)):
    h=sl[0].stop-sl[0].start; w=sl[1].stop-sl[1].start
    if max(h,w)>=16: keep|=(lab[sl]==i+1) if False else np.zeros_like(vv)
    if max(h,w)>=16:
        k=np.zeros_like(vv); k[sl]=lab[sl]==i+1; keep|=k
sk=skeletonize(keep)
np.save('/tmp/leafwork/sk.npy',sk); np.save('/tmp/leafwork/occ.npy',occ); np.save('/tmp/leafwork/keep.npy',keep)
# 너비 (원래 잎맥 마스크 기준)
wd=nd.distance_transform_edt(v)*2
np.save('/tmp/leafwork/wd.npy',wd)
o=np.zeros(im.shape,np.uint8); o[top]=[20,50,35]; o[occ]=[90,30,30]; o[keep]=[120,120,120]; o[sk]=[255,255,0]
Image.fromarray(o).crop((200,220,1170,700)).resize((1940,960),Image.NEAREST).save('/tmp/leafwork/sk.png')
print(sk.sum())
