import { useState } from 'react';
import { Star, ChevronDown } from 'lucide-react';
import type { VocabWord } from '../content/types';
import { useFill } from '../lib/placeholders';
import { toggleSavedWord, useStore, wordStatus } from '../lib/storage';
import { ICON, SpeakButton } from './ui';

const STATUS_LABEL = { new: '새 단어', learning: '학습 중', known: '외움' } as const;

/** 단어 상태 점 (회색 = 새 단어, 주황 = 학습 중, 파랑 = 외움) */
export function StatusDot({ wkey }: { wkey: string }) {
  const st = useStore((s) => wordStatus(s.words[wkey]));
  return <span className={`dot dot-${st}`} title={STATUS_LABEL[st]} aria-label={STATUS_LABEL[st]} />;
}

export function StarButton({ wkey }: { wkey: string }) {
  const on = useStore((s) => !!s.savedWords[wkey]);
  return (
    <button
      className={`icon-btn star${on ? ' on' : ''}`}
      aria-label={on ? '별표 해제' : '별표'}
      aria-pressed={on}
      onClick={(e) => { e.stopPropagation(); toggleSavedWord(wkey); }}
    >
      <Star size={20} {...ICON} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

/** 단어 목록 한 줄: 단어 · 품사 · 뜻 / 탭하면 예문 펼치기 */
export function WordRow({ wkey, word }: { wkey: string; word: VocabWord }) {
  const fill = useFill();
  const [open, setOpen] = useState(false);
  return (
    <div className="word-row">
      <div className="word-main" role="button" tabIndex={0} aria-expanded={open}
        onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(!open); }}>
        <StatusDot wkey={wkey} />
        <span className="grow">
          <span className="w">{word.w}</span><span className="pos">{word.pos}</span>
          <span className="ko">{word.ko}</span>
        </span>
        <ChevronDown size={20} {...ICON} color="#6B7684" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .15s', flexShrink: 0 }} />
      </div>
      <div className="word-actions">
        <SpeakButton text={word.w} label={`${word.w} 듣기`} />
        <StarButton wkey={wkey} />
      </div>
      {open && (
        <div className="word-ex fade-in">
          <div style={{ flex: 1 }}>
            <div className="en">{fill(word.ex)}</div>
            <div className="ko">{fill(word.exKo)}</div>
          </div>
          <SpeakButton text={fill(word.ex)} label="예문 듣기" />
        </div>
      )}
    </div>
  );
}

/** 단어 플래시카드. reverse = 뜻을 보고 영어를 떠올리기 */
export function WordFlashcard({ wkey, word, flipped, reverse, onFlip }: {
  wkey: string; word: VocabWord; flipped: boolean; reverse?: boolean; onFlip: () => void;
}) {
  const fill = useFill();
  const front = reverse ? (
    <div className="flash-ko">{word.ko}</div>
  ) : (
    <>
      <div className="flash-word">{word.w}</div>
      <div className="pos-tag">{word.pos}</div>
    </>
  );
  return (
    <div className="card flash word-flash fade-in" role="button" tabIndex={0} onClick={onFlip} aria-label="카드 뒤집기"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onFlip(); }}>
      <div className="flash-top">
        <StatusDot wkey={wkey} />
        <StarButton wkey={wkey} />
      </div>
      {front}
      {!reverse && <SpeakButton text={word.w} label={`${word.w} 듣기`} />}
      {flipped ? (
        <div className="flash-back fade-in">
          {reverse ? (
            <>
              <div className="flash-word">{word.w}</div>
              <div className="pos-tag">{word.pos}</div>
              <SpeakButton text={word.w} label={`${word.w} 듣기`} />
            </>
          ) : (
            <div className="flash-ko">{word.ko}</div>
          )}
          <div className="flash-ex" onClick={(e) => e.stopPropagation()}>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div className="en">{fill(word.ex)}</div>
              <div className="ko">{fill(word.exKo)}</div>
            </div>
            <SpeakButton text={fill(word.ex)} label="예문 듣기" />
          </div>
        </div>
      ) : (
        <div className="hint">탭해서 {reverse ? '영어' : '뜻'} 보기</div>
      )}
    </div>
  );
}
