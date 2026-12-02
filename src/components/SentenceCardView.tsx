import { forwardRef } from 'react';
import { Sparkles, Bookmark } from 'lucide-react';
import type { SentenceCard } from '../content/types';
import { useFill } from '../lib/placeholders';
import { useStore } from '../lib/storage';
import { ICON, SpeakButton } from './ui';

/** 공용 문장 카드: 영어 · 해석 · 읽어주기. 누르면 onOpen (문장 분석). */
export const SentenceCardView = forwardRef<HTMLDivElement, {
  sid: string;
  card: SentenceCard;
  number?: number;
  active?: boolean;
  hideKo?: boolean;
  onOpen?: () => void;
}>(function SentenceCardView({ sid, card, number, active, hideKo, onOpen }, ref) {
  const fill = useFill();
  const saved = useStore((s) => !!s.savedSentences[sid]);
  return (
    <div
      ref={ref}
      className={`s-card${active ? ' active' : ''}`}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen?.(); }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {number !== undefined && <div className="num">{number}</div>}
        <div className="en">{fill(card.en)}</div>
        {!hideKo && <div className="ko">{fill(card.ko)}</div>}
        {(card.x || saved) && (
          <div className="meta">
            {card.x && <span className="badge-x"><Sparkles size={14} {...ICON} />만능 표현</span>}
            {saved && <span className="tag gray"><Bookmark size={12} {...ICON} style={{ marginRight: 4 }} />저장됨</span>}
          </div>
        )}
      </div>
      <SpeakButton text={fill(card.en)} />
    </div>
  );
});
