import type { CapacitorConfig } from '@capacitor/cli';

// 안드로이드 APK 설정. 웹 빌드(dist/)를 앱 안에 넣어서 오프라인으로 동작한다.
const config: CapacitorConfig = {
  appId: 'io.github.arbitabota.engnote',
  appName: '영어 노트',
  webDir: 'dist',
  android: {
    backgroundColor: '#F2F4F6',
  },
  plugins: {
    SystemBars: {
      // 화면 끝까지 그리고, 상태바 높이는 CSS 변수(--safe-area-inset-*)로 받아서 비켜 간다
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      // 앱이 항상 밝은 배경이라 상태바 아이콘은 진하게
      style: 'LIGHT',
    },
  },
};

export default config;
