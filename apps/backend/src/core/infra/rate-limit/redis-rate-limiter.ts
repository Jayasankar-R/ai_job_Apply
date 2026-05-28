import { Redis } from "ioredis";
import { env } from "../../config/env.js";

const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false
});

export type RateLimitResult =
  | { ok: true; remaining: number; resetInMs: number }
  | { ok: false; remaining: 0; resetInMs: number };

/**
 * Simple fixed-window limiter.
 * - Conservative and deterministic (good for scraping/outreach pacing).
 * - Not designed for high-precision fairness; it’s a safety brake.
 */
export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowMs } = params;

  // Align expiry to window boundaries to avoid unbounded key growth.
  const now = Date.now();
  const windowId = Math.floor(now / windowMs);
  const redisKey = `rl:${key}:${windowId}`;

  const multi = redis.multi();
  multi.incr(redisKey);
  multi.pexpire(redisKey, windowMs);
  const res = await multi.exec();

  const count = Number(res?.[0]?.[1] ?? 0);
  const ttl = await redis.pttl(redisKey);
  const resetInMs = Math.max(0, Number.isFinite(ttl) ? ttl : windowMs);

  if (count > limit) {
    return { ok: false, remaining: 0, resetInMs };
  }

  return { ok: true, remaining: Math.max(0, limit - count), resetInMs };
}

