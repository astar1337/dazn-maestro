import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { Credentials, NewCustomer } from '../data/users';
import { TokenSchema } from './schemas';

// A thin, typed client over Toolshop's REST API.
//
// Two kinds of method:
// - plain calls (login, products, ...) return the raw APIResponse, so a test can assert
//   any status, including the error ones. Use these in API tests.
// - helpers (tokenFor) assert success and hand back parsed data. Use these for test SETUP,
//   where a failure means "the precondition broke", not "the feature broke".
export class ToolshopApi {
  constructor(private readonly request: APIRequestContext) {}

  // ---- users -----------------------------------------------------------
  login(creds: Credentials): Promise<APIResponse> {
    return this.request.post('/users/login', { data: { email: creds.email, password: creds.password } });
  }

  register(customer: NewCustomer): Promise<APIResponse> {
    return this.request.post('/users/register', { data: customer });
  }

  me(token: string): Promise<APIResponse> {
    return this.request.get('/users/me', { headers: auth(token) });
  }

  deleteUser(adminToken: string, id: string): Promise<APIResponse> {
    return this.request.delete(`/users/${id}`, { headers: auth(adminToken) });
  }

  async tokenFor(creds: Credentials): Promise<string> {
    const res = await this.login(creds);
    await expect(res, `login as ${creds.email}`).toBeOK();
    return TokenSchema.parse(await res.json()).access_token;
  }

  // ---- products --------------------------------------------------------
  products(params: { page?: number; sort?: string; by_category?: string; by_brand?: string } = {}): Promise<APIResponse> {
    return this.request.get('/products', { params });
  }

  searchProducts(q: string): Promise<APIResponse> {
    return this.request.get('/products/search', { params: { q } });
  }

  product(id: string): Promise<APIResponse> {
    return this.request.get(`/products/${id}`);
  }

  // ---- carts: yours to write (see EXERCISES.md) -------------------------
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
