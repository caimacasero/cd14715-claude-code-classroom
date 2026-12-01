import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  RateLimiter,
  withRateLimit
} from '../src/utils/rate-limiter';

describe('RateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('records requests and estimated tokens when acquired', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 1000,
      maxConcurrent: 2
    });

    expect(limiter.canProceed(200)).toBe(true);

    await limiter.acquire(200);

    expect(limiter.getStatus()).toEqual({
      activeRequests: 1,
      requestsInWindow: 1,
      tokensInWindow: 200,
      availableRequests: 4,
      availableTokens: 800
    });
  });

  it('enforces and releases the concurrency limit', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 10_000,
      maxConcurrent: 1
    });

    await limiter.acquire(100);

    let secondAcquired = false;
    const second = limiter.acquire(100).then(() => {
      secondAcquired = true;
    });

    await Promise.resolve();

    expect(secondAcquired).toBe(false);
    expect(limiter.getStatus().activeRequests).toBe(1);

    limiter.release();
    await second;

    expect(secondAcquired).toBe(true);
    expect(limiter.getStatus().activeRequests).toBe(1);

    limiter.release();
    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('enforces the request limit for the 60-second window', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 1,
      maxTokensPerMinute: 10_000,
      maxConcurrent: 2
    });

    await limiter.acquire(100);
    limiter.release();

    expect(limiter.canProceed(100)).toBe(false);

    let secondAcquired = false;
    const second = limiter.acquire(100).then(() => {
      secondAcquired = true;
    });

    await vi.advanceTimersByTimeAsync(59_999);
    expect(secondAcquired).toBe(false);

    await vi.advanceTimersByTimeAsync(101);
    await second;

    expect(secondAcquired).toBe(true);
    expect(limiter.getStatus().requestsInWindow).toBe(1);

    limiter.release();
  });

  it('enforces the token limit for the 60-second window', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 500,
      maxConcurrent: 2
    });

    await limiter.acquire(400);
    limiter.release();

    expect(limiter.canProceed(101)).toBe(false);
    expect(limiter.canProceed(100)).toBe(true);

    await limiter.acquire(100);

    expect(limiter.getStatus().tokensInWindow).toBe(500);

    limiter.release();
  });

  it('prunes request and token records after 60 seconds', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 1,
      maxTokensPerMinute: 500,
      maxConcurrent: 1
    });

    await limiter.acquire(500);
    limiter.release();

    expect(limiter.getStatus().requestsInWindow).toBe(1);
    expect(limiter.canProceed(1)).toBe(false);

    await vi.advanceTimersByTimeAsync(60_001);

    expect(limiter.getStatus()).toEqual({
      activeRequests: 0,
      requestsInWindow: 0,
      tokensInWindow: 0,
      availableRequests: 1,
      availableTokens: 500
    });

    expect(limiter.canProceed(500)).toBe(true);
  });

  it('updates the estimated token count with actual usage on release', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 1000,
      maxConcurrent: 1
    });

    await limiter.acquire(400);
    limiter.release(250);

    expect(limiter.getStatus().tokensInWindow).toBe(250);
    expect(limiter.getStatus().availableTokens).toBe(750);
  });

  it('rejects invalid token estimates that can never be accepted', async () => {
    const limiter = new RateLimiter({
      maxTokensPerMinute: 500
    });

    await expect(limiter.acquire(-1)).rejects.toThrow(
      'Estimated tokens must be a non-negative number'
    );

    await expect(limiter.acquire(501)).rejects.toThrow(
      'Estimated tokens exceed the configured per-minute token limit'
    );
  });

  it('wraps an operation and releases its concurrency slot', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 1000,
      maxConcurrent: 1
    });

    const operation = vi.fn().mockResolvedValue('done');

    await expect(
      withRateLimit(limiter, operation, 100)
    ).resolves.toBe('done');

    expect(operation).toHaveBeenCalledOnce();
    expect(limiter.getStatus().activeRequests).toBe(0);
  });
});
