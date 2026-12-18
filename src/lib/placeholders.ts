import { useStore, type Settings } from './storage';

/**
 * 화면에 보여 줄 때만 [NAME] [CITY] [SINGER] 를 내 정보로 바꾼다 (JSON 원본은 그대로).
 * 비어 있으면 설정 화면의 예시(Minji · Seoul · IU)로 보여 준다 — 괄호가 그대로 읽히지 않게.
 */
export function fill(text: string, s: Pick<Settings, 'name' | 'city' | 'singer'>): string {
  return text
    .replace(/\[NAME\]/g, s.name.trim() || 'Minji')
    .replace(/\[CITY\]/g, s.city.trim() || 'Seoul')
    .replace(/\[SINGER\]/g, s.singer.trim() || 'IU');
}

export function useFill() {
  const name = useStore((s) => s.settings.name);
  const city = useStore((s) => s.settings.city);
  const singer = useStore((s) => s.settings.singer);
  return (text: string) => fill(text, { name, city, singer });
}
