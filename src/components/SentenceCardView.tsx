import { forwardRef, useState } from 'react';
import { Sparkles, Bookmark } from 'lucide-react';
import type { SentenceCard } from '../content/types';
import { useFill } from '../lib/placeholders';
import { useStore } from '../lib/storage';
import { ICON, SpeakButton } from './ui';
import { LiveLegend, LiveLine, type LiveState } from './LiveLine';

/**
 * 공용 문장 카드: 영어 · 해석 · 읽어주기. 누르면 onOpen (문장 분석).
 * 읽는 동안(전체 읽기의 live 또는 카드의 스피커)엔 덩어리 색이 자막처럼 켜진다.
 */
export const SentenceCardView = forwardRef<HTMLDivElement, {
  sid: string;
  card: SentenceCard;
  number?: number;
  /** 바깥(전체 읽기)에서 지금 이 문장을 읽는 중일 때 */
  live?: LiveState;
  hideKo?: boolean;
  onOpen?: () => void;
}>(function SentenceCardView({ sid, card, number, live = null, hideKo, onOpen }, ref) {
  const fill = useFill();
  const saved = useStore((s) => !!s.savedSentences[sid]);
  const [own, setOwn] = useState<LiveState>(null);
  const state = live ?? own;
  const active = !!state && state !== 'done';
  return (
    <div
      ref={ref}
      className={`s-card${active ? ' active' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${number !== undefined ? `${number}번 문장, ` : ''}문장 분석 열기`}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen?.(); }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {number !== undefined && <div className="num">{number}{active ? ' · 듣는 중' : ''}</div>}
        <div className="en"><LiveLine card={card} live={state} /></div>
        {!hideKo && <div className="ko">{fill(card.ko)}</div>}
        {active && <LiveLegend card={card} />}
        {(card.x || saved) && (
          <div className="meta">
            {card.x && <span className="badge-x"><Sparkles size={14} {...ICON} />만능 표현</span>}
            {saved && <span className="tag gray"><Bookmark size={12} {...ICON} style={{ marginRight: 4 }} />저장됨</span>}
          </div>
        )}
      </div>
      <SpeakButton
        text={fill(card.en)}
        label="이 문장 듣기"
        onStart={(since, rate) => setOwn({ since, rate })}
        onEnd={() => setOwn(null)}
      />
    </div>
  );
});
