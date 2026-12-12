/** 모든 파트가 공유하는 콘텐츠 형식 */

export type RoleCode = 'S' | 'V' | 'O' | 'C' | 'M' | 'L';

/** 문장 카드 (JSON 원본 형식) */
export interface SentenceCard {
  en: string;
  ko: string;
  /** [덩어리 텍스트, 역할코드][] — 공백으로 이으면 en 과 같음 */
  c: [string, string][];
  /** 포인트 설명 */
  n?: string;
  /** 만능 표현 패턴 */
  x?: string;
}

export interface Question {
  id: string;
  type: string;
  q: string;
  qKo: string;
  /** 설명 (있으면 유형별 frame 대신 보여 준다) */
  d?: string;
  answer: SentenceCard[];
}

export interface Topic {
  id: string;
  name: string;
  category: string;
  /** 주제 한 줄 설명 */
  desc?: string;
  questions: Question[];
}

/** JSON 파일 하나의 형식 */
export interface ContentFile {
  topics: Topic[];
  roles?: Record<string, string>;
  frames?: Record<string, string>;
}

/** 앱 안에서 쓰는 문장 (위치 정보 포함) */
export interface SentenceRef {
  /** `{질문id}#{문장 순번}` — 학습 기록 키 */
  sid: string;
  partId: string;
  topicId: string;
  questionId: string;
  index: number;
  card: SentenceCard;
}

/** 로드·병합이 끝난 파트 콘텐츠 */
export interface PartContent {
  partId: string;
  topics: Topic[];
  roles: Record<string, string>;
  frames: Record<string, string>;
}

/* ---------- 단어장 (보카) ---------- */

export interface VocabWord {
  /** 파트 안에서 유일한 id (단어를 소문자·하이픈으로) */
  id: string;
  /** 단어·표현 */
  w: string;
  /** 품사: 명 동 형 부 구 접 전 */
  pos: string;
  ko: string;
  ex: string;
  exKo: string;
}

export interface VocabGroup {
  id: string;
  name: string;
  desc?: string;
  words: VocabWord[];
}

export interface VocabFile {
  groups: VocabGroup[];
}

export interface PartVocab {
  partId: string;
  groups: VocabGroup[];
}

/** 앱 안에서 쓰는 단어 (위치 정보 포함). 학습 기록 키는 `{파트id}:{단어id}` */
export interface WordRef {
  key: string;
  partId: string;
  groupId: string;
  word: VocabWord;
}
