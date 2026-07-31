export const idempotencyStore = new Map<string, unknown>();

export function getIdempotent<T>(key: string): T | undefined {
  return idempotencyStore.get(key) as T | undefined;
}

export function saveIdempotent<T>(key: string, value: T): T {
  idempotencyStore.set(key, value);
  return value;
}
