"""손그림 칠 시험판 정지 그림 (2026-12-02) — 몬스터 · 동료 몸 · 유물을 한 장씩, 셀 · soft3d 비교용.
  blender -b -P art-gen/blender/handpaint_lab.py -- qt:dragon qt:ogre kk:rex sfi:treasure-chest …
출력: art-gen/out/hp-lab/<종류>-<id>.png (384², 대기 첫 칸 / 유물 512²). 공용 렌더 스크립트를 모듈로 불러 짓기만 쓰고 칠은 lib/handpaint."""
import os
import sys
import math

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault('ART_STYLE', 'toon')
import bpy
from mathutils import Vector
from lib import handpaint as HP

jobs = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
sys.argv = [sys.argv[0], '--']   # 불러오는 스크립트들이 자기 인자로 아무것도 굽지 않게
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('HP_LAB_OUT') or os.path.join(ROOT, 'art-gen', 'out', 'hp-lab')
os.makedirs(OUT, exist_ok=True)
TAG = os.environ.get('HP_TAG', 'hp')


def shoot(name):
    if os.environ.get('HP_PLAIN') == '1':   # 유물 본판 — art-gen/out/b3d-relics3/<유물 id>.png (assemble-relics 가 RELIC_SRC 로 읽는다)
        name = name.split('-', 1)[1] if name.startswith(('relic-', 'rel-')) else name
        bpy.context.scene.render.filepath = os.path.join(OUT, f'{name}.png')
    else:
        bpy.context.scene.render.filepath = os.path.join(OUT, f'{TAG}-{name}.png')
    bpy.ops.render.render(write_still=True)
    print('lab wrote', name, flush=True)


def qt(mid):
    import qt_monsters as Q
    rel, h, yaw, lift = Q.MODELS[mid][:4]
    cam, pose, arm = Q.build(rel, h, yaw, lift)
    idle = Q.find_action(Q.ROWS['idle'][0]) if arm else None
    if arm and idle:
        Q.set_action(arm, idle)
        bpy.context.scene.frame_set(int(idle.frame_range[0]))
    HP.apply(bpy.context.scene)
    shoot(f'qt-{mid}')


def kk(aid):
    import kaykit_allies as K
    import render_roster as RR
    from lib import bcommon as C
    C.reset()
    cam = RR.setup()
    K.load_actions()
    arm, meshes, root, body = K.build(aid)
    K.set_action(arm, K.MOTION['idle'], 0.0)
    lo, hi = K.bounds(body)
    s = K.H / (hi.z - lo.z)
    root.scale = tuple(v * s for v in root.scale)
    bpy.context.view_layer.update()
    lo, hi = K.bounds(body)
    root.location = root.location - Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    piv = bpy.data.objects.new('ally_pivot', None)
    bpy.context.scene.collection.objects.link(piv)
    root.parent = piv
    piv.rotation_euler = (0, 0, math.radians(-RR.YAW))
    bpy.context.view_layer.update()
    for o in [m for m in meshes if not m.modifiers.get('outline')]:
        if K.FLAT and not o.modifiers.get('weld'):
            o.modifiers.new('weld', 'WELD').merge_threshold = 1e-4
        sc = o.matrix_world.to_scale()
        C.add_outline(o, K.BV.OUT / max(1e-6, (abs(sc.x) + abs(sc.y) + abs(sc.z)) / 3))
    HP.apply(bpy.context.scene)
    shoot(f'kk-{aid}')


def sfi(name):
    import sketchfab_icons as S
    from lib import bcommon as C
    rel = S.relic_table()
    jobs_all = dict(S.RELIC_JOBS)
    for k in dir(S):   # 2차 잡(r2_*)도 이름으로
        if k.startswith('RELIC_JOBS') and isinstance(getattr(S, k), dict):
            jobs_all.update(getattr(S, k))
    fn, elev, scale, yaw = jobs_all[name]
    fam, tier = rel.get(name, ('gold', 'R'))
    C.reset()
    C.setup_render(res=(512, 512), samples=40)
    C.lights()
    S.rim_lights(fam, S.TIER_K.get(tier, 1.0))
    fn()
    S.frame(elev, scale, yaw)
    bpy.context.view_layer.update()
    fit_camera()
    HP.apply(bpy.context.scene)
    shoot(f'relic-{name}')


def fit_camera(margin=1.12):
    """물건 전체가 화면 안에 들게 — 카메라 좌표로 투영한 상자에 맞춰 가운데 · 직교 크기(예전 렌더는 단검 · 나침반 끝이 잘렸다)"""
    cam = bpy.context.scene.camera
    inv = cam.matrix_world.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or not o.visible_get():
            continue
        for c in o.evaluated_get(dg).bound_box:
            p = inv @ (o.matrix_world @ Vector(c))
            xs.append(p.x)
            ys.append(p.y)
    if not xs:
        return
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    cam.location = cam.location + cam.matrix_world.to_3x3() @ Vector((cx, cy, 0))
    cam.data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * margin
    bpy.context.view_layer.update()


# 유물 3판(2026-12-02) — 받은 모델(art-gen/out/sketchfab/r3-*.glb, CC BY) + 손그림 칠. (파일, 돌림°, 색 다시 칠(어두운 · 밝은) | None, 조각 번호 | None)
# 조각 번호 = 한 파일에 여럿(깃털 셋 · 돌 묶음 · 잎 셋 · 나침반 둘)일 때 왼쪽부터 몇 번째 무리
ICE, FIRE, GOLD, SILVER, COPPER = ('#1f4f8a', '#e6f8ff'), ('#7a1405', '#ffb02e'), ('#6b3a05', '#ffd34a'), ('#4a5563', '#f4f7fb'), ('#5a2a12', '#f0a070')
REL3 = {
    'ancient-root': ('r3-ancient-root', (0, 0, 0), None, None),
    'aurora-orb': ('r3-aurora-orb', (0, 0, 0), None, None),
    'cinder-chunk': ('r3-cinder-chunk', (0, 0, 0), None, None),
    'cloud-wing': ('r3-cloud-wing', (0, 0, 0), None, None),
    'copper-coin': ('r3-copper-coin', (0, 0, 0), COPPER, None),
    'flame-feather': ('r3-flame+kingfisher-feather', (0, 0, 0), FIRE, 0),
    'kingfisher-feather': ('r3-flame+kingfisher-feather', (0, 0, 0), None, 2),
    'frost-cloak': ('r3-frost-cloak', (0, 0, 0), ICE, None),
    'frost-pebble': ('r3-frost-pebble', (0, 0, 0), ICE, 3),
    'galaxy-pearl': ('r3-galaxy-pearl', (0, 0, 0), None, None),
    'glacier-shield': ('r3-glacier-shield', (0, 0, 0), ICE, None),
    'golden-acorn': ('r3-golden-acorn', (0, 0, 0), GOLD, None),
    'icicle': ('r3-icicle', (0, 0, 0), None, None),
    'lava-heart': ('r3-lava-heart', (0, 0, 0), None, None),
    'lucky-coin': ('r3-lucky-coin', (0, 0, 0), None, None),
    'mermaid-harp': ('r3-mermaid-harp', (0, 0, 0), None, None),
    'phoenix-plume': ('r3-phoenix-plume', (0, 0, 0), FIRE, None),
    'reed-flute': ('r3-reed-flute', (0, 0, 0), None, None),
    'river-stone': ('r3-river-stone', (0, 0, 0), None, None),
    'silver-button': ('r3-silver-button', (70, 0, 0), SILVER, None),   # 누운 단추를 세워 구멍 넷이 보이게
    'star-compass': ('r3-star-compass', (0, 0, 0), None, 0),
    'star-sand': ('r3-star-sand', (0, 0, 0), None, None),
    'firefly-jar': ('r3-star-sand+firefly-jar', (0, 0, 0), None, None),
    'tempest-eye': ('r3-tempest-eye', (0, 0, 0), None, None),
    'wind-leaf': ('r3-wind-leaf', (0, 0, 0), None, 1),
}


def place_piece(S, C, file, size, at, rot, piece):
    """sketchfab_icons.placed 와 같되, 조각 고르기를 물체 단위로도 — 깃털 셋 · 돌 묶음 · 잎 셋 · 나침반 둘은 물체가 따로라 only_piece(한 메시 나누기)가 빗나갔다"""
    from mathutils import Euler
    objs = S.import_glb(file)
    ms = [o for o in objs if o.type == 'MESH']
    if piece is not None:
        if len(ms) == 1:
            objs = S.only_piece(objs, piece)
        else:
            bpy.context.view_layer.update()

            def xr(o):
                xs = [(o.matrix_world @ Vector(c)).x for c in o.bound_box]
                return min(xs), max(xs)
            ms.sort(key=lambda o: xr(o)[0])
            groups, hi = [], -1e9
            for o in ms:
                lo_, hi_ = xr(o)
                if groups and lo_ < hi:
                    groups[-1].append(o)
                    hi = max(hi, hi_)
                else:
                    groups.append([o])
                    hi = hi_
            keep = set(groups[min(piece, len(groups) - 1)])
            for o in ms:
                if o not in keep:
                    objs.remove(o)
                    bpy.data.objects.remove(o, do_unlink=True)
    norm = bpy.data.objects.new('norm', None)
    holder = bpy.data.objects.new('holder', None)
    for e in (norm, holder):
        bpy.context.scene.collection.objects.link(e)
    for o in objs:
        if o.name in bpy.data.objects and o.parent is None:
            o.parent = norm
    objs = [o for o in objs if o.name in bpy.data.objects]
    lo, hi = S.bounds(objs)
    d = hi - lo
    s = size / max(1e-6, max(d.x, d.y, d.z))
    norm.scale = (s, s, s)
    norm.location = (-s * (lo.x + hi.x) / 2, -s * (lo.y + hi.y) / 2, -s * lo.z)
    norm.parent = holder
    holder.location = at
    holder.rotation_euler = Euler([math.radians(a) for a in rot])
    bpy.context.view_layer.update()
    meshes = [o for o in objs if o.type == 'MESH']
    for o in meshes:
        sc = o.matrix_world.to_scale()
        C.add_outline(o, S.INK_W / max(1e-6, (abs(sc.x) + abs(sc.y) + abs(sc.z)) / 3))
    return meshes


def rel(slot):
    import sketchfab_icons as S
    from lib import bcommon as C
    file, rot, col, piece = REL3[slot]
    fam, tier = S.relic_table().get(slot, ('gold', 'R'))
    C.reset()
    C.setup_render(res=(512, 512), samples=40)
    C.lights()
    S.rim_lights(fam, S.TIER_K.get(tier, 1.0))
    meshes = place_piece(S, C, f'{file}.glb', 1.8, (0, 0, -0.8), rot, piece)
    if col:
        S.tint(meshes, *col)
    S.frame(18, 2.2, -20)
    bpy.context.view_layer.update()
    fit_camera()
    HP.apply(bpy.context.scene)
    shoot(f'rel-{slot}')


def glb(spec):
    """받은 모델 그대로 한 장 — 'r3-icicle' 또는 'r3-icicle@90,0,0' (돌림°). 유물 칸 고르기용"""
    import sketchfab_icons as S
    from lib import bcommon as C
    name, _, rot = spec.partition('@')
    rot = tuple(float(v) for v in rot.split(',')) if rot else (0, 0, 0)
    C.reset()
    C.setup_render(res=(384, 384), samples=32)
    C.lights()
    S.placed(f'{name}.glb', 1.8, (0, 0, -0.8), rot)
    S.frame(18, 2.2, -20)
    bpy.context.view_layer.update()
    fit_camera()
    HP.apply(bpy.context.scene)
    shoot(f'glb-{name}')


jobs = [f'rel:{s}' for s in REL3] if jobs == ['rel:all'] else jobs
for j in jobs:
    kind, _, key = j.partition(':')
    try:
        {'qt': qt, 'kk': kk, 'sfi': sfi, 'glb': glb, 'rel': rel}[kind](key)
    except Exception as e:   # 한 모델이 깨져도 나머지는 굽는다
        import traceback
        traceback.print_exc()
        print('lab FAIL', j, e, flush=True)
print('DONE')
