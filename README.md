# dazn-maestro

Maestro E2E framework for the DAZN native apps (Android + iOS), with:
- per-market runs (region gate, region-matched accounts, locale strings)
- optional API layer: in-flow preconditions and cross-checks, plus standalone contract tests
- DRM-safe playback checks (elapsed time), with an opt-in pixel check for non-DRM content
- Android in Docker behind a WireGuard VPN sidecar; iOS on macOS

> **Status: scaffold.** The structure, runner, Docker and CI are complete. Every
> selector, deep link and API endpoint is a placeholder until verified against
> the real app (see *First-time setup*). Nothing here was run against DAZN.

## Layout

```
flows/            config.yaml (workspace root) + smoke/ and regression/ flows
subflows/         bootstrap (env -> cfg, strings, selectors, region gate), launch, login, ...
platform/         android/ and ios/ specifics (system dialogs, back navigation)
scripts/          GraalJS for runScript: config, strings, selectors, playback, api/*
api/              Playwright contract tests (no device), run first in CI
env/              <region>.env.example templates -> copy to <region>.env (gitignored)
docker/           maestro image + entrypoint, vpn/ WireGuard templates
tools/            frame_check.sh (pixels), logcat_player_state.sh (optional signal)
run.sh            single entry point: --platform --region --tags --device
docker-compose.yml  vpn + android emulator + maestro (Linux + KVM)
.github/workflows/e2e.yml  api -> android -> ios
```

## How it fits together

1. `run.sh --region de` loads `env/de.env` and passes every variable to Maestro with `-e`.
2. Every flow's `onFlowStart` runs `subflows/bootstrap.yaml`:
   - `scripts/config.js` maps env into `output.cfg` (the only place env is read)
   - `scripts/strings.js` loads the locale's UI copy into `output.str`
   - `scripts/selectors.js` builds `output.sel` per platform. **Flows only use `output.sel.*`.**
   - the region gate checks the exit country and fails fast if the VPN is wrong
3. Flows are structural: "a rail exists", "time advances", never "event X is on".
   Content changes by geo and by day.

## First-time setup

1. **Env:** `cp env/de.env.example env/de.env` and fill in the account, app IDs and deep links.
   Use a test account **registered in that country**. Under EU portability, a PL account
   on a DE IP gets the PL catalogue.
2. **Selectors:** start the app, run `maestro studio` (or `maestro hierarchy`) and fix
   every value in `scripts/strings.js`. They are educated guesses. If you get builds
   with testIDs or accessibility IDs, put them in the platform blocks of
   `scripts/selectors.js` and switch the affected flows to `id:` selectors.
3. **Deep links:** capture a real share link or intent for an event, a VOD and
   (optionally) a non-DRM clip.
4. **API (optional):** proxy the app through Charles or mitmproxy and fill in `API_BASE`,
   `AUTH_PATH`, `TOKEN_FIELD` and the rest. Adapt the request body in
   `scripts/api/auth.js` and `api/tests/helpers.ts`. Replace the placeholder schemas in
   `api/schemas/`. While `API_BASE` is empty, API steps are skipped, not failed.

## Running

```bash
# Local Android (emulator or device already running, app installed)
./run.sh --platform android --region de --tags smoke

# Local iOS (needs a SIMULATOR .app build: App Store IPAs won't install on simulators)
./run.sh --platform ios --region de --tags smoke --device <SIM_UDID>

# Regression, including the opt-in pixel check (non-DRM content only)
./run.sh --platform android --region de --tags regression,pixels

# Android in Docker behind a DE VPN (Linux host with /dev/kvm)
cp docker/vpn/de.conf.example docker/vpn/de.conf   # fill in
mkdir -p apps && cp /path/to/dazn.apk apps/dazn.apk
docker compose --env-file env/de.env up --build --abort-on-container-exit --exit-code-from maestro
# watch the emulator: http://localhost:6080

# API contract tests
cd api && npm install && set -a && source ../env/de.env && set +a && npx playwright test
```

Reports go to `reports/`: JUnit per platform and region, Maestro debug output
(screenshots and logs per command), and frames for the pixel check.

## Tags

| tag | meaning | default |
|---|---|---|
| `smoke` | every PR | included via `--tags smoke` |
| `regression` | nightly | |
| `pixels` | screenshot motion check, non-DRM content only | excluded unless in `--tags` |
| `android-only` | e.g. airplane mode | excluded on iOS |
| `flaky` | quarantine | always excluded (`flows/config.yaml`) |

## Playback: why not pixels

Widevine L1 and FairPlay render to secure surfaces, which every screenshot API
(Maestro, `adb screencap`, XCUITest) returns as black. A working and a broken
player look the same. `subflows/assert_playing.yaml` reads the elapsed-time label
twice, six seconds apart, and asserts that it advanced. Use VOD or catch-up content:
live streams often have no elapsed label. `@pixels` + `tools/frame_check.sh` checks
for non-black and changing frames, and only makes sense for unprotected content or
debug builds without `FLAG_SECURE`.

## Known limits (read before promising coverage)

- **iOS real devices:** not officially supported by Maestro. Simulators need a simulator
  `.app` build. For real iPhones, use a device cloud (BrowserStack, TestingBot) with an IPA
  you're allowed to upload.
- **Emulators:** DAZN may block or degrade playback on emulators (Widevine L3,
  emulator/root detection). Playback flows are most trustworthy on real devices.
- **VPN detection:** commercial VPN ranges get blocked. If the region gate passes but the
  app shows a VPN error, the exit is detected.
- **Region gate and VPN apps:** the geo check runs from the Maestro host. With a VPN
  *app* on a real device, the host and device exit differently: set `REGION_GATE=off`.
- **Credentials in logs:** `inputText` values can appear in Maestro debug output. Keep
  `reports/` out of public artifacts, or use throwaway test accounts.
- **Terms:** getting around geo restrictions breaches DAZN's consumer terms. Use company
  test accounts with approval.

## Verify on first run

These parts depend on tool or app details this scaffold couldn't check:
- `ANDROID_APP_ID` / `IOS_APP_ID`
- all of `scripts/strings.js`
- the locale switch in `docker/maestro/entrypoint.sh` (needs a rootable google_apis image)
- `budtmo/docker-android` tag and env names, the WireGuard `PostUp` route for noVNC
- `wg-quick` on GitHub macOS runners
- Maestro flags `--debug-output` and top-level `--device` against your installed CLI version
  (`maestro --help`). Pinned in Docker: `MAESTRO_VERSION=2.13.0`.
