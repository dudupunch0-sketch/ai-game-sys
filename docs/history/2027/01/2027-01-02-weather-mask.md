# 2027-01-02 · 웨더링 PNG 재적용과 배포 증거 검사

[전체 색인](../../../INDEX.md) · [사용법](../../../architecture/asset-pipeline.md#웨더링-맵-재적용) · [원본과 적용 화면](../../../evidence/weather-mask.jpg) · [이전 전개도 작업](2027-01-01-atlas.md)

## 드럼통 재질

- [x] Astra Light가 [무채색 PNG 검사와 여백 채우기](../../../../game/weather-mask.js), [UV 섬 간격 검사](../../../../game/drum-atlas.js)를 맡았다. Worker가 제작실과 공통 드럼통 셰이더를 연결했다. 작화 연구와 기존 프리셋의 기본 동작은 유지한다.
- [x] Astra Medium 독립 검수에서 이웃 섬의 색 혼합을 지적해 간격 검사와 흑백 대조 시험을 추가했다. 최소 배율에서 흰 녹 마스크를 적용한 뒤 남은 금속성 최댓값이 8비트 기준 64였다. GPU가 삼각형 내부의 위치를 사용하도록 centroid 보간을 적용해 같은 검사에서 0을 확인했다. [실제 Chromium 검사](../../../../tests/test_weather_mask.py)와 [Node 검사](../../../../tests/weather-mask.cjs)를 구분한다.
- [ ] 실제 휴대전화, 다른 형상과 Blender 교환은 후속 작업이다. 비공개 프로젝트의 외부 전송이 자동 승인 심사에서 거부돼 Neon 검수 결과는 없다.

## 배포 증거

[운영 실행](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/53231296259)의 replay는 성공했지만 배포 후보가 impact-lab-tall 파일을 읽을 때 실패했다. [검증 코드](../../../../tools/deploy_gate.py)와 시험이 이스케이프 문자를 문자 그대로 비교했다. 배포 환경에 패키지를 추가하지 않고 표준 라이브러리로 RGB PNG 서명·청크 CRC·압축 데이터와 행 구조를 검사한다. [실제 비교 도구 출력](../../../../tests/test_visual.py)과 [잘린 파일 및 승인 무효화](../../../../tests/test_deploy_gate.py)를 검사한다. 기존 동일 SHA, 해시, 검수 승인과 재실행 조건을 유지한다. 로컬 검사 성공만으로 공개 배포를 확정하지 않는다.
