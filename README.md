# maestro-suite-demo

End-to-end test suites for **three targets**: two Android apps with **Maestro**, and a web app with
**Playwright + TypeScript** (API and browser tests):

| Target | App | Where it runs | Why |
|---|---|---|---|
| `dazn` | DAZN store app (Android) | **Real phone**, driven from a GitHub runner over Tailscale | The store build is app-sealed: it detects emulators and kills itself |
| `demo` | [Sauce Labs My Demo App](https://github.com/saucelabs/my-demo-app-android) | **GitHub cloud**: Docker + Android emulator (+ WireGuard VPN) | Not sealed, no native code: runs on x86 emulators, so it exercises the full cloud pipeline |
| `web` | [Toolshop](https://github.com/testsmith-io/practice-software-testing) (Practice Software Testing) | **GitHub cloud**: the app in Docker on the runner, tests in Playwright | A web shop with a documented REST API and resettable data, for API + E2E testing. Lives in [`web/`](web/README.md) |

The two Maestro targets share one runner (`run.sh`), one config layer (`scripts/config.js`), the
region gate and the reporting. Each owns its flows, subflows, UI strings and selectors. The `web`
target is a separate Node project in `web/` that shares only the CI conventions and the Allure Pages site.

## Why two Android targets

The DAZN Android store build installs on cloud emulators and then dies within seconds: app-sealing
runtime protection detects the emulator. That was diagnosed from `install-multiple` → launch →
process gone (see the git history of `apk-check.yml`). So:

- **DAZN** tests run where the app really works: a physical phone.
- **The demo app** shows the parts DAZN can't: containerised emulators, VPN egress per market,
  and a region gate, in GitHub's cloud, without anyone's hardware.

The demo app's content does not change by region, so the VPN there proves the **infrastructure**
(traffic exits in the chosen country, the gate passes), not region-specific app behaviour.

## Layout

```
targets/
├── dazn/
│   ├── flows/            config.yaml (workspace), smoke/, regression/
│   ├── subflows/         bootstrap (config → strings → selectors), login, ensure_signed_in,
│   │                     assert_home, profile/ (open_profile, open_row, back_to_profile)
│   ├── platform/         android/ and ios/ specifics
│   └── scripts/          strings.js (UI copy per language), selectors.js (output.sel / output.id)
└── demo/
    ├── flows/            smoke/ (3 flows), regression/ (7 flows): see "Demo suite" below
    ├── subflows/         bootstrap (+ region gate), launch_clean, login, open_product, open_cart,
    │                     fill_shipping, fill_payment, ...
    └── scripts/          strings.js, selectors.js (IDs and copy taken from the app's source)
scripts/                  shared: config.js (env → output.cfg), playback.js, api/*.js
subflows/assert_region.yaml   shared region gate
env/<target>-<region>.env.example   committed templates; your real copies are gitignored
api/                      DAZN API contract tests (Playwright), skip until endpoints are configured
web/                      Playwright + TypeScript suite on Toolshop: see web/README.md
docker-compose.yml        emulator + Maestro;  docker-compose.vpn.yml adds the WireGuard overlay
tools/                    pr_checks.sh, check_flows.py, check_selectors.js (PR gate),
                          build_report.py, build_allure_results.py (reports),
                          pick_device.sh, write_env.sh, fetch_demo_app.sh, ...
```

Inside a target, a flow's `../../subflows/x.yaml` resolves to that target's own subflows, so the
two targets cannot accidentally share app-specific steps.

### Selector convention (both targets)

- `output.sel.<name>`: **text** selectors (regex), from the target's `strings.js`, change per language
- `output.id.<name>`: **ID** selectors (resource-id / accessibility id), same in every language

Flows only reference names, never raw strings. Prefer an ID whenever a readable one exists.

## Running locally

```bash
# DAZN on your phone (app installed from the Play Store)
cp env/dazn-pl.env.example env/dazn-pl.env      # fill in TEST_EMAIL / TEST_PASSWORD
./run.sh --target dazn --region pl --tags smoke
./run.sh --target dazn --region pl --flow targets/dazn/flows/smoke/sign_in.yaml

# Demo app on any emulator or phone
cp env/demo-de.env.example env/demo-de.env      # test users are public, nothing to fill in
tools/fetch_demo_app.sh && adb install -r apps/demo/app.apk
REGION_GATE=off ./run.sh --target demo --region de --tags smoke,regression   # gate off: you're not in DE

# Demo app in Docker (Linux host with /dev/kvm), optionally behind a DE VPN
TARGET=demo docker compose --env-file env/demo-de.env up --build --abort-on-container-exit --exit-code-from maestro
TARGET=demo docker compose -f docker-compose.yml -f docker-compose.vpn.yml --env-file env/demo-de.env up ...
```

```bash
# Web (Toolshop): needs Node 22+ and Docker (or point WEB_URL/API_URL at the hosted copy)
cd web && npm ci && npx playwright install chromium
./toolshop.sh up && npm test
```

Details, commands and the exercise list: [`web/README.md`](web/README.md).

Maestro Studio does not read env files: create a Studio environment per target with the same
variables, plus `APP_ID` (Android package name).

## Reports and screenshots

Every flow takes a screenshot after each step that changes the screen, into
`reports/screenshots/<flow>/`. After a run, `tools/build_report.py` builds:

- `reports/index.html`: every flow with its result and its screenshots in step order,
  plus Maestro's own failure screenshots
- `reports/summary.md`: a results table (CI shows it on the run page)

Locally, open `reports/index.html` after `./run.sh`. In CI, download the
`e2e-report-*` artifact from the run.

### Demo suite (Sauce Labs My Demo App)

| Tag | Flow | Covers |
|---|---|---|
| smoke | `login` | valid login, menu switches to Log Out |
| smoke | `catalog_browse` | product grid, product page name and price, back |
| smoke | `add_to_cart` | quantity +1, add to cart, header badge, cart contents |
| regression | `sort_products` | price ascending and name descending reorder the grid |
| regression | `cart_remove` | removing the only item shows the empty cart |
| regression | `checkout_complete` | signed-out checkout: login prompt, shipping, payment, review, order placed |
| regression | `checkout_validation` | empty shipping form shows field errors and does not continue |
| regression | `logout` | confirm dialog, lands on the login screen, menu shows Log In (app 2.3.0 shows no logged-out message) |
| regression | `login_locked_out` | locked-out user is refused |
| regression | `login_validation` | empty username / password errors |

PRs that touch demo or shared code run demo smoke; the full suite runs nightly and on demand.

### DAZN suite (real phone)

| Tag | Flow | Covers |
|---|---|---|
| smoke | `sign_in` | clears data, logs in from scratch, notification permission dialog → Allow, home header (logo, search, profile) and footer (4 tabs, Home selected) |
| smoke | `profile_settings` | Profile & Settings opens and every option is listed |
| regression | `profile_settings_tour` | opens each Profile & Settings option, checks the right page opened, screenshot, back |

Other DAZN tests start with `subflows/ensure_signed_in.yaml`: it relaunches the app keeping its data
and only logs in if the landing page shows, so tests reuse the session instead of logging in each time.

The tour never taps anything that changes the account or leaves the app (Log out, Delete Account,
cookie choices, team changes, the browser link), and never screenshots "Edit my profile" (real name
and email). Screens recorded on a Galaxy S25 (Android 17), DAZN 2.53.94.

## CI: four workflows

| Workflow (file) | Trigger | Time | Runs on |
|---|---|---|---|
| **Pr-verification** (`pr-checks.yml`) | every PR and push to `main` | ~30 s | GitHub cloud, no emulator |
| **Demo-e2e-emulator-docker** (`demo-e2e.yml`) | PRs touching demo/shared files (smoke); nightly + manual (`smoke,regression`) | 4 / 15 min | GitHub cloud (Docker emulator, VPN if `WG_CONF_<REGION>` is set) |
| **DAZN-e2e-physical** (`dazn-device.yml`) | manual only (optional API tests first) | depends | GitHub cloud → your phone over Tailscale (adb on port 5555) |
| **Web-e2e-toolshop** (`web-e2e.yml`) | PRs touching `web/`; nightly + manual (optional `grep` tag, Toolshop version) | ~5 min | GitHub cloud: typecheck + lint, Toolshop in Docker, all Playwright projects |

The demo, DAZN and web workflows end with a **Publish-allure-reports** job (`publish-allure.yml`, see below).

**`pr-checks`** is the gate. Run the same thing locally with `tools/pr_checks.sh`. It fails a PR when:

| Check | Catches |
|---|---|
| Flow tree | a referenced flow/script is missing, or a flow has no commands (empty placeholder) |
| Selectors | `${output.sel.X}` / `${output.id.X}` used in a flow but not defined, in **any** language block; invalid regexes |
| YAML / JS / shell syntax | files that don't parse |
| Executable bits | a script committed without `+x` (CI "Permission denied") |
| Forbidden files | committed `env/*.env`, `docker/vpn/*.conf`, `.apk`/`.aab`/`.ipa`/keystores |
| Credentials | a filled `EMAIL`/`PASSWORD`/`TOKEN` in a DAZN env template |
| Env templates | a template missing `REGION`, `COUNTRY_CODE`, `LOCALE` or `ANDROID_APP_ID` |

**Branch protection:** `main` is protected by a ruleset (Settings → Rules → Rulesets): changes go
through a pull request, force pushes and deletion are blocked, and the **`static`** check (the job in
`pr-checks.yml`) must pass before merging. Keep it the **only** required check: `demo-e2e` and `web-e2e` skip PRs
that don't touch their files, and a skipped required check blocks the merge forever. For demo, DAZN or
web changes, wait for that workflow's run to be green before merging.

### Allure report (GitHub Pages)

`demo-e2e`, `dazn-device` and `web-e2e` each end with a `report` job (`publish-allure.yml`). For the Maestro
targets it turns the run into an Allure report: one test per flow, one step per screenshot, Maestro's
failure screenshot on failed flows, and `smoke`/`regression` suites. The web suite writes Allure results
directly (`allure-playwright`), with traces, screenshots and videos attached to failed tests. The report is published to the `gh-pages` branch, and the run summary
gets an **Open the report** link.

| URL | What |
|---|---|
| `https://<owner>.github.io/maestro-suite-demo/` | index: latest report per target |
| `.../demo/<run>/`, `.../dazn/<run>/`, `.../web/<run>/` | one report per run (last 20 kept) |
| `.../demo/latest/`, `.../dazn/latest/`, `.../web/latest/` | newest run |

Trends and flaky-flow history build up from the second run on.

**One-time setup:** Settings → Pages → Source: *Deploy from a branch* → `gh-pages` / `(root)`
(the branch appears after the first publish).

**Visibility:** GitHub Pages sites are **public** on free plans, and on paid plans unless you use
Enterprise Cloud access control. The DAZN report includes screenshots of the DAZN app signed in with
your test account. Only screenshots are published, never Maestro's command logs (they contain typed
text). The zipped artifact is still uploaded as before.

Locally: `python3 tools/build_allure_results.py reports reports/allure-results --target demo`, then
`npx allure-commandline generate reports/allure-results -o reports/allure --clean` (needs Java).

Secrets: `DAZN_EMAIL`, `DAZN_PASSWORD` (DAZN test account), optional `WG_CONF_DE` (demo VPN).
Without the VPN secret the demo job still runs, with a warning, and switches the region gate off.

**DAZN phone over Tailscale.** `dazn-device` runs on a GitHub-hosted runner. The runner joins your
Tailscale network as an ephemeral `tag:ci` device and connects to the phone with network adb. Nothing
runs on your Mac.

One-time setup:
1. Tailscale on the phone (key expiry disabled on its Machines entry).
2. Tailscale access policy: `tag:ci` may reach **only** `phone:5555`, with a `tests` block that rejects
   any wider rule.
3. Tailscale OAuth client (Settings → Trust credentials): scope **Auth Keys** write, tag `tag:ci`.
4. A dedicated adb key the phone has approved. Make it with `adb keygen`, then connect once using only
   that key (separate `HOME` and `ANDROID_ADB_SERVER_PORT`) and tick "Always allow".
5. Repo secrets: `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`, `PHONE_TS_IP`, `ADB_KEY`, `ADB_KEY_PUB`,
   plus `DAZN_EMAIL` / `DAZN_PASSWORD`.

Before each run: the phone is awake, unlocked, on Wi-Fi and connected to Tailscale, and
`adb tcpip 5555` is active. It resets when the phone reboots, so plug in USB and run it again.
The job checks each of these and stops with a message naming the one that failed. It also checks the
hardware serial (`DAZN_DEVICE_SERIAL`, default `R3CY20S5QWN`), so a wrong IP can't test another device.

Never expose adb to the internet with a router port-forward: anyone reaching port 5555 could control
the phone.

**One automation session at a time.** Android allows a single UI-automation connection. Tools that
inspect the phone (Maestro Studio, MCP servers, uiautomator dumps) can leave a background program
holding it, and then Maestro fails with "driver did not start up in time". The job's **Free the
phone's UI automation** step stops such leftovers before every run, and **Diagnose the phone** logs
the phone's side when a run fails.

## Known limits

- **DAZN on emulators/device clouds:** not possible with the sealed store build. A QA build with
  sealing disabled would be needed.
- **iOS:** needs a simulator `.app` build; no iOS job until one exists.
- **Selectors (DAZN):** login, home and Profile & Settings were recorded on the device. Profile &
  Settings rows have no IDs (Compose without test tags), so they match on English text; keys a
  language block lacks fall back to English. Values marked `VERIFY` in `strings.js` are still guesses.
- **WebViews:** the in-app web pages (Help, Terms, ...) lose their Android resource-id once loaded.
  Tests check the native title/close button around them, not the web content.
- **Docker emulator image:** `budtmo/docker-android` tag and its adb port are verified on first run.
- **Credentials in logs:** `inputText` values can appear in Maestro debug output. Keep `reports/`
  private.
- **Toolshop (web):** Testsmith's app, licensed for private, non-commercial use. It is never committed
  or hosted here: `web/toolshop.sh` fetches its compose file at a pinned commit. Its prebuilt images
  are mixed-architecture (API/UI Intel-only, web server ARM-only), so CI emulates the ARM one with QEMU;
  on an Apple Silicon Mac, Docker runs the Intel ones under emulation (slower first start).
- **Terms:** the DAZN target is a personal portfolio project. Keep the repo private, use an account
  you are entitled to use, and never publish DAZN's APK.
