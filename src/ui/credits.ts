/**
 * 외부 3D 모델 크레딧 (2026-11-23, 사용자: "sketchfab 에서 다운되는 거 찾아다가 게임에 적용").
 * 모두 Sketchfab 의 CC BY 4.0(작가 표기 · 상업 이용 허용). 원본 모델을 그대로 쓰지 않고 우리 셀 그림체로 다시 렌더했다(변경 표시 — CC BY 요건).
 * 설정 → 더 보기 → 외부 그림 크레딧 이 이 표를 보여 준다. 문서 사본은 docs/CREDITS.md(같이 고친다)
 */
export type ModelCredit = { title: string; author: string; url: string; use: string };

export const SKETCHFAB_CREDITS: readonly ModelCredit[] = [
  // 몬스터 · 대장 · 펫 전부(2026-11-25, 사용자: "새로운 리소스들로 풍 균일하게") — 한 작가 50종 묶음(CC0, 표기는 의무 아님 · 감사 표기). 렌더 art-gen/blender/qt_monsters.py
  { title: "Ultimate Monsters", author: "Quaternius", url: "https://quaternius.com/packs/ultimatemonsters.html", use: "몬스터 · 대장 · 펫 그림 전부 (CC0)" },
  { title: "Ultimate Animated Animals", author: "Quaternius", url: "https://quaternius.com/packs/ultimateanimatedanimals.html", use: "탈것 넷 — 당나귀 · 사슴 · 늑대 · 백마 (CC0)" },
  // 동료 58명 · 동료 스킨(2026-11-30, 사용자: "동료리소스 실제 조금더 좋은걸로" → KayKit, "사람이 아닌 비버로") — 몸 · 옷 · 무기 · 동작은 KayKit, 머리는 주인공과 같은 비버(CC0, 감사 표기). 렌더 art-gen/blender/kaykit_allies.py
  { title: "Character Pack: Adventurers", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-adventurers", use: "동료 몸 · 옷 · 갑옷 · 무기 (CC0)" },
  { title: "Character Animations", author: "Kay Lousberg (KayKit)", url: "https://kaylousberg.itch.io/kaykit-character-animations", use: "동료 대기 · 걷기 · 공격 · 피격 동작 (CC0)" },
  // 동료 머리 · 귀 · 꼬리 = 리트리버(2026-12-01, 사용자: "동료 리트리버 리소스 다운로드 수정") — 털색 · 흰자 눈 · 주둥이 · 혀는 우리가 바꿔 그렸다. 같은 날 "동료를 조금더 다양하게" → 귀 · 주둥이 · 꼬리 · 무늬를 바꿔 견종 6 · 동물 7 갈래. 렌더 art-gen/blender/lib/retriever_head.py
  { title: "Dog Cartoon", author: "Miguexx24", url: "https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81", use: "동료 머리 바탕 — 리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안과 고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이 갈래로 고쳐 씀" },
  // 사냥터 바닥 소품(art-gen/blender/hunt_ground.py SF_PROPS)
  { title: "Low poly Stylized Nature Pack", author: "Satendra Saraswat", url: "https://sketchfab.com/3d-models/low-poly-stylized-nature-pack-9c773e846c6e4448b26b2cdecb2b91bf", use: "사냥터 바닥 덤불 · 꽃 · 버섯 · 결정 · 바위" },
  { title: "[FREE] Lowpoly Volcanic Rocks [Asset Pack]", author: "SimplePolygon", url: "https://sketchfab.com/3d-models/free-lowpoly-volcanic-rocks-asset-pack-4fe6a72f8afa4bafbd03cf384add10f0", use: "사냥터 바닥 바위 · 광석 · 성문 방어 낙석 바위" },
  { title: "Stylized mushrooms", author: "QumoDone", url: "https://sketchfab.com/3d-models/stylized-mushrooms-9d22e02ce2a548959b1c4c4c1d546842", use: "사냥터 바닥 빛나는 버섯(숲 · 심연)" },
  { title: "Cartoon fallen tree", author: "neon_dust", url: "https://sketchfab.com/3d-models/cartoon-fallen-tree-85be5e12759d460cb5f1f0d7a4c109b6", use: "사냥터 바닥 쓰러진 통나무(숲)" },
  { title: "Tree Stump stylized", author: "makcutka250", url: "https://sketchfab.com/3d-models/tree-stump-stylized-adb24e49311b48e69a95c3a5324817ec", use: "사냥터 바닥 그루터기(초원 · 숲)" },
  { title: "Cactus | Pack", author: "YadroGames", url: "https://sketchfab.com/3d-models/cactus-pack-588596f1601d48e6ad4cb24b31c3f33c", use: "사냥터 바닥 선인장(폐허)" },
  // 보석 주인공 캐릭터(2026-11-25, art-gen/blender/lib/sf_rig.py · render_anim2 char@fox — 비버 자세 값을 여우 뼈에 옮겨 렌더)
  { title: "Cartoon Character", author: "MartinDL", url: "https://sketchfab.com/3d-models/cartoon-character-c951392387944060966ac6e8e5cfd2e3", use: "주인공 캐릭터 '여우 모험가'" },
  // 세트 장비 아이콘(2026-12-01, 사용자: "리소스 자체가 퀄이 높아져야해" → 받은 모델 고해상도) — 부위로 떼어 계열색 · 등급 재질로 다시 칠했다. 렌더 art-gen/blender/gear_sf.py
  { title: "Modular Medieval Armor", author: "Jhon Panesso", url: "https://sketchfab.com/3d-models/modular-medieval-armor-f4156f249ea34c19afb57519f6b032af", use: "기사 세트 투구 · 흉갑 · 견갑 · 건틀릿 · 장화" },
  { title: "Fantasy scaled armor", author: "nordwar", url: "https://sketchfab.com/3d-models/fantasy-scaled-armor-c592ef6e41b346bca2e7de9109388276", use: "창기병 세트 비늘 투구 · 갑옷 · 견갑 · 팔토시 · 장화" },
  { title: "Golden Dragon Barbute 1.0", author: "Joan LP", url: "https://sketchfab.com/3d-models/golden-dragon-barbute-10-2447991caa0c456ead38917216189252", use: "창기병 세트 신화 투구" },
  { title: "4 Piece Leather Armor - MetaHuman (rigged)", author: "DevonLux", url: "https://sketchfab.com/3d-models/4-piece-leather-armor-metahuman-rigged-4c10a03dbf3a440c943d383d664248c1", use: "숲 사수 세트 가죽 갑옷 · 견갑 · 장화" },
  { title: "Leather Arm Guard with Support", author: "Multipainkiller Studio", url: "https://sketchfab.com/3d-models/leather-arm-guard-with-support-2ceaf152c27243c99b2c79da3c5115cb", use: "숲 사수 세트 장갑(팔 보호대)" },
  { title: "Wizard Robe and Hood", author: "K3DDesign", url: "https://sketchfab.com/3d-models/wizard-robe-and-hood-54823215e293428d8797086bf0cc4b9c", use: "현자 세트 로브 · 견갑, 숲 사수 세트 두건" },
  { title: "Wizard's Hat", author: "Incg5764", url: "https://sketchfab.com/3d-models/wizards-hat-8a9905ccc8a441cb8de17615812ceb50", use: "현자 세트 모자" },
  { title: "Arcane bracer", author: "Hobu", url: "https://sketchfab.com/3d-models/arcane-bracer-cc440a49df3c498287c70a8020e3225a", use: "현자 세트 장갑" },
  { title: "Lowpoly PBR Knight Armour", author: "soidev", url: "https://sketchfab.com/3d-models/lowpoly-pbr-knight-armour-7e8485a272784e6cb3b5bda68ff319fa", use: "현자 세트 신발" },
  // 유물 3판(2026-12-02, 사용자: "유물 · 펫 · 탈것 · 몬스터 리소스 모두 새로" → 유물 "받은 고퀄 모델 + 손그림 칠") — 56칸 중 35칸. 손그림 칠(art-gen/blender/lib/handpaint.py) · 계열색 다시 칠 · 스티커 테두리로 바꿔 그렸다(변경 표시). 렌더 art-gen/blender/handpaint_lab.py
  { title: "Stylized Crystal Gem pack - Handpainted", author: "ashkan.fancy", url: "https://sketchfab.com/3d-models/stylized-crystal-gem-pack-handpainted-9aa1af6e18b24c99af00e850f9fd2658", use: "유물 '혜성 조각' · '눈꽃 결정'" },
  { title: "Stylized Treasure Chest", author: "Tom Verbeeck", url: "https://sketchfab.com/3d-models/stylized-treasure-chest-dbeae8db89eb433f832d0ef48f12480e", use: "유물 '보물 상자'" },
  { title: "Stylized Treasure Map", author: "Izzy", url: "https://sketchfab.com/3d-models/stylized-treasure-map-cec61143abbc46bc99201b591942688b", use: "유물 '금박 지도'" },
  { title: "Hand painted shovel", author: "Bohdan Lvov", url: "https://sketchfab.com/3d-models/hand-painted-shovel-04e4270e92b649c6b34273eac360081e", use: "유물 '청동 삽'" },
  { title: "Low Poly Stylized Compass", author: "pau.raurellgomis", url: "https://sketchfab.com/3d-models/low-poly-stylized-compass-8de466ea26ab43cdadcf67d86344052a", use: "유물 '해류 나침반'" },
  { title: "Low Poly Clam Shell", author: "gabrielmendesm", url: "https://sketchfab.com/3d-models/low-poly-clam-shell-708f83d6fce940c5827cfd6ce942004d", use: "유물 '조개 껍데기'" },
  { title: "Ring Stylized", author: "Gabrieltim3D", url: "https://sketchfab.com/3d-models/ring-stylized-f57bd7f5c3804bdd926642175287f1d2", use: "유물 '불씨 반지'" },
  { title: "Colorful pinwheel", author: "CiboBlu", url: "https://sketchfab.com/3d-models/colorful-pinwheel-13c59b5341df4989888a219436d173dc", use: "유물 '바람개비'" },
  { title: "Toy haniwa, Japan", author: "kofun", url: "https://sketchfab.com/3d-models/toy-haniwa-japan-856079b4564049ee9e0f81d3d2fa7021", use: "유물 '점토 인형'" },
  { title: "pearl shell", author: "abdullahpowerfull", url: "https://sketchfab.com/3d-models/pearl-shell-902012feb9364cb5bdc44676e5c079a1", use: "유물 '달 조개'" },
  { title: "Golden crown", author: "Pieter Ferreira", url: "https://sketchfab.com/3d-models/golden-crown-5689a9525a2c425d93f7d483b93d8cfa", use: "유물 '비버 왕관'" },
  { title: "Ruby Scepter", author: "Cre-8", url: "https://sketchfab.com/3d-models/ruby-scepter-fc714bca404c4d9e99896d663e8b15e9", use: "유물 '왕의 홀'" },
  { title: "Stylized Dagger", author: "xwhn", url: "https://sketchfab.com/3d-models/stylized-dagger-f742183b679f4964bcbf2b9381ed6c70", use: "유물 '불꽃 단검'" },
  { title: "Stylized tree stump", author: "Aartee", url: "https://sketchfab.com/3d-models/stylized-tree-stump-04d51f5c2fb643aab3b93b451d1b77c9", use: "유물 '고대 뿌리'" },
  { title: "Magic crystal ball", author: "terpsichore", url: "https://sketchfab.com/3d-models/magic-crystal-ball-0d241e81ec6c446aafeb941492915909", use: "유물 '오로라 구슬'" },
  { title: "Dark rock with lava", author: "JaimeBoillot", url: "https://sketchfab.com/3d-models/dark-rock-with-lava-08d098edded54243905af0eca3c42807", use: "유물 '숯 조각'" },
  { title: "Angel Wings", author: "Boooooop", url: "https://sketchfab.com/3d-models/angel-wings-917b4019a1614d179e70cda895fd3f16", use: "유물 '구름 날개'" },
  { title: "Gold_dragon_coin_001_RAG", author: "RadioactiveAG", url: "https://sketchfab.com/3d-models/gold-dragon-coin-001-rag-6467afed3bce4317b326159e8eecbb87", use: "유물 '구리 동전'" },
  { title: "3 Great Feathers Pack", author: "Incg5764", url: "https://sketchfab.com/3d-models/3-great-feathers-pack-ee6a816aa4bf46e399a0169ed826c276", use: "유물 '화염 깃털' · '물총새 깃'" },
  { title: "Sweet Cloak", author: "gozdemrl", url: "https://sketchfab.com/3d-models/sweet-cloak-d149fc4c12084c669d6bd0ac24f213ee", use: "유물 '서리 망토'" },
  { title: "Stylized Oyster", author: "Pedro Perim", url: "https://sketchfab.com/3d-models/stylized-oyster-738c0d4bbe754752817ef02626f95812", use: "유물 '은하 진주'" },
  { title: "Stylized Shield", author: "Arnold Konrad", url: "https://sketchfab.com/3d-models/stylized-shield-233d6ebc5cda4549b6bc85b97b19e1be", use: "유물 '빙하 방패'" },
  { title: "acorn.", author: "sneakyraccoon", url: "https://sketchfab.com/3d-models/acorn-ee1ab5aa39d74b749ab562be02ab6a93", use: "유물 '황금 열매'" },
  { title: "Icicle 01", author: "Elin", url: "https://sketchfab.com/3d-models/icicle-01-2dc75ae22f1c4d11abbfd32819312a12", use: "유물 '고드름'" },
  { title: "Crystal Heart", author: "Talaei", url: "https://sketchfab.com/3d-models/crystal-heart-8e8515a0834b4c1e9e477ce0f392a90c", use: "유물 '용암 심장'" },
  { title: "Stylized Coin", author: "BarracudaByte", url: "https://sketchfab.com/3d-models/stylized-coin-8cd6f95c44994ed5944a42892d0ffc10", use: "유물 '행운 동전'" },
  { title: "Simple Button", author: "Blender3D", url: "https://sketchfab.com/3d-models/simple-button-c43d7365730c4d15ad20181b31d4d363", use: "유물 '은 단추'" },
  { title: "Hour Glass", author: "FlukierJupiter", url: "https://sketchfab.com/3d-models/hour-glass-baafc6537f2c4b6696ff0829cc32f772", use: "유물 '별 모래'" },
  { title: "Swirly Potion Bottle", author: "DogOnAKeyboard", url: "https://sketchfab.com/3d-models/swirly-potion-bottle-7bbc8779c07c45abadc298bf1c141731", use: "유물 '반딧불 병'" },
  { title: "Nazar Boncuk Traditional Turkish Evil Eye Amulet", author: "Val", url: "https://sketchfab.com/3d-models/nazar-boncuk-traditional-turkish-evil-eye-amulet-27b34f2a18c9487ba5b13c54985320de", use: "유물 '폭풍의 눈'" },
  { title: "Pan Pipe", author: "Organic Adapter", url: "https://sketchfab.com/3d-models/pan-pipe-2b0611aa67bc47df9e3a1d8cd00051de", use: "유물 '갈대 피리'" },
  { title: "Mossy Rock", author: "Julyaaa", url: "https://sketchfab.com/3d-models/mossy-rock-3406cbca74b2468a85188d15ba2d8e86", use: "유물 '강가 돌'" },
  { title: "Lemon Leaf", author: "YouniqueĪdeaStudio", url: "https://sketchfab.com/3d-models/lemon-leaf-0ecdce2705c649638c7d4d791899e1bd", use: "유물 '바람 잎사귀'" },
  // 실사 그림체(2026-12-07, 사용자 "실사버전" → "그림체 선택지로 추가") — Poly Haven(CC0, 표기는 의무 아님 · 감사 표기). 렌더 art-gen/blender/real_field.py
  { title: "Evening Meadow", author: "Alexander Scholten (Poly Haven)", url: "https://polyhaven.com/a/evening_meadow", use: "실사 사냥터 '새벽 초원' 하늘 · 먼 나무(HDRI) (CC0)" },
  { title: "Forest Slope", author: "Andreas Mischok (Poly Haven)", url: "https://polyhaven.com/a/forest_slope", use: "실사 사냥터 '그림자 숲' 하늘 · 숲, 실사 캐릭터 조명(HDRI) (CC0)" },
  { title: "Bellapais Abbey Ruins", author: "Jarod Guest, Dimitrios Savva (Poly Haven)", url: "https://polyhaven.com/a/bellapais_abbey_ruins", use: "실사 사냥터 '붉은 폐허' 하늘 · 무너진 수도원(HDRI) (CC0)" },
  { title: "Rocky Ridge", author: "Greg Zaal (Poly Haven)", url: "https://polyhaven.com/a/rocky_ridge", use: "실사 사냥터 '용암 협곡' 하늘(HDRI) (CC0)" },
  { title: "Teutonic Castle Moat", author: "Grzegorz Wronkowski (Poly Haven)", url: "https://polyhaven.com/a/teutonic_castle_moat", use: "실사 사냥터 '심연의 성' 하늘 · 성벽(HDRI) (CC0)" },
  { title: "Forest Ground 01", author: "Rob Tuytel (Poly Haven)", url: "https://polyhaven.com/a/forrest_ground_01", use: "실사 사냥터 초원 땅 (CC0)" },
  { title: "Sparse Grass", author: "Amal Kumar (Poly Haven)", url: "https://polyhaven.com/a/sparse_grass", use: "실사 사냥터 숲 땅 (CC0)" },
  { title: "Dirt Floor", author: "eye-candy.xyz (Poly Haven)", url: "https://polyhaven.com/a/dirt_floor", use: "실사 사냥터 초원 · 숲 흙길 (CC0)" },
  { title: "Mossy Cobblestone", author: "Sơn Nguyễn (Poly Haven)", url: "https://polyhaven.com/a/mossy_cobblestone", use: "실사 사냥터 폐허 땅 (CC0)" },
  { title: "Monastery Stone Floor", author: "Amal Kumar (Poly Haven)", url: "https://polyhaven.com/a/monastery_stone_floor", use: "실사 사냥터 폐허 돌길 (CC0)" },
  { title: "Rock Ground 02", author: "Rob Tuytel (Poly Haven)", url: "https://polyhaven.com/a/rock_ground_02", use: "실사 사냥터 용암 협곡 땅 · 길 (CC0)" },
  { title: "Cobblestone Floor 05", author: "Rob Tuytel (Poly Haven)", url: "https://polyhaven.com/a/cobblestone_floor_05", use: "실사 사냥터 심연의 성 땅 · 길 (CC0)" },
  { title: "Grass Medium 01", author: "Rob Tuytel, Rico Cilliers (Poly Haven)", url: "https://polyhaven.com/a/grass_medium_01", use: "실사 사냥터 풀 (CC0)" },
  { title: "Fern 02", author: "Rob Tuytel, Rico Cilliers (Poly Haven)", url: "https://polyhaven.com/a/fern_02", use: "실사 사냥터 고사리 (CC0)" },
  { title: "Rock Moss Set 01", author: "Kless Gyzen (Poly Haven)", url: "https://polyhaven.com/a/rock_moss_set_01", use: "실사 사냥터 바위 · 길 위 자갈 (CC0)" },
  { title: "Tree Stump 01", author: "Rob Tuytel (Poly Haven)", url: "https://polyhaven.com/a/tree_stump_01", use: "실사 사냥터 그루터기 (CC0)" },
];

export const CREDIT_LICENSE = "CC BY 4.0(Quaternius · KayKit · Poly Haven 는 CC0) — 우리 그림체(셀 음영 · 외곽선 · 실사)로 다시 렌더해 바꿨다";
