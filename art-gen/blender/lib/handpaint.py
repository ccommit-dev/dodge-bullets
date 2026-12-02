"""손그림 칠 (2026-12-02, 사용자: 유물 · 펫 · 탈것 · 몬스터를 새로 — 기준 그림체 "손그림 카툰 고퀄", 무료(CC0 · CC BY)만).
무료 묶음 중에 손그림 카툰으로 여러 종을 덮는 작가가 없어서(조사 12-02) 모양은 이름에 맞는 모델에서 가져오고
칠은 렌더 단계에서 모두 똑같이 입힌다 — 손으로 칠한 텍스처처럼 빛 · 그늘 · 틈 · 가장자리 붓선이 바탕색에 그려진 모습.

apply(scene) 이 lib/toon.apply 자리에 들어간다(재질마다 한 번). Principled 의 바탕색(값이든 텍스처든)을 받아
  1. 빛 방향과 법선 각도로 부드러운 칠 경계(차가운 그늘 → 따뜻한 빛, EASE 네 칸)
  2. 틈새 어둠(Ambient Occlusion) — 따뜻한 어두운 색으로
  3. 위가 밝고 아래가 어두운 세로 번짐(장면 전체 높이 기준)
  4. 빛 받는 모서리 밝은 붓선(Bevel 법선과 면 법선 차이)
  5. 붓결 얼룩(Noise 두 겹 — 밝기 · 색 온도)
  6. 금속 · 광택 재질은 칠한 반짝임 한 점
을 곱해 Emission 으로 낸다(조명과 무관 — 같은 칠이 어떤 모델에도 같게 먹는다). 발광 · 투명은 셀처럼 그대로 더한다.
외곽선은 가늘게(HP_OUTLINE) · 검정 대신 짙은 고동색(HP_INK).
조절: HP_SAT · HP_AO · HP_EDGE · HP_NOISE · HP_OUTLINE · HP_INK · HP_SAMPLES (환경 변수)
"""
import math
import os
import bpy
from mathutils import Vector

LIGHT = (-0.45, -0.62, 0.64)    # lib/toon 과 같은 화면 왼쪽 위 앞
VIEW = (0.0, -0.99, 0.14)       # 카메라 쪽(정면 -Y, 살짝 위)
SAT = float(os.environ.get('HP_SAT', '1.12'))
TOP = float(os.environ.get('HP_TOP', '0.3'))   # 위를 향한 면에 칠한 따뜻한 빛(3판)
AO = float(os.environ.get('HP_AO', '0.25'))
EDGE = float(os.environ.get('HP_EDGE', '0.5'))
RIM = float(os.environ.get('HP_RIM', '0.28'))   # 그늘 쪽 테두리 밝은 칠 — 풀밭 위에서 몸 윤곽이 묻히지 않게
NOISE = float(os.environ.get('HP_NOISE', '0.05'))
OUTLINE = float(os.environ.get('HP_OUTLINE', '0.6'))
INK = os.environ.get('HP_INK', '#3a2216')
SAMPLES = int(os.environ.get('HP_SAMPLES', '48'))
# 칠 경계 — (법선 · 빛 0~1, 색). 그늘은 보라 쪽으로 차갑게, 빛은 노랑 쪽으로 따뜻하게(손그림 카툰의 기본 색 온도)
RAMP = ((0.0, (0.80, 0.79, 0.95)), (0.36, (0.92, 0.91, 1.0)), (0.52, (1.10, 1.07, 1.02)), (0.84, (1.26, 1.19, 1.06)))   # 3판 — 2판도 soft3d 보다 어두웠다   # 2판 — 1판(그늘 0.56)은 탁하고 어두웠다


def _norm(v):
    l = math.sqrt(sum(x * x for x in v))
    return tuple(x / l for x in v)


def _srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def _scene_z():
    """칠의 세로 번짐 기준 — 장면 메시 전체의 높이(외곽선 · 바닥판 빼고)"""
    lo, hi = 1e9, -1e9
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.visible_get():
            continue
        ev = o.evaluated_get(dg)
        for c in ev.bound_box:
            z = (o.matrix_world @ Vector(c)).z
            lo, hi = min(lo, z), max(hi, z)
    if hi <= lo:
        return 0.0, 1.0
    return lo, hi


def _mul(nt, a, b):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'
    m.inputs['Factor'].default_value = 1.0
    nt.links.new(a, m.inputs['A'])
    if isinstance(b, tuple):
        m.inputs['B'].default_value = b
    else:
        nt.links.new(b, m.inputs['B'])
    return m.outputs['Result']


def _paint_material(m, zlo, zhi):
    nt = m.node_tree if m.use_nodes else None
    if nt is None or m.get('hp_done'):
        return
    b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
    if b is None or out is None:
        return
    m['hp_done'] = True
    N = nt.nodes.new
    L = nt.links.new
    geo = N('ShaderNodeNewGeometry')

    # 바탕색 — 채도를 조금 올린다(손그림 카툰은 맑다)
    hs = N('ShaderNodeHueSaturation')
    hs.inputs['Saturation'].default_value = SAT
    base = b.inputs['Base Color']
    if base.is_linked:
        L(base.links[0].from_socket, hs.inputs['Color'])
    else:
        hs.inputs['Color'].default_value = base.default_value
    col = hs.outputs['Color']

    # 1. 빛 · 그늘 칠 경계
    dot = N('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = _norm(LIGHT)
    L(geo.outputs['Normal'], dot.inputs[0])
    lam = N('ShaderNodeMapRange')
    lam.inputs['From Min'].default_value, lam.inputs['From Max'].default_value = -1.0, 1.0
    L(dot.outputs['Value'], lam.inputs['Value'])
    ramp = N('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'EASE'
    els = ramp.color_ramp.elements
    while len(els) < len(RAMP):
        els.new(0.5)
    for el, (pos, c) in zip(els, RAMP):
        el.position, el.color = pos, c + (1.0,)
    L(lam.outputs['Result'], ramp.inputs['Fac'])
    col = _mul(nt, col, ramp.outputs['Color'])

    # 2. 틈새 어둠 — 따뜻한 어두운 색 쪽으로
    if AO > 0:
        ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8
        ao.inputs['Distance'].default_value = 0.09
        aor = N('ShaderNodeMapRange')
        aor.inputs['To Min'].default_value = 1.0 - AO
        L(ao.outputs['AO'], aor.inputs['Value'])
        aot = N('ShaderNodeMix'); aot.data_type = 'RGBA'; aot.blend_type = 'MIX'
        L(aor.outputs['Result'], aot.inputs['Factor'])
        aot.inputs['A'].default_value = (0.55, 0.42, 0.46, 1.0)
        aot.inputs['B'].default_value = (1.0, 1.0, 1.0, 1.0)
        col = _mul(nt, col, aot.outputs['Result'])

    # 3. 세로 번짐 — 위 밝게 · 아래 어둡게
    sep = N('ShaderNodeSeparateXYZ')
    L(geo.outputs['Position'], sep.inputs['Vector'])
    zr = N('ShaderNodeMapRange')
    zr.inputs['From Min'].default_value, zr.inputs['From Max'].default_value = zlo, zhi
    zr.inputs['To Min'].default_value, zr.inputs['To Max'].default_value = 0.96, 1.06
    L(sep.outputs['Z'], zr.inputs['Value'])
    zc = N('ShaderNodeCombineColor')
    for k in ('Red', 'Green', 'Blue'):
        L(zr.outputs['Result'], zc.inputs[k])
    col = _mul(nt, col, zc.outputs['Color'])

    # 5. 붓결 얼룩 — 밝기 한 겹 · 색 온도 한 겹(물체 좌표라 움직여도 붙어 있다)
    if NOISE > 0:
        tc = N('ShaderNodeTexCoord')
        nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 5.0
        nz.inputs['Detail'].default_value = 3.0
        nz.inputs['Distortion'].default_value = 0.8
        L(tc.outputs['Object'], nz.inputs['Vector'])
        nr = N('ShaderNodeMapRange')
        nr.inputs['From Min'].default_value, nr.inputs['From Max'].default_value = 0.3, 0.7
        nr.inputs['To Min'].default_value, nr.inputs['To Max'].default_value = 1.0 - NOISE, 1.0 + NOISE
        L(nz.outputs['Fac'], nr.inputs['Value'])
        nc = N('ShaderNodeCombineColor')
        for k in ('Red', 'Green', 'Blue'):
            L(nr.outputs['Result'], nc.inputs[k])
        col = _mul(nt, col, nc.outputs['Color'])
        nz2 = N('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 3.0
        L(tc.outputs['Object'], nz2.inputs['Vector'])
        warm = N('ShaderNodeMix'); warm.data_type = 'RGBA'; warm.blend_type = 'MIX'
        L(nz2.outputs['Fac'], warm.inputs['Factor'])
        warm.inputs['A'].default_value = (1.0 - NOISE * 0.6, 1.0, 1.0 + NOISE * 0.6, 1.0)
        warm.inputs['B'].default_value = (1.0 + NOISE * 0.6, 1.0, 1.0 - NOISE * 0.6, 1.0)
        col = _mul(nt, col, warm.outputs['Result'])

    # 4. 빛 받는 모서리 붓선
    if EDGE > 0:
        bev = N('ShaderNodeBevel'); bev.samples = 6
        bev.inputs['Radius'].default_value = 0.007
        ed = N('ShaderNodeVectorMath'); ed.operation = 'DOT_PRODUCT'
        L(bev.outputs['Normal'], ed.inputs[0])
        L(geo.outputs['Normal'], ed.inputs[1])
        er = N('ShaderNodeMapRange')   # 1 - dot → 모서리일수록 1
        er.inputs['From Min'].default_value, er.inputs['From Max'].default_value = 0.99, 0.9
        L(ed.outputs['Value'], er.inputs['Value'])
        face = N('ShaderNodeMapRange')   # 빛 쪽 모서리만
        face.inputs['From Min'].default_value, face.inputs['From Max'].default_value = 0.45, 0.8
        L(lam.outputs['Result'], face.inputs['Value'])
        em_ = N('ShaderNodeMath'); em_.operation = 'MULTIPLY'
        L(er.outputs['Result'], em_.inputs[0])
        L(face.outputs['Result'], em_.inputs[1])
        oe = N('ShaderNodeAttribute'); oe.attribute_type = 'OBJECT'; oe.attribute_name = 'hp_edge'   # 물체가 작으면 0(apply 가 적는다)
        em2 = N('ShaderNodeMath'); em2.operation = 'MULTIPLY'
        L(em_.outputs['Value'], em2.inputs[0])
        L(oe.outputs['Fac'], em2.inputs[1])
        ek = N('ShaderNodeMath'); ek.operation = 'MULTIPLY'; ek.inputs[1].default_value = EDGE
        L(em2.outputs['Value'], ek.inputs[0])
        lit = N('ShaderNodeMix'); lit.data_type = 'RGBA'; lit.blend_type = 'SCREEN'
        lit.inputs['Factor'].default_value = 0.55
        L(col, lit.inputs['A'])
        lit.inputs['B'].default_value = (1.0, 0.93, 0.78, 1.0)
        mixe = N('ShaderNodeMix'); mixe.data_type = 'RGBA'; mixe.blend_type = 'MIX'
        L(ek.outputs['Value'], mixe.inputs['Factor'])
        L(col, mixe.inputs['A'])
        L(lit.outputs['Result'], mixe.inputs['B'])
        col = mixe.outputs['Result']

    # 4a. 위를 향한 면 — 따뜻한 빛 칠(손그림의 윗면 하이라이트 띠)
    if TOP > 0:
        up = N('ShaderNodeSeparateXYZ')
        L(geo.outputs['Normal'], up.inputs['Vector'])
        ur = N('ShaderNodeMapRange')
        ur.inputs['From Min'].default_value, ur.inputs['From Max'].default_value = 0.55, 0.95
        L(up.outputs['Z'], ur.inputs['Value'])
        uk = N('ShaderNodeMath'); uk.operation = 'MULTIPLY'; uk.inputs[1].default_value = TOP
        L(ur.outputs['Result'], uk.inputs[0])
        ul = N('ShaderNodeMix'); ul.data_type = 'RGBA'; ul.blend_type = 'SCREEN'
        L(uk.outputs['Value'], ul.inputs['Factor'])
        L(col, ul.inputs['A'])
        ul.inputs['B'].default_value = (1.0, 0.94, 0.78, 1.0)
        col = ul.outputs['Result']

    # 4b. 그늘 쪽 테두리 빛(손그림 카툰의 뒤 빛 붓선)
    if RIM > 0:
        lw = N('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
        rr = N('ShaderNodeMapRange')
        rr.inputs['From Min'].default_value, rr.inputs['From Max'].default_value = 0.55, 0.85
        L(lw.outputs['Facing'], rr.inputs['Value'])
        sh = N('ShaderNodeMapRange')   # 빛 반대쪽일수록 1
        sh.inputs['From Min'].default_value, sh.inputs['From Max'].default_value = 0.6, 0.3
        L(lam.outputs['Result'], sh.inputs['Value'])
        rm = N('ShaderNodeMath'); rm.operation = 'MULTIPLY'
        L(rr.outputs['Result'], rm.inputs[0])
        L(sh.outputs['Result'], rm.inputs[1])
        rk = N('ShaderNodeMath'); rk.operation = 'MULTIPLY'; rk.inputs[1].default_value = RIM
        L(rm.outputs['Value'], rk.inputs[0])
        rl = N('ShaderNodeMix'); rl.data_type = 'RGBA'; rl.blend_type = 'SCREEN'
        L(rk.outputs['Value'], rl.inputs['Factor'])
        L(col, rl.inputs['A'])
        rl.inputs['B'].default_value = (0.78, 0.86, 1.0, 1.0)
        col = rl.outputs['Result']

    # 6. 광택 재질 — 칠한 반짝임 한 점
    met = b.inputs['Metallic'].default_value if not b.inputs['Metallic'].is_linked else 0.0
    rough = b.inputs['Roughness'].default_value if not b.inputs['Roughness'].is_linked else 0.6
    shine = max(met, 1.0 - rough / 0.35 if rough < 0.35 else 0.0)
    if shine > 0.25:
        hv = _norm(tuple(a + c for a, c in zip(_norm(LIGHT), VIEW)))
        hd = N('ShaderNodeVectorMath'); hd.operation = 'DOT_PRODUCT'
        hd.inputs[1].default_value = hv
        L(geo.outputs['Normal'], hd.inputs[0])
        sr = N('ShaderNodeValToRGB'); sr.color_ramp.interpolation = 'EASE'
        se = sr.color_ramp.elements
        se[0].position, se[0].color = 0.9, (0, 0, 0, 1)
        se[1].position, se[1].color = 0.975, (1, 1, 1, 1)
        L(hd.outputs['Value'], sr.inputs['Fac'])
        sk = N('ShaderNodeMath'); sk.operation = 'MULTIPLY'; sk.inputs[1].default_value = 0.7 * min(1.0, shine)
        L(sr.outputs['Color'], sk.inputs[0])
        wm = N('ShaderNodeMix'); wm.data_type = 'RGBA'; wm.blend_type = 'MIX'
        L(sk.outputs['Value'], wm.inputs['Factor'])
        L(col, wm.inputs['A'])
        wm.inputs['B'].default_value = (1.0, 0.98, 0.9, 1.0)
        col = wm.outputs['Result']

    em = N('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    L(col, em.inputs['Color'])
    shader = em.outputs['Emission']
    es = b.inputs['Emission Strength']
    if es.is_linked or es.default_value > 0:
        glow = N('ShaderNodeEmission')
        ec = b.inputs['Emission Color']
        if ec.is_linked:
            L(ec.links[0].from_socket, glow.inputs['Color'])
        else:
            glow.inputs['Color'].default_value = ec.default_value
        if es.is_linked:
            L(es.links[0].from_socket, glow.inputs['Strength'])
        else:
            glow.inputs['Strength'].default_value = es.default_value
        add = N('ShaderNodeAddShader')
        L(shader, add.inputs[0])
        L(glow.outputs['Emission'], add.inputs[1])
        shader = add.outputs['Shader']
    alpha = b.inputs['Alpha']
    if alpha.is_linked or alpha.default_value < 0.999:
        tr = N('ShaderNodeBsdfTransparent')
        mx = N('ShaderNodeMixShader')
        if alpha.is_linked:
            L(alpha.links[0].from_socket, mx.inputs['Fac'])
        else:
            mx.inputs['Fac'].default_value = alpha.default_value
        L(tr.outputs['BSDF'], mx.inputs[1])
        L(shader, mx.inputs[2])
        shader = mx.outputs['Shader']
    for l in list(out.inputs['Surface'].links):
        nt.links.remove(l)
    L(shader, out.inputs['Surface'])


def _ink():
    for m in bpy.data.materials:
        if not m.name.startswith('ink_outline') or not m.use_nodes or m.get('hp_ink'):
            continue
        m['hp_ink'] = True
        for n in m.node_tree.nodes:
            if n.type == 'EMISSION':
                n.inputs['Color'].default_value = _srgb(INK)


def apply(scene=None):
    """장면의 모든 재질에 손그림 칠 · 외곽선 가늘게 · 고동색. 여러 번 불러도 한 번만"""
    scene = scene or bpy.context.scene
    zlo, zhi = _scene_z()
    span = max(1e-6, zhi - zlo)
    for o in bpy.data.objects:   # 모서리 붓선은 장면 높이의 12% 넘는 물체만 — 눈 · 이빨 · 단추 같은 작은 구슬에 흰 고리가 생겼다(1판)
        if o.type == 'MESH':
            ws = [o.matrix_world @ Vector(c) for c in o.bound_box]   # 부모 배율까지 든 월드 크기
            d = max(max(v[i] for v in ws) - min(v[i] for v in ws) for i in range(3))
            o['hp_edge'] = 1.0 if d >= 0.12 * span else 0.0
    for m in bpy.data.materials:
        if m.name.startswith('ink_outline'):
            continue
        _paint_material(m, zlo, zhi)
    _ink()
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.get('hp_outline'):
            continue
        md = o.modifiers.get('outline')
        if md is not None:
            md.thickness *= OUTLINE
            o['hp_outline'] = True
    try:
        scene.cycles.samples = SAMPLES
        scene.cycles.use_denoising = True
    except Exception:
        pass


def enabled():
    return True
