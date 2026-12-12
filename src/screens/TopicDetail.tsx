import { Link, useParams } from 'react-router-dom';
import { ChevronRight, CircleCheck, Circle } from 'lucide-react';
import { usePart } from '../content/loader';
import { getPart } from '../parts/registry';
import { useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';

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
            <h1 className="h-title">{topic.name}<div className="caption">{hasCats ? `${topic.category} · ` : ''}{topic.questions.length}{ui?.unit}</div></h1>
            {topic.desc && <div className="frame-box" style={{ marginBottom: 16 }}><div className="text">{topic.desc}</div></div>}
            <section className="card tight">
              {topic.questions.map((q, i) => (
                <Link key={q.id} to={`/study/${partId}/q/${encodeURIComponent(q.id)}`} className="list-row">
                  {seen[q.id] ? <CircleCheck size={24} {...ICON} color="#1B64DA" /> : <Circle size={24} {...ICON} color="#E5E8EB" />}
                  <span className="grow">
                    <span className="caption">{ui?.prefix}{i + 1} · {q.type}</span>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 15, lineHeight: 1.45 }}>{fill(q.q)}</span>
                    {ui?.koOpen && <span className="caption" style={{ display: 'block', marginTop: 2 }}>{fill(q.qKo)}</span>}
                  </span>
                  <ChevronRight size={20} {...ICON} color="#6B7684" />
                </Link>
              ))}
            </section>
          </>
        )}
      </main>
    </>
  );
}
