# dazn-maestro

A Maestro E2E framework that runs **two app targets on two kinds of infrastructure**:

| Target | App | Where it runs | Why |
|---|---|---|---|
| `dazn` | DAZN store app (Android) | **Real phone** via a self-hosted GitHub runner | The store build is app-sealed: it detects emulators and kills itself |
| `demo` | [Sauce Labs My Demo App](https://github.com/saucelabs/my-demo-app-android) | **GitHub cloud**: Docker + Android emulator (+ WireGuard VPN) | Not sealed, no native code: runs on x86 emulators, so it exercises the full cloud pipeline |

Both share one runner (`run.sh`), one config layer (`scripts/config.js`), the region gate and the
reporting. Each target owns its flows, subflows, UI strings and selectors.

## Why two targets

The DAZN Android store build installs on cloud emulators and then dies within seconds: app-sealing
runtime protection detects the emulator. That was diagnosed from `install-multiple` → launch →
process gone (see the git history of `apk-check.yml`). So:

- **DAZN** tests run where the app really works: a physical phone.
- **The demo app** shows the parts DAZN can't: containerised emulators, VPN egress per market,
  and a region gate, on every PR, without anyone's hardware.

The demo app's content does not change by region, so the VPN there proves the **infrastructure**
(traffic exits in the chosen country, the gate passes), not region-specific app behaviour.

## Layout

```
targets/
├── dazn/
│   ├── flows/            config.yaml (workspace), smoke/, regression/
│   ├── subflows/         bootstrap (config → strings → selectors), launch, login, ...
│   ├── platform/         android/ and ios/ specifics
│   └── scripts/          strings.js (UI copy per language), selectors.js (output.sel / output.id)
└── demo/
    ├── flows/            smoke/login, regression/login_locked_out, regression/login_validation
    ├── subflows/         bootstrap (+ region gate), launch_clean, open_login, login
    └── scripts/          strings.js, selectors.js (IDs and copy taken from the app's source)
scripts/                  shared: config.js (env → output.cfg), playback.js, api/*.js
subflows/assert_region.yaml   shared region gate
env/<target>-<region>.env.example   committed templates; your real copies are gitignored
api/                      DAZN API contract tests (Playwright), skip until endpoints are configured
docker-compose.yml        emulator + Maestro;  docker-compose.vpn.yml adds the WireGuard overlay
tools/                    write_env.sh (CI env files), fetch_demo_app.sh, frame_check.sh, ...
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
| regression | `logout` | confirm dialog, logged-out message, menu shows Log In |
| regression | `login_locked_out` | locked-out user is refused |
| regression | `login_validation` | empty username / password errors |

PRs that touch demo or shared code run demo smoke; the full suite runs nightly and on demand.

## CI: three workflows

| Workflow | Trigger | Time | Runs on |
|---|---|---|---|
| `pr-checks` | every PR and push to `main` | ~30 s | GitHub cloud, no emulator |
| `demo-e2e` | PRs touching demo/shared files (smoke); nightly + manual (`smoke,regression`) | 4 / 15 min | GitHub cloud (Docker emulator, VPN if `WG_CONF_<REGION>` is set) |
| `dazn-device` | manual only (`api` → `dazn-device`) | depends | GitHub cloud → your self-hosted Mac + phone |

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

Make **only `pr-checks`** a required status check (Settings → Branches → branch protection on `main`).
`demo-e2e` skips PRs that don't touch its files, and a skipped required check blocks the merge.

### Allure report (GitHub Pages)

`demo-e2e` and `dazn-device` each end with a `report` job (`publish-allure.yml`). It turns the run into an
Allure report: one test per flow, one step per screenshot, Maestro's failure screenshot on failed flows,
and `smoke`/`regression` suites. The report is published to the `gh-pages` branch, and the run summary
gets an **Open the report** link.

| URL | What |
|---|---|
| `https://<owner>.github.io/dazn-maestro/` | index: latest report per target |
| `.../demo/<run>/`, `.../dazn/<run>/` | one report per run (last 20 kept) |
| `.../demo/latest/`, `.../dazn/latest/` | newest run |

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

**Self-hosted runner:** Settings → Actions → Runners → New self-hosted runner (macOS). Keep the
phone plugged in and unlocked. The job picks the phone with `tools/pick_device.sh`: it prefers the
serial in the repo variable `DAZN_DEVICE_SERIAL` (default `R3CY20S5QWN`), and fails with a clear
message if the phone is missing, unauthorised or doesn't have the app installed. Only use self-hosted runners on a **private** repository: on a
public one, anyone opening a PR can run code on your Mac.

## Known limits

- **DAZN on emulators/device clouds:** not possible with the sealed store build. A QA build with
  sealing disabled would be needed.
- **iOS:** needs a simulator `.app` build; no iOS job until one exists.
- **Selectors (DAZN):** text values in `targets/dazn/scripts/strings.js` beyond the login screen
  are still unverified guesses.
- **Docker emulator image:** `budtmo/docker-android` tag and its adb port are verified on first run.
- **Credentials in logs:** `inputText` values can appear in Maestro debug output. Keep `reports/`
  private.
- **Terms:** the DAZN target is a personal portfolio project. Keep the repo private, use an account
  you are entitled to use, and never publish DAZN's APK.
