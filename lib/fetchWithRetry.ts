export async function fetchWithRetry<T>(
  fn: () => Promise<T>,
  options?: {
    retries?: number;
    baseDelayMs?: number;
    cacheKey?: string;
  }
): Promise<{ data: T | null; fromCache: boolean; error: string | null }> {
  const retries = options?.retries ?? 2;
  const baseDelayMs = options?.baseDelayMs ?? 600;
  const cacheKey = options?.cacheKey;

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await fn();

      if (cacheKey && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            cacheKey,
            JSON.stringify({ savedAt: Date.now(), data: result })
          );
        } catch {
          // Ignore storage errors
        }
      }

      return { data: result, fromCache: false, error: null };
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        const wait = baseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
    }
  }

  if (cacheKey && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { data?: T };
        if (parsed && parsed.data !== undefined) {
          return {
            data: parsed.data,
            fromCache: true,
            error: lastError instanceof Error ? lastError.message : 'Failed to fetch',
          };
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }

  return {
    data: null,
    fromCache: false,
    error: lastError instanceof Error ? lastError.message : 'Failed to fetch',
  };
}