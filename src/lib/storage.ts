import { useSyncExternalStore } from 'react';

/**
 * 학습 기록 저장소 (localStorage, 폰 안에만 저장).
 * 문장 키는 `{질문id}#{문장 순번}`.
 */

export interface Settings {
  name: string;
  city: string;
  singer: string;
  voiceURI: string; // '' = 자동 (첫 en-US 음성)
  rate: number;
  /** 화면 밝기: 자동(폰 설정 따라감) · 밝게 · 어둡게 */
  theme: 'auto' | 'light' | 'dark';
  /** 홈의 '처음이라면' 안내를 닫았는지 */
  introDone: boolean;
}

export interface SrsEntry {
  /** 현재 간격 (일). 0 = 아직 맞힌 적 없음 */
  interval: number;
  /** 다음 복습일 YYYY-MM-DD */
  due: string;
}

export interface AppState {
  settings: Settings;
  /** 질문을 처음/마지막으로 본 시각 */
  seenQuestions: Record<string, number>;
  last?: { partId: string; questionId: string; at: number };
  savedSentences: Record<string, number>;
  savedExpressions: Record<string, number>;
  srs: Record<string, SrsEntry>;
  /** 날짜별 본 문장 sid 목록 */
  daily: Record<string, string[]>;
  /** 단어 간격 반복 기록. 키 = `{파트id}:{단어id}`. 카드에서 한 번이라도 답하면 생긴다 */
  words: Record<string, SrsEntry>;
  /** 말문 트기에서 떠올려 말한 문장의 간격 반복 기록. 키는 문장 sid */
  spoken: Record<string, SrsEntry>;
  /** 별표한 단어 */
  savedWords: Record<string, number>;
}

const KEY = 'engnote:v1';

const initial = (): AppState => ({
  settings: { name: '', city: '', singer: '', voiceURI: '', rate: 1, theme: 'auto', introDone: false },
  seenQuestions: {},
  savedSentences: {},
  savedExpressions: {},
  srs: {},
  daily: {},
  words: {},
  spoken: {},
  savedWords: {},
});

function read(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = initial();
    return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings } };
  } catch {
    return initial();
  }
}

let state: AppState = read();
const listeners = new Set<() => void>();

function commit(next: AppState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* 저장 공간 부족 등 — 화면은 계속 동작 */
  }
  listeners.forEach((l) => l());
}

const update = (fn: (s: AppState) => AppState) => commit(fn(state));

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => select(state),
  );
}
export const getState = () => state;

/* ---------- 날짜 ---------- */

export function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const dateOf = (ts: number) => {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/* ---------- 동작 ---------- */

export const setSettings = (patch: Partial<Settings>) =>
  update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

export function markQuestionSeen(partId: string, questionId: string) {
  update((s) => ({
    ...s,
    seenQuestions: { ...s.seenQuestions, [questionId]: Date.now() },
    last: { partId, questionId, at: Date.now() },
  }));
}

/** 이어하기 위치만 기억 (다 끝내야 '본 것'으로 치는 화면용) */
export const markLast = (partId: string, questionId: string) =>
  update((s) => ({ ...s, last: { partId, questionId, at: Date.now() } }));

export function markSentencesSeen(sids: string[]) {
  const d = today();
  const cur = state.daily[d] ?? [];
  const add = sids.filter((x) => !cur.includes(x));
  if (!add.length) return;
  update((s) => {
    // 최근 60일만 보관
    const keys = Object.keys(s.daily).sort().slice(-60);
    const daily: Record<string, string[]> = {};
    for (const k of keys) daily[k] = s.daily[k];
    daily[d] = [...cur, ...add];
    return { ...s, daily };
  });
}

export function toggleSavedSentence(sid: string) {
  update((s) => {
    const saved = { ...s.savedSentences };
    const srs = { ...s.srs };
    if (saved[sid]) {
      delete saved[sid];
      delete srs[sid];
    } else {
      saved[sid] = Date.now();
      srs[sid] = { interval: 0, due: today() };
    }
    return { ...s, savedSentences: saved, srs };
  });
}

export function toggleSavedExpression(pattern: string) {
  update((s) => {
    const saved = { ...s.savedExpressions };
    if (saved[pattern]) delete saved[pattern];
    else saved[pattern] = Date.now();
    return { ...s, savedExpressions: saved };
  });
}

/** 간격 반복: 몰랐어 → 내일 다시, 알았어 → 간격 2배 (1→2→4→8…) */
export function gradeCard(sid: string, known: boolean) {
  update((s) => {
    const cur = s.srs[sid] ?? { interval: 0, due: today() };
    const interval = known ? Math.max(1, cur.interval * 2) : 1;
    return { ...s, srs: { ...s.srs, [sid]: { interval: known ? interval : 0, due: today(interval) } } };
  });
}

/** 단어 카드: 몰랐어 → 내일 다시, 알았어 → 간격 2배 (1→2→4→8…) */
export function gradeWord(key: string, known: boolean) {
  update((s) => {
    const cur = s.words[key] ?? { interval: 0, due: today() };
    const interval = known ? Math.max(1, cur.interval * 2) : 1;
    return { ...s, words: { ...s.words, [key]: { interval: known ? interval : 0, due: today(interval) } } };
  });
}

/** 떠올려 말하기: 막혔어 → 내일 다시, 말했어 → 간격 2배 (1→2→4→8…) */
export function gradeSpoken(sid: string, known: boolean) {
  update((s) => {
    const cur = s.spoken[sid];
    const interval = known ? Math.max(1, (cur?.interval ?? 0) * 2) : 1;
    return { ...s, spoken: { ...s.spoken, [sid]: { interval: known ? interval : 0, due: today(interval) } } };
  });
}

export function toggleSavedWord(key: string) {
  update((s) => {
    const saved = { ...s.savedWords };
    if (saved[key]) delete saved[key];
    else saved[key] = Date.now();
    return { ...s, savedWords: saved };
  });
}

export function resetProgress() {
  // 내 정보·음성 설정은 남기고 학습 기록만 지움
  commit({ ...initial(), settings: state.settings });
}

/* ---------- 계산 ---------- */

export const dueCards = (s: AppState) => {
  const t = today();
  const saved = Object.entries(s.srs)
    .filter(([sid, e]) => s.savedSentences[sid] && e.due <= t)
    .map(([sid]) => sid);
  const spoken = Object.entries(s.spoken).filter(([, e]) => e.due <= t).map(([sid]) => sid);
  // 저장도 하고 말해 보기도 한 문장은 한 번만
  return [...new Set([...spoken, ...saved])];
};

/** 오늘(또는 지난) 복습할 단어 키 */
export const dueWords = (s: AppState) => {
  const t = today();
  return Object.entries(s.words).filter(([, e]) => e.due <= t).map(([k]) => k);
};

/** 단어 상태: 새 단어 / 학습 중(최근에 몰랐어) / 외움(최근에 알았어) */
export type WordStatus = 'new' | 'learning' | 'known';
export const wordStatus = (e?: SrsEntry): WordStatus => (!e ? 'new' : e.interval >= 1 ? 'known' : 'learning');

export const todaySeenCount = (s: AppState) => (s.daily[today()] ?? []).length;

export const todaySavedCount = (s: AppState) => {
  const t = today();
  return [...Object.values(s.savedExpressions), ...Object.values(s.savedSentences), ...Object.values(s.savedWords)]
    .filter((ts) => dateOf(ts) === t)
    .length;
};
