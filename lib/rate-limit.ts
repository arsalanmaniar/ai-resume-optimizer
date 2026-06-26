import "server-only";

// ---------------------------------------------------------------------
// Lightweight fixed-window rate limiter.
//
// Uses an in-process Map — effective for a single server instance and a real
// improvement over no limiting. For multi-instance serverless at scale, swap
// the store for Upstash/Redis behind the same `rateLimit` signature.
// ---------------------------------------------------------------------

interface Bucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * @param key      unique caller key (e.g. `analyze:<userId>`)
 * @param limit    max requests per window
 * @param windowMs window length in milliseconds
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return { allowed: true, remaining: limit - existing.count, resetAt: existing.resetAt };
}

/** Periodically evict expired buckets to bound memory. */
function sweep() {
  const now = Date.now();
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}
// Best-effort cleanup; unref so it never keeps the process alive.
const timer = setInterval(sweep, 60_000);
if (typeof timer === "object" && "unref" in timer) timer.unref();
