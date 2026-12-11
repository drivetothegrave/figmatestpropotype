export const COMMENTS_KEY = 'payment-comments';
export const HISTORY_KEY = 'comment-history';
export const SIGNED_KEY = 'signed-payments';
export const DEFAULT_HISTORY = ['Аренда офиса', 'Аренда склада', 'Покупка оборудования'];

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Прототип работает и без localStorage.
  }
}
