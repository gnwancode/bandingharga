/**
 * Rate limiter sederhana in-memory (cocok untuk single-node VPS).
 * Untuk multi-instance, ganti dengan store bersama (Redis/db).
 */
const store = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const cur = store.get(key);
  if (!cur || cur.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (cur.count >= limit) {
    return { ok: false, remaining: 0, resetInMs: cur.resetAt - now };
  }
  cur.count += 1;
  return { ok: true, remaining: limit - cur.count };
}

export function cleanupRateLimits() {
  const now = Date.now();
  for (const [k, v] of store) {
    if (v.resetAt < now) store.delete(k);
  }
}
