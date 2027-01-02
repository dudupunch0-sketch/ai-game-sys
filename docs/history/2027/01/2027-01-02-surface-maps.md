# 2027-01-02 · 공통 웨더링 맵과 Blender 내보내기

[전체 색인](../../../INDEX.md) · [기존 드럼통](2027-01-02-weather-mask.md) · [제작실 사용법](../../../architecture/asset-pipeline.md#웨더링-맵-재적용)

- [x] Astra Light가 [추가 전개도](../../../../game/surface-atlas.js)와 [상자 렌더러](../../../../game/chest-view.js)를 구현했다. Worker가 파일 검사, 공통 텍스처 처리, 자산별 적용 상태와 OBJ 내보내기를 통합했다. 목판은 옆면과 단면, 바위는 삼각형, 상자는 기존 재질 좌표가 연결된 부품 면을 기준으로 펼친다.
- [x] Astra Medium의 검수 의견에 따라 프리셋 JSON에는 수치만 저장된다는 안내를 추가했다. 비공개 정보 외부 전송이 자동 승인 심사에서 거부돼 Neon 검수 결과는 없다.
- [x] [Node 검사](../../../../tests/surface-atlas.cjs)에서 원본 불변, 재생성, 면 방향·겹침·여백과 OBJ 대응을 확인했다. [Chromium 검사](../../../../tests/test_surface_maps.py)에서 PNG 재적용, 다른 자산의 파일 거부, 뚜껑 동작, 자산 전환 후 복원과 해제를 확인했다. [목판](../../../evidence/mask-wood.jpg) · [바위](../../../evidence/mask-rock.jpg) · [상자](../../../evidence/mask-chest.jpg)
- [x] Chromium에서 내보낸 목판·바위·상자·드럼통 OBJ를 Blender 4.3.2에서 직접 열었다. 정점 수와 삼각형별 정점 순서가 일치하고 전체 면 모서리 UV의 최대 절대 오차는 0.00000003 미만이었다. 브라우저 시험 후 저장소 루트에서 `blender -b --factory-startup --python-exit-code 1 -P tools/check_mask_obj.py`로 [대조 검사](../../../../tools/check_mask_obj.py)를 재현한다. Blender 검사는 로컬에서 수행했다.
- [ ] 바위의 개별 삼각형 경계에서 확대 시 보이는 차이, 외부 편집 후 UV 재입력과 게임용 이미지 묶음은 후속 검증 대상이다. 실제 스마트폰 성능은 측정하지 않았다.
