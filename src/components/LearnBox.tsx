import type { Learn } from '../content/types';
import { SpeakButton } from './ui';

/** 단원 설명: 왜 그렇게 말하는지 + 틀린 문장과 맞는 문장 비교 */
export function LearnBox({ learn }: { learn: Learn }) {
  return (
    <section className="card learn" aria-label="단원 설명">
      {learn.why.map((w) => <p key={w}>{w}</p>)}
      <div className="learn-pair">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="wrong"><span className="caption">틀려요</span><s>{learn.bad}</s></div>
          <div className="right"><span className="caption">맞아요</span><b>{learn.good}</b></div>
        </div>
        <SpeakButton text={learn.good} label="맞는 문장 듣기" />
      </div>
      <p className="sub">{learn.trap}</p>
    </section>
  );
}
