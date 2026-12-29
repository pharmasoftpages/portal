import en from './en.json';
import hi from './hi.json';

export type Lang = 'en' | 'hi';
export type LandingCopy = typeof en;

export const LANG_STORAGE_KEY = 'upfsda_lang';

const DICT: Record<Lang, LandingCopy> = { en, hi };

export function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
  document.documentElement.setAttribute('lang', lang);
}

export function getLandingCopy(lang: Lang): LandingCopy {
  return DICT[lang];
}

export { getAppCopy, localizeServerMessage, type AppCopy } from './app';
