# Surface brief — 영어 노트 앱 전체 (Operate)

scope: 앱 전체 화면 · mode: operate · audience: 사용자 본인(자기 전·쉬는 시간, 한 손) · job: 모범답변 듣고 따라 말하기, 단어 카드, 복습

## Direction contract

- THESIS: 영어 문장을 '덩어리째 듣고 따라 말하는' 앱. 문장 성분 색이 소리에 맞춰 자막처럼 켜지는 것이 이 앱만의 것이다. 거부하는 기본값: 회색 카드에 파란 강조 하나만 쓰는 금융 앱 스타일과, 점수·연속 기록이 튀어나오는 게임식 학습 앱.
- OWN-WORLD: 밤 자막. 잉크 남색 바탕(#11141c)에 흰 글씨, 주황 on-air 행동색 하나, 역할 색 6개는 읽는 문장에만 쓴다. 밝은 화면은 같은 구조를 #f3f4f7 바탕으로 바꾼다. Pretendard 한 가지, 1px 테두리 카드, 그림자 없음.
- STORY: 문제를 보고, [따라 말하기]나 카드 스피커를 누르면 문장이 덩어리별로 켜지는 걸 보면서 듣고, 바로 소리 내어 따라 한다. 모르는 단어와 표현은 검색하거나 내 노트에 모아 복습한다.
- FIRST VIEWPORT: 질문 화면 기준. 상단 바(주제 이름, 1 / 6), 질문 카드(유형 태그, 21px 질문, 해석 보기), 점선 답변 뼈대, 모범답변 카드 목록. 하단 고정 [따라 말하기(주황)] [전체 듣기]. 읽는 중인 카드는 주황 테두리, 덩어리 색 켜짐, 작은 역할 안내.
- FORM: 일반 모바일 앱 구조(상단 바, 하단 탭, 목록, 카드). seed: none (unavailable) — impeccable concept-seed 실행 권한이 없어 수동으로 방향 3개(밤 자막 / 형광펜 노트 / 기존 다듬기)를 시안으로 보여 줬다. 사용자 선택은 '밤 자막을 다크 모드로, 밝은 모드도 함께, 형광펜처럼 전부 칠하지는 말 것'.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Constraints

- 화려하거나 빽빽한 디자인 금지(사용자).
- 학습 기록 키와 서명키는 그대로 둔다. 오프라인에서 동작해야 한다.
