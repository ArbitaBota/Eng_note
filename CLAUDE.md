# CLAUDE.md — 영어 노트 작업 인수인계

혼자 쓰는 영어 공부 앱 (Vite + React 19 + TypeScript, PWA + Capacitor 안드로이드 APK).
사용자와는 **한국어**로 대화한다. 사용자는 개발 용어를 잘 모르니 쉬운 말로, 할 일은 최대한 직접 해 준다.
자세한 사용법은 README.md 참고.

## 지금 남은 일 (가장 먼저)

GitHub Actions 가 서명된 APK 를 Releases 에 올리도록 **Secrets 2개 등록**이 아직 안 됐다.
(클라우드 세션에서는 Secrets·Releases API 가 막혀 있어서 못 했음. 이 PC 에서 해야 함.)

1. 서명키 파일 3개를 `android-signing\` 폴더에 둔다 (사용자가 받아 둔 위치: 보통 `%USERPROFILE%\Downloads`).
   - `engnote-release.jks` (PKCS12, 별칭 `engnote`, 저장소·키 비밀번호 같음, SHA-256 `8B:E9:51:DA:…:9A:E9`)
   - `ANDROID_KEYSTORE_BASE64.txt`, `ANDROID_KEYSTORE_PASSWORD.txt` (끝에 줄바꿈 없음)
   - `android-signing/`, `*.jks` 는 .gitignore 대상. **절대 커밋 금지** (공개 저장소).
   - **새 키를 만들면 안 된다.** 폰에 이미 이 키로 서명한 1.0.3(versionCode 3)이 깔려 있어서, 다른 키면 업데이트 설치가 안 된다.
2. GitHub CLI 가 없으면 `winget install GitHub.cli`, 로그인 안 돼 있으면 `gh auth login` (웹 브라우저 방식, 승인은 사용자가).
3. 등록 후 빌드:
   ```
   gh secret set ANDROID_KEYSTORE_BASE64 < android-signing\ANDROID_KEYSTORE_BASE64.txt
   gh secret set ANDROID_KEYSTORE_PASSWORD < android-signing\ANDROID_KEYSTORE_PASSWORD.txt
   gh workflow run android.yml
   ```
4. 성공하면 `https://github.com/ArbitaBota/Eng_note/releases/latest/download/eng-note.apk` 로 받을 수 있다.
   versionCode 는 `github.run_number` (현재 9 이상) 라서 폰의 1.0.3 위에 덮어 설치된다.
   - 12/12 마지막 자동 빌드는 Maven Central 429(요청 과다) 일시 오류로 실패했을 뿐, 코드 문제 아님. 다시 돌리면 된다.

## 구조 요약

- `src/parts/registry.ts` — 파트 목록. 오픽·문법·기본동사 활성, 드라마 대사·토익은 준비 중. 파트별 화면 문구는 `ui`.
- `content-src/*.txt` (원고) → `node scripts/build-content.mjs` → `data/*.json`. **콘텐츠는 원고를 고치고 다시 생성**한다 (JSON 직접 수정 X).
  - 문장 한 줄: `- [S]주어 [V]동사 [O]목적어 ... | 해석 | n=포인트 | x=만능 표현` (역할 S V O C M L)
  - 파일별 `@cats`, `@freetypes`, 질문 5번째 칸 `d=설명`, 주제 4번째 칸 설명.
  - 단어장: `*.vocab.txt` → `단어 | 품사 | 뜻 | 예문 | 해석`
- 현재 콘텐츠: 오픽 IH 50문항/306문장 + 보카 537단어, 문법 18단원/62패턴/276문장, 기본동사 12개/38용법/160문장.
- 질문 id 는 파트 전체에서 유일해야 함 (문법 `g-`, 동사 `v-` 접두사). 학습 기록 키: `{질문id}#{문장 순번}`, 단어는 `{파트id}:{단어id}`.
- `src/lib/tts.ts` — 웹은 speechSynthesis, APK 는 `@capacitor-community/text-to-speech`.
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
