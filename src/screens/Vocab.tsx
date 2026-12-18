import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, Layers, Sparkles, PartyPopper, BookOpenCheck } from 'lucide-react';
import { useVocab, wordsOf } from '../content/loader';
import { getPart } from '../parts/registry';
import type { PartVocab, WordRef } from '../content/types';
import { dueWords, getState, gradeWord, today, useStore, wordStatus } from '../lib/storage';
import { Empty, ErrorBox, ICON, Loading, Segmented, TopBar } from '../components/ui';
import { WordFlashcard, WordRow } from '../components/WordViews';

const NEW_BATCH = 20;

function useCounts(refs: WordRef[]) {
  const words = useStore((s) => s.words);
  return useMemo(() => {
    let known = 0, learning = 0;
    for (const r of refs) {
      const st = wordStatus(words[r.key]);
      if (st === 'known') known++;
      else if (st === 'learning') learning++;
    }
    return { known, learning, fresh: refs.length - known - learning, total: refs.length };
  }, [refs, words]);
}

/** 학습 → 파트 → [단어장] 탭 내용 (실생활 회화는 탭 없이 이 화면) */
export function VocabHome({ partId }: { partId: string }) {
  const nav = useNavigate();
  const { data, error } = useVocab(partId);
  const all = useMemo(() => (data ? wordsOf(data) : []), [data]);
  const counts = useCounts(all);
  const due = useStore((s) => dueWords(s).filter((k) => k.startsWith(`${partId}:`)).length);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;

  return (
    <div className="stack">
      <section className="card">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <h2 className="h-section">{partId === 'opic' ? '오픽 단어장' : getPart(partId)?.name ?? '단어장'}</h2>
          <span className="caption">{counts.total}단어</span>
        </div>
        <div className="progress" style={{ marginTop: 12 }}>
          <i style={{ width: `${(counts.known / Math.max(1, counts.total)) * 100}%` }} />
        </div>
        <div className="stat-row">
          <span><i className="dot dot-known" />외움 {counts.known}</span>
          <span><i className="dot dot-learning" />학습 중 {counts.learning}</span>
          <span><i className="dot dot-new" />새 단어 {counts.fresh}</span>
        </div>
        <div className="btn-row" style={{ marginTop: 16 }}>
          {due ? (
            <button className="btn" onClick={() => nav(`/vocab/${partId}/cards?mode=due`)}>
              <Layers size={20} {...ICON} />복습 {due}개
            </button>
          ) : (
            <span className="btn gray" role="status" style={{ cursor: 'default', fontWeight: 600 }}>
              <Layers size={20} {...ICON} />오늘 복습 끝
            </span>
          )}
          <button className={`btn ${due ? 'secondary' : ''}`} disabled={!counts.fresh} onClick={() => nav(`/vocab/${partId}/cards?mode=new`)}>
            <Sparkles size={20} {...ICON} />새 단어 {Math.min(NEW_BATCH, counts.fresh)}개
          </button>
        </div>
      </section>

      <div className="section-label">주제별</div>
      <section className="card tight">
        {data.groups.map((g) => <GroupRow key={g.id} partId={partId} vocab={data} groupId={g.id} />)}
      </section>
    </div>
  );
}

function GroupRow({ partId, vocab, groupId }: { partId: string; vocab: PartVocab; groupId: string }) {
  const g = vocab.groups.find((x) => x.id === groupId)!;
  const refs = useMemo(() => wordsOf(vocab, groupId), [vocab, groupId]);
  const c = useCounts(refs);
  return (
    <Link to={`/vocab/${partId}/g/${groupId}`} className="list-row">
      <span className="grow">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="title">{g.name}</span>
          <span className="caption" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.desc}</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <span className="progress" style={{ flex: 1 }}><i style={{ width: `${(c.known / Math.max(1, c.total)) * 100}%` }} /></span>
          <span className="caption" style={{ minWidth: 72, textAlign: 'right' }}>{c.known} / {c.total}단어</span>
        </span>
      </span>
      <ChevronRight size={20} {...ICON} className="chev" />
    </Link>
  );
}

/** 그룹 단어 목록 */
export function VocabGroupScreen() {
  const { partId = '', groupId = '' } = useParams();
  const nav = useNavigate();
  const { data, error } = useVocab(partId);
  const words = useStore((s) => s.words);
  const saved = useStore((s) => s.savedWords);
  const [filter, setFilter] = useState<'all' | 'todo' | 'known' | 'star'>('all');
  const g = data?.groups.find((x) => x.id === groupId);
  const refs = useMemo(() => (data ? wordsOf(data, groupId) : []), [data, groupId]);
  const c = useCounts(refs);
  const shown = refs.filter((r) => {
    const st = wordStatus(words[r.key]);
    if (filter === 'todo') return st !== 'known';
    if (filter === 'known') return st === 'known';
    if (filter === 'star') return !!saved[r.key];
    return true;
  });

  return (
    <>
      <TopBar back={`/study/${partId}?view=vocab`} title={g?.name ?? ''} />
      <main className="page no-tab">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {g && (
          <div className="stack">
            <section className="card">
              <div className="caption">{g.desc}</div>
              <div className="stat-row" style={{ marginTop: 6 }}>
                <span><i className="dot dot-known" />외움 {c.known}</span>
                <span><i className="dot dot-learning" />학습 중 {c.learning}</span>
                <span><i className="dot dot-new" />새 단어 {c.fresh}</span>
              </div>
              <button className="btn block" style={{ marginTop: 16 }} onClick={() => nav(`/vocab/${partId}/cards?g=${groupId}`)}>
                <BookOpenCheck size={20} {...ICON} />카드로 외우기
              </button>
            </section>
            <div className="chips" role="tablist" style={{ paddingBottom: 0 }}>
              {([['all', `전체 ${c.total}`], ['todo', `외울 단어 ${c.total - c.known}`], ['known', `외운 단어 ${c.known}`], ['star', '별표']] as const).map(([k, label]) => (
                <button key={k} role="tab" aria-selected={filter === k} className={`chip${filter === k ? ' on' : ''}`} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
            <section className="card tight">
              {shown.map((r) => <WordRow key={r.key} wkey={r.key} word={r.word} />)}
              {!shown.length && <div className="list-row caption">해당하는 단어가 없어요.</div>}
            </section>
          </div>
        )}
      </main>
    </>
  );
}

/**
 * 단어 카드 외우기
 *  ?g=<그룹id>   그 그룹에서 아직 못 외운 단어 (다 외웠으면 전체 다시)
 *  ?mode=due     오늘 복습할 단어
 *  ?mode=new     새 단어 20개
 *  ?mode=saved   별표한 단어
 */
export function VocabCardsScreen() {
  const { partId = '' } = useParams();
  const [params] = useSearchParams();
  const { data, error } = useVocab(partId);
  const groupId = params.get('g') ?? undefined;
  const mode = params.get('mode') ?? 'group';

  return (
    <>
      <TopBar back title={titleFor(mode, data?.groups.find((g) => g.id === groupId)?.name)} />
      <main className="page no-tab">
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && <CardSession key={`${mode}-${groupId}`} vocab={data} mode={mode} groupId={groupId} />}
      </main>
    </>
  );
}

const titleFor = (mode: string, groupName?: string) =>
  mode === 'due' ? '단어 복습' : mode === 'new' ? '새 단어' : mode === 'saved' ? '별표 단어' : groupName ?? '단어 카드';

function buildQueue(vocab: PartVocab, mode: string, groupId?: string): WordRef[] {
  const s = getState();
  const t = today();
  const all = wordsOf(vocab, mode === 'group' ? groupId : undefined);
  if (mode === 'due') return all.filter((r) => s.words[r.key] && s.words[r.key].due <= t);
  if (mode === 'new') return all.filter((r) => !s.words[r.key]).slice(0, NEW_BATCH);
  if (mode === 'saved') return all.filter((r) => s.savedWords[r.key]);
  const todo = all.filter((r) => { const e = s.words[r.key]; return !e || e.due <= t || e.interval < 1; });
  return todo.length ? todo : all;
}

function CardSession({ vocab, mode, groupId }: { vocab: PartVocab; mode: string; groupId?: string }) {
  const [queue, setQueue] = useState(() => buildQueue(vocab, mode, groupId));
  const [total] = useState(queue.length);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(() => {
    try { return localStorage.getItem('engnote:vocabReverse') === '1'; } catch { return false; }
  });
  const [stats, setStats] = useState({ known: 0, unknown: 0 });
  const [requeued] = useState(() => new Set<string>());
  const cur = queue[pos];

  function grade(known: boolean) {
    gradeWord(cur.key, known);
    setStats((s) => (known ? { ...s, known: s.known + 1 } : { ...s, unknown: s.unknown + 1 }));
    // 몰랐던 단어는 이번 세션 끝에 한 번 더
    if (!known && !requeued.has(cur.key)) {
      requeued.add(cur.key);
      setQueue((q) => [...q, cur]);
    }
    setFlipped(false);
    setPos(pos + 1);
  }

  if (!total) {
    return <Empty icon={<Layers size={24} {...ICON} />} title={mode === 'due' ? '오늘 복습할 단어가 없어요' : mode === 'saved' ? '별표한 단어가 없어요' : '외울 단어가 없어요'} desc={mode === 'saved' ? '단어 옆 별을 누르면 여기 모여요.' : undefined} />;
  }
  if (!cur) {
    return (
      <div className="card center-msg">
        <span className="icon-box" style={{ width: 56, height: 56, borderRadius: 16 }}><PartyPopper size={24} {...ICON} /></span>
        <div className="h-section">다 했어요!</div>
        <div className="sub">알았어 {stats.known} · 몰랐어 {stats.unknown}</div>
        <div className="caption" style={{ marginTop: 4 }}>몰랐던 단어는 내일 복습에 다시 나와요.</div>
        <Link to={`/study/${vocab.partId}?view=vocab`} className="btn secondary block" style={{ marginTop: 24 }}>단어장으로</Link>
      </div>
    );
  }

  return (
    <div className="stack">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="progress" style={{ flex: 1 }}><i style={{ width: `${(pos / queue.length) * 100}%` }} /></span>
        <span className="caption">{Math.min(pos + 1, queue.length)} / {queue.length}</span>
      </div>
      <Segmented
        label="카드 방향"
        value={reverse ? 'ko' : 'en'}
        options={[{ value: 'en', label: '영어 → 뜻' }, { value: 'ko', label: '뜻 → 영어' }]}
        onChange={(v) => {
          setReverse(v === 'ko');
          setFlipped(false);
          try { localStorage.setItem('engnote:vocabReverse', v === 'ko' ? '1' : '0'); } catch { /* 무시 */ }
        }}
      />
      <WordFlashcard key={`${cur.key}-${pos}`} wkey={cur.key} word={cur.word} flipped={flipped} reverse={reverse} onFlip={() => setFlipped(true)} />
      {flipped ? (
        <div className="btn-row">
          <button className="btn secondary" onClick={() => grade(false)}>몰랐어</button>
          <button className="btn" onClick={() => grade(true)}>알았어</button>
        </div>
      ) : (
        <button className="btn block" onClick={() => setFlipped(true)}>정답 보기</button>
      )}
      <div className="caption" style={{ textAlign: 'center' }}>몰랐어: 내일 다시 나와요 · 알았어: 다음 복습이 점점 뒤로 미뤄져요</div>
    </div>
  );
}
