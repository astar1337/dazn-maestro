# Exercises

One API test and one UI test per feature. The worked examples show each pattern once; the rest is yours.
Do them on a branch, open a PR, and ask for a review. Tick them off here as they merge.

Before you start any test, read the endpoint in Swagger (http://localhost:8091/api/documentation)
and do it once by hand in the browser with DevTools → Network open. Most surprises (like search using
the `QUERY` method) show up there first.

## Patterns you have an example for

| Pattern | Where |
|---|---|
| API call + status + JSON schema (zod) | `tests/api/auth.api.spec.ts` |
| Chaining calls (token → `/users/me`) | `tests/api/auth.api.spec.ts` |
| Fresh test data by API (fixture with setup) | `src/fixtures.ts` → `newCustomer` |
| Soft assertions over a list | `tests/api/products.api.spec.ts` |
| Page object + fixture | `src/pages/*`, `tests/e2e/login.spec.ts` |
| Signed-in state via API login (`storageState`) | `tests/setup/auth.setup.ts`, `tests/e2e/account.spec.ts` |
| Watching a real response from the UI (`waitForResponse`) | `tests/e2e/search.spec.ts` |
| Faking a response (`page.route` + `fulfill`) | `tests/e2e/search.spec.ts` |

## 1. Auth

API (`tests/api/auth.api.spec.ts`)
- [ ] `/users/me` without a token → 401
- [ ] `/users/me` with a garbage token → 401
- [ ] Register with a missing `email` → 422, and the error names the field
- [ ] Register with a weak password (`password`) → 422
- [ ] Register the same email twice → 422 the second time
- [ ] 3 wrong passwords on a fresh user → the 4th attempt (even with the right password) is 423 "Account locked"
- [ ] Logout (`GET /users/logout`) → the old token no longer works on `/users/me`

UI (`tests/e2e/login.spec.ts`)
- [ ] Empty email / empty password show their field errors (`email-error`, `password-error`)
- [ ] Sign out from the user menu (`nav-menu` → `nav-sign-out`) returns you to signed-out
- [ ] Register a new account through the UI form, then log in with it (new page object: `RegisterPage`)

## 2. Products and search

API (`tests/api/products.api.spec.ts`)
- [ ] `sort=price,asc` → prices never go down; `price,desc` → never go up
- [ ] Page 2 has different ids from page 1
- [ ] Filter by a category id (get one from `GET /categories/tree`) → every product has that category
- [ ] Search with no hits → 200 with an empty `data`, not an error
- [ ] Get one product by id → matches the same product in the list

UI (`tests/e2e/search.spec.ts`)
- [ ] Mock the search with a **500** → what does the user see? (Read the overview code: it silently shows "no results". Is that a bug? Write the test that documents it.)
- [ ] Mock a **slow** response (`await new Promise(r => setTimeout(r, 3000))` inside the route handler) → a loading state shows
- [ ] Sort the grid by price (`sort` dropdown) and compare with the API's order
- [ ] Open a product card → the detail page shows the same name and price as `GET /products/{id}`

## 3. Cart and checkout (new: you write the client methods)

Add to `src/api/toolshop-api.ts`: `createCart()`, `addToCart(cartId, productId, quantity)`, `getCart(cartId)`,
`removeFromCart(cartId, productId)`, plus a `CartSchema` in `schemas.ts`.

API
- [ ] Create a cart → 201 with an id
- [ ] Add a product twice → quantity 2, not two lines
- [ ] Remove it → the cart is empty
- [ ] Add a product id that doesn't exist → 404 or 422 (find out which, decide if that's right)

UI
- [ ] Add to cart from the product page → the cart badge (`nav-cart`) shows 1
- [ ] Full checkout as the signed-in customer (`storageState`), paying by "Cash on Delivery" → order confirmation
- [ ] Hybrid: build the cart by API, then open `/checkout` in the browser and finish there

## 4. Account and invoices

- [ ] API: `GET /invoices` as the customer → only their own invoices
- [ ] API: customer A can't read customer B's invoice by id → 403/404 (an authorisation test: the most valuable kind)
- [ ] UI: after a checkout, the new invoice appears in My invoices with the API's invoice number

## 5. Framework

- [ ] Add `firefox` and `webkit` projects to `playwright.config.ts`
- [ ] Run only one tag: `npx playwright test --grep @auth`
- [ ] Open a failed run's trace: `npx playwright show-trace test-results/<test>/trace.zip`
- [ ] Clean up `newCustomer` after each test: log in as admin and `DELETE /users/{id}`
- [ ] Switch to the buggy version (`SPRINT=sprint5-with-bugs ./toolshop.sh up`) and see which tests catch which bugs
