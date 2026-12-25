import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PartyPopper, Layers } from 'lucide-react';
import { findSentence, findWord, useAllParts, useAllVocab } from '../content/loader';
import type { SentenceRef, WordRef } from '../content/types';
import { dueCards, dueWords, getState, gradeCard, gradeSpoken, gradeWord, markReviewed } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { Empty, ErrorBox, ICON, Loading, SpeakButton, TopBar } from '../components/ui';
import { WordFlashcard } from '../components/WordViews';

type Item = { kind: 'sentence'; ref: SentenceRef } | { kind: 'word'; ref: WordRef };

/**
 * 오늘의 복습: 떠올려 말한 문장 + 저장한 문장 + 단어 카드
 *  문장: 앞면 = 한국어, 뒷면 = 영어 / 단어: 앞면 = 영어, 뒷면 = 뜻
 *  몰랐어 → 내일 다시, 알았어 → 간격 2배
 */
export default function Review() {
  const parts = useAllParts();
  const vocab = useAllVocab();
  const fill = useFill();
  const [params] = useSearchParams();
  // 화면에 들어온 시점의 복습 대상으로 고정. ?n=20 이면 문장만 그만큼 (30일 과정의 하루 복습)
  const [ids] = useState(() => {
    const n = Number(params.get('n'));
    return n > 0 ? { sentences: dueCards(getState()).slice(0, n), words: [] } : { sentences: dueCards(getState()), words: dueWords(getState()) };
  });
  const queue = useMemo<Item[]>(() => {
    if (!parts.data || !vocab.data) return [];
    const s = ids.sentences.map((sid) => findSentence(parts.data!, sid)).filter(Boolean).map((ref) => ({ kind: 'sentence' as const, ref: ref! }));
    const w = ids.words.map((k) => findWord(vocab.data!, k)).filter(Boolean).map((ref) => ({ kind: 'word' as const, ref: ref! }));
    return [...w, ...s];
  }, [parts.data, vocab.data, ids]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });

  const cur = queue[pos];
  const finished = !!parts.data && !!vocab.data && queue.length > 0 && !cur;
  useEffect(() => { if (finished) markReviewed(); }, [finished]);
  const error = parts.error ?? vocab.error;
  const loaded = !!parts.data && !!vocab.data;

  function grade(known: boolean) {
    if (!cur) return;
    if (cur.kind === 'sentence') {
      const { savedSentences, spoken } = getState();
      if (spoken[cur.ref.sid]) gradeSpoken(cur.ref.sid, known);
      if (savedSentences[cur.ref.sid]) gradeCard(cur.ref.sid, known);
    }
    else gradeWord(cur.ref.key, known);
    setStats((s) => (known ? { ...s, known: s.known + 1 } : { ...s, unknown: s.unknown + 1 }));
    setFlipped(false);
    setPos(pos + 1);
  }

  return (
    <>
      <TopBar back title={queue.length ? `복습 · ${Math.min(pos + 1, queue.length)}/${queue.length}` : '복습'} />
      <main className="page no-tab stack">
        {error && <ErrorBox message={error} />}
        {!loaded && !error && <Loading />}
        {loaded && !queue.length && (
          <Empty icon={<Layers size={24} {...ICON} />} title="오늘 복습할 카드가 없어요" desc="문장을 떠올려 말하거나 단어 카드를 외우면 복습 카드가 생겨요.">
            <Link to="/study/daily" className="btn">새 단어 외우기</Link>
            <Link to="/study/opic" className="btn secondary">문장 공부하기</Link>
          </Empty>
        )}
        {loaded && queue.length > 0 && !cur && (
          <div className="card center-msg">
            <span className="icon-box" style={{ width: 56, height: 56, borderRadius: 16 }}><PartyPopper size={24} {...ICON} /></span>
            <div className="h-section">오늘 복습 끝!</div>
            <div className="sub">알았어 {stats.known}장 · 몰랐어 {stats.unknown}장</div>
            <Link to="/" className="btn secondary block" style={{ marginTop: 24 }}>홈으로</Link>
          </div>
        )}
        {cur && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="tag gray">{cur.kind === 'word' ? '단어' : '문장'}</span>
              <span className="progress" style={{ flex: 1 }}><i style={{ width: `${(pos / queue.length) * 100}%` }} /></span>
            </div>
            {cur.kind === 'word' ? (
              <WordFlashcard key={cur.ref.key + pos} wkey={cur.ref.key} word={cur.ref.word} flipped={flipped} onFlip={() => setFlipped(true)} />
            ) : (
              <div className="card flash fade-in" role="button" tabIndex={0} key={cur.ref.sid + flipped} onClick={() => setFlipped(true)} aria-label="카드 뒤집기">
                <div className="caption">{flipped ? '영어' : '한국어 → 영어로 말해 보세요'}</div>
                {(cur.ref.card.p || cur.ref.card.s) && <div className="sub">{cur.ref.card.p ?? cur.ref.card.s}</div>}
                <div className="front">{fill(cur.ref.card.ko)}</div>
                {flipped && (
                  <>
                    <div className="back">{fill(cur.ref.card.en)}</div>
                    <SpeakButton text={fill(cur.ref.card.en)} />
                  </>
                )}
              </div>
            )}
            {flipped ? (
              <div className="btn-row">
                <button className="btn secondary" onClick={() => grade(false)}>몰랐어</button>
                <button className="btn" onClick={() => grade(true)}>알았어</button>
              </div>
            ) : (
              <button className="btn block" onClick={() => setFlipped(true)}>정답 보기</button>
            )}
            <div className="caption" style={{ textAlign: 'center' }}>몰랐어: 내일 다시 나와요 · 알았어: 다음 복습이 점점 뒤로 미뤄져요</div>
          </>
        )}
      </main>
    </>
  );
}
