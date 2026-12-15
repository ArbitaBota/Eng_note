import { Link, useNavigate } from 'react-router-dom';
import { Settings, ChevronRight, Play, MessageSquareText, BookA, Zap, Clapperboard, FileCheck, Languages, Coffee } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { parts } from '../parts/registry';
import { findQuestion, useAllParts, useAllVocab, wordsOf } from '../content/loader';
import { dueCards, dueWords, todaySavedCount, todaySeenCount, useStore, wordStatus } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { ICON, TopBar } from '../components/ui';

const PART_ICONS: Record<string, LucideIcon> = {
  opic: MessageSquareText, grammar: BookA, verbs: Zap, conversation: Clapperboard, daily: Coffee, toeic: FileCheck,
};

export default function Home() {
  const nav = useNavigate();
  const fill = useFill();
  const { data } = useAllParts();
  const last = useStore((s) => s.last);
  const seen = useStore(todaySeenCount);
  const saved = useStore(todaySavedCount);
  const due = useStore((s) => dueCards(s).length + dueWords(s).length);
  const vocab = useAllVocab();
  const wordProgress = useStore((s) => s.words);
  // 홈의 '오픽 보카' 카드는 오픽 단어만 센다 (다른 파트 단어장은 파트 목록에서)
  const vocabTotal = vocab.data?.filter((v) => v.partId === 'opic').reduce((n, v) => n + wordsOf(v).length, 0) ?? 0;
  const vocabKnown = Object.entries(wordProgress).filter(([k, e]) => k.startsWith('opic:') && wordStatus(e) === 'known').length;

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
        <section className="card">
          {lastQ ? (
            <button className="resume" onClick={() => nav(`/study/${last!.partId}/q/${encodeURIComponent(lastQ.question.id)}`)}>
              <span className="icon-box"><Play size={20} {...ICON} fill="currentColor" /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="caption">이어하기 · {lastQ.topic.name}</span>
                <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {fill(lastQ.question.q)}
                </span>
              </span>
              <ChevronRight size={20} {...ICON} color="#6B7684" />
            </button>
          ) : (
            <button className="resume" onClick={() => nav('/study/opic')}>
              <span className="icon-box"><Play size={20} {...ICON} fill="currentColor" /></span>
              <span style={{ flex: 1 }}>
                <span className="caption">처음이시네요</span>
                <span style={{ display: 'block', fontWeight: 600 }}>오픽 첫 질문부터 시작하기</span>
              </span>
              <ChevronRight size={20} {...ICON} color="#6B7684" />
            </button>
          )}
        </section>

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
              <span style={{ display: 'block', fontWeight: 600 }}>오픽 보카</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                <span className="progress" style={{ flex: 1 }}><i style={{ width: `${(vocabKnown / vocabTotal) * 100}%` }} /></span>
                <span className="caption">외움 {vocabKnown} / {vocabTotal}</span>
              </span>
            </span>
            <ChevronRight size={20} {...ICON} color="#6B7684" />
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
                {p.enabled ? <ChevronRight size={20} {...ICON} color="#6B7684" /> : <span className="tag gray">준비 중</span>}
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
