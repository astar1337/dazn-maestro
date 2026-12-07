import { test, expect, APIRequestContext } from '@playwright/test';
import Ajv from 'ajv';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const env = (k: string) => (process.env[k] ?? '').trim();

/** Skips the whole file until the private endpoints are captured and configured. */
export function requireApi(...keys: string[]) {
  const missing = ['API_BASE', ...keys].filter((k) => !env(k));
  test.skip(missing.length > 0, `API not configured: ${missing.join(', ')} empty in env file`);
}

export function getPath(obj: unknown, path: string): any {
  return path.split('.').reduce<any>((acc, k) => (acc == null ? acc : acc[k]), obj);
}

const ajv = new Ajv({ allErrors: true, strict: false });
export function expectSchema(name: string, data: unknown) {
  const schema = JSON.parse(readFileSync(join(__dirname, '..', 'schemas', `${name}.schema.json`), 'utf8'));
  const validate = ajv.compile(schema);
  const ok = validate(data);
  expect(ok, `${name} schema: ${ajv.errorsText(validate.errors)}`).toBe(true);
}

/** API login. ADAPT the body to the captured request (same as scripts/api/auth.js). */
export async function login(request: APIRequestContext): Promise<string> {
  const res = await request.post(env('AUTH_PATH'), {
    data: { email: env('DAZN_EMAIL'), password: env('DAZN_PASSWORD') },
  });
  expect(res.status(), 'login status').toBe(200);
  const token = getPath(await res.json(), env('TOKEN_FIELD'));
  expect(token, `token at TOKEN_FIELD "${env('TOKEN_FIELD')}"`).toBeTruthy();
  return token;
}

export { env };
