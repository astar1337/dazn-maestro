// Demo target lookup tables (same pattern as the DAZN target):
//   output.sel.<name> -> TEXT selectors (from strings.js)
//   output.id.<name>  -> ID selectors (full resource-ids, from the app's layout XML)

var s = output.str;
var platform = String(maestro.platform).toLowerCase();

output.sel = {
  productsTitle: s.productsTitle,
  loginMenuItem: s.loginMenuItem,
  logoutMenuItem: s.logoutMenuItem,
  loginTitle: s.loginTitle,
  usernameRequired: s.usernameRequired,
  passwordRequired: s.passwordRequired,
  lockedOut: s.lockedOut
};

var PKG = 'com.saucelabs.mydemoapp.android:id/';
var ids = {
  android: {
    menu: PKG + 'menuIV',              // hamburger menu (top left)
    productsTitle: PKG + 'productTV',  // "Products" header on the catalog
    username: PKG + 'nameET',
    password: PKG + 'passwordET',
    loginButton: PKG + 'loginBtn',
    usernameError: PKG + 'nameErrorTV',
    passwordError: PKG + 'passwordErrorTV'
  },
  ios: {}
};
output.id = ids[platform] || {};

for (var key in output.sel) {
  if (output.sel[key] === undefined) {
    throw new Error('Missing string "' + key + '" for locale ' + output.cfg.locale + ' in targets/demo/scripts/strings.js');
  }
}
