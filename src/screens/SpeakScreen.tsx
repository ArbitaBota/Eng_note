import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Lightbulb, Mic, X } from 'lucide-react';
import { allQuestions, findQuestion, sentenceId, usePart } from '../content/loader';
import type { Question, SentenceCard } from '../content/types';
import { getState, gradeSpoken, markLast, markQuestionSeen, markSentencesSeen } from '../lib/storage';
import { stop } from '../lib/tts';
import { ErrorBox, ICON, Loading, SpeakButton, TopBar } from '../components/ui';
import { LiveLine, type LiveState } from '../components/LiveLine';

const PART = 'talk';

/**
 * 말문 트기: 우리말(상황)만 보고 먼저 말한 뒤 정답을 확인한다.
 *  떠올려 말하기 · 대화 = 카드 한 장씩 / 확인 문제 = 빈칸 고르기
 */
export default function SpeakScreen() {
  const { qid = '' } = useParams();
  const { data, error } = usePart(PART);
  const found = data ? findQuestion(data, qid) : undefined;

  useEffect(() => { if (found) markLast(PART, qid); window.scrollTo(0, 0); }, [qid, !!found]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <><TopBar back title="" /><ErrorBox message={error} /></>;
  if (!data) return <><TopBar back title="" /><Loading /></>;
  if (!found) return <><TopBar back title="" /><ErrorBox message={`연습을 찾을 수 없어요: ${qid}`} /></>;

  const order = allQuestions(data);
  const next = order[order.findIndex((o) => o.question.id === qid) + 1];
  const nextStep: NextStep | undefined = next && (next.topic.id === found.topic.id
    ? { to: `/study/${PART}/q/${next.question.id}`, label: `다음: ${next.question.type}` }
    : { to: `/study/${PART}/t/${next.topic.id}`, label: `다음 단원: ${next.topic.name}` });
  const back = `/study/${PART}/t/${found.topic.id}`;

  return found.question.quiz
    ? <QuizView key={qid} question={found.question} title={found.topic.name} back={back} next={nextStep} />
    : <SpeakView key={qid} question={found.question} title={found.topic.name} back={back} next={nextStep} />;
}

interface NextStep { to: string; label: string }
interface ViewProps { question: Question; title: string; back: string; next?: NextStep }

/* ---------- 떠올려 말하기 · 대화 ---------- */

/** 멈췄던 곳부터: 아직 한 번도 말해 보지 않은 첫 문장. 다 해 봤으면 처음부터 */
function startIndex(q: Question) {
  const { spoken } = getState();
  return Math.max(0, q.answer.findIndex((_, i) => !spoken[sentenceId(q.id, i)]));
}

function SpeakView({ question, title, back, next }: ViewProps) {
  const total = question.answer.length;
  // 남은 카드 순번. 막힌 카드는 맨 뒤에 한 번 더 붙는다
  const [queue, setQueue] = useState(() => question.answer.map((_, i) => i).slice(startIndex(question)));
  const [pos, setPos] = useState(0);
  const [retry, setRetry] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(0);

  const index = queue[pos];
  const card = index === undefined ? undefined : question.answer[index];
  const again = card ? queue.indexOf(index) < pos : false;

  function grade(known: boolean) {
    stop();
    const sid = sentenceId(question.id, index);
    // 다시 나온 카드는 연습일 뿐, 복습 날짜는 첫 결과로 정한다
    if (!again) {
      gradeSpoken(sid, known);
      markSentencesSeen([sid]);
      if (!known) { setQueue([...queue, index]); setRetry([...retry, index]); }
    }
    if (pos + 1 >= queue.length + (!again && !known ? 1 : 0)) markQuestionSeen(PART, question.id);
    setPos(pos + 1);
    setOpen(false);
    setHint(0);
    window.scrollTo(0, 0);
  }

  function restart() {
    setQueue(question.answer.map((_, i) => i));
    setPos(0);
    setRetry([]);
  }

  return (
    <>
      <TopBar back={back} title={title} right={card && <span className="tb-right">{again ? '한 번 더' : `${index + 1} / ${total}`}</span>} />
      <main className="page with-dock stack">
        <span className="progress" style={{ display: 'block' }}><i style={{ width: `${(pos / queue.length) * 100}%` }} /></span>
        {card ? (
          <Prompt key={`${index}-${pos}`} card={card} open={open} hint={hint} onHint={() => setHint(hint + 1)} />
        ) : (
          <Finished question={question} retry={retry} onRestart={restart} />
        )}
      </main>
      <div className="dock">
        {!card ? (next ? <Link className="btn block" to={next.to} replace>{next.label}</Link> : <Link className="btn block" to="/study/talk" replace>단원 목록으로</Link>)
          : open ? (
            <>
              <div className="btn-row">
                <button className="btn secondary" onClick={() => grade(false)}>막혔어</button>
                <button className="btn" onClick={() => grade(true)}>말했어</button>
              </div>
              <div className="caption" style={{ textAlign: 'center', marginTop: 8 }}>
                {again ? '한 번 더 말해 봤으면 충분해요' : '막혔어: 조금 뒤에 다시, 내일 또 나와요'}
              </div>
            </>
          ) : (
            <button className="btn block" onClick={() => setOpen(true)}>말했으면 정답 보기</button>
          )}
      </div>
    </>
  );
}

function Prompt({ card, open, hint, onHint }: { card: SentenceCard; open: boolean; hint: number; onHint: () => void }) {
  const [live, setLive] = useState<LiveState>(null);
  const [showPk, setShowPk] = useState(false);
  const first = card.c[0][0] + (card.c[1]?.[0].startsWith("'") ? card.c[1][0].split(' ')[0] : '');
  const speakProps = { onStart: (since: number, rate: number) => setLive({ since, rate }), onEnd: () => setLive('done') };
  return (
    <>
      {card.p && (
        <section className="card partner">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="caption">상대가 말해요</div>
            <p className="en">{card.p}</p>
            {showPk || open ? <p className="sub fade-in">{card.pk}</p>
              : <button className="text-btn" onClick={() => setShowPk(true)}>해석 보기</button>}
          </div>
          <SpeakButton text={card.p} label="상대 말 듣기" />
        </section>
      )}
      <section className="card speak-stage">
        <div className="sub">{card.s ?? '이렇게 대답해 보세요'}</div>
        <p className="say">{card.ko}</p>
        {!open && (
          <>
            {hint === 0 && <p className="caption">영어로 소리 내어 말해 보세요. 틀려도 괜찮아요.</p>}
            {hint > 0 && card.g && (
              <div className="fade-in">
                <div className="caption">영어는 이 순서로 말해요</div>
                <ol className="order">{card.g.map((g, i) => <li key={i}>{g}</li>)}</ol>
              </div>
            )}
            {hint > 1 && <p className="sub fade-in">첫마디는 <b>{first.replace(/[,.!?]$/, '')}</b></p>}
            {hint < 2 && (
              <button className="text-btn" onClick={onHint}>
                <Lightbulb size={18} {...ICON} />{hint === 0 ? '막히면 순서 힌트' : '첫마디 힌트'}
              </button>
            )}
          </>
        )}
        {open && (
          <div className="fade-in answer">
            <p className="en"><LiveLine card={card} live={live} /></p>
            <div className="speak-row">
              <SpeakButton text={card.en} label="정답 듣기" {...speakProps} />
              <SpeakButton text={card.en} rate={0.75} slow label="천천히 듣기" {...speakProps} />
              <span className="caption">듣고 한 번 더 따라 말해 보세요</span>
            </div>
            {card.a && (
              <div className="also">
                <div className="caption">이렇게 말해도 돼요</div>
                {card.a.map((a) => <p key={a}>{a}</p>)}
              </div>
            )}
            {card.n && <p className="sub">{card.n}</p>}
          </div>
        )}
      </section>
    </>
  );
}

function Finished({ question, retry, onRestart }: { question: Question; retry: number[]; onRestart: () => void }) {
  const nav = useNavigate();
  return (
    <section className="card fade-in">
      <h2 className="h-section">끝까지 말했어요</h2>
      <p className="sub" style={{ margin: '6px 0 0' }}>
        {retry.length ? `막힌 문장 ${retry.length}개는 내일 복습에 나와요.` : '오늘 말한 문장은 내일부터 복습에 나와요.'}
      </p>
      {retry.length > 0 && (
        <div className="also">{retry.map((i) => <p key={i}>{question.answer[i].en}</p>)}</div>
      )}
      <div className="btn-row" style={{ marginTop: 16 }}>
        <button className="btn secondary" onClick={() => nav(`/shadow?part=${PART}&q=${question.id}`)}><Mic size={20} {...ICON} />따라 말하기</button>
        <button className="btn secondary" onClick={onRestart}>처음부터 다시</button>
      </div>
    </section>
  );
}

/* ---------- 확인 문제 ---------- */

function QuizView({ question, title, back, next }: ViewProps) {
  const quiz = question.quiz!;
  const card = question.answer[0];
  const [pick, setPick] = useState<number | null>(null);
  const [live, setLive] = useState<LiveState>(null);
  const done = pick !== null;
  const [before, after] = question.q.split('___');

  function choose(i: number) {
    if (done) return;
    setPick(i);
    markQuestionSeen(PART, question.id);
    markSentencesSeen([sentenceId(question.id, 0)]);
  }

  return (
    <>
      <TopBar back={back} title={title} />
      <main className="page with-dock stack">
        <section className="card">
          <div className="sub">빈칸에 들어갈 말을 골라 보세요</div>
          <p className="q-en">
            {done
              ? <LiveLine card={card} live={live} />
              : <>{before}<span className="blank" role="img" aria-label="빈칸" />{after}</>}
          </p>
          <p className="q-ko">{question.qKo}</p>
          {done && (
            <div className="speak-row" style={{ marginTop: 12 }}>
              <SpeakButton text={card.en} label="문장 듣기" onStart={(since, rate) => setLive({ since, rate })} onEnd={() => setLive('done')} />
              <span className="caption">듣고 한 번 따라 말해 보세요</span>
            </div>
          )}
        </section>
        <div className="quiz-opts" role="group" aria-label="보기">
          {quiz.o.map((o, i) => (
            <button
              key={o}
              className={`quiz-opt${done && i === quiz.a ? ' ok' : ''}${done && i === pick && i !== quiz.a ? ' no' : ''}`}
              disabled={done}
              onClick={() => choose(i)}
            >
              <span className="n">{i + 1}</span>
              <span style={{ flex: 1 }}>{o}</span>
              {done && i === quiz.a && <><Check size={20} {...ICON} aria-hidden="true" /><span className="caption">정답</span></>}
              {done && i === pick && i !== quiz.a && <><X size={20} {...ICON} aria-hidden="true" /><span className="caption">내가 고른 답</span></>}
            </button>
          ))}
        </div>
        {done && (
          <section className="card learn fade-in" role="status">
            <h2 className="h-section">{pick === quiz.a ? '맞았어요' : `정답은 ${quiz.a + 1}번이에요`}</h2>
            {quiz.why.map((w) => <p key={w}>{w}</p>)}
          </section>
        )}
      </main>
      {done && (
        <div className="dock">
          {next ? <Link className="btn block" to={next.to} replace><span className="ellipsis">{next.label}</span></Link>
            : <Link className="btn block" to="/study/talk" replace>단원 목록으로</Link>}
        </div>
      )}
    </>
  );
}
