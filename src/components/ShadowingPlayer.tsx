import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Square, Mic, Repeat, Eye } from 'lucide-react';
import type { SentenceRef } from '../content/types';
import { useFill } from '../lib/placeholders';
import { useStore, setSettings, markSentencesSeen } from '../lib/storage';
import { RATES, speak, stop, wait } from '../lib/tts';
import { ICON, Segmented, Switch } from './ui';
import { LiveLegend, LiveLine, type LiveState } from './LiveLine';

/** 공용 쉐도잉 플레이어. 어떤 파트의 문장 목록이든 받는다. */
export function ShadowingPlayer({ sentences, startIndex = 0 }: { sentences: SentenceRef[]; startIndex?: number }) {
  const fill = useFill();
  const rate = useStore((s) => s.settings.rate);
  const [i, setI] = useState(Math.min(startIndex, Math.max(0, sentences.length - 1)));
  const [hideKo, setHideKo] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState<LiveState>(null);
  const runId = useRef(0);

  const cur = sentences[i];

  useEffect(() => () => stop(), []);
  useEffect(() => { if (cur) markSentencesSeen([cur.sid]); }, [cur]);

  // 문장/설정이 바뀌면 재생 중지
  useEffect(() => { halt(); }, [i, sentences]); // eslint-disable-line react-hooks/exhaustive-deps

  function halt() {
    runId.current++;
    stop();
    setPlaying(false);
    setLive(null);
  }

  async function play(loopOn = loop, r = rate) {
    if (!cur) return;
    const my = ++runId.current;
    setPlaying(true);
    do {
      setLive({ since: performance.now(), rate: r });
      const ok = await speak(fill(cur.card.en), r);
      if (my === runId.current) setLive('done');
      if (!ok || my !== runId.current) break;
      if (!loopOn) break;
      if (!(await wait(2000)) || my !== runId.current) break;
    } while (my === runId.current);
    if (my === runId.current) setPlaying(false);
  }

  if (!cur) return null;

  return (
    <div className="stack">
      <div className="card shadow-stage">
        <div className="counter">{i + 1} / {sentences.length}</div>
        <div className="en" aria-live="off"><LiveLine card={cur.card} live={live} /></div>
        <div style={{ display: 'flex', justifyContent: 'center', minHeight: 22 }}>{live && <LiveLegend card={cur.card} />}</div>
        <div className="ko">{hideKo ? '' : fill(cur.card.ko)}</div>
        <div className="play-row">
          <button className="round-btn" aria-label="이전 문장" disabled={i === 0} onClick={() => setI(i - 1)}>
            <ChevronLeft size={24} {...ICON} />
          </button>
          <button className="play-big" aria-label={playing ? '멈춤' : '재생'} onClick={() => (playing ? halt() : play())}>
            {playing ? <Square size={28} {...ICON} fill="currentColor" /> : <Play size={32} {...ICON} fill="currentColor" style={{ marginLeft: 4 }} />}
          </button>
          <button className="round-btn" aria-label="다음 문장" disabled={i >= sentences.length - 1} onClick={() => setI(i + 1)}>
            <ChevronRight size={24} {...ICON} />
          </button>
        </div>
      </div>

      <div className="card" style={{ paddingTop: 12, paddingBottom: 12 }}>
        <div className="setting-row">
          <span className="strong">속도</span>
          <div style={{ width: 200 }}>
            <Segmented
              label="속도"
              value={rate}
              options={RATES.map((r) => ({ value: r, label: `${r}×` }))}
              onChange={(r) => { setSettings({ rate: r }); if (playing) { halt(); play(loop, r); } }}
            />
          </div>
        </div>
        <div className="setting-row">
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Eye size={20} {...ICON} className="ico" /><span className="strong">해석 숨기기</span></span>
          <Switch label="해석 숨기기" on={hideKo} onChange={setHideKo} />
        </div>
        <div className="setting-row">
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Repeat size={20} {...ICON} className="ico" />
            <span><span className="strong">구간 반복</span><br /><span className="caption">같은 문장을 2초 간격으로 반복</span></span>
          </span>
          <Switch label="구간 반복" on={loop} onChange={(v) => { setLoop(v); if (playing) { halt(); if (v) play(true); } }} />
        </div>
        <div className="setting-row">
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Mic size={20} {...ICON} className="ico" /><span className="strong muted">내 목소리 녹음</span></span>
          <button className="btn small gray" disabled>준비 중</button>
        </div>
      </div>
    </div>
  );
}
