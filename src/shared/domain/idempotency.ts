export const idempotencyStore = new Map<string, unknown>();

export interface IdempotencyEntry<T> {
  fingerprint: string;
  value: T;
}

export function getIdempotent<T>(key: string): T | undefined {
  return idempotencyStore.get(key) as T | undefined;
}

export function saveIdempotent<T>(key: string, value: T): T {
  idempotencyStore.set(key, value);
  return value;
}

export function getIdempotencyEntry<T>(
  key: string,
): IdempotencyEntry<T> | undefined {
  return idempotencyStore.get(key) as IdempotencyEntry<T> | undefined;
}

export function saveIdempotencyEntry<T>(
  key: string,
  entry: IdempotencyEntry<T>,
): IdempotencyEntry<T> {
  idempotencyStore.set(key, entry);
  return entry;
}
