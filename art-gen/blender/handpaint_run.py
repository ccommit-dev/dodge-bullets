"""손그림 칠로 기존 렌더 스크립트를 돌린다 (2026-12-02) — 공용 스크립트를 고치지 않고 lib/toon.apply 자리에 lib/handpaint.apply 를 끼운다.
  blender -b -P art-gen/blender/handpaint_run.py -- <스크립트.py> [그 스크립트 인자 …]
  예) … -- qt_monsters.py dragon ogre        (B3D2_OUT 으로 출력 폴더를 따로)
      … -- kaykit_allies.py rex
      … -- sketchfab_icons.py treasure-chest  (SFI_RELIC_OUT 으로 따로)
ART_STYLE 은 toon 으로 둔다(스크립트들이 toon 일 때만 칠 함수를 부른다). 칠 조절은 lib/handpaint 머리말의 HP_* 환경 변수."""
import os
import sys
import runpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault('ART_STYLE', 'toon')
from lib import toon as TOON
from lib import handpaint as HP

TOON.apply = HP.apply
TOON.enabled = HP.enabled

rest = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not rest:
    raise SystemExit('usage: handpaint_run.py -- <script.py> [args…]')
target = os.path.join(HERE, rest[0])
sys.argv = [sys.argv[0], '-P', target, '--'] + rest[1:]
runpy.run_path(target, run_name='__main__')
