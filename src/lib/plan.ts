import { findSentence, sentencesOf } from '../content/loader';
import type { PartContent, SentenceRef } from '../content/types';
import { dueCards, getState, markPlanDay, markQuestionSeen, setPractice, today, type AppState } from './storage';

/**
 * 말문 트기 30일 과정.
 *  배우는 날 = 단원 하나 / 매주 7일째 = 그 주 문장 다시 말하기 / 29일 = 첫 주 문장 비교 / 30일 = 긴 대화
 * 날짜가 아니라 '몇 일차까지 마쳤는지'로 나아간다. 하루 쉬어도 건너뛰지 않는다.
 */
export interface PlanDay {
  day: number;
  week: number;
  name: string;
  topicId?: string;
  /** 다시 말하기에 쓸 단원들 */
  practice?: string[];
  /** 맨 처음 결과와 비교 */
  compare?: boolean;
}

export const WEEKS = ['짧은 한 문장', '문장 길게 잇기', '일상 상황', '이어서 길게 말하기', '마무리'];

/** 하루 복습은 문장 20개까지만 (밀려도 부담 없게) */
export const DAILY_REVIEW = 20;
/** 다시 말하기 날의 문장 수 */
const PRACTICE_SIZE = 12;

const unitsOfWeek = (w: number) => Array.from({ length: 6 }, (_, i) => `t${w * 6 + i + 1}`);

export const PLAN: PlanDay[] = [
  ...[0, 1, 2, 3].flatMap((w) => [
    ...unitsOfWeek(w).map((topicId, i) => ({ day: w * 7 + i + 1, week: w, name: '', topicId })),
    { day: w * 7 + 7, week: w, name: '이번 주 다시 말하기', practice: unitsOfWeek(w) },
  ]),
  { day: 29, week: 4, name: '첫 주 문장 다시 말하기', practice: unitsOfWeek(0), compare: true },
  { day: 30, week: 4, name: '', topicId: 't25' },
];

const topicOf = (content: PartContent, d: PlanDay) => content.topics.find((t) => t.id === d.topicId);
export const dayName = (content: PartContent, d: PlanDay) => topicOf(content, d)?.name ?? d.name;

export function isDayDone(content: PartContent, d: PlanDay, s: AppState): boolean {
  if (s.planDone[d.day]) return true;
  const t = topicOf(content, d);
  return !!t && t.questions.every((q) => s.seenQuestions[q.id]);
}

/** 단원의 연습 하나를 마쳤을 때. 그 단원이 이번에 처음 다 끝났으면 그 일차에 오늘 날짜를 적는다 */
export function finishQuestion(content: PartContent, topicId: string, questionId: string) {
  const d = PLAN.find((x) => x.topicId === topicId);
  const before = !!d && isDayDone(content, d, getState());
  markQuestionSeen(content.partId, questionId);
  if (d && !before && isDayDone(content, d, getState())) markPlanDay(d.day);
}

/** 오늘 볼 일차: 오늘 마친 날이 있으면 그날(done), 없으면 아직 안 한 첫날. 다 했으면 undefined */
export function todayPlan(content: PartContent, s: AppState): { cur?: PlanDay; next?: PlanDay; done: boolean } {
  const next = PLAN.find((d) => !isDayDone(content, d, s));
  const finished = PLAN.filter((d) => s.planDone[d.day] === today()).at(-1);
  return finished ? { cur: finished, next, done: true } : { cur: next, next, done: false };
}

export interface PlanStep { label: string; desc: string; to: string; done: boolean }

export function stepsOf(content: PartContent, d: PlanDay, s: AppState): PlanStep[] {
  const due = Math.min(DAILY_REVIEW, dueCards(s).length);
  const steps: PlanStep[] = [];
  const reviewed = s.reviewedOn === today();
  if (due > 0 || reviewed) {
    steps.push({ label: '복습', desc: reviewed ? '오늘 복습을 마쳤어요' : `지난 문장 ${due}개`, to: `/review?n=${DAILY_REVIEW}`, done: reviewed });
  }
  if (d.practice) {
    steps.push({ label: '다시 말하기', desc: `막혔던 문장부터 ${PRACTICE_SIZE}개까지`, to: `/plan/${d.day}`, done: !!s.planDone[d.day] });
  }
  for (const [i, q] of (topicOf(content, d)?.questions ?? []).entries()) {
    steps.push({
      label: q.type,
      desc: q.quiz ? '빈칸 고르기 1개' : q.id.endsWith('-d') ? `${q.answer.length}번 주고받기` : `새 문장 ${q.answer.length}개`,
      // 첫 연습은 단원 설명부터 본다 (설명이 없는 단원은 바로)
      to: i === 0 && topicOf(content, d)?.learn && !s.seenQuestions[q.id] ? `/study/talk/t/${d.topicId}` : `/study/talk/q/${q.id}`,
      done: !!s.seenQuestions[q.id],
    });
  }
  return steps;
}

/** 다시 말하기 날의 문장: 처음에 막혔거나 지금도 약한 문장부터 고르고, 말하는 순서는 단원 순서로 */
function practiceFor(content: PartContent, d: PlanDay): SentenceRef[] {
  const s = getState();
  const all = content.topics
    .filter((t) => d.practice?.includes(t.id))
    .flatMap((t) => t.questions.filter((q) => q.id.endsWith('-s')).flatMap((q) => sentencesOf(content.partId, t, q)));
  const weak = (r: SentenceRef) => (s.firstTry[r.sid] === false ? 0 : 100) + (d.compare ? 0 : s.spoken[r.sid]?.interval ?? 0);
  // 약한 정도가 같으면 여러 단원에서 고루 나오게 문장 순번으로 섞는다
  const picked = new Set([...all].sort((a, b) => weak(a) - weak(b) || a.index - b.index).slice(0, PRACTICE_SIZE));
  return all.filter((r) => picked.has(r));
}

/** 다시 말하기 시작: 하다 멈춘 게 있으면 그 문장들을 그 자리부터 */
export function openPractice(content: PartContent, d: PlanDay): { items: SentenceRef[]; start: number } {
  const p = getState().practice;
  if (p?.day === d.day) {
    const items = p.sids.map((sid) => findSentence([content], sid)).filter((r) => !!r);
    if (items.length === p.sids.length && p.pos < items.length) return { items, start: p.pos };
  }
  const items = practiceFor(content, d);
  setPractice({ day: d.day, sids: items.map((r) => r.sid), pos: 0 });
  return { items, start: 0 };
}
