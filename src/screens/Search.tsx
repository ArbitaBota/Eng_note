import { useDeferredValue, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, ChevronRight } from 'lucide-react';
import { allQuestions, allSentences, useAllParts, useAllVocab, wordsOf } from '../content/loader';
import { getPart } from '../parts/registry';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';
import { SentenceCardView } from '../components/SentenceCardView';
import { WordRow } from '../components/WordViews';

const LIMIT = { words: 30, sentences: 30, questions: 20 };

/** 모든 파트의 단어 · 모범답변 문장 · 질문을 영어/한국어로 찾는다. 검색어는 주소(?q=)에 남겨서 뒤로 와도 그대로 */
export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const term = useDeferredValue(q.trim().toLowerCase());
  const nav = useNavigate();
  const fill = useFill();
  const parts = useAllParts();
  const vocab = useAllVocab();

  const result = useMemo(() => {
    if (term.length < 1 || !parts.data || !vocab.data) return null;
    const has = (...texts: string[]) => texts.some((t) => t.toLowerCase().includes(term));
    const words = vocab.data.flatMap((v) => wordsOf(v)).filter((r) => has(r.word.w, r.word.ko, fill(r.word.ex)));
    // 단어 자체가 검색어로 시작하는 것을 위로
    words.sort((a, b) => Number(!a.word.w.toLowerCase().startsWith(term)) - Number(!b.word.w.toLowerCase().startsWith(term)));
    const sentences = parts.data.flatMap((c) => allSentences(c)).filter((s) => has(fill(s.card.en), fill(s.card.ko)));
    const questions = parts.data.flatMap((c) => allQuestions(c).map((x) => ({ ...x, partId: c.partId })))
      .filter((x) => has(fill(x.question.q), fill(x.question.qKo), x.topic.name));
    return { words, sentences, questions };
  }, [term, parts.data, vocab.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const error = parts.error ?? vocab.error;
  const total = result ? result.words.length + result.sentences.length + result.questions.length : 0;

  return (
    <>
      <TopBar back="/study" title="검색" />
      <main className="page no-tab stack">
        <label className="search-field">
          <SearchIcon size={20} {...ICON} />
          <input
            className="input"
            type="search"
            enterKeyHint="search"
            autoFocus
            placeholder="영어나 한국어로 찾기 (예: get along, 동료)"
            value={q}
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
            aria-label="검색어"
          />
        </label>

        {error && <ErrorBox message={error} />}
        {!error && (!parts.data || !vocab.data) && <Loading />}

        {!q && parts.data && vocab.data && (
          <p className="caption" style={{ margin: '8px 2px' }}>오픽·문법·기본동사의 모범답변 문장과 질문, 오픽·실생활 회화 단어를 한 번에 찾아요.</p>
        )}

        {result && total === 0 && (
          <div className="center-msg">
            <div className="h-section">'{q}'와 맞는 게 없어요</div>
            <div className="sub">철자를 확인하거나, 더 짧게 찾아보세요. 한국어 뜻으로도 찾을 수 있어요.</div>
          </div>
        )}

        {result && result.words.length > 0 && (
          <>
            <div className="section-label">단어 {result.words.length}개{result.words.length > LIMIT.words ? ` 중 ${LIMIT.words}개` : ''}</div>
            <section className="card tight">
              {result.words.slice(0, LIMIT.words).map((r) => (
                <div key={r.key}>
                  <WordRow wkey={r.key} word={r.word} />
                </div>
              ))}
            </section>
          </>
        )}

        {result && result.questions.length > 0 && (
          <>
            <div className="section-label">질문 {result.questions.length}개{result.questions.length > LIMIT.questions ? ` 중 ${LIMIT.questions}개` : ''}</div>
            <section className="card tight">
              {result.questions.slice(0, LIMIT.questions).map(({ topic, question, partId }) => (
                <Link key={question.id} to={`/study/${partId}/q/${encodeURIComponent(question.id)}`} className="list-row">
                  <span className="grow">
                    <span className="caption">{getPart(partId)?.name} · {topic.name}</span>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 15, lineHeight: 1.45 }}>{fill(question.q)}</span>
                  </span>
                  <ChevronRight size={20} {...ICON} className="chev" />
                </Link>
              ))}
            </section>
          </>
        )}

        {result && result.sentences.length > 0 && (
          <>
            <div className="section-label">문장 {result.sentences.length}개{result.sentences.length > LIMIT.sentences ? ` 중 ${LIMIT.sentences}개` : ''}</div>
            {result.sentences.slice(0, LIMIT.sentences).map((s) => (
              <SentenceCardView key={s.sid} sid={s.sid} card={s.card} onOpen={() => nav(`/sentence/${s.partId}/${encodeURIComponent(s.sid)}`)} />
            ))}
          </>
        )}
      </main>
    </>
  );
}
