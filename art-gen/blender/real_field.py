"""실사 사냥터 배경 (2026-12-07, 사용자: "실사버전" → 그림체 선택지 '실사') — 지역마다 한 장면을 세로로 길게 한 번 굽고
위(하늘 1440×984)와 아래(바닥 1440×1252)로 잘라 public/titans/backgrounds-real/<지역>.webp · ground-<지역>.webp 로 쓴다(scripts/assemble-real-field.mjs).
게임은 하늘을 화면 위 44% 에 아래 맞춤 · 바닥을 그 아래 위 맞춤으로 깔므로(App.css .titans-background / .titans-ground) 한 장면을 이어 자르면 이음매가 없다(ui/realMode.css).
재료는 모두 Poly Haven(CC0): HDRI(하늘 · 먼 풍경) · 땅 텍스처 · 풀 · 고사리 · 바위 · 그루터기 — 저장소 밖 art-gen/out/polyhaven (출처 docs/CREDITS.md).
  blender -b -P art-gen/blender/real_field.py -- [meadow forest ruins volcano abyss]      (RF_FIELD_SAMPLES 기본 128, 지역당 GPU 2분 안팎)
시험용: RF_PCT(해상도 %) · RF_TAG(파일 꼬리) · RF_SUN · RF_SKYLIGHT · RF_EXPO · RF_VIEW
출력: art-gen/out/real-field/<지역>.png (1440×2236)"""
import bpy
import sys
import os
import math
import random
from mathutils import Vector, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bcommon as C
from lib import realfur as RF

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PH = os.path.join(ROOT, 'art-gen', 'out', 'polyhaven')
OUT = os.path.join(ROOT, 'art-gen', 'out', 'real-field')
# 하늘 984 + 바닥 1252 — 게임은 하늘을 위 44% · 바닥을 아래 56% 에 따로 cover 로 깐다. 바닥 높이를 984×56/44 로 두면
# 두 상자의 가로세로비 비가 그림 비와 같아져 어느 화면에서든 같은 배율로 늘어나 이음매가 이어진다(셀 바닥 1024×1180 비율로 자르면 폰에서 25% 어긋났다)
W, H = 1440, 984 + round(984 * 56 / 44)
# 길 띠 — 게임 캡처에서 캐릭터 발이 바닥 그림 위에서 14~74% 에 퍼져 선다(12-07 실측). 셀 바닥 길(25~63%)에 맞췄더니 주인공 · 동료가
# 길 앞 풀밭에 서서, 발 자리를 다 덮게 18~74% 로 넓힌다(화면 아래에서 잰 비율로 바꿔 쓴다)
PATH_V = tuple((H - (984 + f * (H - 984))) / H for f in (0.74, 0.18))

# 지역 — hdri(이름, 세기, 돌림° — 파노라마 가로 위치 u ≈ 돌림/360 - 0.05 가 화면 가운데) · 땅 · 길 · 땅 색(채도, 밝기, 색상) · 해(세기, 색, 높이°, 방위°) · 흩뿌림 배율 · 색 보정(위 하늘 · 전체)
AREAS = {
    'meadow': dict(hdri=('evening_meadow', 1.0, 200), ground='forrest_ground_01', path='dirt_floor', g=(1.2, 0.8, 0.5), p=(1.0, 0.85, 0.5),
                   sun=(4.2, (1.0, 0.85, 0.65), 28, 30), grass=1.0, fern=0.4, rocks=0.5, stumps=1, tint=(1.0, 0.97, 0.92)),
    'forest': dict(hdri=('forest_slope', 1.05, 150), ground='sparse_grass', path='dirt_floor', g=(1.15, 0.9, 0.5), p=(1.0, 0.6, 0.53),
                   sun=(2.2, (1.0, 0.92, 0.78), 46, 38), grass=0.9, fern=1.0, rocks=0.7, stumps=2, tint=(0.95, 1.0, 0.95)),
    'ruins': dict(hdri=('bellapais_abbey_ruins', 1.0, 230), ground='mossy_cobblestone', path='monastery_stone_floor', g=(1.0, 0.85, 0.5), p=(0.9, 0.9, 0.49),
                  sun=(3.8, (1.0, 0.82, 0.64), 30, -40), grass=0.45, fern=0.15, rocks=1.0, stumps=0, tint=(1.06, 0.93, 0.86)),
    'volcano': dict(hdri=('rocky_ridge', 0.9, 108), ground='rock_ground_02', path='rock_ground_02', g=(0.7, 0.5, 0.47), p=(0.5, 1.25, 0.5), expo=-0.05,
                    sun=(4.0, (1.0, 0.6, 0.38), 16, 50), grass=0.12, fern=0.0, rocks=1.4, stumps=0, lava=True, tint=(1.12, 0.82, 0.72)),
    'abyss': dict(hdri=('teutonic_castle_moat', 0.45, 0), ground='cobblestone_floor_05', path='cobblestone_floor_05', g=(0.8, 0.62, 0.55), p=(0.8, 0.74, 0.55), skylight=0.7,
                  sun=(2.8, (0.75, 0.68, 1.0), 35, 120), grass=0.2, fern=0.0, rocks=0.8, stumps=0, crystals=True, tint=(0.82, 0.78, 1.08)),
}


def no_metal(m):
    """Poly Haven 거칠기 지도는 흑백 한 장인데 glTF 가져오기가 금속 · 거칠기 묶음으로 읽어 파란 채널(=거칠기)을 금속으로 꽂는다 —
    땅 · 풀이 금속 0.85 가 되어 하늘을 비추고 허옇게 바랬다. 자연물엔 금속이 없으니 끊는다"""
    if not m or not m.node_tree:
        return
    for b in (n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'):
        for l in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0.0


def tex_mat(id, scale, grade, blotch=0.0):
    before, bo = set(bpy.data.materials), set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, 'texture', id, id + '.gltf'))
    for o in [o for o in bpy.data.objects if o not in bo]:
        bpy.data.objects.remove(o, do_unlink=True)
    m = next(m for m in bpy.data.materials if m not in before).copy()
    no_metal(m)
    nt = m.node_tree
    tc, mp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE':
            for l in list(n.inputs['Vector'].links):
                nt.links.remove(l)
            nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bc = b.inputs['Base Color']
    hs = nt.nodes.new('ShaderNodeHueSaturation')
    hs.inputs['Saturation'].default_value, hs.inputs['Value'].default_value, hs.inputs['Hue'].default_value = grade
    nt.links.new(bc.links[0].from_socket, hs.inputs['Color'])
    nt.links.new(hs.outputs['Color'], bc)
    if blotch:   # 큰 얼룩 — 한 장 질감이 넓게 깔리면 납작한 판처럼 보였다
        tc2, nz = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value, nz.inputs['Detail'].default_value = 0.32, 4.0
        nt.links.new(tc2.outputs['Object'], nz.inputs['Vector'])
        rp = nt.nodes.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = 0.38, 0.66
        lo = 1.0 - blotch
        rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (lo, lo * 0.93, lo * 0.86, 1), (1.06, 1.04, 1.0, 1)
        nt.links.new(nz.outputs['Fac'], rp.inputs['Fac'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
        mx.inputs[0].default_value = 1.0
        ca, cb = [i for i in mx.inputs if i.type == 'RGBA' and i.enabled][:2]
        nt.links.new(hs.outputs['Color'], ca); nt.links.new(rp.outputs['Color'], cb)
        nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA' and o.enabled), bc)
    return m, b


def plane(name, w, d, y, z, m):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=1, y_subdivisions=1, size=1, location=(0, y, z))
    o = bpy.context.active_object
    o.name = name
    for v in o.data.vertices:
        v.co.x *= w
        v.co.y *= d
    o.data.materials.append(m)
    return o


def soft_edge(m, b, half=1.5):
    """길 가장자리를 땅에 녹인다 — 물체 y 거리 + 잡음으로 투명"""
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
    tc, sp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ')
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 0.9
    nt.links.new(tc.outputs['Object'], sp.inputs[0]); nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(sp.outputs['Y'], ab.inputs[0]); nt.links.new(nz.outputs['Fac'], ad.inputs[0]); nt.links.new(ab.outputs[0], ad.inputs[2])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = half * 0.8, half * 1.17
    nt.links.new(ad.outputs[0], mr.inputs['Value'])
    tr, mx = nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mr.outputs['Result'], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])


def load(id):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, 'model', id, id + '.gltf'))
    objs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    for o in objs:
        for ms in o.material_slots:
            no_metal(ms.material)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.hide_render = True
        o.parent = None
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for o in objs:   # 원점을 바닥 가운데로
        vs = o.data.vertices
        c = Vector((sum(v.co.x for v in vs) / len(vs), sum(v.co.y for v in vs) / len(vs), min(v.co.z for v in vs)))
        for v in vs:
            v.co -= c
    return objs


def sky_light(k, tint=(1, 1, 1)):
    """보이는 하늘은 HDRI 그대로, 땅을 비추는 하늘빛만 k 배 — 흐린 하늘빛만 받으면 땅이 납작하고 허옇다. 해가 그림자를 만들게"""
    nt = bpy.context.scene.world.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD')
    lit = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(bg.inputs['Color'].links[0].from_socket, lit.inputs['Color'])
    lit.inputs['Strength'].default_value = bg.inputs['Strength'].default_value * k
    lp, mx = nt.nodes.new('ShaderNodeLightPath'), nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
    nt.links.new(lit.outputs[0], mx.inputs[1]); nt.links.new(bg.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    if tuple(tint) != (1, 1, 1):   # 보이는 하늘만 색조 — 화산은 붉게, 심연은 보랏빛
        src = bg.inputs['Color'].links[0].from_socket
        mt = nt.nodes.new('ShaderNodeMix'); mt.data_type, mt.blend_type = 'RGBA', 'MULTIPLY'
        mt.inputs[0].default_value = 1.0
        ca, cb = [i for i in mt.inputs if i.type == 'RGBA' and i.enabled][:2]
        nt.links.new(src, ca); cb.default_value = (*tint, 1)
        nt.links.new(next(o for o in mt.outputs if o.type == 'RGBA' and o.enabled), bg.inputs['Color'])


def ground_y_at(scene, cam, v):
    """화면 아래에서 v(0~1) 높이가 땅(z=0)에 닿는 y — 둘로 나눠 찾기"""
    from bpy_extras.object_utils import world_to_camera_view
    lo, hi = -6.0, 60.0
    for _ in range(40):
        m = (lo + hi) / 2
        if world_to_camera_view(scene, cam, Vector((0, m, 0))).y < v:
            lo = m
        else:
            hi = m
    return (lo + hi) / 2


def build(area):
    A = AREAS[area]
    C.reset()
    C.setup_render(res=(W, H), samples=int(os.environ.get('RF_FIELD_SAMPLES', '128')))
    s = bpy.context.scene
    rnd = random.Random(sum(map(ord, area)))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    cam.lens, cam.sensor_fit, cam.sensor_width = 26, 'HORIZONTAL', 36
    co.location = (0, -6.4, 4.4)
    co.rotation_euler = (math.radians(90 - 22), 0, 0)
    cam.shift_y = 0.12
    bpy.context.view_layer.update()
    yn, yf = ground_y_at(s, co, PATH_V[0]), ground_y_at(s, co, PATH_V[1])   # 길 앞 · 뒤 가장자리
    py, pd = (yn + yf) / 2, yf - yn
    print('field path y', round(yn, 2), round(yf, 2), flush=True)
    ground, gb = tex_mat(A['ground'], 0.35, A['g'])
    path, pb = tex_mat(A['path'], 0.4, A['p'], blotch=0.3)
    plane('ground', 900, 900, 400, 0, ground)   # 지평선까지 — 짧으면 판 끝이 띠로 보였다
    plane('path', 90, pd, py, 0.012, path)
    soft_edge(path, pb, pd / 2 * 0.94)
    if A.get('lava'):   # 용암 갈라짐 — 땅 결 위에 발광 잡음 금(셀 이펙트와 겹치지 않게 어둡게)
        nt = ground.node_tree
        # 처음엔 칸 1m · 세기 2.5 라 네온 격자처럼 온 땅을 덮었다 — 가늘게, 큰 잡음으로 군데군데만
        vr = nt.nodes.new('ShaderNodeTexVoronoi'); vr.feature = 'DISTANCE_TO_EDGE'; vr.inputs['Scale'].default_value = 0.45
        tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], vr.inputs['Vector'])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = 0.0, 0.012
        mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 1.6, 0.0
        nt.links.new(vr.outputs['Distance'], mr.inputs['Value'])
        mk = nt.nodes.new('ShaderNodeTexNoise'); mk.inputs['Scale'].default_value = 0.12
        nt.links.new(tc.outputs['Object'], mk.inputs['Vector'])
        mm = nt.nodes.new('ShaderNodeMapRange'); mm.inputs['From Min'].default_value, mm.inputs['From Max'].default_value = 0.44, 0.56
        nt.links.new(mk.outputs['Fac'], mm.inputs['Value'])
        ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'
        nt.links.new(mr.outputs['Result'], ml.inputs[0]); nt.links.new(mm.outputs['Result'], ml.inputs[1])
        # 길 뒤쪽에만 — 발 자리 · 앞 풀밭까지 금이 오면 캐릭터 밑에 주황 선이 길게 그어졌다(땅 판 원점 y=400)
        sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
        far = nt.nodes.new('ShaderNodeMapRange'); far.inputs['From Min'].default_value, far.inputs['From Max'].default_value = yf + 0.5 - 400, yf + 4 - 400
        nt.links.new(sp.outputs['Y'], far.inputs['Value'])
        ml2 = nt.nodes.new('ShaderNodeMath'); ml2.operation = 'MULTIPLY'
        nt.links.new(ml.outputs[0], ml2.inputs[0]); nt.links.new(far.outputs['Result'], ml2.inputs[1])
        gb.inputs['Emission Color'].default_value = (1.0, 0.24, 0.03, 1)
        nt.links.new(ml2.outputs[0], gb.inputs['Emission Strength'])
    grass, fern, rocks, stump = load('grass_medium_01'), load('fern_02'), load('rock_moss_set_01'), load('tree_stump_01')
    grass = [o for o in grass if o.dimensions.z < 1.15 * max(o.dimensions.x, o.dimensions.y)] or grass   # 키 큰 이삭은 검게 나왔다
    size = lambda g: max(max(o.dimensions) for o in g)
    gs, fs, rs, ss = size(grass), size(fern), size(rocks), size(stump)

    def scatter(src, n, yr, xr, sc, sink=0.0, keep_path=True):
        for _ in range(int(n)):
            y, x = rnd.uniform(*yr), rnd.uniform(*xr)
            if keep_path and yn - 0.15 < y < yf + 0.1 and abs(x) < 40:
                continue
            o = rnd.choice(src).copy()
            s.collection.objects.link(o)
            o.hide_render = False
            k = rnd.uniform(*sc)
            o.scale = (k, k, k)
            o.location = (x, y, -sink)
            o.rotation_euler = Euler((0, 0, rnd.uniform(0, 6.28)))
    def scatter_far(src, n, y0, y1, k):
        """먼 들판 — 거리에 비례해 크게(화면에선 같은 크기), 거리는 로그로 고르게. 개수는 ln(y1/y0) 에 비례해 싸다"""
        for _ in range(int(n)):
            y = y0 * (y1 / y0) ** rnd.random()
            d = y - co.location.y
            o = rnd.choice(src).copy()
            s.collection.objects.link(o)
            o.hide_render = False
            sc = k * d * rnd.uniform(0.7, 1.3) / gs
            o.scale = (sc, sc, sc * rnd.uniform(0.7, 1.0))
            o.location = (rnd.uniform(-0.8, 0.8) * d, y, 0)
            o.rotation_euler = Euler((0, 0, rnd.uniform(0, 6.28)))
    g = A['grass']
    scatter(grass, 3400 * g, (yf + 0.1, yf + 14), (-14, 14), (0.5 / gs, 0.95 / gs))
    scatter(grass, 5200 * g, (yf + 14, yf + 70), (-36, 36), (1.0 / gs, 2.6 / gs))
    scatter_far(grass, 9000 * g, yf + 50, 450, 0.05)   # 지평선까지 — 없으면 맨 땅 띠가 남았다
    scatter(grass, 5200 * g, (yn - 6, yn - 0.1), (-7, 7), (0.16 / gs, 0.34 / gs))   # 앞 잔디 — 큰 덤불은 가까워 검은 얼룩으로 번졌다
    for e in (yn, yf):   # 길 가장자리에 걸친 풀 — 칼로 자른 듯한 경계를 깬다
        scatter(grass, 420 * g, (e - 0.4, e + 0.4), (-14, 14), (0.3 / gs, 0.7 / gs), keep_path=False)
    scatter(fern, 80 * A['fern'], (yf + 3, yf + 11), (-10, 10), (0.8 / fs, 1.3 / fs))
    scatter(fern, 200 * A['fern'], (yf + 11, yf + 33), (-18, 18), (1.2 / fs, 2.0 / fs))
    scatter(rocks, 18 * A['rocks'], (yf + 2, yf + 12), (-10, 10), (0.7 / rs, 1.6 / rs), 0.05)
    scatter(rocks, 6 * A['rocks'], (yn - 5, yn - 0.3), (-5, 5), (0.3 / rs, 0.5 / rs), 0.03)
    scatter(rocks, 90 * A.get('pebbles', 1.0), (yn + 0.4, yf - 0.5), (-12, 12), (0.05 / rs, 0.14 / rs), 0.02, keep_path=False)   # 길 위 자갈
    scatter(stump, A['stumps'], (yf + 5, yf + 8), (-6, 6), (1.4 / ss, 1.8 / ss))
    if A.get('crystals'):   # 심연 — 보랏빛 결정 무리(땅에서 솟은 빛)
        cm = C.principled('rf_crystal', '#7a5cff', rough=0.08, coat=1.0, emit='#8f6bff', emit_strength=3.0)
        for _ in range(16):
            x, y = rnd.uniform(-9, 9), rnd.uniform(yf + 1.5, yf + 9)
            for k in range(rnd.randint(2, 4)):
                h = rnd.uniform(0.6, 1.6)
                o = C.mesh_obj('cry', C.cone(Vector((x + rnd.uniform(-0.3, 0.3), y + rnd.uniform(-0.3, 0.3), h / 2)), 0.12 * h, 0.0, h, seg=6,
                                             rot=Euler((rnd.uniform(-0.35, 0.35), rnd.uniform(-0.35, 0.35), 0)).to_quaternion()), cm, s.collection, smooth=False)
    hdri, st, rot = A['hdri']
    RF.world_hdri(os.path.join(PH, 'hdri', hdri, hdri + '.hdr'), st, rot)
    sky_light(float(os.environ.get('RF_SKYLIGHT', A.get('skylight', 0.4))), A.get('tint', (1, 1, 1)))
    e, col, alt, az = A['sun']
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy, sun.color, sun.angle = e * float(os.environ.get('RF_SUN', '1')), col, 0.03
    so = bpy.data.objects.new('sun', sun); s.collection.objects.link(so)
    so.rotation_euler = Euler((math.radians(90 - alt), 0, math.radians(az)))
    cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, (Vector((0, py, 0)) - co.location).length, 4.0   # 초점은 길 — 앞 풀이 검게 번지지 않게 f/4
    s.render.film_transparent = False
    s.cycles.use_denoising = True
    # 톤 매핑: AgX 는 흐린 하늘빛 아래 땅을 허옇게 눌렀다(12-07 비교) — PBR Neutral 은 바탕색 · 하늘 파랑을 지킨다
    s.view_settings.view_transform = os.environ.get('RF_VIEW', 'Khronos PBR Neutral')   # 사진처럼 — 셀 렌더의 Standard 는 하늘이 하얗게 날아갔다
    s.view_settings.look = os.environ.get('RF_LOOK', 'None')
    s.view_settings.exposure = float(os.environ.get('RF_EXPO', A.get('expo', -0.3)))
    s.render.resolution_percentage = int(os.environ.get('RF_PCT', '100'))   # 시험용
    os.makedirs(OUT, exist_ok=True)
    s.render.filepath = os.path.join(OUT, area + os.environ.get('RF_TAG', '') + '.png')
    bpy.ops.render.render(write_still=True)
    print('field', area, flush=True)


argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for a in (argv or list(AREAS)):
    build(a)
print('DONE')
