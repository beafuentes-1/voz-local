import { NextResponse } from "next/server";

const DEFAULT_WINDOW_MS = 10 * 60 * 1000;
const MAX_BUCKETS = 2000;

const requestLog = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function getEffectiveLimit(defaultLimit: number): number {
  const raw = process.env.RATE_LIMIT_MAX_REQUESTS?.trim();
  if (!raw) return defaultLimit;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultLimit;
}

export function checkRateLimit(
  request: Request,
  options: {
    bucket: string;
    maxRequests: number;
    windowMs?: number;
  },
): { allowed: true; remaining: number } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const limit = getEffectiveLimit(options.maxRequests);
  const key = `${options.bucket}:${getClientIp(request)}`;

  // Prune stale buckets if the map approaches capacity.
  if (requestLog.size >= MAX_BUCKETS && !requestLog.has(key)) {
    for (const [entryKey, timestamps] of requestLog.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        requestLog.delete(entryKey);
      } else {
        requestLog.set(entryKey, fresh);
      }
    }
    if (requestLog.size >= MAX_BUCKETS) {
      const oldestKey = requestLog.keys().next().value;
      if (oldestKey) requestLog.delete(oldestKey);
    }
  }

  const existing = (requestLog.get(key) || []).filter(
    (ts) => now - ts < windowMs,
  );

  if (existing.length >= limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000),
    );
    requestLog.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  requestLog.set(key, existing);
  return { allowed: true, remaining: Math.max(0, limit - existing.length) };
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    {
      error:
        "Demasiadas solicitudes seguidas. Espera un momento antes de intentar de nuevo.",
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    },
  );
}
