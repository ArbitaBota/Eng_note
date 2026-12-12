import { useEffect, useState } from 'react';
import { enabledParts, getPart } from '../parts/registry';
import type { ContentFile, PartContent, PartVocab, Question, SentenceRef, Topic, VocabFile, WordRef } from './types';

export const DEFAULT_ROLES: Record<string, string> = {
  S: '주어', V: '동사', O: '목적어', C: '보어', M: '수식어', L: '연결어',
};

const dataUrl = (file: string) => `${import.meta.env.BASE_URL}data/${file}`;

const cache = new Map<string, Promise<PartContent>>();

export function loadPart(partId: string): Promise<PartContent> {
  let p = cache.get(partId);
  if (!p) {
    p = fetchPart(partId);
    p.catch(() => cache.delete(partId));
    cache.set(partId, p);
  }
  return p;
}

async function fetchPart(partId: string): Promise<PartContent> {
  const def = getPart(partId);
  if (!def) throw new Error(`알 수 없는 파트: ${partId}`);
  const files = await Promise.all(
    def.files.map(async (f) => {
      const res = await fetch(dataUrl(f));
      if (!res.ok) throw new Error(`${f} 파일을 불러오지 못했어요 (${res.status})`);
      return (await res.json()) as ContentFile;
    }),
  );
  const content: PartContent = { partId, topics: [], roles: { ...DEFAULT_ROLES }, frames: {} };
  for (const f of files) {
    content.topics.push(...(f.topics ?? []));
    Object.assign(content.roles, f.roles ?? {});
    Object.assign(content.frames, f.frames ?? {});
  }
  return content;
}

export const loadAllParts = () => Promise.all(enabledParts().map((p) => loadPart(p.id)));

/* ---------- 조회 도우미 ---------- */

export const sentenceId = (questionId: string, index: number) => `${questionId}#${index}`;

export function parseSid(sid: string) {
  const i = sid.lastIndexOf('#');
  return { questionId: sid.slice(0, i), index: Number(sid.slice(i + 1)) };
}

export function allQuestions(content: PartContent) {
  const out: { topic: Topic; question: Question }[] = [];
  for (const topic of content.topics) for (const question of topic.questions) out.push({ topic, question });
  return out;
}

export function findQuestion(content: PartContent, questionId: string) {
  for (const topic of content.topics) {
    const qi = topic.questions.findIndex((q) => q.id === questionId);
    if (qi >= 0) return { topic, question: topic.questions[qi], qIndex: qi };
  }
  return undefined;
}

export function sentencesOf(partId: string, topic: Topic, question: Question): SentenceRef[] {
  return question.answer.map((card, index) => ({
    sid: sentenceId(question.id, index),
    partId,
    topicId: topic.id,
    questionId: question.id,
    index,
    card,
  }));
}

export function allSentences(content: PartContent): SentenceRef[] {
  return allQuestions(content).flatMap(({ topic, question }) => sentencesOf(content.partId, topic, question));
}

/** 여러 파트에서 sid 로 문장 찾기 */
export function findSentence(contents: PartContent[], sid: string): SentenceRef | undefined {
  const { questionId, index } = parseSid(sid);
  for (const c of contents) {
    const f = findQuestion(c, questionId);
    if (f && f.question.answer[index]) return sentencesOf(c.partId, f.topic, f.question)[index];
  }
  return undefined;
}

/** 만능 표현(x)을 중복 없이 모으고, 쓰인 문장들을 묶는다 */
export function collectExpressions(contents: PartContent[]) {
  const map = new Map<string, SentenceRef[]>();
  for (const c of contents)
    for (const s of allSentences(c)) {
      const x = s.card.x?.trim();
      if (!x) continue;
      if (!map.has(x)) map.set(x, []);
      map.get(x)!.push(s);
    }
  return [...map.entries()].map(([pattern, uses]) => ({ pattern, uses }));
}

/* ---------- React 훅 ---------- */

type State<T> = { data?: T; error?: string };

export function usePart(partId: string): State<PartContent> {
  const [s, setS] = useState<State<PartContent>>({});
  useEffect(() => {
    let alive = true;
    setS({});
    loadPart(partId).then(
      (data) => alive && setS({ data }),
      (e) => alive && setS({ error: String(e?.message ?? e) }),
    );
    return () => { alive = false; };
  }, [partId]);
  return s;
}

export function useAllParts(): State<PartContent[]> {
  const [s, setS] = useState<State<PartContent[]>>({});
  useEffect(() => {
    let alive = true;
    loadAllParts().then(
      (data) => alive && setS({ data }),
      (e) => alive && setS({ error: String(e?.message ?? e) }),
    );
    return () => { alive = false; };
  }, []);
  return s;
}

/* ---------- 단어장 (보카) ---------- */


const vocabCache = new Map<string, Promise<PartVocab>>();

export function loadVocab(partId: string): Promise<PartVocab> {
  let p = vocabCache.get(partId);
  if (!p) {
    p = (async () => {
      const def = getPart(partId);
      const files = await Promise.all(
        (def?.vocabFiles ?? []).map(async (f) => {
          const res = await fetch(dataUrl(f));
          if (!res.ok) throw new Error(`${f} 파일을 불러오지 못했어요 (${res.status})`);
          return (await res.json()) as VocabFile;
        }),
      );
      return { partId, groups: files.flatMap((f) => f.groups ?? []) };
    })();
    p.catch(() => vocabCache.delete(partId));
    vocabCache.set(partId, p);
  }
  return p;
}

export const wordKey = (partId: string, wordId: string) => `${partId}:${wordId}`;

export function wordsOf(v: PartVocab, groupId?: string): WordRef[] {
  return v.groups
    .filter((g) => !groupId || g.id === groupId)
    .flatMap((g) => g.words.map((word) => ({ key: wordKey(v.partId, word.id), partId: v.partId, groupId: g.id, word })));
}

export function findWord(vocabs: PartVocab[], key: string): WordRef | undefined {
  const i = key.indexOf(':');
  const partId = key.slice(0, i);
  const v = vocabs.find((x) => x.partId === partId);
  return v ? wordsOf(v).find((w) => w.key === key) : undefined;
}

export const loadAllVocab = () => Promise.all(enabledParts().filter((p) => p.vocabFiles?.length).map((p) => loadVocab(p.id)));

export function useVocab(partId: string): State<PartVocab> {
  const [s, setS] = useState<State<PartVocab>>({});
  useEffect(() => {
    let alive = true;
    setS({});
    loadVocab(partId).then(
      (data) => alive && setS({ data }),
      (e) => alive && setS({ error: String(e?.message ?? e) }),
    );
    return () => { alive = false; };
  }, [partId]);
  return s;
}

export function useAllVocab(): State<PartVocab[]> {
  const [s, setS] = useState<State<PartVocab[]>>({});
  useEffect(() => {
    let alive = true;
    loadAllVocab().then(
      (data) => alive && setS({ data }),
      (e) => alive && setS({ error: String(e?.message ?? e) }),
    );
    return () => { alive = false; };
  }, []);
  return s;
}
