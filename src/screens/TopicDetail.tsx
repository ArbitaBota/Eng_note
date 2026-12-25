import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Check } from 'lucide-react';
import { usePart } from '../content/loader';
import { getPart } from '../parts/registry';
import { useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';
import { LearnBox } from '../components/LearnBox';

export default function TopicDetail() {
  const { partId = '', topicId = '' } = useParams();
  const { data, error } = usePart(partId);
  const seen = useStore((s) => s.seenQuestions);
  const fill = useFill();
  const topic = data?.topics.find((t) => t.id === topicId);
  const ui = getPart(partId)?.ui;
  const hasCats = !!getPart(partId)?.categories?.length;

  return (
    <>
      <TopBar back={`/study/${partId}`} title={topic?.name ?? ''} />
      <main className="page no-tab">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {topic && (
          <>
            <h1 className="h-title">{topic.name}<div className="caption" style={{ fontWeight: 500, letterSpacing: 0, marginTop: 4 }}>{hasCats ? `${topic.category} · ` : ''}{topic.questions.length}{ui?.unit} · {topic.questions.filter((q) => seen[q.id]).length}개 {topic.learn ? '마침' : '봄'}</div></h1>
            {topic.desc && <p className="sub" style={{ margin: '-8px 2px 16px' }}>{topic.desc}</p>}
            {topic.learn && <LearnBox learn={topic.learn} />}
            <section className="card tight">
              {topic.questions.map((q, i) => (
                <Link key={q.id} to={`/study/${partId}/q/${encodeURIComponent(q.id)}`} className="list-row">
                  <span className={`q-badge${seen[q.id] ? ' done' : ''}`} aria-label={seen[q.id] ? '본 문제' : '아직 안 본 문제'}>
                    {seen[q.id] ? <Check size={16} {...ICON} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="grow">
                    <span className="caption">{q.type}</span>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 15, lineHeight: 1.45 }}>{fill(q.q)}</span>
                    {ui?.koOpen && <span className="caption" style={{ display: 'block', marginTop: 2 }}>{fill(q.qKo)}</span>}
                  </span>
                  <ChevronRight size={20} {...ICON} className="chev" />
                </Link>
              ))}
            </section>
          </>
        )}
      </main>
    </>
  );
}
