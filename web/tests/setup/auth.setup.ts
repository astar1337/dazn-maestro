import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { test as setup } from '../../src/fixtures';
import { users } from '../../src/data/users';
import { AUTH_FILE, WEB_URL } from '../../src/env';

// Log in ONCE by API and save a browser state that already holds the token.
// Every e2e test that does `test.use({ storageState: AUTH_FILE.customer })` then starts
// signed in, without typing into the login form each time (seconds saved per test).
//
// Toolshop's Angular app keeps the JWT in localStorage under "auth-token",
// so the saved state is just that one entry for the UI's origin.
setup('customer: sign in by API and save the browser state', async ({ api }) => {
  const token = await api.tokenFor(users.customer);

  const state = {
    cookies: [],
    origins: [{ origin: new URL(WEB_URL).origin, localStorage: [{ name: 'auth-token', value: token }] }],
  };
  await mkdir(dirname(AUTH_FILE.customer), { recursive: true });
  await writeFile(AUTH_FILE.customer, JSON.stringify(state, null, 2));
});
