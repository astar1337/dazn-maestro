// Demo target lookup tables (same pattern as the DAZN target):
//   output.sel.<name> -> TEXT selectors (from strings.js)
//   output.id.<name>  -> ID selectors (full resource-ids, from the app's layout XML)

var s = output.str;
var platform = String(maestro.platform).toLowerCase();

// Every string is also a text selector under the same name
output.sel = {};
for (var k in s) output.sel[k] = s[k];

var PKG = 'com.saucelabs.mydemoapp.android:id/';
var ids = {
  android: {
    // Header (every screen)
    menu: PKG + 'menuIV',                  // hamburger menu
    sort: PKG + 'sortIV',                  // sort button (catalog)
    cart: PKG + 'cartRL',                  // cart icon
    cartBadge: PKG + 'cartTV',             // number of items in cart

    // Catalog / product detail
    productsTitle: PKG + 'productTV',      // screen title ("Products", product name, "My Cart")
    productImage: PKG + 'productIV',       // catalog grid image: the only tappable part of an item
    productTitle: PKG + 'titleTV',         // product name in a grid / cart row
    price: PKG + 'priceTV',
    plus: PKG + 'plusIV',
    quantity: PKG + 'noTV',
    addToCart: PKG + 'cartBt',             // "Add to cart" on detail, "Proceed To Checkout" in cart

    // Login
    username: PKG + 'nameET',
    password: PKG + 'passwordET',
    loginButton: PKG + 'loginBtn',
    usernameError: PKG + 'nameErrorTV',
    passwordError: PKG + 'passwordErrorTV',

    // Cart
    removeItem: PKG + 'removeBt',
    noItemsTitle: PKG + 'noItemTitleTV',
    itemCount: PKG + 'itemsTV',

    // Checkout: shipping
    fullName: PKG + 'fullNameET',
    address1: PKG + 'address1ET',
    city: PKG + 'cityET',
    zip: PKG + 'zipET',
    country: PKG + 'countryET',
    fullNameError: PKG + 'fullNameErrorTV',
    address1Error: PKG + 'address1ErrorTV',
    checkoutButton: PKG + 'paymentBtn',    // "To Payment" / "Review Order" / "Place Order"

    // Checkout: payment
    cardName: PKG + 'nameET',
    cardNumber: PKG + 'cardNumberET',
    expiry: PKG + 'expirationDateET',
    securityCode: PKG + 'securityCodeET',

    // Checkout: complete
    completeTitle: PKG + 'completeTV',
    continueShopping: PKG + 'shoopingBt'   // [sic] the app's own spelling
  },
  ios: {}
};
output.id = ids[platform] || {};

for (var key in output.sel) {
  if (output.sel[key] === undefined) {
    throw new Error('Missing string "' + key + '" for locale ' + output.cfg.locale + ' in targets/demo/scripts/strings.js');
  }
}
