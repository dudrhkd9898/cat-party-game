# 모션 훑어보기: python3 sheet.py 파일.blend 클립 "초,초,…" out.png [보는 각도 az,el]
import bpy, numpy as np, math, cv2, sys, os, tempfile
from mathutils import Matrix, Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from anim import *
blend,clip,ts,out=sys.argv[1:5]; az,el=[float(x) for x in (sys.argv[5] if len(sys.argv)>5 else '0,24').split(',')]; bpy.ops.wm.open_mainfile(filepath=blend); A=bpy.data.objects['CatRig']; R,d=load(A); A.animation_data_clear(); sc=bpy.context.scene; c,lp=CLIPS[clip](); Q=poses(c,lp,R,d); T=[float(x) for x in ts.split(',')]
def apply(P):
    for pb in A.pose.bones: pb.matrix_basis=Matrix()
    for b,q in P.items(): A.pose.bones[b].matrix_basis=Matrix(R.basis(b,q).tolist())
    bpy.context.view_layer.update()
sc.render.engine='CYCLES'; sc.cycles.samples=10; sc.cycles.use_denoising=True; sc.cycles.max_bounces=2; sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=330,330; sc.render.resolution_percentage=100
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.50,.62,.64,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
l=bpy.data.lights.new('l','SUN'); l.energy=2.4; l.angle=.2; o=bpy.data.objects.new('l',l); o.rotation_euler=(math.radians(42),0,math.radians(-38)); sc.collection.objects.link(o)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-.462,TOP/2)); k=bpy.context.object; k.scale=(1.0,.416,TOP); m=bpy.data.materials.new('w'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.52,.31,.16,1); k.data.materials.append(m)
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=1.75; co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; a,e=math.radians(az),math.radians(el); v=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); C=Vector((0,-.1,.72)); co.location=C+v*5; co.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); I=[]
for t in T: apply(Q[min(int(round(t*FPS)),len(Q)-1)]); sc.render.filepath=os.path.join(tempfile.gettempdir(),f'_s{clip}.png'); bpy.ops.render.render(write_still=True); x=cv2.imread(sc.render.filepath); cv2.putText(x,f'{t:.2f}',(8,24),0,.7,(30,30,30),2,cv2.LINE_AA); I.append(x)
n=6
while len(I)%n: I.append(np.zeros_like(I[0]))
cv2.imwrite(out,np.vstack([np.hstack(I[i:i+n]) for i in range(0,len(I),n)]))
