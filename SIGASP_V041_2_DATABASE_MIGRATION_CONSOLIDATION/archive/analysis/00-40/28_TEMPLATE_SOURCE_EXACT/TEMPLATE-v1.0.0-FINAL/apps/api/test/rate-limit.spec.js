const { createRateLimiter } = require("../src/common/rate-limit");

describe("authentication rate limiter", () => {
  it("rejects attempts after the configured limit", () => {
    let current = 1000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => current });
    const next = jest.fn();
    const response = () => ({ setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() });

    limiter({ ip: "127.0.0.1" }, response(), next);
    limiter({ ip: "127.0.0.1" }, response(), next);
    const blocked = response();
    limiter({ ip: "127.0.0.1" }, blocked, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(blocked.status).toHaveBeenCalledWith(429);
    expect(blocked.json).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 429 }));
  });

  it("resets attempts after the window", () => {
    let current = 1000;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => current });
    const next = jest.fn();
    const response = { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() };

    limiter({ ip: "127.0.0.2" }, response, next);
    current = 2000;
    limiter({ ip: "127.0.0.2" }, response, next);

    expect(next).toHaveBeenCalledTimes(2);
  });
});
