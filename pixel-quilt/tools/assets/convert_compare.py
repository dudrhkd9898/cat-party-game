# 에셋 팩 비교용 모델 만들기
# 팩마다 바위·나무 몇 개를 골라, 크기를 맞춰 팩 하나당 glb 하나로 내보낸다.
# 결과: pixel-quilt/public/compare/<팩>.glb (git에 올리지 않음: 비공개 팩이 섞여 있어서)
# 실행: python3 convert_compare.py <압축 푼 폴더> <비공개 저장소 packs 폴더>
# 필요: pip bpy(5.3), trimesh, pycollada(dae용)
import bpy, sys, os, json, tempfile
from mathutils import Vector

EX = sys.argv[1]            # 압축 푼 팩들이 있는 폴더
PRIV = sys.argv[2]          # 비공개 저장소 packs 폴더 (blend 원본)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'compare')
os.makedirs(OUT, exist_ok=True)

def F(pack, name):  # 팩 폴더 안에서 파일 이름으로 찾기
    for root, _, files in os.walk(os.path.join(EX, pack)):
        if name in files: return os.path.join(root, name)
    raise FileNotFoundError(pack + '/' + name)

Q, KF, HX, DV, PD = 'Ultimate_Nature_Pack_by_Quaternius', 'KayKit_Forest_Nature_Pack_1.0_FREE', \
    'KayKit_Medieval_Hexagon_Pack_1.0_FREE', 'Low_Poly_Forest_Pack_Devilswork.Shop_v02', 'Free_Pond_Kit_AssetQuest'
MT, ST, BV, DS, WM = 'modular_terrain_collection', 'Stylized_Nature_Pack_Free', 'BrokenVector_Rocks_Models', \
    'PolyDesertFree_v_1.1_by_RunemarkStudio', 'free-winter-mountain-3d-low-poly-models'
LS, SR = 'Low_Poly_Stones', 'StylizedFreeRocks_FBX'
ROCKS_BLEND = os.path.join(EX, 'Rocks', 'Rocks', 'rocks.blend')

# (팩 키, [(종류, 파일 또는 (blend, 물체 이름)), ...])
PACKS = {
  'quaternius': [('rock', F(Q,'Rock_Moss_1.fbx')), ('rock', F(Q,'Rock_Moss_3.fbx')), ('rock', F(Q,'Rock_Snow_1.fbx')), ('rock', F(Q,'Rock_Snow_3.fbx')),
                 ('tree', F(Q,'PineTree_1.fbx')), ('tree', F(Q,'PineTree_3.fbx')), ('tree', F(Q,'PineTree_Snow_1.fbx')), ('tree', F(Q,'CommonTree_1.fbx'))],
  'kaykit_forest': [('rock', F(KF,'Rock_1_A_Color1.gltf')), ('rock', F(KF,'Rock_2_A_Color1.gltf')), ('rock', F(KF,'Rock_3_A_Color1.gltf')), ('rock', F(KF,'Rock_3_J_Color1.gltf')),
                    ('tree', F(KF,'Tree_1_A_Color1.gltf')), ('tree', F(KF,'Tree_2_A_Color1.gltf')), ('tree', F(KF,'Tree_3_A_Color1.gltf')), ('tree', F(KF,'Tree_4_A_Color1.gltf'))],
  'kaykit_hex': [('rock', F(HX,'rock_single_A.gltf')), ('rock', F(HX,'rock_single_C.gltf')), ('rock', F(HX,'rock_single_E.gltf')), ('rock', F(HX,'mountain_A.gltf')),
                 ('tree', F(HX,'tree_single_A.gltf')), ('tree', F(HX,'tree_single_B.gltf')), ('tree', F(HX,'trees_A_medium.gltf')), ('tree', F(HX,'trees_B_medium.gltf'))],
  'devilswork': [('tree', F(DV,'Low_Poly_Forest_tree01.fbx')), ('tree', F(DV,'Low_Poly_Forest_treeTall01.fbx')), ('tree', F(DV,'Low_Poly_Forest_treeRoundTop01.fbx')),
                 ('tree', F(DV,'Low_Poly_Forest_treeBlob01.fbx')), ('tree', F(DV,'Low_Poly_Forest_treeRoundTop08Snow.fbx')), ('tree', F(DV,'Low_Poly_Forest_treeThin01.fbx'))],
  'pond': [('rock', F(PD,'Rock_1a.fbx')), ('rock', F(PD,'Rock_2a.fbx')), ('rock', F(PD,'Rock_3a.fbx')), ('rock', F(PD,'Rock_4a.fbx')),
           ('rock', F(PD,'Pebble_2a_Moss.fbx')), ('rock', F(PD,'Pebble_4a_Moss.fbx'))],
  'modular_terrain': [('rock', F(MT,'Cliff_Prop_Rock_1.obj')), ('rock', F(MT,'Hilly_Prop_Rock_1.obj')), ('rock', F(MT,'Shared_Prop_Boulder_1.obj')), ('rock', F(MT,'Shared_Prop_Boulder_3.obj')),
                      ('tree', F(MT,'Hilly_Prop_Tree_Pine_1.obj')), ('tree', F(MT,'Hilly_Prop_Tree_Pine_2.obj')), ('tree', F(MT,'Hilly_Prop_Tree_Cedar_1.obj')), ('tree', F(MT,'Hilly_Prop_Tree_Oak_1.obj'))],
  'stylized': [('rock', F(ST,'Rock_Medium_A.fbx')), ('rock', F(ST,'Rock_Boulder_A.fbx')), ('rock', F(ST,'Rock_Flat_A.fbx')),
               ('tree', F(ST,'Tree_Pine_B.fbx')), ('tree', F(ST,'Sapling_A.fbx')), ('tree', F(ST,'Bush_Plain_A.fbx'))],
  'brokenvector': [('rock', (os.path.join(PRIV,'LowPolyRockPack.blend'), n)) for n in ['Rock Type1 01 mesh','Rock Type2 01 mesh','Rock Type3 01 mesh','Rock Type4 01 mesh','Rock Type5 01 mesh','Rock Type6 01 mesh']],
  'polydesert': [('rock', F(DS,'rock01.fbx')), ('rock', F(DS,'rock03.fbx')), ('rock', F(DS,'rock05.fbx')), ('rock', F(DS,'rock07.fbx'))],
  'rocks_zip': [('rock', (ROCKS_BLEND, n)) for n in ['rock1.natural.medium','rock4.natural.medium','rock7.natural.medium','rockform.column.medium','rockform.wall.long.medium','rockwall.straight.medium']],
  'lowpoly_stones': [('rock', F(LS, f'ST_Stone{i}.fbx')) for i in range(1, 6)],
  'stylized_free_rocks': [('rock', F(SR, f'SM_Rocks_0{i}.fbx')) for i in range(1, 6)],
  'craftpix_winter': [('rock', F(WM,'Mountain_winter_001.fbx')), ('rock', F(WM,'Mountain_winter_004.fbx')), ('rock', F(WM,'Hill_winter_001.fbx')), ('rock', F(WM,'Plateau_winter_001.fbx'))],
}
SIZE = {'rock': 1.3, 'tree': 3.0}   # 바위는 가장 긴 변, 나무는 높이


# ---------- 재질 고치기 ----------
# 팩마다 그림 파일 경로가 깨져 있거나(다른 컴퓨터 경로), 투명도가 0으로 들어오는 경우가 있어 바로잡는다.
FILES = {}
for base in (EX, PRIV):
    for root, _, files in os.walk(base):
        for f in files: FILES.setdefault(f.lower(), os.path.join(root, f))
RENAME = {'basecolor.png': 'pond_props_basecolor.png',
          'rocks_lp_sm_nature_rock_01_basecolor.png': 'rocks_lp_sm_rock_01_basemap.png'}   # 이름이 바뀐 그림           # 연못 키트: 원래 경로가 다른 팩 이름
def DEVIL_TEX(src):   # Devil's Work: fbx가 그림을 안 가리켜서, 이름으로 짝지음
    n = os.path.basename(src).replace('Low_Poly_Forest_', '').split('.')[0]
    base = ''.join(c for c in n if not c.isdigit())
    if base.endswith('Snow'): return 'treeroundtopsnow.png'
    return {'tree': 'treeround.png', 'treeThin': 'treetall.png'}.get(base, base.lower() + '.png')
FORCE_TEX = {'craftpix_winter': lambda src: 't_mountains_winter_32.png', 'devilswork': DEVIL_TEX}   # 그림을 안 가리키는 재질에 붙일 그림

def fix_materials(ob, pack, src=''):
    if not ob.material_slots and pack in FORCE_TEX:   # 재질이 아예 없으면 하나 만들어 그림을 붙임
        m = bpy.data.materials.new(pack); m.use_nodes = True; ob.data.materials.append(m)
    for ms in ob.material_slots:
        m = ms.material
        if not m: continue
        m.use_nodes = True
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf:   # 옛 Blender 재질(디퓨즈 등)은 glb로 안 나가므로 기본 재질로 바꿔 그림을 연결
            out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial')
            bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
            nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
            img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
            if img: nt.links.new(img.outputs['Color'], bsdf.inputs['Base Color'])
        if bsdf and not bsdf.inputs['Alpha'].is_linked: bsdf.inputs['Alpha'].default_value = 1.0
        imgs = [n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image]
        for n in imgs:
            path = bpy.path.abspath(n.image.filepath)
            if not n.image.packed_file and not os.path.exists(path):
                name = os.path.basename(path).lower()
                found = FILES.get(RENAME.get(name, name))
                if found: n.image.filepath = found; n.image.reload()
                else: print('   그림 못 찾음', pack, name)
        # 픽셀(툰) 방식은 색 그림만 쓰므로 노멀·거칠기 그림은 빼고, 큰 색 그림은 512로 줄여 파일을 가볍게
        for n in imgs:
            feeds = any(l.to_socket == bsdf.inputs['Base Color'] for o in n.outputs for l in o.links) if bsdf else False
            if not feeds: nt.nodes.remove(n)
            else:
                _ = n.image.pixels[0] if len(n.image.pixels) else None   # 그림을 실제로 읽어 들여야 크기를 앎
                if max(n.image.size) > 512: n.image.scale(512, 512)
        imgs = [n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image]
        if not imgs and bsdf and pack in FORCE_TEX:
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = bpy.data.images.load(FILES[FORCE_TEX[pack](src)])
            if t.image.size[0] > 256: t.image.scale(256, 256)   # 큰 그림은 줄여서 파일을 가볍게
            nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_any(src):
    before = set(bpy.data.objects)
    if isinstance(src, tuple):                       # blend 안 물체 하나
        path, name = src
        with bpy.data.libraries.load(path) as (a, b):
            b.objects = [name]
        for o in b.objects: bpy.context.scene.collection.objects.link(o)
        # 부모가 없는 빈 물체라면 자식 메시도 끌어옴
        for o in list(b.objects):
            for c in o.children_recursive:
                if c.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(c)
    else:
        ext = src.lower().rsplit('.', 1)[1]
        if ext == 'fbx': bpy.ops.import_scene.fbx(filepath=src)
        elif ext == 'obj': bpy.ops.wm.obj_import(filepath=src)
        elif ext in ('gltf', 'glb'): bpy.ops.import_scene.gltf(filepath=src)
        elif ext == 'dae':
            import trimesh
            tmp = tempfile.mktemp(suffix='.glb'); trimesh.load(src).export(tmp)
            bpy.ops.import_scene.gltf(filepath=tmp)
    return [o for o in bpy.data.objects if o not in before]

def one_model(kind, src, name):
    objs = [o for o in import_any(src) if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    # 부모 관계 끊고 변형 적용 → 하나로 합치기
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for o in [o for o in bpy.data.objects if o != ob]: bpy.data.objects.remove(o, do_unlink=True)  # 빈 물체·카메라 등 정리
    # 크기 맞추기: 바닥 가운데를 원점으로
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    d = mx - mn
    s = SIZE[kind] / (d.z if kind == 'tree' else max(d))
    ob.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    ob.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name = name
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    return ob, tris

info = {}
only = sys.argv[3:]   # 특정 팩만
tmpdir = tempfile.mkdtemp()
for pack, items in PACKS.items():
    if only and pack not in only: continue
    parts = []
    for i, (kind, src) in enumerate(items):
        clear()   # 모델마다 빈 장면에서 처리
        try:
            ob, tris = one_model(kind, src, f'{kind}_{i}')
            fix_materials(ob, pack, src if isinstance(src, str) else '')
        except Exception as e:
            print('!!', pack, src, e); continue
        t = os.path.join(tmpdir, f'{pack}_{i}.glb')
        bpy.ops.export_scene.gltf(filepath=t, export_format='GLB', export_yup=True)
        parts.append((t, ob.name, tris, os.path.basename(src if isinstance(src, str) else src[1])))
    clear()   # 모은 것을 한 파일로
    for t, n, _, _ in parts:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=t)
        for o in set(bpy.data.objects) - before:
            if o.type == 'MESH': o.name = n
    out = os.path.join(OUT, pack + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
    info[pack] = [{'name': n, 'tris': tr, 'src': sname} for _, n, tr, sname in parts]
    print(pack, os.path.getsize(out) // 1024, 'KB', [(n, tr) for _, n, tr, _ in parts])
json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), ensure_ascii=False, indent=1)
