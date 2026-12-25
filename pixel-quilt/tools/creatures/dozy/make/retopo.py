# 회색 모양 → 네모 면(반쪽을 짜서 뒤집어 붙임). 얼굴과 발은 촘촘하게
from sdf import *
import bpy
from mesh import grid
L.tilt(0.); L.earon(0); v,f,n=grid(0,(-.3,-9.6,-.4),(6.6,11,11.4),.06)
# 촘촘하게 할 곳을 부풀린 공간에서 짬
CEN=[((1.0,-7.6,6.4),3.0,.55),((3.95,-6.4,.8),1.5,.75),((4.5,9.4,1.0),1.5,.75)]
def warp(p):
    q=p.copy()
    for c,R,k in CEN: d=p-np.array(c); r=np.linalg.norm(d,axis=1,keepdims=True); q+=d*k*np.exp(-(r/R)**2)
    return q
# 중심면에서 자르기
bpy.ops.wm.read_factory_settings(use_empty=True); import bmesh
bm=bmesh.new(); vs=[bm.verts.new(x) for x in v]; bm.verts.ensure_lookup_table(); [bm.faces.new([vs[i] for i in t]) for t in f]; g=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(1,0,0),clear_inner=True,dist=1e-5); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.004)
bmesh.ops.delete(bm,geom=[x for x in bm.verts if not x.link_faces],context='VERTS')
P=np.array([x.co[:] for x in bm.verts]); Q=warp(P); Q[np.abs(P[:,0])<1e-4,0]=0; [setattr(x,'co',q) for x,q in zip(bm.verts,Q)]
me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); print('반쪽',len(me.vertices),len(me.polygons),flush=True)
N=int(sys.argv[1]) if len(sys.argv)>1 else 4600
r=bpy.ops.object.quadriflow_remesh(target_faces=N,use_mesh_symmetry=False,use_preserve_sharp=False,use_preserve_boundary=True,smooth_normals=False,mode='FACES',seed=int(sys.argv[2]) if len(sys.argv)>2 else 3); print(r,len(o.data.polygons),flush=True)
q=np.array([x.co[:] for x in o.data.vertices]); F_=[list(p.vertices) for p in o.data.polygons]
# 부풀린 것을 되돌림
x=q.copy()
for _ in range(60): x+=(q-warp(x))*.6
cnt={}
for p in F_:
    for i in range(len(p)): e=tuple(sorted((p[i],p[(i+1)%len(p)]))); cnt[e]=cnt.get(e,0)+1
bd=np.zeros(len(x),bool); [bd.__setitem__([*e],True) for e,c in cnt.items() if c==1]; print('가장자리 점',bd.sum(),'중심에서 벗어남',np.abs(x[bd,0]).max())
np.savez('half.npz',v=x,bd=bd,f=np.array([p+[-1]*(4-len(p)) for p in F_]))
