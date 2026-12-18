import type { CapacitorConfig } from '@capacitor/cli';

// 안드로이드 APK 설정. 웹 빌드(dist/)를 앱 안에 넣어서 오프라인으로 동작한다.
const config: CapacitorConfig = {
  appId: 'io.github.arbitabota.engnote',
  appName: '영어 노트',
  webDir: 'dist',
  android: {
    // 앱이 뜨기 전 잠깐 보이는 바탕 (어두운 화면 기준)
    backgroundColor: '#11141C',
  },
  plugins: {
    SystemBars: {
      // 화면 끝까지 그리고, 상태바 높이는 CSS 변수(--safe-area-inset-*)로 받아서 비켜 간다
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      // 처음엔 폰 설정을 따르고, 앱이 뜨면 src/lib/theme.ts 가 화면 밝기에 맞춰 바꾼다
      style: 'DEFAULT',
    },
  },
};

export default config;
