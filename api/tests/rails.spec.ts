import { test, expect } from '@playwright/test';
import { requireApi, expectSchema, getPath, login, env } from './helpers';

test.describe('home rails', () => {
  requireApi('AUTH_PATH', 'TOKEN_FIELD', 'RAILS_PATH', 'RAIL_TITLE_FIELD');

  test('home rails respond and contain a titled first rail', async ({ request }) => {
    const token = await login(request);
    const res = await request.get(env('RAILS_PATH'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expectSchema('rails', body);
    const title = getPath(body, env('RAIL_TITLE_FIELD'));
    expect(typeof title === 'string' && title.trim().length > 0, 'first rail title').toBe(true);
  });
});
