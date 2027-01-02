# AI Game System

한국어 요청이나 JSON 명세로 게임을 만들고, Chromium에서 조작과 화면을 검사해 주인공의 크기를 자동 보정한다.

[현재 상태](docs/STATUS.md) · [문서 색인](docs/INDEX.md) · [개발 지침](AGENTS.md)

[월영 검 추적과 체중 이동](docs/history/2027/01/2027-01-02-motion-dynamics.md) · 영상에서 검을 반자동 추적하고 접지와 머리카락·옷자락 움직임을 Blender 액션에 저장한다.
[양손검 내려베기 이식](docs/history/2027/01/2027-01-02-sword-motion.md) · 저장한 모션을 Blender에서 재생한다.

[실사 영상에서 모션 추출 및 재생](docs/history/2027/01/2027-01-02-motion.md)

## 바로 플레이

[구도 실험실 · 해질녘의 검객](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html) · [앵글 모아보기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#angles) · [조작과 저장](docs/architecture/composition.md)

[NEON HUNGER 플레이](https://dudupunch0-sketch.github.io/ai-game-sys/examples/neon-hunger/) · [조작과 다음 실험 후보](docs/games/paradox-arcade.md)

[웨더링 맵과 Blender 내보내기](docs/architecture/asset-pipeline.md#웨더링-맵-재적용) · [재질 저장과 적용](docs/architecture/asset-pipeline.md#재질-프리셋) · [보물상자](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#chest) · [철제 드럼통](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#drum) · [나무판자](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#wood) · [바위 재질](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#rock) · [벽돌 표면 비교](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#brick) · [자산 제작실 열기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html) · [현무암 비교와 PNG 저장](docs/architecture/asset-pipeline.md)

[웹툰 렌더링 실험실 열기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-lab.html) · [월영 제작 공정과 개발 계획](docs/architecture/webtoon.md)

[Impact Lab 열기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/impact-lab.html) · [타격 연출 설정과 저장](docs/architecture/combat-feedback.md)

[횡단보도 촬영실 열기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/crosswalk/) · [카메라 경로 편집과 녹화](docs/games/crosswalk.md)

브라우저에서 바로 열기 · [월하검무](https://dudupunch0-sketch.github.io/ai-game-sys/examples/moonfall/) · [까마귀](https://dudupunch0-sketch.github.io/ai-game-sys/examples/crowflight/) · [자동차](https://dudupunch0-sketch.github.io/ai-game-sys/examples/sunset-drive/) · [비행기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/above-the-clouds/)

**PC**에서 아래 HTML 파일을 선택하고 GitHub의 **Download raw file**로 저장한 뒤 브라우저에서 연다. 게임 실행에는 개발 도구가 필요 없다.

| 게임과 조작 안내 | HTML 파일 | 주요 조작 |
| --- | --- | --- |
| [월하검무](docs/games/moonfall.md) | [전투](examples/moonfall/index.html) | WASD 이동, J 연속 베기, Space 부대 돌진, V 시점 |
| [Crowflight](docs/games/crowflight.md) | [까마귀](examples/crowflight/index.html) | 방향키, F 날갯짓, V 시점 전환 |
| [Sunset Drive](docs/games/sunset-drive.md) | [자동차](examples/sunset-drive/index.html) | ← → 조향, ↑ ↓ 가감속 |
| [Above the Clouds](docs/games/above-the-clouds.md) | [비행기](examples/above-the-clouds/index.html) | 방향키, W S 속도 조절 |

터치 화면에서는 하단 버튼으로 조작한다. R 또는 ↻로 다시 시작한다.

## 월하검무

J 또는 마우스 왼쪽 버튼을 누르면 연속 베기와 회전참이 이어진다. 모바일에서는 베기를 누르다가 돌진으로 밀어 부대와 함께 피할 수 있다. 원정 시작 전 **병영**에서 병사를 모집한다. 병사는 대장과 군주의 특수 공격에만 피해를 받는다. 붉은 원이 터지기 전에 G 또는 소집 버튼으로 보호할 수 있다. 구역을 돌파하면 시간제한 없이 부대를 복구·조합하고 [원정 지도](docs/evidence/moonfall-route.jpg)를 연다. 죽림과 성벽 다리 중 한 곳을 거쳐 월식궁 보스에 도전한다. 오른쪽 위 버튼이나 V로 언제든 3인칭과 탑뷰를 오갈 수 있다. 기존 90초 생존도 시작 화면에서 선택할 수 있다. [조작과 강화](docs/games/moonfall.md)

| 3인칭 | 탑뷰 |
| --- | --- |
| ![월하검무 추적 시점](docs/evidence/moonfall-chase.jpg) | ![월하검무 수직 시점](docs/evidence/moonfall-top.jpg) |

## 그래픽 효과 비교

주행과 비행 예제의 WebGL 2에서 **그래픽 → 장면 고정**을 누르고 효과를 하나씩 끄거나 켜 본다. **계속 플레이**로 복귀한다. 수면 반사는 까마귀와 자동차에서만 쓸 수 있다. [체크리스트](docs/rules/graphics.md) · [공통 구조와 자동 조절](docs/architecture/materials.md#공통-효과와-게임별-차이)

### 안개 속 빛줄기

해안도로와 까마귀 협곡에서 해를 바라보고 **그래픽 → 장면 고정 → 안개 속 빛줄기**를 전환한다. 왼쪽은 끈 화면, 오른쪽은 켠 화면이다. 협곡 중앙과 양쪽 숲의 밝기 차이를 살펴보자.

![협곡의 역광](docs/evidence/crowflight-fog.jpg)

[해안도로 비교](docs/evidence/sunset-drive-fog.jpg) · [가림 검사](docs/history/2026/12/2026-12-27-fog.md)

### 잎과 깃의 빛 투과

해를 등진 피사체가 보일 때 **잎과 깃의 빛 투과**를 전환한다. 왼쪽은 끈 화면, 오른쪽은 켠 화면이다. 야자수의 잎맥과 날개 뒤쪽의 깃 끝을 비교해 보자.

[야자수 잎 비교](docs/evidence/sunset-drive-transmission.jpg) · [까마귀 날개 비교](docs/evidence/crowflight-transmission.jpg) · [구현과 한계](docs/architecture/materials.md#잎과-깃의-빛-투과)

### 접촉부 음영과 햇빛 그림자

왼쪽은 효과를 끈 화면이고 오른쪽은 켠 화면이다. **햇빛 그림자**를 바꿔 도로를 가로지르는 야자수 그림자를 확인하고, **접촉부 음영**을 바꿔 바퀴와 도로가 맞닿는 곳을 살펴보자.

![해안도로 햇빛 그림자 비교](docs/evidence/sunset-drive-shadows.jpg)

[자동차 접촉부](docs/evidence/sunset-drive-ao.jpg) · [강둑 접촉부](docs/evidence/crowflight-ao.jpg) · [숲의 햇빛 그림자](docs/evidence/crowflight-shadows.jpg)

주행과 까마귀의 지형 및 차량에 적용한다. 공중의 새와 고리, 수면은 대상에서 제외했다. [구현 범위](docs/architecture/materials.md#접촉부와-햇빛)

### 물결 빛무늬와 반사

까마귀의 **물결 빛무늬**를 끈 화면(왼쪽)과 켠 화면(오른쪽)이다. 강 양쪽의 밝은 선을 비교해 보자. [조작 안내](docs/games/crowflight.md#강가의-빛-비교)

![강가의 빛무늬 비교](docs/evidence/caustics.jpg)

아래는 다른 설정을 유지한 채 수면 반사만 끈 화면(왼쪽)과 켠 화면(오른쪽)이다.

![강변 나무와 산의 반사 비교](docs/evidence/crowflight-water.jpg)

[해안도로 반사 비교](docs/evidence/sunset-drive-water.jpg)

## 재질 비교

같은 카메라와 초기 상태에서 촬영했다. 왼쪽이 기존 화면, 오른쪽이 새 재질과 모델을 적용한 화면이다. 게임 주소에 `?finish=classic`을 붙이면 기존 모습으로 플레이할 수 있다.

![해안도로의 아스팔트와 유리 반사](docs/evidence/materials-sunset-drive.jpg)
![강변의 바위와 날개 광택](docs/evidence/materials-crowflight.jpg)
![산의 표면과 비행기의 반사](docs/evidence/materials-above-the-clouds.jpg)

[재질 설정과 Blender 자산 제작](docs/architecture/materials.md) · [브라우저 측정값](docs/evidence/materials.json)

## GitHub Pages

공개 게임은 GitHub Actions의 동일 SHA 검증 게이트를 통해 배포하도록 전환했다. [검증 및 전환 절차](docs/rules/verification.md#pages-배포-게이트)를 따른다. **Browser replay**의 deploy 결과와 공개 deployed-sha.txt를 확인한다. 최초 활성화 검증 결과는 전환 절차 및 개발 이력에서 확인한다.

## Crowflight

비행 설정에서 속도와 날갯짓 등을 조절하고 [내 설정으로 다시 빌드](docs/games/crowflight.md#내-설정으로-재생성)할 수 있다.

| 추적 시점 | 까마귀 눈높이 |
| --- | --- |
| ![추적 카메라 회전](docs/evidence/crowflight.webp) | ![눈높이](docs/evidence/crowflight-eyes.jpg) |

[시작 화면](docs/evidence/crowflight-start.jpg) · [선회 화면](docs/evidence/crowflight-move.jpg) · [세로 화면](docs/evidence/crowflight-mobile.jpg) · [조작과 확장 방법](docs/games/crowflight.md)

## 카메라 회전

게임 시간을 정지한 상태에서 카메라만 회전한 Chromium 캡처다. 직접 플레이할 때는 화면을 좌우로 드래그한다. 손을 놓으면 추적 시점으로 돌아온다. 키보드에서는 Q와 E로 회전하고 C로 복귀한다.

| Sunset Drive | Above the Clouds |
| --- | --- |
| ![해안도로 카메라 회전](docs/evidence/sunset-drive.webp) | ![비행 카메라 회전](docs/evidence/above-the-clouds.webp) |

## 빌더 실행

Python 3.12와 Node.js (저장소의 .nvmrc 버전)을 권장한다. 저장소 루트에서 다음 명령을 실행한다. Linux와 macOS 기준이다.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m playwright install chromium
python -m builder run --intent "울창한 숲 위를 천천히 날아가는 까마귀 1인칭"
```

출력된 실행 폴더에서 state.json을 읽는다. decision이 pass라면 selected 번호에 해당하는 폴더의 index.html을 연다. 실패하면 reason과 [실행 계약](docs/architecture/builder.md#실행-계약)을 확인한다.

```sh
python -m builder plan --intent "파란 자동차로 해안도로 주행"
python -m builder run --spec examples/above-the-clouds/spec.json
python -m unittest discover -s tests -v
python -m builder.preview
```

plan은 명세와 계획만 저장한다. run은 지정한 예제를 기반으로 생성과 검증까지 진행한다. preview는 저장소에 포함된 게임의 카메라 회전 장면을 기록한다.

Linux에서 시스템 라이브러리가 부족하면 CI처럼 설치 단계에서 `python -m playwright install --with-deps chromium`을 사용한다. Chromium 실행 환경이 없으면 `npm install --no-save @napi-rs/canvas@0.1.100` 후 실행 명령에 `--engine node`를 붙인다. 이 경로는 Canvas 대체 렌더러를 사용한다. WebGL·DOM·터치·브라우저 콘솔은 검증하지 않는다.

## SNS 영상 검토

[설치와 사용법](docs/references/video.md)에 따라 공개 링크나 화면 녹화를 `python tools/reference.py`에 전달하면 시간대별 장면과 오디오를 확인할 수 있다.
