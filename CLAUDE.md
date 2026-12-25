# CLAUDE.md — 영어 노트 작업 인수인계

혼자 쓰는 영어 공부 앱 (Vite + React 19 + TypeScript, PWA + Capacitor 안드로이드 APK).
사용자와는 **한국어**로 대화한다. 사용자는 개발 용어를 잘 모르니 쉬운 말로, 할 일은 최대한 직접 해 준다.
자세한 사용법은 README.md 참고.

## 서명·배포 상태 (12/15 완료)

- GitHub Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` 등록 완료 → `main` push 마다 서명된 APK 가 Releases 에 올라간다.
- 서명키 3개는 이 PC 의 `android-signing\` 에 있다 (`engnote-release.jks`, PKCS12, 별칭 `engnote`, SHA-256 `8B:E9:51:DA:…:9A:E9`).
  - `android-signing/`, `*.jks` 는 .gitignore 대상. **절대 커밋 금지** (공개 저장소).
  - **새 키를 만들면 안 된다.** 다른 키로 서명하면 폰에 덮어 설치가 안 된다.
- 받는 주소: `https://github.com/ArbitaBota/Eng_note/releases/latest/download/eng-note.apk` (versionCode = `github.run_number`).
- 빌드가 Maven Central 429(요청 과다)로 실패하면 코드 문제가 아니니 Actions 에서 다시 돌리면 된다.

## 구조 요약

- `src/parts/registry.ts` — 파트 목록. 말문 트기·오픽·문법·기본동사·실생활 회화 활성, 토익은 준비 중. 파트별 화면 문구는 `ui`.
  - 실생활 회화(`daily`)는 `files: []` + `vocabFiles` 만 있는 **단어장 전용 파트** → 학습 화면에서 탭 없이 바로 단어장(`Topics.tsx` 의 `vocabOnly`).
- `content-src/*.txt` (원고) → `node scripts/build-content.mjs` → `data/*.json`. **콘텐츠는 원고를 고치고 다시 생성**한다 (JSON 직접 수정 X).
  - 문장 한 줄: `- [S]주어 [V]동사 [O]목적어 ... | 해석 | n=포인트 | x=만능 표현` (역할 S V O C M L)
  - 파일별 `@cats`, `@freetypes`, 질문 5번째 칸 `d=설명`, 주제 4번째 칸 설명.
  - 단어장: `*.vocab.txt` → `단어 | 품사 | 뜻 | 예문 | 해석`
- 현재 콘텐츠: 오픽 IH 77문항/468문장(서베이 9주제 × 6문제 + 자기소개 1) + 보카 537단어, 문법 18단원/62패턴/276문장, 기본동사 24개/73용법/312문장,
  실생활 회화 20개 상황 그룹 × 50 = 1000단어 (`content-src/daily_conversation.vocab.txt`, 중급 위주, 오픽 보카와 겹치는 단어 일부 허용).
- 홈의 '오픽 보카' 카드는 오픽 단어만 센다 (`Home.tsx`).
- 질문 id 는 파트 전체에서 유일해야 함 (문법 `g-`, 동사 `v-` 접두사). 학습 기록 키: `{질문id}#{문장 순번}`, 단어는 `{파트id}:{단어id}`.
- **말문 트기(`talk`)**: 우리말 상황만 보고 먼저 말한 뒤 정답을 확인하는 파트. 원고 `content-src/speaking_core.txt` (추가 문법은 `build-content.mjs` 머리말).
  - `/study/talk/q/:qid` 만 `SpeakScreen.tsx` 가 그린다(다른 파트는 QuestionScreen). 단원 설명은 `LearnBox.tsx`.
  - 기록은 `spoken`(간격 반복)에 쌓이고 '오늘의 복습'에 저장한 문장과 함께 나온다. 연습을 끝까지 해야 `seenQuestions` 에 들어간다.
  - **30일 과정**: `src/lib/plan.ts` 의 `PLAN`. 배우는 날 = 단원 하나, 매주 7일째 = 다시 말하기(`/plan/:day`), 29일 = 첫 주 문장 비교(`firstTry`), 30일 = 긴 대화(t25). 날짜가 아니라 마친 일차(`planDone`)로 나아가서 하루 쉬어도 건너뛰지 않는다. 홈의 오늘 카드는 `TodayCard.tsx`, 30일 표는 `/plan`.
  - 사용자가 영어를 가장 쓰고 싶은 곳은 '일상'(2026-12-26).
  - 원고에서 `'m`, `'ll` 처럼 ' 로 시작하는 덩어리는 앞말에 붙는다.
- `src/lib/tts.ts` — 웹은 speechSynthesis, APK 는 `@capacitor-community/text-to-speech`.
- **디자인 ('자막', 2026-12-19)**: 원칙은 `PRODUCT.md`, 겉모양 약속은 `DESIGN.md`. 색은 전부 `src/styles.css` 의 CSS 변수(밝게/어둡게 두 벌, `html[data-theme]`).
  - 평소 글자는 한 색, 읽는 문장만 덩어리 색이 켜진다 → `src/components/LiveLine.tsx` (글자 수로 시간 어림). 모든 문장에 색 칠하기는 사용자가 거절함.
  - 화면 밝기 설정 `settings.theme` (auto/light/dark) → `src/lib/theme.ts`. 글꼴 Pretendard 는 `public/fonts/` 에 내장(외부 글꼴 X).
  - 하단 탭: 홈 · 학습 · 따라 말하기 · 내 노트. 단어 목록은 어디서나 '단어장'('보카' 쓰지 않음). 검색 `/search`.
  - TSX 에 색 코드(#…)를 직접 쓰지 말 것 — CSS 변수만.
- 안드로이드 뒤로가기: `src/App.tsx` 의 `useAndroidBack` (`@capacitor/app`).

## 명령

```
npm install
npm run dev                      # 개발 서버
npx tsc -b && npm run build      # 타입 검사 + 빌드 (GitHub Pages 용, base /Eng_note/)
node scripts/build-content.mjs   # 원고 → data/*.json (검증 포함)
```

APK 를 직접 만들 때 (Android SDK + JDK 21 필요):
```
set BASE_PATH=/ && npm run build && npx cap sync android
cd android && gradlew assembleRelease   (환경변수 VERSION_CODE, ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS=engnote, ANDROID_KEY_PASSWORD)
```

## 배포

- `main` 에 push → GitHub Pages(`https://arbitabota.github.io/Eng_note/`) + Android APK 워크플로 자동 실행.
- 작업 브랜치 `claude/opic-learning-app-dj4vcp` 와 `main` 을 같은 커밋으로 맞춰 왔다.
