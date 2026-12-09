import bpy, bmesh, random, math, json
import os
# 저장 위치: 저장소 art/island/ (2026-12-09 다른 대화창에서 옮겨 오며 경로를 저장소 기준으로 바꿈)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art', 'island')
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
col=sc.collection
def add_obj(name,mesh):
    o=bpy.data.objects.new(name,mesh); col.objects.link(o); return o
def box(bm,cx,cy,cz,sx,sy,sz,rz=0,tilt=0):
    r=bmesh.ops.create_cube(bm,size=1)
    M=Euler((random.uniform(-tilt,tilt),random.uniform(-tilt,tilt),rz)).to_matrix()
    for v in r['verts']:
        v.co=M@Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))+Vector((cx,cy,cz))
def blob(bm,c,r,sq=(1,1,1),sub=1,jit=0.15):
    res=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in res['verts']:
        k=1+random.uniform(-jit,jit)
        v.co=Vector((v.co.x*r*sq[0]*k,v.co.y*r*sq[1]*k,v.co.z*r*sq[2]*k))+Vector(c)
# ---------- mountain mass ----------
H=2.2; BACK=9
shelves=[(-11,11,-6,0.0),(-6.6,6.6,0.0,H),(-5.2,4.6,2.1,2*H),(-2.6,2.9,4.2,3*H)]
bm=bmesh.new()
for i,(x0,x1,yf,zt) in enumerate(shelves):
    if i==0:
        box(bm,0,(yf+BACK)/2,-0.6,x1-x0,BACK-yf,1.2); continue
    x=x0
    while x<x1:
        w=random.uniform(1.1,2.6); w=min(w,x1-x+0.3)
        edge=min(x-x0,x1-(x+w))
        yfo=yf+random.uniform(-0.6,0.6)+(0.9 if edge<0.2 else 0)
        z=zt+random.uniform(-0.08,0.08)
        n0=len(bm.verts); box(bm,x+w/2,(yfo+BACK)/2,(z-1)/2,w+0.7,BACK-yfo,z+1,rz=random.uniform(-0.12,0.12),tilt=0.0)
        bm.verts.ensure_lookup_table(); lean=random.uniform(0.35,0.8)
        for v in bm.verts[n0:]:
            if v.co.z<z-0.5 and v.co.y<yfo+1: v.co.y-=lean
        # mid-wall mini ledges / embedded rocks away from the routes
        if not any(abs(x+w/2-rx)<1.5 for rx in (0.5,-2.8,2.6,0.0)):
            for q in range(2):
                s_=random.uniform(0.6,1.1); hz=zt-H+random.uniform(0.5,1.6)
                box(bm,x+random.uniform(0.2,w-0.2),yfo-0.35+random.uniform(-0.2,0.2),hz-s_*0.5,s_*1.4,s_*1.3,s_,rz=random.uniform(0,3),tilt=0.2)
        x+=w
    # boulders half-buried at wall base and on the sides
    for k in range(7):
        bx=random.uniform(x0-0.6,x1+0.6)
        if any(abs(bx-rx)<1.3 for rx in (0.5,-2.8,2.6,0.0)): continue
        s=random.choice([0.5,0.7,1.0,1.3])
        box(bm,bx,yf-0.1+random.uniform(-0.3,0.2),zt-H+s*0.35,s*1.3,s*1.1,s,rz=random.uniform(0,3),tilt=0.25)
    for sx_ in (x0,x1):
        for k in range(3):
            s=random.uniform(0.8,1.6)
            box(bm,sx_+random.uniform(-0.5,0.5),yf+random.uniform(0.5,4),zt-H+s*0.4+random.uniform(0,0.9),s,s*1.2,s,rz=random.uniform(0,3),tilt=0.3)
me=bpy.data.meshes.new('mass'); bm.to_mesh(me); bm.free()
mass=add_obj('Mountain',me)
m=mass.modifiers.new('rm','REMESH'); m.mode='VOXEL'; m.voxel_size=0.11
m=mass.modifiers.new('sm','SMOOTH'); m.factor=0.9; m.iterations=10
dg=bpy.context.evaluated_depsgraph_get()
nf=len(mass.evaluated_get(dg).data.polygons)
m=mass.modifiers.new('dc','DECIMATE'); m.ratio=min(1,9000/nf)
dg=bpy.context.evaluated_depsgraph_get()
newme=bpy.data.meshes.new_from_object(mass.evaluated_get(dg))
mass.modifiers.clear(); mass.data=newme
for p in newme.polygons: p.use_smooth=False
print('mass faces',len(newme.polygons))
dg=bpy.context.evaluated_depsgraph_get()
bvh=BVHTree.FromObject(mass,dg)
def ground(x,y):
    h=bvh.ray_cast(Vector((x,y,30)),Vector((0,0,-1)))
    return h[0].z if h[0] else None
def wall_y(x,z):
    h=bvh.ray_cast(Vector((x,-30,z)),Vector((0,1,0)))
    return h[0].y if h[0] else None
# ---------- materials ----------
def terrain_mat():
    mt=bpy.data.materials.new('Terrain'); mt.use_nodes=True
    nt=mt.node_tree; N=nt.nodes; L=nt.links
    bsdf=N['Principled BSDF']; bsdf.inputs['Roughness'].default_value=1
    geo=N.new('ShaderNodeNewGeometry'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'],sep.inputs[0])
    ramp=N.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation='CONSTANT'
    ramp.color_ramp.elements[1].position=0.80; L.new(sep.outputs['Z'],ramp.inputs[0])
    def noise(scale,th):
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=1
        r=N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; r.color_ramp.elements[1].position=th
        L.new(n.outputs['Fac'],r.inputs[0]); return r
    def mix(a,b,f):
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'
        if isinstance(a,tuple): mx.inputs['A'].default_value=(*a,1)
        else: L.new(a,mx.inputs['A'])
        if isinstance(b,tuple): mx.inputs['B'].default_value=(*b,1)
        else: L.new(b,mx.inputs['B'])
        L.new(f,mx.inputs['Factor']); return mx.outputs['Result']
    g=mix((0.30,0.47,0.14),(0.47,0.58,0.16),noise(0.9,0.52).outputs[0])
    g=mix(g,(0.70,0.47,0.22),noise(0.35,0.63).outputs[0])
    r=mix((0.47,0.38,0.33),(0.37,0.29,0.29),noise(0.6,0.5).outputs[0])
    L.new(mix(r,g,ramp.outputs[0]),bsdf.inputs['Base Color'])
    return mt
def flat_mat(name,c):
    mt=bpy.data.materials.new(name); mt.use_nodes=True
    b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=1
    return mt
TM=terrain_mat(); mass.data.materials.append(TM)
# ---------- footholds / route ----------
routes={'start':(0.5,0,[0.45,1.35,1.8,2.2]),
        'left(촘촘)':(-2.8,1,[0.45,0.9,1.35,1.8,2.2]),
        'right(큰점프)':(2.6,1,[0.9,2.2]),
        'top':(0.0,2,[0.45,0.9,1.8,2.2])}
cells=[]
fbm=bmesh.new()
for name,(rx,lvl,zs) in routes.items():
    prev=0
    for j,dz in enumerate(zs):
        z=lvl*H+dz; x=rx+(0.32 if j%2 else -0.32)
        cost=round((dz-prev)/0.45); prev=dz
        if dz>=H-0.01:   # arrival on the shelf
            y=shelves[lvl+1][2]+0.75; zz=ground(x,y); cells.append((name,x,y,zz,cost,True)); continue
        wy=wall_y(x,z-0.1)
        res=bmesh.ops.create_cube(fbm,size=1)
        M=Euler((0,0,random.uniform(-0.25,0.25))).to_matrix()
        for v in res['verts']:
            tap=0.8 if v.co.z<0 else 1
            v.co=M@Vector((v.co.x*0.95*tap,v.co.y*0.9*tap,v.co.z*0.34))+Vector((x,wy-0.2,z-0.17))
        cells.append((name,x,wy-0.3,z,cost,False))
fme=bpy.data.meshes.new('footholds'); fbm.to_mesh(fme); fbm.free()
fo=add_obj('Footholds',fme); fo.data.materials.append(TM)
bv=fo.modifiers.new('b','BEVEL'); bv.width=0.05; bv.segments=1
# ---------- scatter: trees, bushes ----------
mats={k:flat_mat(k,c) for k,c in {'trunk':(0.28,0.17,0.12),'pine':(0.08,0.30,0.24),'pine2':(0.13,0.38,0.22),
      'leaf':(0.25,0.48,0.16),'yellow':(0.78,0.62,0.10),'orange':(0.85,0.42,0.08),'bush':(0.20,0.42,0.18),'flower':(0.95,0.93,0.85)}.items()}
parts={k:bmesh.new() for k in mats}
route_x={0:[0.5],1:[-2.8,2.6],2:[0.0],3:[]}
def pine(x,y,z,h):
    b=parts['trunk']; r=bmesh.ops.create_cone(b,segments=6,radius1=0.07*h,radius2=0.05*h,depth=0.5*h,cap_ends=True)
    for v in r['verts']: v.co+=Vector((x,y,z+0.2*h))
    b=parts[random.choice(['pine','pine2'])]
    for k in range(3):
        r=bmesh.ops.create_cone(b,segments=7,radius1=(0.42-0.1*k)*h,radius2=0,depth=0.5*h,cap_ends=True)
        for v in r['verts']: v.co+=Vector((x,y,z+(0.5+0.27*k)*h))
def round_tree(x,y,z,h):
    b=parts['trunk']; r=bmesh.ops.create_cone(b,segments=6,radius1=0.07*h,radius2=0.05*h,depth=0.6*h,cap_ends=True)
    for v in r['verts']: v.co+=Vector((x,y,z+0.3*h))
    b=parts[random.choice(['leaf','yellow','orange','orange'])]
    for k in range(3):
        blob(b,(x+random.uniform(-.2,.2)*h,y+random.uniform(-.15,.15)*h,z+(0.7+0.12*k)*h),0.33*h,sq=(1,1,0.8))
def bush(x,y,z,s):
    for k in range(3): blob(parts['bush'],(x+random.uniform(-.25,.25)*s,y+random.uniform(-.2,.2)*s,z+0.12*s),0.28*s,sq=(1,1,0.7))
for lvl,(x0,x1,yf,zt) in enumerate(shelves):
    yb=shelves[lvl+1][2] if lvl<3 else yf+3.5
    n={0:70,1:26,2:16,3:6}[lvl]
    xa,xb=(x0,x1) if lvl else (-10.5,10.5)
    for k in range(n):
        x=random.uniform(xa+0.4,xb-0.4); y=random.uniform(yf+0.5,yb-0.25)
        if lvl==0: y=random.uniform(-5.5,-0.4); 
        if lvl==0 and random.random()<0.35: x=random.choice([-1,1])*random.uniform(6.8,10.5); y=random.uniform(-3,7)
        if any(abs(x-rx)<1.25 for rx in route_x[lvl]) and y>yb-2.2: continue     # keep the wall above a route visible
        if lvl>0 and any(abs(x-rx)<0.9 for rx in route_x[lvl-1]) and y<yf+1.6: continue  # landing spot clear
        if lvl==1 and -2.2<x<2.0 and yf+0.5<y<yf+1.5: continue    # path along shelf to the fork
        if lvl==0 and abs(x-0.5)<1.6 : continue
        z=ground(x,y)
        if z is None or abs(z-zt)>0.25: continue
        t=random.random(); far=abs(x)>abs(xb)*0.55 or lvl==0
        if t<0.35 and far: pine(x,y,z,random.uniform(1.4,2.2))
        elif t<0.6 and far: round_tree(x,y,z,random.uniform(1.1,1.6))
        elif t<0.85: bush(x,y,z,random.uniform(0.6,1.1))
        else:
            for q in range(5): blob(parts['flower'],(x+random.uniform(-.3,.3),y+random.uniform(-.3,.3),z+0.05),0.045,sub=1,jit=0)
for k,b in parts.items():
    me=bpy.data.meshes.new(k); b.to_mesh(me); b.free(); o=add_obj('Scatter_'+k,me); o.data.materials.append(mats[k])
# ---------- cat stand-in (0.5 tall) ----------
cb=bmesh.new(); cx,cy=-0.3,shelves[1][2]+0.8; cz=ground(cx,cy)
blob(cb,(cx,cy,cz+0.17),0.17,sq=(1,1.2,1),sub=2,jit=0); blob(cb,(cx,cy-0.1,cz+0.37),0.15,sub=2,jit=0)
for s in (-1,1):
    r=bmesh.ops.create_cone(cb,segments=4,radius1=0.06,radius2=0,depth=0.1); 
    for v in r['verts']: v.co+=Vector((cx+s*0.09,cy-0.1,cz+0.52))
cme=bpy.data.meshes.new('cat'); cb.to_mesh(cme); cb.free(); cat=add_obj('CatStandIn',cme); cat.data.materials.append(flat_mat('cat',(0.95,0.9,0.8)))
# ---------- light, camera, render ----------
sun=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')); col.objects.link(sun)
sun.data.energy=4.5; sun.data.color=(1.0,0.86,0.68); sun.data.angle=0.02
sun.rotation_euler=(math.radians(62),0,math.radians(52))
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True
bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.42,0.40,0.75,1); bg.inputs[1].default_value=0.75
cam=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam')); col.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=21
th=math.radians(60); tgt=Vector((0,3.2,3.6)); fwd=Vector((0,math.sin(th),-math.cos(th)))
cam.location=tgt-fwd*40; cam.rotation_euler=(th,0,0); cam.data.clip_end=200
sc.render.engine='CYCLES'; sc.cycles.samples=48; sc.cycles.use_denoising=False; sc.cycles.max_bounces=2
sc.render.resolution_x=640; sc.render.resolution_y=360; sc.render.film_transparent=True
sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=0.01
sc.view_settings.view_transform='Standard'
sc.render.filepath=os.path.join(OUT, 'raw.png')
bpy.context.view_layer.update()
out=[]
for (name,x,y,z,cost,shelf) in cells:
    p=world_to_camera_view(sc,cam,Vector((x,y,z+0.05))); out.append(dict(route=name,u=p.x,v=p.y,cost=cost,shelf=shelf))
json.dump(out,open(os.path.join(OUT, 'cells.json'),'w'),ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nyang_terrain_test.blend'))
bpy.ops.render.render(write_still=True)
