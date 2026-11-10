// lib/rate-limit.ts
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSeconds * 1000)) * windowSeconds * 1000;
  const redisKey = `ratelimit:${key}:${windowStart}`;

  const current = await redis.incr(redisKey);
  if (current === 1) {
    await redis.expire(redisKey, windowSeconds);
  }

  return {
    allowed: current <= limit,
    remaining: Math.max(0, limit - current),
    resetAt: windowStart + windowSeconds * 1000,
  };
}

export async function checkAiRateLimits(): Promise<{ allowed: boolean; reason?: string }> {
  const [perMinute, perDay] = await Promise.all([
    checkRateLimit("ai:minute", 25, 60), // 25 to leave buffer
    checkRateLimit("ai:day", 900, 86400), // 900 to leave buffer
  ]);

  if (!perMinute.allowed) {
    return { allowed: false, reason: "AI rate limit reached (per minute). Try again in a moment." };
  }

  if (!perDay.allowed) {
    return { allowed: false, reason: "AI daily limit reached. Try again tomorrow." };
  }

  return { allowed: true };
}