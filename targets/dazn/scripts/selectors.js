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
  // Profile & Settings (text: these Compose rows have no ids)
  profileTitle: s.profileTitle,
  profileEdit: s.profileEdit,
  profileMyFavorite: s.profileMyFavorite,
  profileFollowing: s.profileFollowing,
  profileReminders: s.profileReminders,
  profileDownloads: s.profileDownloads,
  profileMyAccount: s.profileMyAccount,
  profileSettings: s.profileSettings,
  profileHelp: s.profileHelp,
  profileHomeCountry: s.profileHomeCountry,
  profileCurrentLocation: s.profileCurrentLocation,
  profileLanguage: s.profileLanguage,
  profileLogout: s.profileLogout,
  profileAppVersion: s.profileAppVersion,
  downloadsTitle: s.downloadsTitle,
  settingsDownloadQuality: s.settingsDownloadQuality,
  downloadQualityTitle: s.downloadQualityTitle,
  settingsAccountSettings: s.settingsAccountSettings,
  settingsDeleteAccount: s.settingsDeleteAccount,
  settingsCookies: s.settingsCookies,
  helpHelp: s.helpHelp,
  helpTerms: s.helpTerms,
  helpPrivacy: s.helpPrivacy,
  helpLicences: s.helpLicences,
  contentCountryTitle: s.contentCountryTitle,
  languageTitle: s.languageTitle,
  editProfileTitle: s.editProfileTitle,
  editTeamTitle: s.editTeamTitle,
  sheetClose: s.sheetClose,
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
    tabSchedule: 'com.dazn:id/bottom_nav_schedule',

    // Profile & Settings and the pages it opens (recorded 13 Dec 2026)
    profileCard: 'userProfileCard',                                  // Compose test tag
    remindersToolbar: 'com.dazn:id/alerts_management_toolbar',      // My reminders -> Event Reminders
    myAccountRoot: 'com.dazn:id/manage_subscription_root',          // My account -> "continue on a web browser"
    myAccountWebButton: 'com.dazn:id/my_account_button',            // opens the browser: never tapped
    settingsToolbar: 'com.dazn:id/settings_toolbar',                // Settings (and its sub-pages)
    settingsItemHeader: 'com.dazn:id/clickable_item_header',        // Account settings -> Delete Account
    cookieSheet: 'com.dazn:id/pc_layout',                            // OneTrust cookie preferences sheet
    cookieAccept: 'com.dazn:id/btn_allow_all',                      // never tapped (changes consent)
    cookieEssential: 'com.dazn:id/btn_reject_PC',                   // never tapped
    cookieConfirm: 'com.dazn:id/btn_confirm_choices',               // never tapped
    helpTitle: 'com.dazn:id/title_tv',                               // Help (HelpActivity), native title
    helpClose: 'com.dazn:id/close_btn',                              // native close button
    // Not usable: web views lose their resource-id once the page loads (Chromium takes over the
    // accessibility tree): com.dazn:id/web_view (Help), com.dazn:id/licence_web_view (licences).
    followingToolbar: 'com.dazn:id/managed_favourites_toolbar',     // Following
    followingAddMore: 'com.dazn:id/add_more',
    profileName: 'profilePageItemNAME',                              // Edit my profile (Compose test tags)
    profileEmail: 'profilePageItemEMAIL_ADDRESS',
    profileAge: 'profilePageItemAGE',
    profileGender: 'profilePageItemGENDER',
    profilePhone: 'phoneLayoutTitle'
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