import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Volume2, Square, Mic, ChevronLeft, ChevronRight, LayoutList, Eye, EyeOff } from 'lucide-react';
import { getPart } from '../parts/registry';
import { allQuestions, findQuestion, sentencesOf, usePart } from '../content/loader';
import { getState, markQuestionSeen, markSentencesSeen } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { speak, stop, wait } from '../lib/tts';
import { ErrorBox, ICON, Loading, SpeakButton, TopBar } from '../components/ui';
import { SentenceCardView } from '../components/SentenceCardView';

export default function QuestionScreen() {
  const { partId = '', qid = '' } = useParams();
  const nav = useNavigate();
  const fill = useFill();
  const { data, error } = usePart(partId);
  const ui = getPart(partId)?.ui;
  const [showKo, setShowKo] = useState(!!ui?.koOpen);
  const [reading, setReading] = useState<number | null>(null);
  const [since, setSince] = useState(0);
  const runId = useRef(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const found = data ? findQuestion(data, qid) : undefined;
  const sentences = useMemo(() => (found ? sentencesOf(partId, found.topic, found.question) : []), [found?.question, partId]); // eslint-disable-line react-hooks/exhaustive-deps

  const order = data ? allQuestions(data) : [];
  const pos = order.findIndex((o) => o.question.id === qid);
  const prev = pos > 0 ? order[pos - 1] : undefined;
  const next = pos >= 0 && pos < order.length - 1 ? order[pos + 1] : undefined;

  useEffect(() => {
    if (!found) return;
    markQuestionSeen(partId, found.question.id);
    markSentencesSeen(sentences.map((s) => s.sid));
    setShowKo(!!ui?.koOpen);
    window.scrollTo(0, 0);
  }, [found?.question.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { runId.current++; stop(); }, [qid]);

  async function readAll() {
    if (reading !== null) { runId.current++; stop(); setReading(null); return; }
    const my = ++runId.current;
    for (let i = 0; i < sentences.length; i++) {
      if (my !== runId.current) return;
      setReading(i);
      setSince(performance.now());
      cardRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const ok = await speak(fill(sentences[i].card.en));
      if (!ok || my !== runId.current) break;
      if (i < sentences.length - 1 && !(await wait(350))) break;
    }
    if (my === runId.current) setReading(null);
  }

  const go = (id: string) => nav(`/study/${partId}/q/${encodeURIComponent(id)}`, { replace: true });

  if (error) return <><TopBar back title="" /><ErrorBox message={error} /></>;
  if (!data) return <><TopBar back title="" /><Loading /></>;
  if (!found) return <><TopBar back title="" /><ErrorBox message={`질문을 찾을 수 없어요: ${qid}`} /></>;

  const { topic, question } = found;
  const frame = question.d ?? data.frames[question.type];
  const navWord = ui?.nav ?? '질문';

  return (
    <>
      <TopBar
        back={`/study/${partId}/t/${encodeURIComponent(topic.id)}`}
        title={topic.name}
        right={<>
          <span className="tb-right">{found.qIndex + 1} / {topic.questions.length}</span>
          <button className="icon-btn" aria-label="목록" onClick={() => nav(`/study/${partId}/t/${encodeURIComponent(topic.id)}`)}>
            <LayoutList size={24} {...ICON} />
          </button>
        </>}
      />
      <main className="page with-dock stack fade-in" key={question.id}>
        <section className="card">
          <div className="q-head">
            <span className="tag">{question.type}</span>
            <span style={{ flex: 1 }} />
            {ui?.speakQ !== false && <SpeakButton text={fill(question.q)} label="질문 듣기" />}
          </div>
          <p className="q-en">{fill(question.q)}</p>
          {ui?.koOpen ? <p className="q-ko">{fill(question.qKo)}</p> : (
            <>
              {showKo && <p className="q-ko fade-in">{fill(question.qKo)}</p>}
              <button className="text-btn" style={{ marginTop: 4 }} onClick={() => setShowKo(!showKo)} aria-expanded={showKo}>
                {showKo ? <EyeOff size={18} {...ICON} /> : <Eye size={18} {...ICON} />}
                {showKo ? '해석 숨기기' : '해석 보기'}
              </button>
            </>
          )}
        </section>

        {frame && (
          <div className="frame-box">
            <div className="label"><LayoutList size={16} {...ICON} />{ui?.frameLabel ?? '답변 뼈대'}{!ui?.koOpen && <span className="hint">· 이 순서대로 말하면 돼요</span>}</div>
            <div className="text">{frame}</div>
          </div>
        )}

        <div className="section-label" style={{ marginTop: 20 }}>{ui?.answer ?? '모범답변'} · {sentences.length}문장</div>
        {sentences.map((s, i) => (
          <SentenceCardView
            key={s.sid}
            ref={(el) => { cardRefs.current[i] = el; }}
            sid={s.sid}
            card={s.card}
            number={i + 1}
            live={reading === i ? { since, rate: getState().settings.rate } : null}
            onOpen={() => nav(`/sentence/${partId}/${encodeURIComponent(s.sid)}`)}
          />
        ))}

        <div className="nav-row">
          <button className="btn gray" disabled={!prev} onClick={() => prev && go(prev.question.id)}>
            <ChevronLeft size={20} {...ICON} />이전 {navWord}
          </button>
          <button className="btn gray" disabled={!next} onClick={() => next && go(next.question.id)}>
            다음 {navWord}<ChevronRight size={20} {...ICON} />
          </button>
        </div>
      </main>

      <div className="dock btn-row">
        <button className="btn" onClick={() => nav(`/shadow?part=${partId}&q=${encodeURIComponent(question.id)}`)}>
          <Mic size={20} {...ICON} />따라 말하기
        </button>
        <button className="btn secondary" style={{ flex: 0.7 }} onClick={readAll} aria-label={reading !== null ? '전체 듣기 멈춤' : '전체 듣기'}>
          {reading !== null ? <Square size={20} {...ICON} /> : <Volume2 size={20} {...ICON} />}
          {reading !== null ? `멈춤 ${reading + 1}/${sentences.length}` : '전체 듣기'}
        </button>
      </div>
    </>
  );
}
