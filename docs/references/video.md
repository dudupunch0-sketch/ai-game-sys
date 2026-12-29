# SNS 영상 검토

[문서 색인](../INDEX.md) · [선정 기준](../rules/references.md) · [검증 기록](../history/2026/12/2026-12-29-video.md)

게임 개발 영상 링크를 받으면 먼저 실제 화면과 오디오를 확인한다. 공개 범위와 이용 권한을 지키고 로그인 정보는 수집하지 않는다. 로컬에서 FFmpeg와 ffprobe를 설치한 뒤 저장소 루트에서 실행한다.

```sh
python -m pip install Pillow yt-dlp
python tools/reference.py '공개 SNS 주소'
python tools/reference.py 'clip.mp4'
```

- 링크는 yt-dlp로 단일 영상 확보를 시도한다. Instagram, YouTube, TikTok, X 등 허용 목록은 [코드](../../tools/reference.py)에 있다. 사이트와 네트워크 상태에 따라 실패할 수 있다. 직접 받은 MP4, MOV, WebM도 입력할 수 있다.
- runs/references 아래 실행 폴더의 report.json에서 영상과 오디오 상태를 각각 확인한다. sampled는 연속 프레임을 디코딩하고 장면을 추출했다는 뜻이다. decoded는 WAV 변환 성공이며 발화 여부는 직접 들어봐야 한다. absent는 트랙 없음, failed는 변환 실패, unverified는 미확인이다.
- overview.jpg에서 구도를 훑고 시각별 JPG와 audio.wav를 대조한다. 최대 10분, 900만 픽셀, 균등 간격 최대 12장이다. 짧은 코드나 전환은 빠질 수 있어 필요하면 원본 구간을 따로 확인한다. 자동 자막 인식은 포함하지 않는다.
- 영상 확보 실패 시 브라우저에서 재생 시각과 화면 변화를 확인한다. 게시글, 썸네일, 댓글만으로 영상 내용을 단정하지 않는다. 재생이 막히면 해당 구간의 화면 녹화로 이어간다.
- 검토 결과에는 출처와 시점, 직접 관찰, 구현 가설, 적용 후보와 검증 방법을 구분한다. 공개 저장소에 공유 주소의 추적 값, 원본 영상, 개인 자료를 올리지 않는다. 내려받은 원본은 임시 저장 후 지우며 로컬 분석 결과는 검토가 끝나면 정리한다.
