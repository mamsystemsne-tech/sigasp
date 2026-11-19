function createRateLimiter({ limit = 10, windowMs = 60_000, now = () => Date.now() } = {}) {
  const attempts = new Map();

  return (request, response, next) => {
    const key = request.ip || request.socket?.remoteAddress || "unknown";
    const current = now();
    const entry = attempts.get(key);
    const active = entry && current - entry.startedAt < windowMs ? entry : { startedAt: current, count: 0 };
    active.count += 1;
    attempts.set(key, active);

    if (active.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (current - active.startedAt)) / 1000));
      response.setHeader("Retry-After", String(retryAfter));
      response.status(429).json({ statusCode: 429, message: "too many authentication attempts" });
      return;
    }

    next();
  };
}

module.exports = { createRateLimiter };
