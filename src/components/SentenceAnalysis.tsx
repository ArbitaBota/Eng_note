import { useState } from 'react';
import { Bookmark, BookmarkCheck, Sparkles, Lightbulb } from 'lucide-react';
import type { SentenceCard } from '../content/types';
import { DEFAULT_ROLES } from '../content/loader';
import { useFill } from '../lib/placeholders';
import { toggleSavedExpression, toggleSavedSentence, useStore } from '../lib/storage';
import { ICON, SpeakButton } from './ui';

const ROLE_ORDER = ['S', 'V', 'O', 'C', 'M', 'L'];

/** 공용 문장 분석: 역할 색 덩어리 · 설명 · 만능 표현 · 저장 */
export function SentenceAnalysis({ sid, card, roles = DEFAULT_ROLES }: { sid: string; card: SentenceCard; roles?: Record<string, string> }) {
  const fill = useFill();
  const [sel, setSel] = useState<number | null>(null);
  const savedS = useStore((s) => !!s.savedSentences[sid]);
  const savedX = useStore((s) => (card.x ? !!s.savedExpressions[card.x] : false));
  const roleName = (r: string) => roles[r] ?? DEFAULT_ROLES[r] ?? r;
  const selected = sel !== null ? card.c[sel] : null;
  const usedRoles = ROLE_ORDER.filter((r) => card.c.some(([, rc]) => rc === r));

  return (
    <div className="stack fade-in">
      <div className="card">
        <div className="caption" style={{ marginBottom: 12 }}>덩어리를 누르면 역할을 알려 줘요</div>
        <div className="chunks">
          {card.c.map(([text, role], i) => (
            <button
              key={i}
              className={`chunk role-${role}${sel === i ? ' sel' : ''}`}
              onClick={() => setSel(sel === i ? null : i)}
              aria-pressed={sel === i}
            >
              <span className="t">{fill(text)}</span>
              <span className="r">{roleName(role)}</span>
            </button>
          ))}
        </div>
        <div className="sub" style={{ marginTop: 16 }}>{fill(card.ko)}</div>

        <div className={`explain${selected ? ` role-${selected[1]}` : ''}`} style={{ marginTop: 16 }} aria-live="polite">
          {selected ? (
            <>
              <div className="role-name">{roleName(selected[1])} · {selected[1]}</div>
              <div className="chunk-text">{fill(selected[0])}</div>
            </>
          ) : (
            <div className="caption">주어는 '누가', 동사는 '한다·이다', 보어·목적어는 '무엇', 수식어는 '언제·어디서·어떻게'예요.</div>
          )}
        </div>

        <div className="legend" style={{ marginTop: 16 }}>
          {usedRoles.map((r) => (
            <span key={r} className={`role-${r}`}><i />{r} {roleName(r)}</span>
          ))}
        </div>
      </div>

      {card.n && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Lightbulb size={20} {...ICON} style={{ color: 'var(--accent-ink)' }} />
            <span className="h-section">포인트</span>
          </div>
          <div className="sub" style={{ color: 'var(--text)', lineHeight: 1.65 }}>{fill(card.n)}</div>
        </div>
      )}

      {card.x && (
        <div className="card">
          <span className="badge-x"><Sparkles size={14} {...ICON} />만능 표현</span>
          <div className="pattern">{fill(card.x)}</div>
          <div className="caption" style={{ marginTop: 4 }}>다른 주제에도 그대로 쓸 수 있는 패턴이에요.</div>
          <button className={`btn small ${savedX ? 'gray' : 'secondary'}`} style={{ marginTop: 14 }} onClick={() => toggleSavedExpression(card.x!)}>
            {savedX ? <BookmarkCheck size={20} {...ICON} /> : <Bookmark size={20} {...ICON} />}
            {savedX ? '표현 저장됨' : '표현 저장'}
          </button>
        </div>
      )}

      <div className="card" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <SpeakButton text={fill(card.en)} label="읽어주기" />
        <SpeakButton text={fill(card.en)} rate={0.75} label="천천히 듣기 (0.75배속)" slow />
        <button className={`btn ${savedS ? 'gray' : ''}`} style={{ flex: 1, height: 44, borderRadius: 12 }} onClick={() => toggleSavedSentence(sid)}>
          {savedS ? <BookmarkCheck size={20} {...ICON} /> : <Bookmark size={20} {...ICON} />}
          {savedS ? '저장됨 (복습 카드)' : '문장 저장'}
        </button>
      </div>
    </div>
  );
}
