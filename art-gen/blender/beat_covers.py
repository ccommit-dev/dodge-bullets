"""비트 수련 표지 16장 (2026-11-19, 리소스 피드백 ⑤ "비트 표지가 반실사 비버 · 도트가 섞여 게임 비버와 다른 동물처럼 보인다").
예전 표지는 SDXL 그림(털 · 코가 사실적인 비버)이었다. 게임 동료 키트(lib/beaver · roster)로 곡마다 동료 하나 · 둘을 세우고
곡 주제 소품(별 · 행성 · 도시 · 벚꽃 · 네온 격자 · 과일 · 디스코 공 · 북 · 마이크 …)과 두 색 그라데이션 배경을 둔다 — 같은 셀 그림결.
'픽셀' 곡 둘(pixel-rush · playful-pixels)은 ART_STYLE=pixel 로 같은 장면을 도트로.
  ART_STYLE=toon blender -b -P art-gen/blender/beat_covers.py -- <id>     → art-gen/out/beat-covers/<id>.png (512², 불투명)
  (pixel 곡은 ART_STYLE=pixel — 112² 로 렌더해 조립이 최근접으로 키운다)
조립: node scripts/assemble-beat-covers.mjs → public/beat/covers/<id>.png (256²) — 같은 파일명이라 코드는 그대로.
한 Blender 에 캐릭터를 여럿 연달아 렌더하면 멈춘 적이 있어(메모: blender-rig-sprites) 표지마다 Blender 를 따로 띄운다."""
import bpy
import sys
import os
import math
import random
from mathutils import Vector, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bcommon as C
from lib import beaver as BV
from lib import toon as TOON
from lib import cover_bg as BG
import roster as R
import anim2 as A2

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUTDIR = os.path.join(ROOT, 'art-gen', 'out', 'beat-covers')
PIXEL = os.environ.get('ART_STYLE', '') == 'pixel'
RES = 112 if PIXEL else 512
OUT = 0.012
_mats = {}


def M(color, emit=None, es=0.0, metal=0.0, rough=0.7):
    k = (color, emit, es, metal, rough)
    if k not in _mats:
        _mats[k] = C.principled(f'cv{len(_mats)}', color, rough=rough, metal=metal, coat=0.0, emit=emit, emit_strength=es)
        _mats[k]['glow'] = es >= 1.0   # 2판 빛 번짐 렌더에 남길 발광 소품(별 · 창 · 화면 · 플라스마)
    return _mats[k]


def put(name, bm, m, outline=OUT):
    return C.mesh_obj(name, bm, m, smooth=False, outline=outline)


def backdrop(top, bottom):
    """뒤 판 — 세로 그라데이션(발광 재질이라 셀 계단이 안 걸린다)"""
    mat = bpy.data.materials.new('backdrop')
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    ramp.color_ramp.elements[0].color = C.srgb(bottom)
    ramp.color_ramp.elements[1].color = C.srgb(top)
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    C.mesh_obj('backdrop', C.box(Vector((0, 3.0, 0.6)), (14, 0.05, 6)), mat, smooth=False, outline=0.0)


# ── 소품 ──
def stars(rng, n, cols, x=(-1.1, 1.1), z=(0.3, 1.55), y=2.0, s=1.0):
    for i in range(n):
        c = rng.choice(cols)
        r = rng.uniform(0.025, 0.06) * s
        at = Vector((rng.uniform(*x), y, rng.uniform(*z)))
        for k in range(2):   # 네 갈래 반짝임 = 납작한 마름모 둘
            put('star', C.box(at, (r * 2.4, 0.01, r * 0.5), rot=Euler((0, math.radians(90 * k), 0))), M(c, emit=c, es=1.2), 0)


def planet(at, r, col, ring):
    put('planet', C.ellipsoid(Vector(at), (r, r, r), seg=20, rings=12), M(col), OUT * 1.2)
    put('ring', C.torus(Vector(at), r * 1.55, r * 0.09, rot=Euler((math.radians(70), math.radians(-18), 0))), M(ring), OUT * 0.8)


def clouds(rng, spots, col='#ffffff'):
    for (x, z, s) in spots:
        for k in range(3):
            put('cloud', C.ellipsoid(Vector((x + (k - 1) * 0.16 * s, 1.4, z + (0.05 if k == 1 else 0) * s)), (0.17 * s, 0.08, 0.11 * s), seg=12, rings=8), M(col), OUT)


def city(rng, col, win, n=9):
    for i in range(n):
        x = -1.6 + i * 0.4 + rng.uniform(-0.05, 0.05)
        h = rng.uniform(0.5, 1.4)
        put('bld', C.box(Vector((x, 1.6, h / 2 - 0.1)), (0.34, 0.3, h)), M(col), OUT)
        for j in range(int(h / 0.18)):
            for c in (-1, 1):
                if rng.random() < 0.55:
                    put('win', C.box(Vector((x + c * 0.07, 1.44, 0.05 + j * 0.18)), (0.06, 0.01, 0.07)), M(win, emit=win, es=1.4), 0)


def petals(rng, n, cols, x=(-1.1, 1.1), z=(0.0, 1.85)):
    for i in range(n):
        put('petal', C.ellipsoid(Vector((rng.uniform(*x), rng.uniform(0.3, 1.8), rng.uniform(*z))), (0.06, 0.012, 0.035), seg=8, rings=4,
                                 rot=Euler((rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3)))), M(rng.choice(cols)), OUT * 0.5)


def neon_grid(col):
    for i in range(-6, 7):
        put('gx', C.box(Vector((i * 0.32, 0.6, -0.08)), (0.02, 4.0, 0.01)), M(col, emit=col, es=2.0), 0)
    for j in range(0, 12):
        put('gy', C.box(Vector((0, -0.8 + j * 0.32, -0.08)), (4.2, 0.02, 0.01)), M(col, emit=col, es=2.0), 0)


def cubes(rng, n, cols, x=(-1.1, 1.1), z=(-0.1, 1.8)):
    for i in range(n):
        s = rng.uniform(0.1, 0.22)
        put('cube', C.box(Vector((rng.uniform(*x), rng.uniform(0.6, 2.0), rng.uniform(*z))), (s, s, s), rot=Euler((0, 0, rng.uniform(0, 0.6)))), M(rng.choice(cols)), OUT)


def disco(at, r=0.32):
    C.FACET = 10
    put('disco', C.ellipsoid(Vector(at), (r, r, r)), M('#d8dde6', metal=0.8, rough=0.2), OUT)
    C.FACET = 0
    put('dstr', C.tube([Vector(at) + Vector((0, 0, r)), Vector(at) + Vector((0, 0, r + 0.6))], 0.012, seg=6), M('#3b2415'), 0)


def strawberry(at, s=1.0):
    p = Vector(at)
    put('sb', C.ellipsoid(p, (0.13 * s, 0.13 * s, 0.16 * s), egg=0.45), M('#e8334a'), OUT)
    put('sbl', C.cone(p + Vector((0, 0, 0.15 * s)), 0.1 * s, 0.0, 0.06 * s, seg=6), M('#4f9a3a'), OUT * 0.6)


def lemon(at, s=1.0, rot=0.0):
    p = Vector(at)
    put('lem', C.cone(p, 0.17 * s, 0.17 * s, 0.05 * s, seg=18, rot=Euler((math.radians(80), 0, rot))), M('#ffd84d'), OUT)
    put('lemw', C.cone(p + Vector((0, -0.03 * s, 0)), 0.13 * s, 0.13 * s, 0.055 * s, seg=18, rot=Euler((math.radians(80), 0, rot))), M('#fff6c8'), 0)


def drum(at, col, s=1.0):
    p = Vector(at)
    put('drum', C.cone(p, 0.26 * s, 0.26 * s, 0.32 * s, seg=18), M(col), OUT)
    put('drumtop', C.cone(p + Vector((0, 0, 0.165 * s)), 0.25 * s, 0.25 * s, 0.01, seg=18), M('#fff6e0'), OUT * 0.6)
    for z in (-0.13, 0.13):
        put('drumrim', C.torus(p + Vector((0, 0, z * s)), 0.262 * s, 0.022 * s), M('#f2c232', metal=0.6, rough=0.3), OUT * 0.5)


def mic(at):
    p = Vector(at)
    put('micst', C.tube([p, p + Vector((0, 0, 0.75))], 0.018, seg=8), M('#3a3a44'), OUT * 0.6)
    put('micb', C.cone(p + Vector((0, 0, 0.01)), 0.14, 0.14, 0.02, seg=12), M('#3a3a44'), OUT * 0.6)
    put('mich', C.ellipsoid(p + Vector((0, 0, 0.8)), (0.06, 0.06, 0.08)), M('#c8ccd4', metal=0.6, rough=0.3), OUT * 0.6)


def notes(rng, n, cols, x=(-1.05, 1.05), z=(0.85, 1.5)):
    for i in range(n):
        c = rng.choice(cols)
        at = Vector((rng.uniform(*x), 0.9, rng.uniform(*z)))
        put('nh', C.ellipsoid(at, (0.06, 0.03, 0.045), rot=Euler((0, math.radians(-25), 0))), M(c), OUT * 0.6)
        put('ns', C.box(at + Vector((0.05, 0, 0.11)), (0.018, 0.018, 0.22)), M(c), OUT * 0.5)


def cabinet(at, col, screen):
    p = Vector(at)
    put('cab', C.box(p + Vector((0, 0, 0.45)), (0.5, 0.4, 0.9)), M(col), OUT)
    put('scr', C.box(p + Vector((0, -0.21, 0.62)), (0.38, 0.01, 0.3)), M(screen, emit=screen, es=1.6), 0)
    for k, bc in enumerate(('#ff4a6a', '#ffd34d', '#4ad8ff')):
        put('btn', C.ellipsoid(p + Vector((-0.12 + k * 0.12, -0.22, 0.38)), (0.035, 0.02, 0.035)), M(bc, emit=bc, es=0.6), OUT * 0.5)


def plasma(at, col):
    p = Vector(at)
    put('pl', C.ellipsoid(p, (0.18, 0.18, 0.18), seg=16, rings=10), M(col, emit=col, es=3.0), 0)
    for k in range(3):
        put('plr', C.torus(p, 0.26 + 0.08 * k, 0.012, rot=Euler((math.radians(60 + 40 * k), math.radians(20 * k), 0))), M(col, emit=col, es=1.5), 0)


def sun(at, r, col):
    put('sun', C.ellipsoid(Vector(at), (r, r * 0.3, r), seg=20, rings=10), M(col, emit=col, es=1.0), OUT)


def moon(at, r):
    put('moon', C.ellipsoid(Vector(at), (r, r * 0.3, r), seg=20, rings=10), M('#fff4c8', emit='#fff4c8', es=0.8), OUT)
    put('moonc', C.ellipsoid(Vector(at) + Vector((r * 0.45, -0.05, r * 0.25)), (r * 0.82, r * 0.3, r * 0.82), seg=20, rings=10), M('#2a2450'), 0)


def floor_disc(col, r=1.2):
    put('floor', C.cone(Vector((0, 0.15, -0.05)), r, r, 0.08, seg=40), M(col), OUT)


# ── 자세 ──
POSES = {
    'idle': {},
    'cheer': dict(arm_r=150.0, arm_r_out=20.0, arm_l=125.0, arm_l_out=30.0, head=8.0, lean=-4.0),
    'wave': dict(arm_r=140.0, arm_r_out=35.0, head=6.0),
    'fight': dict(arm_l=95.0, aim_l=70.0, lean=10.0),
    'point': dict(arm_l=110.0, arm_l_out=10.0, aim_l=80.0, head=4.0),
}


def character_beaverkit(who, over, at, yaw, pose, idx):   # 11-19 판 — 예전 통통한 비버 동료 키트(BEAT_KIT=beaver)
    cfg = dict(R.ALLIES[who], **over)
    cfg = A2.swap_hands(cfg)
    rig = BV.build(f'{who}{idx}', cfg)
    P = A2.full(POSES[pose], A2.beaver_base(cfg.get('role', 'melee')), A2.FULL_BEAVER)
    rig.arm.rotation_euler.z = math.radians(yaw)
    BV.pose(rig, P)
    rig.arm.location = Vector(at)
    return rig


# 지금 동료 몸(2026-11-30, 사용자 추천 2번 "비트 표지를 지금 캐릭터로") — 동료가 KayKit 몸 + 주인공과 같은 비버 머리(kaykit_allies.py, 다른 세션)로
# 바뀌어 표지의 통통한 비버 키트와 얼굴 · 몸이 달랐다. 그 빌더를 그대로 불러 같은 동료를 세우고 자세는 KayKit 동작 한 장면으로 잡는다.
_KK = None
COVER_K = 1.4   # 표지는 캐릭터가 높이의 절반 넘게 — 전투 시트 키(K.H)보다 크게
KK_POSE = {'idle': ('Idle_A', 0.2), 'cheer': ('Cheering', 0.45), 'wave': ('Waving', 0.4), 'point': ('Ranged_Magic_Raise', 0.55)}


def _kk():
    global _KK
    if _KK is None:
        saved = sys.argv
        sys.argv = [saved[0], '--']   # kaykit_allies 는 불러올 때 argv 의 동료를 렌더한다 — 빈 목록으로 비켜 간다
        import kaykit_allies as K
        sys.argv = saved
        K.load_actions()
        for o in K._import(os.path.join(K.ANIMS, 'Rig_Medium_Simulation.glb')):   # 환호 · 손 흔들기
            bpy.data.objects.remove(o, do_unlink=True)
        _KK = K
    return _KK


def character(who, over, at, yaw, pose, idx):
    if os.environ.get('BEAT_KIT') == 'beaver':
        return character_beaverkit(who, over, at, yaw, pose, idx)
    K = _kk()
    arm, meshes, root, body = K.build(who)
    name, frac = (K.plan(who)[3], 0.45) if pose == 'fight' else KK_POSE[pose]
    K.set_action(arm, K.MOTION['idle'], 0.0)
    lo, hi = K.bounds(body)
    s = K.H * COVER_K / (hi.z - lo.z)
    root.scale = tuple(v * s for v in root.scale)
    bpy.context.view_layer.update()
    lo, hi = K.bounds(body)
    root.location = root.location - Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    piv = bpy.data.objects.new(f'cover_piv{idx}', None)
    bpy.context.scene.collection.objects.link(piv)
    root.parent = piv
    piv.rotation_euler = (0, 0, math.radians(yaw))
    piv.location = Vector(at)
    K.set_action(arm, name, frac)
    bpy.context.view_layer.update()
    for o in [m for m in meshes if not m.modifiers.get('outline')]:
        sc = o.matrix_world.to_scale()
        C.add_outline(o, BV.OUT / max(1e-6, (abs(sc.x) + abs(sc.y) + abs(sc.z)) / 3))
    # 두 번째 동료를 불러오면 같은 이름 메시에 .001 이 붙어 빌더가 몸(_Body)을 못 찾았다 — 세운 뒤 이름을 비켜 준다
    stack = [piv]
    while stack:
        o = stack.pop()
        stack += list(o.children)
        o.name = f'cover{idx}|{o.name}'
    return arm

# 곡마다 — 배경(위, 아래) · 동료 [(id, 덮을 cfg, (x, y, z), yaw, 자세)] · 소품 함수
COVERS = {
    'andromeda': dict(bg=('#2a1a5e', '#0b0a24'), chars=[('orion', {}, (0.0, 0, 0), 32, 'point')],
                      props=lambda rng: (stars(rng, 26, ('#fff6c8', '#9fe8ff', '#ffb8f0')), planet((-0.72, 1.4, 1.3), 0.24, '#c084fc', '#7fe3ff'), floor_disc('#3a2a7a'))),
    'arcade-overdrive': dict(bg=('#ff4a9a', '#3a0a5a'), chars=[('pipi', {}, (0.25, 0, 0), 32, 'cheer')],
                             props=lambda rng: (cabinet((-0.72, 0.6, -0.05), '#2a2a4a', '#4ad8ff'), stars(rng, 10, ('#4ad8ff', '#ffd34d')), floor_disc('#5a1a7a'))),
    'azure-sky': dict(bg=('#5ac8ff', '#e8f8ff'), chars=[('gale', {}, (0.0, 0, 0), 32, 'cheer')],
                      props=lambda rng: (clouds(rng, [(-0.78, 1.4, 0.95), (0.8, 1.45, 0.8), (0.15, 0.25, 1.3)]), floor_disc('#9ad8ff'))),
    'black-city-beat': dict(bg=('#1a2040', '#0a0a14'), chars=[('ash', {}, (0.15, 0, 0), 32, 'idle')],
                            props=lambda rng: (city(rng, '#2a2f48', '#ffd34d'), drum((-0.62, -0.2, 0.12), '#c8352e', 0.85), floor_disc('#2a2a3a'))),
    'cherry-pop': dict(bg=('#ffb8d8', '#fff0f6'), chars=[('ember', {}, (0.0, 0, 0), 32, 'idle')],
                       props=lambda rng: (petals(rng, 40, ('#ff8fb8', '#ffd0e4', '#ffffff')), strawberry((-0.78, 0.2, 0.05), 0.9), floor_disc('#ff9ac4'))),
    'cybernetic-overload': dict(bg=('#0a3a5a', '#05060f'), chars=[('volt', {}, (0.0, 0, 0), 32, 'fight')],
                                props=lambda rng: (neon_grid('#3ae0ff'), stars(rng, 12, ('#3ae0ff', '#ff4a9a')))),
    'dual-racing': dict(bg=('#ff5a4a', '#4a8aff'), chars=[('pyro', {}, (-0.5, 0, 0), 40, 'fight'), ('kiki', {}, (0.5, 0, 0), -40, 'fight')],
                        props=lambda rng: (floor_disc('#3a3a4a', 1.5),)),
    'duel': dict(bg=('#ffb04a', '#3a2a5a'), chars=[('blaze', {}, (-0.5, 0, 0), 40, 'fight'), ('storm', {}, (0.5, 0, 0), -40, 'fight')],
                 props=lambda rng: (sun((0, 1.4, 1.25), 0.36, '#ffe08a'), floor_disc('#6a4a3a', 1.5))),
    'happy-strum-day': dict(bg=('#8fd8ff', '#c8f0a0'), chars=[('toto', {'weapon_r': 'guitar', 'weapon_color': '#e8a060', 'weapon_l': None, 'role': 'bard'}, (0.0, 0, 0), 32, 'idle')],
                            props=lambda rng: (sun((0.78, 1.4, 1.32), 0.25, '#ffd34d'), clouds(rng, [(-0.75, 1.4, 1.3)]), notes(rng, 5, ('#3b2415', '#e8604a')), floor_disc('#7ac04a'))),
    'one-more-time': dict(bg=('#7a3aff', '#ff4a9a'), chars=[('nana', {}, (0.0, 0, 0), 32, 'cheer')],
                          props=lambda rng: (disco((0.62, 1.2, 1.45), 0.26), stars(rng, 18, ('#ffffff', '#ffd34d')), mic((-0.72, 0.0, -0.05)), floor_disc('#4a1a7a'))),
    'pixel-rush': dict(bg=('#4ad86a', '#2a7aff'), chars=[('kiki', {}, (0.0, 0, 0), 32, 'fight')],
                       props=lambda rng: (cubes(rng, 14, ('#ffd34d', '#ff5a4a', '#4ad8ff', '#ffffff')), floor_disc('#2a5a2a'))),
    'plasma-gun': dict(bg=('#1a0a3a', '#000008'), chars=[('flint', {}, (-0.15, 0, 0), 32, 'point')],
                       props=lambda rng: (plasma((0.72, 0.6, 0.85), '#b48cff'), stars(rng, 14, ('#b48cff', '#7fe3ff')), floor_disc('#2a1a4a'))),
    'playful-pixels': dict(bg=('#ffd84d', '#ff8a4a'), chars=[('momo', {}, (0.0, 0, 0), 32, 'cheer')],
                           props=lambda rng: (cubes(rng, 16, ('#4ad8ff', '#ff4a9a', '#ffffff', '#7ac04a')), floor_disc('#c8602a'))),
    'starlight-strut': dict(bg=('#1a1a4a', '#3a2a6a'), chars=[('celes', {}, (0.0, 0, 0), 32, 'wave')],
                            props=lambda rng: (moon((-0.72, 1.4, 1.32), 0.24), stars(rng, 30, ('#fff6c8', '#ffffff', '#ffd0f0')), floor_disc('#4a3a8a'))),
    'strawberry-lemonade': dict(bg=('#ff8fb0', '#ffe68a'), chars=[('lulu', {}, (0.0, 0, 0), 32, 'cheer')],
                                props=lambda rng: (strawberry((-0.78, 0.3, 0.05)), strawberry((0.8, 0.5, 1.4), 0.8), lemon((-0.78, 1.0, 1.45), 1.0, 0.4), lemon((0.82, 0.1, 0.05), 0.85, -0.3), floor_disc('#ff6a90'))),
    'turkish-march': dict(bg=('#c8352e', '#3a0a0a'), chars=[('haha', {}, (0.2, 0, 0), 32, 'idle')],
                          props=lambda rng: (drum((-0.6, -0.2, 0.12), '#f2c232', 0.9), notes(rng, 6, ('#ffd34d', '#fff6e0')), floor_disc('#5a1a1a'))),
    # 2026-12-10 라이선스 곡 교체 — 빠진 곡의 장면을 새 곡에 다시 쓴다(동료 · 자세는 다르게)
    'glockenspiel-garden': dict(bg=('#ffb8d8', '#fff0f6'), chars=[('ember', {}, (0.0, 0, 0), 32, 'cheer')], props=lambda rng: (petals(rng, 40, ('#ff8fb8', '#ffd0e4', '#ffffff')), floor_disc('#ff9ac4'))),
    'toy-box-tune': dict(bg=('#7a3aff', '#ff4a9a'), chars=[('nana', {}, (0.0, 0, 0), 32, 'wave')], props=lambda rng: (stars(rng, 18, ('#ffffff', '#ffd34d')), floor_disc('#4a1a7a'))),
    'market-day-revel': dict(bg=('#c8352e', '#3a0a0a'), chars=[('haha', {}, (0.2, 0, 0), 32, 'cheer')], props=lambda rng: (drum((-0.6, -0.2, 0.12), '#f2c232', 0.9), notes(rng, 6, ('#ffd34d', '#fff6e0')), floor_disc('#5a1a1a'))),
    'alchemists-chamber': dict(bg=('#1a0a3a', '#000008'), chars=[('flint', {}, (-0.15, 0, 0), 32, 'point')], props=lambda rng: (plasma((0.72, 0.6, 0.85), '#b48cff'), stars(rng, 14, ('#b48cff', '#7fe3ff')), floor_disc('#2a1a4a'))),
    'overture-final-battle': dict(bg=('#ffb04a', '#3a2a5a'), chars=[('blaze', {}, (-0.5, 0, 0), 40, 'fight'), ('storm', {}, (0.5, 0, 0), -40, 'fight')], props=lambda rng: (sun((0, 1.4, 1.25), 0.36, '#ffe08a'), floor_disc('#6a4a3a', 1.5))),
    'siege-engines': dict(bg=('#1a2040', '#0a0a14'), chars=[('ash', {}, (0.15, 0, 0), 32, 'fight')], props=lambda rng: (city(rng, '#2a2f48', '#ffd34d'), drum((-0.62, -0.2, 0.12), '#c8352e', 0.85), floor_disc('#2a2a3a'))),
}


# ── 2판 배경 · 이펙트 (2026-12-02, 사용자 "배경과 이펙트 조금 더 퀄 좋게") — BEAT_BG=1 이면 위 1판 소품 ──
# 하늘(그라데이션 + 캐릭터 뒤 빛) → 먼 실루엣 층 둘 · 셋(외곽선 없는 평면 색, 멀수록 하늘색 쪽) → 곡 주제 소품(셀) →
# 부드러운 이펙트(보케 · 별빛 · 빛줄기 · 충돌 불꽃) → 무대(원판 + 빛 고리 + 조명 웅덩이 + 발밑 그림자). 표지는 84px 폭 칸에
# object-fit: cover 로 가운데 75% 만 보이니 주인공 거리(x ±0.8) 밖엔 덜 중요한 것만.
TZ = math.tan(math.radians(6.0))
FZ = -0.01   # floor_disc 윗면


def bk(c, dy):
    """같은 화면 자리 그대로 dy 만큼 뒤로(카메라가 6° 내려다봐 z 를 올려야 겹친다)"""
    return (c[0], c[1] + dy, c[2] + dy * TZ)


def stage(xs, floor, r=1.2, rim=None, pool=None, pool_a=0.35, shadow=0.45):
    if floor:
        floor_disc(floor, r)
    if rim:
        BG.rim(r * 0.97, rim, z=FZ)
    if pool:
        BG.spot_pool(sum(xs) / len(xs), pool, r=0.7 if len(xs) == 1 else 1.1, alpha=pool_a, z=FZ)
    for x in xs:
        BG.contact_shadow(x, alpha=shadow, z=FZ)


def glow_notes(rng, n, cols, halo, x=(-1.0, 1.0), z=(0.9, 1.5), y=0.9):
    for i in range(n):
        c = rng.choice(cols)
        at = Vector((rng.uniform(*x), y, rng.uniform(*z)))
        put('nh', C.ellipsoid(at, (0.06, 0.03, 0.045), rot=Euler((0, math.radians(-25), 0))), M(c), OUT * 0.6)
        put('ns', C.box(at + Vector((0.05, 0, 0.11)), (0.018, 0.018, 0.22)), M(c), OUT * 0.5)
        put('nf', C.box(at + Vector((0.09, 0, 0.19)), (0.08, 0.018, 0.03), rot=Euler((0, math.radians(-30), 0))), M(c), OUT * 0.5)
        BG.halo(bk((at.x + 0.03, y, at.z + 0.06), 0.3), 0.16, halo, s=1.2, alpha=0.5)


def neon_line(pts, y, col, th=0.016):
    m = BG.flat(col, s=2.4, glow=True)
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        BG.quad('neon', m, ((x0 + x1) / 2, y, (z0 + z1) / 2), math.hypot(x1 - x0, z1 - z0) + th, th, math.degrees(math.atan2(z1 - z0, x1 - x0)))


def neon_ring(c, r, col, th=0.016, seg=36):
    x, y, z = c
    neon_line([(x + r * math.cos(2 * math.pi * i / seg), z + r * math.sin(2 * math.pi * i / seg)) for i in range(seg + 1)], y, col, th)


def cloud_floor(r=1.05, col='#ffffff', shade='#d8ecff'):
    """구름 무대 — 둥근 덩이 여럿(셀)"""
    rng = random.Random(7)
    for i in range(16):
        a = 2 * math.pi * i / 16
        x, y = math.cos(a) * r * 0.82, 0.15 + math.sin(a) * 0.38
        s = rng.uniform(0.2, 0.3)
        put('cf', C.ellipsoid(Vector((x, y, -0.1)), (s * 1.3, s, s * 0.55), seg=16, rings=10), M(shade if y > 0.3 else col), OUT)
    put('cfc', C.ellipsoid(Vector((0, 0.15, -0.12)), (r * 0.9, 0.42, 0.11), seg=28, rings=12), M(col), OUT)


def voxel_floor(top, side, n=9, w=0.26):
    for i in range(n):
        x = (i - (n - 1) / 2) * w
        for j, dy in enumerate((0.0, w)):
            put('vx', C.box(Vector((x, 0.12 + dy, -0.15)), (w, w, w - 0.02)), M(side), OUT)
            put('vg', C.box(Vector((x, 0.12 + dy, FZ - 0.025)), (w, w, 0.05)), M(top), OUT)


def pixel_cloud(x, f, y, s, col='#ffffff'):
    m = BG.flat(col)
    z = BG.sz(y, f)
    for dx, dz, w, h in ((0, 0, 4, 1), (0.5, 1, 2, 1), (-1.0, 0.5, 1, 1), (1.5, 0.5, 1, 1)):
        BG.quad('pcl', m, (x + dx * s, y, z + dz * s), w * s, h * s)


def pixel_steps(y, f_base, col, step=0.1, amp=0.08, seed=1):
    rng = random.Random(seed)
    pts = [(-1.8, BG.sz(y, -0.3))]
    x = -1.8
    f = f_base
    while x < 1.8:
        f = max(f_base - amp, min(f_base + amp, f + rng.choice((-1, 0, 1)) * 0.03))
        pts += [(x, BG.sz(y, f)), (x + step, BG.sz(y, f))]
        x += step
    pts.append((x, BG.sz(y, -0.3)))
    BG.poly('vox', pts, y, BG.flat(col))


def pixel_sun(c, r, col, cell=0.04):
    x, y, z = c
    m = BG.flat(col, s=1.6, glow=True)
    n = int(r / cell)
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            if (i * i + j * j) * cell * cell <= r * r:
                BG.quad('psun', m, (x + i * cell, y, z + j * cell), cell * 1.02, cell * 1.02)
    BG.halo(bk(c, 0.05), r * 2.2, col, s=1.0, alpha=0.45, power=2.0)


def pixel_sparkle(c, s, col):
    x, y, z = c
    m = BG.flat(col, s=2.4, glow=True)
    for dx, dz in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        BG.quad('psp', m, (x + dx * s, y, z + dz * s), s, s)


def coin(at, r=0.07):
    p = Vector(at)
    put('coin', C.cone(p, r, r, 0.02, seg=18, rot=Euler((math.radians(90), 0, math.radians(20)))), M('#ffd34d', emit='#ffd34d', es=0.5, metal=0.6, rough=0.3), OUT * 0.6)
    BG.halo(bk(at, 0.05), r * 1.8, '#ffe066', alpha=0.4)


def s_andromeda(rng, xs):
    BG.sky('#0b0a24', '#2a1a5e', mid='#1a1244', glow='#6a3ad8', at=(0.5, 0.56), r=0.55, gs=0.5)
    BG.nebula(rng, 3.2, 7, ('#7a3ad8', '#2a7ad8', '#d84ab8'))
    BG.starfield(rng, 3.1, 80, ('#fff6c8', '#9fe8ff', '#ffffff'))
    for _ in range(7):
        BG.twinkle((rng.uniform(-1.0, 1.0), 2.6, BG.sz(2.6, rng.uniform(0.42, 0.97))), rng.uniform(0.025, 0.065), rng.choice(('#fff6c8', '#9fe8ff', '#ffb8f0')))
    BG.shooting_star((0.75, 2.4, BG.sz(2.4, 0.9)), 0.55, '#ffffff', ang=-158)
    planet((-0.6, 1.4, 1.38), 0.24, '#c084fc', '#7fe3ff')
    BG.halo(bk((-0.6, 1.4, 1.38), 0.3), 0.5, '#b48cff', alpha=0.45)
    stage(xs, '#2a1f5a', rim='#9fe8ff', pool='#b48cff')


def s_arcade(rng, xs):
    BG.sky('#2a0848', '#ff4a9a', mid='#8a1a7a', glow='#ff9ad8', at=(0.56, 0.5), r=0.5, gs=0.45)
    y = 2.6
    BG.skyline(rng, 3.0, 0.2, 0.05, 0.3, '#4a1060', win='#ff9af0', wp=0.12)
    neon_ring((0.55, y, BG.sz(y, 0.78)), 0.17, '#4ad8ff')
    neon_line([(-0.85, BG.sz(y, 0.86)), (-0.7, BG.sz(y, 0.94)), (-0.55, BG.sz(y, 0.86)), (-0.4, BG.sz(y, 0.94)), (-0.25, BG.sz(y, 0.86))], y, '#ffd34d')
    neon_line([(0.05, BG.sz(y, 0.62)), (0.2, BG.sz(y, 0.9)), (0.35, BG.sz(y, 0.62)), (0.05, BG.sz(y, 0.62))], y, '#ff4ad8')
    BG.bokeh(rng, 2.2, 14, ('#ff6ad8', '#4ad8ff', '#ffd34d'), f=(0.25, 0.95), r=(0.03, 0.09))
    neon_grid('#ff6ad8')
    cabinet((-0.72, 0.6, -0.05), '#2a2a4a', '#4ad8ff')
    BG.halo(bk((-0.72, 0.39, 0.57), 0.05), 0.32, '#4ad8ff', alpha=0.5)
    stage(xs, '#5a1a7a', rim='#4ad8ff', pool='#ff9ad8')


def s_azure(rng, xs):
    BG.sky('#eafaff', '#2f9ff0', mid='#8fd4ff', glow='#fffbe0', at=(0.8, 0.86), r=0.5, gs=0.85)
    y = 3.0
    sun = (0.62, y, BG.sz(y, 0.86))
    BG.circle('sun', BG.flat('#fff6d0', s=1.6, glow=True), sun, 0.11)
    BG.halo(bk(sun, 0.05), 0.32, '#fff2b0', alpha=0.6)
    BG.beams([(0.78, 0.86, 0.3, 0.1), (0.78, 0.86, 0.55, 0.0), (0.78, 0.86, 0.05, 0.35)], '#fffbe0', y=2.8, alpha=0.13, w=(0.05, 0.45))
    for i in range(22):   # 먼 구름 바다
        BG.quad('csea', BG.soft(rng.choice(('#ffffff', '#e6f6ff')), 1.0, 0.95, 'disc', 0.25), (rng.uniform(-1.4, 1.4), 2.7, BG.sz(2.7, rng.uniform(0.04, 0.24))), rng.uniform(0.35, 0.6), rng.uniform(0.22, 0.36))
    clouds(rng, [(-0.72, 1.4, 1.0), (0.8, 1.45, 0.62)])
    birds = BG.flat('#3a6a9a')
    for bx, bf in ((-0.35, 0.86), (-0.22, 0.9), (-0.28, 0.8)):
        z = BG.sz(2.2, bf)
        BG.quad('bird', birds, (bx - 0.018, 2.2, z), 0.04, 0.008, 25)
        BG.quad('bird', birds, (bx + 0.018, 2.2, z), 0.04, 0.008, -25)
    BG.bokeh(rng, 1.6, 8, ('#ffffff',), f=(0.3, 0.9), r=(0.02, 0.05), alpha=(0.4, 0.7))
    cloud_floor()
    stage(xs, None, pool='#fffbe0', pool_a=0.3, shadow=0.3)


def s_city(rng, xs):
    BG.sky('#0a0a14', '#1c2a58', mid='#141a34', glow='#3a4a8a', at=(0.5, 0.6), r=0.6, gs=0.45)
    moon_c = (0.62, 3.1, BG.sz(3.1, 0.86))
    BG.circle('moonf', BG.flat('#fff4c8', s=1.4, glow=True), moon_c, 0.09)
    BG.halo(bk(moon_c, 0.05), 0.3, '#c8d8ff', alpha=0.45)
    BG.starfield(rng, 3.2, 30, ('#ffffff', '#c8d8ff'), f=(0.55, 1.0))
    BG.skyline(rng, 2.9, 0.22, 0.12, 0.42, '#232a4a', win='#ffd34d', wp=0.14)
    BG.skyline(rng, 2.4, 0.14, 0.06, 0.3, '#151a2e', win='#ffb84d', wp=0.28, w=(0.18, 0.34))
    BG.bokeh(rng, 2.0, 16, ('#ffb84d', '#ff6a8a', '#ffd34d', '#6ad8ff'), f=(0.12, 0.48), r=(0.025, 0.07), alpha=(0.3, 0.6))
    drum((-0.62, -0.2, 0.12), '#c8352e', 0.85)
    stage(xs, '#22222e', rim='#ff4a9a', pool='#ffd38a')


def s_cherry(rng, xs):
    BG.sky('#fff4f8', '#ffb0d4', mid='#ffd6e8', glow='#ffffff', at=(0.5, 0.55), r=0.55, gs=0.5)
    BG.hills(rng, 3.1, 0.22, 0.03, '#ffd0e4')
    BG.trees(rng, 2.7, 0.18, '#ff9ac4', top='#ffc4dc', n=4, xs=(-1.0, -0.62, 0.66, 1.05), trunk='#9a5a5a')
    BG.hills(rng, 2.3, 0.12, 0.025, '#ffb0cc')
    BG.bokeh(rng, 1.8, 14, ('#ff8fb8', '#ffffff', '#ffd0e4'), f=(0.2, 0.95), r=(0.03, 0.08), alpha=(0.35, 0.65), glow=False)
    petals(rng, 22, ('#ff8fb8', '#ffd0e4', '#ffffff'))
    for _ in range(4):
        BG.twinkle((rng.uniform(-0.9, 0.9), 1.0, BG.sz(1.0, rng.uniform(0.55, 0.92))), rng.uniform(0.03, 0.05), '#ffffff')
    strawberry((-0.78, 0.2, 0.05), 0.9)
    stage(xs, '#ff9ac4', rim='#ffffff', pool='#ffffff', pool_a=0.3, shadow=0.35)


def s_cyber(rng, xs):
    BG.sky('#04050c', '#0a3a5a', mid='#071c2e', glow='#3ae0ff', at=(0.5, 0.5), r=0.5, gs=0.3)
    m_c = BG.soft('#3ae0ff', 1.4, 0.35, 'beam', 1.0, True)
    m_p = BG.soft('#ff4a9a', 1.4, 0.3, 'beam', 1.0, True)
    for i in range(18):   # 데이터 기둥
        x = -1.2 + i * 0.14 + rng.uniform(-0.03, 0.03)
        f0 = rng.uniform(0.12, 0.2)
        BG.beam_mesh('col', m_c if i % 3 else m_p, (x, 2.7, BG.sz(2.7, f0)), (x, 2.7, BG.sz(2.7, f0 + rng.uniform(0.25, 0.7))), 0.035, 0.035)
    circ = BG.flat('#3ae0ff', s=1.5, glow=True)
    for _ in range(9):   # 회로선
        x, f = rng.uniform(-1.1, 1.1), rng.uniform(0.35, 0.95)
        pts = [(x, BG.sz(2.9, f))]
        for k in range(3):
            if k % 2 == 0:
                x += rng.choice((-1, 1)) * rng.uniform(0.12, 0.3)
            else:
                f += rng.choice((-1, 1)) * rng.uniform(0.05, 0.12)
            pts.append((x, BG.sz(2.9, f)))
        neon_line(pts, 2.9, '#2a9ab8', th=0.007)
        BG.circle('node', circ, (pts[-1][0], 2.89, pts[-1][1]), 0.012)
    neon_grid('#3ae0ff')
    for _ in range(6):
        BG.twinkle((rng.uniform(-0.95, 0.95), 1.2, BG.sz(1.2, rng.uniform(0.45, 0.95))), rng.uniform(0.025, 0.05), rng.choice(('#3ae0ff', '#ff4a9a')))
    BG.rim(0.62, '#3ae0ff', z=-0.07, y=0.1)
    BG.rim(0.46, '#ff4a9a', z=-0.07, y=0.1, s=1.6)
    stage(xs, None, pool='#3ae0ff', pool_a=0.3)


def s_racing(rng, xs):
    y = 3.3
    zt, zb = BG.sz(y, 1.15), BG.sz(y, -0.15)
    seam_t, seam_b = BG.sx(0.6), BG.sx(0.4)
    BG.poly('skyL', [(-1.6, zb), (seam_b, zb), (seam_t, zt), (-1.6, zt)], y, BG.flat('#ff7a3a', top='#c8202a'))
    BG.poly('skyR', [(seam_b, zb), (1.6, zb), (1.6, zt), (seam_t, zt)], y, BG.flat('#4ad8ff', top='#2a3ac8'))
    ang = math.degrees(math.atan2(zt - zb, seam_t - seam_b))
    BG.quad('seam', BG.soft('#ffffff', 2.4, 0.9, 'streak', 1.0, True), ((seam_t + seam_b) / 2, y - 0.02, (zt + zb) / 2), math.hypot(seam_t - seam_b, zt - zb), 0.05, ang)
    BG.speed_lines(rng, 2.0, 12, '#ffd0a0', x=(-1.2, -0.1), ang=0.0)
    BG.speed_lines(rng, 2.0, 12, '#c8f0ff', x=(0.1, 1.2), ang=180.0)
    BG.clash((0.0, 0.5, 0.75), '#ffd34d', rng=rng, size=0.3)
    chk = (BG.flat('#ffffff'), BG.flat('#1a1a22'))
    for i in range(16):
        for j in range(2):
            BG.floor_quad('chk', chk[(i + j) % 2], (-1.2 + i * 0.16, -0.55 + j * 0.08, FZ + 0.002), 0.16, 0.08)
    stage(xs, '#34343e', r=1.5, rim='#ffffff', pool='#ffd34d', pool_a=0.25)


def s_duel(rng, xs):
    BG.sky('#ffd06a', '#3a2068', mid='#ff6a6a', glow='#fff0b0', at=(0.5, 0.42), r=0.5, gs=0.65)
    sun_c = (0.0, 3.1, BG.sz(3.1, 0.5))
    BG.circle('sunf', BG.flat('#ffe9a0', s=1.4, glow=True), sun_c, 0.3, seg=40)
    BG.halo(bk(sun_c, 0.05), 0.62, '#ffd06a', alpha=0.5)
    BG.mountains(rng, 2.9, 0.22, 0.2, '#8a3a6a', n=7)
    BG.mountains(rng, 2.5, 0.13, 0.13, '#4a1a48', n=6)
    BG.speed_lines(rng, 1.8, 8, '#ffe0c0', f=(0.3, 0.8), x=(-1.0, 1.0), ln=(0.3, 0.7), ang=0.0, alpha=0.3)
    BG.clash((0.0, 0.5, 0.75), '#ff9a3a', rng=rng, size=0.32)
    BG.bokeh(rng, 0.8, 14, ('#ffd8a0', '#fff0d0'), f=(0.08, 0.32), r=(0.01, 0.025), alpha=(0.5, 0.8))
    stage(xs, '#5a3a3a', r=1.5, rim='#ffb04a', pool='#ffd06a', pool_a=0.25)


def s_strum(rng, xs):
    BG.sky('#f0fff0', '#4ab8ff', mid='#a8e4ff', glow='#fffbe0', at=(0.82, 0.86), r=0.45, gs=0.8)
    sun_c = (0.66, 3.1, BG.sz(3.1, 0.86))
    BG.circle('sunf', BG.flat('#ffe066', s=1.5, glow=True), sun_c, 0.11)
    BG.halo(bk(sun_c, 0.05), 0.32, '#fff2a0', alpha=0.6)
    BG.beams([(0.8, 0.86, 0.35, 0.15), (0.8, 0.86, 0.1, 0.45)], '#fffbe0', y=2.9, alpha=0.12, w=(0.05, 0.4))
    BG.hills(rng, 3.0, 0.27, 0.035, '#b8e8a8')
    BG.hills(rng, 2.6, 0.2, 0.04, '#86cc66')
    BG.hills(rng, 2.2, 0.12, 0.03, '#5aa84a', top='#6ab858')
    for _ in range(26):
        BG.circle('flower', BG.flat(rng.choice(('#ffffff', '#ffd34d', '#ff8fb8', '#ffb0e0'))), (rng.uniform(-1.2, 1.2), 2.15, BG.sz(2.15, rng.uniform(0.02, 0.12))), rng.uniform(0.01, 0.018), seg=10)
    clouds(rng, [(-0.72, 1.4, 1.3)])
    glow_notes(rng, 5, ('#3b2415', '#e8604a'), '#fff6c8')
    stage(xs, '#7ac04a', rim='#fff6c8', pool='#fff6c8', pool_a=0.3)


def s_disco(rng, xs):
    BG.sky('#ff4a9a', '#2a0a7a', mid='#7a2ad8', glow='#ff9af0', at=(0.5, 0.5), r=0.5, gs=0.4)
    for _ in range(34):   # 디스코 공이 뿌린 빛 점
        BG.quad('dspot', BG.soft(rng.choice(('#ffffff', '#ff9af0', '#7ae8ff', '#ffe066')), 1.6, 0.55, 'disc', 0.5, True),
                (rng.uniform(-1.2, 1.2), 3.0, BG.sz(3.0, rng.uniform(0.15, 1.0))), *([rng.uniform(0.03, 0.07)] * 2))
    BG.beams([(0.12, 1.05, 0.42, 0.0), (0.88, 1.05, 0.58, 0.0)], '#ff9af0', y=1.9, alpha=0.2, w=(0.05, 0.6))
    BG.beams([(0.3, 1.05, 0.68, 0.0)], '#7ae8ff', y=1.9, alpha=0.16, w=(0.05, 0.5))
    disco((0.62, 1.2, 1.45), 0.26)
    BG.halo(bk((0.62, 1.2, 1.45), 0.2), 0.46, '#ffffff', alpha=0.4)
    for _ in range(6):
        BG.twinkle((rng.uniform(-0.95, 0.95), 1.0, BG.sz(1.0, rng.uniform(0.45, 0.95))), rng.uniform(0.03, 0.055), rng.choice(('#ffffff', '#ffe066')))
    mic((-0.72, 0.0, -0.05))
    stage(xs, '#4a1a7a', rim='#ff9af0', pool='#ffffff', pool_a=0.3)


def s_pixel_rush(rng, xs):
    BG.sky('#c8f6ff', '#3a8aff', mid='#7ad0ff', glow='#ffffff', at=(0.5, 0.6), r=0.5, gs=0.35)
    pixel_cloud(-0.75, 0.84, 3.0, 0.07)
    pixel_cloud(0.55, 0.92, 3.0, 0.06)
    pixel_cloud(0.95, 0.72, 3.0, 0.05)
    pixel_steps(2.9, 0.24, '#8ae08a', seed=3)
    pixel_steps(2.5, 0.15, '#4ab85a', step=0.12, seed=5)
    cubes(rng, 8, ('#ffd34d', '#ff5a4a', '#4ad8ff', '#ffffff'), z=(0.5, 1.8))
    for c in ((-0.6, 0.8, 1.1), (0.7, 0.8, 0.95), (0.45, 0.8, 1.55)):
        coin(c)
    for _ in range(5):
        pixel_sparkle((rng.uniform(-0.9, 0.9), 1.0, BG.sz(1.0, rng.uniform(0.5, 0.95))), 0.018, '#ffffff')
    voxel_floor('#5ac84a', '#8a5a3a')
    stage(xs, None, shadow=0.4)


def s_plasma(rng, xs):
    BG.sky('#000008', '#1e0c44', mid='#120830', glow='#6a3ad8', at=(0.62, 0.5), r=0.5, gs=0.4)
    BG.nebula(rng, 3.2, 6, ('#6a2ad8', '#2a4ad8', '#b84ad8'))
    BG.starfield(rng, 3.1, 60, ('#ffffff', '#b48cff', '#7fe3ff'))
    orb = (0.58, 0.6, 0.9)
    plasma(orb, '#b48cff')
    BG.halo(bk(orb, 0.1), 0.5, '#b48cff', s=1.3, alpha=0.6, power=1.8)
    BG.arcs(rng, bk(orb, -0.02), '#e0d0ff', n=5, ln=0.5)
    BG.quad('shock', BG.soft('#b48cff', 1.6, 0.6, 'ring', 1.0, True, width=0.07), bk(orb, 0.05), 0.9, 0.9)
    for _ in range(5):
        BG.twinkle((rng.uniform(-0.95, 0.95), 2.4, BG.sz(2.4, rng.uniform(0.45, 0.95))), rng.uniform(0.025, 0.05), rng.choice(('#b48cff', '#7fe3ff')))
    stage(xs, '#2a1a4a', rim='#b48cff', pool='#b48cff')


def s_playful(rng, xs):
    BG.sky('#ffb04a', '#ffe98a', mid='#ffcf5a', glow='#ffffff', at=(0.5, 0.55), r=0.5, gs=0.4)
    pixel_sun((-0.6, 3.0, BG.sz(3.0, 0.82)), 0.14, '#fff6c8')
    pixel_cloud(0.55, 0.86, 3.0, 0.06)
    pixel_cloud(0.0, 0.95, 3.0, 0.05)
    pixel_steps(2.8, 0.2, '#ffcf8a', seed=8)
    cubes(rng, 12, ('#4ad8ff', '#ff4a9a', '#ffffff', '#7ac04a'), z=(0.4, 1.8))
    for _ in range(7):
        pixel_sparkle((rng.uniform(-0.95, 0.95), 1.0, BG.sz(1.0, rng.uniform(0.35, 0.95))), 0.018, rng.choice(('#ffffff', '#ff4a9a')))
    voxel_floor('#ff9a5a', '#a85a2a')
    stage(xs, None, shadow=0.4)


def s_starlight(rng, xs):
    BG.sky('#3a2a6a', '#0c0c2c', mid='#1a1a4a', glow='#5a4aa8', at=(0.5, 0.55), r=0.55, gs=0.45)
    BG.starfield(rng, 3.2, 90, ('#fff6c8', '#ffffff', '#ffd0f0'))
    for _ in range(8):
        BG.twinkle((rng.uniform(-1.0, 1.0), 2.8, BG.sz(2.8, rng.uniform(0.45, 0.97))), rng.uniform(0.025, 0.06), rng.choice(('#fff6c8', '#ffd0f0', '#ffffff')))
    BG.shooting_star((0.7, 2.6, BG.sz(2.6, 0.92)), 0.5, '#ffffff', ang=-155)
    BG.shooting_star((-0.2, 2.6, BG.sz(2.6, 0.97)), 0.35, '#ffd0f0', ang=-150)
    BG.crescent((-0.6, 1.4, 1.38), 0.22, '#fff4c8')
    BG.halo(bk((-0.6, 1.4, 1.38), 0.3), 0.45, '#fff4c8', alpha=0.35)
    BG.hills(rng, 2.9, 0.18, 0.03, '#2a2054')
    BG.skyline(rng, 2.6, 0.12, 0.04, 0.2, '#1a1640', win='#ffd34d', wp=0.18)
    BG.beams([(0.5, 1.08, 0.5, 0.02)], '#fff2c8', y=1.0, alpha=0.18, w=(0.12, 0.9))
    stage(xs, '#4a3a8a', rim='#ffd0f0', pool='#fff2c8', pool_a=0.4)


def s_lemonade(rng, xs):
    BG.sky('#ffe68a', '#ff8fb0', mid='#ffb8a0', glow='#ffffff', at=(0.5, 0.6), r=0.5, gs=0.5)
    BG.bubbles(rng, 2.0, 24, '#ffffff', r=(0.025, 0.08))
    for _ in range(5):
        BG.twinkle((rng.uniform(-0.95, 0.95), 1.0, BG.sz(1.0, rng.uniform(0.5, 0.95))), rng.uniform(0.03, 0.05), '#ffffff')
    strawberry((-0.78, 0.3, 0.05))
    strawberry((0.8, 0.5, 1.4), 0.8)
    lemon((-0.7, 1.0, 1.45), 1.0, 0.4)
    lemon((0.82, 0.1, 0.05), 0.85, -0.3)
    stage(xs, '#ff6a90', rim='#fff6c8', pool='#ffffff', pool_a=0.3)


def s_march(rng, xs):
    BG.sky('#2a0606', '#6a1414', mid='#4a0c0c', glow='#ffb84a', at=(0.56, 0.45), r=0.45, gs=0.45)
    for side in ('L', 'R'):
        BG.curtain(side, '#b0221c', '#6a1010', y=1.3, trim='#f2c232')
    BG.valance('#c02a20', '#7a1410', '#f2c232', y=1.25)
    BG.beams([(0.58, 1.05, 0.58, 0.0)], '#ffe0a0', y=1.1, alpha=0.2, w=(0.12, 0.8))
    planks = (BG.flat('#7a4a2a'), BG.flat('#6a3e22'))
    for i in range(8):
        BG.floor_quad('plank', planks[i % 2], (0, -0.6 + i * 0.22, FZ - 0.004), 3.2, 0.215)
    drum((-0.6, -0.2, 0.12), '#f2c232', 0.9)
    glow_notes(rng, 6, ('#ffd34d', '#fff6e0'), '#ffb84a')
    stage(xs, None, pool='#ffe0a0', pool_a=0.45)


SCENES = {'andromeda': s_andromeda, 'arcade-overdrive': s_arcade, 'azure-sky': s_azure, 'black-city-beat': s_city, 'cherry-pop': s_cherry,
          'cybernetic-overload': s_cyber, 'dual-racing': s_racing, 'duel': s_duel, 'happy-strum-day': s_strum, 'one-more-time': s_disco,
          'pixel-rush': s_pixel_rush, 'plasma-gun': s_plasma, 'playful-pixels': s_playful, 'starlight-strut': s_starlight,
          'strawberry-lemonade': s_lemonade, 'turkish-march': s_march,
          'glockenspiel-garden': s_cherry, 'toy-box-tune': s_disco, 'market-day-revel': s_march, 'alchemists-chamber': s_plasma,
          'overture-final-battle': s_duel, 'siege-engines': s_city}
BG_V = os.environ.get('BEAT_BG', '2')


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    cid = argv[0]
    spec = COVERS[cid]
    C.reset()
    _mats.clear()
    BG.reset()
    C.setup_render(res=(RES, RES), samples=24, film_transparent=False)
    if PIXEL:
        bpy.context.scene.cycles.filter_width = 0.01
    if os.environ.get('LAB_CPU'):
        bpy.context.scene.cycles.device = 'CPU'
    C.lights()
    C.ortho_camera((0.0, 0.78), 2.2, elev_deg=6, dist=10)   # 화면 세로 −0.32 ~ 1.88 · 가로 ±1.1 — 캐릭터가 표지 높이의 절반 넘게
    rng = random.Random(sum(ord(c) * (i + 1) for i, c in enumerate(cid)))
    spread = 1.7 if len(spec['chars']) > 1 and os.environ.get('BEAT_KIT') != 'beaver' else 1.0   # 지금 동료 몸은 키가 커 둘이 서면 겹쳤다
    if BG_V == '1':
        backdrop(*spec['bg'])
    for i, (who, over, at, yaw, pose) in enumerate(spec['chars']):
        character(who, over, (at[0] * spread, at[1], at[2]), yaw, pose, i)
    if BG_V == '1':
        spec['props'](rng)
    else:
        SCENES[cid](rng, [at[0] * spread for _, _, at, _, _ in spec['chars']])
    if TOON.enabled():
        TOON.apply(bpy.context.scene)
    os.makedirs(OUTDIR, exist_ok=True)
    bpy.context.scene.render.filepath = os.path.join(OUTDIR, f'{cid}.png')
    bpy.ops.render.render(write_still=True)
    if BG_V != '1' and os.environ.get('BEAT_BLOOM', '1') == '1':   # 빛 번짐 재료 — 발광만 남긴 두 번째 렌더(조립이 흐려 더한다)
        BG.glow_pass_materials()
        os.makedirs(os.path.join(OUTDIR, 'glow'), exist_ok=True)
        bpy.context.scene.render.filepath = os.path.join(OUTDIR, 'glow', f'{cid}.png')
        bpy.ops.render.render(write_still=True)
    print('DONE', cid)


main()
