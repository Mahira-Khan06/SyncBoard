// Fixed-window in-memory limiter. Good enough for one instance; swap for Redis when scaling out.
const buckets = (globalThis.__syncboardRate ??= new Map());

export function rateLimit(key, max, windowMs = 60_000) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.reset <= now) {
    b = { count: 0, reset: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  }
  return { ok: b.count <= max, retryAfter: Math.ceil((b.reset - now) / 1000) };
}
