import { Link, useNavigate } from 'react-router-dom';
import { Settings, ChevronRight, Play, MessageSquareText, BookA, Zap, Clapperboard, FileCheck, Languages, Coffee, MessageCircle, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { parts } from '../parts/registry';
import { findQuestion, useAllParts, useAllVocab, wordsOf } from '../content/loader';
import { dueCards, dueWords, setSettings, todaySavedCount, todaySeenCount, useStore, wordStatus } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ICON, TopBar } from '../components/ui';

const PART_ICONS: Record<string, LucideIcon> = {
  talk: MessageCircle, opic: MessageSquareText, grammar: BookA, verbs: Zap, conversation: Clapperboard, daily: Coffee, toeic: FileCheck,
};

export default function Home() {
  const nav = useNavigate();
  const fill = useFill();
  const { data } = useAllParts();
  const last = useStore((s) => s.last);
  const seenQuestions = useStore((s) => s.seenQuestions);
  const seen = useStore(todaySeenCount);
  const saved = useStore(todaySavedCount);
  const due = useStore((s) => dueCards(s).length + dueWords(s).length);
  const vocab = useAllVocab();
  const introDone = useStore((s) => s.settings.introDone);
  const wordProgress = useStore((s) => s.words);
  // 홈의 '오픽 단어장' 카드는 오픽 단어만 센다 (다른 파트 단어장은 파트 목록에서)
  const vocabTotal = vocab.data?.filter((v) => v.partId === 'opic').reduce((n, v) => n + wordsOf(v).length, 0) ?? 0;
  const vocabKnown = Object.entries(wordProgress).filter(([k, e]) => k.startsWith('opic:') && wordStatus(e) === 'known').length;

  // 말문 트기: 아직 다 마치지 않은 첫 단원
  const talk = data?.find((c) => c.partId === 'talk')?.topics ?? [];
  const nextTalk = talk.find((t) => t.questions.some((q) => !seenQuestions[q.id]));

  const lastInfo = last && data?.find((c) => c.partId === last.partId);
  const lastQ = lastInfo ? findQuestion(lastInfo, last!.questionId) : undefined;

  return (
    <>
      <TopBar
        large
        title="영어 노트"
        right={
          <Link to="/settings" className="icon-btn" aria-label="설정">
            <Settings size={24} {...ICON} />
          </Link>
        }
      />
      <main className="page stack">
        {!introDone && (
          <section className="card intro-card fade-in" aria-label="처음 쓰는 분께">
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <h2 className="h-section" style={{ flex: 1 }}>처음이라면 이것만 알아 두세요</h2>
              <button className="icon-btn" aria-label="안내 닫기" onClick={() => setSettings({ introDone: true })} style={{ margin: '-10px -10px -10px 0' }}>
                <X size={20} {...ICON} />
              </button>
            </div>
            <dl>
              <div><dt>따라 말하기</dt><dd>원어민 소리를 듣고 바로 소리 내어 따라 해요. 읽는 동안 문장 덩어리에 색이 켜져요.</dd></div>
              <div><dt>덩어리 색</dt><dd>파랑은 주어, 주황은 동사, 초록은 보어예요. 영어 어순을 눈으로 익혀요.</dd></div>
              <div><dt>만능 표현</dt><dd>다른 주제에도 그대로 쓸 수 있는 문장 틀이에요.</dd></div>
              <div><dt>답변 뼈대</dt><dd>오픽 답변을 말하는 순서예요. 이 순서대로 말하면 돼요.</dd></div>
            </dl>
            <button className="btn secondary block" style={{ marginTop: 16 }} onClick={() => setSettings({ introDone: true })}>알겠어요</button>
          </section>
        )}
        <section className="card">
          {lastQ ? (
            <button className="resume" onClick={() => nav(`/study/${last!.partId}/q/${encodeURIComponent(lastQ.question.id)}`)}>
              <span className="icon-box accent"><Play size={20} {...ICON} fill="currentColor" /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="caption">이어하기 · {lastQ.topic.name}</span>
                <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {fill(lastQ.question.q)}
                </span>
              </span>
              <ChevronRight size={20} {...ICON} className="chev" />
            </button>
          ) : (
            <button className="resume" onClick={() => nav('/study/opic')}>
              <span className="icon-box accent"><Play size={20} {...ICON} fill="currentColor" /></span>
              <span style={{ flex: 1 }}>
                <span className="caption">시작하기</span>
                <span style={{ display: 'block', fontWeight: 600 }}>오픽 첫 질문부터 듣고 따라 말하기</span>
              </span>
              <ChevronRight size={20} {...ICON} className="chev" />
            </button>
          )}
        </section>

        {nextTalk && (
          <Link to={`/study/talk/t/${nextTalk.id}`} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px' }}>
            <span className="icon-box accent"><MessageCircle size={20} {...ICON} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="caption">말문 트기 · {talk.indexOf(nextTalk) + 1} / {talk.length}단원</span>
              <span style={{ display: 'block', fontWeight: 600 }}>{nextTalk.name}</span>
            </span>
            <ChevronRight size={20} {...ICON} className="chev" />
          </Link>
        )}

        <section className="card">
          <h2 className="h-section">오늘 기록</h2>
          <div className="stat-grid">
            <div className="stat"><div className="v">{seen}</div><div className="k">본 문장</div></div>
            <div className="stat"><div className="v">{saved}</div><div className="k">저장한 표현</div></div>
            <Link to="/review" className="stat link"><div className="v">{due}</div><div className="k">복습할 카드</div></Link>
          </div>
        </section>

        {vocabTotal > 0 && (
          <Link to="/study/opic?view=vocab" className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px' }}>
            <span className="icon-box"><Languages size={20} {...ICON} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 600 }}>오픽 단어장</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                <span className="progress" style={{ flex: 1 }}><i style={{ width: `${(vocabKnown / vocabTotal) * 100}%` }} /></span>
                <span className="caption">외움 {vocabKnown} / {vocabTotal}</span>
              </span>
            </span>
            <ChevronRight size={20} {...ICON} className="chev" />
          </Link>
        )}

        <div className="section-label">파트</div>
        <section className="card tight">
          {parts.map((p) => {
            const Icon = PART_ICONS[p.id] ?? BookA;
            const inner = (
              <>
                <span className={`icon-box${p.enabled ? '' : ' gray'}`}><Icon size={20} {...ICON} /></span>
                <span className="grow">
                  <span className="title" style={{ display: 'block' }}>{p.name}</span>
                  <span className="caption">{p.description}</span>
                </span>
                {p.enabled ? <ChevronRight size={20} {...ICON} className="chev" /> : <span className="tag gray">준비 중</span>}
              </>
            );
            return p.enabled ? (
              <Link key={p.id} to={`/study/${p.id}`} className="list-row">{inner}</Link>
            ) : (
              <div key={p.id} className="list-row disabled" aria-disabled="true">{inner}</div>
            );
          })}
        </section>
      </main>
    </>
  );
}
