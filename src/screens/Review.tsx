import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PartyPopper, Layers } from 'lucide-react';
import { findSentence, useAllParts } from '../content/loader';
import type { SentenceRef } from '../content/types';
import { dueCards, getState, gradeCard } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { Empty, ErrorBox, ICON, Loading, SpeakButton, TopBar } from '../components/ui';

/** 복습: 앞면 = 한국어, 뒷면 = 영어. 몰랐어 → 내일, 알았어 → 간격 2배 */
export default function Review() {
  const { data, error } = useAllParts();
  const fill = useFill();
  // 화면에 들어온 시점의 복습 대상으로 고정
  const [queueIds] = useState(() => dueCards(getState()));
  const queue = useMemo(
    () => (data ? (queueIds.map((sid) => findSentence(data, sid)).filter(Boolean) as SentenceRef[]) : []),
    [data, queueIds],
  );
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });

  const cur = queue[pos];

  function grade(known: boolean) {
    if (!cur) return;
    gradeCard(cur.sid, known);
    setStats((s) => (known ? { ...s, known: s.known + 1 } : { ...s, unknown: s.unknown + 1 }));
    setFlipped(false);
    setPos(pos + 1);
  }

  return (
    <>
      <TopBar back title={queue.length ? `복습 카드 · ${Math.min(pos + 1, queue.length)}/${queue.length}` : '복습 카드'} />
      <main className="page no-tab stack">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && !queue.length && (
          <Empty icon={<Layers size={24} {...ICON} />} title="오늘 복습할 카드가 없어요" desc="문장을 저장하면 복습 카드가 만들어져요." />
        )}
        {data && queue.length > 0 && !cur && (
          <div className="card center-msg">
            <span className="icon-box" style={{ width: 56, height: 56, borderRadius: 16 }}><PartyPopper size={24} {...ICON} /></span>
            <div className="h-section">오늘 복습 끝!</div>
            <div className="sub">알았어 {stats.known}장 · 몰랐어 {stats.unknown}장</div>
            <Link to="/" className="btn secondary block" style={{ marginTop: 24 }}>홈으로</Link>
          </div>
        )}
        {cur && (
          <>
            <div className="card flash fade-in" role="button" tabIndex={0} key={cur.sid + flipped} onClick={() => setFlipped(true)} aria-label="카드 뒤집기">
              <div className="caption">{flipped ? '영어' : '한국어 → 영어로 말해 보세요'}</div>
              <div className="front">{fill(cur.card.ko)}</div>
              {flipped ? (
                <>
                  <div className="back">{fill(cur.card.en)}</div>
                  <SpeakButton text={fill(cur.card.en)} />
                </>
              ) : (
                <div className="hint">탭해서 정답 보기</div>
              )}
            </div>
            {flipped ? (
              <div className="btn-row">
                <button className="btn secondary" onClick={() => grade(false)}>몰랐어</button>
                <button className="btn" onClick={() => grade(true)}>알았어</button>
              </div>
            ) : (
              <button className="btn block" onClick={() => setFlipped(true)}>정답 보기</button>
            )}
            <div className="caption" style={{ textAlign: 'center' }}>몰랐어 → 내일 다시 · 알았어 → 간격 2배 (1→2→4→8일)</div>
          </>
        )}
      </main>
    </>
  );
}
