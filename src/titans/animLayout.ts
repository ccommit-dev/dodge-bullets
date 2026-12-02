/** 애니메이션 2판 배치 — scripts/assemble-anim2.mjs 가 art-gen/anim-layout.json 에서 쓴다 (손대지 말 것).
 * 시트는 줄 = 동작 · 칸 = 프레임. ms 는 한 바퀴(loop) 또는 한 번 재생 시간. 게임(SpriteArt · EquippedCharacter · player · sprite-anim.css)이 이 값으로 칸을 넘긴다 */
export type AnimAction = { row: number; frames: number; ms: number; loop: boolean };
export type HeroSheet = { width: number; frames: number; ms: number; loop: boolean };
export const ANIM_LAYOUT = {
  "ally": {
    "cell": [
      360,
      274
    ],
    "feet": 0.87,
    "cols": 8,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 6,
        "ms": 1200,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 8,
        "ms": 560,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 4,
        "ms": 320,
        "loop": false
      }
    }
  },
  "monster": {
    "cell": [
      384,
      384
    ],
    "feet": 0.955,
    "cols": 4,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 4,
        "ms": 1400,
        "loop": true
      },
      "prepare": {
        "row": 1,
        "frames": 2,
        "ms": 240,
        "loop": false
      },
      "attack": {
        "row": 2,
        "frames": 4,
        "ms": 420,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "ms": 240,
        "loop": false
      }
    }
  },
  "mount": {
    "cell": [
      480,
      480
    ],
    "feet": 0.945,
    "pivotX": 0.53,
    "cols": 6,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 4,
        "ms": 1400,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "ms": 480,
        "loop": false
      },
      "guard": {
        "row": 3,
        "frames": 4,
        "ms": 480,
        "loop": false
      }
    }
  },
  "hero": {
    "cellHeight": 754,
    "feet": [
      0.4795,
      0.999
    ],
    "sheets": {
      "idle": {
        "width": 377,
        "frames": 6,
        "ms": 1200,
        "loop": true
      },
      "walk": {
        "width": 377,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "width": 470,
        "frames": 8,
        "ms": 480,
        "loop": false
      },
      "guard": {
        "width": 377,
        "frames": 4,
        "ms": 480,
        "loop": false
      }
    },
    "ride": {
      "feetY": 0.87
    }
  }
} as const;
export const ALLY_ANIM_SET: readonly string[] = ["abyss","anvil","ari","ari-blaze","ash","aurora","autumn","bao","birch","blaze","bobo","bronn","bronn-iron","brook","bunny","cat","celes","cinder","coco","coral","dodo","dot","duck","ember","ember-ruby","flint","frost","gaia","gale","garen","garen-magma","gugu","haha","hawk","inferno","kiki","kong","leon","leon-frost","leviathan","lulu","luna","luna-eclipse","marina","mia","momo","moss","nana","nox","nox-abyss","orion","orion-nova","pebble","phoenix","pipi","pyro","rara","reed","rex","rocky","sage","season-1","season-2","sera","sisi","solar","squirrel","storm","tempest","tide","titan","toto","volt","willow"];
export const MONSTER_ANIM_SET: readonly string[] = ["abyss-titan","ancient-treant","armored-ogre","bone-dragon","dragon","fire-demon","flame-wyvern-clean","frost-wolf","goblin","goblin-shaman","goblin-warlord","golden-lion-clean","hellhound","lava-drake","magma-golem","magma-imp","minotaur","moon-wolf-king-clean","moss-golem-clean","mount-boar","mount-deer","mount-drake","mount-wolf","ogre","pet-boss","pet-cat","pet-dragon","pet-fox","pet-frog","pet-goblin","pet-ogre","pet-penguin","pet-slime","pet-wolf","ruin-sentinel","sf-bat","sf-cyclops","sf-dragon-blue","sf-dragon-red","sf-eyeplant","sf-ghost","sf-iceelemental","sf-icegolem","sf-insect","sf-lavagolem","sf-magicgolem","sf-magmahound","sf-mushking","sf-mushy","sf-plant","sf-sandgolem","sf-tentacle","sf-treefellow","sf-werewolf","shadow-wolf-clean","skeleton-goblin","slime","spider-queen","stone-troll","storm-drake","thorn-boar-king","void-imp","void-lich","wolf-king-clean"];
export const HERO_ANIM_READY = true;
/** 큰 칸(576²) 대장 시트가 있는 종 → 원래 원화(PNG)에서 몸이 차지한 세로 비율(그 화면 크기를 지키려고) */
export const MONSTER_HD: Readonly<Record<string, number>> = {"abyss-titan":0.841,"ancient-treant":0.828,"bone-dragon":0.596,"fire-demon":0.774,"flame-wyvern-clean":0.642,"goblin-warlord":0.785,"magma-golem":0.678,"minotaur":0.857,"moon-wolf-king-clean":0.848,"moss-golem-clean":0.698,"ruin-sentinel":0.706,"spider-queen":0.601,"thorn-boar-king":0.846,"void-lich":0.939,"wolf-king-clean":0.789,"sf-iceelemental":0.939,"sf-icegolem":0.679,"sf-insect":0.668,"sf-magmahound":0.848,"sf-mushking":0.785,"sf-treefellow":0.828,"sf-werewolf":0.848};
