import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { resetProgress, setSettings, useStore } from '../lib/storage';
import { RATES, getEnglishVoices, onVoicesChanged, speak, ttsSupported } from '../lib/tts';
import { ICON, Segmented, TopBar } from '../components/ui';

export default function SettingsScreen() {
  const settings = useStore((s) => s.settings);
  const [voices, setVoices] = useState(getEnglishVoices());
  const [done, setDone] = useState(false);
  useEffect(() => {
    const off = onVoicesChanged((v) => setVoices([...v]));
    setVoices(getEnglishVoices());
    return () => { off(); };
  }, []);

  return (
    <>
      <TopBar back title="설정" />
      <main className="page no-tab stack">
        <div className="section-label">내 정보</div>
        <section className="card">
          <p className="caption" style={{ marginTop: 0 }}>
            문장 속 [NAME] · [CITY] · [SINGER] 자리에 화면에서만 바꿔서 보여 줘요. 원본 데이터는 그대로예요.
          </p>
          {([
            ['name', '이름 [NAME]', '예: Minji'],
            ['city', '사는 도시 [CITY]', '예: Seoul'],
            ['singer', '좋아하는 가수 [SINGER]', '예: IU'],
          ] as const).map(([key, label, ph]) => (
            <label key={key} className="field">
              <span className="label">{label}</span>
              <input className="input" value={settings[key]} placeholder={ph} autoComplete="off" onChange={(e) => setSettings({ [key]: e.target.value })} />
            </label>
          ))}
        </section>

        <div className="section-label">읽어주기</div>
        <section className="card">
          {!ttsSupported && <p className="sub">이 브라우저는 읽어주기를 지원하지 않아요.</p>}
          <label className="field">
            <span className="label">영어 음성</span>
            <select className="select" value={settings.voiceURI} onChange={(e) => setSettings({ voiceURI: e.target.value })}>
              <option value="">자동 (기본 en-US)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
              ))}
            </select>
          </label>
          <div className="field">
            <span className="label">기본 속도</span>
            <Segmented label="기본 속도" value={settings.rate} options={RATES.map((r) => ({ value: r, label: `${r}×` }))} onChange={(r) => setSettings({ rate: r })} />
          </div>
          <button className="btn secondary block" style={{ marginTop: 16 }} onClick={() => speak('Hi, this is how I sound. Nice to meet you.')}>
            음성 미리 듣기
          </button>
        </section>

        <div className="section-label">기록</div>
        <section className="card">
          <button
            className="btn gray block"
            onClick={() => {
              if (window.confirm('본 문제, 저장한 문장·표현, 복습 기록을 모두 지울까요? (내 정보와 음성 설정은 남아요)')) {
                resetProgress();
                setDone(true);
              }
            }}
          >
            <Trash2 size={20} {...ICON} />학습 기록 초기화
          </button>
          {done && <p className="caption" style={{ textAlign: 'center', marginBottom: 0 }}>초기화했어요.</p>}
        </section>
      </main>
    </>
  );
}
