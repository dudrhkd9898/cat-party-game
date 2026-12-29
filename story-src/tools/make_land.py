# 3챕터부터의 땅을 표대로 빚음: python3 make_land.py village|foot|market|fall|face|bridge|altar → co/data/<이름>.json (숲 어귀는 make_glade.py)
import sys, os, math, json, base64, io, time
sys.path.insert(0,'/home/claude/dudrhkd9898/cat-party-game/pixel-quilt/tools/maps'); sys.path.insert(0,'/home/claude/ch1/tools')
import numpy as np, bpy, cv2, shapely, shapely.geometry as sg
from scipy.ndimage import distance_transform_edt as edt
from clay import *
from pack import enc
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
PAL={k:lin(v) for k,v in dict(rock='#ab939c',cream='#fff0dc',cream_low='#ecd3bd',grass='#c3c86a',grass_d='#a9b95c',rim='#dde08c',rim_low='#93a052',sand='#f7e6c8',sand_d='#f0d8ae',wet='#dfc193',under='#d3bb90',dirt='#d9ab78',dirt_l='#e8c593',path='#f0d6aa',stone='#cdb6b8').items()}
SEA=-.14
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ── 고른 곳의 표 ── pal 색 · sea 물 높이 · land 땅의 테두리(밖은 벼랑, None = 끝없이) · drop 벼랑 깊이 · water [(줄기, 반너비, 깊이)] · paths · yards [(x, y, rx, ry, 색)] · S 바위 덩어리 [(이름, 점들, 높이, 덮개)] · fine 촘촘한 칸의 범위 · lim 걸을 수 있는 범위
STONE=('stone','stone_l'); DIRT=('dirt','dirt_l'); NIGHT=dict(rock='#7f7898',cream='#cfc6dc',cream_low='#a79cbb',grass='#7f9a86',grass_d='#6b8878',rim='#a5bfa0',rim_low='#5d7a6c',dirt='#8f86a2',dirt_l='#a89fb8',path='#b0a6be',stone='#8d86a4',stone_l='#a8a0bb')
SUN=dict(rock='#b98d90',cream='#ffe3c4',cream_low='#e8b9a0',grass='#cfb964',grass_d='#b9a254',rim='#ecd487',rim_low='#a28a4c',dirt='#d99f72',dirt_l='#eabd8e',path='#f3cd9e',stone='#c9a09c',stone_l='#dcb9b0')
LAND={
 'village':dict(water=[([(3.2,10),(3.6,6),(4.05,3.7),(4.5,1.5),(4.75,-.6),(4.9,-2.6),(5.6,-4.6),(6.8,-7),(8,-10)],.50,.60)],
  paths=[[(-14,-2.4),(-9,-2.3),(-6,-2.0),(-3.4,-1.45),(-1,-1.25),(1.5,-1.35),(3.9,-1.25),(5.6,-1.25),(7.4,-.9),(9.3,-.3),(10.5,1.6),(10.9,4),(11,10)],[(-3.9,-1.5),(-4.1,0),(-4.15,1.5)],[(-1.5,-1.2),(-1.7,.6),(-1.75,2.0)],[(.7,-1.3),(.75,.4),(.6,2.1)]],
  yards=[(-1.5,-.2,2.0,.95,DIRT),(7.5,-.5,1.45,.95,DIRT)],fine=(-7.2,11,-5.4,4.4),lim=(-6.3,10.6,-3.6),
  S=[('L1',[(-13,-.9),(-7.7,-.9),(-7.0,.5),(-6.8,2.6),(-6.2,4.4),(-6.0,9),(-13,9)],1.2,'grass'),('L2',[(-13,1.6),(-8.2,1.8),(-7.6,4),(-7.3,9),(-13,9)],2.3,'grass'),('L3',[(-13,-5.4),(-8.6,-5.1),(-7.7,-3.9),(-9,-3.6),(-13,-3.7)],.5,'grass'),
   ('B1',[(-6.1,4.3),(-4.5,3.85),(-2.6,3.7),(-.6,3.85),(1.2,3.8),(2.4,3.7),(2.75,5),(2.5,9),(-6,9)],1.2,'grass'),('B2',[(-5.5,5.6),(-3,5.2),(0,5.3),(1.8,5.4),(1.8,9),(-5.5,9)],2.4,'grass'),
   ('R1',[(5.15,3.9),(6.0,3.0),(8.0,2.8),(9.5,3.4),(9.7,5.2),(9.6,9),(4.7,9),(4.8,6)],1.2,'grass'),('R2',[(6.2,4.8),(8.5,4.4),(8.7,9),(5.8,9)],2.5,'cream'),('R3',[(13,-.8),(11.5,-1.0),(11.4,1.2),(12.1,3.0),(13,3.4)],1.0,'grass')]),
 'foot':dict(clear=[(-5.3,1.4,2.4,5.3)],sea=-2.35,drop=2.75,land=[(-14,-3.5),(-9,-3.9),(-6,-3.3),(-3,-3.7),(0,-3.4),(3,-3.75),(6,-3.35),(9,-3.8),(14,-3.4),(14,10),(-14,10)],pal=dict(grass='#cdd07a',grass_d='#b6c26a'),
  paths=[[(-14,-1.7),(-8,-1.7),(-4,-1.4),(-1,-1.3),(1.8,-1.4),(4.5,-1.3),(6.3,-.3),(6.6,1.0),(6.4,2.4)]],yards=[(-1.2,.2,2.3,1.15,STONE),(6.3,.9,1.0,.9,STONE)],fine=(-7.8,8.6,-4.6,3.4),lim=(-6.4,7.4,-3.0),
  S=[('B1',[(-13,3.0),(-7,2.7),(-4.5,3.0),(-2,2.85),(.5,2.95),(3,3.1),(4.6,2.9),(5.2,2.5),(7.4,2.45),(8,2.2),(13,2.4),(13,9),(-13,9)],1.5,'grass'),('B2',[(-13,4.1),(-6.5,3.9),(-3,4.2),(0,4.0),(3.5,4.2),(4.8,3.6),(7.4,3.5),(13,3.6),(13,9),(-13,9)],3.2,'cream'),('B3',[(-13,5.3),(-5,5.2),(-1,5.5),(3.6,5.3),(5,4.8),(13,4.9),(13,9),(-13,9)],5.0,'grass'),
   ('L1',[(-13,-1.0),(-8.4,-.9),(-7.5,.2),(-7.6,1.6),(-7.2,3.4),(-13,3.4)],.9,'grass'),('R1',[(8.3,-.9),(9.4,-1.3),(13,-1.3),(13,3),(8,3),(7.9,.8)],1.0,'grass')]),
 'market':dict(sea=-2.35,drop=2.75,land=[(-14,-2.9),(-9,-3.3),(-6,-3.0),(-3,-3.35),(0,-3.1),(3,-3.4),(6,-3.0),(8.6,-2.6),(9.6,-1),(9.4,1),(10.4,3),(14,4),(14,10),(-14,10)],pal=dict(grass='#cfd27c',grass_d='#b9c46c'),
  paths=[[(-14,-1.6),(-8,-1.5),(-4,-1.2),(-1,-1.1),(2,-1.35),(4.6,-1.2),(6.5,-.2),(7.2,1.6),(7.3,3.2),(7.4,10)]],yards=[(-.6,.6,3.4,1.5,STONE)],fine=(-7.8,10,-4.2,3.8),lim=(-6.2,8.6,-2.6),
  S=[('B1',[(-13,3.7),(-8,3.8),(-5,3.5),(-3,3.75),(2,3.8),(4.6,3.5),(6.2,3.7),(6.4,9),(-13,9)],.8,'grass'),('B2',[(-10,5.2),(-4,4.9),(0,5.3),(5,5.0),(5.2,9),(-10,9)],1.9,'cream'),('L1',[(-13,-.8),(-8.2,-.7),(-7.2,.6),(-7.4,2.6),(-7,4),(-13,4)],1.4,'cream'),('R1',[(8.4,3.4),(10,3.1),(13,4.4),(13,9),(8.2,9)],.9,'grass')]),
 'fall':dict(water=[([(-1.7,2.7),(-1.75,1.7),(-2.2,.6),(-3.1,-.8),(-3.9,-2.4),(-5.2,-4.4),(-7,-7),(-8,-10)],.52,.6),([(-1.75,2.1),(-1.7,1.6)],1.0,.6)],
  paths=[[(14,-3.2),(8,-3.1),(5,-2.4),(2.4,-1.35),(.4,-1.2),(-1.0,-.9)]],yards=[(8.3,.1,2.5,1.75,STONE)],fine=(-7.2,11.8,-5.4,4.4),lim=(-6.2,10.8,-3.7),
  S=[('B1',[(-13,2.7),(-7,2.6),(-4.4,2.9),(-3.0,2.75),(-2.55,2.6),(-.85,2.6),(-.4,2.8),(1.5,3.0),(3.4,2.9),(4.6,2.4),(5.0,1.0),(5.1,-.35),(5.75,-.45),(6.0,1.0),(6.3,2.0),(8,2.35),(10,2.2),(11.0,1.2),(11.3,-.6),(11.6,-2.0),(13,-2.2),(13,9),(-13,9)],1.9,'cream'),('B2',[(-13,4.0),(-6,3.8),(-3.2,4.0),(-2.6,3.7),(-.8,3.7),(0,4.1),(3.5,4.0),(5.8,3.3),(8,3.6),(13,3.4),(13,9),(-13,9)],3.7,'grass'),
   ('L1',[(-13,-1.6),(-8.2,-1.5),(-7.2,-.2),(-7.3,1.6),(-7,3),(-13,3)],1.0,'grass')]),
 'face':dict(clear=[(-5.0,5.0,3.6,9)],sea=-2.35,drop=2.75,pal=SUN,land=[(-14,-3.0),(-9,-3.4),(-6,-3.1),(-3,-3.45),(0,-3.2),(3,-3.5),(6,-3.1),(9,-3.4),(14,-3.0),(14,10),(-14,10)],
  paths=[[(-14,-1.7),(-8,-1.6),(-4,-1.3),(-1,-1.2),(2,-1.35),(5,-1.4),(9,-1.8),(14,-2.0)]],yards=[(-.6,.7,2.9,1.4,STONE)],fine=(-7.8,8.6,-4.3,4.2),lim=(-6.2,7.4,-2.7),
  S=[('F1',[(-13,4.3),(-7.4,4.2),(-5.4,3.8),(-3,3.95),(0,4.05),(3,3.95),(5.4,3.8),(7.4,4.2),(13,4.3),(13,9),(-13,9)],1.0,'grass'),('F2',[(-5.2,4.75),(-3,4.6),(0,4.55),(3,4.6),(5.2,4.75),(5.5,9),(-5.5,9)],4.6,'cream'),('E1',[(-4.9,5.0),(-3.4,4.85),(-2.0,4.95),(-2.4,6.4),(-4.6,6.4)],5.5,'cream'),('E2',[(4.9,5.0),(3.4,4.85),(2.0,4.95),(2.4,6.4),(4.6,6.4)],5.5,'cream'),('E3',[(-4.4,5.2),(-3.4,5.1),(-2.6,5.2),(-2.9,6.2),(-4.1,6.2)],6.2,'cream'),('E4',[(4.4,5.2),(3.4,5.1),(2.6,5.2),(2.9,6.2),(4.1,6.2)],6.2,'cream'),
   ('L1',[(-13,-.7),(-8.4,-.6),(-7.4,.6),(-7.6,2.6),(-7.0,4.6),(-13,4.6)],1.3,'grass'),('R1',[(13,-.9),(8.7,-.8),(7.9,.6),(8.0,2.6),(7.3,4.6),(13,4.6)],1.2,'grass')]),
 'bridge':dict(sea=-2.35,pal=NIGHT,water=[([(-4.9,11),(-4.7,5),(-4.5,2),(-4.65,-1),(-4.5,-4),(-4.9,-10)],.95,2.9)],
  paths=[[(14,-1.6),(8,-1.6),(4.6,-1.4),(1.8,-1.4),(-.8,-1.0),(-3.2,-.75),(-6,-.7),(-8,.4),(-9.5,3),(-10,10)]],yards=[(-1.0,.2,1.9,1.1,STONE),(-7.2,-.4,1.2,1.0,STONE)],fine=(-9.6,7.4,-5.4,4.4),lim=(-8.8,6.6,-3.5),
  S=[('B1',[(-3.1,4.3),(-2.0,3.6),(0,3.7),(2.4,3.6),(4.6,3.7),(6.6,3.2),(8,2.0),(9.2,1.2),(13,1.0),(13,9),(-3.1,9)],1.3,'grass'),('B2',[(-1.8,5.0),(1,4.9),(5,5.0),(8.4,3.8),(13,3.0),(13,9),(-1.8,9)],2.6,'cream'),('A1',[(-9.0,4.6),(-7.4,4.0),(-6.4,4.6),(-6.6,9),(-9.0,9)],1.2,'grass'),('A2',[(-13,-.6),(-10.6,-.5),(-10.4,2.4),(-11,5),(-11.4,9),(-13,9)],1.5,'grass'),('R1',[(13,-5),(8.4,-5),(7.4,-3.9),(8.6,-3.2),(13,-3.3)],.6,'grass')]),
 'altar':dict(sea=-2.35,drop=2.75,pal=NIGHT,land=[(-14,-3.2),(-9,-3.5),(-6,-3.2),(-3,-3.5),(0,-3.3),(3,-3.55),(6,-3.2),(9,-3.5),(14,-3.1),(14,8),(8.5,6.5),(6.6,4.9),(4.2,4.6),(2.0,5.2),(-2.0,5.2),(-4.2,4.6),(-6.6,4.9),(-8.5,6.5),(-14,8)],
  paths=[[(-14,-1.7),(-8,-1.6),(-4,-1.4),(-1,-1.35),(2,-1.45),(5,-1.4),(9,-1.8),(14,-2.0)],[(-.4,-1.2),(-.35,.4),(-.3,1.6)]],yards=[(-.4,.3,2.0,1.05,STONE)],fine=(-7.8,8.6,-4.4,5.8),lim=(-6.0,7.0,-2.8),
  S=[('P1',[(-2.0,2.6),(-1.5,1.75),(-.3,1.5),(.9,1.75),(1.4,2.6),(1.2,3.7),(-.3,4.1),(-1.8,3.7)],.32,'cream'),('E1',[(-6.4,2.9),(-4.4,2.6),(-3.0,3.1),(-3.3,4.4),(-6.2,4.7)],1.4,'grass'),('E2',[(-5.9,3.3),(-4.5,3.05),(-3.5,3.4),(-3.8,4.3),(-5.8,4.5)],3.0,'cream'),('E3',[(-5.3,3.6),(-4.5,3.4),(-4.1,3.7),(-4.3,4.2),(-5.2,4.3)],4.3,'cream'),
   ('E4',[(6.6,2.9),(4.4,2.6),(2.9,3.1),(3.2,4.4),(6.3,4.7)],1.4,'grass'),('E5',[(6.0,3.3),(4.5,3.05),(3.4,3.4),(3.7,4.3),(5.8,4.5)],3.0,'cream'),('E6',[(5.4,3.6),(4.5,3.4),(4.0,3.7),(4.2,4.2),(5.2,4.3)],4.3,'cream'),('L1',[(-13,-.7),(-8.6,-.6),(-7.7,.6),(-7.9,2.6),(-9,5),(-13,5)],1.1,'grass'),('R1',[(13,-.9),(8.9,-.8),(8.1,.6),(8.3,2.6),(9.2,5),(13,5)],1.1,'grass')]),
}
LAND['play']=dict(water=[([(-5.3,2.2),(-4.5,1.4),(-3.9,.5)],1.12,.62)],
  paths=[[(-14,-1.9),(-8,-1.8),(-4,-1.5),(-1,-1.35),(2,-1.4),(5,-1.35),(8,-1.6),(14,-1.8)],[(-.6,-1.3),(-.7,.2),(-.75,1.7)],[(4.0,-1.3),(4.2,.2),(4.2,1.6)],[(-2.6,-1.4),(-2.9,-.7)]],
  yards=[(.3,.1,1.5,.95,STONE),(6.7,.55,1.75,1.15,DIRT)],fine=(-7.8,10.2,-4.8,3.8),lim=(-7.0,9.2,-3.3),
  S=[('B1',[(-3.0,4.4),(-2.2,3.6),(-.6,3.35),(1.4,3.45),(3.2,3.3),(5.2,3.4),(6.6,3.1),(8.6,2.7),(10,2.9),(13,2.8),(13,9),(-3.2,9)],1.0,'grass'),('B2',[(-1.8,5.0),(1,4.7),(4,4.8),(7.5,4.4),(13,4.3),(13,9),(-2,9)],2.1,'cream'),('B3',[(0,6.4),(4,6.1),(9,5.9),(13,5.8),(13,9),(0,9)],3.4,'grass'),
   ('L1',[(-13,-.6),(-8.6,-.5),(-7.6,.8),(-7.4,2.6),(-6.8,4.2),(-7.4,9),(-13,9)],.9,'grass'),('L2',[(-13,1.6),(-8.8,1.8),(-8.2,4),(-8.4,9),(-13,9)],1.9,'cream')])
# 노을 캠핑장(로비): 가운데 모닥불, 뒤에 텐트 셋, 왼쪽 못, 오른쪽 꽃밭과 상점, 앞은 바닷가와 뗏목
CAMP=dict(SUN,grass='#b7c76f',grass_d='#9bb45f',rim='#d6dd94',rim_low='#86924e',rock='#a58a9e',dirt='#cfa98c',dirt_l='#dcbd9f',path='#ead5b4',sand='#f3dcc0',sand_d='#efd9b8',wet='#d4b392',under='#c09a84')
LAND['camp']=dict(pal=CAMP,water=[([(-5.3,2.2),(-4.5,1.4),(-3.9,.5)],1.12,.62),([(-20,-6.2),(-9,-5.9),(-4,-6.1),(1,-5.85),(6,-6.1),(12,-5.8),(20,-6.2)],2.15,.62)],
  paths=[[(-14,-2.3),(-8,-2.0),(-4,-1.55),(-1,-1.35),(2,-1.4),(5,-1.35),(8,-1.6),(14,-1.9)],[(-1.3,-.2),(-2.0,1.0),(-2.5,1.8)],[(-1.0,-.1),(-.4,1.2),(-.15,2.1)],[(.6,.8),(1.7,1.4),(2.2,1.9)],[(4.0,-1.3),(4.5,.2),(4.7,1.6)],[(1.0,-1.4),(1.2,-2.6),(1.3,-4)]],
  yards=[(-1.0,-.05,1.75,1.12,DIRT),(-.15,1.75,3.2,.75,DIRT),(7.0,.55,1.75,1.15,DIRT)],fine=(-7.8,10.2,-4.9,4.6),lim=(-7.0,9.2,-3.75),trees='PineA PineB TreeCoral TreeOrange TreeOrange TreeCream'.split(),
  S=[('B1',[(-4.0,5.6),(-3.6,4.7),(-2.4,4.35),(-.4,4.5),(1.6,4.4),(3.4,4.2),(5.2,3.75),(6.8,3.3),(8.6,2.8),(10,2.9),(13,2.8),(13,9),(-4.0,9)],1.0,'grass'),('B2',[(-2.4,5.7),(1,5.5),(4,5.2),(7.5,4.5),(13,4.3),(13,9),(-2.4,9)],2.1,'cream'),('B3',[(0,6.8),(4,6.4),(9,5.9),(13,5.8),(13,9),(0,9)],3.4,'grass'),
   ('L1',[(-13,-.6),(-8.6,-.5),(-7.6,.8),(-7.4,2.6),(-6.8,4.2),(-7.4,9),(-13,9)],.9,'grass'),('L2',[(-13,1.6),(-8.8,1.8),(-8.2,4),(-8.4,9),(-13,9)],1.9,'cream')])
LAND['altarday']=dict(LAND['altar'],pal=dict(grass='#cfd27c',grass_d='#b9c46c'))   # 15챕터: 해가 뜬 뒤의 색(같은 모양)
NAME=sys.argv[-1]; Q=LAND[NAME]; PAL.update({k:lin(v) for k,v in dict(stone='#c3b3b6',stone_l='#d8cacb').items()}); PAL.update({k:lin(v) for k,v in Q.get('pal',{}).items()}); SEA=Q.get('sea',-.14); DROP=Q.get('drop',0)
import scipy.interpolate as sys_ip
from scipy.spatial import cKDTree
def spline(P,n=240):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); return np.c_[sys_ip.PchipInterpolator(d,P[:,0])(t),sys_ip.PchipInterpolator(d,P[:,1])(t)],t
WATER=[(spline(p),h,z) for p,h,z in Q.get('water',[])]; PATHS=[spline(p) for p in Q['paths']]; LP=rounded(sg.Polygon(Q['land']),.5) if 'land' in Q else None; YD=[*Q['yards'],(2.1,.1,1.1,1.1,None)]
def near(L,xy): return cKDTree(L[0]).query(xy)[0]
def along(L,xy): i=cKDTree(L[0]).query(xy)[1]; return L[1][i]
def bank(W,xy): L,h,z=W; return near(L,xy)-h-.09*np.sin(along(L,xy)*1.3)      # 물가까지 거리(음수 = 물속)
def edge(xy): p=shapely.points(xy); d=shapely.distance(p,LP.exterior); return np.where(shapely.contains(LP,p),d,-d)+.10*(fbm(np.c_[xy*1.3,np.full(len(xy),4.4)],2,12)-.5)      # 벼랑 끝까지 거리(음수 = 밖)
def height(xy):
    n=fbm(np.c_[xy*.45,np.full(len(xy),1.7)],2,3); z=.10*(n-.5)
    for x,y,rx,ry,_ in YD: z=z*sm(.85,1.35,np.sqrt(((xy[:,0]-x)/rx)**2+((xy[:,1]-y)/ry)**2))
    for W in WATER: d=bank(W,xy); z=np.where(d<.55,z*sm(0,.55,d)-W[2]*(1-sm(-.42 if W[2]<1 else -.5,.55 if W[2]<1 else .12,d))**1.4,z)
    if LP is not None: e=edge(xy); z=z*sm(0,.5,e)-DROP*(1-sm(-.55,.10,e))
    return z
def sandcol(xy,z):
    n=fbm(np.c_[xy*.7,np.full(len(xy),3.3)],3,21); n2=fbm(np.c_[xy*1.6,np.full(len(xy),7.3)],2,9); c=mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.42)*3,0,1)*.85); c=mixc(c,PAL['rim'],np.clip((n2-.60)*5,0,1)*.5)
    p=np.min([near(L,xy)+(0 if i==0 else .08) for i,L in enumerate(PATHS)],axis=0)+(n2-.5)*.34; e=1-sm(.38,.60,p); c=mixc(c,PAL['rim'],(1-sm(.54,.74,p))*.8); c=mixc(c,mixc(PAL['path'],PAL['dirt_l'],np.clip((n-.4)*3,0,1)),e)
    for x,y,rx,ry,k in YD:
        if k: q=np.sqrt(((xy[:,0]-x)/rx)**2+((xy[:,1]-y)/ry)**2)+(n2-.5)*.26; c=mixc(c,PAL['rim'],(1-sm(1.0,1.10,q))*.8); c=mixc(c,mixc(PAL[k[0]],PAL[k[1]],np.clip((n-.4)*3,0,1)),1-sm(.92,1.02,q))
    for W in WATER:
        d=bank(W,xy)+(n2-.5)*.22
        if W[2]<1: c=mixc(c,PAL['sand_d'],1-sm(.24,.36,d)); c=mixc(c,PAL['wet'],1-sm(.02,.18,d)); c=mixc(c,PAL['under'],1-sm(-.45,-.05,d))
        else: c=mixc(c,PAL['rock'],1-sm(.0,.16,d)); c=mixc(c,PAL['rock']*.75,1-sm(-.6,-.2,d))
    if LP is not None: d=edge(xy)+(n2-.5)*.16; c=mixc(c,PAL['rim'],1-sm(.16,.34,d)); c=mixc(c,PAL['rock'],1-sm(.0,.14,d)); c=mixc(c,PAL['rock']*.8,1-sm(-.8,-.3,d))
    return c
col=bpy.context.scene.collection
def ground():
    a,b,c,d=Q['fine']; xs=np.concatenate([np.arange(-13,a,.3),np.arange(a,b,.115),np.arange(b,13.01,.3)]); ys=np.concatenate([np.arange(-9,c,.3),np.arange(c,d,.115),np.arange(d,8.9,.24)]); X,Y=np.meshgrid(xs,ys,indexing='ij'); xy=np.c_[X.ravel(),Y.ravel()]; z=height(xy); g=Geo(); nx,ny=len(xs),len(ys)
    i=np.arange(nx-1)[:,None]*ny+np.arange(ny-1)[None]; i=i.ravel(); F=np.c_[i,i+ny,i+ny+1,i+1]; g.add(np.c_[xy,z],F,sandcol(xy,z)); return g.to_object('sand',col,None,kind='sand')
# ── 절벽 덩어리와 덮개 ──
def wall(poly,h,rnd,bulge=.12):
    a=rnd.i(0,99); poly=rounded(poly,.28)
    def ring(k,z):
        def f(s,L,info): return bulge*k**1.4+.07*(loop_noise(info['n'],max(2.,L/1.5),seed=a+1)-.5)+.05*(loop_noise(info['n'],max(2.,L/.8),seed=a+int(k*3))-.5)
        return dict(d=f,z=z,col=PAL['rock'])
    n=max(5,int(h/.30)); R=[dict(d=d,z=zz,col=PAL['rock']) for d,zz in arc(.1,3,0.,h)[:-1]]+[ring(k/(n-1),(h-.1)*(1-k/(n-1))-.35*k/(n-1)) for k in range(n)]
    return solid(poly,.17,R,top=dict(z=h,col=PAL['rock']),area=.4),poly
def lid(poly,z0,rnd,kind='grass',T=.12,drip=.16,over=.10):
    sd=rnd.i(0,999); base=poly.buffer(over,join_style='round'); Q,N,ss,L=ring_sample(base.exterior.coords,.12); shape=rounded(sg.Polygon(Q+N*(.13*loop_noise(len(Q),max(3.,L/.9),seed=sd+5))[:,None]).buffer(0),.14); r=.085; zt=z0+T
    top,top2,rim,low=(PAL['grass'],PAL['grass_d'],PAL['rim'],PAL['rim_low']) if kind=='grass' else (PAL['cream'],PAL['cream']*.97,PAL['cream'],PAL['cream_low'])
    def zlow(s,L,info): w=np.clip((loop_noise(info['n'],max(3.,L/.8),seed=sd)-.3)/.5,0,1); w=w*w*(3-2*w); return z0-.02-drip*w
    lo=lambda dz:(lambda s,L,i:zlow(s,L,i)+dz); mid=lambda t:(lambda s,L,i:(zt-r)*(1-t)+(zlow(s,L,i)+.06)*t)
    R=[dict(d=d,z=zz,col=mixc(top,rim,np.array(.6))) for d,zz in arc(r,4,0.,zt)]+[dict(d=.014,z=mid(.45),col=rim*.97),dict(d=.010,z=mid(.9),col=mixc(rim,low,np.array(.35))),dict(d=-.012,z=lo(.02),col=low),dict(d=-.05,z=lo(.004),col=low*.92),dict(d=-.13,z=lo(.05),col=low*.8)]
    def ztop(xy,dist): return zt+.03*(1-np.exp(-dist/.14))+.03*(fbm(np.c_[xy*1.1,np.full(len(xy),sd)],2,sd)-.5)
    def ctop(xy,dist):
        n=fbm(np.c_[xy*1.4,np.full(len(xy),sd)],2,sd); e=np.clip((dist-.02-.10*n)/.12,0,1); e=e*e*(3-2*e); return mixc(rim,mixc(top,top2,np.clip((n-.42)*3,0,1)*.8),e)
    return solid(shape,.14,R,top=dict(z=ztop,col=ctop,ease=.14),area=.16)
def pad(poly,t,seed,hole=None):      # 모래 위에 얇게 앉은 풀
    r=.045; E=[dict(d=-r+r*math.sin(a),z=max(t-r+r*math.cos(a),0) if k<4 else -.03,col=PAL['rim']*(1-.03*k)) for k,a in enumerate(np.linspace(0,math.pi/2,5))]
    def ztop(xy,d): return t+.014*(fbm(np.c_[xy*1.3,np.full(len(xy),seed)],2,seed)-.5)+.008*(1-np.exp(-d/.12))
    def ctop(xy,d): n=fbm(np.c_[xy*1.4,np.full(len(xy),seed)],2,seed); e=np.clip((d-.01-.06*n)/.08,0,1); return mixc(PAL['rim'],mixc(PAL['grass'],PAL['grass_d'],np.clip((n-.42)*3,0,1)*.8),e)
    p=rounded(poly,.22); p=sg.Polygon(p.exterior.coords,[hole.exterior.coords]) if hole is not None else p; return solid(p,.12,E,top=dict(z=ztop,col=ctop,ease=.06),holes_rings=E,area=.03)
rnd=Rnd(23); blocks=[]
def put(g,name,kind): return g.to_object(name,col,None,kind=kind)
ground()
for n,pts,h,k in Q['S']:
    g,p=wall(sg.Polygon(pts),h,rnd,.12 if h<3 else .34); put(g,'rock_'+n,'rock'); put(lid(p,h,rnd,k,drip=.16 if k=='grass' else .55,T=.12 if k=='grass' else .2),'lid_'+n,'cap'); blocks.append(p.buffer(.12))
objs=[o for o in bpy.data.objects if o.type=='MESH']; print('모양',round(time.time()-t0,1),'초',len(objs),flush=True)
bpy.context.view_layer.update(); bvh=scene_bvh(objs); bake_ao(objs,bvh,dist=.6,rays=18); print('그늘',round(time.time()-t0,1),flush=True)
def grab(L):
    P=[];N=[];K=[];I=[];off=0
    for o in L:
        me=o.data; me.calc_loop_triangles(); n=len(me.loops); vi=np.zeros(n,'i4'); me.loops.foreach_get('vertex_index',vi); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nr=np.zeros(n*3); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); c=np.zeros(n*4); me.color_attributes['Col'].data.foreach_get('color',c); c=c.reshape(-1,4)
        key=np.c_[vi,np.round(nr*20),np.round(c*200)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); tr=np.zeros(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('loops',tr)
        P.append(co[vi[ix]]); N.append(nr[ix]); K.append(c[ix]); I.append(inv[tr]+off); off+=len(ix)
    P,N,K,I=np.concatenate(P),np.concatenate(N),np.concatenate(K),np.concatenate(I); Y=lambda a:np.c_[a[:,0],a[:,2],-a[:,1]]; return Y(P),Y(N),K,I
J={}
for k in ('sand','rock','cap'):
    P,N,K,I=grab([o for o in objs if o['kind']==k]); J['Land_'+k]=enc(P,N,K,I); print(k,'점',len(P),'면',len(I)//3)
# ── 물가까지 거리(물거품)와 걸을 수 있는 곳(막힌 곳까지 거리) ──
X0,X1,Y0,Y1,H=-13,13,-9,8.8,.05; gx=np.arange(X0,X1,H)+H/2; gy=np.arange(Y0,Y1,H)+H/2; GX,GY=np.meshgrid(gx,gy); xy=np.c_[GX.ravel(),GY.ravel()]; z=height(xy).reshape(GX.shape); pts=shapely.points(xy)
land=(z>SEA)
for b in blocks: land|=shapely.contains(b,pts).reshape(GX.shape)
d=np.maximum(cv2.GaussianBlur((edt(~land)*H-edt(land)*H).astype('f4'),(0,0),2.2),0); img=np.clip(d/3*255,0,255).astype('u1')[::-1]; ok,b=cv2.imencode('.png',cv2.resize(img,(img.shape[1]//2,img.shape[0]//2),interpolation=cv2.INTER_AREA)); shorePng=base64.b64encode(b).decode()
free=(z>-.10)
for bl in blocks: free&=~shapely.contains(bl.buffer(.05),pts).reshape(GX.shape)
lx,rx_,ly=Q['lim']; free&=(GX>lx)&(GX<rx_)&(GY>ly)
sd=np.where(free,edt(free),-edt(~free))*H; w=np.clip(128+sd*100,0,255).astype('u1'); ok,b=cv2.imencode('.png',w[::-1]); walkPng=base64.b64encode(b).decode(); cv2.imwrite('/home/claude/ch1/shots/walk_'+NAME+'.png',w[::-1])
from mathutils import Vector as Vc
hs=np.array([[ (lambda r: r[0].z if r[0] is not None else SEA-.5)(bvh.ray_cast(Vc((X0+(i+.5)*.1,Y0+(j+.5)*.1,9)),Vc((0,0,-1)))) for i in range(int((X1-X0)/.1))] for j in range(int((9-Y0)/.1))]); H16=base64.b64encode(np.round(hs*1000).astype('<i2').tobytes()).decode()
# ── 나무·덤불·바위·풀을 심을 곳 ── 바위 위에는 나무, 벽 밑에는 덤불과 바위, 풀밭에는 풀과 꽃
from random import Random
R=Random(7+len(NAME)); W_=Q.get('trees','PineA PineA PineB PineB TreeCream TreeCoral TreeOrange'.split()); BL=[(n,sg.Polygon(p),h) for n,p,h,k in Q['S']]; U=[b for _,b,_ in BL]; T_=[];B_=[];K_=[];F_=[]; ok=lambda L,x,y,d:all((x-q[1])**2+(y-q[2])**2>d*d for q in L)
def top(x,y): return max([h for _,b,h in BL if b.contains(sg.Point(x,y))],default=0)
for _ in range(5200):
    n,b,h=R.choice(BL); x0,y0,x1,y1=b.bounds; x,y=R.uniform(x0,x1),R.uniform(y0,min(y1,7.6)); p=sg.Point(x,y)
    if any(a<x<b and c<y<d for a,b,c,d in Q.get('clear',[])): continue
    if n[0] in Q.get('bare','FEP') and n[0]!='B' or not b.contains(p) or b.exterior.distance(p)<.36 or top(x,y)>h or any(c is not b and c.exterior.distance(p)<.34 for c in U) or abs(x)>12.2: continue
    s=R.uniform(.72,1.08) if h<3 else R.uniform(.7,.95)
    if ok(T_,x,y,1.05): T_.append([R.choice(W_),round(x,2),round(y,2),round(s,2)])
lx,rx_,ly=Q['lim']; XY=np.array([[R.uniform(-9,11.5),R.uniform(-5.2,4.6)] for _ in range(9000)]); PD=np.min([near(L,XY) for L in PATHS],axis=0); YQ=np.min([np.sqrt(((XY[:,0]-x)/rx)**2+((XY[:,1]-y)/ry)**2) for x,y,rx,ry,_ in YD],axis=0); ZZ=height(XY); WD=np.min([bank(w,XY) for w in WATER],axis=0) if WATER else np.full(len(XY),9.); ED=edge(XY) if LP is not None else np.full(len(XY),9.); HD=np.array([min(b.distance(sg.Point(*q)) for b in U) for q in XY])
for (x,y),pd,yq,z,wd,ed,hd in zip(XY,PD,YQ,ZZ,WD,ED,HD):
    if z<-.08 or hd<.10 or pd<.55: continue
    if yq>1.12 and .16<hd<.42 and pd>.85 and ok(B_,x,y,1.15) and ok(K_,x,y,.6) and len(B_)<26: B_.append([R.choice(['BushA','BushB','BushC','BushRed']),round(x,2),round(y,2),round(R.uniform(.6,.85),2)]); continue
    if yq>1.12 and (.14<hd<.36 or .10<wd<.30 or .22<ed<.45) and ok(K_,x,y,1.25) and ok(B_,x,y,.55) and len(K_)<24: K_.append([R.choice(['RockA','RockC','RockC']),round(x,2),round(y,2),round(R.uniform(.8,1.2),2),round(R.uniform(0,6),2)]); continue
    if yq>1.10 and wd>.40 and ed>.35 and pd>.66 and ok(F_,x,y,.24) and len(F_)<270 and R.random()<.75: F_.append([R.choice(['TuftS1','TuftS2','TuftS1','TuftS2','TuftS2','FlowerS1','FlowerS2','FlowerS3']),round(x,2),round(y,2),round(R.uniform(.85,1.35),2),round(R.uniform(0,6),2)])
PL=dict(TREES=T_,BUSH=B_,ROCK=K_,TUFT=F_,PALMS=[]); print('심음',{k:len(v) for k,v in PL.items()})
json.dump({'plant':PL,'geo':J,'h':H16,'hn':[hs.shape[1],hs.shape[0]],'box':[X0,X1,Y0,Y1],'sea':SEA,'open':int(SEA<-1),'shore':shorePng,'walk':walkPng},open('/home/claude/ch1/co/data/'+NAME+'.json','w'),separators=(',',':')); print(NAME,os.path.getsize('/home/claude/ch1/co/data/'+NAME+'.json')//1024,'KB',round(time.time()-t0,1),'초')
