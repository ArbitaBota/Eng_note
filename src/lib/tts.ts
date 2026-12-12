/**
 * 읽어주기. 앱 전체가 speak() 하나만 쓴다.
 * - 웹(PWA): 브라우저 Web Speech API (speechSynthesis)
 * - 안드로이드 APK: 기기 기본 TTS (안드로이드 WebView 에는 speechSynthesis 가 없음)
 * 나중에 mp3로 바꿀 때는 이 파일 안에서 speak()의 구현만 바꾸면 된다.
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { getState } from './storage';

export const RATES = [0.75, 1, 1.25] as const;

export interface VoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

const native = Capacitor.isNativePlatform();
const synth = !native && typeof window !== 'undefined' ? window.speechSynthesis : undefined;
export const ttsSupported = native || !!synth;

const isEnglish = (lang: string) => lang.replace('_', '-').toLowerCase().startsWith('en');

/** 네이티브 플러그인은 voice 를 "전체 목록의 순번"으로 받아서 전체 목록도 들고 있는다 */
let allNativeVoices: VoiceInfo[] = [];
let voices: VoiceInfo[] = [];
const voiceListeners = new Set<(v: VoiceInfo[]) => void>();

function setVoices(list: VoiceInfo[]) {
  voices = list.filter((v) => isEnglish(v.lang));
  voiceListeners.forEach((l) => l(voices));
}

if (native) {
  TextToSpeech.getSupportedVoices()
    .then(({ voices: v }) => {
      allNativeVoices = v.map((x) => ({ voiceURI: x.voiceURI, name: x.name, lang: x.lang, localService: x.localService }));
      setVoices(allNativeVoices);
    })
    .catch(() => setVoices([]));
} else if (synth) {
  const refresh = () => setVoices(synth.getVoices());
  refresh();
  synth.addEventListener?.('voiceschanged', refresh);
}

export const getEnglishVoices = () => voices;
export function onVoicesChanged(fn: (v: VoiceInfo[]) => void) {
  voiceListeners.add(fn);
  return () => voiceListeners.delete(fn);
}

function pickVoice(): VoiceInfo | undefined {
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
  const my = ++token;
  if (native) return speakNative(text, rate, my);
  if (!synth) return Promise.resolve(false);
  synth.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    const sv = v && synth.getVoices().find((x) => x.voiceURI === v.voiceURI);
    if (sv) u.voice = sv;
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

async function speakNative(text: string, rate: number, my: number): Promise<boolean> {
  const v = pickVoice();
  const index = v ? allNativeVoices.findIndex((x) => x.voiceURI === v.voiceURI) : -1;
  try {
    await TextToSpeech.stop();
    if (my !== token) return false;
    await TextToSpeech.speak({
      text,
      lang: v?.lang.replace('_', '-') ?? 'en-US',
      rate,
      ...(index >= 0 ? { voice: index } : {}),
    });
    return my === token;
  } catch {
    return false;
  }
}

export function stop() {
  token++;
  if (native) TextToSpeech.stop().catch(() => {});
  else synth?.cancel();
}

/** 끊길 수 있는 대기 (구간 반복 간격 등) */
export function wait(ms: number): Promise<boolean> {
  const my = token;
  return new Promise((r) => setTimeout(() => r(my === token), ms));
}
