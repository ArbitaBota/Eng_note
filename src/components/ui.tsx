import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Volume2, Square, LoaderCircle } from 'lucide-react';
import { speak, stop } from '../lib/tts';

export const ICON = { strokeWidth: 2, absoluteStrokeWidth: false } as const;

export function TopBar({ title, back, right, large }: { title?: ReactNode; back?: boolean | string; right?: ReactNode; large?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button
          className="icon-btn"
          aria-label="뒤로"
          onClick={() => (typeof back === 'string' ? nav(back) : window.history.length > 1 ? nav(-1) : nav('/'))}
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

/** 읽어주기 버튼 (44×44, 연파랑). 재생 중 다시 누르면 멈춤. */
export function SpeakButton({ text, rate, label = '읽어주기', slow }: { text: string; rate?: number; label?: string; slow?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (on) stop(); }, [on]);
  return (
    <button
      className={`speak-btn${on ? ' on' : ''}`}
      aria-label={on ? '멈춤' : label}
      onClick={async (e) => {
        e.stopPropagation();
        if (on) { stop(); setOn(false); return; }
        setOn(true);
        await speak(text, rate);
        setOn(false);
      }}
    >
      {on ? <Square size={18} {...ICON} /> : slow ? <span style={{ fontSize: 13, fontWeight: 700 }}>0.75</span> : <Volume2 size={20} {...ICON} />}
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

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="card" style={{ margin: 16 }}>
      <div className="h-section">콘텐츠를 불러오지 못했어요</div>
      <p className="sub">{message}</p>
      <p className="caption">data/ 폴더에 JSON 파일이 있는지 확인해 주세요.</p>
    </div>
  );
}

export function Empty({ icon, title, desc }: { icon: ReactNode; title: string; desc?: string }) {
  return (
    <div className="center-msg">
      <span className="icon-box gray" style={{ width: 56, height: 56, borderRadius: 16 }}>{icon}</span>
      <div className="h-section">{title}</div>
      {desc && <div className="sub">{desc}</div>}
    </div>
  );
}
