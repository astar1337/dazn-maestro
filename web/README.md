# web/: Playwright + TypeScript on Toolshop

API and end-to-end tests for [Toolshop](https://github.com/testsmith-io/practice-software-testing)
(Practice Software Testing by Testsmith), a web shop built for practising test automation.
It has a documented REST API and data you can reset, so tests can create, change and delete freely.

## Run it on your Mac

Needs Docker Desktop and Node 22+.

```bash
cd web
npm ci
npx playwright install chromium
./toolshop.sh up          # first time ~5 min; then seconds
npm test                  # api + setup + e2e
```

| | |
|---|---|
| UI | http://localhost:4200 |
| API | http://localhost:8091 |
| Swagger | http://localhost:8091/api/documentation |

Other commands:

```bash
npm run test:api          # API only, no browser
npm run test:e2e          # browser tests (runs the login setup first)
npm run test:ui           # Playwright's UI mode: watch, pick, time-travel through steps
npx playwright test --grep @auth
npm run report            # last HTML report
./toolshop.sh reset       # fresh database (e.g. after an account got locked)
./toolshop.sh down
npm run typecheck && npm run lint
```

## Layout

```
playwright.config.ts   projects: api (no browser) · setup (API login) · e2e (Chromium)
toolshop.sh            start/seed/stop Toolshop in Docker (fetches its compose file, pinned)
src/
  env.ts               URLs and the saved-login file
  api/                 ToolshopApi client + zod response schemas
  pages/               page objects
  data/                seeded users + faker builder for fresh ones
  fixtures.ts          api, newCustomer, page objects as test arguments
tests/
  api/                 *.api.spec.ts
  setup/               auth.setup.ts: API login → .auth/customer.json
  e2e/                 *.spec.ts
EXERCISES.md           what to write next, feature by feature
```

## Rules of the house

- One API test and one UI test per feature. They live in `tests/api/<feature>.api.spec.ts` and `tests/e2e/<feature>.spec.ts`.
- Locators: `getByRole` > `getByLabel` > `getByTestId` (only for elements with no role or label). No CSS chains, no XPath, no `waitForTimeout`.
- Every API response gets `await expect(res).toBeJson()`, errors included.
- Test data you create, you delete: put the cleanup in the fixture's teardown (see `newCustomer`).
- Never use the seeded customers for wrong-password tests: 3 failures lock the account for every test. Use `newCustomer`.
- Assertions live in tests, not in page objects.
- Toolshop is Testsmith's app (private, non-commercial use only). We never commit it or host it; `toolshop.sh` pulls it at run time.

## CI

`.github/workflows/web-e2e.yml` ("Web-e2e-toolshop"): type check + lint, start Toolshop in Docker, run every project,
publish the Allure report to Pages under `web/`. Runs on PRs that touch `web/`, nightly, and by hand.
