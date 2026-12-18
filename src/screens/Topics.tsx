import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { enabledParts, getPart } from '../parts/registry';
import { usePart } from '../content/loader';
import { useStore } from '../lib/storage';
import { ErrorBox, ICON, Loading, Segmented, TopBar } from '../components/ui';
import { VocabHome } from './Vocab';

export function StudyIndex() {
  // 마지막으로 공부한 파트로, 없으면 첫 파트로
  const last = useStore((s) => s.last?.partId);
  const target = enabledParts().find((p) => p.id === last) ?? enabledParts()[0];
  return <Navigate to={`/study/${target.id}`} replace />;
}

/** 상단 큰 제목 자리에 파트 이름들을 탭처럼 */
function PartTabs({ current }: { current: string }) {
  return (
    <nav className="part-tabs" aria-label="파트">
      {enabledParts().map((p) => (
        <Link key={p.id} to={`/study/${p.id}`} replace className={p.id === current ? 'on' : ''} aria-current={p.id === current ? 'page' : undefined}>
          {p.name}
        </Link>
      ))}
    </nav>
  );
}

export default function Topics() {
  const { partId = '' } = useParams();
  const part = getPart(partId);
  const { data, error } = usePart(partId);
  const seen = useStore((s) => s.seenQuestions);
  const [filter, setFilter] = useState('전체');
  useEffect(() => setFilter('전체'), [partId]);
  const [params, setParams] = useSearchParams();
  const hasVocab = !!part?.vocabFiles?.length;
  // 단어장만 있는 파트(실생활 회화)는 탭 없이 바로 단어장
  const vocabOnly = hasVocab && !part?.files.length;
  const view = vocabOnly || (hasVocab && params.get('view') === 'vocab') ? 'vocab' : 'topics';

  if (!part) return <Navigate to="/" replace />;
  const chips = part.categories?.length ? ['전체', ...part.categories] : [];
  const topics = data?.topics.filter((t) => filter === '전체' || t.category === filter ||
    // 자기소개는 '서베이' 칩에서도 보이게
    (filter === '서베이' && t.category === '자기소개')) ?? [];

  return (
    <>
      <TopBar large title={<PartTabs current={partId} />} />
      <main className="page">
        <Link to="/search" className="search-link" aria-label="문장·단어 검색">
          <Search size={20} {...ICON} />문장·단어 검색
        </Link>
        {hasVocab && !vocabOnly && (
          <div style={{ marginBottom: 12 }}>
            <Segmented
              label="학습 종류"
              value={view}
              options={[{ value: 'topics', label: part.ui.topicsTab }, { value: 'vocab', label: '단어장' }]}
              onChange={(v) => setParams(v === 'vocab' ? { view: 'vocab' } : {}, { replace: true })}
            />
          </div>
        )}
        {view === 'vocab' ? <VocabHome partId={partId} /> : <>
        {chips.length > 0 && <div className="chips" role="tablist">
          {chips.map((c) => (
            <button key={c} role="tab" aria-selected={filter === c} className={`chip${filter === c ? ' on' : ''}`} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>}
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && (
          <section className="card tight">
            {topics.map((t) => {
              const total = t.questions.length;
              const done = t.questions.filter((q) => seen[q.id]).length;
              return (
                <Link key={t.id} to={`/study/${partId}/t/${encodeURIComponent(t.id)}`} className="list-row">
                  <span className="grow">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="title">{t.name}</span>
                      {filter === '전체' && chips.length > 0 && t.category !== t.name && <span className="caption">{t.category}</span>}
                    </span>
                    {t.desc && <span className="caption" style={{ display: 'block', marginTop: 2 }}>{t.desc}</span>}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                      <span className="progress" style={{ flex: 1 }}><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                      <span className="caption" style={{ minWidth: 72, textAlign: 'right' }}>{done} / {total}{part.ui.unit}</span>
                    </span>
                  </span>
                  <ChevronRight size={20} {...ICON} className="chev" />
                </Link>
              );
            })}
            {!topics.length && <div className="list-row caption">이 분류에는 아직 주제가 없어요.</div>}
          </section>
        )}
        </>}
      </main>
    </>
  );
}
