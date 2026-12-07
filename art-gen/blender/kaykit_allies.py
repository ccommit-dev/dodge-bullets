"""KayKit 동료 (2026-11-30, 사용자: "동료리소스 실제 조금더 좋은걸로 다운 수정 시도" → 고른 것 "B1 KayKit Adventurers" · "동료 58명 전부").

받은 묶음(CC0, 저장소 밖 art-gen/out/kaykit):
  adventurers/KayKit_Adventurers_2.0_FREE — 인물 여섯(Barbarian · Knight · Mage · Ranger · Rogue · Rogue_Hooded, 같은 Rig_Medium 뼈) · 무기 · 소품 glTF
  animations/KayKit_Character_Animations_1.1 — Rig_Medium 동작(General · MovementBasic · CombatMelee · CombatRanged)
동료 시트 배치(art-gen/anim-layout.json ally: 대기 6 · 걷기 6 · 덤빔 8 · 피격 4)로 굽는다. 카메라 · 조명 · 셀 그림결 · 잉크 외곽선은 비버 동료와 같고
(render_roster · lib/toon · beaver.OUT). 왼쪽(−32°)을 보게 굽고 조립이 칸마다 뒤집는다(meta source kaykit). 몸 높이는 비버 동료 머리 꼭대기(0.95)와 같게 — 조립(assemble-anim2)이 비버 동료와 같은 배율로 앉힌다.
  blender -b -P art-gen/blender/kaykit_allies.py -- <동료 id> …   (ART_STYLE=toon | pixel) → art-gen/out/b3d2(-px)/<id>/"""
import bpy
import sys
import os
import json
import math
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_roster as RR
import anim2 as A2
from lib import bcommon as C
from lib import beaver as BV
from lib import toon as TOON
import roster as R   # 동료마다 털색 · 모자(비버 그대로)

PIXEL = os.environ.get('ART_STYLE', '') == 'pixel'
FLAT = os.environ.get('KK_FLAT', '1') == '1'   # 12-01 A안: 몸 색판 평면 칠 + 외곽선 이음매 붙이기(KK_FLAT=0 이면 11-30 그대로)
VARY = os.environ.get('KK_VARY', '1') == '1'   # 12-01 다양화: 옷 색에 동료 고유 색 · 등급별 목수건 · 배낭 · 망토(KK_VARY=0 이면 이전 그대로)
if PIXEL:
    RR.RES = int(os.environ.get('PIXEL_RES', '89'))
# 실사 그림체 (2026-12-07) — REAL_ART=1: 머리 털 · 천 결(lib/realfur.realize_ally) · HDRI 조명으로 art-gen/out/b3d2-real 에(조립 assemble-anim2.mjs --real)
REAL = os.environ.get('REAL_ART', '') == '1'
REAL_HDRI = os.environ.get('REAL_HDRI') or os.path.join(RR.ROOT, 'art-gen', 'out', 'polyhaven', 'hdri', 'forest_slope', 'forest_slope.hdr')
OUT = os.environ.get('B3D2_OUT') or os.path.join(RR.ROOT, 'art-gen', 'out', 'b3d2-px' if PIXEL else 'b3d2-real' if REAL else 'b3d2')
KK = os.path.join(RR.ROOT, 'art-gen', 'out', 'kaykit')
CHARS = os.path.join(KK, 'adventurers', 'KayKit_Adventurers_2.0_FREE', 'Characters', 'gltf')
ITEMS = os.path.join(KK, 'adventurers', 'KayKit_Adventurers_2.0_FREE', 'Assets', 'gltf')
ANIMS = os.path.join(KK, 'animations', 'KayKit_Character_Animations_1.1', 'Animations', 'gltf', 'Rig_Medium')
LAYOUT = json.load(open(os.path.join(RR.ROOT, 'art-gen', 'anim-layout.json'), encoding='utf-8'))['ally']
H = 0.95   # 대기 0칸 몸 높이(발 → 머리 꼭대기) — 비버 동료와 같은 키

# 동료마다 등급 · 속성 — node scripts/kaykit-ally-table.mjs 가 게임 코드(allies.ts)에서 뽑아 둔다
TABLE = {r['id']: r for r in json.load(open(os.path.join(KK, 'allies.json'), encoding='utf-8'))}
HUE = {'fire': 4.0, 'water': 212.0, 'wind': 140.0, 'earth': 36.0}   # 옷 색(채도 높은 칸만)
SHIELD = {'N': 'shield_round', 'R': 'shield_square', 'SR': 'shield_badge', 'SSR': 'shield_badge_color', 'UR': 'shield_spikes_color', 'LR': 'shield_spikes_color'}
HIGH = ('SSR', 'UR', 'LR')


def ally_cfg(ally_id):
    """(바탕 동료 id, 설정) — 스킨(roster.SKINS: 바탕 동료 + 테마 색)이면 바탕 동료 설정 위에 테마를 덮는다"""
    if ally_id in R.SKINS:
        base, over = R.SKINS[ally_id]
        return base, dict(R.ALLIES[base], **over)
    return ally_id, R.ALLIES.get(ally_id, {})


def theme_tint(ally_id):
    """옷 색 (색상°, 세기 0~1) — 스킨은 테마 색(망토 · 로브 · 갑옷 · 모자 순), 동료는 속성색"""
    import colorsys as _cs
    if ally_id in R.SKINS:
        over = R.SKINS[ally_id][1]
        for k in ('cape', 'robe', 'armor', 'hat_color'):
            if over.get(k):
                r_, g_, b_ = _hex(over[k])
                h_, s_, v_ = _cs.rgb_to_hsv(r_, g_, b_)
                return h_ * 360.0, min(1.0, 0.25 + s_ * 1.2)
    base = ally_cfg(ally_id)[0]
    hue = HUE.get(TABLE.get(base, {}).get('el'))
    own = TABLE.get(base, {}).get('hue')
    if hue is not None and own is not None and VARY:   # 12-01 다양화: 속성색 쪽으로 동료 고유 색(게임 hue)을 35% — 같은 속성끼리 옷이 한 색이던 것을 조금씩 가른다
        d = ((float(own) - hue + 540.0) % 360.0) - 180.0
        hue = (hue + 0.35 * d) % 360.0
    return (hue, 1.0) if hue is not None else (None, 0.0)


def plan(ally_id):
    """(인물, 오른손, 왼손, 덤빔 동작) — 비버 로스터의 역할 · 무기를 그대로 옮긴다(동료마다 손에 든 것이 예전과 같은 종류)"""
    base, cfg = ally_cfg(ally_id)
    tier = TABLE.get(base, {}).get('tier', 'N')
    role = cfg.get('role', 'melee')
    w = cfg.get('weapon_l') or cfg.get('weapon_r') or ''
    if role == 'tank':
        right = 'axe_1handed' if w in ('hammer', 'axe') or cfg.get('weapon_r') in ('hammer', 'axe') else 'sword_1handed'
        return ('Knight', right, SHIELD[tier], 'Melee_1H_Attack_Chop' if right.startswith('axe') else 'Melee_1H_Attack_Slice_Diagonal')
    if role == 'bow':
        if w == 'slingshot':
            return ('Ranger', 'crossbow_1handed', None, 'Ranged_1H_Shoot')
        if tier in HIGH:
            return ('Ranger', 'crossbow_2handed', None, 'Ranged_2H_Shoot')
        return ('Ranger', None, 'bow_withString', 'Ranged_Bow_Release')
    if role == 'mage':
        if cfg.get('weapon_r') == 'wand':
            return ('Mage', 'wand', 'spellbook_closed', 'Ranged_Magic_Shoot')
        return ('Mage', 'staff', None, 'Ranged_Magic_Shoot')
    if role == 'healer':
        return ('Mage', 'staff' if tier in HIGH else 'wand', 'spellbook_open', 'Ranged_Magic_Spellcasting')
    if role == 'bard':
        return ('Rogue_Hooded', None, 'spellbook_open', 'Ranged_Magic_Spellcasting')
    # 근접 — 무기 종류대로
    if w in ('axe',):
        return ('Barbarian', 'axe_1handed', None, 'Melee_1H_Attack_Chop')
    if w in ('hammer',):
        return ('Barbarian', 'axe_2handed', None, 'Melee_2H_Attack_Chop')
    if w in ('dagger',):
        return ('Rogue', 'dagger', 'dagger', 'Melee_Dualwield_Attack_Chop')
    if w in ('spear', 'lance', 'trident', 'shovel'):
        return ('Barbarian', 'sword_2handed_color' if tier in HIGH else 'sword_2handed', None, 'Melee_2H_Attack_Stab')
    if w in ('sword',):
        if tier in HIGH:
            return ('Rogue_Hooded', 'sword_2handed_color', None, 'Melee_2H_Attack_Slice')
        return ('Rogue_Hooded', 'sword_1handed', None, 'Melee_1H_Attack_Slice_Diagonal')
    return ('Barbarian', None, None, 'Melee_Unarmed_Attack_Punch_A')

MOTION = {'idle': 'Idle_A', 'walk': 'Walking_A', 'hit': 'Hit_A'}


def _import(path):
    before = set(bpy.data.objects)
    if path.endswith('.gltf') or path.endswith('.glb'):
        bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def _drop_helpers(objs):
    for o in [o for o in objs if o.type == 'MESH' and o.name.startswith('Icosphere') and not o.data.materials]:
        objs.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    return objs


def load_actions():
    """동작 묶음 넷을 한 번씩 불러 액션만 남긴다(마네킹 메시 · 뼈는 지운다)"""
    for f in ('Rig_Medium_General.glb', 'Rig_Medium_MovementBasic.glb', 'Rig_Medium_CombatMelee.glb', 'Rig_Medium_CombatRanged.glb'):
        for o in _import(os.path.join(ANIMS, f)):
            bpy.data.objects.remove(o, do_unlink=True)


# ── 비버로 (2026-11-30, 사용자: KayKit 시험을 보고 "비슷한데 사람이 아닌 비버로 조금씩 · 주인공 캐릭터 풍이랑 맞게") ──
# KayKit 몸 · 옷 · 갑옷 · 무기 · 동작은 그대로 두고 사람 머리만 주인공과 같은 로우 폴리 비버 머리(beaver._lowpoly_body 의 머리 조각)로,
# 살색(텍스처 살구색 칸)은 동료 털색으로, 엉덩이에 노 꼬리. 투구 · 곰 모자 · 마법사 모자는 남기고 얼굴을 가리는 면갑 · 복면은 뺀다.
# 머리카락이 머리 메시에 붙은 인물(궁수 · 도적 · 두건 도적)은 그 동료의 비버 모자(roster hat)를 씌운다
HEADGEAR = ('_Helmet', '_BearHat', '_Hat')
DROP = ('_HelmetVisor', '_Mask')


def _raw_bounds(o):
    ws = [o.matrix_world @ v.co for v in o.data.vertices]
    return Vector((min(w.x for w in ws), min(w.y for w in ws), min(w.z for w in ws))), Vector((max(w.x for w in ws), max(w.y for w in ws), max(w.z for w in ws)))


def _bone_keep(o, arm, bone):
    """쉬는 자세에서 지금 자리 그대로 뼈에 붙인다(world = 뼈 끝 행렬 · 부모 역행렬 · basis)"""
    W = o.matrix_world.copy()
    b = arm.data.bones[bone]
    P = arm.matrix_world @ b.matrix_local @ Matrix.Translation((0, b.length, 0))
    o.parent = arm
    o.parent_type = 'BONE'
    o.parent_bone = bone
    o.matrix_parent_inverse = P.inverted()
    o.matrix_basis = W


def _hex(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def skin_theme(ally_id):
    """스킨이면 (옷 색, 쇠 색 | None) — 옷은 망토 · 로브 · 목도리 · 모자 순, 쇠는 갑옷 · 밝은 장식 · 무기 색 순. 스킨이 아니면 None"""
    if ally_id not in R.SKINS:
        return None
    over = R.SKINS[ally_id][1]
    cloth = next((over[k] for k in ('cape', 'robe', 'scarf', 'armor', 'hat_color') if over.get(k)), None)
    metal = over.get('armor')
    if not metal and over.get('trim') and max(_hex(over['trim'])) > 0.6:
        metal = over['trim']
    if not metal and over.get('weapon_color') and over['weapon_color'].lower() != '#ffffff':
        metal = over['weapon_color']
    return (_hex(cloth), _hex(metal) if metal else None) if cloth else None


def _skin_to_fur(meshes, fur, el_hue=None, k=1.0, theme=None):
    """텍스처의 살구색(살) 칸을 털색으로 — 밝기 결은 남긴다. 그림은 복사해 바꾼다(같은 장면의 다른 동료와 안 섞이게)"""
    import numpy as np
    fr = np.array(_hex(fur), dtype=np.float32)
    done = {}
    for o in meshes:
        for m in o.data.materials:
            if not m or not m.use_nodes:
                continue
            for n in m.node_tree.nodes:
                if n.type != 'TEX_IMAGE' or not n.image:
                    continue
                key = n.image.name
                if key not in done:
                    img = n.image.copy()
                    w, h = img.size
                    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
                    rgb = a[..., :3]
                    mx, mn = rgb.max(-1), rgb.min(-1)
                    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
                    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
                    hue = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
                    skin = (hue > 8) & (hue < 38) & (sat > 0.15) & (sat < 0.55) & (mx > 0.72)
                    if theme is not None:   # 스킨 — 테마 색을 옷(채도 낮은 로브까지)과 회색 쇠 · 천에 넓게. 기본 동료와 한눈에 갈리게(보석 상품)
                        def _paint(mask, col, a_):
                            cn = np.array(col, dtype=np.float32)
                            cv = float(cn.max())
                            tn = cn / max(cv, 1e-6)
                            gain = (1 - a_) + a_ * tn
                            dark = (1 - 0.5 * a_) + 0.5 * a_ * cv
                            rgb[mask] = np.clip(mx[mask][:, None] * gain[None, :] * dark, 0, 1)
                        cloth = (sat > 0.22) & (mx > 0.15) & ((hue < 10) | (hue > 62)) & ~skin
                        gray = (sat < 0.2) & (mx > 0.12) & ~skin
                        _paint(cloth, theme[0], 0.85)
                        _paint(gray, theme[1] or theme[0], 0.6 if theme[1] else 0.4)
                    elif el_hue is not None:   # 옷 · 망토 · 로브(채도 높은 칸) 색을 속성색으로 — 갈색 가죽 · 금(10~62°) · 회색 쇠는 그대로
                        cloth = (sat > 0.38) & (mx > 0.18) & ((hue < 10) | (hue > 62)) & ~skin
                        import colorsys as _cs
                        tr, tg, tb = _cs.hsv_to_rgb(el_hue / 360.0, 1.0, 1.0)
                        tgt = np.array([tr, tg, tb], dtype=np.float32)
                        v, sa = mx[cloth][:, None], sat[cloth][:, None]
                        rgb[cloth] = np.clip(v * (1 - sa * k) + v * sa * k * tgt[None, :], 0, 1)
                    shade = (mx / 0.97)[..., None]
                    if FLAT:   # 털과 명도가 비슷한 갈색 가죽 · 천은 짙게 — 금빛 털 동료 몸이 옷과 한 덩어리로 보였다(12-01 A안)
                        fv = float(fr.max())
                        leather = (~skin) & (hue > 6) & (hue < 48) & (sat > 0.18) & (np.abs(mx - fv) < 0.3)
                        rgb[leather] = np.clip(rgb[leather] * 0.62, 0, 1)
                    rgb[skin] = np.clip(fr[None, :] * shade[skin], 0, 1)
                    a[..., :3] = rgb
                    if FLAT:   # 칸마다 위아래 그라데이션(KayKit 색판)을 한 색으로 — 셀 음영 위에서 줄무늬 · 얼룩으로 보였다(12-01 A안)
                        bh = h // 4
                        for r0 in range(0, h - bh + 1, bh):
                            a[r0:r0 + bh, :, :3] = a[r0 + int(bh * 0.45), :, :3][None, :, :]
                    img.pixels.foreach_set(a.ravel())
                    img.pack()
                    done[key] = img
                n.image = done[key]


def _props(ally_id, base, cfg, arm, meshes, coll, w, blo, bhi, char):
    """12-01 다양화(사용자 "몸 · 옷 · 소품 다양화"): 인물 여섯에 동료 64명이라 몸이 겹친다 — 등급 · 역할로 등 · 목 소품을 가른다.
    일반 · 희귀: KayKit 망토를 벗기고 근접 · 탱커 · 궁수는 목수건, 마법 · 치유 · 연주는 배낭. 영웅 이상은 망토 그대로(높은 등급 = 망토).
    달마시안은 등급과 무관하게 빨간 목수건. 색은 동료 고유 색(게임 hue). 쉬는 자세 좌표로 짓고 가슴뼈에 붙인다"""
    import colorsys as _cs
    from lib import retriever_head as RH
    tier = TABLE.get(base, {}).get('tier', 'N')
    role = cfg.get('role', 'melee')
    kind = RH.kind_of(base) if os.environ.get('ALLY_HEAD', 'retriever') == 'retriever' and not cfg.get('suit') else ''
    low = tier in ('N', 'R')
    if low:
        for o in [m for m in meshes if m.name.endswith('_Cape')]:
            meshes.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
    th = theme_tint(ally_id)[0]   # 옷 색 — 목수건은 그 반대쪽(+160°): 같은 색이면 옷에 묻혀 턱 밑 덩이로 보였다(2판 근접 확인)
    hue = (th + 160.0) if th is not None else float(TABLE.get(base, {}).get('hue', 30))
    r_, g_, b_ = _cs.hsv_to_rgb((hue % 360) / 360.0, 0.5, 0.8)   # KayKit 옷 채도에 맞춰 차분하게
    col = '#%02x%02x%02x' % (int(r_ * 255), int(g_ * 255), int(b_ * 255))
    if kind == 'dalmatian':
        col = '#d8382e'
    cx, cy = (blo.x + bhi.x) / 2, (blo.y + bhi.y) / 2
    out = []
    scarf = kind == 'dalmatian' or (low and (role in ('melee', 'tank') or char == 'Ranger'))
    pack = low and not scarf
    if scarf:   # 목수건 — 목 둘레 고리 + 가슴 앞 둥근 자락 + 옆 매듭. 첫 시험의 뾰족한 세모는 칸 크기에서 수정 · 칼날로 읽혔다(사용자 "어색하지 않은 아트톤")
        m = C.principled(f'kk_scarf_{col}', col, rough=0.9, coat=0.0)
        md = C.principled(f'kk_scarf_d_{col}', '#%02x%02x%02x' % tuple(int(int(col[k:k + 2], 16) * 0.78) for k in (1, 3, 5)), rough=0.9, coat=0.0)
        z = bhi.z - 0.02 * w
        ring = C.mesh_obj('kk_scarf_ring', C.torus(Vector((cx, cy, z)), 0.27 * w, 0.07 * w, seg=16, ring=6), m, coll, smooth=False)
        flap = C.mesh_obj('kk_scarf_flap', C.ellipsoid((cx, blo.y + 0.05 * w, z - 0.1 * w), (0.17 * w, 0.05 * w, 0.13 * w), egg=-0.55, seg=10, rings=6), m, coll, smooth=False)
        knot = C.mesh_obj('kk_scarf_knot', C.ellipsoid((cx + 0.19 * w, blo.y + 0.1 * w, z + 0.01 * w), (0.07 * w, 0.06 * w, 0.06 * w), seg=8, rings=6), md, coll, smooth=False)
        out += [ring, flap, knot]
    if pack:   # 배낭 — 등 뒤 가죽 가방 + 덮개 + 말린 담요
        m = C.principled('kk_pack', '#8a5a32', rough=0.85, coat=0.0)
        m2 = C.principled('kk_pack_flap', '#6a4224', rough=0.85, coat=0.0)
        mb = C.principled(f'kk_roll_{col}', col, rough=0.9, coat=0.0)
        zc = (blo.z + bhi.z) / 2 + 0.08 * w
        y0 = bhi.y + 0.12 * w
        out.append(C.mesh_obj('kk_pack', C.box((cx, y0, zc), (0.25 * w, 0.13 * w, 0.29 * w), bevel=0.04 * w), m, coll, smooth=False))
        out.append(C.mesh_obj('kk_pack_flap', C.box((cx, y0 + 0.02 * w, zc + 0.22 * w), (0.26 * w, 0.14 * w, 0.09 * w), bevel=0.03 * w), m2, coll, smooth=False))
        out.append(C.mesh_obj('kk_pack_roll', C.tube([(cx - 0.3 * w, y0, zc + 0.36 * w), (cx + 0.3 * w, y0, zc + 0.36 * w)], 0.09 * w, seg=8), mb, coll, smooth=False))
    for o in out:
        _bone_keep(o, arm, 'chest')
    return out


# ── 받은 갑옷 조각 입히기 (2026-12-01, 사용자: "주인공 실사버전 파츠처럼 동료도 비슷하게") ──
# 주인공 입는 파츠 · 세트 아이콘과 같은 받은 모델 조각(gear_sf.build — 계열색 · 등급 재질)을 KayKit 몸 뼈 자리에 맞춰 입힌다.
# 계열 = 역할 · 무기(탱커 · 검 → 기사 판금 / 창 → 비늘 / 활 → 가죽 / 마법 · 치유 · 연주 → 로브 · 팔찌), 재질 단계 = 동료 등급(일반 · 희귀 1 · 영웅 · 전설 2 · 신화 · 초월 3).
# 머리는 동물 얼굴이 보이게 그대로(투구 없음). ALLY_SF=0 이면 KayKit 옷 그대로
SF_WEAR = os.environ.get('ALLY_SF', '1') == '1'


def _sf_family(cfg):
    role = cfg.get('role', 'melee')
    w = cfg.get('weapon_l') or cfg.get('weapon_r') or ''
    if role in ('mage', 'healer', 'bard'):
        return 'staff'
    if role == 'bow':
        return 'bow'
    if w in ('spear', 'lance', 'trident', 'shovel'):
        return 'spear'
    return 'sword'


def _sf_fit(objs, center, size, anchor='center'):
    ws = [v.co for o in objs for v in o.data.vertices]
    lo = Vector((min(w.x for w in ws), min(w.y for w in ws), min(w.z for w in ws)))
    hi = Vector((max(w.x for w in ws), max(w.y for w in ws), max(w.z for w in ws)))
    d = hi - lo
    sx = size[0] / max(d.x, 1e-6)
    sz = size[2] / max(d.z, 1e-6) if size[2] else sx
    sy = sx if size[1] is None else size[1] / max(d.y, 1e-6)
    c = (lo + hi) / 2
    piv = Vector((c.x, c.y, lo.z if anchor == 'bottom' else c.z))
    M = Matrix.Translation(center) @ Matrix.Diagonal((sx, sy, sz, 1.0)) @ Matrix.Translation(-piv)
    for o in objs:
        o.data.transform(M)
        o.data.update()


def _sf_parts(fam, slot, t, tag):
    import gear_sf as GS
    parts = GS.build(fam, slot, t)
    for i, o in enumerate(parts):   # 같은 GLB 를 또 불러오면 Blender 가 이름에 .001 을 붙여 메시 찾기가 빗나간다 — 이름을 바꿔 둔다
        o.name = f'sfw_{tag}_{slot}_{i}'
    return parts


def _wear_staff_bits(ally_id, fam, t, arm, bone, out):
    from mathutils import Matrix as _M
    for side, sgn in (('r', -1), ('l', 1)):
        p = _sf_parts(fam, 'gloves', t, ally_id)
        for o in p:
            o.data.transform(_M.Rotation(math.radians(90 * sgn), 4, 'Y'))
        wr, hd = bone(f'wrist.{side}'), bone(f'hand.{side}')
        ln = abs(hd.x - wr.x) * 3.4
        _sf_fit(p, Vector((wr.x + sgn * ln * 0.3, wr.y, wr.z)), (ln, None, ln * 0.5))
        for o in p:
            _bone_keep(o, arm, f'hand.{side}')
        out += p
    for side, sgn in (('r', -1), ('l', 1)):
        p = _sf_parts(fam, 'boots', t, ally_id)
        if side == 'l':
            for o in p:
                o.data.transform(_M.Scale(-1, 4, (1, 0, 0)))
                o.data.flip_normals()
        ft, kn = bone(f'foot.{side}'), bone(f'lowerleg.{side}')
        _sf_fit(p, Vector((ft.x, ft.y - 0.03, 0.0)), (0.26, None, kn.z * 1.05), 'bottom')
        for o in p:
            _bone_keep(o, arm, f'lowerleg.{side}')
        out += p
    return out


def _wear_armor(ally_id, base, cfg, arm, meshes):
    if not SF_WEAR or cfg.get('suit'):
        return []
    from mathutils import Matrix as _M
    fam = _sf_family(cfg)
    tier = TABLE.get(base, {}).get('tier', 'N')
    t = 2 if tier in ('N', 'R', 'SR') else 3   # 낡음(1)은 칸 크기에서 어두운 옷 덩이로 묻혔다 — 동료는 광택(2)부터, 전설 이상 금빛(3)
    bone = lambda n: arm.matrix_world @ arm.data.bones[n].head_local
    body = next(m for m in meshes if m.name.endswith('_Body'))
    blo, bhi = _raw_bounds(body)
    out = []
    if fam == 'staff':   # 마법 · 치유 · 연주 — KayKit 마법사 옷이 이미 로브라 받은 로브(찢긴 자락)를 덧입히면 너덜한 천 조각이 떠 보였다(사용자 "겹치거나 어색한 부분") — 팔찌 · 신발만
        return _wear_staff_bits(ally_id, fam, t, arm, bone, out)
    # 몸통 — KayKit 몸 상자보다 조금 크게(옷 위에 입는다), 가슴뼈
    p = _sf_parts(fam, 'armor', t, ally_id)
    bw, bd, bh = bhi.x - blo.x, bhi.y - blo.y, bhi.z - blo.z
    _sf_fit(p, Vector(((blo.x + bhi.x) / 2, (blo.y + bhi.y) / 2 - 0.02, blo.z + bh * 0.52)), (bw * 1.12, bd * 1.28, bh * (1.02 if fam == 'staff' else 0.92)))
    for o in p:
        _bone_keep(o, arm, 'chest')
    out += p
    # 견갑 — 양 어깨(위팔 뼈 머리) 사이, 가슴뼈
    if fam != 'staff' or t >= 2:
        p = _sf_parts(fam, 'shoulder', t, ally_id)
        ul, ur = bone('upperarm.l'), bone('upperarm.r')
        wdt = (ul.x - ur.x) * 2.5
        _sf_fit(p, (ul + ur) / 2 + Vector((0, 0, 0.08)), (wdt, None, wdt * 0.45))
        for o in p:
            _bone_keep(o, arm, 'chest')
        out += p
    # 장갑 — 손끝이 팔 바깥쪽(T자세 ±X)으로, 손뼈
    for side, sgn in (('r', -1), ('l', 1)):
        p = _sf_parts(fam, 'gloves', t, ally_id)
        R = _M.Rotation(math.radians(90 * sgn), 4, 'Y')
        for o in p:
            o.data.transform(R)
        wr, hd = bone(f'wrist.{side}'), bone(f'hand.{side}')
        ln = abs(hd.x - wr.x) * 4.2
        _sf_fit(p, Vector((wr.x + sgn * ln * 0.38, wr.y, wr.z)), (ln, None, ln * 0.55))
        for o in p:
            _bone_keep(o, arm, f'hand.{side}')
        out += p
    # 신발 — 발바닥이 땅, 정강이뼈
    for side, sgn in (('r', -1), ('l', 1)):
        p = _sf_parts(fam, 'boots', t, ally_id)
        if side == 'l':
            for o in p:
                o.data.transform(_M.Scale(-1, 4, (1, 0, 0)))
                o.data.flip_normals()
        ft = bone(f'foot.{side}')
        kn = bone(f'lowerleg.{side}')
        _sf_fit(p, Vector((ft.x, ft.y - 0.03, 0.0)), (0.26, None, kn.z * 1.05), 'bottom')
        for o in p:
            _bone_keep(o, arm, f'lowerleg.{side}')
        out += p
    return out


def beaverize(ally_id, arm, meshes, char):
    base, cfg = ally_cfg(ally_id)
    tone = {k: cfg[k] for k in ('fur', 'light', 'dark') if k in cfg}
    RET = os.environ.get('ALLY_HEAD', 'retriever') == 'retriever' and not cfg.get('suit')   # ALLY_HEAD=beaver 면 11-30 비버 머리
    if RET:   # 리트리버 동료(12-01) — 털을 리트리버 털색으로(손 · 살 칸도 같이)
        from lib import retriever_head as RH
        tone = RH.tone_for(tone, base)   # 갈래(견종 · 동물)마다 털색 — 12-01 2판
    arm.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    coll = bpy.context.scene.collection
    head = next(m for m in meshes if m.name.endswith('_Head'))
    lo, hi = _raw_bounds(head)
    hc, w = (lo + hi) / 2, hi.x - lo.x
    body = next(m for m in meshes if m.name.endswith('_Body'))
    blo, bhi = _raw_bounds(body)
    for o in [m for m in meshes if m is head or m.name.endswith(DROP)]:
        meshes.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    own_hat = cfg.get('hat') and not cfg.get('suit')
    if own_hat or cfg.get('suit') or cfg.get('bare'):   # bare — 12-01 새 동료: KayKit 투구 · 곰 모자가 동물 얼굴 · 갈기를 덮었다   # 동료 자기 모자(로스터) · 동물 옷 두건이 있으면 KayKit 투구 · 모자는 뺀다 — 인물 여섯에 58명이라 머리 장식이 동료를 가른다
        for o in [m for m in meshes if m.name.endswith(HEADGEAR)]:
            meshes.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
    has_gear = any(m.name.endswith(HEADGEAR) for m in meshes)
    parts = {}
    BV._lowpoly_body(lambda bone, o: parts.setdefault(bone, []).append(o), BV._mats(dict(tone)), coll, dict(tone))
    keep_head = list(parts.get('head', []))
    if not has_gear and own_hat:   # 동료 자기 모자 — beaver.hat · beaver_kit.hat_new(비버 동료와 같은 것)
        from lib import beaver_kit as KIT
        keep_head += BV.hat(cfg['hat'], cfg, coll) or KIT.hat_new(cfg['hat'], cfg, coll)
    tail = list(parts.get('tail', []))
    hands = []
    if cfg.get('suit'):   # 상점 동료 넷(토끼 · 오리 · 다람쥐 · 고양이) — 비버 동료 때와 같은 동물 옷(lib/suit_kit.py)의 두건 · 귀 · 얼굴 소품 · 꼬리 · 앞발 장갑
        from lib import suit_kit as SK
        st = []
        for bone, o in SK.build(cfg, coll):
            if bone == 'head':
                keep_head.append(o)
            elif bone == 'tail':
                st.append(o)
            elif bone.startswith('hand.'):
                hands.append(o)
            else:   # 몸통 옷 · 목걸이 · 물갈퀴는 비버 몸 자리라 KayKit 옷과 안 맞는다
                bpy.data.objects.remove(o, do_unlink=True)
        if st:   # 동물 꼬리가 비버 꼬리를 대신한다
            for o in tail:
                parts['tail'].remove(o)
                bpy.data.objects.remove(o, do_unlink=True)
            tail = st
    dog = None
    if RET:   # 비버 머리 · 노 꼬리 대신 lib/retriever_head(Sketchfab CC BY) — 모자만 남긴다
        for o in list(parts.get('head', [])) + tail:
            if o in keep_head:
                keep_head.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
        parts.pop('head', None)
        parts.pop('tail', None)
        tail = []
        dog = RH.build(BV._mats(dict(tone)), coll, tone, C, base=base)
    for bone, objs in parts.items():   # 비버 몸 · 팔 · 다리는 버린다(KayKit 몸을 쓴다)
        if bone not in ('head', 'tail'):
            for o in objs:
                bpy.data.objects.remove(o, do_unlink=True)
    s = w / (2 * BV.HEAD_R[0])
    for o in hands:   # 장갑 — 비버 손 자리 → 같은 쪽(x 부호) KayKit 손뼈 자리로
        c0 = sum((Vector(v) for v in o.bound_box), Vector()) / 8
        c0 = o.matrix_world @ c0
        src = BV.HAND_L if (c0 - BV.HAND_L).length < (c0 - BV.HAND_R).length else BV.HAND_R
        cand = [b for b in arm.data.bones if b.name in ('hand.l', 'hand.r')]
        hb = next(b for b in cand if ((arm.matrix_world @ b.head_local).x > 0) == (src.x > 0))
        dst = arm.matrix_world @ hb.head_local
        o.matrix_world = Matrix.Translation(dst) @ Matrix.Scale(s * 1.1, 4) @ Matrix.Translation(-src) @ o.matrix_world
        _bone_keep(o, arm, hb.name)
    Th = Matrix.Translation(hc + Vector((0, 0, -0.04 * s))) @ Matrix.Scale(s, 4) @ Matrix.Translation(-BV.HEAD_C)
    for o in keep_head:
        o.matrix_world = Th @ o.matrix_world
        _bone_keep(o, arm, 'head')
    P0 = Vector((0, 0.42, 0.06))
    Tt = Matrix.Translation(Vector((0, bhi.y + 0.12 * s, blo.z + 0.12))) @ Matrix.Scale(s * 1.25, 4) @ Matrix.Translation(-P0)
    for o in tail:
        o.matrix_world = Tt @ o.matrix_world
        _bone_keep(o, arm, 'hips')
    if dog:
        helmets = [m for m in meshes if m.name.endswith(HEADGEAR)]
        RH.place(dog, hc, w, bhi.y, blo.z + 0.12, hats=list(keep_head), btop=Th @ (BV.HEAD_C + Vector((0, 0, BV.HEAD_R[2]))),
                 helmets=helmets, htop=Vector((hc.x, hc.y, hi.z)))
        for role, objs in dog.items():
            for o in objs:
                _bone_keep(o, arm, 'hips' if role == 'tail' else 'head')
                (tail if role == 'tail' else keep_head).append(o)
    hue_, k_ = theme_tint(ally_id)
    _skin_to_fur(meshes, tone.get('fur', '#9a6640'), hue_, k_, skin_theme(ally_id))
    extra = []
    if TABLE.get(base, {}).get('tier') in ('UR', 'LR'):
        import colorsys as _cs
        hue = theme_tint(ally_id)[0] or 45.0
        r_, g_, b_ = _cs.hsv_to_rgb(hue / 360.0, 0.55, 1.0)
        col = '#%02x%02x%02x' % (int(r_ * 255), int(g_ * 255), int(b_ * 255))
        ring = C.mesh_obj('aura_ring', C.torus(Vector((0, 0, 0.03)), 0.62, 0.035, seg=48), BV._accent('aura', col, emit=col, es=2.2), coll)
        _bone_keep(ring, arm, 'root')
        extra.append(ring)
        if TABLE[base]['tier'] == 'LR':
            ring2 = C.mesh_obj('aura_ring2', C.torus(Vector((0, 0, 0.05)), 0.8, 0.025, seg=48), BV._accent('aura2', col, emit=col, es=2.6), coll)
            _bone_keep(ring2, arm, 'root')
            extra.append(ring2)
    if VARY:
        extra += _props(ally_id, base, cfg, arm, meshes, coll, w, blo, bhi, char)
    extra += _wear_armor(ally_id, base, cfg, arm, meshes)
    arm.data.pose_position = 'POSE'
    bpy.context.view_layer.update()
    return keep_head + tail + extra

def _book_leather(o):
    """마법책 표지 분홍(색상 280~350°) → 가죽 갈색(밝기는 그대로). 텍스처를 복사해 바꾼다"""
    import numpy as np
    for mt in o.data.materials:
        if not mt or not mt.use_nodes:
            continue
        for n in mt.node_tree.nodes:
            if n.type != 'TEX_IMAGE' or not n.image:
                continue
            img = n.image.copy()
            w_, h_ = img.size
            a = np.array(img.pixels[:], dtype=np.float32).reshape(h_, w_, 4)
            rgb = a[..., :3]
            mx, mn = rgb.max(-1), rgb.min(-1)
            sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
            r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
            hue = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
            pink = (sat > 0.3) & ((hue > 280) | (hue < 8)) & (b > g)
            leather = np.array([0.62, 0.38, 0.2], dtype=np.float32)
            rgb[pink] = np.clip(mx[pink][:, None] * leather[None, :] / 0.62 * 0.95, 0, 1)
            a[..., :3] = rgb
            img.pixels.foreach_set(a.ravel())
            img.pack()
            n.image = img


def build(ally_id):
    char, right, left, _ = plan(ally_id)
    objs = _drop_helpers(_import(os.path.join(CHARS, f'{char}.glb')))
    arm = next(o for o in objs if o.type == 'ARMATURE')
    meshes = [o for o in objs if o.type == 'MESH']
    meshes += beaverize(ally_id, arm, meshes, char)
    body_meshes = list(meshes)   # 키 재기는 몸(무기 빼고)
    for slot, item in (('handslot.r', right), ('handslot.l', left)):
        if not item:
            continue
        for o in _drop_helpers(_import(os.path.join(ITEMS, f'{item}.gltf'))):
            if o.type != 'MESH':
                continue
            if item.startswith('spellbook') and os.environ.get('RET_POLISH', '1') == '1':   # 12-01 3판 — 분홍 표지가 칸 크기에서 분홍 상자로 보였다 → 가죽 갈색 · 금 장식
                _book_leather(o)
            o.parent = arm
            o.parent_type = 'BONE'
            o.parent_bone = slot
            o.matrix_parent_inverse = Matrix()
            o.location = (0, 0, 0)
            meshes.append(o)
    # 맨 위 빈 노드(glTF 장면 뿌리) — 돌림 · 배율은 여기에
    root = arm
    while root.parent is not None:
        root = root.parent
    return arm, meshes, root, body_meshes


def set_action(arm, name, frac):
    act = bpy.data.actions[name]
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    if hasattr(arm.animation_data, 'action_slot') and act.slots:
        arm.animation_data.action_slot = act.slots[0]
    f0, f1 = act.frame_range
    bpy.context.scene.frame_set(int(round(f0 + (f1 - f0) * frac)))
    bpy.context.view_layer.update()


def bounds(meshes):
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9, 1e9, 1e9)), Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        ev = o.evaluated_get(dg)
        for v in ev.data.vertices:
            w = o.matrix_world @ v.co
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    return lo, hi


def render(ally_id):
    cam = RR.setup()
    load_actions()
    arm, meshes, root, body = build(ally_id)
    attack = plan(ally_id)[3]
    # 키 맞추기 — 대기 0칸에서 몸 높이 H, 발 가운데를 원점에
    set_action(arm, MOTION['idle'], 0.0)
    lo, hi = bounds(body)
    s = H / (hi.z - lo.z)
    root.scale = tuple(v * s for v in root.scale)
    bpy.context.view_layer.update()
    lo, hi = bounds(body)
    root.location = root.location - Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    yaw = math.radians(-RR.YAW)   # 왼쪽을 보게 — KayKit 동작은 오른손 무기라, 조립이 칸마다 뒤집으면 무기가 적 쪽(오른쪽) 손에 온다
    root.rotation_mode = 'XYZ'
    base = root.rotation_euler.copy()
    piv = bpy.data.objects.new('ally_pivot', None)
    bpy.context.scene.collection.objects.link(piv)
    root.parent = piv
    piv.rotation_euler = (0, 0, yaw)
    bpy.context.view_layer.update()
    noink = [t for t in os.environ.get('KK_NOINK', '').split(',') if t]   # 진단용 — 이름에 이 글자가 든 조각은 외곽선을 두르지 않는다
    for o in [m for m in meshes if not m.modifiers.get('outline') and not any(t in m.name for t in noink)]:   # 비버와 같은 잉크 외곽선(굵기는 월드 단위 — 오브젝트 배율로 나눈다). 비버 머리 조각은 이미 있다
        if FLAT and not o.modifiers.get('weld'):   # glTF 는 UV 이음매에서 꼭짓점을 가른다 — 붙이지 않으면 외곽선 껍질이 조각마다 떠서 너덜너덜했다(12-01 A안)
            o.modifiers.new('weld', 'WELD').merge_threshold = 1e-4
        sc = o.matrix_world.to_scale()
        C.add_outline(o, BV.OUT / max(1e-6, (abs(sc.x) + abs(sc.y) + abs(sc.z)) / 3))
    scene = bpy.context.scene
    if PIXEL:
        scene.cycles.filter_width = 0.01
    if REAL:   # 셀 재질 대신 — 셀 조명은 HDRI 와 겹쳐 반으로
        from lib import realfur as RF
        for o in bpy.data.objects:
            if o.type == 'LIGHT':
                o.data.energy *= 0.45
        RF.NOSE[0] = None
        RF.realize_ally(meshes, REAL_HDRI)
    elif TOON.enabled():
        TOON.apply(scene)
    outdir = os.path.join(OUT, ally_id)
    os.makedirs(outdir, exist_ok=True)
    meta = {'res': RR.RES, 'actions': {}, 'source': 'kaykit', 'kit': plan(ally_id)[0]}
    for action, spec in LAYOUT['actions'].items():
        n = spec['frames']
        name = attack if action == 'attack' else MOTION[action]
        frames = []
        for i in range(n):
            frac = i / n if spec['loop'] else (0.08 + 0.84 * i / max(1, n - 1))   # 고리는 끝 = 처음, 한 번 동작은 처음 · 끝 조금 뺀다
            set_action(arm, name, frac)
            scene.render.filepath = os.path.join(outdir, f'{action}_{i}.png')
            bpy.ops.render.render(write_still=True)
            frames.append({'pivot': RR.px(scene, cam, piv.matrix_world @ Vector((0, 0, 0))), 'tint': A2.tint_of(action, i), 'weaponBehind': False})
        meta['actions'][action] = frames
    with open(os.path.join(outdir, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=1)
    print('wrote', ally_id, flush=True)


argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(TABLE)
for a in argv:
    C.reset() if hasattr(C, 'reset') else None
    render(a)
print('DONE')
