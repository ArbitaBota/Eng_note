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
  /** 단어장(보카) 파일. 있으면 학습 화면에 [보카] 탭이 생긴다. */
  vocabFiles?: string[];
  /** 주제 목록 필터 칩 (category 값). '전체'는 자동으로 붙는다. */
  categories?: string[];
}

export const parts: PartDef[] = [
  {
    id: 'opic',
    name: '오픽',
    description: 'IH 목표 · 서베이 · 돌발 · 롤플레이',
    files: ['opic_survey_IH.json', 'opic_unexpected_roleplay_IH.json'],
    vocabFiles: ['opic_vocab_IH.json'],
    enabled: true,
    categories: ['서베이', '돌발', '롤플레이'],
  },
  { id: 'grammar', name: '문법', description: '핵심 문법 패턴', files: [], enabled: false },
  { id: 'verbs', name: '기본동사', description: 'get · take · have …', files: [], enabled: false },
  { id: 'conversation', name: '드라마 대사', description: '실전 회화 표현', files: [], enabled: false },
  { id: 'toeic', name: '토익', description: 'LC · RC 핵심 문장', files: [], enabled: false },
];

export const getPart = (id: string) => parts.find((p) => p.id === id);
export const enabledParts = () => parts.filter((p) => p.enabled);
