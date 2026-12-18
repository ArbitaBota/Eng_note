import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, AudioLines } from 'lucide-react';
import { findQuestion, findSentence, sentencesOf, useAllParts } from '../content/loader';
import type { SentenceRef } from '../content/types';
import { useStore } from '../lib/storage';
import { useFill } from '../lib/placeholders';
import { Empty, ErrorBox, ICON, Loading, Segmented, TopBar } from '../components/ui';
import { ShadowingPlayer } from '../components/ShadowingPlayer';

/**
 * 쉐도잉 화면.
 *  ?part=opic&q=<질문id>  → 그 질문의 답변 문장들
 *  ?src=saved             → 저장한 문장들
 *  (없으면)               → 마지막으로 본 질문, 없으면 첫 질문
 */
export default function Shadowing() {
  const [params, setParams] = useSearchParams();
  const { data, error } = useAllParts();
  const fill = useFill();
  const last = useStore((s) => s.last);
  const savedMap = useStore((s) => s.savedSentences);
  const src = params.get('src') === 'saved' ? 'saved' : 'question';

  const { sentences, title, link } = useMemo(() => {
    const empty = { sentences: [] as SentenceRef[], title: '', link: '' };
    if (!data) return empty;
    if (src === 'saved') {
      const list = Object.entries(savedMap).sort((a, b) => a[1] - b[1])
        .map(([sid]) => findSentence(data, sid)).filter(Boolean) as SentenceRef[];
      return { sentences: list, title: '저장한 문장', link: '' };
    }
    const partId = params.get('part') ?? last?.partId ?? data[0]?.partId;
    const qid = params.get('q') ?? last?.questionId;
    const content = data.find((c) => c.partId === partId) ?? data[0];
    if (!content) return empty;
    const f = (qid && findQuestion(content, qid)) || (content.topics[0]?.questions[0] && findQuestion(content, content.topics[0].questions[0].id));
    if (!f) return empty;
    return {
      sentences: sentencesOf(content.partId, f.topic, f.question),
      title: `${f.topic.name} · ${f.question.type}`,
      link: `/study/${content.partId}/q/${encodeURIComponent(f.question.id)}`,
    };
  }, [data, src, params, last, savedMap]);

  return (
    <>
      <TopBar large title="쉐도잉" />
      <main className="page stack">
        <p className="caption" style={{ margin: '0 2px 4px' }}>소리를 듣고 바로 따라 말하는 연습이에요. 읽는 동안 문장 덩어리에 색이 켜져요.</p>
        <Segmented
          label="문장 출처"
          value={src}
          options={[{ value: 'question', label: '학습 문장' }, { value: 'saved', label: '저장한 문장' }]}
          onChange={(v) => setParams(v === 'saved' ? { src: 'saved' } : {}, { replace: true })}
        />
        {error && <ErrorBox message={error} />}
        {!data && !error && <Loading />}
        {data && link && (
          <Link to={link} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px' }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="caption">{title}</span>
              <span style={{ display: 'block', fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {fill(findQuestionText(data, link))}
              </span>
            </span>
            <ChevronRight size={20} {...ICON} className="chev" />
          </Link>
        )}
        {data && sentences.length > 0 && <ShadowingPlayer key={title + sentences.map((s) => s.sid).join()} sentences={sentences} />}
        {data && !sentences.length && (
          <Empty icon={<AudioLines size={24} {...ICON} />} title={src === 'saved' ? '저장한 문장이 없어요' : '문장이 없어요'} desc={src === 'saved' ? '문장 분석 화면에서 [문장 저장]을 눌러 보세요.' : undefined} />
        )}
      </main>
    </>
  );
}

function findQuestionText(data: ReturnType<typeof useAllParts>['data'], link: string) {
  const qid = decodeURIComponent(link.split('/q/')[1] ?? '');
  for (const c of data ?? []) { const f = findQuestion(c, qid); if (f) return f.question.q; }
  return '';
}
