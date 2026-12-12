import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { enabledParts, getPart } from '../parts/registry';
import { usePart } from '../content/loader';
import { useStore } from '../lib/storage';
import { ErrorBox, ICON, Loading, Segmented, TopBar } from '../components/ui';
import { VocabHome } from './Vocab';

export function StudyIndex() {
  // 지금은 활성 파트가 오픽 하나 → 바로 이동. 파트가 늘면 여기서 파트 목록을 보여 주면 된다.
  const first = enabledParts()[0];
  return <Navigate to={`/study/${first.id}`} replace />;
}

export default function Topics() {
  const { partId = '' } = useParams();
  const part = getPart(partId);
  const { data, error } = usePart(partId);
  const seen = useStore((s) => s.seenQuestions);
  const [filter, setFilter] = useState('전체');
  const [params, setParams] = useSearchParams();
  const hasVocab = !!part?.vocabFiles?.length;
  const view = hasVocab && params.get('view') === 'vocab' ? 'vocab' : 'topics';

  if (!part) return <Navigate to="/" replace />;
  const chips = ['전체', ...(part.categories ?? [])];
  const topics = data?.topics.filter((t) => filter === '전체' || t.category === filter ||
    // 자기소개는 '서베이' 칩에서도 보이게
    (filter === '서베이' && t.category === '자기소개')) ?? [];

  return (
    <>
      <TopBar large title={part.name} />
      <main className="page">
        {hasVocab && (
          <div style={{ marginBottom: 12 }}>
            <Segmented
              label="학습 종류"
              value={view}
              options={[{ value: 'topics', label: '주제별 답변' }, { value: 'vocab', label: '보카' }]}
              onChange={(v) => setParams(v === 'vocab' ? { view: 'vocab' } : {}, { replace: true })}
            />
          </div>
        )}
        {view === 'vocab' ? <VocabHome partId={partId} /> : <>
        <div className="chips" role="tablist">
          {chips.map((c) => (
            <button key={c} role="tab" aria-selected={filter === c} className={`chip${filter === c ? ' on' : ''}`} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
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
                      <span className="caption">{t.category}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                      <span className="progress" style={{ flex: 1 }}><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                      <span className="caption" style={{ minWidth: 72, textAlign: 'right' }}>{done} / {total}문제</span>
                    </span>
                  </span>
                  <ChevronRight size={20} {...ICON} color="#6B7684" />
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
