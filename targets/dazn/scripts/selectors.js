// Two lookup tables. Flows reference names, never raw values.
//
//   output.sel.<name>  -> TEXT selectors (regex, from strings.js, change per language)
//                         usage: - tapOn: ${output.sel.emailField}
//
//   output.id.<name>   -> ID selectors (resource-id / accessibilityIdentifier,
//                         same in every language, differ per platform)
//                         usage: - tapOn:
//                                    id: ${output.id.signInEntry}
//
// Prefer an id whenever the inspector shows a readable one (not obfuscated like "a3f").

var s = output.str;
var platform = String(maestro.platform).toLowerCase(); // "android" | "ios"

output.sel = {
  consentAccept: s.consentAccept,
  signInEntry: s.signInEntry,
  emailField: s.emailField,
  emailContinue: s.emailContinue,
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
  landingLogin: s.landingLogin,
  landingExplore: s.landingExplore,
  // Player time label, e.g. 0:42 / 12:05 / 1:02:03 (not language-specific)
  elapsedTime: '\\d{1,2}:\\d{2}(:\\d{2})?'
};

var ids = {
  android: {
    // Landing page (recorded on Galaxy S25 / Android 17, 13 Dec 2026)
    landingButton: 'LpButton',        // shared by Explore + Log in; ALWAYS pair with text
    landingButtonText: 'LpButtonText',// the label inside each LpButton ("Explore" / "Log in")
    browseSignIn: 'toolbar_sign_in',  // sign-in in the toolbar of the Explore/browse page

    // Login step 1: "Log in or sign up" (email)
    emailField: 'EmailAddressField',
    emailSubmit: 'GetStartedButton',  // "Get started"

    // Login step 2: "Welcome back!" (password)
    loginHeader: 'HeaderTitle',       // "Log in to DAZN"
    editEmail: 'EditEmailAddressIcon',
    passwordField: 'PasswordField',
    passwordToggle: 'iconPasswordVisibility',
    loginSubmit: 'LoginButtonInWelcomeBack', // "Log in", disabled until a password is typed
    forgotPassword: 'ForgotPasswordButton',

    // Android notification permission dialog (system UI, same IDs in every language)
    permissionAllow: 'com.android.permissioncontroller:id/permission_allow_button',
    permissionDeny: 'com.android.permissioncontroller:id/permission_deny_button',

    // Home: header (recorded 13 Dec 2026). Classic views, so full resource ids
    homeHeader: 'com.dazn:id/home_toolbar_app_bar',
    headerSearch: 'com.dazn:id/search_wrapper',
    headerProfile: 'com.dazn:id/toolbar_user_profile',
    headerAvatar: 'com.dazn:id/user_profile_avatar',
    // (the Cast button has no id and only shows when a Cast device is on the network: not asserted)

    // Home: footer / bottom navigation
    footerNav: 'com.dazn:id/bottom_navigation_app_bar',
    tabHome: 'com.dazn:id/bottom_nav_home',
    tabScores: 'com.dazn:id/bottom_nav_stats_scores',
    tabForYou: 'com.dazn:id/bottom_nav_for_you',
    tabSchedule: 'com.dazn:id/bottom_nav_schedule'
  },
  ios: {}
};
output.id = ids[platform] || {};

// Fail at bootstrap, naming the key, instead of a 20s timeout looking for text "undefined"
for (var key in output.sel) {
  if (output.sel[key] === undefined) {
    throw new Error('Missing string "' + key + '" for locale ' + output.cfg.locale +
      ': add it to that block in targets/dazn/scripts/strings.js');
  }
}