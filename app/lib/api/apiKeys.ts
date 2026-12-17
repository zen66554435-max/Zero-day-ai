export const API_KEYS_UPDATED_EVENT = 'zero-day:api-keys-updated';
export const API_KEYS_STORAGE_KEY = 'zero_day_api_keys';

export type ApiKeys = Record<string, string>;

export function getStoredApiKeys(): ApiKeys {
  if (typeof window === 'undefined') return {};
  let parsed: ApiKeys = {};
  try {
    const value = localStorage.getItem(API_KEYS_STORAGE_KEY);
    const stored = value ? JSON.parse(value) : {};
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      parsed = Object.fromEntries(Object.entries(stored).filter(([key, secret]) =>
        typeof key === 'string' && typeof secret === 'string' && secret.trim().length > 0,
      ));
    }
  } catch {
    parsed = {};
  }

  // One-time migration for existing users: move old browser-cookie keys to localStorage, then expire the cookie.
  const legacyCookie = document.cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('apiKeys='));
  if (legacyCookie) {
    if (Object.keys(parsed).length === 0) {
      try {
        const legacyValue = decodeURIComponent(legacyCookie.slice('apiKeys='.length));
        const legacy = JSON.parse(legacyValue);
        if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
          parsed = Object.fromEntries(Object.entries(legacy).filter(([key, secret]) =>
            typeof key === 'string' && typeof secret === 'string' && secret.trim().length > 0,
          ));
          localStorage.setItem(API_KEYS_STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch {
        // Ignore malformed legacy cookie values and remove the obsolete cookie below.
      }
    }
    document.cookie = 'apiKeys=; Max-Age=0; Path=/; SameSite=Strict';
  }

  return parsed;
}

export function saveStoredApiKeys(apiKeys: ApiKeys, providerName: string) {
  if (typeof window === 'undefined') return;
  const cleaned = Object.fromEntries(Object.entries(apiKeys).filter(([, value]) => typeof value === 'string' && value.trim()));
  localStorage.setItem(API_KEYS_STORAGE_KEY, JSON.stringify(cleaned));
  window.dispatchEvent(new CustomEvent(API_KEYS_UPDATED_EVENT, { detail: { apiKeys: cleaned, providerName } }));
}

/** Parse credentials sent transiently in a request header; never persist them server-side. */
export function getApiKeysFromRequestHeader(header: string | null): ApiKeys {
  if (!header || header.length > 16_384) return {};
  try {
    const parsed = JSON.parse(header);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key, value]) =>
      typeof key === 'string' && typeof value === 'string' && value.trim().length > 0 && value.length <= 4096,
    ));
  } catch {
    return {};
  }
}

export interface ApiKeysUpdatedDetail {
  apiKeys: ApiKeys;
  providerName: string;
}
