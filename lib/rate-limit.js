const buckets = new Map();
const MAX_BUCKETS = 10_000;
const IS_DEV = process.env.NODE_ENV !== "production";

function getClientKey(request) {
  const directAddress = request.headers.get("x-real-ip");
  const forwardedAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return directAddress?.trim() || forwardedAddress || "unknown";
}

function resolveLimit(namespace, defaultLimit) {
  const envKey = `RATE_LIMIT_${namespace.toUpperCase().replace(/-/g, "_")}`;
  const envValue = process.env[envKey];
  if (envValue && !isNaN(Number(envValue))) return Number(envValue);
  if (IS_DEV) return defaultLimit * 10;
  return defaultLimit;
}

export function checkRateLimit(request, namespace, limit, windowMs) {
  const resolvedLimit = resolveLimit(namespace, limit);
  const now = Date.now();
  const key = `${namespace}:${getClientKey(request)}`;
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [entryKey, entry] of buckets) {
        if (entry.resetAt <= now) buckets.delete(entryKey);
      }
    }
    if (buckets.size >= MAX_BUCKETS) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil(windowMs / 1000)) };
    }
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > resolvedLimit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { allowed: true, remaining: resolvedLimit - bucket.count };
}

export function createRateLimitResponse(result) {
  const response = Response.json(
    { error: "Too many requests. Please wait and try again.", retryAfter: result.retryAfter },
    { status: 429 }
  );
  response.headers.set("Retry-After", String(result.retryAfter));
  return response;
}