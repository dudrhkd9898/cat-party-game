# 부위('+os.environ.get('PARTS','parts.pkl')+')를 블렌더로 찍기: python3 rend.py <결과 앞이름> <보기,…> [눈 0~1] [입 0~1] ; TEX=1 이면 그림 입힘
import bpy, numpy as np, sys, json, os, pickle
from mathutils import Matrix, Vector
os.chdir('/home/claude/work/dog'); parts=pickle.load(open(''+os.environ.get('PARTS','parts.pkl')+'','rb')); out,views=sys.argv[1],sys.argv[2].split(','); kE=float(sys.argv[3]) if len(sys.argv)>3 else 0; kM=float(sys.argv[4]) if len(sys.argv)>4 else 0; TEX=os.environ.get('TEX')=='1'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
COL=dict(fur=(.66,.65,.63),lip=(.4,.35,.34),mouth=(.25,.09,.09),tongue=(.75,.35,.35),eye=(.8,.8,.8),lash=(.03,.03,.03),nose=(.13,.12,.12),collar=(.30,.3,.3),gold=(.42,.4,.35),pad=(.24,.22,.22),brow=(.72,.7,.68))
if TEX:
    T=np.load(''+os.environ.get('UVS','uv.npz')+'',allow_pickle=True)['uv'].item()
def mat(k):
    if k in bpy.data.materials: return bpy.data.materials[k]
    m=bpy.data.materials.new(k); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*COL[k],1); b.inputs['Roughness'].default_value=.86 if k not in('eye','nose','gold','tongue') else dict(eye=.25,nose=.45,gold=.4,tongue=.5)[k]; b.inputs['Specular IOR Level'].default_value=.18 if k!='eye' else .5
    if TEX:
        i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load('/home/claude/work/dog/'+os.environ.get('IMG','bulldog_color.png')+'',check_existing=True); m.node_tree.links.new(i.outputs[0],b.inputs[0])
    return m
for nm,p in parts.items():
    v=p['v'].copy()
    if '눈 뜨기' in p['keys']: v+=kE*(p['keys']['눈 뜨기']-p['v'])
    if '입 벌리기' in p['keys']: v+=kM*(p['keys']['입 벌리기']-p['v'])
    me=bpy.data.meshes.new(nm); me.from_pydata(v.tolist(),[],p['P']); ms=list(dict.fromkeys(p['mat'])); [me.materials.append(mat(k)) for k in ms]; me.polygons.foreach_set('material_index',[ms.index(k) for k in p['mat']]); me.polygons.foreach_set('use_smooth',[True]*len(p['P'])); me.update()
    if TEX: u=me.uv_layers.new(name='UV'); u.data.foreach_set('uv',T[nm].astype('f4').ravel())
    o=bpy.data.objects.new(nm,me); S.collection.objects.link(o)
def light(loc,to,size,e): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); W.node_tree.nodes['Background'].inputs[1].default_value=float(os.environ.get('AMB','.27'))
g=bpy.data.meshes.new('g'); g.from_pydata([(-200,-200,-.01),(200,-200,-.01),(200,200,-.01),(-200,200,-.01)],[],[(0,1,2,3)]); G=bpy.data.objects.new('g',g); S.collection.objects.link(G); G.is_shadow_catcher=True
S.render.engine='CYCLES'; S.cycles.samples=int(os.environ.get('SMP','32')); S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'
J=json.load(open('cam.json')); C=dict(J['cam']); O=dict(J['org']); C.update(q=[16,1/90],q2=[20,1/90],q3=[14,1/90],belly=[0,1/160],game=[38,1/120],face=[8,1/90],zm=[4,1/90],ze=[5,1/90],zb=[8,1/90],zt=[10,1/90]); SZ=dict(front=(1440,1280),side=(2120,1280),back=(1440,1280),q=(1500,1150),q2=(1500,1150),q3=(1500,1150),belly=(1000,1500),game=(1500,1150),face=(1300,1150),zm=(1000,800),ze=(1000,800),zb=(1000,800),zt=(1000,800)); K=float(os.environ.get('K','.6')); O.update(q=[770,900,.62],q2=[720,800,.57],q3=[740,880,.62],belly=[500,770,.6],game=[750,560,.6],face=[650,1330,1.15],zm=[500,1750,2.6],ze=[950,1850,2.2],zb=[1080,1850,2.0],zt=[-1400,1500,2.0])
from view_dirs import cam
key=None; KL=float(os.environ.get('KEY','1'))
for v in views:
    e,inv=C[v]; r,u,d=cam(dict(game='front',face='front',zm='front',ze='side',zb='back',zt='side').get(v,v),e); w,h=SZ[v]; ox,oy,s=O[v]; D=1/inv; c=r*((w/2-ox)/(100*s))+u*((oy-h/2)/(100*s)); eye=c-d*D; cd=bpy.data.cameras.new('c'); cd.sensor_width=36; cd.sensor_fit='HORIZONTAL'; cd.lens=36*D/(w/(100*s)); cd.clip_end=2000; co=bpy.data.objects.new('c',cd); S.collection.objects.link(co); co.matrix_world=Matrix([[r[i],u[i],-d[i],eye[i]] for i in range(3)]+[[0,0,0,1]]); S.camera=co
    if key: [bpy.data.objects.remove(o) for o in key]
    T0=(0,0,4); P=lambda a,b,f:tuple(np.array(T0)+r*a+u*b-d*f); key=[light(P(-17,17,11),T0,float(os.environ.get('KS','7')),4300*KL),light(P(16,6,14),T0,16,620*KL),light(P(4,16,-16),T0,10,1500*KL)]; G.hide_render=v=='belly'
    S.render.resolution_x=int(w*K); S.render.resolution_y=int(h*K); S.render.filepath=f'/home/claude/work/dog/{out}_{v}.png'; bpy.ops.render.render(write_still=True)
