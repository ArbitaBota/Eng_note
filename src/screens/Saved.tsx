import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Sparkles, Star, Layers, Bookmark, BookOpenCheck } from 'lucide-react';
import { collectExpressions, findSentence, findWord, useAllParts, useAllVocab } from '../content/loader';
import type { SentenceRef, WordRef } from '../content/types';
import { dueCards, dueWords, useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { Empty, ErrorBox, ICON, Loading, Segmented, TopBar } from '../components/ui';
import { SentenceCardView } from '../components/SentenceCardView';
import { WordRow } from '../components/WordViews';

export default function Saved() {
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab = tabParam === 'sent' || tabParam === 'word' ? tabParam : 'expr';
  const nav = useNavigate();
  const fill = useFill();
  const { data, error } = useAllParts();
  const savedX = useStore((s) => s.savedExpressions);
  const savedS = useStore((s) => s.savedSentences);
  const due = useStore((s) => dueCards(s).length + dueWords(s).length);
  const vocab = useAllVocab();
  const savedW = useStore((s) => s.savedWords);
  const words = useMemo(() => {
    if (!vocab.data) return [];
    return Object.entries(savedW).sort((a, b) => b[1] - a[1])
      .map(([k]) => findWord(vocab.data!, k)).filter(Boolean) as WordRef[];
  }, [vocab.data, savedW]);

  const expressions = useMemo(() => {
    if (!data) return [];
    // 저장한 표현을 위로
    return collectExpressions(data).sort((a, b) => (savedX[b.pattern] ? 1 : 0) - (savedX[a.pattern] ? 1 : 0));
  }, [data, savedX]);

  const sentences = useMemo(() => {
    if (!data) return [];
    return Object.entries(savedS).sort((a, b) => b[1] - a[1])
      .map(([sid]) => findSentence(data, sid)).filter(Boolean) as SentenceRef[];
  }, [data, savedS]);

  return (
    <>
      <TopBar large title="단어장" />
      <main className="page stack">
        <Segmented
          label="단어장 탭"
          value={tab}
          options={[{ value: 'expr', label: '만능 표현' }, { value: 'sent', label: '문장' }, { value: 'word', label: '단어' }]}
          onChange={(v) => setParams(v === 'expr' ? {} : { tab: v }, { replace: true })}
        />

        <Link to="/review" className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px' }}>
          <span className="icon-box"><Layers size={20} {...ICON} /></span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontWeight: 600 }}>복습 카드</span>
            <span className="caption">오늘 복습할 카드 {due}장 · 저장한 문장 {Object.keys(savedS).length}개 · 별표 단어 {Object.keys(savedW).length}개</span>
          </span>
          <ChevronRight size={20} {...ICON} color="#6B7684" />
        </Link>

        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}

        {data && tab === 'expr' && (
          expressions.length ? (
            <section className="card tight">
              {expressions.map(({ pattern, uses }) => (
                <Link key={pattern} to={`/saved/expr?p=${encodeURIComponent(pattern)}`} className="list-row">
                  <span className="icon-box" style={savedX[pattern] ? undefined : { background: '#FFF4E5', color: '#8A4B00' }}>
                    {savedX[pattern] ? <Star size={20} {...ICON} fill="currentColor" /> : <Sparkles size={20} {...ICON} />}
                  </span>
                  <span className="grow">
                    <span className="title" style={{ display: 'block', wordBreak: 'keep-all' }}>{fill(pattern)}</span>
                    <span className="caption">{uses.length}개 문장 · {new Set(uses.map((u) => u.topicId)).size}개 주제</span>
                  </span>
                  <ChevronRight size={20} {...ICON} color="#6B7684" />
                </Link>
              ))}
            </section>
          ) : (
            <Empty icon={<Sparkles size={24} {...ICON} />} title="만능 표현이 없어요" />
          )
        )}

        {tab === 'word' && (
          words.length ? (
            <>
              <Link to={`/vocab/${words[0].partId}/cards?mode=saved`} className="btn secondary block">
                <BookOpenCheck size={20} {...ICON} />별표 단어 카드로 외우기
              </Link>
              <section className="card tight">
                {words.map((w) => <WordRow key={w.key} wkey={w.key} word={w.word} />)}
              </section>
            </>
          ) : vocab.data ? (
            <Empty icon={<Star size={24} {...ICON} />} title="별표한 단어가 없어요" desc="보카 목록이나 카드에서 별을 눌러 보세요." />
          ) : <Loading />
        )}

        {data && tab === 'sent' && (
          sentences.length ? (
            sentences.map((s) => (
              <SentenceCardView key={s.sid} sid={s.sid} card={s.card} onOpen={() => nav(`/sentence/${s.partId}/${encodeURIComponent(s.sid)}`)} />
            ))
          ) : (
            <Empty icon={<Bookmark size={24} {...ICON} />} title="저장한 문장이 없어요" desc="문장 분석 화면에서 [문장 저장]을 눌러 보세요." />
          )
        )}
      </main>
    </>
  );
}
