# 그림과 같은 자리·같은 카메라에서 렌더해 나란히: python3 cmpref.py boss.blend out.png [front|all] [확대]
import bpy, numpy as np, math, sys, cv2
from mathutils import Vector, Matrix
f,out,what=sys.argv[1:4]; Z=float(sys.argv[4]) if len(sys.argv)>4 else 2.4; bpy.ops.wm.open_mainfile(filepath=f); sc=bpy.context.scene; A=bpy.data.objects['CatRig']; A.animation_data_clear(); [pb.matrix_basis.identity() for pb in A.pose.bones]; bpy.context.view_layer.update(); O=np.load('base.npz'); s,off=float(O['s']),O['off']; qc=np.load('cam.npz')['q']
def turn(b,deg,axis):
    pb=A.pose.bones[b]; m0=A.matrix_world@pb.matrix; p=m0.to_translation(); pb.matrix=A.matrix_world.inverted()@(Matrix.Translation(p)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-p)@m0); bpy.context.view_layer.update()
for k,sg in (('l',1),('r',-1)): turn('upperarm_'+k,42.1*sg,'Y'); turn('lowerarm_'+k,4.4*sg,'Y'); turn('hand_'+k,-13.5*sg,'Y')
sc.render.engine='CYCLES'; sc.cycles.samples=28; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.052,.052,.052,1); bg.inputs[1].default_value=1
# 배경은 어둡게 보이되 빛은 밝게
lp=w.node_tree.nodes.new('ShaderNodeLightPath'); mx=w.node_tree.nodes.new('ShaderNodeMixRGB'); mx.inputs[1].default_value=(.36,.35,.36,1); mx.inputs[2].default_value=(.052,.052,.052,1); w.node_tree.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); w.node_tree.links.new(mx.outputs[0],bg.inputs[0])
def area(p,e,sz,c): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=c; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector((0,0,.6))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); return o
area((-1.6,-2.6,2.7),62,1.6,(1,.965,.90)); area((2.4,1.0,1.6),26,1.2,(.86,.80,1.)); area((.2,2.6,2.2),30,1.6,(1,.98,.96))
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; ref=cv2.imread('ref_bare.png'); rows=[]
M=np.load('masks.npz'); d=np.load('manul_apose.npz')['v']
for k in (('front','side','back','top') if what=='all' else ('front',)):
    x0,y0,x1,y1=[int(a) for a in M[k+'_box']]; W,H=x1-x0,y1-y0; r=sc.render; r.resolution_x,r.resolution_y=int(W*Z),int(H*Z); r.resolution_percentage=100
    if k=='front':
        D,fp,th,h,cx,cy=qc; c_,si=math.cos(th),math.sin(th); co.location=Vector((0,-D*c_*s,(h-D*si)*s+off[2])); co.rotation_euler=Vector((0,c_,si)).to_track_quat('-Z','Y').to_euler(); cd.type='PERSP'; cd.sensor_fit='HORIZONTAL'; cd.sensor_width=36; cd.lens=fp/W*36; cd.shift_x=(W/2-(cx-x0))/W; cd.shift_y=((cy-y0)-H/2)/W
    else:
        S,sh=dict(back=(157.6,(.4,.4)),side=(132.1,(.5,.4)),top=(164.6,(-.1,.2)))[k]; P={'back':np.stack([-d[:,0],-d[:,2]],1),'side':np.stack([d[:,1],-d[:,2]],1),'top':np.stack([d[:,0],-d[:,1]],1)}[k]; pc=(P.min(0)+P.max(0))/2; ys,xs=np.where(M[k]); c=np.array([(xs.min()+xs.max()+1)/2,(ys.min()+ys.max()+1)/2])+sh; m=((np.array([W/2,H/2])-c)/S+pc)*s; dr={'back':(0,1,0),'side':(-1,0,0),'top':(0,0,1)}[k]
        cen={'back':(-m[0],0,-m[1]+off[2]),'side':(0,m[0],-m[1]+off[2]),'top':(m[0],-m[1],.6)}[k]; dv=Vector({'back':(0,1,0),'side':(1,0,0),'top':(0,0,1)}[k]); 
        if k=='side': dv=Vector((1,0,0))
        cd.type='ORTHO'; cd.shift_x=cd.shift_y=0; cd.sensor_fit='HORIZONTAL'; cd.ortho_scale=W/S*s; co.location=Vector(cen)+dv*4; co.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler() if k!='top' else (0,0,0)
    r.filepath='_cmp.png'; bpy.ops.render.render(write_still=True); a=cv2.imread('_cmp.png'); b=cv2.resize(ref[y0:y1,x0:x1],(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC); t=np.hstack([b,a]); rows.append(t)
h=max(t.shape[0] for t in rows); cv2.imwrite(out,rows[0] if len(rows)==1 else np.hstack([cv2.resize(t,(int(t.shape[1]*h/t.shape[0]),h),interpolation=cv2.INTER_AREA) for t in rows[1:]]) if False else np.vstack([cv2.copyMakeBorder(t,0,0,0,max(q.shape[1] for q in rows)-t.shape[1],cv2.BORDER_CONSTANT,value=(40,40,40)) for t in rows]))
