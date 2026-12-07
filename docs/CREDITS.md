# 외부 그림 크레딧

게임 안에서는 설정 → 더 보기 → **외부 그림 크레딧**에서 볼 수 있다(`src/ui/credits.ts` — 이 문서와 같이 고친다).

## Poly Haven — 실사 그림체 사냥터 (CC0, 2026-12-07 받음)

설정의 그림체 '실사'(사용자 "실사버전" → "그림체 선택지로 추가")에서 쓰는 사냥터 하늘 · 땅 · 풀 · 바위. 지역마다 한 장면을 굽고 하늘 · 바닥 두 장으로 자른다(`art-gen/blender/real_field.py` → `scripts/assemble-real-field.mjs`).
받은 곳 https://polyhaven.com (공식 API 의 주소 · 크기 · md5 로 받음) → `art-gen/out/polyhaven/` (저장소 밖). CC0 라 표기 의무는 없지만 감사 표기.

| 게임 안 | 원본 | 작가 | 주소 |
|---|---|---|---|
| 실사 사냥터 '새벽 초원' 하늘 · 먼 나무(HDRI) | Evening Meadow | Alexander Scholten | https://polyhaven.com/a/evening_meadow |
| 실사 사냥터 '그림자 숲' 하늘 · 숲, 실사 캐릭터 조명(HDRI) | Forest Slope | Andreas Mischok | https://polyhaven.com/a/forest_slope |
| 실사 사냥터 '붉은 폐허' 하늘 · 무너진 수도원(HDRI) | Bellapais Abbey Ruins | Jarod Guest, Dimitrios Savva | https://polyhaven.com/a/bellapais_abbey_ruins |
| 실사 사냥터 '용암 협곡' 하늘(HDRI) | Rocky Ridge | Greg Zaal | https://polyhaven.com/a/rocky_ridge |
| 실사 사냥터 '심연의 성' 하늘 · 성벽(HDRI) | Teutonic Castle Moat | Grzegorz Wronkowski | https://polyhaven.com/a/teutonic_castle_moat |
| 실사 사냥터 초원 땅 | Forest Ground 01 | Rob Tuytel | https://polyhaven.com/a/forrest_ground_01 |
| 실사 사냥터 숲 땅 | Sparse Grass | Amal Kumar | https://polyhaven.com/a/sparse_grass |
| 실사 사냥터 초원 · 숲 흙길 | Dirt Floor | eye-candy.xyz | https://polyhaven.com/a/dirt_floor |
| 실사 사냥터 폐허 땅 | Mossy Cobblestone | Sơn Nguyễn | https://polyhaven.com/a/mossy_cobblestone |
| 실사 사냥터 폐허 돌길 | Monastery Stone Floor | Amal Kumar | https://polyhaven.com/a/monastery_stone_floor |
| 실사 사냥터 용암 협곡 땅 · 길 | Rock Ground 02 | Rob Tuytel | https://polyhaven.com/a/rock_ground_02 |
| 실사 사냥터 심연의 성 땅 · 길 | Cobblestone Floor 05 | Rob Tuytel | https://polyhaven.com/a/cobblestone_floor_05 |
| 실사 사냥터 풀 | Grass Medium 01 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/grass_medium_01 |
| 실사 사냥터 고사리 | Fern 02 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fern_02 |
| 실사 사냥터 바위 · 길 위 자갈 | Rock Moss Set 01 | Kless Gyzen | https://polyhaven.com/a/rock_moss_set_01 |
| 실사 사냥터 그루터기 | Tree Stump 01 | Rob Tuytel | https://polyhaven.com/a/tree_stump_01 |

## KayKit — Adventurers · Character Animations (CC0, 2026-11-30 받음)

동료 58명과 동료 스킨의 몸 · 옷 · 갑옷 · 무기 · 동작을 Kay Lousberg 의 KayKit 두 묶음으로 바꿨다 — 사용자 "동료리소스 실제 조금더 좋은걸로" → KayKit, 이어서 "사람이 아닌 비버로 · 주인공 캐릭터 풍이랑 맞게".
사람 머리는 주인공과 같은 로우 폴리 비버 머리(art-gen/blender/lib/beaver.py)로 바꾸고, 살색은 동료 털색, 옷 색은 속성(스킨은 테마 — 옷과 쇠까지) 색, 모자는 동료 자기 모자(로스터)로 씌운다. 상점 동료 넷(토끼 · 오리 · 다람쥐 · 고양이)은 동물 옷 두건 · 꼬리 · 앞발 장갑(art-gen/blender/lib/suit_kit.py)을 씌운다.
받은 곳 https://kaylousberg.itch.io/kaykit-adventurers (Free 2.0) · https://kaylousberg.itch.io/kaykit-character-animations (Free 1.1) → `art-gen/out/kaykit/` (저장소 밖). 렌더 `art-gen/blender/kaykit_allies.py`, 동료 표 `node scripts/kaykit-ally-table.mjs`.

## Sketchfab — Dog Cartoon (CC BY 4.0, 2026-12-01 받음) · 동료 머리(리트리버 · 견종 · 동물 갈래)

동료 54명 · 동료 스킨 10종의 머리를 비버에서 리트리버로 바꿨다 — 사용자 "동료 리트리버 리소스 다운로드 수정". 몸 · 옷 · 무기 · 동작은 그대로 KayKit.
원본 Miguexx24(@josmiguelsp2406) "Dog Cartoon" https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81 → `art-gen/out/sketchfab/dog-cartoon-retriever.glb` (저장소 밖).
머리 · 늘어진 귀 · 코 · 꼬리 메시만 쓰고 몸 · 다리는 버렸다. 바꾼 것: 털색(동료 털 밝기 → 크림 · 금 · 붉은 금, 판타지 색 동료는 그대로), 귀 벌림 · 한 톤 짙게, 마름모 눈 → 주인공과 같은 흰자 눈, 크림 주둥이 · 혀 추가, 모자 · 투구는 개 머리 위로. 렌더 `art-gen/blender/lib/retriever_head.py`(kaykit_allies.py 가 부른다, `ALLY_HEAD=beaver` 면 11-30 비버 머리).
상점 동료 넷(토끼 · 오리 · 다람쥐 · 고양이)은 동물 옷 동료라 그대로다.
견준 뒤 뺀 후보: Poly Pizza "Golden Retriever"(Google Data Arts Team, CC BY) — 머리 · 몸이 한 덩어리 · 사실적 비율 · 눈 없음. Sketchfab 의 다른 리트리버는 사실적이거나 AI 생성 표기(Meshy 등)라 뺐다.
같은 날 2판(사용자 "동료를 조금더 다양하게 추가"): 새 모델을 받지 않고 이 머리 메시 하나에서 갈래를 갈랐다 — 견종 6(리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안) · 동물 7(고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이). 바꾼 것: 선 귀 · 둥근 귀(새로 지음) · 비글 긴 귀(원본 귀 늘임), 주둥이 길이(앞 꼭짓점 줄임), 꼬리(말린 · 깃털 · 몽당 · 고양이 · 고리 무늬 · 사자 술 — 새로 지음), 무늬(얼굴 가면 · 점 · 눈 둘레 · 눈띠 · 줄무늬 · 갈기). 동료 → 갈래 표는 retriever_head.KIND, 새 동료 여섯(바오 · 콩 · 로키 · 코코 · 도트 · 렉스)도 이 갈래로 그렸다.  면 1판(전원 리트리버).

## Quaternius — Ultimate Monsters (CC0, 2026-11-25 받음)

몬스터 · 대장 · 펫 그림 전부를 이 한 묶음(50종, 같은 팔레트 · 같은 비율 · 대기/공격/피격 동작 포함)으로 바꿨다 — 사용자 "새로운 리소스들로 풍 균일하게". 여러 작가 모델을 섞을 때 그림결이 갈렸다.
받은 곳 https://quaternius.com/packs/ultimatemonsters.html (구글 드라이브 glTF 폴더 셋) → `art-gen/out/quaternius/{flying,blob,big}/glTF/` (저장소 밖). 렌더 `art-gen/blender/qt_monsters.py`(MODELS 가 게임 그림 id → 모델 짝).
이전 Sketchfab 몬스터 여덟 · 상점 펫 넷은 이 묶음으로 바뀌어 아래 표에서 뺐다.

## Quaternius — Ultimate Animated Animals (CC0, 2026-11-30 받음)

탈것 넷(멧돼지 → 당나귀 · 사슴 · 늑대 · 비룡 → 백마)을 이 묶음으로 바꿨다 — 몬스터 · 펫(Ultimate Monsters)과 같은 작가 결. 받은 곳 https://quaternius.com/packs/ultimateanimatedanimals.html → art-gen/out/quaternius/animals/glTF (저장소 밖). 렌더 `art-gen/blender/qt_mounts.py`(안장 = 앞 · 뒤 어깨 가운데 등 꼭대기 · Torso 뼈, 높이는 ride_seat.SADDLE_POINT + 종 LIFT).

## Sketchfab — 세트 장비 아이콘 (CC BY 4.0, 2026-12-01 받음)

사용자 "장비들이 특색이 없고 비슷비슷" → "계열별로 특화" → "리소스 자체가 퀄이 높아져야해" → 받은 모델을 반실사 고해상도 그대로(A). 세트 20부위 × 등급 3단(60장)을 이 모델들의 조각으로 그렸다.
부위로 떼어(메시 고르기 · 상자로 자르기) 계열색(창 푸른 강철 · 활 숲 초록 · 지팡이 보라)과 등급 재질(낡음 → 기본 → 전설 광택 · 밝은 금)로 다시 칠했고, 등급이 오를수록 같은 묶음의 조각을 더 붙여 실루엣이 커진다. 렌더 `art-gen/blender/gear_sf.py`, 원본 GLB 는 저장소 밖 `art-gen/out/sketchfab/g-*.glb`.

| 게임 안 | 원본 | 작가 | 주소 |
|---|---|---|---|
| 기사 세트 투구 · 흉갑 · 견갑 · 건틀릿 · 장화 | Modular Medieval Armor | Jhon Panesso | https://sketchfab.com/3d-models/modular-medieval-armor-f4156f249ea34c19afb57519f6b032af |
| 창기병 세트 비늘 투구 · 갑옷 · 견갑 · 팔토시 · 장화 | Fantasy scaled armor | nordwar | https://sketchfab.com/3d-models/fantasy-scaled-armor-c592ef6e41b346bca2e7de9109388276 |
| 창기병 세트 신화 투구 | Golden Dragon Barbute 1.0 | Joan LP | https://sketchfab.com/3d-models/golden-dragon-barbute-10-2447991caa0c456ead38917216189252 |
| 숲 사수 세트 가죽 갑옷 · 견갑 · 장화 | 4 Piece Leather Armor - MetaHuman (rigged) | DevonLux | https://sketchfab.com/3d-models/4-piece-leather-armor-metahuman-rigged-4c10a03dbf3a440c943d383d664248c1 |
| 숲 사수 세트 장갑 | Leather Arm Guard with Support | Multipainkiller Studio | https://sketchfab.com/3d-models/leather-arm-guard-with-support-2ceaf152c27243c99b2c79da3c5115cb |
| 현자 세트 로브 · 견갑, 숲 사수 세트 두건 | Wizard Robe and Hood | K3DDesign | https://sketchfab.com/3d-models/wizard-robe-and-hood-54823215e293428d8797086bf0cc4b9c |
| 현자 세트 모자 | Wizard's Hat | Incg5764 | https://sketchfab.com/3d-models/wizards-hat-8a9905ccc8a441cb8de17615812ceb50 |
| 현자 세트 장갑 | Arcane bracer | Hobu | https://sketchfab.com/3d-models/arcane-bracer-cc440a49df3c498287c70a8020e3225a |
| 현자 세트 신발 | Lowpoly PBR Knight Armour | soidev | https://sketchfab.com/3d-models/lowpoly-pbr-knight-armour-7e8485a272784e6cb3b5bda68ff319fa |

거른 후보: Mastercraft Mithril Armor(Beyond Skyrim 모드) · Dragon Mask Pack(Skyrim) · Dragvisor(가면라이더) · Falcon Leather Armor(Oblivion 모드)는 남의 작품을 따른 것이라, 면 수가 딱 50000 인 묶음은 AI 생성 의심이라 뺐다.

## Sketchfab 3D 모델 (2026-11-23 받음)

모두 **CC BY 4.0**(작가 표기 · 상업 이용 허용)이다. 원본을 그대로 쓰지 않고 우리 셀 그림체(평면 음영 · 잉크 외곽선 · 테두리빛)로 다시 렌더했다 — CC BY 의 "변경 표시" 요건.
원본 파일(GLB)은 저장소 밖 `art-gen/out/sketchfab/` 에 둔다(git 에 넣지 않는다). 렌더는 `art-gen/blender/sketchfab_monsters.py`.

| 게임 안 | 원본 | 작가 | 주소 | 파일 |
|---|---|---|---|---|
| 사냥터 바닥 덤불 · 꽃 · 버섯 · 결정 · 바위 | Low poly Stylized Nature Pack | Satendra Saraswat | https://sketchfab.com/3d-models/low-poly-stylized-nature-pack-9c773e846c6e4448b26b2cdecb2b91bf | p-nature.glb |
| 사냥터 바닥 바위 · 광석 · 성문 방어 낙석 바위(art-gen/blender/rocks.py — 모양만, 색은 장 재질) | [FREE] Lowpoly Volcanic Rocks [Asset Pack] | SimplePolygon | https://sketchfab.com/3d-models/free-lowpoly-volcanic-rocks-asset-pack-4fe6a72f8afa4bafbd03cf384add10f0 | p-rocks.glb |
| 사냥터 바닥 빛나는 버섯(숲 · 심연) | Stylized mushrooms | QumoDone | https://sketchfab.com/3d-models/stylized-mushrooms-9d22e02ce2a548959b1c4c4c1d546842 | p-mushrooms.glb |
| 사냥터 바닥 쓰러진 통나무(숲) | Cartoon fallen tree | neon_dust | https://sketchfab.com/3d-models/cartoon-fallen-tree-85be5e12759d460cb5f1f0d7a4c109b6 | p-fallentree.glb |
| 사냥터 바닥 그루터기(초원 · 숲) | Tree Stump stylized | makcutka250 | https://sketchfab.com/3d-models/tree-stump-stylized-adb24e49311b48e69a95c3a5324817ec | p-stump.glb |
| 사냥터 바닥 선인장(폐허) | Cactus \| Pack | YadroGames | https://sketchfab.com/3d-models/cactus-pack-588596f1601d48e6ad4cb24b31c3f33c | p-cactus.glb |
| 주인공 캐릭터 '여우 모험가' (보석 상품 — 비버 풍 처리 · 무기는 게임이 손에 얹음) | Cartoon Character | MartinDL | https://sketchfab.com/3d-models/cartoon-character-c951392387944060966ac6e8e5cfd2e3 | sfh-fox.glb |

유물 · 상점 묶음 그림(보석 팩 · 재화 탭 상자 · 물약 · 비버 상자 · 성문 방어 보상 상자)은 2026-11-25 사용자 "아트 풍 일정" → "셀 그림으로 통일"로 원래 셀 그림으로 되돌렸다. 받은 모델(r-*.glb · i-*.glb)과 `art-gen/blender/sketchfab_icons.py` 는 남겨 두었지만 게임에는 쓰지 않는다 — 작가 목록은 git 이력(320ca5a2 · 1f89f798 · 5a2de5a3)에 있다. 2026-12-02 유물은 다시 받은 모델 + 손그림 칠로 바꿨다(아래 "유물 3판").
바닥 소품 렌더는 `art-gen/blender/hunt_ground.py`(SF_PROPS — 지역마다 뒤 가장자리 · 아래 모서리, 발 자리는 비움)이다. 작가가 넣은 검은 외곽선 껍질 메시는 걸러 낸다.

받았지만 쓰지 않은 것

| 원본 | 작가 | 주소 | 파일 | 까닭 |
|---|---|---|---|---|
| Slime 1 | 3DHaupt | https://sketchfab.com/3d-models/slime-1-8b44e345b4a94818837e953a06e571bf | m-slime.glb | 눈 없는 초록 상자라 셀로 그리면 몬스터로 안 읽혔다 |
| Fire Elemental | Mateus Schwaab | https://sketchfab.com/3d-models/fire-elemental-237d96a17e5d47659667e74026a1ae2a | m-fireelemental.glb | 웅크린 몸이라 셀로 그리면 얼굴이 안 보였다(뒤로 젖혀도) — 대신 Lava Golem |
| Big Guy | romasharf | https://sketchfab.com/3d-models/big-guy-ddcb274982ba4d7c94c6948ffcb1d3ec | b-bigguy.glb | 셀로 그리면 머리 없이 검게 나왔다 |
| Mouse Warrior | Emily Blane | https://sketchfab.com/3d-models/mouse-warrior-f5843cae2392474181f7ffb25bfdaa17 | (받지 않음) | 설명에 "Concept made by Alex Beard" — 남의 캐릭터 디자인이라 뺐다 |
| Mouse warrior | Allen Tseng | https://sketchfab.com/3d-models/mouse-warrior-53d5c94af4094720b50fc39a1317aca6 | (받지 않음) | 설명에 "concept art from Ray Teja" — 같은 까닭 |
| Cartoon Cat | Baydinman | https://sketchfab.com/3d-models/cartoon-cat-4a738eaed9d34547a3f5a705a0e37c6a | (받지 않음) | 태그 cryptokitties — 다른 IP 모양일 수 있어 뺐다 |
| Three-headed Beast | Chenchanchong | https://sketchfab.com/3d-models/three-headed-beast-739953b21079401ca3ef56f2b014c7a0 | (지움) | 재질 이름이 Hades_Kerberos — 남의 게임 캐릭터 팬아트일 수 있어 뺐다 |
| Low-Poly Acorn | Ovenproofmeteor | https://sketchfab.com/3d-models/low-poly-acorn-abf32903cae743b6a5c46e5d3ae96138 | r-acorn.glb | '황금 열매'로 금빛을 입히면 모자가 묻혀 덩어리로 보였다 |
| Stylized Gold Coin | Keyotine | https://sketchfab.com/3d-models/stylized-gold-coin-dc0b9491f7ea40ffaca034f0a4036d93 | r-coin-gold.glb | 달러($) 문양 — 게임 세계와 안 맞는다 |
| Pirate Gold Coins - Hand-Painted | Efthalía Estasmalteadas | https://sketchfab.com/3d-models/pirate-gold-coins-hand-painted-60c38b94e08342aca0e419a43f2676c8 | r-coin-pirate.glb | 해골 문양 — '구리 동전'에 안 맞는다 |
| Harp | GRVKiN | https://sketchfab.com/3d-models/harp-5ac529c229ed4f4fafd156f6a819b89e | r-harp.glb | 어둡고 가는 선이 많아 유물 칸 크기에서 안 읽혔다 |
| Stylized Old Fishing Rod Low Poly | alexi.smnd | https://sketchfab.com/3d-models/stylized-old-fishing-rod-low-poly-82973c905293422b8c47e0bf82170757 | r-rod.glb | 가늘어 작게 줄면 안 읽혔다 |
| Arrow 2 | web_beast | https://sketchfab.com/3d-models/arrow-2-b71242cd60584efdaaff5180c174f51a | r-arrow.glb | 가늘어 작게 줄면 안 읽혔다 |
| High Poly Stylized Feather - Free Download | Laurie Annis | https://sketchfab.com/3d-models/high-poly-stylized-feather-free-download-1ed3b855d5e74e6489b9e9805ce9c2c5 | r-feather.glb | 깃 부분이 외곽선 껍질과 한 메시라 셀로 그리면 검은 덩어리였다 |
| Royal Crown | Incg5764 | https://sketchfab.com/3d-models/royal-crown-2d7c97ee437e42f2a93b85bb64bffa2b | r-crown-royal.glb | 얼음빛으로 칠하니 지금 '겨울 왕관'(얼음 가시)보다 뜻이 약했다 |
| Free Low Poly Crown | warcool | https://sketchfab.com/3d-models/free-low-poly-crown-fe698c2b67d54695bfa49b890a9c7250 | r-crown-low.glb | 산호색으로 칠해도 지금 '산호 왕관'(산호 가지)보다 뜻이 약했다 |
| Simple Stylized Lantern (HandPainted) | mojoGameDev | https://sketchfab.com/3d-models/simple-stylized-lantern-handpainted-7d6c859014ca42e5af0c093c2ecafa33 | r-lantern.glb | 흰 상자처럼 보여 지금 '얼음 등불'보다 못했다 |
| Cute Bronze Bell | Incg5764 | https://sketchfab.com/3d-models/cute-bronze-bell-9bece9fd423f4704b7460b85fad0634c | r-bell.glb | 지금 '폭풍 종'(번개)보다 뜻이 약했다 |

## Sketchfab — 유물 3판 (CC BY 4.0, 2026-12-02 받음)

유물 56칸 중 35칸을 받은 모델로 다시 그렸다 — 원본을 그대로 쓰지 않고 손그림 칠(`art-gen/blender/lib/handpaint.py` — 빛 · 그늘 칠 경계 · 틈새 어둠 · 모서리 붓선), 계열색 다시 칠, 스티커 테두리 · 등급 별빛(`scripts/assemble-relics.mjs`)을 입혔다. 렌더 `art-gen/blender/handpaint_lab.py` (rel · sfi). 원본 GLB 는 저장소 밖 `art-gen/out/sketchfab/`.

| 게임 안 | 원본 | 작가 | 주소 | 파일 |
|---|---|---|---|---|
| 유물 '혜성 조각' · '눈꽃 결정' | Stylized Crystal Gem pack - Handpainted | ashkan.fancy | https://sketchfab.com/3d-models/stylized-crystal-gem-pack-handpainted-9aa1af6e18b24c99af00e850f9fd2658 | i-gems.glb |
| 유물 '보물 상자' | Stylized Treasure Chest | Tom Verbeeck | https://sketchfab.com/3d-models/stylized-treasure-chest-dbeae8db89eb433f832d0ef48f12480e | i-chest.glb |
| 유물 '금박 지도' | Stylized Treasure Map | Izzy | https://sketchfab.com/3d-models/stylized-treasure-map-cec61143abbc46bc99201b591942688b | r-map.glb |
| 유물 '청동 삽' | Hand painted shovel | Bohdan Lvov | https://sketchfab.com/3d-models/hand-painted-shovel-04e4270e92b649c6b34273eac360081e | r-shovel.glb |
| 유물 '해류 나침반' | Low Poly Stylized Compass | pau.raurellgomis | https://sketchfab.com/3d-models/low-poly-stylized-compass-8de466ea26ab43cdadcf67d86344052a | r-compass.glb |
| 유물 '조개 껍데기' | Low Poly Clam Shell | gabrielmendesm | https://sketchfab.com/3d-models/low-poly-clam-shell-708f83d6fce940c5827cfd6ce942004d | r-clam.glb |
| 유물 '불씨 반지' | Ring Stylized | Gabrieltim3D | https://sketchfab.com/3d-models/ring-stylized-f57bd7f5c3804bdd926642175287f1d2 | r-ring.glb |
| 유물 '바람개비' | Colorful pinwheel | CiboBlu | https://sketchfab.com/3d-models/colorful-pinwheel-13c59b5341df4989888a219436d173dc | r-pinwheel.glb |
| 유물 '점토 인형' | Toy haniwa, Japan | kofun | https://sketchfab.com/3d-models/toy-haniwa-japan-856079b4564049ee9e0f81d3d2fa7021 | r-haniwa.glb |
| 유물 '달 조개' | pearl shell | abdullahpowerfull | https://sketchfab.com/3d-models/pearl-shell-902012feb9364cb5bdc44676e5c079a1 | r-pearlshell.glb |
| 유물 '비버 왕관' | Golden crown | Pieter Ferreira | https://sketchfab.com/3d-models/golden-crown-5689a9525a2c425d93f7d483b93d8cfa | r-crown-gold.glb |
| 유물 '왕의 홀' | Ruby Scepter | Cre-8 | https://sketchfab.com/3d-models/ruby-scepter-fc714bca404c4d9e99896d663e8b15e9 | r-scepter.glb |
| 유물 '불꽃 단검' | Stylized Dagger | xwhn | https://sketchfab.com/3d-models/stylized-dagger-f742183b679f4964bcbf2b9381ed6c70 | r-dagger.glb |
| 유물 '고대 뿌리' | Stylized tree stump | Aartee | https://sketchfab.com/3d-models/stylized-tree-stump-04d51f5c2fb643aab3b93b451d1b77c9 | r3-ancient-root.glb |
| 유물 '오로라 구슬' | Magic crystal ball | terpsichore | https://sketchfab.com/3d-models/magic-crystal-ball-0d241e81ec6c446aafeb941492915909 | r3-aurora-orb.glb |
| 유물 '숯 조각' | Dark rock with lava | JaimeBoillot | https://sketchfab.com/3d-models/dark-rock-with-lava-08d098edded54243905af0eca3c42807 | r3-cinder-chunk.glb |
| 유물 '구름 날개' | Angel Wings | Boooooop | https://sketchfab.com/3d-models/angel-wings-917b4019a1614d179e70cda895fd3f16 | r3-cloud-wing.glb |
| 유물 '구리 동전' | Gold_dragon_coin_001_RAG | RadioactiveAG | https://sketchfab.com/3d-models/gold-dragon-coin-001-rag-6467afed3bce4317b326159e8eecbb87 | r3-copper-coin.glb |
| 유물 '화염 깃털' · '물총새 깃' | 3 Great Feathers Pack | Incg5764 | https://sketchfab.com/3d-models/3-great-feathers-pack-ee6a816aa4bf46e399a0169ed826c276 | r3-flame+kingfisher-feather.glb |
| 유물 '서리 망토' | Sweet Cloak | gozdemrl | https://sketchfab.com/3d-models/sweet-cloak-d149fc4c12084c669d6bd0ac24f213ee | r3-frost-cloak.glb |
| 유물 '은하 진주' | Stylized Oyster | Pedro Perim | https://sketchfab.com/3d-models/stylized-oyster-738c0d4bbe754752817ef02626f95812 | r3-galaxy-pearl.glb |
| 유물 '빙하 방패' | Stylized Shield | Arnold Konrad | https://sketchfab.com/3d-models/stylized-shield-233d6ebc5cda4549b6bc85b97b19e1be | r3-glacier-shield.glb |
| 유물 '황금 열매' | acorn. | sneakyraccoon | https://sketchfab.com/3d-models/acorn-ee1ab5aa39d74b749ab562be02ab6a93 | r3-golden-acorn.glb |
| 유물 '고드름' | Icicle 01 | Elin | https://sketchfab.com/3d-models/icicle-01-2dc75ae22f1c4d11abbfd32819312a12 | r3-icicle.glb |
| 유물 '용암 심장' | Crystal Heart | Talaei | https://sketchfab.com/3d-models/crystal-heart-8e8515a0834b4c1e9e477ce0f392a90c | r3-lava-heart.glb |
| 유물 '행운 동전' | Stylized Coin | BarracudaByte | https://sketchfab.com/3d-models/stylized-coin-8cd6f95c44994ed5944a42892d0ffc10 | r3-lucky-coin.glb |
| 유물 '은 단추' | Simple Button | Blender3D | https://sketchfab.com/3d-models/simple-button-c43d7365730c4d15ad20181b31d4d363 | r3-silver-button.glb |
| 유물 '별 모래' | Hour Glass | FlukierJupiter | https://sketchfab.com/3d-models/hour-glass-baafc6537f2c4b6696ff0829cc32f772 | r3-star-sand.glb |
| 유물 '반딧불 병' | Swirly Potion Bottle | DogOnAKeyboard | https://sketchfab.com/3d-models/swirly-potion-bottle-7bbc8779c07c45abadc298bf1c141731 | r3-star-sand+firefly-jar.glb |
| 유물 '폭풍의 눈' | Nazar Boncuk Traditional Turkish Evil Eye Amulet | Val | https://sketchfab.com/3d-models/nazar-boncuk-traditional-turkish-evil-eye-amulet-27b34f2a18c9487ba5b13c54985320de | r3-tempest-eye.glb |
| 유물 '갈대 피리' | Pan Pipe | Organic Adapter | https://sketchfab.com/3d-models/pan-pipe-2b0611aa67bc47df9e3a1d8cd00051de | r3-reed-flute.glb |
| 유물 '강가 돌' | Mossy Rock | Julyaaa | https://sketchfab.com/3d-models/mossy-rock-3406cbca74b2468a85188d15ba2d8e86 | r3-river-stone.glb |
| 유물 '바람 잎사귀' | Lemon Leaf | YouniqueĪdeaStudio | https://sketchfab.com/3d-models/lemon-leaf-0ecdce2705c649638c7d4d791899e1bd | r3-wind-leaf.glb |

받았지만 지금 그림이 더 나아 쓰지 않은 것: 서리 뿔피리(Viking 뿔 — 가늘고 흐림) · 그리스 리라(하프 — 작게 줄면 안 읽힘) · 참나무 방패(문짝 모양) · 금 깃펜(불사조 깃 — 평범) · 별 나침반 · 서리 조약돌(묶음에서 하나를 못 뗌) · 산호 · 부채 · 얼음 왕관 띠 · 손종 · 토템 · 물방울 · 보석 묶음.

## 고르는 규칙

- 라이선스는 CC0 · CC BY 만 쓴다. 상점에서 돈을 받는 게임이라 비상업(NC) · 구매 전용(Standard/Editorial)은 뺀다.
- 남의 작품 캐릭터 팬아트(포켓몬 · 유희왕 · Cuphead · 소닉 등)는 라이선스와 상관없이 뺀다.
- 받은 모델은 그대로 넣지 않고 우리 그림체로 다시 렌더한다(그림결이 작가마다 달라 화면이 섞인다).
