import { useEffect } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { useStore } from './storage';

/** 실제로 쓸 밝기 (자동이면 폰 설정을 따른다) */
export function resolveTheme(pref: 'auto' | 'light' | 'dark'): 'light' | 'dark' {
  if (pref !== 'auto') return pref;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const BG = { light: '#F3F4F7', dark: '#11141C' } as const;

/** html[data-theme] 와 주소창·상태바 색을 설정에 맞춘다. 자동이면 폰 설정이 바뀔 때도 따라간다 */
export function useThemeSync() {
  const pref = useStore((s) => s.settings.theme ?? 'auto');
  useEffect(() => {
    const apply = () => {
      const t = resolveTheme(pref);
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[t]);
      // APK: 상태바 아이콘 색을 바탕에 맞춘다 (어두운 바탕 → 밝은 아이콘)
      if (Capacitor.isNativePlatform()) {
        SystemBars.setStyle({ style: t === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
      }
    };
    apply();
    if (pref !== 'auto') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, [pref]);
}
