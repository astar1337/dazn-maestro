// Semantic name -> selector, per platform -> output.sel
// Flows only ever reference output.sel.<name>; no raw strings in YAML.
//
// Store builds have no test IDs, so selectors are locale text from output.str.
// If you get builds with testIDs / accessibility IDs, switch the affected flows
// to `tapOn: { id: ${output.sel.x} }` and put the IDs in the platform blocks below.
// That is the single biggest stability win available.

var s = output.str;
var platform = String(maestro.platform).toLowerCase(); // "android" | "ios" | "web"

var common = {
  consentAccept: s.consentAccept,
  signInEntry: s.signInEntry,
  emailField: s.emailField,
  passwordField: s.passwordField,
  signInSubmit: s.signInSubmit,
  homeMarker: s.homeMarker,
  tabHome: s.tabHome,
  tabSchedule: s.tabSchedule,
  tabSearch: s.tabSearch,
  tabAccount: s.tabAccount,
  searchField: s.searchField,
  signOut: s.signOut,
  playButton: s.playButton,
  offlineError: s.offlineError,
  osPermissionDeny: s.osPermissionDeny,
  // Player time label, e.g. 0:42 / 12:05 / 1:02:03
  elapsedTime: '\\d{1,2}:\\d{2}(:\\d{2})?'
};

var android = {
  // Example override once IDs exist:
  // playButton: 'com.dazn:id/play_button'
};

var ios = {
  // Example override once accessibility IDs exist:
  // playButton: 'player.play'
};

var overrides = platform === 'ios' ? ios : android;
var sel = {};
for (var k in common) sel[k] = common[k];
for (var k2 in overrides) sel[k2] = overrides[k2];
output.sel = sel;
