// Demo target UI copy -> output.str
// Taken from the app's own res/values/strings.xml (saucelabs/my-demo-app-android),
// so these are exact, not guesses. The app ships English only.

var STRINGS = {
  en: {
    productsTitle: 'Products',
    loginMenuItem: 'Log In',
    logoutMenuItem: 'Log Out',
    loginTitle: 'Login',
    usernameRequired: 'Username is required',
    passwordRequired: 'Enter Password',
    lockedOut: 'Sorry this user has been locked out.'
  }
};

var lang = String(output.cfg.locale).split(/[_-]/)[0].toLowerCase();
if (!STRINGS[lang]) {
  throw new Error('Demo app is English-only; set LOCALE=en_US (got "' + output.cfg.locale + '")');
}
output.str = STRINGS[lang];
