import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withRetry, withTimeout, ReviewError, ErrorCodes } from '../src/utils/error-handler';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0); // no jitter
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('withRetry', () => {
  it('returns immediately on first success', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    await expect(withRetry(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries with exponential backoff (1000ms, then 2000ms)', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockRejectedValueOnce(new Error('fail 2'))
      .mockResolvedValue('ok');

    const p = withRetry(fn, 3, 1000);

    await vi.advanceTimersByTimeAsync(999);
    expect(fn).toHaveBeenCalledTimes(1);      // still waiting on first delay
    await vi.advanceTimersByTimeAsync(1);
    expect(fn).toHaveBeenCalledTimes(2);      // 1000ms elapsed
    await vi.advanceTimersByTimeAsync(1999);
    expect(fn).toHaveBeenCalledTimes(2);      // second delay is 2000ms
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws RETRY_EXHAUSTED after all attempts, without a final delay', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('boom'));
    const p = withRetry(fn, 3, 1000);
    const assertion = expect(p).rejects.toMatchObject({
      name: 'ReviewError',
      code: ErrorCodes.RETRY_EXHAUSTED,
      metadata: { attempts: 3 }
    });
    await vi.advanceTimersByTimeAsync(3000); // 1000 + 2000, nothing after the last try
    await assertion;
    expect(fn).toHaveBeenCalledTimes(3);
  });
});

describe('withTimeout', () => {
  it('returns the result when fn finishes in time', async () => {
    const fn = () => new Promise<string>((r) => setTimeout(() => r('done'), 100));
    const p = withTimeout(fn, 500);
    await vi.advanceTimersByTimeAsync(100);
    await expect(p).resolves.toBe('done');
    expect(vi.getTimerCount()).toBe(0); // timeout timer was cleaned up
  });

  it('rejects with AGENT_TIMEOUT and timeoutMs metadata when too slow', async () => {
    const fn = () => new Promise<string>(() => {}); // never resolves
    const p = withTimeout(fn, 500, 'agent too slow');
    const assertion = expect(p).rejects.toMatchObject({
      code: ErrorCodes.AGENT_TIMEOUT,
      message: 'agent too slow',
      metadata: { timeoutMs: 500 }
    });
    await vi.advanceTimersByTimeAsync(500);
    await assertion;
  });

  it('propagates fn errors unchanged', async () => {
    const err = new ReviewError('x', ErrorCodes.AGENT_FAILED);
    await expect(withTimeout(() => Promise.reject(err), 500)).rejects.toBe(err);
  });
});