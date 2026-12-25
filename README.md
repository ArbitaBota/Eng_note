# 영어 노트 (PWA)

혼자 쓰는 영어 공부 앱. 1단계: 오픽(OPIc) 파트.
Vite + React + TypeScript · 서버 없음 · 오프라인 동작 · 기록은 폰(localStorage)에 저장.

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ 생성
npm run preview    # 빌드 결과 확인 (http://localhost:4173/Eng_note/)
```

## 콘텐츠 (data/)

- `data/*.json` 은 앱이 **런타임에 그대로 fetch** 합니다 (번들에 넣지 않음, 앱이 수정하지 않음).
- 현재 콘텐츠:
  - 말문 트기 — 30일 과정. 24단원(단원마다 떠올려 말하기 8문장 · 대화 3번 · 확인 문제 1개) + 마지막 날 긴 대화 (`speaking_core.json`)
  - 오픽 IH — 서베이 10주제(서베이 주제당 6문제), 돌발 4주제, 롤플레이 3세트, 면접관 질문하기 (질문 77개, 문장 468개) + 오픽 보카 537단어
  - 문법 — 18단원(기초·중급·심화), 패턴 62개, 예문 276개 (`grammar_core.json`)
  - 실생활 회화 — 20개 상황 × 50 = 1000단어, 단어장 전용 파트 (`daily_conversation.json`)
  - 기본동사 — get · take · have · make · go · come · give · put · keep · bring · look · turn · let · run · set · work · leave · call · hold · pick · break · try · pay · catch (24개), 용법 73개, 예문 312개 (`verbs_core.json`)
- 질문에 `d`(설명), 주제에 `desc`(한 줄 소개)를 선택으로 넣을 수 있어요. 파트별 화면 문구는 `registry.ts` 의 `ui` 로 정해요.
- 형식: `topics[] → questions[] → answer[] { en, ko, c, n?, x? }`, 파일마다 `roles`, `frames` (합쳐서 사용).

### 문장 고치기 / 추가하기

`data/*.json` 은 `content-src/*.txt` 원고에서 만들어집니다. 원고를 고친 뒤:

```bash
node scripts/build-content.mjs   # 검증 + data/*.json 다시 생성
```

원고 한 줄 = 문장 카드 한 장:

```
- [S]The park I usually go to [V]is [C]Olympic Park. | 제가 자주 가는 공원은 올림픽공원이에요. | n=포인트 설명 | x=The ~ I usually go to is ~
```

역할: S 주어 · V 동사 · O 목적어 · C 보어 · M 수식어 · L 연결어. 영어 문장은 덩어리를 공백으로 이어서 자동으로 만들어져요.
JSON을 직접 넣어도 됩니다 (원고 없이 `data/` 파일만 교체).

## 새 파트 추가

1. `data/` 에 같은 형식의 JSON 추가 (예: `grammar_basic.json`)
2. `src/parts/registry.ts` 에서 해당 파트의 `files` 에 파일 이름을 넣고 `enabled: true`

문장 카드 · 문장 분석 · 쉐도잉 · 저장/복습은 공용 컴포넌트라 그대로 동작합니다.

## 구조

```
data/                       콘텐츠 JSON
src/parts/registry.ts       파트 레지스트리
src/content/                타입 · 로더 (파일 병합, 만능 표현 수집)
src/lib/tts.ts              speak(text, rate) — mp3로 바꿀 땐 여기만 수정
src/lib/storage.ts          학습 기록 (키: `{질문id}#{문장 순번}`), 간격 반복
src/lib/placeholders.ts     [NAME] [CITY] [SINGER] 화면 치환
src/components/             공용: SentenceCardView, SentenceAnalysis, ShadowingPlayer, TabBar, ui
src/screens/                홈 · 주제 · 질문 · 문장 분석 · 쉐도잉 · 단어장 · 표현 상세 · 복습 · 설정
```

## GitHub Pages 배포

1. GitHub 저장소 → Settings → Pages → Source: **GitHub Actions**
2. `main` 브랜치에 push 하면 `.github/workflows/deploy.yml` 이 빌드·배포
3. 주소: `https://<아이디>.github.io/<저장소이름>/`

## 폰에 설치 (안드로이드 크롬)

위 주소 접속 → 오른쪽 위 ⋮ → **홈 화면에 추가** (또는 "앱 설치").

## 안드로이드 APK

`main` 에 push 하면 `.github/workflows/android.yml` 이 APK 를 만들어 **GitHub Releases** 에 올립니다.

- 다운로드 (항상 최신): `https://github.com/ArbitaBota/Eng_note/releases/latest/download/eng-note.apk`
- 앱 안에 웹 빌드가 들어 있어서 오프라인으로 동작하고, 읽어주기는 폰의 기본 TTS(Google 음성 등)를 씁니다.
- 콘텐츠를 바꾸면 새 APK 를 받아 덮어 설치하면 됩니다 (학습 기록은 유지).

### 서명 키 (한 번만)

GitHub 저장소 → Settings → Secrets and variables → Actions → New repository secret

| 이름 | 값 |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | 서명 키(.jks)를 base64 로 바꾼 글자 |
| `ANDROID_KEYSTORE_PASSWORD` | 서명 키 비밀번호 (별칭 `engnote`, 키 비밀번호도 같음) |

비밀값이 없으면 빌드 확인용 debug APK 만 만들고 Releases 에는 올리지 않습니다.
**서명 키 파일과 비밀번호는 따로 백업해 두세요.** 잃어버리면 같은 앱으로 업데이트할 수 없어서, 앱을 지우고 다시 깔아야 합니다 (이때 학습 기록이 지워짐).
