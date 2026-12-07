import { test, expect } from '@playwright/test';
import { requireApi, expectSchema, getPath, login, env } from './helpers';

test.describe('entitlements', () => {
  requireApi('AUTH_PATH', 'TOKEN_FIELD', 'ENTITLEMENTS_PATH', 'ENTITLED_FIELD');

  test('test account is entitled (test-data precondition)', async ({ request }) => {
    const token = await login(request);
    const res = await request.get(env('ENTITLEMENTS_PATH'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expectSchema('entitlements', body);
    const value = getPath(body, env('ENTITLED_FIELD'));
    const entitled = Array.isArray(value) ? value.length > 0 : Boolean(value);
    expect(entitled, `TEST DATA: ${env('DAZN_EMAIL')} not entitled; fix the account`).toBe(true);
  });

  test('no token is rejected', async ({ request }) => {
    const res = await request.get(env('ENTITLEMENTS_PATH'));
    expect([401, 403]).toContain(res.status());
  });
});
