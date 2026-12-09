import bpy, bmesh, random, math, json
import os
# 저장 위치: 저장소 art/island/ (2026-12-09 다른 대화창에서 옮겨 오며 경로를 저장소 기준으로 바꿈)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art', 'island')
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
def add_obj(name,mesh,mat=None):
    o=bpy.data.objects.new(name,mesh); col.objects.link(o)
    if mat: o.data.materials.append(mat)
    return o
def box(bm,cx,cy,cz,sx,sy,sz,rz=0,tilt=0):
    r=bmesh.ops.create_cube(bm,size=1)
    M=Euler((random.uniform(-tilt,tilt),random.uniform(-tilt,tilt),rz)).to_matrix()
    for v in r['verts']: v.co=M@Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))+Vector((cx,cy,cz))
def blob(bm,c,r,sq=(1,1,1),sub=1,jit=0.15):
    res=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in res['verts']:
        k=1+random.uniform(-jit,jit); v.co=Vector((v.co.x*r*sq[0]*k,v.co.y*r*sq[1]*k,v.co.z*r*sq[2]*k))+Vector(c)
def flat_mat(name,c,emit=0):
    mt=bpy.data.materials.new(name); mt.use_nodes=True
    b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=1
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    return mt
# ---------------- helpers: smooth-outlined terraces ----------------
def outline(cx,cy,rx,ry,n=44,amp=0.13):
    ph=[random.uniform(0,6.28) for _ in range(4)]; am=[amp*random.uniform(0.5,1) for _ in range(4)]
    pts=[]
    for i in range(n):
        t=2*math.pi*i/n; r=1+sum(am[k]*math.sin((k+2)*t+ph[k]) for k in range(4))
        pts.append((cx+rx*r*math.cos(t),cy+ry*r*math.sin(t)))
    return pts
def prism(bm,pts,z0,z1,lean=0.12):
    cx=sum(p[0] for p in pts)/len(pts); cy=sum(p[1] for p in pts)/len(pts)
    top=[bm.verts.new((x,y,z1)) for x,y in pts]
    bot=[bm.verts.new((cx+(x-cx)*(1+lean),cy+(y-cy)*(1+lean),z0)) for x,y in pts]
    bm.faces.new(top); bm.faces.new(bot[::-1]); n=len(pts)
    for i in range(n): bm.faces.new((top[i],bot[i],bot[(i+1)%n],top[(i+1)%n]))
def terrace(bm,cx,cy,rx,ry,z,amp=0.13,lean=0.1): prism(bm,outline(cx,cy,rx,ry,amp=amp),-1,z,lean)
def on_land(x,y):
    return (x/27)**2+((y-2)/17)**2<1 and not ((x/14)**2+((y+13)/13.5)**2<1)
def lagoon_d(x,y): return math.sqrt((x/14)**2+((y+13)/13.5)**2)
bm=bmesh.new(); S=1.5
x=-28
while x<28:
    y=-16
    while y<20:
        if on_land(x,y):
            d=lagoon_d(x,y); edge=1-((x/27)**2+((y-2)/17)**2)
            h=0.3 if d<1.2 else 0.95
            if edge<0.10: h=0.45
            r=bmesh.ops.create_cone(bm,segments=14,radius1=S*1.15,radius2=S*1.15,depth=h+2,cap_ends=True)
            for v in r['verts']: v.co+=Vector((x+random.uniform(-.4,.4),y+random.uniform(-.4,.4),h/2-1))
        y+=S
    x+=S
# gentle rolling low terraces + small natural peaks on the horns and behind
for k in range(26):
    px=random.uniform(-24,24); py=random.uniform(-10,17)
    if not on_land(px,py) or lagoon_d(px,py)<1.35 or (abs(px)<13 and py>2): continue
    terrace(bm,px,py,random.uniform(2,4.5),random.uniform(2,3.5),random.uniform(1.4,2.2),lean=0.25)
for (px,py,ph,pw) in [(-20,-5,4,3.2),(21,-6,3.5,3),(-23,5,5.5,3.8),(22,7,6,3.8),(-14,15,9,5),(14,16,10,5),(0,19,8,6),(-17,-1,2.6,2.6),(18,1,3,2.8),(-8,17,6,4),(8,18,7,4)]:
    for k in range(3):
        f=1-0.28*k; terrace(bm,px+random.uniform(-.5,.5),py+random.uniform(-.5,.5),pw*f,pw*f*0.85,ph*(0.45+0.275*k),lean=0.18)
# ---------------- central mountain: left and right sides step at different heights ----------------
BACK=17
YF=[4.0,6.0,8.0,9.8,11.5]; RX=[6.2,5.7,5.1,4.5,3.9]
ZL=[2.8,5.6,8.4,11.6,14.8]; ZR=[3.6,6.6,9.8,12.6,14.8]
for side,ZZ in ((-1,ZL),(1,ZR)):
    for i in range(5):
        ry=(BACK-YF[i])/2+0.5
        terrace(bm,side*(0.9+RX[i]) if i<4 else side*4.2,YF[i]+ry,RX[i] if i<4 else 3.3,ry,ZZ[i])
        zprev=ZZ[i-1] if i else 0.95
        for q in range(random.choice([1,2,2])):      # partial ledges between the main steps
            lx=side*random.uniform(2.8,0.9+RX[i]*1.7); r_=random.uniform(1.3,2.3)
            _b=bm if i<4 else bmesh.new()
            terrace(_b,lx,YF[i]+0.4+0.02*lx*lx*0.5,r_*1.3,r_,zprev+random.uniform(0.9,(ZZ[i]-zprev)*0.65),amp=0.18,lean=0.15)
ZC=[min(a,b)-0.2 for a,b in zip(ZL,ZR)]
for i in range(5):                                    # core behind the waterfall gorge
    terrace(bm,0,YF[i]+2.2+(BACK-YF[i]-2.2)/2,3.0,(BACK-YF[i]-2.2)/2,ZC[i] if i<4 else 14.8,amp=0.06)
terrace(bm,0,16.2,7.7,3.5,18.3,amp=0.03,lean=0.10)               # head, widest part
terrace(bm,0,16.4,7.0,3.3,19.3,amp=0.03,lean=0.12)
terrace(bm,0,16.7,5.7,2.9,20.0,amp=0.03,lean=0.18)               # rounded crown
terrace(bm,-6.3,14.9,3.25,3.0,16.9,amp=0.04,lean=0.07)           # left cheek: one tall cliff straight down
terrace(bm,6.1,14.9,3.0,2.9,16.9,amp=0.04,lean=0.07)             # right cheek: tall cliff ...
terrace(bm,7.3,14.7,2.5,2.4,14.3,amp=0.05,lean=0.07)             # ... with one small step below it
_t=bmesh.new()
for sx_ in (-1,1):
    terrace(_t,0,0,1,1,1); terrace(_t,0,0,1,1,1)                  # keep the random sequence of earlier versions
    for k,(r_,z_) in enumerate([(2.5,21.2),(1.9,22.5),(1.4,23.6),(1.0,24.4)]):
        terrace(bm,sx_*(4.5+0.25*k),16.0,r_,r_*0.8,z_,amp=0.07,lean=0.22)
_t.free()
# ---------------- small islets and sea stacks around the island ----------------
for (ix,iy,ir,ih) in [(-35,-6,2.6,2.2),(-31,12,1.8,3.2),(34,-9,2.2,1.8),(36,8,2.9,2.6),(-12,-25,1.5,1.4),(15,-26,2.0,1.6),(-27,-17,1.2,2.4),(29,-18,1.4,2.8),(-37,3,1.1,1.6),(31,17,1.6,3.6)]:
    terrace(bm,ix,iy,ir*1.5,ir*1.3,0.4,lean=0.3); terrace(bm,ix+0.2,iy+0.3,ir,ir*0.85,ih*0.6,lean=0.2)
    if ih>2: terrace(bm,ix+0.3,iy+0.5,ir*0.6,ir*0.55,ih,lean=0.2)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
floors=[('c%d'%i,(ZC[i] if i<4 else 14.8),YF[i]+2.2,5) for i in range(5)]+[('face',19.8,13.0,6.5)]
me=bpy.data.meshes.new('island'); bm.to_mesh(me); bm.free()
isl=add_obj('Island',me)
m=isl.modifiers.new('rm','REMESH'); m.mode='VOXEL'; m.voxel_size=0.2
m=isl.modifiers.new('sm','SMOOTH'); m.factor=0.7; m.iterations=4
dg=bpy.context.evaluated_depsgraph_get(); nf=len(isl.evaluated_get(dg).data.polygons)
m=isl.modifiers.new('dc','DECIMATE'); m.ratio=min(1,30000/nf)
dg=bpy.context.evaluated_depsgraph_get(); newme=bpy.data.meshes.new_from_object(isl.evaluated_get(dg))
isl.modifiers.clear(); isl.data=newme
for p in newme.polygons: p.use_smooth=False
print('faces',len(newme.polygons))
dg=bpy.context.evaluated_depsgraph_get(); bvh=BVHTree.FromObject(isl,dg)
def ground(x,y):
    h=bvh.ray_cast(Vector((x,y,60)),Vector((0,0,-1))); return h[0].z if h[0] else None
def wall_y(x,z):
    h=bvh.ray_cast(Vector((x,-60,z)),Vector((0,1,0))); return h[0].y if h[0] else None
# terrain material: sand low / grass up / rock side
mt=bpy.data.materials.new('Terrain'); mt.use_nodes=True; nt=mt.node_tree; N=nt.nodes; L=nt.links
bsdf=N['Principled BSDF']; bsdf.inputs['Roughness'].default_value=1
geo=N.new('ShaderNodeNewGeometry'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'],sep.inputs[0])
sp=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'],sp.inputs[0])
def ramp(src,pos):
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; r.color_ramp.elements[1].position=pos; L.new(src,r.inputs[0]); return r.outputs[0]
def mix(a,b,f):
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'
    for nm_,v in (('A',a),('B',b)):
        if isinstance(v,tuple): mx.inputs[nm_].default_value=(*v,1)
        else: L.new(v,mx.inputs[nm_])
    L.new(f,mx.inputs['Factor']); return mx.outputs['Result']
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=0.25
mp=N.new('ShaderNodeMapRange'); mp.inputs[1].default_value=0; mp.inputs[2].default_value=1.2; L.new(sp.outputs['Z'],mp.inputs[0])
g=mix((0.30,0.47,0.14),(0.47,0.58,0.16),ramp(nz.outputs['Fac'],0.5))
top=mix((0.86,0.76,0.50),g,ramp(mp.outputs[0],0.52))
rock=mix((0.47,0.38,0.33),(0.38,0.30,0.29),ramp(nz.outputs['Fac'],0.48))
L.new(mix(rock,top,ramp(sep.outputs['Z'],0.8)),bsdf.inputs['Base Color'])
isl.data.materials.append(mt)
# ---------------- water ----------------
WM=flat_mat('water',(0.45,0.78,0.88),emit=0.25); SEA=flat_mat('sea',(0.16,0.42,0.50),emit=0.55)
sb=bmesh.new(); box(sb,0,0,0.05,400,400,0.1); sm=bpy.data.meshes.new('sea'); sb.to_mesh(sm); add_obj('Sea',sm,SEA)
wb=bmesh.new()
def disc(bm_,x,y,z,rx,ry):
    r=bmesh.ops.create_cone(bm_,segments=14,radius1=1,radius2=1,depth=0.14,cap_ends=True)
    for v in r['verts']: v.co=Vector((v.co.x*rx+x,v.co.y*ry+y,v.co.z+z))
tops=[0.95]+[f[1] for f in floors[:5]]
for i in range(5):
    zlo=tops[i]; zhi=tops[i+1] if i<4 else 15.55
    xi=0.45*(-1)**i; wdt=random.uniform(0.9,1.4)
    if i==4: xi=0.0                                   # top fall comes straight out of the middle of the mouth
    y=wall_y(xi,(zlo+zhi)/2) or floors[i][2]
    box(wb,xi,y-0.12,(zlo+zhi)/2,wdt,0.22,zhi-zlo+0.15)
    box(wb,xi+(0.25 if i<4 else 0),y-0.2,zlo+(zhi-zlo)*0.3,wdt*0.5,0.2,(zhi-zlo)*0.6)       # side trickle
    gz=ground(xi,y-1.3) or zlo
    disc(wb,xi*0.4,y-1.25,gz+0.08,random.uniform(1.5,2.1),random.uniform(1.0,1.3))
for k in range(12):                                                   # winding stream across the beach
    t=k/11; yy=3.6-5.4*t; xx=0.7*math.sin(t*5.5)
    disc(wb,xx,yy,(ground(xx,yy) or 0.3)+0.07,0.75+0.25*t,0.6)
wm_=bpy.data.meshes.new('water'); wb.to_mesh(wm_); add_obj('Waterfall',wm_,WM)
# ---------------- face hint, landmarks ----------------
DK=flat_mat('dark',(0.015,0.012,0.02)); GL=flat_mat('glow',(1.0,0.65,0.25),emit=3)
ST=flat_mat('stone',(0.80,0.78,0.72)); WD=flat_mat('wood',(0.42,0.27,0.15)); RK=flat_mat('rockprop',(0.5,0.42,0.38))
fb=bmesh.new(); gb=bmesh.new(); st=bmesh.new(); wd=bmesh.new(); rk=bmesh.new()
cut=bmesh.new(); eyes=[]                                # eye caves: really carved into the rock
for sx_,ew,eh,ez,exx in ((-1,1.4,1.1,17.7,3.45),(1,1.2,1.3,17.75,3.3)):     # left: wide and low, right: narrow and tall
    ex=sx_*exx; wy=wall_y(ex,18.0); eyes.append((sx_,ex,wy)); ang=-sx_*0.14      # outer corner higher, like a cat's eye
    res=bmesh.ops.create_icosphere(cut,subdivisions=3,radius=1)
    for v in res['verts']:
        x_,y_,z_=v.co.x*ew*(1+random.uniform(-.12,.12)),v.co.y*2.4,max(v.co.z*eh*(1+random.uniform(-.08,.08)),-0.3)
        v.co=Vector((x_*math.cos(ang)+z_*math.sin(ang)+ex,y_+wy+1.0,-x_*math.sin(ang)+z_*math.cos(ang)+ez))
cm_=bpy.data.meshes.new('cut'); cut.to_mesh(cm_); cobj=add_obj('Cutter',cm_)
n_before=len(isl.data.polygons); nm2=None
for solver in ('EXACT','MANIFOLD','FLOAT'):
    md=isl.modifiers.new('cut','BOOLEAN'); md.operation='DIFFERENCE'; md.object=cobj
    try: md.solver=solver
    except Exception as e: isl.modifiers.clear(); continue
    dg=bpy.context.evaluated_depsgraph_get(); cand=bpy.data.meshes.new_from_object(isl.evaluated_get(dg)); isl.modifiers.clear()
    print('boolean',solver,n_before,'->',len(cand.polygons))
    if len(cand.polygons)>n_before*0.9: nm2=cand; break
if nm2 is None: nm2=isl.data; print('boolean failed, caves not carved')
isl.data=nm2; bpy.data.objects.remove(cobj)
for p in nm2.polygons: p.use_smooth=False
for (sx_,ex,wy) in eyes:
    blob(fb,(ex,wy+1.5,18.2),1.3,sq=(1.0,0.6,1.0),sub=2,jit=0.05)            # black depth at the back of the cave
    for q in range(3):                                                        # a few rocks on the cave floor / lip
        blob(rk,(ex+random.uniform(-0.9,0.9),wy-0.1+random.uniform(0,0.5),17.45+random.uniform(0,0.08)),random.uniform(0.14,0.26),sub=1,jit=0.3)
wy=wall_y(0,16.9)                                    # nose: a rough wedge-shaped boulder, wide on top, narrow below
res=bmesh.ops.create_icosphere(rk,subdivisions=2,radius=1)
for v in res['verts']:
    t=(v.co.z+1)/2; k=1+random.uniform(-0.14,0.14)
    v.co=Vector((v.co.x*0.85*(0.25+0.75*t)*k,v.co.y*0.55*k,v.co.z*0.55*k))+Vector((0,wy-0.55,17.05))
for sx_,mr in ((-1,0.95),(1,0.82)):                       # muzzle: two big boulders under the nose
    wy2=wall_y(sx_*0.9,16.2) or wy
    res=bmesh.ops.create_icosphere(rk,subdivisions=2,radius=1)
    for v in res['verts']:
        k=1+random.uniform(-0.13,0.13)
        v.co=Vector((v.co.x*mr*1.05*k,v.co.y*mr*0.75*k,v.co.z*mr*0.8*k))+Vector((sx_*(0.2+mr*0.85),wy2-0.65,16.25+random.uniform(-0.03,0.03)))
blob(fb,(0,(wall_y(0,15.6) or wy)+0.1,15.6),0.5,sq=(1.3,0.7,0.6),sub=2,jit=0.15)   # dark gap where the water comes out
zf=ground(0,15.6); r=bmesh.ops.create_cone(st,segments=10,radius1=0.9,radius2=0.9,depth=0.35)
for v in r['verts']: v.co+=Vector((0,15.6,zf+0.17))
ze=ground(-5.25,16.0); 
for (dx,dy,h) in [(-0.6,0,1.4),(0.5,0.2,1.0),(0,-0.7,0.6)]: box(st,-5.25+dx*0.55,16.0+dy*0.5,ze+h*0.4,0.26,0.26,h*0.8)
box(st,-5.3,16.0,ze+1.2,0.95,0.26,0.22)
# big tree on right ear
LF=flat_mat('orange',(0.85,0.45,0.08)); lf=bmesh.new(); ze=ground(5.25,16.0)
box(wd,5.25,16.0,ze+1.0,0.45,0.45,2.0)
for k in range(6): blob(lf,(5.25+random.uniform(-1,1),16.0+random.uniform(-.6,.6),ze+2.3+random.uniform(0,0.9)),0.95,sq=(1,1,0.8))
# raft, wreck, stepping stones
box(wd,-6,-4.5,0.22,2.2,1.6,0.18,rz=0.3); box(wd,-6,-4.5,0.9,0.1,0.1,1.3)
box(wd,8.5,0.2,0.7,3.6,1.3,1.0,rz=0.5,tilt=0.25); box(wd,8.3,0.6,1.9,0.14,0.14,2.8,tilt=0.3)
for k in range(4): blob(rk,(-1.35+0.9*k,1.6+random.uniform(-.2,.2),0.45),0.34,sq=(1,1,0.45),jit=0.05)
for nm_,b_,m_ in (('FaceHoles',fb,DK),('Stone',st,ST),('Wood',wd,WD),('RockProps',rk,RK),('BigTreeLeaves',lf,LF)):
    me_=bpy.data.meshes.new(nm_); b_.to_mesh(me_); add_obj(nm_,me_,m_)
# ---------------- trees (placeholder scatter) ----------------
mats={k:flat_mat(k,c) for k,c in {'trunk':(0.28,0.17,0.12),'pine':(0.08,0.30,0.24),'pine2':(0.13,0.38,0.22),'yellow':(0.78,0.62,0.10),'orange2':(0.85,0.42,0.08)}.items()}
parts={k:bmesh.new() for k in mats}
def pine(x,y,z,h):
    r=bmesh.ops.create_cone(parts['trunk'],segments=5,radius1=0.07*h,radius2=0.05*h,depth=0.5*h)
    for v in r['verts']: v.co+=Vector((x,y,z+0.2*h))
    b=parts[random.choice(['pine','pine2'])]
    for k in range(3):
        r=bmesh.ops.create_cone(b,segments=6,radius1=(0.42-0.1*k)*h,radius2=0,depth=0.5*h)
        for v in r['verts']: v.co+=Vector((x,y,z+(0.5+0.27*k)*h))
def rtree(x,y,z,h):
    r=bmesh.ops.create_cone(parts['trunk'],segments=5,radius1=0.07*h,radius2=0.05*h,depth=0.6*h)
    for v in r['verts']: v.co+=Vector((x,y,z+0.3*h))
    b=parts[random.choice(['yellow','orange2'])]
    for k in range(2): blob(b,(x+random.uniform(-.2,.2)*h,y,z+(0.75+0.15*k)*h),0.36*h,sq=(1,1,0.8))
n=0
while n<560:
    x=random.uniform(-39,39); y=random.uniform(-27,20)
    z=ground(x,y)
    if z is None or z<0.7: continue
    onm=abs(x)<13 and y>3
    if onm and (abs(x)<2.8 or random.random()<0.55 or z>15.2): continue
    zz=ground(x+0.4,y); 
    if zz is None or abs(zz-z)>0.4: continue
    (pine if random.random()<0.6 else rtree)(x,y,z,random.uniform(1.3,2.0)); n+=1
for k,b in parts.items():
    me_=bpy.data.meshes.new(k); b.to_mesh(me_); b.free(); add_obj('Tree_'+k,me_,mats[k])
# cat for scale on the beach
cb=bmesh.new(); cz=ground(-3.5,1.2)
blob(cb,(-3.5,1.2,cz+0.17),0.17,sub=2,jit=0); blob(cb,(-3.5,1.1,cz+0.37),0.15,sub=2,jit=0)
cm=bpy.data.meshes.new('cat'); cb.to_mesh(cm); add_obj('CatScale',cm,flat_mat('cat',(1,1,1),emit=1))
# ---------------- light / camera ----------------
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); col.objects.link(sun)
sun.data.energy=4.2; sun.data.color=(1.0,0.88,0.72); sun.data.angle=0.02; sun.rotation_euler=(math.radians(58),0,math.radians(48))
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True
bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.45,0.45,0.75,1); bg.inputs[1].default_value=0.8
cam=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam')); col.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=84
th=math.radians(60); tgt=Vector((0,3,11.5)); fwd=Vector((0,math.sin(th),-math.cos(th)))
cam.location=tgt-fwd*120; cam.rotation_euler=(th,0,0); cam.data.clip_end=600
sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=False; sc.cycles.max_bounces=2
sc.render.resolution_x=640; sc.render.resolution_y=360
sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=0.01; sc.view_settings.view_transform='Standard'
sc.render.filepath=os.path.join(OUT, 'raw10.png')
bpy.context.view_layer.update()
lab=[]
names=[('해변 0층 · 4칸',0.9,1.0,13.5)]+[(n_,z,y,hw) for (n_,z,y,hw) in floors]+[('두 귀 7층 · 5칸',23.3,14.6,6.2)]
cells={'숲 1층':'숲 1층 · 5칸','숲 2층':'숲 2층 · 5칸','절벽 3층':'절벽 3층 · 4칸','절벽 4층':'절벽 4층 · 4칸','절벽 5층':'절벽 5층 · 5칸','얼굴 벽 6층':'얼굴 벽 6층 · 7칸'}
for (n_,z,y,hw) in names:
    p=world_to_camera_view(sc,cam,Vector((hw,y+1,z))); lab.append(dict(name=cells.get(n_,n_),u=p.x,v=p.y))
p=world_to_camera_view(sc,cam,Vector((0,15.2,20.2))); lab.append(dict(name='제단 · 도착',u=p.x,v=p.y,top=True))
json.dump(lab,open(os.path.join(OUT, 'labels.json'),'w'),ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nyangbong_island_blockout_v10.blend'))
bpy.ops.render.render(write_still=True)
