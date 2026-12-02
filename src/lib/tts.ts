/**
 * 읽어주기. 앱 전체가 speak() 하나만 쓴다.
 * 나중에 mp3로 바꿀 때는 이 파일 안에서 speak()의 구현만 바꾸면 된다.
 */
import { getState } from './storage';

export const RATES = [0.75, 1, 1.25] as const;

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
export const ttsSupported = !!synth;

let voices: SpeechSynthesisVoice[] = [];
const voiceListeners = new Set<(v: SpeechSynthesisVoice[]) => void>();

function refreshVoices() {
  if (!synth) return;
  voices = synth.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en'));
  voiceListeners.forEach((l) => l(voices));
}
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
}

export const getEnglishVoices = () => voices;
export function onVoicesChanged(fn: (v: SpeechSynthesisVoice[]) => void) {
  voiceListeners.add(fn);
  return () => voiceListeners.delete(fn);
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const uri = getState().settings.voiceURI;
  if (uri) {
    const v = voices.find((x) => x.voiceURI === uri);
    if (v) return v;
  }
  const us = voices.filter((v) => v.lang.replace('_', '-') === 'en-US');
  return us.find((v) => v.localService) ?? us[0] ?? voices[0];
}

let token = 0;

/**
 * text 를 rate 속도로 읽는다. 다 읽으면 resolve(true), 중간에 stop()/다른 speak() 로 끊기면 resolve(false).
 */
export function speak(text: string, rate: number = getState().settings.rate): Promise<boolean> {
  if (!synth) return Promise.resolve(false);
  const my = ++token;
  synth.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'en-US';
    u.rate = rate;
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      resolve(ok && my === token);
    };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    // 일부 안드로이드 크롬은 cancel() 직후 speak() 가 무시되는 경우가 있어 살짝 늦춘다
    setTimeout(() => {
      if (my !== token) return finish(false);
      synth.speak(u);
    }, 60);
  });
}

export function stop() {
  token++;
  synth?.cancel();
}

/** 끊길 수 있는 대기 (구간 반복 간격 등) */
export function wait(ms: number): Promise<boolean> {
  const my = token;
  return new Promise((r) => setTimeout(() => r(my === token), ms));
}
