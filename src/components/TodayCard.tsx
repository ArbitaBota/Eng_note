import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import type { PartContent } from '../content/types';
import { dayName, isDayDone, PLAN, stepsOf, todayPlan } from '../lib/plan';
import { useStore } from '../lib/storage';
import { ICON } from './ui';

/** 홈 맨 위: 30일 과정에서 오늘 할 일 */
export function TodayCard({ content }: { content: PartContent }) {
  const state = useStore((s) => s);
  const { cur, next, done } = todayPlan(content, state);
  const count = PLAN.filter((d) => isDayDone(content, d, state)).length;

  if (!cur) {
    return (
      <section className="card">
        <h2 className="h-section">30일을 다 했어요</h2>
        <p className="sub" style={{ margin: '6px 0 16px' }}>이제 복습만 꾸준히 하면 돼요. 막히는 단원은 다시 해 보세요.</p>
        <Link to="/plan" className="btn secondary block">30일 표 보기</Link>
      </section>
    );
  }

  const steps = stepsOf(content, cur, state);
  const step = done ? undefined : steps.find((x) => !x.done);
  return (
    <section className="card today">
      <Link to="/plan" className="today-head">
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="caption">30일 말하기 · {cur.day}일차{done ? ' 끝' : ''}</span>
          <span className="h-section" style={{ display: 'block' }}>{dayName(content, cur)}</span>
        </span>
        <span className="caption">전체 보기</span>
        <ChevronRight size={20} {...ICON} className="chev" />
      </Link>
      <span className="progress" role="img" aria-label={`30일 중 ${count}일 마침`} style={{ display: 'block', margin: '12px 0 6px' }}>
        <i style={{ width: `${(count / PLAN.length) * 100}%` }} />
      </span>
      <ol className="today-steps">
        {steps.map((x) => (
          <li key={x.label}>
            <Link to={x.to}>
              <span className={`q-badge${x.done ? ' done' : ''}`} role="img" aria-label={x.done ? '마침' : '아직'}>{x.done && <Check size={16} {...ICON} strokeWidth={3} />}</span>
              <span className="strong">{x.label}</span>
              <span className="caption">{x.desc}</span>
            </Link>
          </li>
        ))}
      </ol>
      {step && <Link to={step.to} className="btn block">{steps.some((x) => x.done) ? '이어서 하기' : '오늘 시작하기'}</Link>}
      {done && next && (
        <>
          <p className="sub" style={{ margin: '4px 0 12px' }}>오늘 할 일을 마쳤어요. 내일은 {next.day}일차 ‘{dayName(content, next)}’예요.</p>
          <Link to={next.practice ? `/plan/${next.day}` : `/study/talk/t/${next.topicId}`} className="btn secondary block">{next.day}일차 미리 하기</Link>
        </>
      )}
      {done && !next && <p className="sub" style={{ margin: '4px 0 0' }}>30일을 모두 마쳤어요. 정말 수고했어요.</p>}
    </section>
  );
}
