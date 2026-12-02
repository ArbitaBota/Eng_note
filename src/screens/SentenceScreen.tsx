import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { findQuestion, parseSid, sentenceId, usePart } from '../content/loader';
import { markSentencesSeen } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ErrorBox, ICON, Loading, TopBar } from '../components/ui';
import { SentenceAnalysis } from '../components/SentenceAnalysis';

export default function SentenceScreen() {
  const { partId = '', sid = '' } = useParams();
  const nav = useNavigate();
  const fill = useFill();
  const { data, error } = usePart(partId);
  const { questionId, index } = parseSid(sid);
  const found = data ? findQuestion(data, questionId) : undefined;
  const card = found?.question.answer[index];

  useEffect(() => { if (card) { markSentencesSeen([sid]); window.scrollTo(0, 0); } }, [sid, !!card]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <><TopBar back title="" /><ErrorBox message={error} /></>;
  if (!data) return <><TopBar back title="" /><Loading /></>;
  if (!found || !card) return <><TopBar back title="" /><ErrorBox message={`문장을 찾을 수 없어요: ${sid}`} /></>;

  const total = found.question.answer.length;
  const go = (i: number) => nav(`/sentence/${partId}/${encodeURIComponent(sentenceId(questionId, i))}`, { replace: true });

  return (
    <>
      <TopBar back title={`문장 분석 · ${index + 1}/${total}`} />
      <main className="page no-tab">
        <h1 className="h-title" style={{ fontSize: 20 }}>{fill(card.en)}</h1>
        <SentenceAnalysis key={sid} sid={sid} card={card} roles={data.roles} />
        <div className="nav-row">
          <button className="btn gray" disabled={index === 0} onClick={() => go(index - 1)}>
            <ChevronLeft size={20} {...ICON} />이전 문장
          </button>
          <button className="btn gray" disabled={index >= total - 1} onClick={() => go(index + 1)}>
            다음 문장<ChevronRight size={20} {...ICON} />
          </button>
        </div>
      </main>
    </>
  );
}
