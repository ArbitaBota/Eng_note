/**
 * 파트 레지스트리.
 * 새 파트를 붙이려면: data/ 에 JSON(같은 형식)을 넣고 아래에 한 줄 추가 → enabled: true.
 */
export interface PartDef {
  id: string;
  name: string;
  description: string;
  /** data/ 폴더 기준 파일 이름. 여러 파일이면 topics 를 이어 붙이고 frames/roles 는 합친다. */
  files: string[];
  enabled: boolean;
  /** 단어장 파일. 있으면 학습 화면에 [단어장] 탭이 생긴다. */
  vocabFiles?: string[];
  /** 주제 목록 필터 칩 (category 값). '전체'는 자동으로 붙는다. */
  categories?: string[];
  /** 화면 문구. 파트 성격(질문·답변 / 문법 패턴 / 동사 용법)에 맞춘다. */
  ui: PartUi;
}

export interface PartUi {
  /** 목록 단위: 3문제 / 3패턴 */
  unit: string;
  /** 목록 번호 머리: Q1 / P1 */
  prefix: string;
  /** 학습 화면 [주제별 답변 | 단어장] 의 첫 탭 이름 */
  topicsTab: string;
  /** 문장 목록 제목: 모범답변 / 예문 */
  answer: string;
  /** 이전·다음 버튼: 이전 질문 / 이전 패턴 */
  nav: string;
  /** 질문(q)을 읽어 줄지. 공식처럼 읽을 수 없는 경우 false */
  speakQ: boolean;
  /** 한국어(qKo)를 처음부터 펼쳐 둘지 */
  koOpen: boolean;
  /** 설명 상자 제목 (질문의 d 또는 유형별 frame) */
  frameLabel: string;
}

const OPIC_UI: PartUi = {
  unit: '문제', prefix: 'Q', topicsTab: '주제별 답변', answer: '모범답변', nav: '질문',
  speakQ: true, koOpen: false, frameLabel: '답변 뼈대',
};

export const parts: PartDef[] = [
  {
    id: 'talk',
    name: '말문 트기',
    description: '우리말만 보고 영어로 먼저 말해 보는 24단원',
    files: ['speaking_core.json'],
    enabled: true,
    categories: ['1단계', '2단계', '3단계', '4단계', '일상 상황', '길게 말하기'],
    ui: { unit: '연습', prefix: '', topicsTab: '단원', answer: '문장', nav: '연습', speakQ: false, koOpen: true, frameLabel: '설명' },
  },
  {
    id: 'opic',
    name: '오픽',
    description: 'IH 목표 · 서베이 · 돌발 · 롤플레이',
    files: ['opic_survey_IH.json', 'opic_unexpected_roleplay_IH.json'],
    vocabFiles: ['opic_vocab_IH.json'],
    enabled: true,
    categories: ['서베이', '돌발', '롤플레이'],
    ui: OPIC_UI,
  },
  {
    id: 'grammar',
    name: '문법',
    description: '말할 때 쓰는 핵심 문법 18단원',
    files: ['grammar_core.json'],
    enabled: true,
    categories: ['기초', '중급', '심화'],
    ui: { unit: '패턴', prefix: 'P', topicsTab: '단원', answer: '예문', nav: '패턴', speakQ: false, koOpen: true, frameLabel: '설명' },
  },
  {
    id: 'verbs',
    name: '기본동사',
    description: 'get · take · have … 24개 동사의 쓰임',
    files: ['verbs_core.json'],
    enabled: true,
    ui: { unit: '용법', prefix: '', topicsTab: '동사', answer: '예문', nav: '용법', speakQ: false, koOpen: true, frameLabel: '핵심 느낌' },
  },
  {
    id: 'daily',
    name: '실생활 회화',
    description: '상황별 회화 단어 1000개',
    files: [],
    vocabFiles: ['daily_conversation.json'],
    enabled: true,
    ui: { unit: '단어', prefix: '', topicsTab: '단어장', answer: '예문', nav: '단어', speakQ: false, koOpen: true, frameLabel: '설명' },
  },
  { id: 'toeic', name: '토익', description: 'LC · RC 핵심 문장', files: [], enabled: false, ui: OPIC_UI },
];

export const getPart = (id: string) => parts.find((p) => p.id === id);
export const enabledParts = () => parts.filter((p) => p.enabled);
