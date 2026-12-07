import { test, expect } from '@playwright/test';
import { requireApi, expectSchema, getPath, env } from './helpers';

test.describe('auth', () => {
  requireApi('AUTH_PATH', 'TOKEN_FIELD', 'DAZN_EMAIL', 'DAZN_PASSWORD');

  test('valid credentials return a token matching the contract', async ({ request }) => {
    const res = await request.post(env('AUTH_PATH'), {
      data: { email: env('DAZN_EMAIL'), password: env('DAZN_PASSWORD') },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expectSchema('auth', body);
    expect(getPath(body, env('TOKEN_FIELD'))).toBeTruthy();
  });

  test('wrong password is rejected, not a 5xx', async ({ request }) => {
    const res = await request.post(env('AUTH_PATH'), {
      data: { email: env('DAZN_EMAIL'), password: 'definitely-wrong-password' },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });
});
