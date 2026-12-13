// Expected UI copy per language -> output.str
// Maestro's JS sandbox cannot import other files, so all locales live here.
//
// Values are REGEXES matched against the FULL element text (Maestro semantics).
// Use ".*x.*" for contains, "a|b" for alternatives, "(?i)" for case-insensitive.
//
// !!! VERIFY EVERY VALUE against the real app with `maestro studio` or
// `maestro hierarchy`. These are best guesses, not captured from the app.

var STRINGS = {
  en: {
    // Profile & Settings (recorded on the app, 13 Dec 2026; app language English).
    // These screens are Compose without test tags, so rows can only be matched by text.
    profileTitle: 'Profile & Settings',
    profileEdit: 'Edit',
    profileMyFavorite: 'My favorite',
    profileFollowing: 'Following',
    profileReminders: 'My reminders',
    profileDownloads: 'Downloads',
    profileMyAccount: 'My account',
    profileSettings: 'Settings',
    profileHelp: 'Help & info',
    profileHomeCountry: 'Home country',
    profileCurrentLocation: 'Current location',
    profileLanguage: 'Language',
    profileLogout: 'Log out',
    profileAppVersion: 'DAZN™ for Android v .*',
    downloadsTitle: 'DOWNLOADS',
    settingsDownloadQuality: 'Download Quality',
    downloadQualityTitle: 'DOWNLOAD QUALITY',
    settingsAccountSettings: 'Account settings',
    settingsDeleteAccount: 'Delete Account',
    settingsCookies: 'Privacy cookie preferences',
    helpHelp: 'Help',
    helpTerms: 'Terms & conditions',
    helpPrivacy: 'Privacy policy and cookie notice',
    helpLicences: 'Software licences',
    contentCountryTitle: 'Content Country',
    languageTitle: 'Change Language',
    editProfileTitle: 'Edit my profile',
    editTeamTitle: 'Edit my team',
    sheetClose: 'Close',               // content description of the X on bottom sheets

    consentAccept: 'Accept( All| all)?( Cookies| cookies)?|I Accept|Agree',
    signInEntry: '(?i)sign in|log in',
    emailField: '(?i)email( address)?',
    passwordField: '(?i)password',
    signInSubmit: '(?i)sign in|log in|continue',
    homeMarker: '(?i)home',
    tabHome: '(?i)home',
    tabSchedule: '(?i)schedule',
    tabSearch: '(?i)search',
    tabAccount: '(?i)my account|account|more',
    searchField: '(?i)search.*',
    signOut: '(?i)sign out|log out',
    playButton: '(?i)play|watch( now)?|resume',
    offlineError: '(?i).*(no internet|offline|connection).*',
    osPermissionDeny: "(?i)don.t allow|deny",
    landingLogin: 'Log in',                      // confirmed on device
    landingExplore: 'Explore',                   // confirmed on device
    emailContinue: 'Get started|Continue|Next'   // from your earlier working login flow
  },
  de: {
    consentAccept: 'Alle akzeptieren|Akzeptieren|Zustimmen',
    signInEntry: '(?i)anmelden|einloggen',
    emailField: '(?i)e-mail( adresse|-adresse)?',
    passwordField: '(?i)passwort',
    signInSubmit: '(?i)anmelden|einloggen|weiter',
    homeMarker: '(?i)startseite|home',
    tabHome: '(?i)startseite|home',
    tabSchedule: '(?i)programm|spielplan|zeitplan',
    tabSearch: '(?i)suche|suchen',
    tabAccount: '(?i)mein konto|konto|mehr',
    searchField: '(?i)such.*',
    signOut: '(?i)abmelden|ausloggen',
    playButton: '(?i)abspielen|ansehen|jetzt ansehen|fortsetzen',
    offlineError: '(?i).*(keine internet|offline|verbindung).*',
    osPermissionDeny: '(?i)nicht zulassen|nicht erlauben|ablehnen',
    landingLogin: 'Anmelden',                    // VERIFY on a German-language device
    landingExplore: 'Entdecken',                 // VERIFY
    emailContinue: 'Weiter|Los geht.s'           // "Weiter" from your earlier flow; VERIFY the rest
  },
  pl: {
    consentAccept: 'Akceptuj( wszystkie)?|Zgadzam się',
    signInEntry: '(?i)zaloguj( się)?',
    emailField: '(?i)(adres )?e-mail',
    passwordField: '(?i)hasło',
    signInSubmit: '(?i)zaloguj( się)?|dalej',
    homeMarker: '(?i)strona główna|home',
    tabHome: '(?i)strona główna|home',
    tabSchedule: '(?i)harmonogram|terminarz',
    tabSearch: '(?i)szukaj|wyszukaj',
    tabAccount: '(?i)moje konto|konto|więcej',
    searchField: '(?i)szukaj.*',
    signOut: '(?i)wyloguj( się)?',
    playButton: '(?i)odtwórz|oglądaj|wznów',
    offlineError: '(?i).*(brak internetu|offline|połączeni).*',
    osPermissionDeny: '(?i)nie zezwalaj|odmów',
    landingLogin: 'Zaloguj się|Zaloguj',         // VERIFY on a Polish-language device
    landingExplore: 'Odkrywaj|Przeglądaj',       // VERIFY
    emailContinue: '(?i)dalej|kontynuuj|rozpocznij'  // VERIFY
  }
};

var lang = String(output.cfg.locale).split(/[_-]/)[0].toLowerCase();
if (!STRINGS[lang]) {
  throw new Error('No strings for locale "' + output.cfg.locale + '". Add a "' + lang + '" block to scripts/strings.js');
}
// Keys a language block doesn't define fall back to English. The DAZN app language is set per
// account (the test account is English in every region), so English copy is usually right;
// add a key to a language block once you have verified it on a device in that language.
var merged = {};
for (var k in STRINGS.en) merged[k] = STRINGS.en[k];
for (var k2 in STRINGS[lang]) merged[k2] = STRINGS[lang][k2];
output.str = merged;
