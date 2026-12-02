import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Bookmark, BookmarkCheck } from 'lucide-react';
import { collectExpressions, findQuestion, useAllParts } from '../content/loader';
import { toggleSavedExpression, useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';
import { SentenceCardView } from '../components/SentenceCardView';

export default function ExpressionDetail() {
  const [params] = useSearchParams();
  const pattern = params.get('p') ?? '';
  const nav = useNavigate();
  const fill = useFill();
  const { data, error } = useAllParts();
  const saved = useStore((s) => !!s.savedExpressions[pattern]);
  const expr = data ? collectExpressions(data).find((e) => e.pattern === pattern) : undefined;

  return (
    <>
      <TopBar back title="만능 표현" />
      <main className="page no-tab stack">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && (
          <section className="card">
            <span className="badge-x"><Sparkles size={14} {...ICON} />만능 표현</span>
            <div className="pattern" style={{ fontSize: 20 }}>{fill(pattern)}</div>
            <div className="caption" style={{ marginTop: 4 }}>
              {expr ? `${new Set(expr.uses.map((u) => u.topicId)).size}개 주제, ${expr.uses.length}개 문장에서 쓰였어요` : '쓰인 문장이 없어요'}
            </div>
            <button className={`btn small ${saved ? 'gray' : 'secondary'}`} style={{ marginTop: 14 }} onClick={() => toggleSavedExpression(pattern)}>
              {saved ? <BookmarkCheck size={20} {...ICON} /> : <Bookmark size={20} {...ICON} />}
              {saved ? '표현 저장됨' : '표현 저장'}
            </button>
          </section>
        )}
        {data && expr?.uses.map((s) => {
          const content = data.find((c) => c.partId === s.partId)!;
          const f = findQuestion(content, s.questionId);
          return (
            <div key={s.sid}>
              <div className="section-label" style={{ marginTop: 12 }}>{f?.topic.name} · {f?.question.type}</div>
              <SentenceCardView sid={s.sid} card={s.card} onOpen={() => nav(`/sentence/${s.partId}/${encodeURIComponent(s.sid)}`)} />
            </div>
          );
        })}
      </main>
    </>
  );
}
