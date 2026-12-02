import { Link, useParams } from 'react-router-dom';
import { ChevronRight, CircleCheck, Circle } from 'lucide-react';
import { usePart } from '../content/loader';
import { useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';

export default function TopicDetail() {
  const { partId = '', topicId = '' } = useParams();
  const { data, error } = usePart(partId);
  const seen = useStore((s) => s.seenQuestions);
  const fill = useFill();
  const topic = data?.topics.find((t) => t.id === topicId);

  return (
    <>
      <TopBar back={`/study/${partId}`} title={topic?.name ?? ''} />
      <main className="page no-tab">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {topic && (
          <>
            <h1 className="h-title">{topic.name}<div className="caption">{topic.category} · {topic.questions.length}문제</div></h1>
            <section className="card tight">
              {topic.questions.map((q, i) => (
                <Link key={q.id} to={`/study/${partId}/q/${encodeURIComponent(q.id)}`} className="list-row">
                  {seen[q.id] ? <CircleCheck size={24} {...ICON} color="#1B64DA" /> : <Circle size={24} {...ICON} color="#E5E8EB" />}
                  <span className="grow">
                    <span className="caption">Q{i + 1} · {q.type}</span>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 15, lineHeight: 1.45 }}>{fill(q.q)}</span>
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
