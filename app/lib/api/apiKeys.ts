export const API_KEYS_UPDATED_EVENT = 'zero-day:api-keys-updated';
export const API_KEYS_STORAGE_KEY = 'zero_day_api_keys';

export type ApiKeys = Record<string, string>;

export function getStoredApiKeys(): ApiKeys {
  if (typeof window === 'undefined') return {};
  try {
    const value = localStorage.getItem(API_KEYS_STORAGE_KEY);
    const parsed = value ? JSON.parse(value) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key, secret]) =>
      typeof key === 'string' && typeof secret === 'string' && secret.trim().length > 0,
    ));
  } catch {
    return {};
  }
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
