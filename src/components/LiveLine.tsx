import { Fragment, useEffect, useState } from 'react';
import type { SentenceCard } from '../content/types';
import { DEFAULT_ROLES } from '../content/loader';
import { useFill } from '../lib/placeholders';

/**
 * 읽는 중인 문장 상태.
 *  { since, rate } = 지금 소리 내어 읽는 중 (since = 시작 시각 performance.now())
 *  'done'          = 다 읽음 (덩어리 색을 그대로 켜 둔다)
 *  null            = 평소 (한 가지 색)
 */
export type LiveState = { since: number; rate: number } | 'done' | null;

/** 읽기 속도 추정: 1배속에서 글자 하나에 약 62ms, 시작 전 준비 시간 약 0.2초 */
const MS_PER_CHAR = 62;
const LEAD_MS = 200;

const ROLE_ORDER = ['S', 'V', 'O', 'C', 'M', 'L'];

/**
 * 자막처럼 켜지는 문장. 평소엔 한 가지 색, 읽는 동안엔 읽은 덩어리부터 역할 색(주어 파랑, 동사 주황 …)이 켜진다.
 * TTS 가 단어 위치를 알려 주지 않아서, 글자 수와 속도로 시간을 어림한다.
 */
export function LiveLine({ card, live }: { card: SentenceCard; live: LiveState }) {
  const fill = useFill();
  const parts = card.c.map(([t, r]) => [fill(t), r] as const);
  const [lit, setLit] = useState(-1);

  useEffect(() => {
    if (!live || live === 'done') { setLit(-1); return; }
    // 각 덩어리가 시작하는 글자 위치
    const starts: number[] = [];
    let acc = 0;
    for (const [t] of parts) { starts.push(acc); acc += t.length + 1; }
    let raf = 0;
    const tick = () => {
      const chars = ((performance.now() - live.since - LEAD_MS) * live.rate) / MS_PER_CHAR;
      let i = 0;
      while (i + 1 < starts.length && chars >= starts[i + 1]) i++;
      setLit(chars < 0 ? 0 : i);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const playing = !!live && live !== 'done';
  return (
    <span className={`live${playing ? ' playing' : live === 'done' ? ' done' : ''}`}>
      {parts.map(([t, r], i) => (
        <Fragment key={i}>
          {i > 0 && !t.startsWith("'") && ' '}
          <span className={`ck role-${r}${playing && i <= lit ? ' on' : ''}`}>{t}</span>
        </Fragment>
      ))}
    </span>
  );
}

/** 읽는 동안 문장 아래에 붙는 작은 색 안내 (그 문장에 나온 역할만) */
export function LiveLegend({ card, roles = DEFAULT_ROLES }: { card: SentenceCard; roles?: Record<string, string> }) {
  const used = ROLE_ORDER.filter((r) => card.c.some(([, rc]) => rc === r));
  return (
    <div className="live-legend" aria-hidden="true">
      {used.map((r) => (
        <span key={r} className={`role-${r}`}><i />{roles[r] ?? DEFAULT_ROLES[r] ?? r}</span>
      ))}
    </div>
  );
}
