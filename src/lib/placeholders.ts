import { useStore, type Settings } from './storage';

/** 화면에 보여 줄 때만 [NAME] [CITY] [SINGER] 를 내 정보로 바꾼다 (JSON 원본은 그대로) */
export function fill(text: string, s: Pick<Settings, 'name' | 'city' | 'singer'>): string {
  return text
    .replace(/\[NAME\]/g, s.name.trim() || '[NAME]')
    .replace(/\[CITY\]/g, s.city.trim() || '[CITY]')
    .replace(/\[SINGER\]/g, s.singer.trim() || '[SINGER]');
}

export function useFill() {
  const name = useStore((s) => s.settings.name);
  const city = useStore((s) => s.settings.city);
  const singer = useStore((s) => s.settings.singer);
  return (text: string) => fill(text, { name, city, singer });
}
