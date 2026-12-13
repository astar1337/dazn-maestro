// Demo target UI copy -> output.str
// Taken from the app's own source (saucelabs/my-demo-app-android: res/values/strings.xml,
// MainActivity's dialogs, BaseActivity's product list), so these are exact, not guesses.
// The app ships English only. Values are regexes matched against the full element text.

var STRINGS = {
  en: {
    // Navigation / auth
    productsTitle: 'Products',
    loginMenuItem: 'Log In',
    logoutMenuItem: 'Log Out',
    catalogMenuItem: 'Catalog',
    loginTitle: 'Login',
    usernameRequired: 'Username is required',
    passwordRequired: 'Enter Password',
    lockedOut: 'Sorry this user has been locked out.',
    logoutConfirm: '(?i)logout',                  // dialog button "LOGOUT" (may render upper-case)
    loggedOut: 'You are Successfully logged out.',
    dialogOk: '(?i)ok',

    // Catalog / product
    backpack: 'Sauce Labs Backpack',
    backpackPrice: '\\$ 29\\.99',
    cheapestProduct: 'Sauce Labs Onesie',          // $ 7.99
    lastByNameDesc: 'Test\\.allTheThings\\(\\) T-Shirt',
    addToCart: 'Add to cart',
    sortPriceAsc: 'Price - Ascending',
    sortNameDesc: 'Name - Descending',

    // Cart
    myCart: 'My Cart',
    noItems: 'No Items',
    removeItem: 'Remove Item',
    proceedToCheckout: 'Proceed To Checkout',
    twoItems: '2 Items',

    // Checkout
    toPayment: 'To Payment',
    reviewOrder: 'Review Order',
    placeOrder: 'Place Order',
    checkoutComplete: 'Checkout Complete',
    continueShopping: 'Continue Shopping',
    fullNameRequired: 'Please provide your full name.',
    addressRequired: 'Please provide your address.'
  }
};

var lang = String(output.cfg.locale).split(/[_-]/)[0].toLowerCase();
if (!STRINGS[lang]) {
  throw new Error('Demo app is English-only; set LOCALE=en_US (got "' + output.cfg.locale + '")');
}
output.str = STRINGS[lang];
