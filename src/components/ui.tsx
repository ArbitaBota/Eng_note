import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, type NavigateFunction } from 'react-router-dom';
import { ChevronLeft, Volume2, Square, LoaderCircle, RotateCw } from 'lucide-react';
import { getState } from '../lib/storage';
import { speak, stop } from '../lib/tts';

/** 앱 안에서 이전 화면이 있는지 (라우터가 history.state.idx 에 순번을 적어 둔다) */
export const canGoBack = () => ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

/** 이전 화면으로. 이전 화면이 없으면(앱을 바로 이 화면에서 열었을 때) fallback 으로 */
export function goBack(nav: NavigateFunction, fallback = '/') {
  if (canGoBack()) nav(-1);
  else nav(fallback, { replace: true });
}

export const ICON = { strokeWidth: 2, absoluteStrokeWidth: false } as const;

export function TopBar({ title, back, right, large }: { title?: ReactNode; back?: boolean | string; right?: ReactNode; large?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button
          className="icon-btn"
          aria-label="뒤로"
          onClick={() => goBack(nav, typeof back === 'string' ? back : '/')}
        >
          <ChevronLeft size={24} {...ICON} />
        </button>
      )}
      <div className={`tb-title${large ? ' large' : ''}`} style={back ? undefined : { paddingLeft: 8 }}>
        {title}
      </div>
      {right}
    </header>
  );
}

export function Segmented<T extends string | number>({
  options, value, onChange, label,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="segment" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-checked={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch${on ? ' on' : ''}`} onClick={() => onChange(!on)} />;
}

/**
 * 읽어주기 버튼 (44×44). 재생 중 다시 누르면 멈춤.
 * onStart(시작 시각, 속도) / onEnd 로 문장 카드가 자막처럼 색을 켤 수 있다.
 */
export function SpeakButton({ text, rate, label = '읽어주기', slow, onStart, onEnd }: {
  text: string; rate?: number; label?: string; slow?: boolean;
  onStart?: (since: number, rate: number) => void; onEnd?: () => void;
}) {
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (on) stop(); }, [on]);
  return (
    <button
      className={`speak-btn${on ? ' on' : ''}`}
      aria-label={on ? '멈춤' : label}
      onClick={async (e) => {
        e.stopPropagation();
        if (on) { stop(); setOn(false); onEnd?.(); return; }
        setOn(true);
        const r = rate ?? getState().settings.rate;
        onStart?.(performance.now(), r);
        await speak(text, r);
        setOn(false);
        onEnd?.();
      }}
    >
      {on ? <Square size={18} {...ICON} /> : slow ? <span>0.75×</span> : <Volume2 size={20} {...ICON} />}
    </button>
  );
}

export function Loading() {
  return (
    <div className="center-msg">
      <LoaderCircle size={24} {...ICON} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
      <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
    </div>
  );
}

/** 내용을 못 불러왔을 때. 쉬운 말 + 다시 시도 */
export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="card center-msg" role="alert" style={{ margin: '16px 0' }}>
      <div className="h-section">내용을 불러오지 못했어요</div>
      <p className="sub" style={{ margin: '6px 0 0' }}>인터넷 연결을 확인하고 다시 시도해 주세요.</p>
      <details style={{ marginTop: 8 }}>
        <summary className="caption" style={{ cursor: 'pointer' }}>자세한 내용</summary>
        <p className="caption" style={{ wordBreak: 'break-all' }}>{message}</p>
      </details>
      <div className="actions">
        <button className="btn" onClick={() => window.location.reload()}>
          <RotateCw size={20} {...ICON} />다시 시도
        </button>
      </div>
    </div>
  );
}

export function Empty({ icon, title, desc, children }: { icon: ReactNode; title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="center-msg">
      <span className="icon-box gray" style={{ width: 56, height: 56, borderRadius: 16 }}>{icon}</span>
      <div className="h-section">{title}</div>
      {desc && <div className="sub">{desc}</div>}
      {children && <div className="actions">{children}</div>}
    </div>
  );
}
