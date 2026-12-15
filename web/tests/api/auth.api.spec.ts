import { test, expect } from '../../src/fixtures';
import { ErrorSchema, TokenSchema, UserSchema } from '../../src/api/schemas';
import { users } from '../../src/data/users';

// Feature: authentication (API side). Its UI twin is tests/e2e/login.spec.ts.
test.describe('Auth API', { tag: ['@api', '@auth'] }, () => {
  test('a customer logs in and gets a bearer token', async ({ api }) => {
    const res = await api.login(users.customer);

    expect(res.status()).toBe(200);
    await expect(res).toBeJson();
    const body = TokenSchema.parse(await res.json()); // fails with a field-by-field message if the shape is wrong
    expect(body.expires_in).toBeGreaterThan(0);
  });

  test('the token identifies the user on /users/me', async ({ api }) => {
    // Chaining: the output of one call is the input of the next.
    const token = await api.tokenFor(users.customer);

    const res = await api.me(token);

    expect(res.status()).toBe(200);
    await expect(res).toBeJson();
    const me = UserSchema.parse(await res.json());
    expect(me.email).toBe(users.customer.email);
  });

  test('a wrong password is rejected with 401', async ({ api, newCustomer }) => {
    // newCustomer, not users.customer: 3 failures would lock the shared account for everyone.
    const res = await api.login({ email: newCustomer.email, password: 'Wrong-password-1!' });

    expect(res.status()).toBe(401);
    await expect(res).toBeJson(); // errors are part of the contract too
    expect(ErrorSchema.parse(await res.json()).error).toBe('Unauthorized');
  });

  // Yours next, see EXERCISES.md: /users/me without a token, register validation (422),
  // the lock after 3 failures (423), logout invalidating the token.
});
