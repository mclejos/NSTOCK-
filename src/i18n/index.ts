import en from './en.json';
import tl from './tl.json';
import { Language } from '../types';
import { useNStockStore } from '../store/useNStockStore';

const dicts: Record<Language, Record<string, unknown>> = { en, tl };

function getNested(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function translate(
  lang: Language,
  key: string,
  params?: Record<string, string | number>
): string {
  const raw = getNested(dicts[lang], key) ?? getNested(dicts.en, key) ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  );
}

export function useI18n() {
  const lang = useNStockStore((s) => s.lang);
  const toggleLang = useNStockStore((s) => s.toggleLang);
  const t = (key: string, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  return { lang, toggleLang, t };
}
