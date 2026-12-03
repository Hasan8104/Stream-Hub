import { ThemeMode } from '../types/video';

const KEYS = {
  theme: 'streamhub_theme_v1',
  downloads: 'streamhub_downloads_v1',
  bannerDismissed: 'streamhub_setup_banner_dismissed_v1',
};

export function loadThemeFromStorage(): ThemeMode {
  try {
    const stored = localStorage.getItem(KEYS.theme);
    return stored === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveThemeToStorage(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDownloadedIdsFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.downloads);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDownloadedIdsToStorage(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.downloads, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadBannerDismissed(): boolean {
  try {
    return localStorage.getItem(KEYS.bannerDismissed) === 'true';
  } catch {
    return false;
  }
}

export function saveBannerDismissed(): void {
  try {
    localStorage.setItem(KEYS.bannerDismissed, 'true');
  } catch {
    // Ignore
  }
}
