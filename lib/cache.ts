type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

type CacheStore = Map<string, CacheEntry<unknown>>;

declare global {
  // eslint-disable-next-line no-var
  var __ideaforgeCache: CacheStore | undefined;
}

function getStore() {
  if (!globalThis.__ideaforgeCache) {
    globalThis.__ideaforgeCache = new Map();
  }

  return globalThis.__ideaforgeCache;
}

export async function getOrSetCached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
) {
  const store = getStore();
  const now = Date.now();
  const cached = store.get(key);

  if (cached && cached.expiresAt > now) {
    return { value: cached.value as T, cacheHit: true };
  }

  const value = await loader();
  store.set(key, {
    value,
    expiresAt: now + ttlMs,
  });

  return { value, cacheHit: false };
}

export function invalidateCachePrefix(prefix: string) {
  const store = getStore();
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
