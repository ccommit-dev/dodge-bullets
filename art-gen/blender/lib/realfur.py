"""실사 비버 (2026-12-03 시험, 사용자: "아예 실사버전으로 전체 리소스") — 지금 뼈대 · 몸 조각을 그대로 두고 겉만 실사로.
두 발로 선 실사 비버를 무료(CC0 · CC BY)로 구할 수 없어, 우리 리그(무기 · 장비 · 탈것이 모두 맞는다) 위에 진짜 털 가닥을 심는다.
  realize(scene, hdri)  장면을 다 지은 뒤 한 번 — 외곽선 끄기 · 면 매끈하게 · 털 · 젖은 눈과 코 · 주황 앞니 · 비늘 꼬리 · 하늘빛
털은 hair_curves(머리카락 곡선)를 몸 조각의 자식으로 만들어 뼈를 따라 움직인다(칸마다 다시 심지 않는다). 난수 씨앗은 조각 이름으로 고정 — 칸이 바뀌어도 털이 떨리지 않는다."""
import math
import os
import random
import bpy
from mathutils import Vector, Color

from lib import bcommon as C

# 재질 머리말 → (뿌리색 배율, 끝색 배율, 길이, 굵기, 면적당 가닥)
COATS = {
    'fur_': (0.42, 1.25, 0.085, 0.0026, 62000),
    'light_': (0.62, 1.1, 0.06, 0.0024, 62000),
    'blaze_': (0.7, 1.1, 0.05, 0.0024, 62000),
    'tuft_': (0.6, 1.4, 0.12, 0.003, 60000),
}
REAL_FUR = os.environ.get('RF_FUR', '#6b4022')      # 실제 비버 갈색(게임 털색은 주황이라 그대로 쓰면 봉제 인형이 된다)
REAL_LIGHT = os.environ.get('RF_LIGHT', '#b08a62')
STRANDS = float(os.environ.get('RF_STRANDS', '1.0'))
PTS = 5


def _base(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
    return tuple(b.inputs['Base Color'].default_value[:3]) if b and not b.inputs['Base Color'].is_linked else None


def hair_mat(name, root, tip, rough=0.32):
    """뿌리 어둡고 끝 밝은 털 — 가닥마다 밝기가 조금씩 다르다"""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    h = nt.nodes.new('ShaderNodeBsdfHairPrincipled')
    h.parametrization = 'COLOR'
    info = nt.nodes.new('ShaderNodeHairInfo')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.05, (*root, 1)
    e[1].position, e[1].color = 0.85, (*tip, 1)
    nt.links.new(info.outputs['Intercept'], ramp.inputs['Fac'])
    hs = nt.nodes.new('ShaderNodeHueSaturation')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 0.66, 1.34
    nt.links.new(info.outputs['Random'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], hs.inputs['Value'])
    nt.links.new(ramp.outputs['Color'], hs.inputs['Color'])
    nt.links.new(hs.outputs['Color'], h.inputs['Color'])
    h.inputs['Roughness'].default_value = rough
    h.inputs['Radial Roughness'].default_value = 0.4
    nt.links.new(h.outputs[0], out.inputs['Surface'])
    return m


def _tris(o):
    """월드 삼각형 — (a, b, c, 꼭짓점 법선 셋, 넓이)"""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    mw, nm = o.matrix_world, o.matrix_world.to_3x3().inverted().transposed()
    ts = []
    for t in me.loop_triangles:
        p = [mw @ me.vertices[i].co for i in t.vertices]
        n = [(nm @ me.vertices[i].normal).normalized() for i in t.vertices]
        ts.append((p, n, ((p[1] - p[0]).cross(p[2] - p[0])).length / 2))
    ev.to_mesh_clear()
    return ts


NOSE = [None]   # 코 자리(월드) — 얼굴 털은 코에서 뒤로 흐른다. 조각마다 빗으면 볼이 별 모양으로 뻗었다


def _comb(o, p, n):
    """털 눕는 쪽 — 머리는 코에서 뒤로, 몸은 아래 · 뒤로(앞 = -Y)"""
    if o.parent_bone in ('head',):
        d = (p - NOSE[0]) if NOSE[0] is not None else Vector((p.x * 0.5, 0.75, 0.1))
        d = d.normalized() + Vector((0, 0, -0.25))
    elif o.parent_bone.startswith(('arm', 'hand')):
        d = Vector((0, 0.1, -1.0))
    else:
        d = Vector((p.x * 0.3, 0.2, -1.0))
    d = d - n * d.dot(n)
    return d.normalized() if d.length > 1e-4 else n


def fur(o, kind, root, tip, avoid=(), scale=1.0):
    _, _, length, rad, dens = COATS[kind]
    length *= scale
    rnd = random.Random(sum(map(ord, o.name)) * 7919)
    tris = _tris(o)
    area = sum(t[2] for t in tris)
    count = int(area * dens * STRANDS)
    if count < 4:
        return None
    cum, acc = [], 0.0
    for t in tris:
        acc += t[2]
        cum.append(acc)
    import bisect
    inv = o.matrix_world.inverted()
    pos, radii = [], []
    made = 0
    # 털 뭉치 — 가까운 가닥끼리 끝이 모인다(한 올씩 고르면 벨벳처럼 보인다)
    clump = {}
    cell = 0.035 * scale
    for _ in range(count):
        i = min(len(tris) - 1, bisect.bisect_left(cum, rnd.random() * acc))
        (a, b, c), (na, nb, nc), _a = tris[i]
        u, v = rnd.random(), rnd.random()
        if u + v > 1:
            u, v = 1 - u, 1 - v
        p = a + (b - a) * u + (c - a) * v
        if any((p - q).length < r for q, r in avoid):
            continue
        n = (na * (1 - u - v) + nb * u + nc * v).normalized()
        d = _comb(o, p, n)
        key = (round(p.x / cell), round(p.y / cell), round(p.z / cell))
        if key not in clump:
            clump[key] = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.28
        jit = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.14 + clump[key]
        L = length * rnd.uniform(0.62, 1.15) * (1.35 if rnd.random() < 0.06 else 1.0)   # 긴 보호털이 조금 섞인다
        face = o.parent_bone == 'head' and NOSE[0] is not None and (p - NOSE[0]).length < 0.3   # 얼굴 앞쪽은 짧고 납작하게
        if face:
            L *= 0.45 + (p - NOSE[0]).length * 1.6
        q, dirv = p - n * 0.004, (n * (0.42 if face else 0.62) + d * (0.85 if face else 0.6) + jit * 0.5).normalized()
        for k in range(PTS):
            pos.extend(inv @ q)
            radii.append(rad * scale * (1 - k / (PTS - 1)) ** 0.8 * 0.95 + rad * 0.05)
            dirv = (dirv + d * 0.42 + Vector((0, 0, -0.07))).normalized()
            q = q + dirv * (L / (PTS - 1))
        made += 1
    if not made:
        return None
    hc = bpy.data.hair_curves.new('fur_' + o.name)
    hc.add_curves([PTS] * made)
    hc.position_data.foreach_set('vector', pos)
    at = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT')
    at.data.foreach_set('value', radii)
    hc.materials.append(hair_mat(f'hair_{kind}{root}{tip}'[:60], root, tip))
    h = bpy.data.objects.new('fur_' + o.name, hc)
    bpy.context.scene.collection.objects.link(h)
    h.parent = o
    return h


def _mul(c, k):
    return tuple(min(1.0, x * k) for x in c)


def _glossy(o, color, rough, coat=1.0, bump=0.0, scale=40.0):
    m = C.principled(f'real_{o.name}', color, rough=rough, coat=coat)
    if bump:
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        v = nt.nodes.new('ShaderNodeTexVoronoi')
        v.inputs['Scale'].default_value = scale
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.02
        nt.links.new(v.outputs['Distance'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    for i in range(len(o.data.materials)):
        o.data.materials[i] = m


def world_hdri(path, strength=1.0, rot=0.0):
    w = bpy.context.scene.world or bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out, bg, env = nt.nodes.new('ShaderNodeOutputWorld'), nt.nodes.new('ShaderNodeBackground'), nt.nodes.new('ShaderNodeTexEnvironment')
    mp, tc = nt.nodes.new('ShaderNodeMapping'), nt.nodes.new('ShaderNodeTexCoord')
    env.image = bpy.data.images.load(path, check_existing=True)
    mp.inputs['Rotation'].default_value[2] = math.radians(rot)
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
    nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs['Surface'])


def realize(scene=None, hdri=None, eye_scale=0.62):
    scene = scene or bpy.context.scene
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    eyes = [o for o in meshes if o.name.startswith('eye') and not o.name.startswith('eyehi')]
    for o in meshes:
        md = o.modifiers.get('outline')
        if md:
            md.show_render = md.show_viewport = False
    for o in eyes:   # 큰 흰자 눈 → 작고 검은 젖은 눈(실제 비버)
        o.scale = tuple(s * eye_scale for s in o.scale) if False else o.scale
        _glossy(o, '#120a06', 0.04, 1.0)
    for o in meshes:
        if o.name.startswith(('pupil', 'eyehi')):
            o.hide_render = o.hide_viewport = True
        elif o.name.startswith('nose'):
            _glossy(o, '#1a1210', 0.16, 0.9, 0.35, 60)
        elif o.name.startswith('tooth'):
            _glossy(o, '#d07a2a', 0.22, 0.5)
        elif o.name.startswith('tail') and o.data.materials and o.data.materials[0].name.startswith('paddle'):
            _glossy(o, '#2b211c', 0.42, 0.3, 0.9, 34)
        elif o.name.startswith('tb'):
            o.hide_render = o.hide_viewport = True
        elif o.name.startswith(('foot', 'paw')):
            _glossy(o, '#2e2019', 0.5, 0.15, 0.6, 46)
    for o in meshes:   # 코 · 발 · 앞니 · 꼬리 — 각진 면을 매끈하게
        if o.name.startswith(('nose', 'foot', 'paw', 'tail')) and not o.hide_render:
            ss = o.modifiers.new('rf_sub', 'SUBSURF')
            ss.levels = ss.render_levels = 2
            for q in o.data.polygons:
                q.use_smooth = True
    avoid = []
    for o in eyes:   # 눈알 줄이기는 꼭짓점 중심 기준(뼈에 붙은 조각이라 원점이 뼈에 있다)
        vs = o.data.vertices
        c = sum((v.co for v in vs), Vector()) / len(vs)
        for v in vs:
            v.co = c + (v.co - c) * eye_scale
        o.data.update()
        w = o.matrix_world @ c
        avoid.append((w, max(o.dimensions) * 0.5 * eye_scale * 0.98))
    for o in meshes:
        if o.name.startswith('nose'):
            vs = o.data.vertices
            NOSE[0] = o.matrix_world @ (sum((v.co for v in vs), Vector()) / len(vs))
            avoid.append((NOSE[0], 0.05))
    bpy.context.view_layer.update()
    n = 0
    for o in meshes:
        m = next((x for x in o.data.materials if x and x.name.startswith(tuple(COATS))), None)
        if not m or o.hide_render:
            continue
        kind = next(k for k in COATS if m.name.startswith(k))
        ss = o.modifiers.new('rf_sub', 'SUBSURF')
        ss.levels = ss.render_levels = 2
        while o.modifiers[0].name != 'rf_sub':
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_move_up(modifier='rf_sub')
        for p in o.data.polygons:
            p.use_smooth = True
        base = C.srgb(REAL_FUR if kind in ('fur_', 'tuft_') else REAL_LIGHT)[:3]
        lo, hi = COATS[kind][:2]
        for i, x in enumerate(o.data.materials):   # 살 색(털 사이로 비치는 바탕)
            if x and not x.name.startswith('ink'):
                o.data.materials[i] = C.principled('rf_skin_' + kind, '#4a2f1d' if kind in ('fur_', 'tuft_') else '#8c6a4c', rough=0.9, coat=0.0)
        bpy.context.view_layer.update()
        if fur(o, kind, _mul(base, lo), _mul(base, hi), avoid, 0.6 if o.name.startswith('ear') else 1.0):
            n += 1
    if hdri:
        world_hdri(hdri)
    scene.render.film_transparent = True
    scene.cycles.samples = int(os.environ.get('RF_SAMPLES', '96'))
    scene.cycles.use_denoising = True
    print('realfur', n, 'parts', flush=True)


def realize_ally(meshes, hdri=None, scale=0.62, eye_scale=0.8):
    """KayKit 동료(몸은 옷 · 머리는 retriever_head 조각) — 머리 · 귀 · 갈기에 털, 옷은 천 결 · 가죽은 거칠게. 털색은 그 동료 것을 조금 눌러 쓴다(종이 갈리게)"""
    import colorsys
    bpy.context.view_layer.update()

    def mname(o):
        return next((m.name for m in o.data.materials if m and not m.name.startswith('ink')), '')

    def cen(o):
        return o.matrix_world @ (sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices))
    for o in meshes:
        md = o.modifiers.get('outline')
        if md:
            md.show_render = md.show_viewport = False
    avoid = []
    for o in meshes:
        n = mname(o)
        if 'pupil' in o.name or 'eyehi' in o.name or 'glint' in o.name:
            o.hide_render = True
        elif 'eye' in o.name:
            _glossy(o, '#1a0d07', 0.04, 1.0)
            c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices)
            for v in o.data.vertices:
                v.co = c + (v.co - c) * eye_scale
            avoid.append((cen(o), max(o.dimensions) * 0.5 * eye_scale * 0.95))
        elif n.startswith('nose'):
            _glossy(o, '#171010', 0.15, 0.9, 0.3, 60)
            NOSE[0] = cen(o)
            avoid.append((cen(o), 0.03))
    for o in meshes:
        if o.hide_render or 'eye' in o.name:
            continue
        n = mname(o)
        kind = 'fur_' if n.startswith('fur_') else 'light_' if n.startswith('light_') else 'blaze_' if n.startswith('ret_mark') else None
        if kind:
            c = _base(next(m for m in o.data.materials if m and m.name == n)) or C.srgb(REAL_FUR)[:3]
            h, sa, v = colorsys.rgb_to_hsv(*c)
            c = colorsys.hsv_to_rgb(h, sa * 0.8, v * 0.62)
            ss = o.modifiers.new('rf_sub', 'SUBSURF')
            ss.levels = ss.render_levels = 1
            for q in o.data.polygons:
                q.use_smooth = True
            skin = C.principled(f'rf_skin_{n}', '#%02x%02x%02x' % tuple(int(255 * min(1, x) ** (1 / 2.2) * 0.6) for x in c), rough=0.9, coat=0.0)
            for i, x in enumerate(o.data.materials):
                if x and not x.name.startswith('ink'):
                    o.data.materials[i] = skin
            bpy.context.view_layer.update()
            lo, hi = COATS[kind][:2]
            fur(o, kind, _mul(c, lo), _mul(c, hi), avoid, scale * (0.7 if 'ear' in o.name else 1.0))
            continue
        for m in o.data.materials:   # 옷 · 가죽 · 쇠 — 색을 눌러 낡은 천 결
            b = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
            if not b or m.get('rf_cloth') or m.name.startswith('ink'):
                continue
            m['rf_cloth'] = True
            nt, bc = m.node_tree, b.inputs['Base Color']
            hs = nt.nodes.new('ShaderNodeHueSaturation')
            hs.inputs['Saturation'].default_value, hs.inputs['Value'].default_value = 0.72, 0.6
            if bc.is_linked:
                nt.links.new(bc.links[0].from_socket, hs.inputs['Color'])
            else:
                hs.inputs['Color'].default_value = bc.default_value
            nz = nt.nodes.new('ShaderNodeTexNoise')
            nz.inputs['Scale'].default_value, nz.inputs['Detail'].default_value = 26, 9
            tc = nt.nodes.new('ShaderNodeTexCoord')
            nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 0.62, 1.3
            nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
            mx.inputs['Factor'].default_value = 1.0
            nt.links.new(hs.outputs['Color'], mx.inputs['A'])
            nt.links.new(mr.outputs['Result'], mx.inputs['B'])
            nt.links.new(mx.outputs['Result'], bc)
            bp = nt.nodes.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 0.35, 0.02
            nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
            nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
            b.inputs['Roughness'].default_value = 0.78 if not b.inputs['Roughness'].is_linked else 0.78
    if hdri:
        world_hdri(hdri)
    s = bpy.context.scene
    s.render.film_transparent = True
    s.cycles.samples = int(os.environ.get('RF_SAMPLES', '96'))
    s.cycles.use_denoising = True
