export const LOCALES = ['id', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'id';

export const LOCALE_LABELS: Record<Locale, { short: string; full: string; htmlLang: string }> = {
  id: { short: 'ID', full: 'Bahasa Indonesia', htmlLang: 'id-ID' },
  en: { short: 'EN', full: 'English', htmlLang: 'en-US' },
};

export function isValidLocale(value: string | undefined): value is Locale {
  return value !== undefined && (LOCALES as readonly string[]).includes(value);
}

/**
 * Resolve a root-relative path for a target locale.
 * Default locale (`id`) uses unprefixed paths (`/`, `/kegiatan`), secondary (`en`) uses `/en/...` (`/en/activities`).
 */
export function localizePath(path: string, locale: Locale): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  let stripped = stripLocalePrefix(normalized);

  // Map localized section slugs bidirectionally so ID/EN switcher & hreflang always hit real URLs
  if (locale === 'en') {
    stripped = stripped.replace(/^\/kegiatan(\/|$)/, '/activities$1');
    return stripped === '/' ? `/${locale}/` : `/${locale}${stripped}`;
  }

  stripped = stripped.replace(/^\/activities(\/|$)/, '/kegiatan$1');
  return stripped;
}

export function stripLocalePrefix(pathname: string): string {
  const match = pathname.match(/^\/(id|en)(\/|$)/);
  if (!match) return pathname || '/';
  const rest = pathname.slice(match[1].length + 1);
  return rest ? (rest.startsWith('/') ? rest : `/${rest}`) : '/';
}

export function getLocaleFromPathname(pathname: string): Locale {
  const match = pathname.match(/^\/(id|en)(\/|$)/);
  if (match && isValidLocale(match[1])) {
    return match[1];
  }
  return DEFAULT_LOCALE;
}
